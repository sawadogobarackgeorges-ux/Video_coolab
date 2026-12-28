// Vérifie que chaque son se charge, sort à un volume raisonnable, et que les réglages le coupent. Usage : node outils/test_sons.cjs
const { chromium } = require('playwright'), path = require('path'), ici = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 360, height: 720 } }); let mal = 0; const dire = (ok, t) => { if (!ok) mal++; console.log(ok ? 'ok ' : 'NON', t); };
  p.on('pageerror', e => dire(false, e.message));
  await p.route('https://jeu.test/**', r => { const f = new URL(r.request().url()).pathname; r.fulfill({ path: path.join(ici, f === '/' ? 'index.html' : f) }); }); await p.goto('https://jeu.test/');
  dire(await p.evaluate(() => !appli.banc), 'silence avant le premier toucher');
  await p.mouse.click(5, 5); await p.waitForFunction(() => Object.keys(SONS).every(n => appli.banc?.pistes[n]), null, { timeout: 15000 }); dire(true, 'tous les sons sont décodés');
  await p.evaluate(() => { Object.assign(window, appli.banc); window.an = ac.createAnalyser(); an.fftSize = 2048; sortie.connect(an); window.niveauSonore = async ms => { const d = new Float32Array(2048); let s = 0, n = 0, m = 0; const fin = performance.now() + ms; while (performance.now() < fin) { an.getFloatTimeDomainData(d); for (const v of d) { s += v * v; n++; m = Math.max(m, Math.abs(v)); } await new Promise(r => setTimeout(r, 40)); } return [Math.sqrt(s / n), m]; }; });
  const mus = await p.evaluate(async () => { await new Promise(r => setTimeout(r, 900)); return niveauSonore(1500); }); dire(mus[0] > .01 && mus[1] < .5, 'musique ' + mus.map(v => v.toFixed(3)));
  await p.evaluate(async () => { sauve.musique = false; musique(); await new Promise(r => setTimeout(r, 2500)); }); const nul = await p.evaluate(() => niveauSonore(400)); dire(nul[1] < .003, 'musique coupée ' + nul[1].toFixed(4));
  for (const n of await p.evaluate(() => Object.keys(SONS).filter(n => n !== 'musique'))) { const r = await p.evaluate(async n => { joue(n); const r = await niveauSonore(350); await new Promise(r => setTimeout(r, 400)); return r; }, n); dire(r[1] > .03 && r[1] < 1, n + ' ' + r.map(v => v.toFixed(3))); await p.waitForTimeout(n === 'bravos' || n === 'roulement' || n === 'rires' || n === 'feu' ? 2300 : 500); }
  await p.evaluate(() => { sauve.son = false; }); const r = await p.evaluate(async () => { joue('bravo'); return niveauSonore(400); }); dire(r[1] < .01, 'bruitages coupés ' + r[1].toFixed(4));
  console.log(mal ? mal + ' problème(s)' : 'Tout est bon'); await b.close(); process.exit(mal ? 1 : 0);
})();
