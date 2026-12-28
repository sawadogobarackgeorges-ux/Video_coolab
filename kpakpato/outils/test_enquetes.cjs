// Joue les 18 enquêtes et essaie le tableau, le vestiaire et les écrans du troisième style. Usage : node outils/test_enquetes.cjs dossier_captures format
const { chromium } = require('playwright'), path = require('path'), ici = path.join(__dirname, '..'), [, , sortie, nom] = process.argv, [w, h] = { tablette: [800, 1220], telephone: [360, 720], paysage: [1220, 740] }[nom];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: w, height: h } }); let mal = 0; const dire = (ok, t) => { if (!ok) mal++; console.log(ok ? 'ok  ' : 'NON ', nom, t); };
  p.setDefaultTimeout(6000); p.on('pageerror', e => dire(0, e.message)); p.on('requestfailed', q => { if (q.url().includes('jeu.test')) dire(0, 'manque ' + q.url()); });
  await p.route('https://jeu.test/**', r => { const f = new URL(r.request().url()).pathname; r.fulfill({ path: path.join(ici, f === '/' ? 'index.html' : f) }); });
  const photo = async n => { await p.waitForTimeout(350); await p.screenshot({ path: `${sortie}/${nom}_e_${n}.png` }); }, clic = s => p.locator(s).first().click({ position: undefined, force: true }), sauve = () => p.evaluate(() => JSON.parse(localStorage['kpakpato-1'])), combien = s => p.locator(s).count();
  await p.goto('https://jeu.test/'); await p.evaluate(() => localStorage['kpakpato-1'] = JSON.stringify({ niveaux: { velo: 3 }, enquetes: {}, pieces: 1500, son: false, musique: false })); await p.reload(); await photo('accueil'); dire(await combien('#b-enq'), 'accueil'); await clic('#b-enq'); await photo('liste');
  const E = await p.evaluate(() => ENQUETES.map(e => ({ c: e.c, n: SCENES[e.lieu].gens.length }))); await clic('.dossier');
  for (const [i, { c, n }] of E.entries()) {
    if (i < 3) await photo('intro' + i); await clic('.feuille>.r'); if (i < 3) await photo('vide' + i);
    for (let k = 0; k < n; k++) { await clic(`.suspect[data-i="${k}"]`); } dire(await combien('.dit') === n, 'interroger ' + (i + 1)); if (i < 3) await photo('dits' + i);
    if (i === 1) { await clic('#e-ind'); await photo('indice'); await clic('#e-acc'); await clic(`.suspect[data-i="${(c + 1) % n}"]`); await photo('faux'); dire(await p.locator('.vie:not([hidden])').count() === 1, 'un cœur perdu'); await clic('#e-pau'); await photo('pause'); await clic('#q-re'); }
    await clic('#e-acc'); if (i === 0) await photo('accuse'); await clic(`.suspect[data-i="${c}"]`); dire(await combien('.aveu'), 'trouvé ' + (i + 1)); if (i < 2) await photo('trouve' + i); await clic('.bravo nav .r'); if (i < 2) await photo('victoire' + i); await clic('#v-suite');
  }
  dire(await combien('.dossiers') && Object.keys((await sauve()).enquetes).length === E.length, 'toutes gardées'); await clic('.dossier'); await clic('.feuille>.r');
  for (let k = 0; k < 3; k++) { await clic('#e-acc'); await clic(`.suspect[data-i="${k}"]`); } dire(await combien('.pris'), 'perdu'); await clic('.film'); dire(!await combien('.film'), 'film passé'); await photo('perdu'); await clic('#p-re'); dire(await combien('.feuille'), 'réessayer'); await clic('.feuille>.r'); await clic('#e-ret'); await clic('#ret');
  await p.evaluate(() => { const s = JSON.parse(localStorage['kpakpato-1']); s.pieces = 1500; localStorage['kpakpato-1'] = JSON.stringify(s); }); await p.reload();
  await clic('#b-per'); await photo('tableau'); await clic('.photo[data-h="chevre"]'); await clic('#t-ok'); dire((await sauve()).heros === 'garcon', 'demande avant achat'); await clic('#t-ok'); let s = await sauve(); dire(s.heros === 'chevre' && s.pieces === 1000, 'chèvre achetée'); await photo('tableau2');
  await clic('#t-vest'); await photo('vest0'); await clic('.rangee [data-h="garcon"]'); for (const k of ['tete', 'visage', 'habit', 'objet']) await clic('#k-' + k); await photo('vest1'); await clic('#k-tete'); await clic('#k-objet'); await photo('vest2'); await clic('#k-ok'); await clic('#k-ok'); s = await sauve(); dire(s.pieces === 600 && s.tenue.tete === 2 && s.heros === 'garcon', 'tenue équipée'); await photo('vest3');
  await clic('#k-bou'); dire(await combien('#vest'), 'boutique'); await clic('#ret'); await clic('#b-jouer'); await photo('marche'); await clic('#pau'); await photo('pause2'); await clic('#q-par'); dire(await combien('.parametres'), 'réglages depuis la pause'); await clic('#ret'); dire(await combien('.scene'), 'retour à la partie');
  await b.close(); console.log(mal ? `${mal} problème(s)` : 'Tout est bon');
})();
