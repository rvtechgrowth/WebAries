import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

export const UPLOADS = path.resolve('public', 'uploads');
if (!process.env.VERCEL) fs.mkdirSync(UPLOADS, { recursive: true }); // Vercel: read-only, its CDN serves public/

const hasFfmpeg = !process.env.VERCEL && (() => { try { return spawnSync('ffmpeg', ['-version'], { windowsHide: true }).status === 0; } catch { return false; } })();

function run(args) {
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', ['-v', 'error', '-y', ...args], { windowsHide: true });
    let err = ''; p.stderr.on('data', (d) => (err += d));
    p.on('close', (c) => (c === 0 ? resolve() : reject(new Error(err || `ffmpeg exit ${c}`))));
  });
}

export const safeName = (name) => {
  const ext = path.extname(name).toLowerCase();
  const base = path.basename(name, ext).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'file';
  return `${base}-${Date.now().toString(36)}${ext}`;
};

// Turn an uploaded file into web-ready media. kind: "image" | "video" | "hero"
export async function processUpload(file, kind) {
  const ext = path.extname(file.filename).toLowerCase();
  const isVideo = /\.(mp4|mov|webm|m4v|mkv)$/.test(ext);
  const base = path.basename(file.filename, ext);
  const url = (f) => `/uploads/${f}`;
  if (!isVideo) return { type: 'image', src: url(file.filename), poster: '' };
  if (!hasFfmpeg) return { type: 'video', src: url(file.filename), poster: '', note: 'ffmpeg not found: video kept as uploaded.' };

  const out = { type: 'video', src: url(`${base}-web.mp4`), poster: url(`${base}.jpg`) };
  const inp = path.join(UPLOADS, file.filename);
  // web copy: max 1280 on the long side, no audio for silent loops (hero/work), keeps audio otherwise
  const scale = "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1280,ih))'";
  await run(['-i', inp, '-vf', scale, '-c:v', 'libx264', '-preset', 'medium', '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '128k', path.join(UPLOADS, `${base}-web.mp4`)]);
  // hero poster = first frame (matches scroll position 0); others = 1 s in, past any fade-in
  await run([...(kind === 'hero' ? [] : ['-ss', '1']), '-i', inp, '-frames:v', '1', '-vf', scale, '-q:v', '3', path.join(UPLOADS, `${base}.jpg`)]).catch(() =>
    run(['-i', inp, '-frames:v', '1', '-vf', scale, '-q:v', '3', path.join(UPLOADS, `${base}.jpg`)]));
  if (kind === 'hero') {
    // a keyframe every 4 frames and no B-frames: scrolling seeks smoothly both ways, file stays light
    await run(['-i', inp, '-an', '-vf', "scale='min(1280,iw)':-2", '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-g', '4', '-bf', '0', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(UPLOADS, `${base}-scrub.mp4`)]);
    out.scrub = url(`${base}-scrub.mp4`);
    out.scrubMobile = url(await makePhoneScrub(inp, base));
  }
  fs.rmSync(inp, { force: true });
  return out;
}

function probe(file) {
  try {
    const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file], { windowsHide: true, encoding: 'utf8' });
    const j = JSON.parse(r.stdout || '{}'); const s = (j.streams || [])[0] || {};
    return { w: +s.width || 0, h: +s.height || 0, dur: parseFloat(j.format?.duration) || 0 };
  } catch { return { w: 0, h: 0, dur: 0 }; }
}

// Phone version of the hero: a portrait phone only ever shows the middle of a wide video,
// so keep just that 9:16 centre. Much lighter on mobile data, and sharper per pixel.
// The walk-in ends on the logo wall, which is wider than that slice, so over the last quarter
// the picture eases out until the whole wall fits, over a soft blurred copy of itself.
export async function makePhoneScrub(inp, base) {
  const name = `${base}-scrub-m.mp4`;
  const out = path.join(UPLOADS, name);
  const enc = ['-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '30', '-g', '4', '-bf', '0', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out];
  const { w, h, dur } = probe(inp);
  if (w > h && dur > 4) {
    const t0 = +(dur * 0.7).toFixed(2), t1 = +(dur * 0.95).toFixed(2), fe = 0.58; // fe: how far it eases out
    const k = `(t-${t0})/(${t1}-${t0})`;
    const F = `if(lt(t\\,${t0})\\,1\\,if(gt(t\\,${t1})\\,${fe}\\,1-(1-${fe})*pow(${k}\\,2)*(3-2*${k})))`;
    const graph = [
      `color=c=black:s=16x1080:r=24:d=${(dur + 1).toFixed(2)},format=gray,geq=lum='255*min(1\\,min(Y\\,H-1-Y)/56)',scale=1920:1080[mk]`,
      `[0:v]scale=1920:1080,setsar=1,split[a][b]`,
      `[b]crop=608:1080,boxblur=24:2,eq=brightness=-0.06[bg]`,
      `[a][mk]alphamerge[fa]`,
      `[fa]scale=w='trunc(iw*${F}/2)*2':h='trunc(ih*${F}/2)*2':eval=frame[fg]`,
      `[bg][fg]overlay=x='(W-w)/2':y='(H-h)/2':eval=frame:shortest=1,scale=-2:960,setsar=1[v]`,
    ].join(';');
    try { await run(['-i', inp, '-filter_complex', graph, '-map', '[v]', ...enc]); return name; } catch { /* fall back to the plain centre below */ }
  }
  const vf = "crop='if(gt(iw,ih),trunc(ih*9/32)*2,iw)':'ih',scale=-2:'min(960,ih)'";
  await run(['-i', inp, '-vf', vf, ...enc]);
  return name;
}

export function listMedia() {
  if (!fs.existsSync(UPLOADS)) return [];
  return fs.readdirSync(UPLOADS).filter((f) => !f.startsWith('.')).map((f) => {
    const st = fs.statSync(path.join(UPLOADS, f));
    return { name: f, url: `/uploads/${f}`, size: st.size, time: st.mtimeMs, type: /\.(mp4|webm|mov)$/i.test(f) ? 'video' : 'image' };
  }).sort((a, b) => b.time - a.time);
}

export function deleteMedia(name) {
  if (!/^[\w.-]+$/.test(name)) throw new Error('Bad file name');
  fs.rmSync(path.join(UPLOADS, name), { force: true });
}
export { hasFfmpeg };
