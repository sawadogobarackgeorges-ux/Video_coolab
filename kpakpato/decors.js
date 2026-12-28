// Décors dessinés par le code, 900 x 1500. Les personnages sont des images posées dessus.
const TR = 'stroke="#2a1722" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const rec = (x, y, l, h, f, r = 0, t = TR) => `<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="${r}" fill="${f}" ${t}/>`;
const che = (d, f = 'none', t = TR) => `<path d="${d}" fill="${f}" ${t}/>`;
const SANS = '';
const suite = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const herbe = (x, y, c = '#4b8f36') => che(`M${x} ${y}q-5 -20 -16 -25M${x} ${y}v-32M${x} ${y}q5 -20 16 -25`, 'none', `stroke="${c}" stroke-width="6" stroke-linecap="round"`);
const nuage = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-80 24C-112 20 -104 -18 -72 -14C-66 -52 -14 -56 -2 -26C22 -50 66 -34 60 -4C94 -6 94 26 66 24Z" fill="#fff" opacity=".9"/>`;
const briques = (x, y) => [[0, 0, 46], [52, 0, 30], [18, 20, 46]].map(([a, b, l]) => rec(x + a, y + b, l, 15, '#cf8a4c', 3, 'opacity=".75"')).join('');
const fenetreFermee = (x, y) => rec(x, y, 96, 130, '#7a4a2c', 4) + rec(x + 10, y + 10, 34, 110, '#94623a', 2, SANS) + rec(x + 52, y + 10, 34, 110, '#94623a', 2, SANS) + suite(5, i => rec(x + 14, y + 20 + i * 20, 26, 6, '#6b3f24', 2, SANS) + rec(x + 56, y + 20 + i * 20, 26, 6, '#6b3f24', 2, SANS)) + rec(x - 10, y + 130, 116, 13, '#94623a', 3);

const DECORS = {
  rue(nuit) {
    return rec(0, 0, 900, 1500, 'url(#ciel)', 0, SANS) + (nuit ? suite(26, i => `<circle cx="${(i * 197) % 900}" cy="${(i * 61) % 70 + 6}" r="${2 + i % 3}" fill="#ffeeb0"/>`) : nuage(150, 46, .7) + nuage(720, 40, .9))
      + rec(-10, 84, 920, 730, 'url(#facade)') + rec(-10, 66, 920, 30, '#d9a94e', 4) + rec(-10, 438, 920, 20, '#d9a94e', 0) + rec(-10, 770, 920, 44, '#b98a4e')
      + briques(330, 130) + briques(40, 660) + briques(800, 520) + briques(610, 690) + briques(300, 500) + che('M330 250l14 34l-10 26l18 30M860 180l-16 30l12 24', 'none', 'stroke="#b98a3c" stroke-width="4" stroke-linecap="round"')
      + (nuit ? '' : fenetreFermee(20, 500)) + fenetreFermee(770, 500)
      + rec(-10, 812, 920, 74, '#c9bfae') + che('M100 814V884M270 814V884M440 814V884M610 814V884M780 814V884', 'none', 'stroke="#a89c88" stroke-width="4"') + rec(-10, 884, 920, 16, '#8f8574')
      + rec(-10, 900, 920, 330, 'url(#route)', 0, SANS) + suite(5, i => rec(20 + i * 190, 1056, 110, 14, '#f3e6c4', 6, SANS)) + rec(-10, 1226, 920, 16, '#8f8574') + rec(-10, 1242, 920, 268, 'url(#terre)', 0, SANS) + che('M-10 1242H910')
      + suite(7, i => herbe(60 + i * 135, 1300 + (i * 71) % 170)) + suite(5, i => `<ellipse cx="${120 + i * 170}" cy="${1290 + (i * 97) % 180}" rx="16" ry="7" fill="#b98a5c"/>`);
  },
  nuit() { return DECORS.rue(true); },
  parc() {
    return rec(0, 0, 900, 1500, 'url(#ciel)', 0, SANS) + nuage(200, 60, .9) + nuage(690, 50, 1) + che('M-10 190Q200 90 440 170T910 140V1510H-10Z', '#8cc152') + che('M-10 330Q300 230 910 330V1510H-10Z', 'url(#gazon)', SANS)
      + che('M430 1510C300 1300 640 1180 480 960C340 770 620 640 470 330', 'none', 'stroke="#d8b173" stroke-width="150" stroke-linecap="round"') + che('M430 1510C300 1300 640 1180 480 960C340 770 620 640 470 330', 'none', 'stroke="#ecca8e" stroke-width="122" stroke-linecap="round"')
      + suite(26, i => herbe((i * 211) % 880 + 10, 380 + (i * 173) % 1100, '#3f7f2c')) + suite(14, i => { const x = (i * 283) % 860 + 20, y = 400 + (i * 331) % 1060; return [[-7, 0], [7, 0], [0, -7], [0, 7]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="6" fill="${i % 2 ? '#fff' : '#ff8a5c'}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="5" fill="#ffc21a"/>`; });
  },
  marche() {
    return rec(0, 0, 900, 1500, 'url(#ciel)', 0, SANS) + nuage(260, 44, .8) + suite(5, i => rec(-20 + i * 190, 90 + (i % 2) * 22, 170, 130, ['#ef9a5a', '#5cc0a8', '#f0cb6c', '#8fb7d9', '#e58a7a'][i], 4) + che(`M${-34 + i * 190} ${96 + (i % 2) * 22}L${65 + i * 190} ${40 + (i % 2) * 22}L${164 + i * 190} ${96 + (i % 2) * 22}Z`, ['#a5432a', '#7a4a2c'][i % 2]))
      + rec(-10, 200, 920, 1310, 'url(#terre)', 0, SANS) + che('M-10 200H910') + che('M450 210C420 500 520 700 450 900S430 1300 460 1510M-10 940C200 880 700 1000 910 920', 'none', 'stroke="#f0c98c" stroke-width="130" stroke-linecap="round" opacity=".8"')
      + suite(18, i => herbe((i * 241) % 880 + 10, 270 + (i * 197) % 1210)) + suite(16, i => `<ellipse cx="${(i * 317) % 880 + 10}" cy="${260 + (i * 151) % 1220}" rx="${10 + i % 3 * 5}" ry="7" fill="#b98a5c"/>`);
  },
  immeuble() {
    const etage = (y, mur, bas) => rec(-10, y, 920, 480, mur, 0, SANS) + rec(-10, y + 340, 920, 130, bas, 0, SANS) + rec(-10, y + 460, 920, 26, '#7a5a3c');
    return etage(10, '#9fd8d2', '#7cbcb6') + etage(490, '#f3d48a', '#dcb866') + etage(970, '#e9a58a', '#cf8468') + rec(-10, -10, 920, 26, '#7a5a3c') + rec(-10, 1456, 920, 60, '#5a4230')
      + suite(12, i => che(`M${i * 80} 360V470`, 'none', 'stroke="#69a8a2" stroke-width="4"')) + rec(370, 90, 150, 170, '#c9f1fa', 6) + che('M445 90V260M370 175H520') + rec(60, 560, 120, 90, '#fff8e6', 4) + che('M80 630l26 -34l22 20l30 -40', 'none', 'stroke="#e8402a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"')
      + rec(700, 550, 130, 110, '#c9f1fa', 6) + che('M765 550V660') + rec(390, 1080, 130, 120, '#c9f1fa', 6) + che('M455 1080V1200') + `<circle cx="450" cy="585" r="34" fill="#fff" ${TR}/>` + che('M450 585V564M450 585H466');
  },
};
function decor(type) {
  const n = type === 'nuit', d = (id, a, b) => `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1500" preserveAspectRatio="none" class="fond"><defs>${n ? d('ciel', '#1b2350', '#33407c') : d('ciel', '#7fd0ee', '#cdeef6')}${d('facade', '#f4d27a', '#e3b04e')}${d('route', '#8d8a90', '#77747c')}${d('terre', '#e2ab6b', '#cf9250')}${d('gazon', '#9fd05e', '#74b044')}</defs>${DECORS[type](n)}</svg>`;
}
