// Rendu d'une vidéo MP4 verticale à partir d'un fichier de config.
// Usage : node render.mjs configs/juin.json [--out out/juin.mp4] [--scale 0.5] [--workers 4] [--gpu]
//                                           [--frames 90] [--still 120]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { startServer } from './lib/server.mjs';
import { writeSoundtrack } from './lib/audio.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
const cfgPath = args.find((a) => a.endsWith('.json')) || 'configs/juin.json';
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const outFile = opt('out', `out/${path.basename(cfgPath, '.json')}.mp4`);
const scale = Number(opt('scale', 1));
const maxFrames = opt('frames') ? Number(opt('frames')) : Infinity;
const still = opt('still');
const workers = Math.max(1, Number(opt('workers', Math.min(8, os.cpus().length))));
// Par défaut : rendu logiciel (marche partout). --gpu : essaie d'utiliser la carte graphique.
const browserArgs = args.includes('--gpu')
  ? ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
fs.mkdirSync(path.dirname(outFile), { recursive: true });

const run = (cmd, a) => new Promise((res, rej) => spawn(cmd, a, { stdio: 'inherit' })
  .on('close', (c) => (c === 0 ? res() : rej(new Error(`${cmd} code ${c}`)))));

const server = await startServer(ROOT);
const url = `http://127.0.0.1:${server.address().port}/`;

async function openScene() {
  const browser = await chromium.launch({ args: browserArgs });
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('Erreur page :', e.message));
  page.on('console', (m) => m.type() === 'error' && console.error('console :', m.text()));
  await page.goto(url);
  await page.waitForFunction(() => typeof window.setupScene === 'function');
  const info = await page.evaluate((c) => window.setupScene(c), { ...cfg, scale });
  return { browser, page, info };
}

// Rend les images [start, end) dans un fichier vidéo séparé.
async function renderRange(start, end, file, onFrame) {
  const { browser, page, info } = await openScene();
  if (start > 0) await page.evaluate((i) => window.advance(i), start - 1);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(info.fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg code ' + c)))));
  for (let i = start; i < end; i++) {
    const data = await page.evaluate((k) => window.renderFrame(k), i);
    if (!ff.stdin.write(Buffer.from(data.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
    onFrame();
  }
  ff.stdin.end();
  await done;
  // le dernier morceau a simulé toute la vidéo : il connaît tous les événements sonores
  const events = await page.evaluate(() => window.getEvents());
  await browser.close();
  return events;
}

const first = await openScene();
const info = first.info;
const total = Math.min(info.totalFrames, maxFrames);
console.log(`${info.width}x${info.height} @ ${info.fps} fps, ${total} images (${(total / info.fps).toFixed(1)} s) — gagnant : ${info.winner}`);

if (still != null) { // une seule image, pour vérifier le cadrage
  const data = await first.page.evaluate((i) => window.renderFrame(i, 0.95), Number(still));
  const file = outFile.replace(/\.mp4$/, `_${still}.jpg`);
  fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
  console.log('Image :', file);
  await first.browser.close(); server.close();
  process.exit(0);
}
await first.browser.close();

const n = Math.min(workers, Math.ceil(total / 30));
console.log(`Rendu en parallèle sur ${n} processus`);
const t0 = Date.now();
let doneFrames = 0;
const progress = () => {
  doneFrames++;
  if (doneFrames % 30 === 0 || doneFrames === total) {
    const el = (Date.now() - t0) / 1000;
    process.stdout.write(`\r  ${doneFrames}/${total} images  (${(doneFrames / el).toFixed(1)} img/s, reste ~${Math.round((el / doneFrames) * (total - doneFrames))} s)   `);
  }
};
const parts = [];
for (let k = 0; k < n; k++) {
  const start = Math.floor((total * k) / n), end = Math.floor((total * (k + 1)) / n);
  parts.push({ start, end, file: outFile.replace(/\.mp4$/, `.part${k}.mp4`) });
}
const results = await Promise.all(parts.map((p) => renderRange(p.start, p.end, p.file, progress)));
const events = results[results.length - 1];
server.close();
console.log(`\n  terminé en ${Math.round((Date.now() - t0) / 1000)} s`);

// recollage des morceaux + bande-son
const list = outFile.replace(/\.mp4$/, '.parts.txt');
fs.writeFileSync(list, parts.map((p) => `file '${path.resolve(p.file)}'`).join('\n'));
const wav = outFile.replace(/\.mp4$/, '.wav');
writeSoundtrack(wav, events, total / info.fps);
await run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-i', wav,
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outFile]);
for (const p of parts) fs.rmSync(p.file);
fs.rmSync(list); fs.rmSync(wav);
console.log('Vidéo prête :', outFile);
