// Joue chaque niveau au doigt en suivant le chemin trouvé par verifier.cjs. Usage : node outils/test.cjs chemins.json dossier_captures
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), ici = path.join(__dirname, '..');
const chemins = JSON.parse(fs.readFileSync(process.argv[2])), sortie = process.argv[3]; let erreurs = 0; const dire = (ok, t) => { if (!ok) erreurs++; console.log(ok ? 'ok  ' : 'NON ', t); };
(async () => {
  const b = await chromium.launch();
  await Promise.all([['tablette', 800, 1220], ['telephone', 360, 720], ['paysage', 1220, 740]].map(async ([nom, w, h]) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage(); p.on('pageerror', e => dire(false, nom + ' ' + e.message)); await p.clock.install();
    await p.route('http://jeu/**', r => { const f = new URL(r.request().url()).pathname; r.fulfill({ path: path.join(ici, f === '/' ? 'index.html' : f) }); }); await p.goto('http://jeu/'); await p.clock.pauseAt(new Date(Date.now() + 5000)); const cdp = await c.newCDPSession(p);
    const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), photo = n => p.screenshot({ path: `${sortie}/${nom}_${n}.png` });
    await p.waitForTimeout(400); await photo('accueil'); await p.tap('#jouer');
    for (let n = 0; n < chemins.length; n++) {
      await p.waitForSelector('.partie'); const q = await p.locator('.quartier').boundingBox(), xy = (x, y) => [q.x + 4 + x / 900 * (q.width - 8), q.y + 4 + y / 1200 * (q.height - 8)]; await p.clock.runFor(16); 
      const ch = chemins[n]; let T = 0; await photo('niv' + (n + 1)); await t('touchStart', ...xy(...ch[0].slice(1)));
      for (const [i, [tt, x, y]] of ch.entries()) { await t('touchMove', ...xy(x, y)); const d = Math.max(0, Math.round((tt - T) * 1000)); if (d) await p.clock.runFor(d); T += d / 1000; if (nom === 'tablette' && i === Math.floor(ch.length * .6)) await photo('jeu' + (n + 1)); if (nom === 'telephone' && n === 2 && i === 40) await photo('jeu3'); }
      await p.clock.runFor(300); const reste = await p.evaluate(() => document.querySelectorAll('.ami:not(.su)').length); await t('touchEnd');
      await p.clock.runFor(1500); const g = await p.locator('#voile:not([hidden]) .chaine').count(); dire(g, `${nom} niveau ${n + 1}${g ? '' : ' : reste ' + reste}`); if (!g) { await photo('echec' + (n + 1)); await p.evaluate(n => localStorage.setItem('kpakpato-1', JSON.stringify({ etoiles: Object.fromEntries([...Array(n + 1).keys()].map(i => [i, 1])), son: true })), n); await p.reload(); await p.tap(`[data-i="${Math.min(7, n + 1)}"]`); continue; }
      if (n === 0 || n === 7) { await p.waitForTimeout(3600); await photo('fin' + (n + 1)); } await p.locator('.fenetre button').first().tap();
    }
    // se faire voir : foncer droit sur Karim coûte un cœur
    await p.reload(); await p.tap('[data-i="0"]'); await p.clock.runFor(50); const q = await p.locator('.quartier').boundingBox(), xy = (x, y) => [q.x + x / 900 * q.width, q.y + y / 1200 * q.height]; await t('touchStart', ...xy(450, 1080)); await t('touchMove', ...xy(450, 600)); await p.clock.runFor(1100); await photo('pris'); await p.clock.runFor(1200); dire(await p.locator('.coeurs path[fill="#ff5a5a"]').count() === 2, nom + ' être vu coûte un cœur'); await c.close();
  }));
  await b.close(); console.log(erreurs ? erreurs + ' erreur(s)' : 'Tout est bon'); process.exit(erreurs ? 1 : 0);
})();
