// Joue tous les niveaux dans le vrai jeu avec une horloge pilotée pas à pas (rapide). Usage : node outils/rapide.cjs chemins.json dossier_captures format [ids…]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), ici = path.join(__dirname, '..');
const [, , fich, sortie, nom, ...ids] = process.argv, chemins = JSON.parse(fs.readFileSync(fich)), [w, h] = { tablette: [800, 1220], telephone: [360, 720], paysage: [1220, 740] }[nom];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: w, height: h } }); let nb = 0, mal = 0; p.on('pageerror', e => { mal++; console.log('NON erreur', e.message); });
  await p.addInitScript(() => {
    let T = 1000, id = 1, raf = new Map(), min = new Map(); window.requestAnimationFrame = f => (raf.set(++id, f), id); window.cancelAnimationFrame = i => raf.delete(i); window.setTimeout = (f, d = 0) => (min.set(++id, [T + d, f]), id); window.clearTimeout = i => min.delete(i); window.setInterval = () => 0;
    Element.prototype.setPointerCapture = () => {};
    window.avance = ms => { T += ms; for (const [i, [q, f]] of [...min]) if (q <= T) { min.delete(i); f(); } const r = [...raf]; raf.clear(); r.forEach(([, f]) => f(T)); };
  });
  await p.route('https://jeu.test/**', r => { const f = new URL(r.request().url()).pathname; r.fulfill({ path: path.join(ici, f === '/' ? 'index.html' : f) }); }); await p.goto('https://jeu.test/');
  const noms = await p.evaluate(() => { localStorage['kpakpato-1'] = JSON.stringify({ niveaux: Object.fromEntries(NIVEAUX.map(n => [n.id, 1])), son: false, musique: false }); return NIVEAUX.map(n => n.id); });
  for (const [n, nomN] of noms.entries()) {
    if (ids.length && !ids.includes(nomN)) continue; nb++; await p.reload(); await p.evaluate(n => { document.querySelector('#b-niv').click(); document.querySelector(`[data-i="${n}"]`).click(); }, n); await p.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
    await p.evaluate(() => { avance(16); window.ptr = (type, x, y) => { const s = document.querySelector('.scene'), q = s.getBoundingClientRect(), [a, b, l, g] = s.dataset.cam.split(',').map(Number); s.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: q.x + (x - a) / l * q.width, clientY: q.y + (y - b) / g * q.height })); }; });
    const jouer = (de, a) => p.evaluate(([ch, de, a, tot]) => { let [T, x, y] = window.etatT || [0, ...ch[0].slice(1)]; if (de === 0) { T = 0; ptr('pointerdown', x, y); }
      for (let i = Math.max(1, de); i < a; i++) { const [t2, x2, y2] = ch[i], t1 = T, x1 = x, y1 = y; while (T < t2) { T += .016; const k = Math.min(1, (T - t1) / (t2 - t1 || 1)); x = x1 + (x2 - x1) * k; y = y1 + (y2 - y1) * k; if (!document.querySelector('#voile').hidden) return 'pris'; ptr('pointermove', x, y); avance(16); } }
      window.etatT = [T, x, y]; if (a >= tot) { for (let i = 0; i < 25; i++) { ptr('pointermove', x, y); avance(16); } ptr('pointerup', x, y); for (let i = 0; i < 70; i++) avance(16); return document.querySelector('.bravo') ? '' : 'pas fini'; } return ''; }, [chemins[n], de, a, chemins[n].length]);
    const mi = Math.floor(chemins[n].length * .5); let r = await jouer(0, mi); const cl = q => p.screenshot({ path: `${sortie}/${nom}_${q}_${nomN}.jpg`, type: 'jpeg', quality: 82, animations: 'disabled' }); if (!r) { if (nom === 'tablette') await cl('jeu'); r = await jouer(mi, chemins[n].length); }
    if (r) { mal++; console.log('NON', nom, n + 1, nomN, r); await cl('echec'); }
  }
  console.log(nom, nb - mal, '/', nb); await b.close(); process.exit(mal ? 1 : 0);
})();
