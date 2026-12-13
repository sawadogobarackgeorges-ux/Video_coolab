// Bande-son synthétisée à partir des événements de la scène (aucun fichier externe).
import fs from 'node:fs';

const SR = 44100;

export function writeSoundtrack(file, events, durationSec) {
  const N = Math.ceil(durationSec * SR);
  const buf = new Float32Array(N);
  const add = (t0, len, fn) => {
    const s0 = Math.floor(t0 * SR);
    for (let i = 0; i < len * SR && s0 + i < N; i++) buf[s0 + i] += fn(i / SR);
  };
  let seed = 1;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

  // petit rythme de fond (kick + hi-hat) pour donner de l'énergie
  const bpm = 120, beat = 60 / bpm;
  const end = events.find((e) => e.type === 'win')?.t ?? durationSec;
  for (let t = 0.5; t < end; t += beat) {
    add(t, 0.25, (x) => Math.sin(2 * Math.PI * (55 + 90 * Math.exp(-x * 30)) * x) * Math.exp(-x * 12) * 0.35);
    add(t + beat / 2, 0.05, (x) => noise() * Math.exp(-x * 80) * 0.08);
  }

  for (const e of events) {
    switch (e.type) {
      case 'tick': add(e.t, 0.08, (x) => Math.sin(2 * Math.PI * 1500 * x) * Math.exp(-x * 50) * 0.25); break;
      case 'cross': add(e.t, 0.18, (x) => noise() * Math.exp(-x * 18) * 0.18 * Math.min(1, x * 60)); break;
      case 'pop':
        add(e.t, 0.35, (x) => Math.sin(2 * Math.PI * (700 * Math.exp(-x * 6) + 120) * x) * Math.exp(-x * 7) * 0.35);
        break;
      case 'thud': add(e.t, 0.2, (x) => (Math.sin(2 * Math.PI * 70 * x) * 0.6 + noise() * 0.4) * Math.exp(-x * 25) * 0.4); break;
      case 'win': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, k) => add(e.t + k * 0.14, k === 3 ? 1.2 : 0.3, (x) =>
          (Math.sin(2 * Math.PI * f * x) + 0.4 * Math.sin(4 * Math.PI * f * x)) * Math.exp(-x * (k === 3 ? 2.5 : 8)) * 0.22));
        add(e.t, 1.5, (x) => noise() * Math.exp(-x * 3) * 0.05);
        break;
      }
    }
  }

  // limiteur doux + écriture WAV 16 bits mono
  const data = Buffer.alloc(N * 2);
  for (let i = 0; i < N; i++) data.writeInt16LE(Math.round(Math.tanh(buf[i] * 1.2) * 32000), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, data]));
}
