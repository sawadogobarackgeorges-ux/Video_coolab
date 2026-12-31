// Les niveaux où chaque voisin déforme la rumeur. On en prévient trois sur quatre : celui qu'on laisse de côté décide de la fin.
// e = exagère, m = entend mal, a = amoureux, p = peureux. Chaque voisin change un seul morceau de la phrase, dans n'importe quel ordre.
const GENRES = { e: ['exagère'], m: ['entend mal'], a: ['voit l’amour partout'], p: ['fait peur'] };
const DEFORME = {
  velo: {
    qui: 'Raj', voix: 'raj', debut: 'Écoute ! Un vélo roule tout seul !',
    n: ['Un vélo roule tout seul', 'Dix vélos roulent tout seuls', 'Un veau roule tout seul', 'Dix veaux roulent tout seuls'], a: [', par amour', ', par amour'], p: [', et il sort à minuit', ', et ils sortent à minuit'],
    gens: { Moussa: ['e', 'Un vélo ? Moi, j’en ai vu dix !', 'garcon'], 'Papi et Tantie': ['m', 'Comment ? Un veau ? Un petit veau ?', 'papi'], Priya: ['a', 'Oh… C’est sûrement par amour !', 'douce'], 'La chèvre': ['p', 'Bêêê ! Attention, il sort à minuit !', 'chevre'] },
    fins: { p: 'Mais non ! J’ai seulement oublié le frein.', a: 'Des veaux ? Moi, je ne descends plus de cette échelle !', m: 'Dix vélos ? Alors rendez-moi au moins le mien !', e: 'Un veau à vélo ? Et il a mis un casque, au moins ?' },
  },
  quai: {
    qui: 'Junior', voix: 'junior', debut: 'Écoute ! Un bateau est parti tout seul !',
    n: ['Un bateau est parti tout seul', 'Cent bateaux sont partis tout seuls', 'Un gâteau est parti tout seul', 'Cent gâteaux sont partis tout seuls'], a: [' rejoindre sa fiancée', ' rejoindre leurs fiancées'], p: [', et un requin le suit', ', et un requin les suit'],
    gens: { Moussa: ['e', 'Un seul ? Mais il y en avait cent !', 'garcon'], Papi: ['m', 'Un gâteau ? Quel gâteau ?', 'papi'], Fatou: ['a', 'Il va rejoindre sa fiancée, c’est sûr !', 'douce'], 'Le prof': ['p', 'Attention… Un requin le suit !', 'prof'] },
    fins: { p: 'Pardon ! J’ai juste mal fait le nœud.', a: 'Un requin qui mange cent gâteaux ? Il va avoir mal au ventre !', m: 'Cent fiancées ? Et qui va payer le mariage ?', e: 'Un gâteau amoureux ? Gardez-moi une part, alors !' },
  },
  gateau_choc: {
    qui: 'L’apprenti', voix: 'junior', debut: 'Écoute ! Le gâteau est tombé !',
    n: ['Le gâteau est tombé', 'Le gâteau de mille étages est tombé', 'Le château est tombé', 'Le château de mille étages est tombé'], a: [' amoureux du sol', ' amoureux du sol'], p: [', et depuis, il hante la boulangerie', ', et depuis, il hante la boulangerie'],
    gens: { 'L’écolier gourmand': ['e', 'Il avait au moins mille étages !', 'garcon'], 'Le mitron': ['m', 'Le château ? Quel château ?', 'mitron'], 'La cliente au panier': ['a', 'Oh ! Il est tombé… amoureux !', 'tantie'], 'Le chef pâtissier': ['p', 'Depuis, il hante ma boulangerie !', 'chef'] },
    fins: { p: 'J’ai glissé. Quelqu’un a une éponge ?', a: 'Un château fantôme en chocolat ? Moi, j’ai une cuillère !', m: 'Mille étages ? Voilà pourquoi je ne voyais plus mes pieds !', e: 'Un château ? Et c’est moi qui dois nettoyer les tours ?' },
  },
  disques: {
    qui: 'Junior', voix: 'junior', debut: 'Écoute ! Le disque de Junior est rayé !',
    n: ['Le disque de Junior est rayé', 'Les mille disques de Junior sont rayés', 'Le tigre de Junior est rayé', 'Les mille tigres de Junior sont rayés'], a: [', il chante l’amour', ', ils chantent l’amour'], p: [' et il mord la nuit', ' et ils mordent la nuit'],
    gens: { 'Le client au bonnet': ['e', 'Il en a mille ! Au moins mille !', 'bonnet'], 'Papi mélomane': ['m', 'Un tigre ? Junior a un tigre ?', 'papi'], 'La cliente à l’écharpe': ['a', 'Et il chante l’amour… Que c’est beau !', 'douce'], 'La cliente aux tresses': ['p', 'Attention, il mord la nuit !', 'tantie'] },
    fins: { p: 'Mais tous les tigres sont rayés !', a: 'Mille tigres ? Et qui achète les croquettes ?', m: 'Mes disques ne mordent pas ! Je les ai pris pour des assiettes.', e: 'Un tigre chanteur ? Il passe à quelle heure ?' },
  },
  classe: {
    qui: 'Le prof', voix: 'prof', debut: 'Écoute ! Le prof a perdu sa craie !',
    n: ['Le prof a perdu sa craie', 'Le prof a perdu toutes ses craies', 'Le prof a perdu sa raie', 'Le prof a perdu tous ses cheveux'], a: [' par chagrin d’amour', ' par chagrin d’amour'], p: [', et le tableau veut se venger', ', et le tableau veut se venger'],
    gens: { 'Le garçon au cartable': ['e', 'Il a tout perdu ! Tout, tout, tout !', 'garcon'], 'Celui à la casquette': ['m', 'Il a perdu sa raie ? Quelle raie ?', 'bonnet'], 'La fille aux tresses': ['a', 'C’est un chagrin d’amour…', 'fille'], 'La fille aux cheveux ronds': ['p', 'Le tableau va se venger !', 'fille'] },
    fins: { p: 'Mes cheveux vont très bien. Ils sont en vacances !', a: 'Qui a parlé de mes cheveux ? Interrogation surprise !', m: 'La craie est dans ma main. Contrôle de maths !', e: 'Une raie ? Sur ma tête ? Montrez-moi où !' },
  },
};
const ANNONCES = { titre: ['Kpakpato !', 'crieuse'], perroquet: ['Je répète tout ! Je répète tout !', 'perroquet'], vu: ['Hé ! Qu’est-ce que vous racontez ?', 'gardien'], perdu: ['Oh non ! On nous a vus !', 'garcon'], secret: ['La fin secrète ! Bravo !', 'crieuse'] };
// La phrase du moment : s = les genres déjà passés
const phrase = (d, s) => { const E = s.includes('e'), t = d.n[E + 2 * s.includes('m')] + (s.includes('a') ? d.a[+E] : '') + (s.includes('p') ? d.p[+E] : ''); return t + (s.length ? ' !' : '.'); };
// Toutes les paroles à enregistrer : nom du fichier -> [texte, voix]
function paroles() {
  const P = {}; for (const [k, [t, v]] of Object.entries(ANNONCES)) P[k] = [t, v];
  for (const [id, d] of Object.entries(DEFORME)) { P[id + '_0'] = [d.debut, 'chuchote']; for (const [g, t, v] of Object.values(d.gens)) P[id + '_' + g] = [t, v]; for (const g of 'emap') { P[`${id}_r${g}`] = [phrase(d, [...'emap'].filter(x => x !== g)), 'crieuse']; P[`${id}_f${g}`] = [d.fins[g], d.voix]; } }
  return P;
}
if (typeof NIVEAUX !== 'undefined') { // ces niveaux ouvrent le jeu, sans ciseaux ni anneau
  const tete = Object.keys(DEFORME).map(id => { const n = NIVEAUX.find(n => n.id === id); n.amis = n.amis.filter(a => DEFORME[id].gens[a.nom]); if (n.amis.length !== 4) throw Error(id); n.ciseaux = []; n.anneaux = []; return n; });
  NIVEAUX.sort((a, b) => (tete.indexOf(b) >= 0) - (tete.indexOf(a) >= 0) || tete.indexOf(a) - tete.indexOf(b));
}
if (typeof module !== 'undefined') module.exports = { paroles, phrase, DEFORME };
