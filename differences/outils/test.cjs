// Joue tous les niveaux et un puzzle au doigt, sur tablette et téléphone. Usage : node outils/test.cjs [dossier des captures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ici = path.join(__dirname, '..'), sortie = process.argv[2] || require('os').tmpdir();
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const srv = http.createServer((q, r) => { const f = path.join(ici, q.url === '/' ? 'index.html' : q.url); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[f.split('.').pop()] }); r.end(fs.readFileSync(f)); }).listen(8123);
(async () => {
  const b = await chromium.launch(); let erreurs = 0; const dire = (ok, t) => { if (!ok) erreurs++; console.log(ok ? 'ok  ' : 'NON ', t); };
  for (const [nom, l, h] of [['tablette', 800, 1220], ['telephone', 360, 720], ['paysage', 1220, 740]]) {
    const c = await b.newContext({ viewport: { width: l, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage();
    p.on('pageerror', e => dire(false, nom + ' ' + e.message)); await p.goto('http://localhost:8123/'); await p.waitForTimeout(500);
    const photo = n => p.screenshot({ path: `${sortie}/${nom}_${n}.png` });
    await photo('accueil'); await p.tap('#b-diff'); await p.waitForTimeout(300); await photo('liste'); await p.tap('.carte');
    for (let n = 0; n < 12; n++) {
      await p.waitForSelector('.partie'); await p.waitForTimeout(120);
      const pts = await p.evaluate(n => { // les mêmes différences que le jeu, retrouvées par le titre
        const im = document.querySelectorAll('.toile img')[1].getBoundingClientRect(), t = document.querySelector('.partie h2').textContent, s = Object.keys(SCENES).find(k => SCENES[k].titre === t);
        const src = document.querySelectorAll('.toile img')[1].src, nb = document.querySelectorAll('.points i').length;
        const act = SCENES[s].ordre.filter(id => { rendre(s); return true; });
        return { nb, l: act.map(id => REPERES[s][id]).map(([x, y, w, h]) => [im.left + (x + w / 2) / 1200 * im.width, im.top + (y + h / 2) / 900 * im.height]), src: src.length };
      }, n);
      if (n === 1) { await p.tap('#b-ind'); await p.waitForTimeout(400); await photo('indice'); }
      if (n === 2) { await p.touchscreen.tap(pts.l[0][0], pts.l[0][1]); await p.waitForTimeout(350); await photo('trouve'); }
      for (const [x, y] of pts.l) { // touche tous les endroits possibles ; les mauvais coûtent un cœur, on continue
        if (await p.locator('#voile:not([hidden])').count()) { if (await p.getByText('Continuer').count()) await p.getByText('Continuer').tap(); else break; }
        await p.touchscreen.tap(x, y); await p.waitForTimeout(30);
        if (await p.evaluate(() => document.querySelectorAll('.coeurs path[fill="#ff5a5a"]').length === 0)) await p.waitForTimeout(800);
      }
      await p.waitForTimeout(1600); const fini = await p.locator('.fenetre .etoiles').count(); dire(fini, `${nom} niveau ${n + 1} : ${pts.nb} différences`);
      if (!fini) { await photo('bloque_' + (n + 1)); break; }
      if (n === 0) await photo('gagne'); await p.locator('.fenetre button').first().tap();
    }
    await p.reload(); dire(await p.evaluate(() => Object.keys(JSON.parse(localStorage['tchie-differences-1']).etoiles).length) === 12, nom + ' sauvegarde');
    // zoom à deux doigts
    await p.tap('#b-diff'); await p.locator('.carte').nth(7).tap(); await p.waitForTimeout(200); const cdp = await c.newCDPSession(p), r = await p.locator('.planche').first().boundingBox(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    const td = (type, e) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: e.map((k, id) => ({ x: cx + k, y: cy, id })) });
    await td('touchStart', [-30, 30]); for (let i = 1; i <= 8; i++) await td('touchMove', [-30 - i * 7, 30 + i * 7]); await td('touchEnd', []); await p.waitForTimeout(100);
    dire(await p.evaluate(() => /scale\(([2-4])/.test(document.querySelector('.toile').style.transform) && document.querySelectorAll('.coeurs path[fill="#ff5a5a"]').length === 5), nom + ' zoom sans perdre de cœur'); await photo('zoom');
    // puzzle : glisser chaque pièce à sa place
    await p.tap('#b-ret'); await p.tap('#b-ret'); await p.tap('#b-puz'); await p.waitForTimeout(200); await photo('puzzles'); await p.locator('.carte').nth(4).tap(); await p.waitForTimeout(300); await photo('puzzle');
    for (let i = 0; i < 9; i++) {
      const m = await p.evaluate(i => { const r = document.querySelector('.plateau').getBoundingClientRect(), q = document.querySelector(`.piece[data-i="${i}"]`), a = q.getBoundingClientRect(); return q.classList.contains('calee') ? null : [a.x + a.width / 2, a.y + a.height / 2, r.x + (i % 3 + .5) * r.width / 3, r.y + ((i / 3 | 0) + .5) * r.height / 3]; }, i);
      if (!m) continue; const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await t('touchStart', m[0], m[1]); await t('touchMove', (m[0] + m[2]) / 2, (m[1] + m[3]) / 2); await t('touchMove', m[2], m[3]); await t('touchEnd'); await p.waitForTimeout(230);
    }
    await p.waitForTimeout(1000); dire(await p.getByText('Tout est en place').count(), nom + ' puzzle terminé'); await photo('puzzle_fini'); await c.close();
  }
  await b.close(); srv.close(); console.log(erreurs ? erreurs + ' erreur(s)' : 'Tout est bon'); process.exit(erreurs ? 1 : 0);
})();
