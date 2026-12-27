// Les lieux. Hauteur d'un lieu = 900. Sol à partir de y = SOL.
// pieces : décor dessiné par-dessus/derrière selon z (z = profondeur, plus grand = plus devant)
// surf   : [x1, x2, y, z] où l'on peut poser des objets
// sieges : { x, y, z, pose, coiffer, bouge } où un personnage s'installe
const SOL = 620;
const F = (id, z, svg, tap) => ({ id, z, svg, tap });
const murSol = (x, w, mur, sol, plinthe) => `<g ${N}>${R(x, -2000, w, 2000 + SOL, 0, mur)}${R(x, SOL, w, 2600, 0, sol)}${R(x, SOL - 22, w, 22, 0, plinthe)}</g>`;
const carreaux = (x, w, c, pas = 150) => `<g stroke="${c}" stroke-width="4" fill="none">${fois(5, i => `<path d="M${x},${SOL + 20 + i * i * 14 + i * 34} h${w}"/>`)}${fois(Math.ceil(w / pas) + 1, i => { const a = x + i * pas; return a > x && a < x + w ? `<path d="M${a},${SOL} L${a},900"/>` : ''; })}</g>`;
const wax = (x, y, w, h, f, a, b) => `<g ${N}>${R(x, y, w, h, 0, f)}${fois(Math.floor(w / 70), i => C(x + 35 + i * 70, y + h / 2, h * .32, a) + C(x + 35 + i * 70, y + h / 2, h * .15, b))}${fois(Math.max(0, Math.floor(w / 70) - 1), i => P(`M${x + 70 + i * 70},${y + h * .2} l${h * .16},${h * .3} l${-h * .16},${h * .3} l${-h * .16},${-h * .3}Z`, b))}</g>`;
const fenetre = (x, y, w, h, nuit) => G(R(x - 12, y - 12, w + 24, h + 24, 10, '#fff') + `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice">${R(0, 0, 200, 200, 0, nuit ? '#262661' : '#8fdcf2', N)}${nuit ? C(150, 46, 20, '#fff3c4', N) + C(40, 40, 3, '#fff', N) + C(84, 70, 3, '#fff', N) + C(60, 100, 2, '#fff', N) : C(150, 46, 24, '#ffd34d', N) + E(56, 60, 34, 12, '#fff', N)}${P('M0,150 Q60,110 120,150 T200,140 V200 H0Z', nuit ? '#1f5a4c' : '#5cc26a', N)}${R(54, 96, 11, 60, 0, '#7d4a2b', N)}${P(boucles(60, 92, 36, 24, 9), nuit ? '#17473b' : '#2f9e4f', N)}</svg>` + L(`M${x + w / 2},${y} v${h} M${x},${y + h / 2} h${w}`, '#fff', 9) + R(x - 22, y + h + 8, w + 44, 16, 5, '#fff'));
const cadre = (x, y, w, h, s) => G(R(x, y, w, h, 6, '#ffb01f') + R(x + 11, y + 11, w - 22, h - 22, 3, '#fff6df', 'stroke-width="4"') + s);
const arbre = (x, y, s, f = '#2f9e4f') => `<g transform="translate(${x},${y}) scale(${s})">${G(P('M-16,0 Q-8,-50 -12,-90 L12,-90 Q8,-50 18,0Z', '#8a5233') + P(boucles(0, -132, 74, 56, 12), f) + P(boucles(-14, -146, 34, 22, 9), teinte(f, .16), N))}</g>`;
const palmier = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">${G(P('M-12,0 Q10,-90 2,-190 L18,-190 Q30,-90 16,0Z', '#a9703f') + [[-120, -160], [-100, -240], [110, -250], [135, -165]].map((a, i) => P(`M10,-190 Q${a[0] * .5},${a[1] - 46} ${a[0]},${a[1]} Q${a[0] * .5},${a[1] + 14} 10,-190Z`, i % 2 ? '#2f9e4f' : '#43b85f')).join('') + P('M10,-188 Q-34,-236 8,-292 Q50,-236 10,-188Z', '#39b35c') + C(2, -184, 11, '#7d4520') + C(22, -182, 11, '#7d4520'))}</g>`;
const nuage = (x, y, s) => `<g ${N} transform="translate(${x},${y}) scale(${s})" opacity=".9">${P(boucles(0, 0, 70, 22, 9), '#fff')}</g>`;
const ciel = (l, nuit, a = '#62cdee', b = '#ffe9b8') => `<defs><linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${nuit ? '#1b1a4b' : a}"/><stop offset="1" stop-color="${nuit ? '#5b3f8f' : b}"/></linearGradient></defs><g ${N}>${R(0, -2000, l, 2002, 0, nuit ? '#1b1a4b' : a)}${R(0, 0, l, 640, 0, 'url(#ciel)')}${nuit ? fois(34, i => C((i * 337) % l, (i * 71) % 330, 2 + i % 3, '#fff')) + C(l * .72, 120, 50, '#fff3c4') : C(l * .72, 150, 118, '#fff', 'opacity=".28"') + C(l * .72, 150, 74, '#ffd34d') + nuage(l * .2, 120, 1.3) + nuage(l * .48, 200, 1) + nuage(l * .9, 100, 1.2)}</g>`;
const guirlande = (x, w, y, nuit) => G(L(`M${x},${y} Q${x + w / 2},${y + 90} ${x + w},${y}`, O, 4)) + fois(9, i => { const t = (i + .5) / 9, a = x + w * t, b = y + 180 * t * (1 - t); return (nuit ? C(a, b + 14, 34, '#ffe28a', N + ' opacity=".35"') : '') + G(C(a, b + 14, 12, ['#ffd34d', '#ff5b86', '#7be3ff'][i % 3], 'stroke-width="4"')); });
const enseigne = (x, y, w, t, f, c = '#fff', s = 44) => G(R(x, y, w, s * 1.7, 16, f)) + T(x + w / 2, y + s * 1.2, s, c, t);
const etal = (x, w, y, f, a, b) => ({ // étal de marché : auvent derrière, table devant
  fond: G(R(x + 10, y - 330, 14, 330 + 90, 3, '#a9703f') + R(x + w - 24, y - 330, 14, 330 + 90, 3, '#a9703f')) + G(fois(Math.round(w / 60), i => { const l = w / Math.round(w / 60); return P(`M${x + i * l},${y - 390} h${l} v74 a${l / 2},24 0 0 1 ${-l},0Z`, i % 2 ? a : b); })),
  table: G(R(x, y, w, 26, 7, '#d79a58') + R(x + 12, y + 26, w - 24, 104, 0, f)) + wax(x + 15, y + 52, w - 30, 54, f, a, b),
});

const LIEUX = {
  maison: {
    nom: 'La maison', l: 2160, depart: 760,
    fond: e => murSol(0, 720, '#ff9fb2', '#c9805a', '#fff0e4') + carreaux(0, 720, '#b56d49') + murSol(720, 760, '#ffc95e', '#c9805a', '#fff0e4') + carreaux(720, 760, '#b56d49') + murSol(1480, 680, '#4fc3b5', '#f3e6cf', '#fff0e4') + carreaux(1480, 680, '#d9c7a6', 110) +
      `<g ${N}>${fois(9, i => C(50 + (i % 5) * 150, 90 + Math.floor(i / 5) * 150, 9, '#ffb8c6'))}</g>` +
      wax(724, 40, 752, 46, '#e8553f', '#ffe28a', '#3d2a7a') +
      fenetre(250, 150, 190, 210, e.nuit) + cadre(516, 170, 130, 150, perso2(560 + 21, 304, .42, 1)) +
      fenetre(830, 170, 220, 190, e.nuit) + cadre(1122, 150, 190, 130, `<g transform="translate(1217,258) scale(.8)">${palmier(0, 0, .38)}${E(0, 4, 80, 6, '#ffb01f', N)}</g>`) +
      `<g stroke="#3fab9e" stroke-width="4" fill="none">${fois(6, i => `<path d="M1484,${290 + i * 52} H2160"/>`)}${fois(12, i => `<path d="M${1500 + i * 58},290 V600"/>`)}</g>` +
      G(R(700, -2000, 34, 2000 + SOL, 0, '#fff0e4') + R(1462, -2000, 34, 2000 + SOL, 0, '#fff0e4')) +
      G(E(330, 790, 270, 56, '#fff0e4', 'stroke-width="4"') + E(330, 790, 210, 40, '#13a39a', N) + E(330, 790, 130, 24, '#ffd34d', N)) +
      G(E(1010, 800, 330, 62, '#3d4fc4', 'stroke-width="4"') + E(1010, 800, 270, 46, '#ef3e5c', N) + E(1010, 800, 190, 31, '#ffb01f', N) + E(1010, 800, 100, 16, '#3d4fc4', N)),
    pieces: e => [
      F('lit', 1, G(P('M70,650 V440 Q70,400 110,400 Q150,400 150,440 V650Z', '#8a4b2b') + R(100, 560, 380, 92, 14, '#a9623a') + R(108, 520, 366, 64, 22, '#fff6ea') + P('M130,524 q-4,-42 44,-40 q46,-2 42,38 q-44,14 -86,2Z', '#ffd34d') + R(112, 650, 26, 34, 4, '#6d3416') + R(446, 650, 26, 34, 4, '#6d3416'))),
      F('drap', 660, G(P('M262,528 Q370,512 478,530 L484,636 Q370,650 256,636Z', '#3d4fc4')) + wax(268, 566, 206, 44, '#3d4fc4', '#ffb01f', '#ff5b86')),
      F('armoire', 2, G(R(500, 340, 176, 300, 10, '#8c4bd0') + (e.f.armoire ? R(514, 356, 148, 268, 4, '#4b2380') + L('M514,390 H662', '#ffd34d', 6) + [['#ef3e5c', 526], ['#ffb01f', 560], ['#13a39a', 594], ['#ff8fb5', 624]].map(a => P(`M${a[1]},400 h28 l6,110 h-40Z`, a[0], 'stroke-width="4"')).join('') + P('M500,350 L456,376 V648 L500,630Z', '#a86ae6') + P('M676,350 L714,376 V648 L676,630Z', '#a86ae6') : R(512, 356, 72, 268, 6, '#a86ae6') + R(592, 356, 72, 268, 6, '#a86ae6') + C(574, 492, 6, '#ffd34d') + C(602, 492, 6, '#ffd34d')) + R(510, 640, 30, 22, 3, '#4b2380') + R(636, 640, 30, 22, 3, '#4b2380')), 'armoire'),
      F('sofa', 1, G(R(800, 440, 390, 170, 40, '#e8553f') + R(780, 500, 62, 156, 26, '#c93f35') + R(1148, 500, 62, 156, 26, '#c93f35') + R(836, 552, 318, 72, 20, '#ff7a5c') + L('M995,556 V620') + R(812, 654, 24, 24, 4, '#6d3416') + R(1154, 654, 24, 24, 4, '#6d3416') + `<g transform="rotate(-12 876 530)">${R(846, 500, 62, 56, 14, '#13a39a')}</g>`)),
      F('tele', 1, G(R(1262, 540, 180, 96, 10, '#8a4b2b') + R(1274, 556, 74, 62, 5, '#a9623a') + R(1356, 556, 74, 62, 5, '#a9623a') + R(1340, 516, 24, 26, 2, '#33304f') + R(1254, 366, 196, 152, 14, '#33304f') + (e.f.tele ? [R(1268, 380, 168, 124, 6, '#8fdcf2', N) + R(1268, 450, 168, 54, 0, '#43b85f', N) + `<g transform="translate(1352,492) scale(.9)">${OBJ.ballon[2]()}</g>`, R(1268, 380, 168, 124, 6, '#ffb01f', N) + perso2(1352, 500, .4, 2), R(1268, 380, 168, 124, 6, '#3d2a7a', N) + T(1352, 462, 54, '#ff8fb5', '♪ ♫')][e.f.tele - 1] : R(1268, 380, 168, 124, 6, '#5b5780', N) + L('M1286,402 L1306,392', '#8f8bb5', 6))), 'tele'),
      F('basse', 748, G(E(1010, 716, 120, 22, '#a9623a') + P('M900,728 L912,790 h16 L932,736Z M1120,728 L1108,790 h-16 L1088,736Z', '#8a4b2b') + E(1010, 712, 120, 20, '#d79a58'))),
      F('etagere', 1, G(R(1790, 224, 330, 20, 5, '#fff') + P('M1820,244 l0,26 24,-26Z M2090,244 l0,26 -24,-26Z', '#ffd34d'))),
      F('plan', 640, G(R(1716, 470, 420, 24, 6, '#fff') + R(1726, 494, 400, 146, 0, '#ff8a5c') + R(1742, 510, 92, 114, 6, '#ffa57e') + R(2024, 510, 92, 114, 6, '#ffa57e') + C(1822, 566, 5, '#fff') + C(2036, 566, 5, '#fff') + R(1846, 494, 166, 146, 0, '#5b5780') + R(1862, 534, 134, 82, 8, '#33304f') + (e.f.cuisson ? P('M1890,606 q8,-34 18,-8 q8,-40 22,-4 q10,-30 20,12Z', '#ffb01f', 'stroke-width="3"') : '') + fois(3, i => C(1886 + i * 42, 514, 7, '#ffd34d', 'stroke-width="3"')))),
      F('marmite', 641, marmite(1930, 470, e)),
      F('frigoFond', 1, G(R(1516, 262, 176, 376, 18, '#e6f4f7') + R(1530, 278, 148, 344, 8, '#bfe6ee') + L('M1530,378 H1678 M1530,478 H1678', '#fff', 8)), 'frigo'),
      F('frigo', 400, e.f.frigo ? G(P('M1516,276 L1470,300 V640 L1516,624Z', '#fff') + R(1476, 400, 9, 70, 4, '#8aa0b0', 'stroke-width="3"')) : G(R(1516, 262, 176, 376, 18, '#f4fbfd') + L('M1516,400 H1692') + R(1534, 320, 11, 58, 5, '#8aa0b0', 'stroke-width="3"') + R(1534, 424, 11, 90, 5, '#8aa0b0', 'stroke-width="3"') + C(1650, 306, 9, '#ef3e5c', 'stroke-width="3"') + P('M1640,440 l10,-18 10,18Z', '#ffd34d', 'stroke-width="3"')), 'frigo'),
    ],
    surf: e => [[1790, 2120, 224, 5], [1716, 1860, 472, 650], [2000, 2136, 472, 650], [900, 1120, 712, 750], [1262, 1442, 540, 5], ...(e.f.frigo ? [[1536, 1674, 378, 390], [1536, 1674, 476, 390], [1536, 1674, 618, 390]] : [[1530, 1680, 262, 401]])],
    sieges: [{ x: 178, y: 524, z: 600, pose: 'couche' }, { x: 912, y: 616, z: 20, pose: 'assis' }, { x: 1080, y: 616, z: 20, pose: 'assis' }],
    marmite: { x: 1930, y: 440, r: 80, pose: [2070, 471, 650] }, habiller: { x: 588, y: 560, r: 110 },
    objets: [['mangue', 1580, 378, 390], ['pasteque', 1640, 378, 390], ['poisson', 1604, 476, 390], ['tomate', 1562, 618, 390], ['oeuf', 1610, 618, 390], ['glace', 1650, 618, 390], ['riz', 1760, 472, 650], ['bissap', 1830, 224, 5], ['pain', 1920, 224, 5], ['banane', 2010, 224, 5], ['fleurs', 2080, 224, 5], ['beignets', 960, 712, 750], ['livre', 1060, 712, 750], ['radio', 1300, 540, 5], ['plante', 1236, 664], ['chat', 1210, 830], ['peluche', 620, 800], ['ballon', 220, 850]],
    gens: [['awa', 1080, 616, 'assis', 20], ['moussa', 700, 830], ['tantie', 2010, 780]],
  },

  maquis: {
    nom: 'Le maquis', l: 2100, depart: 500,
    fond: e => ciel(2100, e.nuit, '#ff9d6b', '#ffe3a0') + `<g ${N}>${P('M0,470 Q260,380 560,450 T1160,430 T1700,440 T2100,410 V640 H0Z', e.nuit ? '#3c2b63' : '#e97b62')}</g>` + palmier(1080, 620, 1.35) + palmier(1990, 620, 1.1) + `<g ${N}>${R(0, SOL, 2100, 2600, 0, '#d98a56')}${fois(40, i => E((i * 263) % 2100, 660 + (i * 97) % 230, 12 + i % 9, 4, '#c47444'))}</g>` +
      G(fois(18, i => R(1000 + i * 62, 480, 50, 146, 6, i % 2 ? '#c98a4c' : '#d79a58'))) + G(R(990, 520, 1120, 14, 3, '#a9703f')) +
      G(R(90, 250, 800, 372, 0, '#13a39a') + R(60, 250, 30, 372, 4, '#a9703f') + R(884, 250, 30, 372, 4, '#a9703f')) + wax(95, 268, 786, 50, '#0f7f79', '#ffd34d', '#ef3e5c') +
      G(P('M0,262 L90,96 L880,96 L980,262 Q960,286 940,264 Q900,290 870,264 Q820,292 780,264 Q730,290 690,264 Q640,292 600,264 Q550,290 510,264 Q460,292 420,264 Q370,290 330,264 Q280,292 240,264 Q190,290 150,264 Q110,290 70,264 Q30,288 0,262Z', '#e2b04e') + L(fois(16, i => `M${110 + i * 50},112 l${-24 + i * 3},130 `), '#b98432', 5)) +
      enseigne(236, 128, 500, 'Chez Tantie Rosine', '#ef3e5c', '#fff', 46) +
      cadre(130, 350, 150, 170, T(205, 396, 24, '#ef3e5c', 'MENU') + T(205, 430, 19, O, 'Riz gras') + T(205, 458, 19, O, 'Poisson') + T(205, 486, 19, O, 'Bissap')) + guirlande(930, 1140, 190, e.nuit),
    pieces: e => [
      F('etagere', 1, G(R(330, 400, 500, 18, 4, '#fff0d6') + fois(6, i => R(350 + i * 26, 348, 18, 52, 6, ['#ef3e5c', '#ffb01f', '#34a853'][i % 3], 'stroke-width="4"')))),
      F('comptoir', 700, G(R(100, 548, 640, 28, 8, '#ffb01f') + R(116, 576, 608, 126, 0, '#8c4bd0')) + wax(119, 606, 602, 62, '#8c4bd0', '#ff8fb5', '#ffd34d')),
      F('foyer', 700, G(R(766, 566, 150, 24, 6, '#6a6690') + R(780, 590, 122, 112, 10, '#5b5780') + P('M812,690 q6,-52 24,-14 q8,-50 26,-4 q10,-24 18,18Z', '#ff7a3c', 'stroke-width="4"'))),
      F('marmite', 701, marmite(841, 566, e)),
      ...[1140, 1600].map((x, i) => F('table' + i, 762, G(P(`M${x - 12},700 h24 v72 h-24Z`, '#fff') + E(x, 776, 56, 12, '#fff') + E(x, 692, 130, 24, i ? '#13a39a' : '#ef3e5c') + E(x, 686, 130, 23, i ? '#3fc9bd' : '#ff6b80')))),
      ...[970, 1310, 1430, 1770].map((x, i) => F('chaise' + i, 640, chaise(x, 740, ['#3d8fe0', '#ffb01f'][i % 2]))),
      F('balafon', 720, G(P('M1868,706 L1850,780 M2052,706 L2070,780', 'none', 'stroke-width="12"') + R(1850, 690, 220, 18, 6, '#8a4b2b')) + fois(7, i => `<g data-tap="note:${i}" style="cursor:pointer">${G(C(1874 + i * 29, 724, 11 - i * .6, '#d9a441', 'stroke-width="4"') + R(1861 + i * 29, 642 + i * 3, 25, 62 - i * 6, 5, ['#ef3e5c', '#ff7a3c', '#ffb01f', '#34a853', '#13a39a', '#3d4fc4', '#8c4bd0'][i]))}</g>`)),
    ],
    surf: () => [[530, 830, 400, 5], [100, 740, 550, 710], [1020, 1260, 688, 765], [1480, 1720, 688, 765]],
    sieges: [970, 1310, 1430, 1770].map(x => ({ x, y: 740, z: 645, pose: 'assis' })),
    marmite: { x: 841, y: 535, r: 85, pose: [690, 550, 710] },
    objets: [['riz', 140, 550, 710], ['tomate', 205, 550, 710], ['tomate', 255, 550, 710], ['poisson', 320, 550, 710], ['brochette', 420, 550, 710], ['pain', 520, 550, 710], ['bissap', 580, 400, 5], ['bissap', 625, 400, 5], ['radio', 760, 400, 5], ['rizgras', 1110, 688, 765], ['bissap', 1190, 688, 765], ['poissonbraise', 1600, 688, 765], ['djembe', 1910, 850], ['poule', 1390, 850], ['kora', 1010, 850]],
    gens: [['pepe', 1310, 740, 'assis', 645], ['ibou', 1770, 740, 'assis', 645]],
  },

  salon: {
    nom: 'Le salon', l: 1900, depart: 300,
    fond: e => murSol(0, 1900, '#8f6ad8', '#fbe3ea', '#fff') + `<g ${N}>${fois(60, i => R((i % 15) * 130 + (Math.floor(i / 15) % 2) * 65, SOL + Math.floor(i / 15) * 74, 65, 74, 0, '#ff9fb8'))}</g>` + `<g ${N}>${fois(14, i => R(i * 140, -2000, 60, 2598, 0, '#9d7be2'))}</g>` +
      enseigne(985, 96, 390, 'Tresses et style', '#ffb01f', '#3b2140', 42) + fenetre(1610, 180, 200, 230, e.nuit) +
      [360, 760].map(x => G(R(x - 110, 170, 220, 300, 110, '#ffd34d') + R(x - 92, 188, 184, 264, 92, '#c9f1f7') + L(`M${x - 50},270 L${x - 10},218 M${x - 56},320 L${x + 20},226`, '#fff', 9)) + fois(7, i => G(C(x - 101 * Math.cos(Math.PI * i / 6), 280 - 101 * Math.sin(Math.PI * i / 6), 9, e.nuit ? '#fff3b0' : '#fff', 'stroke-width="3"')))).join('') +
      cadre(60, 200, 130, 170, perso2(125, 352, .5, 3)),
    pieces: () => [
      F('console', 2, G(R(210, 486, 700, 22, 6, '#fff') + R(230, 508, 660, 100, 6, '#ff8fb5') + fois(4, i => R(246 + i * 162, 522, 142, 70, 6, '#ffb3cc') + C(317 + i * 162, 557, 6, '#ffd34d')))),
      ...[360, 760].map((x, i) => F('fauteuil' + i, 640, G(R(x - 10, 700, 20, 84, 0, '#8f8bb5') + E(x, 790, 64, 14, '#5b5780') + R(x - 62, 540, 124, 150, 26, '#ef3e5c') + R(x - 78, 670, 156, 40, 16, '#c92848') + R(x - 88, 624, 24, 62, 10, '#33304f') + R(x + 64, 624, 24, 62, 10, '#33304f')))),
      F('rayons', 1, G(R(1010, 210, 340, 410, 12, '#fff') + R(1026, 226, 308, 378, 4, '#ffd9e4') + R(1010, 330, 340, 16, 0, '#fff') + R(1010, 460, 340, 16, 0, '#fff'))),
      F('banc', 1, G(R(1450, 540, 330, 60, 20, '#13a39a') + R(1440, 590, 350, 48, 18, '#3fc9bd') + R(1460, 636, 22, 40, 4, '#ffd34d') + R(1748, 636, 22, 40, 4, '#ffd34d'))),
    ],
    surf: () => [[210, 910, 488, 5], [1020, 1340, 330, 5], [1020, 1340, 460, 5], [1020, 1340, 602, 5]],
    sieges: [{ x: 360, y: 700, z: 645, pose: 'assis', coiffer: 1 }, { x: 760, y: 700, z: 645, pose: 'assis', coiffer: 1 }, { x: 1530, y: 626, z: 20, pose: 'assis' }, { x: 1700, y: 626, z: 20, pose: 'assis' }],
    objets: [['peigne', 480, 488, 5], ['secheur', 580, 488, 5], ['fleurs', 260, 488, 5], ['casquette', 1100, 330, 5], ['paille', 1250, 330, 5], ['lunettes', 1080, 460, 5], ['hibiscus', 1180, 460, 5], ['couronne', 1280, 460, 5], ['casque', 1100, 602, 5], ['cadeau', 1240, 602, 5], ['telephone', 1610, 830], ['plante', 1850, 700]],
    gens: [['fatou', 760, 700, 'assis', 645], ['mimi', 560, 810]],
  },

  ecole: {
    nom: 'L’école', l: 2000, depart: 200,
    fond: e => murSol(0, 2000, '#bfe8a8', '#d9a066', '#3d8f5a') + carreaux(0, 2000, '#c48a50', 180) + `<g ${N}>${R(0, 440, 2000, 158, 0, '#6cc070')}${R(0, 432, 2000, 10, 0, '#3d8f5a')}</g>` +
      fenetre(1010, 150, 190, 210, e.nuit) + fenetre(1290, 150, 190, 210, e.nuit) +
      fois(10, i => { const x = 40 + i * 200; return G(L(`M${x},56 h200`, O, 4) + P(`M${x + 20},58 h70 l-35,52Z`, ['#ef3e5c', '#ffb01f', '#3d4fc4', '#ff8fb5', '#13a39a'][i % 5], 'stroke-width="4"') + P(`M${x + 115},58 h70 l-35,52Z`, ['#13a39a', '#8c4bd0', '#ffb01f', '#ef3e5c', '#3d4fc4'][i % 5], 'stroke-width="4"')); }) +
      G(R(170, 140, 700, 290, 10, '#a9623a') + R(188, 158, 664, 254, 4, '#23564a')) + G(R(300, 428, 440, 14, 4, '#d79a58')),
    pieces: e => [
      F('ardoise', 1, `<rect x="188" y="158" width="664" height="254" fill="transparent" data-craie="1" style="cursor:crosshair"/><g fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none">${(e.f.craie || []).map(t => `<path d="${t[1]}" stroke="${t[0]}" stroke-width="8"/>`).join('')}</g>` + (e.f.craie && e.f.craie.length ? '' : `<g pointer-events="none">${T(520, 270, 46, '#fff', 'Dessine ici')}${T(520, 326, 34, '#ffe28a', 'avec ton doigt')}</g>`)),
      ...['#ffffff', '#ffe28a', '#ff8fb5', '#7be3ff'].map((c, i) => F('c' + i, 3, G(R(330 + i * 62, 402, 48, 24, 8, c, (e.f.couleur || '#ffffff') == c ? 'stroke-width="9"' : '')), 'craie:' + c)),
      F('eponge', 3, G(R(620, 394, 84, 34, 8, '#ffb01f') + R(620, 414, 84, 14, 4, '#8c4bd0')), 'eponge'),
      F('biblio', 1, G(R(1560, 170, 330, 450, 10, '#8a4b2b') + [0, 1, 2].map(j => R(1578, 188 + j * 142, 294, 126, 3, '#5f2f19') + fois(j == 1 ? 4 : 7, i => R(1586 + i * 22, 224 + j * 142 + (i * 7) % 18, 20, 90 - (i * 7) % 18, 2, ['#ef3e5c', '#ffb01f', '#13a39a', '#8c4bd0', '#3d8fe0'][(i + j) % 5], 'stroke-width="3"'))).join(''))),
      F('bureau', 690, G(R(210, 560, 330, 24, 6, '#d79a58') + R(226, 584, 298, 106, 4, '#b9723c') + R(380, 602, 124, 34, 5, '#d08a50') + C(442, 619, 6, '#ffd34d'))),
      ...[760, 1080, 1400].map((x, i) => F('banc' + i, 690, chaise(x, 750, '#ff7a3c'))),
      ...[760, 1080, 1400].map((x, i) => F('pupitre' + i, 800, G(R(x - 108, 720, 216, 20, 6, '#ffd34d') + L(`M${x - 88},742 V812 M${x + 88},742 V812`, O, 14) + L(`M${x - 88},742 V810 M${x + 88},742 V810`, '#5b5780', 6)))),
    ],
    surf: () => [[210, 540, 562, 700], [652, 868, 722, 805], [972, 1188, 722, 805], [1292, 1508, 722, 805], [1700, 1870, 454, 5]],
    sieges: [760, 1080, 1400].map(x => ({ x, y: 742, z: 695, pose: 'assis' })),
    objets: [['livre', 260, 562, 700], ['mangue', 340, 562, 700], ['fleurs', 490, 562, 700], ['livre', 700, 722, 805], ['livre', 1140, 722, 805], ['peluche', 1760, 454, 5], ['ballon', 1700, 850], ['telephone', 1450, 722, 805]],
    gens: [['issa', 1080, 742, 'assis', 695], ['mado', 620, 790]],
  },

  fleuve: {
    nom: 'Le fleuve', l: 2300, depart: 700,
    fond: e => ciel(2300, e.nuit) + `<g ${N}>${P('M0,440 Q300,350 640,420 T1300,400 T1900,420 T2300,390 V560 H0Z', e.nuit ? '#23564a' : '#7ccf7a')}${P('M860,545 Q1100,462 1400,470 H2300 V690 H860Z', e.nuit ? '#3a4a9e' : '#3fb6dc')}${fois(16, i => R(1270 + (i * 211) % 960, 490 + (i * 37) % 140, 60 + i % 4 * 18, 6, 3, e.nuit ? '#6c7bd0' : '#9be3f5'))}${P('M0,520 Q400,480 800,520 Q1080,540 1270,640 Q1600,690 2300,650 V3200 H0Z', '#f4cf84')}${P('M0,520 Q400,480 800,520 Q1080,540 1230,640 Q1000,720 620,700 T0,730Z', e.nuit ? '#2f8a50' : '#63c766')}${fois(26, i => E(120 + (i * 283) % 2100, 750 + (i * 53) % 140, 9, 4, '#dcb163'))}</g>` + palmier(2160, 700, 1.5) + arbre(80, 560, 1.1) +
      G(P('M330,640 Q372,560 356,400 Q300,340 210,316 L220,298 Q310,312 366,344 Q352,270 300,220 L318,210 Q380,262 396,330 Q420,250 486,196 L500,208 Q450,270 438,346 Q520,318 640,318 L640,338 Q530,352 466,404 Q456,560 510,640 Q420,668 330,640Z', '#a9703f') + P(boucles(230, 296, 96, 46, 12), '#2f9e4f') + P(boucles(312, 206, 84, 44, 11), '#39b35c') + P(boucles(500, 190, 96, 48, 12), '#2f9e4f') + P(boucles(650, 316, 100, 46, 12), '#39b35c')),
    pieces: e => [
      F('manguier', 3, fois(5, i => { const [x, y] = [[190, 330], [300, 236], [470, 226], [545, 206], [690, 350]][i]; return G(P(`M${x - 13},${y - 12} q0,-16 14,-16 q16,2 14,18 q-2,16 -14,16 q-13,0 -14,-18Z`, '#ffa51f', 'stroke-width="4"')); }), 'cueille'),
      F('balancoire', 4, G(L('M588,336 V648 M668,336 V648', '#8a4b2b', 7) + R(570, 646, 116, 16, 5, '#ef3e5c'))),
      F('toboggan', 5, G(L('M868,412 V700 M930,412 V700 M868,480 H930 M868,550 H930 M868,620 H930', O, 14) + L('M868,412 V700 M930,412 V700 M868,480 H930 M868,550 H930 M868,620 H930', '#3d8fe0', 6) + R(850, 394, 110, 20, 8, '#ffb01f') + P('M946,394 C1030,420 1050,640 1180,668 L1230,668 L1230,700 L1170,700 C1010,690 990,480 936,430Z', '#ff5b86') + L('M958,392 C1040,420 1062,632 1186,656', '#ffb3cc', 6))),
      F('pirogue', 640, G(P('M1420,540 Q1450,600 1560,606 L1880,606 Q1990,600 2020,536 Q2010,660 1900,668 L1540,668 Q1430,660 1420,540Z', '#ef3e5c') + P('M1452,606 Q1700,634 1988,606 L1978,628 Q1700,654 1464,628Z', '#ffd34d', 'stroke-width="4"')) + `<g ${N}>${fois(9, i => P(`M${1500 + i * 52},622 l12,-9 12,9 -12,9Z`, '#3d4fc4'))}</g>`),
    ],
    surf: () => [],
    sieges: [{ x: 628, y: 648, z: 10, pose: 'assis', bouge: 'balance' }, { x: 905, y: 396, z: 8, pose: 'assis', bouge: 'glisse' }, { x: 1590, y: 606, z: 630, pose: 'assis' }, { x: 1730, y: 606, z: 630, pose: 'assis' }, { x: 1860, y: 606, z: 630, pose: 'assis' }],
    objets: [['seau', 1420, 780], ['ballon', 1160, 830], ['parapluie', 1830, 830], ['pasteque', 1960, 850], ['chien', 760, 780], ['oiseau', 2080, 780], ['djembe', 320, 790], ['baudruche', 1010, 800]],
    gens: [['bibi', 628, 648, 'assis', 10], ['kader', 1590, 606, 'assis', 630]],
  },

  marche: {
    nom: 'Le marché', l: 2100, depart: 200,
    fond: e => ciel(2100, e.nuit, '#5cc9e8', '#fff0c2') + `<g ${N}>${fois(9, i => R(i * 250 - 40, 330 + (i % 3) * 40, 210, 300, 0, e.nuit ? '#4a3a78' : ['#f3b78a', '#e99a7a', '#f7cd9a'][i % 3]) + R(i * 250 + 20, 400 + (i % 3) * 40, 34, 44, 4, e.nuit ? '#ffe28a' : '#b9674f') + R(i * 250 + 90, 400 + (i % 3) * 40, 34, 44, 4, e.nuit ? '#ffe28a' : '#b9674f'))}${R(0, SOL, 2100, 2600, 0, '#e5a469')}${fois(36, i => E((i * 307) % 2100, 680 + (i * 61) % 210, 14, 4, '#cf8b51'))}</g>` + arbre(1010, 640, 1.8) + guirlande(0, 1000, 60, e.nuit) + guirlande(1080, 1000, 60, e.nuit) + ETALS.map(a => a.fond).join('') + G(L('M1480,300 H1960', '#a9703f', 10)) + ['#ef3e5c', '#13a39a', '#8c4bd0', '#ffb01f'].map((c, i) => G(R(1496 + i * 114, 300, 100, 180, 4, c)) + wax(1499 + i * 114, 350, 94, 70, c, '#fff0d6', O)).join(''),
    pieces: () => [
      F('t1', 700, ETALS[0].table), F('t2', 700, ETALS[1].table), F('t3', 700, ETALS[2].table),
      ...[['mangue', 120], ['tomate', 260], ['banane', 400]].map(([t, x]) => F('tas' + t, 701, `<g>${G(P(`M${x - 58},562 L${x + 58},562 L${x + 44},602 L${x - 44},602Z`, '#c98f4c'))}${[[-34, 0], [0, 0], [34, 0], [-17, -24], [17, -24], [0, -46]].map(p => `<g transform="translate(${x + p[0]},${572 + p[1]}) scale(.72)">${G(OBJ[t][2]())}</g>`).join('')}</g>`, 'donne:' + t)),
      F('charrette', 700, G(R(1130, 620, 200, 74, 8, '#3d8fe0') + L('M1330,640 L1410,610', O, 12) + C(1180, 716, 34, '#33304f') + C(1180, 716, 12, '#ffd34d') + C(1284, 716, 34, '#33304f') + C(1284, 716, 12, '#ffd34d'))),
    ],
    surf: () => [[60, 480, 600, 710], [580, 920, 600, 710], [1490, 1950, 600, 710], [1130, 1330, 622, 705]],
    sieges: [],
    objets: [['poisson', 640, 600, 710], ['poisson', 740, 600, 710], ['oeuf', 820, 600, 710], ['riz', 880, 600, 710], ['paille', 1560, 600, 710], ['lunettes', 1660, 600, 710], ['fleurs', 1750, 600, 710], ['parapluie', 1870, 600, 710], ['pasteque', 1180, 622, 705], ['pasteque', 1270, 622, 705], ['poule', 1420, 840], ['seau', 1030, 830]],
    gens: [['aminata', 740, 660], ['jo', 300, 830]],
  },
};
const ETALS = [etal(40, 460, 600, '#13a39a', '#ffd34d', '#ef3e5c'), etal(560, 380, 600, '#3d4fc4', '#fff0d6', '#3d8fe0'), etal(1470, 500, 600, '#8c4bd0', '#ff8fb5', '#ffd34d')];

function chaise(x, y, f) { return G(L(`M${x - 40},${y + 6} L${x - 46},${y + 74} M${x + 40},${y + 6} L${x + 46},${y + 74}`, O, 14) + L(`M${x - 40},${y + 6} L${x - 46},${y + 72} M${x + 40},${y + 6} L${x + 46},${y + 72}`, f, 6) + R(x - 50, y - 150, 100, 112, 18, f) + L(`M${x - 22},${y - 124} v58 M${x},${y - 124} v58 M${x + 22},${y - 124} v58`, teinte(f, -.25), 7) + R(x - 58, y - 24, 116, 32, 12, teinte(f, .15))); }
function marmite(x, y, e) {
  const n = (e.f.marmite || []).length;
  return G(L(`M${x - 62},${y - 46} h-18 M${x + 62},${y - 46} h18`, O, 12) + P(`M${x - 62},${y - 64} h124 q4,64 -26,64 h-72 q-30,0 -26,-64Z`, '#5b5780') + E(x, y - 64, 64, 15, n ? '#d9542f' : '#33304f') + (n ? C(x - 20, y - 66, 7, '#ffb01f', N) + C(x + 16, y - 62, 6, '#34a853', N) : '') + L(`M${x - 46},${y - 38} q0,20 10,28`, '#8f8bb5', 6)) + (e.f.cuisson ? `<g class="vapeur" ${N}>${C(x - 24, y - 110, 16, '#fff', 'opacity=".7"')}${C(x + 12, y - 140, 22, '#fff', 'opacity=".6"')}${C(x - 8, y - 180, 14, '#fff', 'opacity=".5"')}</g>` : '');
}
function perso2(x, y, s, n) { return `<g transform="translate(${x},${y}) scale(${s})">${perso(GENS[n].look)}</g>`; }

// Les habitants de départ
const look = (s, h, hc, y, b, o, t1, t2, a, ta) => ({ s, h, hc, y, b, o, t1, t2, a, ta });
const GENS = [
  { id: 'awa', nom: 'Awa', look: look(2, 3, 0, 0, 0, 3, 3, 1, 0, 1) },
  { id: 'moussa', nom: 'Moussa', look: look(1, 6, 0, 0, 1, 0, 1, 3, 0, 2) },
  { id: 'tantie', nom: 'Tantie Rosine', look: look(1, 9, 0, 1, 1, 2, 0, 1, 2, 3) },
  { id: 'fatou', nom: 'Fatou', look: look(3, 4, 0, 1, 0, 2, 5, 8, 2, 2) },
  { id: 'pepe', nom: 'Pépé Issouf', look: look(1, 1, 7, 4, 0, 1, 6, 1, 7, 3) },
  { id: 'ibou', nom: 'Ibou', look: look(0, 5, 0, 4, 0, 0, 2, 9, 6, 2) },
  { id: 'mimi', nom: 'Mimi', look: look(2, 7, 1, 1, 0, 0, 8, 5, 3, 3) },
  { id: 'issa', nom: 'Issa', look: look(3, 1, 0, 0, 1, 4, 3, 9, 1, 1) },
  { id: 'mado', nom: 'Maîtresse Mado', look: look(2, 2, 0, 1, 0, 2, 2, 1, 1, 3) },
  { id: 'bibi', nom: 'Bibi', look: look(1, 3, 1, 3, 4, 0, 1, 0, 0, 0) },
  { id: 'kader', nom: 'Kader', look: look(1, 1, 0, 0, 0, 5, 7, 1, 4, 2) },
  { id: 'aminata', nom: 'Aminata', look: look(0, 9, 0, 2, 0, 2, 1, 5, 2, 3) },
  { id: 'jo', nom: 'Jo', look: look(5, 8, 2, 0, 0, 3, 7, 6, 0, 1) },
];
// Position des bâtiments sur la carte
const CARTE = [['maison', 300, 560], ['maquis', 760, 470], ['salon', 1220, 545], ['ecole', 1690, 455], ['marche', 640, 800], ['fleuve', 1500, 810]];
