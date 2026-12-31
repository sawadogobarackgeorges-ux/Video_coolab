// Joue tous les niveaux dans le vrai jeu, avec une horloge pilotée : touche un voisin quand le trajet évite les yeux, les ciseaux et les coureurs. Usage : node outils/joue_tout.cjs dossier_captures telephone|tablette|paysage [ids…]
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
      const a = document.querySelector('.partie'); let i = 0, attente = 0; avance(16);
      for (; i < 6000; i++) {
        const s = a.banc(); if (s.fini) break; if (s.coeurs < 3) return 'vu, il reste ' + s.sus.length; if (photo && i === 150) return 'photo';
        if (!s.envol && !s.fige && i % 6 === 0) {
          const ici = s.sus.length ? s.sus.at(-1) + 1 : 0, sur = c => { let p = s.r, d = 0; for (const b of s.but(c)) { const l = Math.hypot(b[0] - p[0], b[1] - p[1]), m = Math.ceil(l / 14); for (let k = 1; k <= m; k++) { const x = p[0] + (b[0] - p[0]) * k / m, y = p[1] + (b[1] - p[1]) * k / m, e = s.essai(c, (d + l * k / m) / s.vit), q = s.tenu([x, y]); if (e.regards.some(([u, v, r, vers, f]) => !(vers === ici && f > .5) && Math.hypot(x - u, y - s.corps - v) < r * .95)) return false; if (e.ciseaux.some(([u, v]) => Math.hypot(q[0] - u, q[1] - v) < 70)) return false; if (e.os.some(o => o.la && x > o.r[0] - 40 && x < o.r[0] + o.r[2] + 40 && y > o.r[1] - 30 && y < o.r[1] + o.r[3] + 30)) return false; } d += l; p = b; } return [-.15, 0, .1].some(x => s.essai(c, Math.max(0, d / s.vit + x)).regards.some(q => q[3] === c + 1 && q[4] > .45)) ? false : d; };
          let m = null; for (let c = 0; c < s.n - 1; c++) if (!s.sus.includes(c)) { const d = sur(c); if (d !== false && (!m || d < m[0])) m = [d, c]; } if (m) s.envoyer(m[1]);
        } avance(16);
      }
      if (i >= 6000) return 'bloqué'; const s = a.banc(); for (let k = 0; k < 900 && !document.querySelector('.bravo'); k++) avance(16); return document.querySelector('.bravo') ? s.temps / s.sus.length : 'pas de bravo';
    }, sortie !== '-');
    if (r === 'photo') { await p.screenshot({ path: `${sortie}/${nom}_${nomN}.jpg`, type: 'jpeg', quality: 80 }); continue; } if (typeof r === 'number') durees.push(r); else { mal++; console.log('NON', nom, n + 1, nomN, r); }
  }
  console.log(nom, nb - mal, '/', nb, 'secondes par voisin : max', Math.max(...durees).toFixed(1), 'moyenne', (durees.reduce((a, b) => a + b, 0) / durees.length).toFixed(1)); await b.close(); process.exit(mal ? 1 : 0);
})();
