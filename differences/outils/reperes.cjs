// Compare chaque scène avec et sans chaque différence, et écrit reperes.js (le rectangle de chaque différence).
// Usage : node outils/reperes.cjs   (à relancer après tout changement de dessin)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ici = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.setContent('<canvas></canvas>');
  for (const f of ['art', 'scenes']) await p.addScriptTag({ content: fs.readFileSync(`${ici}/${f}.js`, 'utf8') });
  const { sortie, alertes } = await p.evaluate(async () => {
    const pixels = async (nom, act) => {
      const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(rendre(nom, act, 600, 450)); await im.decode();
      const c = new OffscreenCanvas(600, 450), x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, 600, 450).data;
    };
    const sortie = {}, alertes = [];
    for (const nom in SCENES) {
      sortie[nom] = {}; const a = await pixels(nom, []), vus = [...new Set(VUS)], ordre = SCENES[nom].ordre;
      for (const i of ordre) if (!vus.includes(i)) alertes.push(`${nom}/${i} : absent du dessin`);
      for (const id of ordre) {
        const d = await pixels(nom, [id]); let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0;
        for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - d[i]) + Math.abs(a[i + 1] - d[i + 1]) + Math.abs(a[i + 2] - d[i + 2]) > 60) { const q = i / 4, x = q % 600, y = q / 600 | 0; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (n < 60) alertes.push(`${nom}/${id} : ${n} pixels changés, trop peu visible`);
        sortie[nom][id] = [x0 * 2, y0 * 2, (x1 - x0) * 2, (y1 - y0) * 2];
      }
    }
    return { sortie, alertes };
  });
  fs.writeFileSync(`${ici}/reperes.js`, '// Fichier généré par outils/reperes.cjs : [x, y, largeur, hauteur] de chaque différence.\nconst REPERES = ' + JSON.stringify(sortie, null, 1).replace(/\[\s+([^\]]+?)\s+\]/g, (_, m) => '[' + m.replace(/\s+/g, ' ') + ']') + ';\n');
  console.log(alertes.join('\n') || 'Aucune alerte'); await b.close();
})();
