// Vérifie que chaque niveau est faisable : cherche le chemin le plus rapide en évitant regards et passants, et donne un temps de référence.
const fs = require('fs'), vm = require('vm'), path = require('path');
const X = vm.runInNewContext(['tailles', 'niveaux'].map(f => fs.readFileSync(path.join(__dirname, `../${f}.js`), 'utf8')).join('\n') + ';({NIVEAUX,GENS,pose,passe,heurte,vu,mur,preparer,butDe,debutDe,VITESSE,ATTRAPE,ABRI,nouer,tenu,coupe,ENFILE})', { Math });
const P = 20, DT = P * 1.42 / (X.VITESSE * .7); // un doigt prudent : 70 % de la vitesse maximale
let ok = true; const seul = process.argv[3];
X.NIVEAUX.forEach((brut, i) => {
  if (seul && brut.id !== seul) return;
  const n = X.preparer(brut), NX = Math.floor(n.L / P), NY = Math.floor(n.H / P), dit = t => { ok = false; console.log(brut.id, t); };
  const centre = c => [(c % NX) * P + P / 2, (c / NX | 0) * P + P / 2], libre = Array.from({ length: NX * NY }, (_, c) => !X.mur(...centre(c), n, 24 + 6));
  if (brut.rumeur.length !== brut.amis.length + 1) dit('nombre de phrases'); for (const s of [brut.depart, ...brut.amis]) if (!s.but && !X.GENS[s[0]]) dit('sans nom ' + s[0]);
  let fait = 0, noeud = X.nouer(brut.depart, n), anneaux = [...(brut.anneaux || [])]; let t = 0, abri = X.butDe(brut.depart), reste = brut.amis.map(X.butDe), chemin = [], ici = X.debutDe(brut.depart); if (X.mur(...ici, n)) dit('départ dans un mur ' + ici); 
  let dep = [...libre.keys()].filter(c => libre[c]).sort((a, b) => Math.hypot(centre(a)[0] - ici[0], centre(a)[1] - ici[1]) - Math.hypot(centre(b)[0] - ici[0], centre(b)[1] - ici[1]))[0]; chemin.push([0, ...ici]);
  while (reste.length) {
    const an = anneaux.find(a => a.k === fait), cibles = an ? [[an.x, an.y + n.corps - 30]] : reste, touche = an ? X.ENFILE - 10 : X.ATTRAPE - 12;
    let front = new Set([dep]), but = null, k = 0, c; const etapes = [];
    for (; k < 1200 && !but; k++) {
      const T = t + k * DT, ps = [-.22, -.1, 0, .1, .22].flatMap(m => brut.v.map(v => X.pose(v, Math.max(0, T + m)))), os = [-.22, -.1, 0, .1, .22].flatMap(m => (brut.o || []).map(o => X.passe(o, Math.max(0, T + m)))), suiv = new Set(), de = new Map();
      for (const c of front) for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
        const x = c % NX + dx, y = (c / NX | 0) + dy, q = y * NX + x; if (x < 0 || y < 0 || x >= NX || y >= NY || !libre[q] || suiv.has(q)) continue;
        const [a, b] = centre(q); if (Math.hypot(a - abri[0], b - abri[1]) > X.ABRI - 6 && (ps.some(p => X.vu(p, a, b, n)) || os.some(o => X.heurte(o, a, b)) || (brut.ciseaux || []).some(z => [-.24, -.1, 0, .1, .24].some(m => X.coupe(z, T + m, noeud, X.tenu([a, b], n), 58))))) continue; suiv.add(q); de.set(q, c);
      }
      if (!suiv.size) break; etapes.push(de); front = suiv; for (const r of cibles) { c = [...front].find(c => { const [a, b] = centre(c); return Math.hypot(a - r[0], b - r[1]) < touche; }); if (c !== undefined) { but = r; break; } }
    }
    if (!but) { dit('BLOQUÉ, reste ' + JSON.stringify(reste)); break; }
    dep = c; const pts = []; for (let j = etapes.length - 1; j >= 0; j--) { pts.unshift([t + (j + 1) * DT, ...centre(c)]); c = etapes[j].get(c); }
    chemin.push(...pts); t += k * DT; abri = but; if (an) { anneaux = anneaux.filter(a => a !== an); noeud = [an.x, an.y]; } else { noeud = X.nouer(brut.amis.find(s => { const q = X.butDe(s); return q[0] === but[0] && q[1] === but[1]; }), n); reste = reste.filter(r => r !== but); fait++; }
  }
  console.log(`${i + 1} ${brut.id} : ${t.toFixed(1)} s sans erreur`); brut.chemin = chemin;
});
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(X.NIVEAUX.map(n => n.chemin)));
process.exit(ok ? 0 : 1);
