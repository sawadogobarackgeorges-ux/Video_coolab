// Les écrans dessinés de Barack : l'image entière, des zones à toucher par-dessus, et de petites retouches là où un nombre doit changer. Mesures prises sur 768 × 1376.
const place = ([x, y, l, h]) => `left:${x / 7.68}%;top:${y / 13.76}%;width:${l / 7.68}%;height:${h / 13.76}%`;
const zone = (id, b, nom, c = '') => `<button class="zone ${c}" id="${id}" style="${place(b)}" aria-label="${nom}"></button>`;
const texte = (b, t, taille, style = '', c = '') => `<div class="retouche ${c}" style="${place(b)};font-size:${taille / 7.68}cqw;${style}">${t}</div>`;
const terne = (nom, [x, y, l, h], forme) => `<i class="terne" style="${place([x, y, l, h])};background-image:url(img/${nom}.webp);background-size:${76800 / l}% ${137600 / h}%;background-position:${x / (768 - l) * 100}% ${y / (1376 - h) * 100}%;clip-path:${forme}"></i>`;
const FORME_ETOILE = 'polygon(50% 0,65% 33%,100% 38%,75% 63%,81% 100%,50% 83%,19% 100%,25% 63%,0 38%,35% 33%)';
const ecran = (nom, corps, c = '') => `<section class="ecran ${c}"><i class="flou" style="background-image:url(img/${nom}.webp)"></i><div class="toile"><img class="fond" src="img/${nom}.webp" alt="" draggable="false">${corps}</div></section>`;

const ZONES = {
  a: {
    accueil: { enq: [262, 1194, 244, 56], jouer: [185, 1022, 400, 168], defi: [265, 775, 250, 185], niv: [577, 1258, 190, 118], per: [193, 1258, 190, 118], bou: [385, 1258, 190, 118], par: [587, 18, 74, 78], pro: [676, 18, 76, 78], pieces: [76, 36, 104, 36] },
    parametres: { son: [488, 445, 142, 71], musique: [488, 549, 142, 71], vibration: [488, 653, 142, 71], langue: [140, 755, 488, 80], style: [205, 868, 358, 90], aide: [205, 976, 358, 88], propos: [205, 1083, 358, 90], ret: [245, 1254, 278, 92], croix: [664, 20, 90, 90] },
    pause: { reprendre: [186, 612, 396, 112], recommencer: [186, 748, 396, 112], accueil: [186, 886, 396, 112], son: [270, 1024, 104, 104], musique: [394, 1024, 104, 104] },
    victoire: { suivant: [80, 1062, 610, 134], accueil: [214, 1220, 342, 116], etoiles: [[118, 318, 170, 180], [278, 258, 212, 224], [482, 318, 170, 180]] },
    attrape: { reessayer: [160, 1115, 450, 116], accueil: [226, 1248, 316, 92] },
  },
  b: {
    accueil: { enq: [258, 756, 252, 70], jouer: [192, 528, 386, 170], defi: [208, 922, 354, 94], niv: [98, 1050, 278, 104], per: [394, 1050, 276, 104], bou: [401, 1235, 98, 102], par: [133, 1235, 98, 102], pro: [269, 1235, 98, 102], pub: [537, 1235, 100, 102] },
    parametres: { son: [494, 362, 110, 59], musique: [494, 457, 110, 59], vibration: [494, 552, 110, 59], langue: [150, 635, 468, 82], style: [168, 742, 432, 86], confidentialite: [168, 846, 432, 86], propos: [168, 950, 432, 86], fermer: [234, 1137, 300, 96], ret: [114, 196, 90, 90] },
    pause: { reprendre: [168, 500, 434, 138], recommencer: [168, 662, 434, 138], accueil: [168, 824, 434, 138], son: [266, 1026, 98, 100], musique: [402, 1026, 98, 100] },
    victoire: { suivant: [106, 1116, 556, 108], accueil: [106, 1242, 270, 96], partager: [394, 1242, 268, 96], croix: [72, 96, 64, 64], etoiles: [[166, 350, 132, 132], [302, 308, 164, 160], [470, 350, 132, 132]] },
    attrape: { reessayer: [134, 1080, 502, 138], accueil: [226, 1246, 316, 86], retour: [22, 136, 86, 84], pause: [22, 28, 86, 84], son: [660, 28, 86, 84] },
  },
  c: { // les paramètres sont ceux du style a
    accueil: { jouer: [202, 1018, 366, 160], defi: [604, 872, 142, 180], niv: [278, 1192, 212, 56], per: [234, 1254, 112, 112], bou: [34, 1254, 142, 112], enq: [410, 1254, 134, 112], par: [616, 1254, 96, 112], pro: [12, 12, 200, 88], pub: [716, 10, 50, 48] },
    pause: { reprendre: [342, 748, 400, 150], recommencer: [342, 926, 190, 152], accueil: [552, 926, 190, 152], son: [410, 1136, 78, 76], musique: [505, 1136, 78, 76], par: [600, 1136, 78, 76] },
    victoire: { suivant: [136, 1182, 498, 132], etoiles: [[228, 328, 98, 102], [326, 294, 116, 116], [442, 328, 98, 102]] },
    attrape: { reessayer: [182, 1200, 406, 132], accueil: [608, 1238, 136, 74] },
  },
};
// Ceux qu'on peut choisir pour porter la rumeur : [image, nom, prix en pièces]
const HEROS = [['garcon', 'LE PETIT', 0], ['moussa', 'KOFFI', 0], ['fillette', 'TITI', 0], ['chevre', 'LA CHÈVRE', 500], ['awa', 'MAMAN CHANTAL', 750], ['tantie', 'MAMY', 1000], ['papi', 'PÉPÉ', 1250], ['karim', 'TONTON', 2500], ['prof', 'DIRECTEUR', 3000], ['rosalie', 'TATA', 3500]];
// Le tableau en liège : [image, milieu x, milieu y, largeur, hauteur, penché, couleur de l'épingle]
const PHOTOS = [['karim', 177, 433, 212, 284, -4.5, '#22a35a'], ['awa', 406, 416, 206, 288, 3.5, '#f0a41c'], ['chevre', 616, 469, 204, 286, 3, '#2a6fd0'], ['garcon', 181, 840, 208, 278, -4, '#d23aa8'], ['rosalie', 397, 871, 208, 284, -1, '#22a35a'], ['papi', 611, 862, 204, 278, 4.5, '#1c9c94']];
// Le vestiaire : la première tenue de chaque casier est offerte, les autres se gagnent
const TENUES = { tete: ['casquette', 'cone', 'theiere'], visage: ['soleil', 'soleil', 'soleil'], habit: ['#a26be0', '#4a86ea', '#e0528f'], objet: ['telephone', 'megaphone', 'banane'] }, PRIX_TENUE = 200, TEINTES = ['', '', 'hue-rotate(150deg) saturate(3)', 'sepia(1) saturate(6) hue-rotate(-12deg)'];
// Où poser les accessoires, en part de l'image : milieu de la tête, bas du chapeau, largeur de la tête, puis la main
const TETE = { garcon: [.5, .15, .8, .14, .76], moussa: [.5, .15, .9, .16, .58], fillette: [.44, .16, .76, .56, .62], awa: [.45, .19, .8, .1, .57], tantie: [.48, .17, .8, .32, .68], papi: [.45, .13, .68, .74, .62], chevre: [.48, .11, .5, .16, .64], karim: [.5, .17, .74, .1, .6], prof: [.48, .12, .74, .14, .76], rosalie: [.62, .15, .5, .14, .5] };
function accessoires(p, t) { // t = { tete, visage, objet } : numéros des tenues, 0 = rien
  const [L, H] = TAILLES[p], [cx, bas, lt, mx, my] = TETE[p], [ex, ey] = GENS[p], pose = (n, x, y, l, st = '') => { const [a, b] = TAILLES['acc_' + n], h = l * L * b / a / H; return `<img src="img/acc_${n}.webp" alt="" draggable="false" style="position:absolute;height:auto;left:${(x - l / 2) * 100}%;top:${(y === null ? bas - h : y - h / 2) * 100}%;width:${l * 100}%;${st}">`; };
  return (t.visage ? pose('soleil', ex, ey, lt * .78, TEINTES[t.visage] && `filter:${TEINTES[t.visage]}`) : '') + (t.tete ? pose(TENUES.tete[t.tete - 1], cx, null, lt * [0, 1.1, .95, .6][t.tete]) : '') + (t.objet ? pose(TENUES.objet[t.objet - 1], mx, my, lt * [0, .34, .55, .42][t.objet]) : '');
}
const habit = (p, t) => t.habit && p !== 'chevre' ? `habit_${p}_${t.habit}` : p;
