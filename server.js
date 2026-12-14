import express from 'express';
import multer from 'multer';
import path from 'node:path';
import { getContent, saveContent, listBackups, restoreBackup, READ_ONLY_NOTE } from './src/store.js';
import { login, logout, isAuthed, requireAuth, changePassword, PORT, READ_ONLY, CAN_SIGN_IN } from './src/auth.js';
import { processUpload, listMedia, deleteMedia, safeName, UPLOADS, hasFfmpeg } from './src/media.js';
import { renderHome, renderSitemap, renderRobots } from './src/render.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', false);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.path.startsWith('/admin') || req.path.startsWith('/api/admin')) { res.setHeader('X-Frame-Options', 'DENY'); res.setHeader('X-Robots-Tag', 'noindex, nofollow'); res.setHeader('Cache-Control', 'no-store'); }
  next();
});
app.use(express.json({ limit: '4mb' }));

/* ---------- public ---------- */
app.get('/', (_req, res) => res.type('html').send(renderHome(getContent())));
app.get('/sitemap.xml', (_req, res) => res.type('application/xml').send(renderSitemap(getContent())));
app.get('/robots.txt', (_req, res) => res.type('text/plain').send(renderRobots(getContent())));
app.use('/fonts', express.static('public/fonts', { maxAge: '365d', immutable: true }));
app.use('/uploads', express.static('public/uploads', { maxAge: '7d' }));
app.use(express.static('public', { index: false, maxAge: 0 })); // ETag revalidation: edits show at once

/* ---------- admin ---------- */
app.get(['/admin', '/admin/'], (_req, res) => res.sendFile(path.resolve('public/admin/index.html')));
app.post('/api/admin/login', login);
app.post('/api/admin/logout', logout);
app.get('/api/admin/me', (req, res) => res.json({ authed: !!isAuthed(req), ffmpeg: hasFfmpeg, readOnly: READ_ONLY, canSignIn: CAN_SIGN_IN, note: READ_ONLY ? READ_ONLY_NOTE : '' }));

const api = express.Router();
api.use(requireAuth);
// Vercel: the server's files are read-only, so anything that writes is refused with a clear note
if (READ_ONLY) api.use((req, res, next) => (req.method === 'GET' || req.path === '/password' ? next() : res.status(400).json({ error: READ_ONLY_NOTE })));
api.get('/content', (_req, res) => res.json(getContent()));
api.put('/content', (req, res) => { try { res.json(saveContent(req.body)); } catch (err) { res.status(400).json({ error: err.message }); } });
api.get('/backups', (_req, res) => res.json(listBackups()));
api.post('/backups/:name/restore', (req, res) => { try { res.json(restoreBackup(req.params.name)); } catch (err) { res.status(400).json({ error: err.message }); } });
api.post('/password', changePassword);
api.get('/media', (_req, res) => res.json(listMedia()));
api.delete('/media/:name', (req, res) => { try { deleteMedia(req.params.name); res.json({ ok: true }); } catch (err) { res.status(400).json({ error: err.message }); } });

const upload = multer({
  // a function, not a path: multer would otherwise create the folder at start-up, which fails on Vercel
  storage: multer.diskStorage({ destination: (_req, _f, cb) => cb(null, UPLOADS), filename: (_req, f, cb) => cb(null, safeName(f.originalname)) }),
  limits: { fileSize: 600 * 1024 * 1024 },
  fileFilter: (_req, f, cb) => cb(null, /^(image|video)\//.test(f.mimetype)),
});
api.post('/upload', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose an image or a video file.' });
  try { res.json(await processUpload(req.file, String(req.query.kind || 'image'))); }
  catch (err) { res.status(500).json({ error: `Could not process the file: ${err.message.slice(0, 300)}` }); }
});
app.use('/api/admin', api);

app.use((_req, res) => res.status(404).type('html').send('<!doctype html><meta name="viewport" content="width=device-width"><title>Page not found | WebAries</title><body style="font-family:system-ui;background:#F5F2EC;color:#0C1326;display:grid;place-items:center;height:100vh;margin:0"><p>This page does not exist. <a style="color:#2A5BFF" href="/">Go to the WebAries home page</a></p>'));
// last resort: log the error and answer, so one bad request never leaves the server stuck
app.use((err, req, res, _next) => {
  console.error(err);
  if (res.headersSent) return;
  if (req.path.startsWith('/api/')) return res.status(500).json({ error: 'Something went wrong on the server.' });
  res.status(500).type('html').send('<!doctype html><title>WebAries</title><p style="font-family:system-ui">Something went wrong. Please refresh the page.</p>');
});

// Vercel runs the exported app as a function; on your computer it listens on a port
export default app;
if (!process.env.VERCEL) app.listen(PORT, '127.0.0.1', () => console.log(`WebAries running at http://localhost:${PORT}  (admin: http://localhost:${PORT}/admin)`));
