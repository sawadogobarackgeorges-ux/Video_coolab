// Les niveaux où chaque voisin déforme la rumeur. On en prévient trois sur quatre : celui qu'on laisse de côté décide de la fin.
// e = exagère, m = entend mal, a = amoureux, p = peureux. Chaque voisin change un seul morceau de la phrase, dans n'importe quel ordre.
const GENRES = { e: ['exagère'], m: ['entend mal'], a: ['voit l’amour partout'], p: ['fait peur'] };
const DEFORME = {
  velo: {
    qui: 'Raj', voix: 'raj', debut: 'Écoute ! Un vélo roule tout seul !',
    n: ['Un vélo roule tout seul', 'Dix vélos roulent tout seuls', 'Un gros veau roule tout seul', 'Dix gros veaux roulent tout seuls'], a: [', par amour', ', par amour'], p: [', et il sort à minuit', ', et ils sortent à minuit'],
    gens: { Moussa: ['e', 'Un vélo ? Moi, j’en ai vu dix !', 'garcon'], 'Papi et Tantie': ['m', 'Un veau ? Tu as dit un gros veau ?', 'papi'], Priya: ['a', 'Oh… C’est sûrement par amour !', 'douce'], 'La chèvre': ['p', 'Bêêê ! Attention, il sort à minuit !', 'chevre'] },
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
  brochettes: {
    qui: 'Junior', voix: 'junior', debut: 'Écoute ! Une brochette est tombée dans l’eau !',
    n: ['Une brochette est tombée dans l’eau', 'Cent brochettes sont tombées dans l’eau', 'Une crevette est tombée dans l’eau', 'Cent crevettes sont tombées dans l’eau'], a: [' par amour pour un poisson', ' par amour pour un poisson'], p: [', et elle va se venger', ', et elles vont se venger'],
    gens: { 'Le petit au parapluie jaune': ['e', 'J’en ai vu au moins cent !', 'garcon'], 'Mamie au guichet': ['m', 'Une crevette ? Quelle crevette ?', 'mamie'], 'Tantie au parapluie': ['a', 'Elle est tombée amoureuse d’un poisson !', 'tantie'], 'Le monsieur au parapluie bleu': ['p', 'Méfiez-vous, elle va se venger !', 'mystere'] },
    fins: { p: 'Des crevettes dans l’eau ? C’est normal, elles habitent là !', a: 'Cent crevettes en colère ? Vite, de la mayonnaise !', m: 'Mes brochettes sont mariées ? Et personne ne m’invite ?', e: 'Une crevette amoureuse ? Moi, je voulais juste manger !' },
  },
  camping: {
    qui: 'Léo', voix: 'junior', debut: 'Écoute ! Un ours a vidé la glacière !',
    n: ['Un ours a vidé la glacière', 'Vingt ours ont vidé la glacière', 'Un bus a vidé la glacière', 'Vingt bus ont vidé la glacière'], a: [' pour un dîner aux chandelles', ' pour un dîner aux chandelles'], p: [', et il revient cette nuit', ', et ils reviennent cette nuit'],
    gens: { 'Le randonneur': ['e', 'Moi, j’en ai compté vingt !', 'raj'], 'Le pêcheur barbu': ['m', 'Un bus ? Il y a un bus, ici ?', 'papi'], 'La campeuse': ['a', 'C’était pour un dîner aux chandelles…', 'douce'], 'Le garde forestier': ['p', 'Et il revient cette nuit !', 'gardien'] },
    fins: { p: 'Vingt bus ? Et ils ont tous mangé mon sandwich ?', a: 'L’ours, c’est moi. J’avais un petit creux !', m: 'Vingt ours à table ? Il va manquer des chaises !', e: 'Un bus amoureux ? Il s’arrête à quelle station ?' },
  },
  valise: {
    qui: 'Junior', voix: 'junior', debut: 'Écoute ! Junior a perdu son billet !',
    n: ['Junior a perdu son billet', 'Junior a perdu tous les billets du train', 'Junior a perdu ses pieds', 'Junior a perdu les mille pieds du train'], a: [' en pensant à sa chérie', ' en pensant à sa chérie'], p: [', et le contrôleur le cherche', ', et le contrôleur le cherche'],
    gens: { Moussa: ['e', 'Il a perdu les billets de tout le train !', 'garcon'], 'Le prof': ['m', 'Ses pieds ? Il a perdu ses pieds ?', 'prof'], 'La cuisinière': ['a', 'Il pensait encore à sa chérie !', 'tantie'], 'Tonton à la casquette bleue': ['p', 'Le contrôleur le cherche partout !', 'gardien'] },
    fins: { p: 'Un train avec mille pieds ? C’est un mille-pattes !', a: 'Mes pieds ? Ils sont là, au bout de mes jambes !', m: 'Une chérie ? Quelle chérie ? Donnez-moi son numéro !', e: 'Mes pieds vont bien. Ce sont mes chaussettes qui ont peur !' },
  },
  cravate: {
    qui: 'Rémi', voix: 'raj', debut: 'Écoute ! Rémi a renversé son café !',
    n: ['Rémi a renversé son café', 'Rémi a renversé mille cafés', 'Rémi a renversé son canapé', 'Rémi a renversé mille canapés'], a: [' pour les beaux yeux de la secrétaire', ' pour les beaux yeux de la secrétaire'], p: [', et le directeur a tout vu', ', et le directeur a tout vu'],
    gens: { 'Le livreur de cafés': ['e', 'Il en a renversé mille ! Mille !', 'bonnet'], 'Le comptable': ['m', 'Son canapé ? Au bureau ?', 'papi'], 'L’informaticien': ['a', 'C’est pour les beaux yeux de la secrétaire !', 'bonnet'], 'Monsieur le directeur': ['p', 'J’ai tout vu !', 'chef'] },
    fins: { p: 'Un canapé ? Très bonne idée, je suis fatigué !', a: 'Mille canapés ? Alors, c’est l’heure de la sieste !', m: 'Mille cafés ? Voilà pourquoi je ne dors plus !', e: 'Mon canapé est à la maison. Et je veux y retourner !' },
  },
  metro: {
    qui: 'Le monsieur pressé', voix: 'raj', debut: 'Écoute ! Le monsieur a raté son train !',
    n: ['Le monsieur a raté son train', 'Le monsieur a raté tous les trains', 'Le monsieur a raté son pain', 'Le monsieur a raté tous les pains'], a: [' à cause d’un baiser', ' à cause d’un baiser'], p: [', et le prochain passe dans cent ans', ', et les prochains passent dans cent ans'],
    gens: { 'Le garçon qui boude': ['e', 'Il les rate tous ! Tous les jours !', 'bonnet'], 'Papi au journal': ['m', 'Il a raté son pain ? Trop cuit ?', 'papi'], 'La dame au téléphone': ['a', 'C’est à cause d’un baiser, ma chérie !', 'tantie'], 'L’agent du métro': ['p', 'Le prochain passe dans cent ans !', 'gardien'] },
    fins: { p: 'Mon pain est très bon. C’est le train qui est trop cuit !', a: 'Dans cent ans ? Bon, j’ai le temps de manger !', m: 'Un baiser ? Non, c’est mon réveil qui dormait !', e: 'Mais je ne suis pas boulanger ! Laissez-moi passer !' },
  },
  phare: {
    qui: 'Le gardien', voix: 'gardien', debut: 'Écoute ! Le phare est en panne !',
    n: ['Le phare est en panne', 'Les dix phares sont en panne', 'Le canard est en panne', 'Les dix canards sont en panne'], a: [' de cœur', ' de cœur'], p: [', et un pirate arrive', ', et un pirate arrive'],
    gens: { 'L’écolier sur la colline': ['e', 'Pas un phare ! Il y en a dix !', 'garcon'], 'Papi du sentier': ['m', 'Un canard ? Quel canard ?', 'papi'], 'Tantie bras croisés': ['a', 'Une panne de cœur… Le pauvre !', 'tantie'], 'Le garçon à la casquette du phare': ['p', 'Un pirate arrive ! Je l’ai vu !', 'garcon'] },
    fins: { p: 'Dix canards tristes ? Je vais leur raconter une blague !', a: 'Un pirate ? Vite, cachez les canards !', m: 'Dix phares ? Moi, je n’ai qu’une seule ampoule !', e: 'Un canard en panne ? On le recharge où ?' },
  },
  potager: {
    qui: 'Junior', voix: 'junior', debut: 'Écoute ! Junior a cassé un tournesol !',
    n: ['Junior a cassé un tournesol', 'Junior a cassé mille tournesols', 'Junior a cassé une casserole', 'Junior a cassé mille casseroles'], a: [' pour l’offrir à une abeille', ' pour les offrir à une abeille'], p: [', et le soleil est très fâché', ', et le soleil est très fâché'],
    gens: { 'La petite du potager': ['e', 'Il en a cassé mille ! J’ai compté !', 'fille'], 'Papi à la bêche': ['m', 'Une casserole ? Dans mon jardin ?', 'papi'], 'La dame du potager': ['a', 'C’était pour l’offrir à une abeille…', 'douce'], 'Tantie du potager': ['p', 'Le soleil est très fâché !', 'tantie'] },
    fins: { p: 'Une abeille avec mille casseroles ? Elle ouvre un restaurant ?', a: 'Mille casseroles ? Quel beau concert !', m: 'Si le soleil est fâché, je sors la nuit !', e: 'L’abeille ne cuisine même pas. Elle fait du miel !' },
  },
  baleine: {
    qui: 'Junior', voix: 'junior', debut: 'Écoute ! Une baleine arrive !',
    n: ['Une baleine arrive à la plage', 'Cent baleines arrivent à la plage', 'Une reine arrive à la plage', 'Cent reines arrivent à la plage'], a: [' pour épouser Junior', ' pour épouser Junior'], p: [', et elle a très faim', ', et elles ont très faim'],
    gens: { 'Tonton à la casquette bleue': ['e', 'Moi, je vois cent baleines !', 'raj'], 'Le prof': ['m', 'Une reine ? Et ma cravate est de travers !', 'prof'], Fatou: ['a', 'Elle vient pour épouser Junior !', 'douce'], 'La cuisinière': ['p', 'Et elle a très faim !', 'tantie'] },
    fins: { p: 'Cent reines ? Mais je n’ai qu’une seule chaise !', a: 'Cent reines qui ont faim ? J’ai deux biscuits !', m: 'Je ne peux pas épouser une baleine, je ne sais pas nager !', e: 'Une reine ? Et moi qui suis venu en tongs !' },
  },
  chaussette: {
    qui: 'Junior', voix: 'junior', debut: 'Écoute ! La machine a mangé une chaussette !',
    n: ['La machine a mangé une chaussette', 'La machine a mangé toutes les chaussettes', 'La machine a mangé une fourchette', 'La machine a mangé toutes les fourchettes'], a: [' pour plaire au sèche-linge', ' pour plaire au sèche-linge'], p: [', et maintenant, elle veut les pieds', ', et maintenant, elle veut les pieds'],
    gens: { 'L’homme au panier': ['e', 'Toutes ! Elle les a toutes mangées !', 'raj'], 'Le dormeur en pyjama': ['m', 'Une fourchette ? On mange déjà ?', 'mitron'], 'Tantie qui plie': ['a', 'Elle veut plaire au sèche-linge !', 'tantie'], 'Le monsieur du comptoir': ['p', 'Maintenant, elle veut les pieds !', 'mystere'] },
    fins: { p: 'Toutes les fourchettes ? On va manger la soupe avec les doigts !', a: 'Mes pieds ? Trop tard, ils sont déjà partis en courant !', m: 'Le sèche-linge est amoureux ? Voilà pourquoi il est tout chaud !', e: 'Une fourchette ? Et le couteau, il est où ?' },
  },
  aquarium: {
    qui: 'Le photographe', voix: 'raj', debut: 'Écoute ! Un requin a souri au monsieur !',
    n: ['Un requin a souri au monsieur', 'Mille requins ont souri au monsieur', 'Un lapin a souri au monsieur', 'Mille lapins ont souri au monsieur'], a: [' et demandé sa main', ' et demandé sa main'], p: [', et il compte ses dents', ', et ils comptent leurs dents'],
    gens: { 'Le garçon au fond': ['e', 'Moi, j’ai vu mille requins !', 'garcon'], 'Papi de l’aquarium': ['m', 'Un lapin ? Quel lapin ?', 'papi'], 'La petite de l’aquarium': ['a', 'Il a demandé sa main !', 'fille'], 'Tantie du tunnel': ['p', 'Attention, il compte ses dents !', 'tantie'] },
    fins: { p: 'Mille lapins sous l’eau ? Et qui a mouillé les carottes ?', a: 'Mille lapins qui montrent les dents ? Donnez-leur une carotte !', m: 'Ma main ? Non merci, j’en ai besoin pour la photo !', e: 'Un lapin à l’aquarium ? J’ai dû me tromper de bouton !' },
  },
};
const ANNONCES = { perroquet: ['Je répète tout ! Je répète tout !', 'perroquet'], vu: ['Hé ! Qu’est-ce que vous racontez ?', 'gardien'], perdu: ['Oh non ! On nous a vus !', 'garcon'], secret: ['La fin secrète ! Bravo !', 'crieuse'] };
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
