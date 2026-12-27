// Dessins de Yiriville : tout est du SVG écrit ici, aucun fichier image.
// Origine (0,0) d'un dessin = le milieu du bas, là où il touche le sol.
const O = '#3b2140'; // couleur des contours
const R = (x, y, w, h, r, f, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
const C = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const E = (x, y, a, b, f, e = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`;
const P = (d, f, e = '') => `<path d="${d}" fill="${f}" ${e}/>`;
const L = (d, c = O, w = 5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const T = (x, y, s, f, t, e = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" stroke="none" text-anchor="middle" font-family="'Lilita One',sans-serif" ${e}>${t}</text>`;
const N = 'stroke="none"';
const G = (s, e = '') => `<g stroke="${O}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" ${e}>${s}</g>`;
const fois = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

function teinte(hex, k) { // k<0 : plus foncé, k>0 : plus clair
  const n = parseInt(hex.slice(1), 16), v = k < 0 ? 0 : 255, a = Math.abs(k);
  return '#' + [n >> 16, n >> 8 & 255, n & 255].map(c => Math.round(c + (v - c) * a).toString(16).padStart(2, '0')).join('');
}
function boucles(cx, cy, rx, ry, n) { // contour en petites boucles (cheveux crépus, feuillage)
  const p = i => [cx + rx * Math.cos(i / n * 2 * Math.PI), cy + ry * Math.sin(i / n * 2 * Math.PI)].map(v => +v.toFixed(1));
  const r = +(Math.PI * (rx + ry) / 2 / n * 1.12).toFixed(1);
  let d = 'M' + p(0);
  for (let i = 1; i <= n; i++) d += `A${r},${r} 0 0 1 ${p(i)}`;
  return d + 'Z';
}

/* ---------- Personnages ---------- */
const PEAUX = ['#4a2a1e', '#6b3d27', '#8a5233', '#ad6e45', '#d29a6c', '#f2c9a0'];
const CHEVEUX = ['#1f1722', '#4a2a22', '#8a4a24', '#d98a2b', '#d6355c', '#7a3fc0', '#1f8fa8', '#d9d3d6'];
const TISSUS = ['#ef3e5c', '#ffb01f', '#13a39a', '#3d4fc4', '#ff7a3c', '#8c4bd0', '#ffffff', '#34a853', '#ff8fb5', '#33304f'];
const COIFFURES = ['Rasé', 'Court', 'Afro', 'Deux boules', 'Tresses', 'Locks', 'Carré haut', 'Chignon', 'Longs', 'Foulard'];
const YEUX = ['Ronds', 'Longs cils', 'Rieurs', 'Étoiles', 'Calmes'];
const BOUCHES = ['Sourire', 'Grand rire', 'Petite', 'Moue', 'Langue'];
const TENUES = ['T-shirt', 'Boubou', 'Robe pagne', 'Salopette', 'Uniforme', 'Maillot'];
const ACCESSOIRES = ['Rien', 'Lunettes', 'Boucles d’oreilles', 'Fleur', 'Casquette', 'Chapeau de paille', 'Casque audio', 'Barbe', 'Couronne'];
const TAILLES = ['Petit', 'Enfant', 'Ado', 'Adulte'];
const ECHELLES = [.62, .78, .9, 1.02];

function cheveuxArriere(c) {
  const h = CHEVEUX[c.hc], d = teinte(h, .16);
  switch (c.h) {
    case 2: return P(boucles(0, -212, 88, 78, 17), h);
    case 3: return P(boucles(-58, -252, 36, 34, 11), h) + P(boucles(58, -252, 36, 34, 11), h);
    case 4: return [-1, 1].map(s => fois(5, i => E(s * (62 + i * 2), -182 + i * 19, 11, 12, i % 2 ? d : h)) + C(s * 71, -86, 8, '#ffb01f')).join('');
    case 5: return fois(8, i => { const x = -66 + i * 18.8; return P(`M${x - 9},-215 L${x - 10},${-118 - Math.abs(i - 3.5) * 5} a10,10 0 0 0 20,0 L${x + 9},-215Z`, i % 2 ? d : h); });
    case 7: return P(boucles(0, -268, 38, 32, 11), h);
    case 8: return P('M-68,-196 C-76,-268 76,-268 68,-196 C74,-150 84,-122 74,-98 Q0,-84 -74,-98 C-84,-122 -74,-150 -68,-196Z', h);
    case 9: return P('M-14,-250 C-70,-318 -88,-256 -20,-244Z', TISSUS[c.t2]) + P('M14,-250 C70,-318 88,-256 20,-244Z', TISSUS[c.t2]);
  }
  return '';
}
function cheveuxAvant(c) {
  const h = CHEVEUX[c.hc], cl = teinte(h, .2);
  const calotte = P('M-63,-188 C-68,-264 68,-264 63,-188 C54,-218 28,-227 0,-227 C-28,-227 -54,-218 -63,-188Z', h);
  const reflet = L('M-36,-231 Q-18,-242 4,-241', cl, 5);
  switch (c.h) {
    case 0: return '';
    case 2: return P('M-63,-190 C-66,-262 66,-262 63,-190 Q58,-206 47,-206 Q38,-220 24,-213 Q12,-226 0,-215 Q-12,-226 -24,-213 Q-38,-220 -47,-206 Q-58,-206 -63,-190Z', h, N) + L('M-60,-196 Q-56,-207 -47,-206 Q-38,-220 -24,-213 Q-12,-226 0,-215 Q12,-226 24,-213 Q38,-220 47,-206 Q56,-207 60,-196', O, 4) + L('M-52,-262 Q-34,-278 -12,-279', cl, 6);
    case 3: return calotte + L('M0,-246 L0,-228', cl, 4) + L('M-70,-268 Q-62,-276 -54,-275', cl, 5);
    case 4: return calotte + fois(5, i => L(`M${-36 + i * 18},-${240 + (i % 4 ? 4 : 0)} L${-42 + i * 21},-224`, cl, 3));
    case 5: return calotte + fois(4, i => P(`M${-46 + i * 25},-236 q-6,22 2,30 a8,8 0 0 0 14,-3 q3,-16 0,-29Z`, i % 2 ? cl : h));
    case 6: return P('M-60,-192 L-62,-284 Q0,-304 62,-284 L60,-192 Q50,-220 0,-224 Q-50,-220 -60,-192Z', h) + L('M-44,-276 Q-20,-286 6,-286', cl, 6);
    case 8: return P('M-64,-176 C-74,-266 74,-266 64,-176 C58,-206 34,-220 8,-230 C-10,-212 -48,-210 -64,-176Z', h) + L('M20,-240 Q42,-234 50,-216', cl, 5);
    case 9: { const f = TISSUS[c.t2], m = TISSUS[(c.t2 + 1) % 10]; return P('M-66,-186 C-76,-276 76,-276 66,-186 C44,-222 -44,-222 -66,-186Z', f) + L('M-58,-214 Q0,-256 58,-214', teinte(f, -.2), 4) + C(-34, -236, 6, m, N) + C(0, -246, 6, m, N) + C(34, -236, 6, m, N) + E(0, -256, 17, 13, f); }
    default: return calotte + reflet;
  }
}
function visage(c, humeur) {
  const s = PEAUX[c.s], o = teinte(s, -.35), ye = -182;
  let y = '', b = '';
  const arc = (x, v) => L(`M${x - 13},${ye + 3} Q${x},${ye + v} ${x + 13},${ye + 3}`, O, 6);
  const oeil = (x, r = 15) => E(x, ye, r, r * 1.18, '#fff', 'stroke-width="4"') + C(x + (x < 0 ? 2 : -2), ye + 2, r * .66, '#2a1730', N) + C(x + 4, ye - 5, r * .27, '#fff', N) + C(x - 4, ye + 6, r * .14, '#fff', N);
  const m = humeur || 0; // 0 normal, 1 rire, 2 surpris, 3 dodo, 4 fâché, 5 amoureux
  if (m == 3) y = arc(-26, 13) + arc(26, 13);
  else if (m == 1 || (m == 0 && c.y == 2)) y = arc(-26, -14) + arc(26, -14);
  else if (m == 5) y = [-26, 26].map(x => P(`M${x},${ye + 15} c-30,-20 -14,-36 0,-22 c14,-14 30,2 0,22Z`, '#ef3e5c', 'stroke-width="4"')).join('');
  else {
    y = oeil(-26, m == 2 ? 18 : 15) + oeil(26, m == 2 ? 18 : 15);
    if (c.y == 1) y += [-1, 1].map(k => L(`M${k * 37},${ye - 11} l${k * 9},-7 M${k * 41},${ye - 3} l${k * 9},-3`, O, 4)).join('');
    if (c.y == 3) y += [-26, 26].map(x => P(`M${x},${ye - 9} l3,7 7,1 -5,5 1,8 -6,-4 -6,4 1,-8 -5,-5 7,-1Z`, '#ffd34d', N)).join('');
    if (c.y == 4) y += [-26, 26].map(x => P(`M${x - 17},${ye} a17,19 0 0 1 34,0Z`, s, 'stroke-width="4"')).join('');
  }
  const so = m == 4 ? [[-40, -206, -16, -200], [40, -206, 16, -200]] : m == 2 ? [[-38, -213, -16, -216], [38, -213, 16, -216]] : [[-38, -206, -16, -210], [38, -206, 16, -210]];
  y += so.map(a => L(`M${a[0]},${a[1]} L${a[2]},${a[3]}`, teinte(CHEVEUX[c.hc == 7 ? 7 : 0], .05), 6)).join('');
  const rire = P('M-19,-159 Q0,-153 19,-159 Q16,-132 0,-132 Q-16,-132 -19,-159Z', '#7c1f38', 'stroke-width="4"') + P('M-14,-155 Q0,-151 14,-155 L12,-149 Q0,-146 -12,-149Z', '#fff', N);
  if (m == 1 || m == 5) b = rire;
  else if (m == 2) b = E(0, -148, 9, 12, '#7c1f38', 'stroke-width="4"');
  else if (m == 3) b = E(0, -150, 6, 5, '#7c1f38', 'stroke-width="3"');
  else if (m == 4) b = L('M-13,-146 Q0,-157 13,-146', O, 5);
  else b = [L('M-16,-155 Q0,-140 16,-155', O, 5), rire, L('M-8,-151 Q0,-145 8,-151', O, 5), L('M-10,-147 Q2,-155 12,-149', O, 5),
    P('M-6,-150 h15 v7 a7,8 0 0 1 -15,0Z', '#ff6f86', 'stroke-width="3"') + L('M-17,-154 Q0,-144 17,-154', O, 5)][c.b];
  return E(-43, -160, 11, 7, '#ff5f6e', N + ' opacity=".38"') + E(43, -160, 11, 7, '#ff5f6e', N + ' opacity=".38"') + L('M-5,-168 Q0,-163 5,-168', o, 4) + y + b;
}
function accessoire(a, c) {
  switch (a) {
    case 1: return C(-26, -182, 22, '#fff', 'fill-opacity=".22"') + C(26, -182, 22, '#fff', 'fill-opacity=".22"') + L('M-5,-184 Q0,-189 5,-184');
    case 2: return C(-66, -164, 9, '#ffc93c') + C(66, -164, 9, '#ffc93c');
    case 3: return fois(5, i => C(44 + 13 * Math.cos(i * 1.257), -232 + 13 * Math.sin(i * 1.257), 10, '#ff5b86', 'stroke-width="4"')) + C(44, -232, 8, '#ffd34d', 'stroke-width="3"');
    case 4: return P('M-64,-206 C-66,-276 66,-276 64,-206 Q0,-226 -64,-206Z', '#ef3e5c') + P('M-30,-219 Q30,-226 64,-206 Q104,-206 98,-194 Q40,-204 -30,-206Z', '#b81f42') + C(0, -257, 6, '#ffb01f');
    case 5: return E(0, -216, 104, 20, '#f2c46a') + P('M-54,-220 C-50,-282 50,-282 54,-220 Q0,-206 -54,-220Z', '#f9d98c') + P('M-55,-232 Q0,-216 55,-232 L54,-218 Q0,-203 -54,-218Z', '#13a39a', 'stroke-width="4"');
    case 6: return L('M-66,-190 C-72,-276 72,-276 66,-190', O, 15) + L('M-66,-190 C-72,-276 72,-276 66,-190', '#8c4bd0', 7) + R(-80, -206, 22, 42, 10, '#ffb01f') + R(58, -206, 22, 42, 10, '#ffb01f');
    case 7: { const h = CHEVEUX[c.hc]; return P('M-61,-172 C-58,-112 58,-112 61,-172 Q46,-150 24,-164 Q0,-172 -24,-164 Q-46,-150 -61,-172Z', h) + L('M-13,-150 Q0,-141 13,-150', '#ffd9d0', 5); }
    case 8: return P('M-46,-226 L-54,-276 L-26,-254 L0,-286 L26,-254 L54,-276 L46,-226 Q0,-238 -46,-226Z', '#ffc93c') + C(0, -248, 7, '#ef3e5c', 'stroke-width="3"') + C(-28, -242, 5, '#13a39a', 'stroke-width="3"') + C(28, -242, 5, '#13a39a', 'stroke-width="3"');
  }
  return '';
}
function membre(d, f, w = 19) { return L(d, O, w + 9) + L(d, f, w); }

// Dessine un personnage. pose : 'debout' | 'assis' ; tenu : SVG de l'objet dans la main
function perso(c, { pose = 'debout', humeur = 0, tenu = '', salut = false } = {}) {
  const s = PEAUX[c.s], t = TISSUS[c.t1], t2 = TISSUS[c.t2], ass = pose == 'assis', f = teinte(t, -.18);
  let j = '';
  const jambe = c.o == 1 ? t : c.o == 2 || c.o == 5 ? s : c.o == 3 ? t : c.o == 4 ? '#33304f' : t2;
  if (ass) j = [-1, 1].map(k => membre(`M${k * 15},-54 L${k * 21},-34 L${k * 21},-2`, jambe, 20) + P(`M${k * 21 - 15},10 a15,13 0 0 1 30,0Z`, t2 == '#ffffff' ? '#33304f' : t2)).join('');
  else j = [-1, 1].map(k => R(k * 16 - 12, -66, 24, 58, 8, jambe) + P(`M${k * 17 - 17},0 q-2,-17 16,-17 q19,0 18,17Z`, t2 == '#ffffff' ? '#33304f' : t2)).join('');
  let corps;
  const court = 'M-29,-134 Q0,-142 29,-134 Q35,-94 36,-56 Q0,-46 -36,-56 Q-35,-94 -29,-134Z';
  const ample = ass ? 'M-29,-134 Q0,-142 29,-134 Q42,-84 46,-36 Q0,-24 -46,-36 Q-42,-84 -29,-134Z' : 'M-29,-134 Q0,-142 29,-134 Q42,-70 52,-20 Q0,-6 -52,-20 Q-42,-70 -29,-134Z';
  if (c.o == 1) corps = P(ample, t) + P('M-14,-137 L0,-92 L14,-137Z', s, 'stroke-width="4"') + L('M-19,-132 L0,-82 L19,-132', t2, 5) + L('M0,-82 L0,-52', t2, 5) + C(0, -46, 5, t2, N);
  else if (c.o == 2) corps = P(ample, t) + [[-20, -104], [16, -112], [0, -82], [-28, -62], [28, -70], [4, -48], ...(ass ? [] : [[-34, -34], [32, -36], [-6, -24]])].map(p => C(p[0], p[1], 8, t2, N) + C(p[0], p[1], 3.4, f, N)).join('') + P('M-35,-92 Q0,-82 35,-92 L36,-80 Q0,-70 -36,-80Z', t2, 'stroke-width="4"');
  else if (c.o == 3) corps = P(court, t2) + P('M-20,-112 h40 L36,-56 Q0,-46 -36,-56Z', t) + L('M-20,-112 L-24,-134 M20,-112 L24,-134', t, 8) + R(-12, -98, 24, 18, 4, f, 'stroke-width="4"') + C(-20, -112, 4, '#ffd34d', N) + C(20, -112, 4, '#ffd34d', N);
  else if (c.o == 4) corps = P(court, '#e9d3a4') + P('M-14,-138 L0,-120 L14,-138 L22,-132 L4,-110 L-4,-110 L-22,-132Z', '#fff', 'stroke-width="4"') + R(8, -102, 18, 16, 3, '#d9bd84', 'stroke-width="3"') + C(0, -92, 3, O, N) + C(0, -74, 3, O, N);
  else if (c.o == 5) corps = P(court, t) + P('M-33,-88 L34,-88 L35,-76 L-35,-76Z', t2, N) + T(0, -92, 34, t2, c.num || '10') + L('M-13,-137 Q0,-122 13,-137', t2, 5);
  else corps = P(court, t) + P('M22,-134 Q35,-94 36,-56 L22,-52 Q26,-96 12,-138Z', f, N) + P(court, 'none') + L('M-13,-137 Q0,-125 13,-137', f, 5) + P('M0,-104 l5,10 11,1 -8,8 2,11 -10,-5 -10,5 2,-11 -8,-8 11,-1Z', t2, 'stroke-width="3"');
  const manche = c.o == 4 ? '#e9d3a4' : c.o == 3 ? t2 : t;
  const bg = 'M-30,-120 Q-50,-104 -52,-78', bd = salut ? 'M28,-118 Q66,-112 84,-142' : tenu ? 'M30,-120 Q52,-108 62,-94' : 'M30,-120 Q50,-104 52,-78';
  const [mx, my] = salut ? [87, -148] : tenu ? [64, -92] : [52, -74];
  const mg = c.o == 1 ? 24 : 19;
  const bras = (d, x, y, k) => membre(d, s) + C(x, y, 12, s) + (c.o == 5 || c.o == 2 ? '' : membre(k < 0 ? (c.o == 1 ? 'M-30,-120 Q-47,-108 -50,-90' : 'M-30,-120 L-41,-107') : salut ? 'M30,-118 L44,-116' : c.o == 1 ? 'M30,-120 Q46,-108 49,-92' : 'M30,-120 L42,-109', manche, mg));
  return G((ass ? '<g transform="translate(0,36)">' : E(0, 2, 50, 9, '#2a1040', N + ' opacity=".2"')) + cheveuxArriere(c) + j + bras(bg, -52, -74, -1) + bras(bd, mx, my, 1) + corps + R(-10, -146, 20, 14, 5, teinte(s, -.2), N) +
    `<g class="tete">${C(-63, -178, 12, s) + C(63, -178, 12, s) + P('M-64,-186 C-64,-262 64,-262 64,-186 C64,-140 34,-126 0,-126 C-34,-126 -64,-140 -64,-186Z', s) + visage(c, humeur) + cheveuxAvant(c) + accessoire(c.a, c)}</g>` +
    (tenu ? `<g transform="translate(${mx + 6},${my + 24})">${tenu}</g>` + C(mx, my, 12, s) : '') + (ass ? '</g>' : ''));
}

/* ---------- Objets : [nom, catégorie, dessin(état), options] ---------- */
const N_ = N; // raccourci lisible dans les longues lignes
const OBJ = {
  mangue: ['Mangue', 'manger', () => P('M-26,-20 C-30,-50 2,-58 20,-42 C36,-26 22,0 0,0 C-16,0 -24,-6 -26,-20Z', '#ffa51f') + P('M20,-42 C36,-26 22,0 0,0 C22,-10 24,-28 20,-42Z', '#ef5a3c', N_) + P('M-26,-20 C-30,-50 2,-58 20,-42 C36,-26 22,0 0,0 C-16,0 -24,-6 -26,-20Z', 'none') + P('M6,-49 q12,-20 26,-12 q-6,14 -26,12Z', '#34a853', 'stroke-width="4"')],
  banane: ['Banane', 'manger', () => P('M-32,-34 C-26,-2 14,6 34,-24 L28,-30 C10,-14 -12,-18 -22,-40Z', '#ffd23f') + L('M-24,-20 Q0,0 24,-18', '#e0a21a', 4)],
  tomate: ['Tomate', 'manger', () => E(0, -20, 25, 20, '#ee3b3b') + P('M0,-36 l-14,-4 8,10 -2,8 8,-6 9,6 -3,-9 8,-8Z', '#34a853', 'stroke-width="3"')],
  pasteque: ['Pastèque', 'manger', () => P('M-38,-36 A38,38 0 0 0 38,-36Z', '#2f9e4f') + P('M-29,-36 A29,29 0 0 0 29,-36Z', '#ff5468', N_) + fois(4, i => E(-16 + i * 11, -26 + (i % 2) * 8, 2.5, 4, O, N_))],
  riz: ['Riz', 'manger', () => P('M-26,0 Q-34,-30 -18,-50 L18,-50 Q34,-30 26,0Z', '#f5ead2') + P('M-18,-50 Q-24,-62 -12,-64 L12,-64 Q24,-62 18,-50Z', '#e2d2ab') + T(0, -16, 20, '#13806f', 'RIZ')],
  poisson: ['Poisson', 'manger', () => P('M-36,-18 C-18,-46 16,-42 26,-20 L44,-36 L42,-2 L26,-16 C14,2 -20,4 -36,-18Z', '#5fb7d8') + C(-20, -22, 4, O, N_) + L('M-6,-30 Q2,-18 -6,-8 M8,-29 Q15,-18 8,-9', '#2f7fa6', 4)],
  oeuf: ['Œuf', 'manger', () => P('M-17,-16 C-17,-40 -6,-46 0,-46 C6,-46 17,-40 17,-16 A17,16 0 0 1 -17,-16Z', '#fff3e2')],
  pain: ['Pain', 'manger', () => P('M-46,-14 C-46,-34 46,-34 46,-14 C46,2 -46,2 -46,-14Z', '#e39a45') + L('M-26,-25 l10,14 M-6,-27 l10,16 M14,-26 l10,14', '#fbd08a', 5)],
  brochette: ['Brochette', 'manger', () => L('M-44,-6 L46,-34', '#c98f4c', 5) + [[-24, -14, '#8f3b22'], [-4, -20, '#ee5b3b'], [16, -26, '#8f3b22']].map(a => R(a[0] - 10, a[1] - 11, 21, 22, 6, a[2], 'stroke-width="4"')).join('')],
  beignets: ['Beignets', 'manger', () => C(-17, -26, 15, '#d98530') + C(15, -26, 15, '#e59a3f') + C(0, -40, 15, '#eda94c') + P('M-38,-24 L38,-24 Q32,0 0,0 Q-32,0 -38,-24Z', '#fff')],
  rizgras: ['Riz gras', 'manger', () => P('M-40,-22 Q-30,-56 0,-56 Q30,-56 40,-22Z', '#ee6a2c') + C(-14, -38, 5, '#ffd34d', N_) + C(8, -46, 5, '#34a853', N_) + C(18, -32, 5, '#ffd34d', N_) + P('M-12,-50 q12,-18 26,-4 q-8,12 -26,4Z', '#a55a2c', 'stroke-width="4"') + P('M-48,-22 L48,-22 Q38,0 0,0 Q-38,0 -48,-22Z', '#fff')],
  poissonbraise: ['Poisson braisé', 'manger', () => E(0, -10, 54, 12, '#fff') + `<g transform="translate(-3,-8) scale(.95)">${P('M-36,-14 C-18,-38 16,-34 26,-16 L42,-30 L40,0 L26,-12 C14,4 -20,4 -36,-14Z', '#b9672f') + L('M-10,-24 l8,16 M4,-25 l8,16', '#6d3416', 4) + C(-22, -17, 3, O, N_)}</g>`],
  salade: ['Salade de fruits', 'manger', () => C(-18, -34, 12, '#ffa51f') + C(4, -40, 12, '#ff5468') + C(22, -32, 11, '#ffd23f') + P('M-40,-28 L40,-28 Q34,0 0,0 Q-34,0 -40,-28Z', '#8fe0e0')],
  sauce: ['Sauce surprise', 'manger', () => E(0, -30, 36, 13, '#b5462a') + C(-10, -32, 5, '#34a853', N_) + C(12, -29, 5, '#ffb01f', N_) + P('M-42,-30 Q0,-14 42,-30 Q36,0 0,0 Q-36,0 -42,-30Z', '#7a4a2e')],
  bissap: ['Bissap', 'manger', () => P('M-17,-50 L17,-50 L13,0 L-13,0Z', '#fff', 'fill-opacity=".6"') + P('M-15,-38 L15,-38 L12,-3 L-12,-3Z', '#b3124e', N_) + L('M4,-40 L14,-68', '#ffb01f', 6) + P('M-17,-50 L17,-50 L13,0 L-13,0Z', 'none')],
  glace: ['Glace', 'manger', () => P('M-15,-34 L15,-34 L0,0Z', '#e6a354') + C(0, -44, 18, '#ff8fb5') + C(5, -61, 13, '#fff0d6')],
  gateau: ['Gâteau', 'manger', () => R(-34, -36, 68, 36, 6, '#8a4b2b') + P('M-34,-30 Q-34,-44 -22,-44 L22,-44 Q34,-44 34,-30 q-8,12 -17,0 q-8,12 -17,0 q-8,12 -17,0 q-9,12 -17,0Z', '#ff8fb5') + R(-4, -66, 8, 22, 3, '#ffd34d', 'stroke-width="4"') + P('M0,-84 q9,12 0,16 q-9,-4 0,-16Z', '#ff7a3c', 'stroke-width="3"')],

  ballon: ['Ballon', 'jouer', () => C(0, -28, 28, '#fff') + P('M0,-40 l12,9 -5,14 h-14 l-5,-14Z', O, N_) + L('M0,-40 V-55 M12,-31 L26,-36 M7,-17 L15,-4 M-7,-17 L-15,-4 M-12,-31 L-26,-36', O, 4), { rebond: 1 }],
  peluche: ['Doudou lion', 'jouer', () => P(boucles(0, -54, 27, 25, 10), '#d9701f') + E(0, -16, 20, 17, '#ffc65c') + C(0, -52, 20, '#ffc65c') + C(-7, -55, 3, O, N_) + C(7, -55, 3, O, N_) + E(0, -47, 4, 3, O, N_) + L('M-5,-42 Q0,-38 5,-42', O, 3)],
  baudruche: ['Ballon de fête', 'jouer', () => L('M0,-64 Q10,-34 0,0', O, 3) + P('M0,-64 C-34,-82 -30,-128 0,-128 C30,-128 34,-82 0,-64Z', '#ef3e5c') + L('M-12,-112 Q-18,-104 -16,-94', '#ffb3c0', 5), { flotte: 1 }],
  djembe: ['Djembé', 'jouer', () => P('M-30,-74 C-28,-40 -12,-38 -12,-28 L-20,0 L20,0 L12,-28 C12,-38 28,-40 30,-74Z', '#a35a2b') + L('M-26,-62 L-12,-44 L0,-64 L12,-44 L26,-62', '#ffe2a6', 4) + E(0, -74, 31, 10, '#fff0d6'), { son: 'djembe' }],
  kora: ['Kora', 'jouer', () => R(-5, -122, 10, 86, 4, '#8a4b2b') + C(0, -28, 28, '#e7a24a') + C(0, -28, 9, O, N_) + L('M-3,-112 L-9,-20 M3,-112 L9,-20', '#fff', 2.5), { son: 'kora' }],
  radio: ['Radio', 'jouer', e => L('M20,-52 L38,-86', O, 4) + R(-42, -54, 84, 54, 10, '#ef3e5c') + C(-18, -26, 16, '#33304f') + C(-18, -26, 6, '#ffb01f', N_) + R(8, -40, 26, 12, 3, e ? '#b8ff9a' : '#fff0d6', 'stroke-width="4"') + C(14, -15, 5, '#ffd34d', 'stroke-width="3"') + C(29, -15, 5, '#ffd34d', 'stroke-width="3"') + (e ? T(-46, -72, 34, '#8c4bd0', '♪') + T(2, -84, 28, '#13a39a', '♫') : ''), { bascule: 'radio' }],
  livre: ['Livre', 'jouer', e => e ? P('M0,-34 Q-24,-46 -46,-36 L-46,-4 Q-24,-14 0,0 Q24,-14 46,-4 L46,-36 Q24,-46 0,-34Z', '#fffaf0') + L('M0,-34 V0 M-36,-28 L-12,-26 M-36,-18 L-12,-15 M12,-26 L36,-28 M12,-15 L36,-18', '#b9a7c0', 4) : R(-24, -58, 46, 58, 5, '#3d4fc4') + R(-16, -46, 30, 14, 3, '#ffd34d', 'stroke-width="3"') + L('M-17,-6 H18', '#fff', 5), { bascule: 1 }],
  telephone: ['Téléphone', 'jouer', e => R(-15, -54, 30, 54, 7, '#33304f') + R(-10, -47, 20, 36, 2, e ? '#7be3ff' : '#6a6690', N_) + (e ? C(0, -30, 6, '#ffd34d', N_) : ''), { bascule: 1 }],
  fleurs: ['Fleurs', 'jouer', () => L('M-10,-30 L-18,-62 M0,-30 L0,-74 M10,-30 L18,-60', '#34a853', 5) + C(-18, -66, 12, '#ff5b86') + C(0, -80, 12, '#ffb01f') + C(18, -64, 12, '#8c4bd0') + C(-18, -66, 4, '#ffe28a', N_) + C(0, -80, 4, '#fff', N_) + C(18, -64, 4, '#ffe28a', N_) + P('M-18,-38 L18,-38 L13,0 L-13,0Z', '#5fb7d8')],
  cadeau: ['Cadeau', 'jouer', () => R(-32, -48, 64, 48, 5, '#8c4bd0') + R(-7, -48, 14, 48, 0, '#ffd34d', 'stroke-width="4"') + R(-37, -58, 74, 16, 5, '#a86ae6') + P('M0,-58 C-34,-86 -38,-56 0,-58 C34,-86 38,-56 0,-58Z', '#ffd34d', 'stroke-width="4"'), { cadeau: 1 }],
  parapluie: ['Parapluie', 'jouer', () => L('M0,-100 V-10 q0,12 12,10', O, 6) + P('M-56,-66 C-50,-122 50,-122 56,-66 q-14,-14 -28,0 q-14,-14 -28,0 q-14,-14 -28,0 q-14,-14 -28,0Z', '#13a39a') + L('M0,-108 V-120', O, 5)],
  seau: ['Seau', 'jouer', () => L('M-24,-44 Q0,-78 24,-44', O, 5) + P('M-28,-44 L28,-44 L20,0 L-20,0Z', '#3d8fe0') + L('M-24,-28 H24', '#9fd0ff', 5)],
  secheur: ['Sèche-cheveux', 'jouer', () => P('M-34,-62 L16,-66 a20,20 0 0 1 0,40 L-34,-32Z', '#ff8fb5') + R(2, -32, 17, 32, 6, '#33304f') + C(14, -46, 8, '#fff0d6', 'stroke-width="4"'), { son: 'vent' }],
  peigne: ['Peigne afro', 'jouer', () => fois(5, i => R(-20 + i * 9, -34, 5, 34, 2, '#ffb01f', 'stroke-width="3"')) + P('M-24,-34 L24,-34 L16,-66 Q0,-76 -16,-66Z', '#ffb01f') + C(0, -52, 6, '#ef3e5c', N_)],
  plante: ['Plante', 'jouer', () => P('M0,-40 C-50,-60 -46,-96 -36,-104 C-20,-92 -4,-70 0,-40Z', '#2f9e4f') + P('M0,-40 C50,-60 46,-96 36,-104 C20,-92 4,-70 0,-40Z', '#39b35c') + P('M0,-38 C-18,-76 -8,-112 0,-122 C8,-112 18,-76 0,-38Z', '#4cc46d') + P('M-26,-42 L26,-42 L18,0 L-18,0Z', '#d8683a') + R(-30, -50, 60, 13, 4, '#ee8350')],

  casquette: ['Casquette', 'porter', () => `<g transform="translate(-8,210)">${accessoire(4)}</g>`, { porte: 4 }],
  paille: ['Chapeau de paille', 'porter', () => `<g transform="translate(0,150) scale(.72)">${accessoire(5)}</g>`, { porte: 5 }],
  lunettes: ['Lunettes', 'porter', () => `<g transform="translate(0,162)">${accessoire(1)}</g>`, { porte: 1 }],
  casque: ['Casque audio', 'porter', () => `<g transform="translate(0,132) scale(.8)">${accessoire(6)}</g>`, { porte: 6 }],
  hibiscus: ['Fleur à cheveux', 'porter', () => `<g transform="translate(-58,280) scale(1.32)">${accessoire(3)}</g>`, { porte: 3 }],
  couronne: ['Couronne', 'porter', () => `<g transform="translate(0,172) scale(.76)">${accessoire(8)}</g>`, { porte: 8 }],

  chien: ['Chien', 'animaux', () => L('M34,-40 Q56,-52 52,-70', O, 16) + L('M34,-40 Q56,-52 52,-70', '#c98042', 8) + R(-26, -52, 62, 36, 17, '#c98042') + R(-22, -26, 13, 26, 5, '#c98042') + R(20, -26, 13, 26, 5, '#a96630') + P('M-54,-92 Q-62,-48 -44,-56Z', '#7d4520') + C(-28, -72, 27, '#d9935a') + P('M-8,-96 Q8,-60 -8,-58Z', '#7d4520') + E(-34, -62, 13, 9, '#fff0d6', N_) + C(-37, -77, 4, O, N_) + C(-19, -77, 4, O, N_) + E(-34, -67, 6, 4, O, N_) + L('M-41,-58 Q-34,-52 -27,-58', O, 3), { son: 'chien', bete: 1 }],
  chat: ['Chat', 'animaux', () => L('M28,-16 Q58,-22 48,-60', O, 15) + L('M28,-16 Q58,-22 48,-60', '#6e6a86', 7) + P('M-22,0 Q-28,-46 4,-48 Q36,-44 32,0Z', '#6e6a86') + P('M-32,-60 L-28,-92 L-10,-80 L10,-80 L26,-92 L30,-60 Q24,-36 -1,-36 Q-28,-36 -32,-60Z', '#827ea0') + E(-13, -62, 6, 8, '#d6ff6b', 'stroke-width="3"') + E(11, -62, 6, 8, '#d6ff6b', 'stroke-width="3"') + E(-13, -62, 2, 6, O, N_) + E(11, -62, 2, 6, O, N_) + L('M-6,-48 Q-1,-44 4,-48 M-34,-52 l-14,-2 M32,-52 l14,-2', O, 3), { son: 'chat', bete: 1 }],
  poule: ['Poule', 'animaux', () => L('M-6,-12 V0 h-8 M8,-12 V0 h-8', '#ff9a2b', 5) + P('M-26,-44 C-30,-8 24,-2 38,-34 L46,-58 Q28,-44 10,-46 L-2,-70 L-26,-66Z', '#fff') + P('M-2,-36 q14,14 26,0 q-2,20 -16,16 q-10,-4 -10,-16Z', '#e9dfe8', 'stroke-width="4"') + P('M-22,-70 q0,-14 8,-8 q4,-12 9,0 q10,-4 4,10Z', '#ef3e5c', 'stroke-width="4"') + P('M-26,-62 l-14,6 14,5Z', '#ff9a2b', 'stroke-width="4"') + C(-15, -61, 3.5, O, N_), { son: 'poule', bete: 1 }],
  oiseau: ['Oiseau bleu', 'animaux', () => P('M-20,-24 C-20,-50 14,-54 20,-28 L42,-34 L30,-12 C16,2 -20,2 -20,-24Z', '#2f8fe8') + P('M-4,-24 q14,-10 24,4 q-12,14 -24,-4Z', '#1b5fb0', 'stroke-width="4"') + C(-6, -36, 4, '#fff', N_) + C(-7, -36, 2.4, O, N_) + P('M-19,-34 l-13,5 13,5Z', '#ffb01f', 'stroke-width="4"'), { son: 'oiseau', bete: 1 }],
};
const dessinObjet = (t, etat) => G(R(-34, -64, 68, 66, 8, 'transparent', N) + OBJ[t][2](etat));
