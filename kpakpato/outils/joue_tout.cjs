// Joue tous les niveaux dans le vrai jeu, avec une horloge pilotée : doigt appuyé quand personne ne regarde, levé sinon. Usage : node outils/joue_tout.cjs dossier_captures telephone|tablette|paysage [ids…]
const { chromium } = require('playwright'), path = require('path'), ici = path.join(__dirname, '..'), [, , sortie, nom, ...ids] = process.argv, [w, h] = { tablette: [800, 1220], telephone: [360, 720], paysage: [1220, 740] }[nom];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: w, height: h } }); let nb = 0, mal = 0; const durees = []; p.on('pageerror', e => { mal++; console.log('NON erreur', e.message); });
  await p.addInitScript(() => {
    let T = 1000, id = 1; const raf = new Map(), min = new Map(); window.requestAnimationFrame = f => (raf.set(++id, f), id); window.cancelAnimationFrame = i => raf.delete(i); window.setTimeout = (f, d = 0) => (min.set(++id, [T + d, f]), id); window.clearTimeout = i => min.delete(i); window.setInterval = () => 0; Element.prototype.setPointerCapture = () => {}; HTMLCanvasElement.prototype.getContext = (f => function (t, o) { return t === 'webgl' ? null : f.call(this, t, o); })(HTMLCanvasElement.prototype.getContext);
    window.avance = ms => { T += ms; for (const [i, [q, f]] of [...min]) if (q <= T) { min.delete(i); f(); } const r = [...raf]; raf.clear(); r.forEach(([, f]) => f(T)); };
  });
  await p.route('https://jeu.test/**', r => { const f = new URL(r.request().url()).pathname; r.fulfill({ path: path.join(ici, f === '/' ? 'index.html' : f) }); }); await p.goto('https://jeu.test/');
  const noms = await p.evaluate(() => { localStorage['kpakpato-1'] = JSON.stringify({ niveaux: Object.fromEntries(NIVEAUX.map(n => [n.id, 1])), son: false, musique: false }); return NIVEAUX.map(n => n.id); });
  for (const [n, nomN] of noms.entries()) {
    if (ids.length && !ids.includes(nomN)) continue; nb++; await p.reload(); await p.evaluate(n => { document.querySelector('#b-niv').click(); document.querySelector(`[data-i="${n}"]`).click(); }, n); if (sortie !== '-') await p.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
    const r = await p.evaluate(async photo => {
      const a = document.querySelector('.partie'), q = a.getBoundingClientRect(), pt = t => a.dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: q.x + 2, clientY: q.y + 2 })); let tenu = false, i = 0; avance(16);
      for (; i < 9000; i++) {
        const s = a.banc(); if (s.fini) break; if (!document.querySelector('#voile').hidden) return 'pris à ' + s.t.toFixed(1);
        const but = s.route?.pts[0], devant = (x, y, m) => Math.hypot(s.r[0] - x, s.r[1] - y) < m, danger = s.ciseaux.some(([x, y]) => Math.hypot(s.q[0] - x, s.q[1] - y) < 125) || s.os.some(o => o.la && s.r[0] > o.r[0] - 170 && s.r[0] < o.r[0] + o.r[2] + 170 && s.r[1] > o.r[1] - 70 && s.r[1] < o.r[1] + o.r[3] + 70);
        const veut = s.v.e === 0 && !danger; if (veut !== tenu) { pt(veut ? 'pointerdown' : 'pointerup'); tenu = veut; } avance(16); if (photo && i === 200) return 'photo';
      }
      if (i >= 9000) return 'bloqué ' + JSON.stringify(a.banc()); const s = a.banc(); for (let k = 0; k < 70; k++) avance(16); return document.querySelector('.bravo') ? s.temps / s.sus : 'pas de bravo';
    }, sortie !== '-');
    if (r === 'photo') { await p.screenshot({ path: `${sortie}/${nom}_${nomN}.jpg`, type: 'jpeg', quality: 80 }); continue; } if (typeof r === 'number') durees.push(r); else { mal++; console.log('NON', nom, n + 1, nomN, r); }
  }
  console.log(nom, nb - mal, '/', nb, 'secondes par voisin : max', Math.max(...durees).toFixed(1), 'moyenne', (durees.reduce((a, b) => a + b, 0) / durees.length).toFixed(1)); await b.close(); process.exit(mal ? 1 : 0);
})();
