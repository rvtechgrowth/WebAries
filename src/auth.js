import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ENV = path.resolve('.env');
const AUTH = path.resolve('data', 'auth.json');
const COOKIE = 'wa_admin';
const TTL = 1000 * 60 * 60 * 12; // 12 hours

function readEnv() {
  const env = {};
  if (fs.existsSync(ENV)) for (const line of fs.readFileSync(ENV, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m) env[m[1]] = m[2];
  }
  return env;
}

// First run: create .env with a random admin password and session secret.
export function ensureEnv() {
  const env = readEnv();
  let changed = false;
  if (!env.ADMIN_PASSWORD) { env.ADMIN_PASSWORD = crypto.randomBytes(9).toString('base64url'); changed = true; }
  if (!env.SESSION_SECRET) { env.SESSION_SECRET = crypto.randomBytes(32).toString('hex'); changed = true; }
  if (!env.PORT) { env.PORT = '5173'; changed = true; }
  if (changed) {
    fs.writeFileSync(ENV, `# WebAries local settings. Keep this file private.\n# ADMIN_PASSWORD is only used until you change the password inside /admin.\n${Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\n')}\n`);
  }
  return env;
}

const env = ensureEnv();
const SECRET = env.SESSION_SECRET;

function hash(password, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString('hex') };
}
function stored() {
  if (fs.existsSync(AUTH)) return JSON.parse(fs.readFileSync(AUTH, 'utf8'));
  const h = hash(env.ADMIN_PASSWORD); fs.writeFileSync(AUTH, JSON.stringify(h)); return h;
}
function check(password) {
  const s = stored();
  const a = Buffer.from(hash(String(password), s.salt).hash, 'hex'), b = Buffer.from(s.hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const sign = (data) => crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
function makeToken() { const p = Buffer.from(JSON.stringify({ exp: Date.now() + TTL, v: stored().salt.slice(0, 8) })).toString('base64url'); return `${p}.${sign(p)}`; }
function readToken(t) {
  if (!t || !t.includes('.')) return false;
  const [p, s] = t.split('.');
  const good = sign(p);
  if (s.length !== good.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(good))) return false;
  try { const d = JSON.parse(Buffer.from(p, 'base64url').toString()); return d.exp > Date.now() && d.v === stored().salt.slice(0, 8); } catch { return false; }
}
const cookieOf = (req) => Object.fromEntries((req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).filter((x) => x[0]))[COOKIE];
const setCookie = (res, val, maxAge) => res.setHeader('Set-Cookie', `${COOKIE}=${val}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}`);

// simple brute-force guard
const fails = new Map();
export function login(req, res) {
  const ip = req.ip; const f = fails.get(ip) || { n: 0, until: 0 };
  if (f.until > Date.now()) return res.status(429).json({ error: 'Too many attempts. Wait 10 minutes and try again.' });
  if (!check(req.body?.password || '')) {
    f.n++; if (f.n >= 5) { f.until = Date.now() + 10 * 60 * 1000; f.n = 0; } fails.set(ip, f);
    return res.status(401).json({ error: 'That password is not right.' });
  }
  fails.delete(ip);
  setCookie(res, makeToken(), TTL / 1000);
  res.json({ ok: true });
}
export function logout(_req, res) { setCookie(res, '', 0); res.json({ ok: true }); }
export const isAuthed = (req) => readToken(cookieOf(req));
export function requireAuth(req, res, next) {
  if (!isAuthed(req)) return res.status(401).json({ error: 'Please sign in again.' });
  // CSRF guard: admin API only accepts JSON or multipart sent by our own page
  if (req.method !== 'GET' && !(req.headers['x-requested-with'] === 'webaries-admin')) return res.status(403).json({ error: 'Blocked request.' });
  next();
}
export function changePassword(req, res) {
  const { current, next } = req.body || {};
  if (!check(current || '')) return res.status(400).json({ error: 'Your current password is not right.' });
  if (!next || String(next).length < 8) return res.status(400).json({ error: 'Use at least 8 characters for the new password.' });
  fs.writeFileSync(AUTH, JSON.stringify(hash(String(next))));
  setCookie(res, makeToken(), TTL / 1000);
  res.json({ ok: true });
}
export const PORT = Number(env.PORT) || 5173;
