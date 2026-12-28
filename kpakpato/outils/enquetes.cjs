// Vérifie que chaque enquête a une seule réponse, le vrai coupable. Usage : node outils/enquetes.cjs
const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '../enquetes.js'), 'utf8');
const { ENQUETES, SCENES, temoignages, possibles } = new Function(src + ';return { ENQUETES, SCENES, temoignages, possibles }')(); let mal = 0;
ENQUETES.forEach((e, i) => { const gens = SCENES[e.lieu].gens, d = temoignages(e), p = d && possibles(gens, d.dits); const ok = p?.length === 1 && p[0] === e.c && d.dits.every(([j, k, v]) => (gens[e.c][k] === v) === (j !== e.c)) && d.indices.every(([, k, v]) => gens[e.c][k] === v); if (!ok) mal++; console.log(ok ? 'ok ' : 'NON', i + 1, e.id, gens[e.c].nom, d?.dits.map(x => x[1] + (x[2] ? '+' : '-')).join(' ')); });
console.log(new Set(ENQUETES.map(e => e.id)).size, 'enquêtes,', mal, 'erreur'); process.exit(mal ? 1 : 0);
