// Joue chaque niveau au doigt (chemins de verifier.cjs), puis touche tous les boutons. Usage : node outils/test.cjs chemins.json dossier_captures [format]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), ici = path.join(__dirname, '..');
const chemins = JSON.parse(fs.readFileSync(process.argv[2])), sortie = process.argv[3], seul = process.argv[4]; let erreurs = 0; const dire = (ok, t) => { if (!ok) erreurs++; console.log(ok ? 'ok  ' : 'NON ', t); };
(async () => {
  const b = await chromium.launch();
  await Promise.all([['tablette', 800, 1220], ['telephone', 360, 720], ['paysage', 1220, 740]].filter(f => !seul || f[0] === seul).map(async ([nom, w, h]) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => dire(false, nom + ' ' + e.message)); await p.clock.install();
    await p.route('https://jeu.test/**', r => { const f = new URL(r.request().url()).pathname; r.fulfill({ path: path.join(ici, f === '/' ? 'index.html' : f) }); }); await p.goto('https://jeu.test/'); await p.clock.pauseAt(new Date(Date.now() + 5000)); const cdp = await c.newCDPSession(p);
    const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), photo = n => p.screenshot({ path: `${sortie}/${nom}_${n}.png`, animations: 'disabled' }), clic = s => p.locator(s).first().evaluate(e => e.click());
    const repere = async () => { const q = await p.locator('.scene').boundingBox(); return (x, y) => [q.x + x / 900 * q.width, q.y + y / 1500 * q.height]; };
    await p.waitForTimeout(500); await photo('accueil'); await clic('#b-jouer');
    for (let n = 0; n < chemins.length; n++) {
      await p.waitForSelector('.scene'); await p.clock.runFor(16); const xy = await repere(), ch = chemins[n]; let T = 0; await photo('niv' + (n + 1)); await t('touchStart', ...xy(...ch[0].slice(1)));
      for (const [i, [tt, x, y]] of ch.entries()) { await t('touchMove', ...xy(x, y)); const d = Math.max(0, Math.round((tt - T) * 1000)); if (d) await p.clock.runFor(d); T += d / 1000; if (nom === 'tablette' && i === Math.floor(ch.length * .55)) await photo('jeu' + (n + 1)); }
      await p.clock.runFor(300); await t('touchEnd'); await p.clock.runFor(1300); const g = await p.locator('.bravo').count(); dire(g, `${nom} niveau ${n + 1}`); if (!g) { await photo('echec' + (n + 1)); break; }
      if (n === 0 || n === 9) await photo('bravo' + (n + 1)); if (n < 9) await clic('.bravo nav .r');
    }
    await clic('.bravo nav button:nth-child(3)'); await p.waitForTimeout(100); dire((await p.evaluate(() => navigator.clipboard.readText())).includes('directrice'), nom + ' partager'); await clic('.bravo nav .r'); await photo('niveaux'); dire(await p.locator('.noeud:not(:disabled)').count() === 10, nom + ' niveaux ouverts'); await clic('#ret'); await clic('#b-per'); await photo('personnages'); await clic('#ret');
    await clic('#b-par'); for (const x of ['Langue', 'Aide', 'Confidentialité']) { await clic(`[data-t="${x}"]`); dire((await p.textContent('.texte')).length > 10, `${nom} ${x}`); } await clic('#r-musique'); await clic('[data-t="Aide"]'); await photo('parametres'); dire(await p.evaluate(() => JSON.parse(localStorage['kpakpato-1']).musique === false), nom + ' réglage gardé'); await clic('.reglages>.r');
    // être vu trois fois, puis pause et ampoule
    await clic('#b-niv'); await clic('[data-i="0"]'); await p.clock.runFor(30); let xy = await repere();
    for (let k = 0; k < 3; k++) { await t('touchStart', ...xy(218, 220)); await t('touchMove', ...xy(450, 640)); await p.clock.runFor(1200); await t('touchEnd'); await p.clock.runFor(500); dire(await p.locator('.pris:not([hidden]) .coeurs path[fill="#ee3b46"]').count() === 2 - k, `${nom} pris ${k + 1}`); if (!k) await photo('pris'); await clic('#voile .j'); await p.clock.runFor(30); }
    await clic('#amp'); await p.clock.runFor(100); await t('touchStart', ...xy(218, 220)); await t('touchMove', ...xy(450, 640)); await p.clock.runFor(900); dire(await p.locator('.pris').count() === 0, nom + ' ampoule'); await t('touchEnd');
    await clic('#pau'); await photo('pause'); await clic('.deuxr button:nth-child(2)'); await photo('pause_reglages'); await clic('.reglages>.r'); await clic('.pause .v'); dire(await p.locator('#voile').isHidden(), nom + ' reprendre'); await clic('#pau'); await clic('.pause .r'); dire(await p.locator('.accueil').count(), nom + ' accueil'); await c.close();
  }));
  await b.close(); console.log(erreurs ? erreurs + ' erreur(s)' : 'Tout est bon'); process.exit(erreurs ? 1 : 0);
})();
