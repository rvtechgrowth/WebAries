import fs from 'node:fs';
import path from 'node:path';
import { SEED } from './seed.js';
import { READ_ONLY } from './auth.js';
// imported so Vercel bundles the committed content with the server
import BUNDLED from '../data/content.json' with { type: 'json' };

const DIR = path.resolve('data');
const FILE = path.join(DIR, 'content.json');
const BACKUPS = path.join(DIR, 'backups');
if (!READ_ONLY) fs.mkdirSync(BACKUPS, { recursive: true });

export const READ_ONLY_NOTE = 'The live site on Vercel cannot save changes yet. Make the change in the admin on your computer (http://localhost:5173/admin), then push it to GitHub and Vercel updates the site in about a minute.';

let cache = null;

export function getContent() {
  if (cache) return cache;
  if (READ_ONLY) cache = structuredClone(BUNDLED);
  else {
    if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, JSON.stringify(SEED, null, 2));
    cache = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  }
  // keep new top-level keys from the seed when content.json is older
  for (const k of Object.keys(SEED)) if (cache[k] === undefined) cache[k] = structuredClone(SEED[k]);
  return cache;
}

export function saveContent(next) {
  if (READ_ONLY) throw new Error(READ_ONLY_NOTE);
  if (!next || typeof next !== 'object' || Array.isArray(next)) throw new Error('Content must be an object');
  for (const k of Object.keys(SEED)) if (next[k] === undefined) throw new Error(`Missing section: ${k}`);
  if (fs.existsSync(FILE)) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    fs.copyFileSync(FILE, path.join(BACKUPS, `content-${stamp}.json`));
    const old = fs.readdirSync(BACKUPS).sort();
    while (old.length > 30) fs.rmSync(path.join(BACKUPS, old.shift()));
  }
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2));
  fs.renameSync(tmp, FILE);
  cache = next;
  return cache;
}

export function listBackups() {
  if (!fs.existsSync(BACKUPS)) return [];
  return fs.readdirSync(BACKUPS).filter((f) => f.endsWith('.json')).sort().reverse()
    .map((f) => ({ name: f, size: fs.statSync(path.join(BACKUPS, f)).size }));
}

export function restoreBackup(name) {
  if (!/^content-[\w-]+\.json$/.test(name)) throw new Error('Bad backup name');
  const data = JSON.parse(fs.readFileSync(path.join(BACKUPS, name), 'utf8'));
  return saveContent(data);
}
