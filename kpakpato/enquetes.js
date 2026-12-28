// Le mode enquête « Trouve le Kpakpato ! ». Chacun dit la vérité sur celui qui a parlé, sauf le coupable, qui ment.
// Traits : assis, tete (porte quelque chose sur la tête), rit, jeune, objet (dans la main), femme. Un trait absent ne se voit pas bien sur l'image : on n'en parle pas.
const TRAITS = { // [vrai, faux, étiquette si vrai, étiquette si faux]
  assis: ['est assise', 'est debout', 'ASSISE', 'DEBOUT'], tete: ['porte quelque chose sur la tête', 'n’a rien sur la tête', 'CHAPEAU', 'TÊTE NUE'], rit: ['est en train de rire', 'ne rit pas du tout', 'RIT', 'NE RIT PAS'],
  jeune: ['est jeune', 'est une grande personne', 'JEUNE', 'ADULTE'], objet: ['tient quelque chose dans la main', 'n’a rien dans les mains', 'OBJET', 'MAINS VIDES'], femme: ['est une fille ou une femme', 'est un garçon ou un homme', 'FILLE', 'GARÇON'],
};
const VOIX = { Pépé: 'À mon âge, j’oublie tout, sauf ça.', Tonton: 'Mon journal est à l’envers, mais j’ai bien vu.', Titi: 'Hi hi ! Je ne dis rien. Bon, d’accord.', Léo: 'J’ai presque tout filmé !', Mamy: 'Moi, je ne parle jamais des gens. Mais bon.', 'Maman Chantal': 'Regarde-moi bien dans les yeux.', Koffi: 'Je révisais. Enfin, presque.', 'Le Directeur': 'Silence ! Je témoigne.', Fatou: 'Retiens bien, je ne répète pas.', 'Le Petit': 'Pourquoi tout le monde me regarde ?' };
const g = (nom, visage, corps, traits) => ({ nom, visage, corps, ...traits });
const SCENES = {
  village: { img: 'ecran_b_jeu', nom: 'LE VILLAGE', panneau: [20, 150, 728, 134], gens: [
    g('Maman Chantal', [447, 362, 40], [406, 318, 82, 148], { tete: 1, rit: 0, jeune: 0, objet: 0, femme: 1 }), g('Koffi', [523, 460, 38], [486, 420, 78, 150], { tete: 0, rit: 0, jeune: 1, femme: 0 }), g('Le Petit', [292, 640, 60], [212, 570, 136, 260], { tete: 1, rit: 0, jeune: 1, objet: 1, femme: 0 }),
    g('Pépé', [655, 648, 50], [608, 598, 118, 220], { tete: 0, rit: 1, jeune: 0, objet: 1, femme: 0 }), g('Mamy', [95, 760, 58], [30, 692, 126, 250], { tete: 1, rit: 1, jeune: 0, objet: 0, femme: 1 })],
    z: { retour: [26, 38, 102, 102], indice: [655, 1150, 90, 92], parler: [655, 1256, 90, 96], accuser: [508, 1222, 134, 130], coeurs: [566, 74, 184, 54], jauge: [190, 1284, 318, 42], temps: [28, 1330, 130, 30] } },
  parc: { img: 'ecran_c_parc', nom: 'LE PARC', panneau: [20, 176, 728, 136], gens: [
    g('Pépé', [160, 496, 48], [80, 450, 140, 205], { assis: 1, tete: 0, rit: 1, jeune: 0, objet: 1, femme: 0 }), g('Tonton', [598, 456, 60], [530, 414, 134, 196], { assis: 1, tete: 1, jeune: 0, objet: 1, femme: 0 }), g('Titi', [213, 700, 44], [168, 660, 90, 168], { assis: 0, tete: 0, rit: 1, jeune: 1, objet: 0, femme: 1 }),
    g('Léo', [577, 660, 42], [524, 618, 98, 184], { assis: 0, tete: 0, rit: 1, jeune: 1, objet: 1, femme: 0 }), g('Mamy', [455, 797, 46], [402, 758, 102, 192], { assis: 0, tete: 1, rit: 1, jeune: 0, objet: 0, femme: 1 }), g('Maman Chantal', [667, 876, 50], [588, 830, 134, 222], { assis: 1, tete: 1, rit: 0, jeune: 0, objet: 0, femme: 1 }),
    g('Koffi', [163, 965, 48], [122, 922, 92, 194], { assis: 0, tete: 0, rit: 0, jeune: 1, femme: 0 })],
    z: { indice: [34, 1130, 172, 138], accuser: [226, 1144, 316, 126], parler: [562, 1160, 172, 108], pause: [698, 28, 56, 56], score: [120, 118, 76, 36], temps: [594, 36, 84, 38], ternes: [[590, 116, 48, 42], [643, 116, 48, 42], [696, 116, 48, 42]] } },
  maquis: { img: 'ecran_c_maquis', nom: 'LE MAQUIS', panneau: [20, 330, 728, 136], gens: [
    g('Le Directeur', [104, 655, 52], [44, 600, 134, 238], { tete: 0, rit: 0, jeune: 0, objet: 1, femme: 0 }), g('Fatou', [280, 655, 56], [212, 594, 126, 240], { tete: 0, rit: 0, jeune: 0, objet: 0, femme: 1 }), g('Koffi', [541, 662, 42], [498, 618, 96, 116], { tete: 0, jeune: 1, objet: 0, femme: 0 }),
    g('Léo', [638, 660, 38], [598, 620, 76, 112], { haut: 34, tete: 0, rit: 1, jeune: 1, objet: 0, femme: 0 }), g('Titi', [711, 682, 40], [676, 638, 84, 204], { tete: 0, rit: 1, jeune: 1, objet: 0, femme: 1 }), g('Le Petit', [522, 828, 70], [446, 748, 160, 360], { tete: 1, rit: 0, jeune: 1, objet: 1, femme: 0 })],
    z: { indice: [98, 1228, 164, 128], accuser: [262, 1210, 246, 148], parler: [508, 1228, 164, 128], pause: [10, 1286, 76, 78], menu: [684, 1286, 76, 78], jauge: [203, 215, 366, 42], temps: [360, 278, 92, 36], coeurs: [606, 172, 146, 42] } },
};
const e = (lieu, c, rumeur, aveu) => ({ id: lieu + c, lieu, c, rumeur, aveu }); // c = numéro du coupable
const ENQUETES = [
  e('village', 4, 'Le gâteau de la fête a été acheté en boutique.', 'J’ai vu l’étiquette. Je l’ai même gardée.'),
  e('parc', 0, 'Le maire dort avec ses chaussures.', 'Je l’ai vu par la fenêtre. Je cherchais les miennes.'),
  e('maquis', 5, 'Le mot de passe du wifi, c’est « mot de passe ».', 'Je l’ai dit à une seule personne. Elle a trois cents amis.'),
  e('village', 1, 'La cloche de l’école avance de dix minutes.', 'C’est moi qui l’ai réglée. Pour aider tout le monde.'),
  e('parc', 4, 'Le chien du gardien a peur des chats.', 'Il se cache chez moi. Avec mon chat.'),
  e('maquis', 1, 'Le poulet du menu est un poisson.', 'Il avait des arêtes. Et l’air de savoir nager.'),
  e('village', 3, 'Le médecin a peur des piqûres.', 'Il a crié avant moi.'),
  e('parc', 1, 'Le boulanger achète son pain au supermarché.', 'C’était dans mon journal. Bon, je l’avais écrit au stylo.'),
  e('maquis', 4, 'La tante de Léo parle à ses plantes, et elles répondent.', 'C’était moi, cachée derrière le pot.'),
  e('village', 2, 'Le coq du voisin se réveille à midi.', 'Je le sais, on se lève à la même heure.'),
  e('parc', 5, 'Le coiffeur du quartier porte une perruque.', 'Elle est tombée dans ma soupe.'),
  e('maquis', 0, 'Le chef du maquis commande son repas ailleurs.', 'J’ai croisé le livreur. Il s’est trompé de table.'),
  e('parc', 6, 'Le directeur a eu zéro en dictée.', 'J’ai trouvé son cahier de 1974.'),
  e('maquis', 3, 'Le champion du quartier ne court que sous la pluie.', 'Il avait oublié son parapluie. Depuis, il s’entraîne.'),
  e('village', 0, 'Le chef du village ronfle plus fort que le moulin.', 'J’habite à côté. Je croyais qu’on préparait la farine.'),
  e('parc', 3, 'La fontaine du parc coule à l’eau minérale.', 'J’ai goûté. Elle a surtout un goût de canard.'),
  e('maquis', 2, 'Le manguier appartient aux chauves-souris.', 'Elles y sont toutes les nuits. Elles ont même leurs places.'),
  e('parc', 2, 'La maîtresse copie les réponses au dos du livre.', 'Normal, c’est moi qui lui ai prêté le livre.'),
];
const possibles = (gens, dits) => gens.map((_, x) => x).filter(x => dits.every(([i, k, v]) => gens[x][k] === undefined || (gens[x][k] === v) === (i !== x))); // i = -1 pour un indice, toujours vrai
function temoignages({ lieu, c }) { // ce que chacun répond : une seule personne colle avec tout
  const gens = SCENES[lieu].gens, moi = gens[c], T = Object.keys(TRAITS).filter(k => moi[k] !== undefined && gens.some(q => q[k] !== undefined && q[k] !== moi[k]));
  for (let s = c; s < c + 400; s++) {
    const dits = gens.map((_, i) => { const k = T[(i * (1 + s % 3) + s + (s / 7 | 0) * (i % 2)) % T.length]; return [i, k, i === c ? 1 - moi[k] : moi[k]]; }), hs = [T[(s + 1) % T.length], T[(s + 3) % T.length]];
    if (hs[0] !== hs[1] && new Set(dits.map(d => d[1])).size > 2 && possibles(gens, dits).length === 1) return { dits, indices: hs.map(k => [-1, k, moi[k]]) };
  }
}
