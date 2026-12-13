// Aperçu en temps réel : node preview.mjs [configs/juin.json] puis ouvre l'URL affichée.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './lib/server.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const cfg = process.argv[2] || 'configs/juin.json';
await startServer(ROOT, 8080);
console.log(`Aperçu : http://127.0.0.1:8080/?preview&config=/${cfg}`);
