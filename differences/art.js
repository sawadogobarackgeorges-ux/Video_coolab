// Boîte à dessins : tout est en SVG, repère local de chaque objet centré sur (0,0).
const K = '#2a1722';                    // couleur des contours
let ACTIFS = new Set(), VUS = [];       // différences demandées / différences rencontrées

// Une différence : renvoie la version A (originale) ou B (modifiée).
function D(id, a, b) { VUS.push(id); return ACTIFS.has(id) ? b : a; }

const T = 'stroke-linejoin="round" stroke-linecap="round"';
const P = (d, f = 'none', w = 6, x = '') => `<path d="${d}" fill="${f}" stroke="${K}" stroke-width="${w}" ${T} ${x}/>`;
const F = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
const L = (d, c = K, w = 6, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${T} ${x}/>`;
const E = (x, y, rx, ry, f, w = 6) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${w ? `stroke="${K}" stroke-width="${w}"` : ''}/>`;
const C = (x, y, r, f, w = 6) => E(x, y, r, r, f, w);
const R = (x, y, l, h, r, f, w = 6) => `<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="${r}" fill="${f}" ${w ? `stroke="${K}" stroke-width="${w}"` : ''}/>`;
const G = (x, y, s, inner, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${inner}</g>`;
const M = (x, y, s, inner) => `<g transform="translate(${x} ${y}) scale(${-s} ${s})">${inner}</g>`; // miroir
const TX = (x, y, t, taille, f = K, x2 = '') => `<text x="${x}" y="${y}" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="${taille}" text-anchor="middle" fill="${f}" ${x2}>${t}</text>`;
const membre = (d, c, w = 30) => L(d, K, w + 12) + L(d, c, w);
const fonce = (h, k = .82) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

const DEFS = `<defs>
<pattern id="wax1" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#e8402a"/><circle cx="30" cy="30" r="20" fill="#ffc21a"/><circle cx="30" cy="30" r="10" fill="#12586b"/><circle r="9" fill="#fff3d6"/><circle cx="60" r="9" fill="#fff3d6"/><circle cy="60" r="9" fill="#fff3d6"/><circle cx="60" cy="60" r="9" fill="#fff3d6"/></pattern>
<pattern id="wax2" width="56" height="56" patternUnits="userSpaceOnUse"><rect width="56" height="56" fill="#0f7f8c"/><path d="M28 4L52 28L28 52L4 28Z" fill="#ff8a1f"/><path d="M28 17L39 28L28 39L17 28Z" fill="#fff3d6"/></pattern>
<pattern id="wax3" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="#ffc21a"/><path d="M0 12Q12 0 25 12T50 12M0 37Q12 25 25 37T50 37" stroke="#b3203c" stroke-width="8" fill="none"/></pattern>
<pattern id="wax4" width="54" height="54" patternUnits="userSpaceOnUse"><rect width="54" height="54" fill="#b3203c"/><path d="M27 6Q40 27 27 48Q14 27 27 6M6 27Q27 14 48 27Q27 40 6 27" fill="#ffd45c"/></pattern>
<pattern id="briques" width="80" height="50" patternUnits="userSpaceOnUse"><path d="M0 2H80M0 27H80M20 2V27M60 27V50" stroke="#00000022" stroke-width="4"/></pattern>
</defs>`;

/* ---------- Têtes et personnages ---------- */
function oeil(x, type, r) {
  if (type === 'dort') return L(`M${x - 17} -6Q${x} 10 ${x + 17} -6`);
  if (type === 'content') return L(`M${x - 17} 2Q${x} -20 ${x + 17} 2`, K, 7);
  const g = type === 'grand' ? 1.3 : 1;
  return E(x, -8, 17 * g, 21 * g, '#fff', 5) + C(x + r[0], -8 + r[1], 9, K, 0) + C(x + r[0] + 3, -12 + r[1], 3, '#fff', 0)
    + (type === 'mefiant' ? P(`M${x - 21} -12Q${x} -38 ${x + 21} -12Z`, r[2] || '#7a4527', 5) : '');
}
const BOUCHES = {
  sourire: L('M-26 46Q0 70 26 46'),
  rire: P('M-34 42Q0 50 34 42Q30 84 0 84T-34 42Z', '#7c1f2c', 5) + F('M-29 46Q0 53 29 46L26 57Q0 62 -26 57Z', '#fff') + E(0, 77, 14, 6, '#ff7d86', 0),
  triste: L('M-22 62Q0 42 22 62'), o: E(0, 58, 13, 16, '#7c1f2c', 5), plat: L('M-20 54H20'),
  coin: L('M-22 54Q8 64 26 42'),
  dents: R(-32, 42, 64, 24, 11, '#fff', 5) + L('M-11 43V65M11 43V65', K, 3),
  langue: L('M-26 46Q0 66 26 46') + P('M-4 57Q2 86 18 76Q22 64 18 52', '#ff7d86', 5),
  bave: L('M-18 54Q0 62 18 54') + P('M17 56Q12 78 20 80T23 56', '#a9e4f5', 3),
};
const BOUTS = a => a.map(([x, y, r]) => C(x, y, r, '#221419')).join('') + a.map(([x, y, r]) => C(x, y, r - 5, '#221419', 0)).join('');

function tete(o = {}) {
  const { peau = '#7a4527', yeux = 'ouvert', bouche = 'sourire', cheveux = 'court', cc = '#221419', r = [2, 2], sourcils = '', boucle, lunettes, barbe } = o;
  let s = '';
  if (cheveux === 'afro') s += P('M-92 10C-150 -20 -140 -100 -92 -112C-70 -160 60 -165 92 -112C145 -96 146 -14 92 10Z', cc);
  if (cheveux === 'chignons') s += BOUTS([[-70, -92, 32], [70, -92, 32]]);
  if (cheveux === 'nattes') s += [-1, 1].map(k => L(`M${70 * k} -40Q${120 * k} 0 ${100 * k} 70`, cc, 22) + C(100 * k, 76, 11, '#ffc21a', 4)).join('');
  if (cheveux === 'foulard') s += P('M-30 -92C-90 -170 -10 -190 6 -110C30 -190 110 -160 40 -88Z', cc);
  s += E(-80, 6, 16, 20, peau) + E(80, 6, 16, 20, peau);
  s += P('M-78 -10C-80 -70 -45 -98 0 -98S80 -70 78 -10C78 55 45 92 0 92S-78 55 -78 -10Z', peau);
  s += E(-50, 30, 14, 9, '#ff6b5230', 0) + E(50, 30, 14, 9, '#ff6b5230', 0);
  if (barbe) s += P('M-77 14C-66 30 -52 34 -40 34Q0 22 40 34C52 34 66 30 77 14C76 66 44 98 0 98S-76 66 -77 14Z', barbe);
  if (cheveux === 'court') s += P('M-79 -18C-84 -80 -44 -106 0 -106S84 -80 79 -18C66 -34 60 -56 50 -60C20 -68 -20 -68 -50 -60C-60 -56 -66 -34 -79 -18Z', cc);
  if (['chignons', 'nattes', 'afro'].includes(cheveux)) s += P('M-79 -14C-84 -80 -44 -104 0 -104S84 -80 79 -14C62 -30 30 -44 0 -66C-30 -44 -62 -30 -79 -14Z', cc);
  if (cheveux === 'foulard') s += P('M-84 -26C-90 -92 -44 -120 0 -120S90 -92 84 -26C50 -58 -50 -58 -84 -26Z', cc) + L('M-60 -58Q0 -92 60 -58', '#00000033', 5);
  if (cheveux === 'gris') s += BOUTS([]) + P('M-79 -6C-104 -20 -98 -50 -78 -52C-72 -40 -72 -20 -79 -6ZM79 -6C104 -20 98 -50 78 -52C72 -40 72 -20 79 -6Z', '#e9e4dc');
  if (cheveux === 'casquette') s += P('M-82 -26C-84 -90 -44 -116 0 -116S84 -90 82 -26Q0 -50 -82 -26Z', cc) + P('M-70 -34Q0 -58 70 -34Q110 -30 118 -14Q60 -30 -40 -22Z', cc);
  s += oeil(-32, yeux, r) + oeil(32, yeux, r);
  if (sourcils === 'fache') s += L('M-54 -44L-16 -32M54 -44L16 -32', K, 8);
  if (sourcils === 'triste') s += L('M-52 -36L-20 -46M52 -36L20 -46', K, 7);
  if (sourcils === 'haut') s += L('M-52 -44Q-34 -58 -16 -46M52 -44Q34 -58 16 -46', K, 7);
  s += P('M-13 24Q-22 34 -10 36Q0 41 10 36Q22 34 13 24', fonce(peau), 5) + BOUCHES[bouche];
  if (lunettes) s += C(-32, -8, 29, 'none', 7) + C(32, -8, 29, 'none', 7) + L('M-4 -10Q0 -15 4 -10M-61 -10L-78 -6M61 -10L78 -6', K, 7);
  if (boucle) s += C(-84, 34, 10, boucle, 4) + C(84, 34, 10, boucle, 4);
  return s;
}

function bras(d, peau, manche) {
  const n = d.match(/-?\d+(\.\d+)?/g).map(Number), x = n.at(-2), y = n.at(-1);
  const epaule = (r, c) => C(n[0], n[1], r, c, 0);
  return membre(d, peau, 26) + (manche ? epaule(24, K) + L(d, K, 48, 'pathLength="100" stroke-dasharray="44 200" style="stroke-linecap:butt"') + L(d, manche, 36, 'pathLength="100" stroke-dasharray="41 200" style="stroke-linecap:butt"') + epaule(18, manche.startsWith('url') ? '#ffc21a' : manche) : '') + C(x, y, 19, peau);
}
// (0,0) = le cou. La tête est au-dessus, les pieds à y = 400.
function perso(x, y, s, o = {}) {
  const { peau = '#7a4527', haut = '#ff8a1f', bas = 'pantalon', cbas = '#2f4a86', b = [], bAvant = [], manche = haut, sur = '', chapeau = '', chaussure = '#fff3d6', sansJambes } = o;
  let j = '';
  if (!sansJambes) {
    if (bas === 'pagne') j = E(-34, 392, 32, 14, chaussure) + E(34, 392, 32, 14, chaussure) + P('M-84 200L-98 384Q0 402 98 384L84 200Z', cbas);
    else {
      const pli = bas === 'short' ? '44 200' : '92 200';
      j = ['M-42 220L-46 384', 'M42 220L46 384'].map(d => membre(d, peau, 34) + L(d, K, 66, `pathLength="100" stroke-dasharray="${pli}" style="stroke-linecap:butt"`) + L(d, cbas, 54, `pathLength="100" stroke-dasharray="${bas === 'short' ? '40 200' : '89 200'}" style="stroke-linecap:butt"`)).join('')
        + P('M-84 180H84V240H-84Z', cbas) + P('M-20 396H-84Q-88 368 -58 366L-26 368Z', chaussure) + P('M20 396H84Q88 368 58 366L26 368Z', chaussure);
    }
  }
  return G(x, y, s, j + b.map(d => bras(d, peau, manche)).join('') + R(-20, -24, 40, 50, 6, peau)
    + P('M-28 0C-70 4 -92 20 -94 60L-86 222Q0 236 86 222L94 60C92 20 70 4 28 0Q0 26 -28 0Z', haut)
    + sur + G(0, -92, 1, tete({ ...o, peau, r: o.r }) + chapeau) + bAvant.map(d => bras(d, peau, manche)).join(''));
}

/* ---------- Animaux ---------- */
// La chèvre : la mascotte, présente dans chaque scène. Tête vers la gauche.
function chevreTete(o = {}) {
  const { corne = true, extra = '', bouche = 'M-52 26Q-34 36 -18 26' } = o;
  return (corne ? P('M-6 -46C-12 -92 18 -112 40 -104C20 -92 16 -70 18 -44Z', '#b98a4e') + P('M22 -42C22 -82 52 -96 72 -84C52 -76 46 -58 44 -34Z', '#b98a4e') : '')
    + P('M44 -22Q92 -34 104 -6Q74 14 42 4Z', '#e9ddca') + P('M-34 52Q-34 92 -20 100Q-8 84 -8 52Z', '#e9ddca')
    + P('M-6 -50C32 -58 58 -34 54 0C50 34 20 40 -4 56C-30 66 -66 58 -70 32C-72 8 -44 0 -34 -18C-28 -34 -24 -46 -6 -50Z', '#fffaf0')
    + C(-56, 16, 4, K, 0) + L(bouche, K, 5) + E(4, -12, 15, 17, '#ffd45c', 5) + R(-7, -16, 22, 8, 4, K, 0) + extra;
}
function chevre(o = {}) {
  const pattes = [-70, -40, 60, 90].map((x, i) => membre(`M${x} 60L${x + (o.court ? [-46, 10, -6, 44][i] : 0)} 138`, i % 2 ? '#e9ddca' : '#fffaf0', 20) + C(x + (o.court ? [-46, 10, -6, 44][i] : 0), 142, 13, '#5a3b2b', 5)).join('');
  return P('M112 -20Q150 -60 146 -14Q136 6 110 6Z', '#fffaf0') + pattes
    + P('M-96 0C-96 -56 -40 -58 10 -54S122 -50 120 14C118 72 60 78 10 76S-96 70 -96 0Z', '#fffaf0')
    + (o.tache === 0 ? '' : F('M20 -50C70 -52 116 -44 112 2C92 26 40 14 20 -50Z', o.tache || '#c98a4e'))
    + G(-104, -56, 1, chevreTete(o));
}
function chat(o = {}) {
  const c = o.c || '#ff9d3c';
  return L('M46 60Q110 60 92 0', K, 26) + L('M46 60Q110 60 92 0', c, 14) + P('M-46 80C-56 10 -30 -10 0 -10S56 10 46 80Z', c) + E(0, 50, 20, 26, '#ffe3bd', 0)
    + P('M-52 -40L-48 -92L-20 -68H20L48 -92L52 -40C54 0 26 10 0 10S-54 0 -52 -40Z', c)
    + (o.dort ? L('M-32 -36Q-22 -26 -12 -36M12 -36Q22 -26 32 -36', K, 5) : E(-22, -36, 10, 12, '#d8f07a', 4) + E(22, -36, 10, 12, '#d8f07a', 4) + E(-22, -36, 3, 9, K, 0) + E(22, -36, 3, 9, K, 0))
    + F('M-7 -20H7L0 -12Z', '#d9484f') + L('M0 -12Q-6 -2 -14 -8M0 -12Q6 -2 14 -8', K, 4) + L('M-36 -18L-66 -24M-36 -12L-64 -8M36 -18L66 -24M36 -12L64 -8', K, 3) + L('M-14 80V62M14 80V62', K, 4);
}
function poule(o = {}) {
  const c = o.c || '#fff3d6';
  return L('M-6 44V72M16 44V72M-16 74H0M8 74H26', '#e08a1a', 6) + P('M50 -14Q92 -60 84 -4Q80 48 14 50C-40 50 -58 10 -46 -28L-44 -56C-40 -92 4 -90 6 -56C10 -24 30 -12 50 -14Z', c)
    + P('M-38 -78Q-46 -104 -28 -96Q-20 -114 -10 -96Q8 -102 0 -78Z', '#e8402a', 5) + P('M-46 -58L-70 -50L-45 -44Z', '#ffb01f', 5) + C(-24, -60, 5, K, 0) + L('M4 6Q26 30 50 4', K, 5) + (o.coq ? P('M58 -10Q120 -96 116 -20Q112 20 76 24Z', '#0f7f8c') : '');
}
const oiseau = (c = '#3b6fd4') => P('M-30 -4L-60 -14L-54 8Z', c, 5) + P('M-34 6C-30 -20 0 -34 20 -26C42 -24 40 10 10 20C-12 26 -34 20 -34 6Z', c, 5) + P('M34 -14L54 -8L34 -2Z', '#ffb01f', 4) + C(20, -12, 4, '#fff', 0) + L('M-10 0Q0 14 14 2', K, 4) + L('M-4 22V32M8 20V32', K, 4);

/* ---------- Fruits et objets ---------- */
const feuille = (x, y, r = 0) => G(x, y, 1, P('M0 0Q14 -22 34 -12Q22 8 0 0Z', '#4da33c', 4), r);
const mangue = (c = '#ffb01f') => P('M-26 4C-30 -24 2 -34 20 -20C36 -6 28 26 2 28C-14 28 -24 20 -26 4Z', c, 5) + F('M4 -22C24 -20 28 0 18 12C16 -6 14 -14 4 -22Z', '#e8402a88') + feuille(2, -26, -20);
const tomate = () => C(0, 0, 25, '#e8402a', 5) + P('M0 -20L-14 -28L-2 -30L2 -38L6 -29L16 -26Z', '#4da33c', 3) + E(-9, -6, 5, 7, '#ffffff66', 0);
const oignon = () => P('M0 -34Q4 -22 20 -14C36 4 20 26 0 26S-36 4 -20 -14Q-4 -22 0 -34Z', '#c9508c', 5) + L('M-8 -12Q-18 6 -6 22M8 -12Q18 6 6 22', '#8d2f5e', 3);
const ananas = () => [-34, -14, 8, 30].map(a => G(0, -34, 1, P('M-9 0Q-14 -34 0 -54Q14 -34 9 0Z', '#4da33c', 4), a)).join('') + E(0, 6, 30, 42, '#ffb01f', 5) + L('M-24 -14L20 38M-28 8L6 46M-8 -34L28 10M24 -14L-20 38M28 8L-6 46M8 -34L-28 10', '#b86a12', 3);
const bananes = (n = 5) => Array.from({ length: n }, (_, i) => G(0, 0, 1, P('M-8 0Q-26 46 4 84Q12 80 10 72Q-4 40 12 0Z', '#ffd91f', 5), (i - (n - 1) / 2) * 20)).reverse().join('') + R(-13, -14, 26, 22, 6, '#8a5a2b', 5);
const pasteque = (coupe) => E(0, 0, 66, 52, '#3f9b45') + L('M-40 -38Q-60 0 -40 38M-14 -48Q-24 0 -14 48M14 -48Q24 0 14 48M40 -38Q60 0 40 38', '#1f6a32', 8) + E(0, 0, 66, 52, 'none') + (coupe ? P('M-6 -50L50 -34Q68 0 30 34Z', '#ff5a5a', 5) + [[24, -22], [36, 0], [24, 10]].map(([x, y]) => E(x, y, 3, 5, K, 0)).join('') : '');
const panier = (c = '#d99a4a') => L('M-58 -20Q0 -110 58 -20', K, 18) + L('M-58 -20Q0 -110 58 -20', c, 8) + P('M-72 -22H72L54 52H-54Z', c) + L('M-66 0H66M-60 26H60M-36 -20L-28 50M0 -20V50M36 -20L28 50', fonce('#d99a4a'), 5) + P('M-72 -22H72L54 52H-54Z', 'none');
const seau = (c = '#2f8fd4') => L('M-46 -40Q0 -110 46 -40') + P('M-52 -40H52L38 50H-38Z', c) + E(0, -40, 52, 13, fonce(c)) + L('M-26 -12L-20 30', '#ffffff77', 7);
const bidon = (c = '#ffd01f') => P('M-46 -34Q-46 -52 -28 -52H22L50 -26V58Q50 70 38 70H-34Q-46 70 -46 58Z', c) + R(-22, -44, 36, 14, 7, fonce(c), 5) + R(26, -66, 24, 22, 5, '#e8402a', 5) + L('M-26 -6L30 50M30 -6L-26 50', fonce(c), 7);
const marmite = (contenu) => R(-104, -8, 36, 20, 8, '#4a4658') + R(68, -8, 36, 20, 8, '#4a4658') + P('M-84 -30H84V20Q80 74 40 74H-40Q-80 74 -84 20Z', '#6b667d') + contenu + E(0, -30, 84, 20, 'none') + L('M-56 6Q-52 44 -32 54', '#ffffff55', 8);
const horloge = (h, m, c = '#e8402a') => C(0, 0, 52, c) + C(0, 0, 40, '#fff', 5) + [0, 90, 180, 270].map(a => `<path d="M0 -34V-27" stroke="${K}" stroke-width="5" transform="rotate(${a})"/>`).join('') + `<path d="M0 0V-18" stroke="${K}" stroke-width="7" stroke-linecap="round" transform="rotate(${h * 30 + m / 2})"/><path d="M0 0V-28" stroke="${K}" stroke-width="5" stroke-linecap="round" transform="rotate(${m * 6})"/>` + C(0, 0, 5, K, 0);
const nuage = () => P('M-80 24C-112 20 -104 -18 -72 -14C-66 -52 -14 -56 -2 -26C22 -50 66 -34 60 -4C94 -6 94 26 66 24Z', '#fff');
const soleil = (lun) => Array.from({ length: 10 }, (_, i) => `<path d="M0 -66L-13 -50H13Z" fill="#ffb01f" stroke="${K}" stroke-width="5" stroke-linejoin="round" transform="rotate(${i * 36})"/>`).join('') + C(0, 0, 50, '#ffd91f') + (lun ? R(-38, -18, 34, 24, 9, K, 0) + R(4, -18, 34, 24, 9, K, 0) + L('M-6 -12H6', K, 6) : C(-16, -6, 5, K, 0) + C(16, -6, 5, K, 0)) + L('M-18 14Q0 30 18 14', K, 5);
const ballon = () => C(0, 0, 36, '#fff') + P('M0 -15L15 -4L9 13H-9L-15 -4Z', K, 3) + L('M0 -15V-34M15 -4L33 -11M9 13L20 29M-9 13L-20 29M-15 -4L-33 -11', K, 5);
const livre = (c) => R(-34, -11, 68, 22, 4, c, 5) + R(-26, -5, 60, 10, 2, '#fff', 3);
const sac = (c) => L('M-18 -40Q0 -66 18 -40') + R(-40, -42, 80, 88, 22, c) + R(-28, 0, 56, 34, 10, fonce(c), 5) + L('M-40 -14H40', K, 5) + R(-7, -20, 14, 16, 4, '#ffd45c', 4);
const chaise = (c) => P('M-44 -90Q0 -104 44 -90L40 0H-40Z', c) + L('M-16 -78L-15 -14M16 -78L15 -14', fonce(c), 9) + membre('M-40 10L-50 84', c, 12) + membre('M40 10L50 84', c, 12) + R(-54, -8, 108, 22, 9, c);
const maison = (l, h, c, toit, inner = '') => R(0, -h, l, h, 0, c) + P(`M-16 ${-h}L${l / 2} ${-h - 64}L${l + 16} ${-h}Z`, toit) + inner;
const fenetre = (x, y, c = '#8fdcef') => R(x, y, 50, 54, 4, c, 5) + L(`M${x + 25} ${y}V${y + 54}M${x} ${y + 27}H${x + 50}`, K, 4);
const porte = (x, y, c) => R(x, y - 96, 56, 96, 4, c, 5) + C(x + 44, y - 46, 5, '#ffd45c', 3);
const arbre = (fruits = '', c = '#4da33c') => P('M-24 160C-14 60 -30 10 -60 -30L-20 -20L0 -60L26 -16L62 -36C32 10 18 60 30 160Z', '#94623a') + P('M-150 -40C-200 -90 -140 -160 -96 -146C-80 -214 30 -220 56 -166C110 -196 190 -130 146 -72C160 -20 80 0 50 -28C20 6 -40 4 -60 -26C-90 6 -146 -4 -150 -40Z', c) + L('M-96 -90Q-70 -116 -44 -92M20 -120Q50 -146 74 -116M60 -60Q86 -80 110 -58', fonce(c), 7) + fruits;
const roue = (r = 46) => C(0, 0, r, '#38323f') + C(0, 0, r * .55, '#d5d9e0', 5) + C(0, 0, r * .16, K, 0);
const velo = (c = '#e8402a') => [-78, 78].map(x => C(x, 40, 50, 'none', 8) + L(`M${x - 48} 40H${x + 48}M${x} -8V88`, '#8a8594', 2.5)).join('') + L('M-78 40L-34 -34H50L0 40ZM-34 -34L0 40M78 40L46 -58', K, 17) + L('M-78 40L-34 -34H50L0 40ZM-34 -34L0 40M78 40L46 -58', c, 7) + L('M46 -58L20 -66M46 -58L74 -70', K, 9) + P('M-62 -44Q-34 -58 -10 -44Q-30 -36 -62 -44Z', '#38323f') + L('M-34 -36V-44', K, 7);
const bulbe = (x, y, c) => L(`M${x} ${y - 24}V${y - 10}`, K, 5) + E(x, y, 13, 17, c, 5);
const ballonFete = (c) => L('M0 44Q12 80 -4 130', K, 4) + P('M0 46C-50 20 -46 -52 0 -52S50 20 0 46L-8 56H8Z', c) + E(-16, -22, 6, 12, '#ffffff77', 0);
const poulet = () => P('M-30 14C-46 -20 -10 -44 14 -28C36 -14 30 20 6 26C-10 30 -24 26 -30 14Z', '#c9702a', 5) + L('M24 -28L50 -52', K, 18) + L('M24 -28L50 -52', '#fff3d6', 9) + C(48, -58, 8, '#fff3d6', 4) + C(57, -50, 8, '#fff3d6', 4) + L('M-12 -10Q0 -18 10 -10', '#8d4717', 4);
