// Vérifie que chaque niveau est faisable : cherche le chemin le plus rapide en évitant les regards, et donne un temps de référence.
const fs = require('fs'), vm = require('vm'), path = require('path');
const X = vm.runInNewContext(['tailles', 'niveaux'].map(f => fs.readFileSync(path.join(__dirname, `../${f}.js`), 'utf8')).join('\n') + ';({NIVEAUX,pose,vu,mur,VITESSE,ATTRAPE,visage,mursDe})', { Math });
const P = 30, NX = 30, NY = 50, DT = P * 1.42 / (X.VITESSE * .7); // un doigt prudent : 70 % de la vitesse maximale
let ok = true;
X.NIVEAUX.forEach((brut, i) => {
  const n = { ...brut, m: X.mursDe(brut), depart: X.visage(brut.depart), amis: brut.amis.map(X.visage) };
  const centre = c => [(c % NX) * P + 15, (c / NX | 0) * P + 15], libre = [...Array(NX * NY).keys()].map(c => { const [x, y] = centre(c); return ![-12, 12].some(a => [-12, 12].some(b => X.mur(x + a, y + b, n.m))); });
  for (const p of [n.depart, ...n.amis]) if (X.mur(p[0], p[1], n.m)) { ok = false; console.log('Niveau', i + 1, 'personnage dans un mur', p); }
  if (n.rumeur.length !== n.amis.length + 1) { ok = false; console.log('Niveau', i + 1, 'nombre de phrases'); }
  // glouton : à chaque étape, le voisin atteignable le plus tôt
  let t = 0, ici = n.depart, reste = [...n.amis], chemin = [];
  while (reste.length) {
    const cellule = p => (p[1] / P | 0) * NX + (p[0] / P | 0), dep = cellule(ici); let front = new Set([dep]), but = null, k = 0;
    const etapes = [];
    for (; k < 900 && !but; k++) {
      const T = t + k * DT, ps = [-.1, 0, .1].flatMap(m => n.v.map(v => X.pose(v, T + m))), suiv = new Set([dep]), de = new Map();
      for (const c of front) for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
        const x = c % NX + dx, y = (c / NX | 0) + dy, q = y * NX + x; if (x < 0 || y < 0 || x >= NX || y >= NY || !libre[q] || suiv.has(q)) continue;
        const [a, b] = centre(q); const abri = Math.hypot(a - ici[0], b - ici[1]) < 60; if (!abri && ps.some(p => X.vu(p, a, b, n.m))) continue; suiv.add(q); de.set(q, c);
      }
      etapes.push(de); front = suiv; but = reste.find(r => [...front].some(c => { const [a, b] = centre(c); return Math.hypot(a - r[0], b - r[1]) < X.ATTRAPE - 14; }));
    }
    if (!but) { ok = false; console.log('Niveau', i + 1, 'BLOQUÉ, reste', JSON.stringify(reste)); break; }
    let c = [...front].find(c => { const [a, b] = centre(c); return Math.hypot(a - but[0], b - but[1]) < X.ATTRAPE - 14; }); const pts = [];
    for (let j = etapes.length - 1; j >= 0; j--) { pts.unshift([t + j * DT, ...centre(c)]); c = etapes[j].get(c) ?? c; }
    chemin.push(...pts); t += k * DT; ici = but; reste = reste.filter(r => r !== but);
  }
  console.log(`Niveau ${i + 1} : ${t.toFixed(1)} s sans erreur`); brut.chemin = chemin;
});
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(X.NIVEAUX.map(n => n.chemin)));
process.exit(ok ? 0 : 1);
