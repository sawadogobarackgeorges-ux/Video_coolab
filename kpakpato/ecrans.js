// Les écrans dessinés de Barack : l'image entière, des zones à toucher par-dessus, et de petites retouches là où un nombre doit changer. Mesures prises sur 768 × 1376.
const place = ([x, y, l, h]) => `left:${x / 7.68}%;top:${y / 13.76}%;width:${l / 7.68}%;height:${h / 13.76}%`;
const zone = (id, b, nom, c = '') => `<button class="zone ${c}" id="${id}" style="${place(b)}" aria-label="${nom}"></button>`;
const texte = (b, t, taille, style = '', c = '') => `<div class="retouche ${c}" style="${place(b)};font-size:${taille / 7.68}cqw;${style}">${t}</div>`;
const terne = (nom, [x, y, l, h], forme) => `<i class="terne" style="${place([x, y, l, h])};background-image:url(img/${nom}.webp);background-size:${76800 / l}% ${137600 / h}%;background-position:${x / (768 - l) * 100}% ${y / (1376 - h) * 100}%;clip-path:${forme}"></i>`;
const FORME_ETOILE = 'polygon(50% 0,65% 33%,100% 38%,75% 63%,81% 100%,50% 83%,19% 100%,25% 63%,0 38%,35% 33%)';
const ecran = (nom, corps, c = '') => `<section class="ecran ${c}"><i class="flou" style="background-image:url(img/${nom}.webp)"></i><div class="toile"><img class="fond" src="img/${nom}.webp" alt="" draggable="false">${corps}</div></section>`;

const ZONES = {
  a: {
    accueil: { jouer: [185, 1022, 400, 168], defi: [265, 775, 250, 185], niv: [577, 1258, 190, 118], per: [193, 1258, 190, 118], bou: [385, 1258, 190, 118], par: [587, 18, 74, 78], pro: [676, 18, 76, 78], pieces: [76, 36, 104, 36] },
    parametres: { son: [488, 445, 142, 71], musique: [488, 549, 142, 71], vibration: [488, 653, 142, 71], langue: [140, 755, 488, 80], style: [205, 868, 358, 90], aide: [205, 976, 358, 88], propos: [205, 1083, 358, 90], ret: [245, 1254, 278, 92], croix: [664, 20, 90, 90] },
    pause: { reprendre: [186, 612, 396, 112], recommencer: [186, 748, 396, 112], accueil: [186, 886, 396, 112], son: [270, 1024, 104, 104], musique: [394, 1024, 104, 104] },
    victoire: { suivant: [80, 1062, 610, 134], accueil: [214, 1220, 342, 116], etoiles: [[118, 318, 170, 180], [278, 258, 212, 224], [482, 318, 170, 180]] },
    attrape: { reessayer: [160, 1115, 450, 116], accueil: [226, 1248, 316, 92] },
  },
  b: {
    accueil: { jouer: [192, 528, 386, 170], defi: [208, 922, 354, 94], niv: [98, 1050, 278, 104], per: [394, 1050, 276, 104], bou: [401, 1235, 98, 102], par: [133, 1235, 98, 102], pro: [269, 1235, 98, 102], pub: [537, 1235, 100, 102] },
    parametres: { son: [494, 362, 110, 59], musique: [494, 457, 110, 59], vibration: [494, 552, 110, 59], langue: [150, 635, 468, 82], style: [168, 742, 432, 86], confidentialite: [168, 846, 432, 86], propos: [168, 950, 432, 86], fermer: [234, 1137, 300, 96], ret: [114, 196, 90, 90] },
    pause: { reprendre: [168, 500, 434, 138], recommencer: [168, 662, 434, 138], accueil: [168, 824, 434, 138], son: [266, 1026, 98, 100], musique: [402, 1026, 98, 100] },
    victoire: { suivant: [106, 1116, 556, 108], accueil: [106, 1242, 270, 96], partager: [394, 1242, 268, 96], croix: [72, 96, 64, 64], etoiles: [[166, 350, 132, 132], [302, 308, 164, 160], [470, 350, 132, 132]] },
    attrape: { reessayer: [134, 1080, 502, 138], accueil: [226, 1246, 316, 86], retour: [22, 136, 86, 84], pause: [22, 28, 86, 84], son: [660, 28, 86, 84] },
  },
};
// Ceux qu'on peut choisir pour porter la rumeur : [image, nom, prix en pièces]
const HEROS = [['garcon', 'JUNIOR', 0], ['moussa', 'KOFFI', 0], ['fillette', 'TITI', 0], ['awa', 'TANTIE', 750], ['tantie', 'MAMY', 1000], ['papi', 'PÉPÉ', 1250], ['chevre', 'SAGE-BOUC', 2000], ['karim', 'KPAKPATO', 2500], ['prof', 'DIRECTEUR', 3000], ['rosalie', 'MAMA', 3500]];
