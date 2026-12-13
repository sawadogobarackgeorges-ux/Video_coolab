// Rendu d'une vidéo MP4 verticale à partir d'un fichier de config.
// Usage : node render.mjs configs/juin.json [--out out/juin.mp4] [--scale 0.5] [--frames 90] [--still 120]
import fs from 'node:fs';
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
fs.mkdirSync(path.dirname(outFile), { recursive: true });

const server = await startServer(ROOT);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('Erreur page :', e.message));
page.on('console', (m) => m.type() === 'error' && console.error('console :', m.text()));
await page.goto(url);
await page.waitForFunction(() => typeof window.setupScene === 'function');
const info = await page.evaluate((c) => window.setupScene(c), { ...cfg, scale });
const total = Math.min(info.totalFrames, maxFrames);
console.log(`${info.width}x${info.height} @ ${info.fps} fps, ${total} images (${(total / info.fps).toFixed(1)} s) — gagnant : ${info.winner}`);

if (still != null) { // une seule image en PNG, pour vérifier le cadrage
  const data = await page.evaluate((i) => window.renderFrame(i, 0.95), Number(still));
  const file = outFile.replace(/\.mp4$/, `_${still}.jpg`);
  fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
  console.log('Image :', file);
  await browser.close(); server.close();
  process.exit(0);
}

const silent = outFile.replace(/\.mp4$/, '.video.mp4');
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(info.fps), '-c:v', 'mjpeg', '-i', '-',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const ffDone = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg code ' + c)))));

const t0 = Date.now();
for (let i = 0; i < total; i++) {
  const data = await page.evaluate((k) => window.renderFrame(k), i);
  if (!ff.stdin.write(Buffer.from(data.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
  if (i % 30 === 0 || i === total - 1) {
    const el = (Date.now() - t0) / 1000;
    process.stdout.write(`\r  image ${i + 1}/${total}  (${((i + 1) / el).toFixed(1)} img/s, reste ~${Math.round((el / (i + 1)) * (total - i - 1))} s)   `);
  }
}
ff.stdin.end();
await ffDone;
console.log();

const events = await page.evaluate(() => window.getEvents());
await browser.close(); server.close();

const wav = outFile.replace(/\.mp4$/, '.wav');
writeSoundtrack(wav, events, total / info.fps);
await new Promise((res, rej) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', outFile], { stdio: 'inherit' })
  .on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg code ' + c)))));
fs.rmSync(silent); fs.rmSync(wav);
console.log('Vidéo prête :', outFile);
