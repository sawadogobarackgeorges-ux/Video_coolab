{
const $ = id => document.getElementById(id), CLE = 'yiriville-1';
const borne = (v, a, b) => Math.max(a, Math.min(b, v)), hasard = n => Math.floor(Math.random() * n);

/* ---------- Partie sauvegardée ---------- */
let S = null, seq = 1;
function objetsDepart(l) { return LIEUX[l].objets.map(([t, x, y, z]) => ({ id: 'o' + seq++, t, l, x, y, z: z || y })); }
function nouvellePartie() {
  const it = [];
  for (const l in LIEUX) {
    it.push(...objetsDepart(l));
    for (const [id, x, y, pose, z] of LIEUX[l].gens) it.push({ id, t: 'c', l, x, y, z: z || y, pose: pose || 'debout' });
  }
  for (const g of GENS) { const i = it.find(i => i.id == g.id); i.nom = g.nom; i.look = { ...g.look }; }
  return { v: 1, it, f: {}, nuit: false, muet: false, seq };
}
function charger(chaud) {
  let d = chaud && chaud.partie;
  if (!d) try { d = JSON.parse(localStorage.getItem(CLE)); } catch { }
  S = d && d.v == 1 ? d : nouvellePartie();
  seq = Math.max(seq, S.seq || 1);
}
let minuterie;
function sauver() { clearTimeout(minuterie); minuterie = setTimeout(ecrire, 300); }
function ecrire() { S.seq = seq; try { localStorage.setItem(CLE, JSON.stringify(S)); } catch { } }
addEventListener('pagehide', () => S && ecrire());
const parId = id => S.it.find(i => i.id == id);
const drap = (l = lieu) => S.f[l] || (S.f[l] = {});

/* ---------- Sons (fabriqués, aucun fichier) ---------- */
let ac;
function ton(f, d = .15, { type = 'sine', v = .2, t = 0, vers } = {}) {
  if (S.muet) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state == 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), q = ac.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, q);
    if (vers) o.frequency.exponentialRampToValueAtTime(vers, q + d);
    g.gain.setValueAtTime(v, q); g.gain.exponentialRampToValueAtTime(.001, q + d);
    o.connect(g).connect(ac.destination); o.start(q); o.stop(q + d);
  } catch { }
}
const GAMME = [262, 294, 330, 392, 440, 523, 587];
const SONS = {
  prend: () => ton(420, .1, { vers: 640 }), pose: () => ton(300, .12, { vers: 170 }), clic: () => ton(620, .07),
  miam: () => [0, .13, .26].forEach(t => ton(210, .09, { type: 'square', v: .07, t, vers: 120 })),
  hop: () => ton(300, .25, { vers: 700 }), bravo: () => [523, 659, 784, 1047].forEach((f, i) => ton(f, .22, { type: 'triangle', t: i * .09 })),
  djembe: () => { ton(170, .3, { v: .5, vers: 60 }); ton(330, .1, { v: .25, t: .16, vers: 200 }); },
  kora: () => [392, 523, 440, 587, 659].forEach((f, i) => ton(f, .5, { type: 'triangle', t: i * .11, v: .16 })),
  vent: () => ton(120, .7, { type: 'sawtooth', v: .05, vers: 180 }),
  chien: () => [0, .2].forEach(t => ton(420, .12, { type: 'sawtooth', v: .13, t, vers: 180 })),
  chat: () => ton(560, .45, { type: 'triangle', vers: 380 }), poule: () => [0, .11, .22].forEach((t, i) => ton(i == 2 ? 900 : 620, .09, { type: 'square', v: .06, t })),
  oiseau: () => [0, .1, .2].forEach(t => ton(1600, .08, { v: .12, t, vers: 2300 })),
};
let tour = 0;
setInterval(() => { // musique de la radio : petit balafon tant qu'un poste est allumé ici
  if (!S || !lieu || document.hidden || S.muet || !S.it.some(i => i.t == 'radio' && i.etat && ou(i) == lieu)) return;
  const m = [0, 2, 4, 2, 3, 4, 6, 4, 5, 3, 2, 4, 1, 2, 0, -1][tour++ % 16];
  if (m >= 0) ton(GAMME[m] * 1.5, .3, { type: 'triangle', v: .1 });
  if (tour % 4 == 1) ton(110, .2, { v: .22, vers: 60 });
}, 240);
let motT;
function dire(t) { const m = $('mot'); m.textContent = t; m.classList.add('la'); clearTimeout(motT); motT = setTimeout(() => m.classList.remove('la'), 2200); }

/* ---------- Écrans ---------- */
let ecran = 'titre', lieu = null;
function va(e, l) {
  ecran = e; lieu = e == 'lieu' ? l : null;
  for (const n of ['titre', 'carte', 'lieu', 'createur']) $(n).hidden = n != e;
  if (e == 'titre') dessinerTitre();
  if (e == 'carte') dessinerCarte();
  if (e == 'lieu') { $('nomLieu').textContent = LIEUX[l].nom; camX = null; tiroirOuvert = innerHeight > innerWidth; rayon(); taille(); dessinerLieu(); }
}
const IC = (d, e = '') => `<svg viewBox="0 0 40 40" fill="none" stroke="#3b2140" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" ${e}>${d}</svg>`;
function icones() {
  document.querySelectorAll('[data-va]').forEach(b => b.innerHTML = IC('<path d="M24 7 L10 20 L24 33"/>'));
  document.querySelectorAll('[data-nuit]').forEach(b => b.innerHTML = S.nuit ? IC('<path d="M27 6 A15 15 0 1 0 34 26 A13 13 0 0 1 27 6Z" fill="#ffd34d"/>') : IC('<circle cx="20" cy="20" r="8" fill="#ffd34d"/><path d="M20 3v2M20 35v2M3 20h2M35 20h2M8 8l1 1M31 31l1 1M32 8l-1 1M9 31l-1 1"/>'));
  document.querySelectorAll('[data-son]').forEach(b => b.innerHTML = IC('<path d="M5 15 h6 l9 -8 v26 l-9 -8 h-6Z" fill="#13a39a"/>' + (S.muet ? '<path d="M27 15 l9 10 M36 15 l-9 10"/>' : '<path d="M27 14 q5 6 0 12 M32 9 q9 11 0 22"/>')));
  $('ranger').innerHTML = IC('<path d="M33 20 A13 13 0 1 1 28 9.500 M29 3 v8 h-8"/>');
  $('ouvrirTiroir').innerHTML = IC('<path d="M6 14 h28 v19 h-28Z" fill="#ffb01f"/><path d="M14 14 v-7 h12 v7 M16 23 h8"/>');
}

function dessinerTitre() {
  const a = $('affiche'); a.setAttribute('viewBox', '0 0 1200 1200');
  const g = S.it.filter(i => i.t == 'c').slice(0, 5), haut = innerHeight > innerWidth;
  const places = haut ? [[320, 1030, 1.05], [880, 1030, 1.05], [445, 1050, 1.2], [755, 1050, 1.2], [600, 1090, 1.25]] : [[190, 1110, .95], [1010, 1110, .95], [335, 1130, 1.05], [865, 1130, 1.05], [600, 1150, .1]];
  a.innerHTML = `<defs><linearGradient id="soir" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5b86"/><stop offset=".55" stop-color="#ff9d5c"/><stop offset="1" stop-color="#ffd977"/></linearGradient></defs><g ${N}>${R(0, 0, 1200, 1200, 0, 'url(#soir)')}${C(600, 640, 330, '#fff0b8', 'opacity=".35"')}${C(600, 640, 235, '#fff0b8')}
    ${P('M0,800 Q200,690 420,770 T820,750 T1200,740 V1200 H0Z', '#e8604f')}${fois(9, i => R(40 + i * 135, 700 - (i * 53) % 90, 90, 220, 6, i % 2 ? '#c8456a' : '#d6506a') + fois(3, j => R(56 + i * 135 + j * 22, 730 - (i * 53) % 90, 11, 15, 2, '#ffd977')))}
    ${P('M0,860 Q300,790 640,850 T1200,820 V1200 H0Z', '#7a3f9e')}${P('M0,960 Q340,890 700,950 T1200,930 V1200 H0Z', '#2f9e4f')}${P('M0,1040 Q380,980 760,1030 T1200,1010 V1200 H0Z', '#63c766')}</g>` +
    palmier(120, 960, 1.7) + palmier(1090, 940, 1.5) + arbre(270, 940, 1.2, '#39b35c') + arbre(940, 930, 1.3, '#2f9e4f') +
    g.map((c, i) => places[i][2] < .2 ? '' : `<g transform="translate(${places[i][0]},${places[i][1]}) scale(${places[i][2] * (.72 + ECHELLES[c.look.ta] * .28)})">${perso(c.look, { humeur: [0, 1, 0, 1, 0][i], salut: i % 2 == 0 })}</g>`).join('');
}

function batiment(k) { // petit bâtiment de la carte, origine en bas au milieu
  const porte = (x, f = '#8a4b2b') => R(x - 24, -78, 48, 78, 6, f) + C(x + 12, -38, 4, '#ffd34d', N), v = S.nuit ? '#ffe28a' : '#bff0fb';
  const vit = (x, y) => R(x - 24, y, 48, 42, 5, v) + L(`M${x},${y} v42`, O, 4);
  return G({
    maison: () => P('M-130,-150 L0,-250 L130,-150Z', '#ef3e5c') + R(-112, -150, 224, 150, 6, '#ffc95e') + R(54, -246, 30, 60, 3, '#c93f35') + vit(-66, -122) + vit(66, -122) + porte(0) + P(boucles(-100, -12, 34, 20, 8), '#2f9e4f') + P(boucles(98, -10, 30, 18, 8), '#2f9e4f'),
    maquis: () => R(-124, -128, 248, 128, 4, '#13a39a') + P('M-168,-110 L-90,-226 L90,-226 L168,-110 q-20,18 -42,0 q-22,18 -42,0 q-22,18 -42,0 q-22,18 -42,0 q-22,18 -42,0 q-22,18 -42,0 q-22,18 -42,0Z', '#e2b04e') + R(-96, -70, 120, 70, 4, '#8c4bd0') + porte(74) + `<g transform="translate(-36,-68) scale(.8)">${OBJ.rizgras[2]()}</g>`,
    salon: () => R(-116, -216, 232, 216, 14, '#a86ae6') + R(-96, -96, 116, 72, 6, v) + porte(66, '#ef3e5c') + fois(6, i => P(`M${-124 + i * 41.500},-138 h41 v24 a20,16 0 0 1 -41,0Z`, i % 2 ? '#fff' : '#ff8fb5')) + `<g transform="translate(0,-150) scale(.68)">${OBJ.peigne[2]()}</g>` + `<g transform="translate(-40,-32) scale(.34)">${perso(GENS[3].look)}</g>`,
    ecole: () => R(-160, -146, 320, 146, 6, '#ffe0a0') + P('M-176,-142 L-150,-196 H150 L176,-142Z', '#3d8f5a') + R(-46, -238, 92, 238, 4, '#fff0d6') + P('M-60,-234 L0,-290 L60,-234Z', '#ef3e5c') + C(0, -196, 22, '#fff') + L('M0,-196 v-12 M0,-196 l9,5', O, 4) + porte(0) + vit(-104, -112) + vit(104, -112) + L('M150,0 V-270') + P('M150,-268 l54,14 -54,20Z', '#ffb01f'),
    marche: () => ['#ef3e5c', '#3d4fc4', '#13a39a'].map((c, i) => { const x = -150 + i * 104; return R(x + 4, -110, 10, 110, 0, '#a9703f') + R(x + 80, -110, 10, 110, 0, '#a9703f') + R(x, -58, 94, 58, 4, '#d79a58') + fois(3, j => P(`M${x - 4 + j * 34},-138 h34 v28 a17,13 0 0 1 -34,0Z`, j % 2 ? '#fff' : c)) + `<g transform="translate(${x + 26},-58) scale(.6)">${OBJ[['mangue', 'pasteque', 'poisson'][i]][2]()}</g><g transform="translate(${x + 66},-58) scale(.6)">${OBJ[['tomate', 'banane', 'pain'][i]][2]()}</g>`; }).join(''),
    fleuve: () => `<g transform="translate(-38,-6) scale(.46)">${perso(GENS[10].look, { salut: true, pose: 'assis' })}</g><g transform="translate(42,-6) scale(.46)">${perso(GENS[5].look, { pose: 'assis' })}</g>` + P('M-134,-34 Q-110,-2 -60,-4 H60 Q110,-2 134,-34 Q120,34 60,34 H-60 Q-120,30 -134,-34Z', '#ef3e5c') + P('M-104,4 H104 l-10,14 H-94Z', '#ffd34d', 'stroke-width="3"'),
  }[k]());
}
function dessinerCarte() {
  const n = S.nuit, v = $('ville'), l = 2000;
  v.setAttribute('viewBox', `0 0 ${l} 1000`); v.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  v.style.width = Math.max(innerWidth, innerHeight * l / 1000) + 'px';
  const route = d => L(d, O, 74) + L(d, n ? '#565078' : '#8d86a8', 64) + `<path d="${d}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="30 26"/>`;
  v.innerHTML = ciel(l, n, '#ff8fb5', '#ffe0a8').replace(/ciel/g, 'ciel2') + `<g ${N}>${P('M0,330 Q250,230 520,300 T1060,280 T1560,300 T2000,250 V1000 H0Z', n ? '#4a3a78' : '#e98aa4')}${fois(22, i => R(20 + i * 92, 214 + (i * 47) % 80, 64, 200, 4, n ? '#3a2f6b' : i % 2 ? '#d9708f' : '#c9628a') + fois(4, j => R(32 + i * 92 + (j % 2) * 24, 232 + (i * 47) % 80 + Math.floor(j / 2) * 30, 14, 16, 2, n ? '#ffe28a' : '#f2a3b4')))}
    ${P('M0,390 Q400,330 900,380 T2000,350 V1000 H0Z', n ? '#2f7a50' : '#7fd070')}${P('M0,640 Q500,600 1000,640 T2000,610 V1000 H0Z', n ? '#276a47' : '#63c766')}${P('M1010,1000 Q1080,800 1290,770 T2000,730 V1000Z', n ? '#3a4a9e' : '#3fb6dc')}${fois(12, i => R(1180 + (i * 173) % 780, 850 + (i * 41) % 130, 70, 6, 3, n ? '#6c7bd0' : '#a5e6f7'))}</g>` +
    [[60, 440, .8], [170, 420, .6], [540, 430, .7], [980, 420, .8], [1010, 470, .6], [1440, 430, .8], [1940, 430, .8], [470, 480, .6]].map(a => arbre(...a, '#2f9e4f')).join('') +
    route('M-60,620 Q480,570 1000,625 T2060,575') + `<g class="taxi"><g transform="translate(0,632)">${G(R(-70, -52, 140, 40, 14, '#34a853') + P('M-42,-52 L-28,-86 H26 L44,-52Z', '#34a853') + P('M-32,-54 L-22,-78 H-3 V-54Z M4,-54 V-78 H22 L34,-54Z', '#bff0fb', 'stroke-width="4"') + R(-18, -102, 36, 16, 5, '#ffd34d') + R(-68, -36, 136, 8, 0, '#ffd34d', 'stroke-width="3"') + C(-38, -10, 17, '#33304f') + C(38, -10, 17, '#33304f') + C(-38, -10, 6, '#fff', N) + C(38, -10, 6, '#fff', N))}</g></g>` +
    palmier(1130, 880, .8) + palmier(60, 900, 1.1) + palmier(1930, 790, .9) + arbre(250, 900, 1, '#39b35c') + arbre(390, 960, .9) + arbre(940, 940, .8, '#39b35c') + [[150, 960], [860, 960], [1050, 720], [330, 720]].map(p => G(P(boucles(p[0], p[1], 46, 24, 9), '#8fdc6c'))).join('') +
    CARTE.map(([k, x, y]) => { const t = LIEUX[k].nom, w = t.length * 17 + 50, d = k == 'fleuve' ? 44 : 10; return `<g data-lieu="${k}" role="button" tabindex="0" aria-label="${t}" transform="translate(${x},${y})">${E(0, 6, 160, 16, '#2a1040', N + ' opacity=".22"')}${batiment(k)}${G(R(-w / 2, d, w, 50, 25, '#fff'))}${T(0, d + 36, 31, O, t)}</g>`; }).join('');
  const d = $('defile'); if (!dessinerCarte.vu) { d.scrollLeft = 60; dessinerCarte.vu = 1; }
}

/* ---------- Le lieu : caméra et dessin ---------- */
let camX = null, ech = 1, decY = 0, largeur = 0, hautScene = 0, tiroirOuvert = true, fiche;
function taille() {
  if (!lieu) return;
  const W = innerWidth, H = innerHeight, l = LIEUX[lieu].l, debout = H > W;
  const t = debout ? borne(H - W / 780 * 900, 190, H * .42) : borne(H * .34, 128, 230);
  $('lieu').style.setProperty('--t', t + 'px'); $('tiroir').classList.toggle('ferme', !tiroirOuvert);
  const dispo = debout && tiroirOuvert ? H - t : H;
  ech = Math.max(Math.min(dispo / 900, W / 700), W / l); largeur = W / ech; hautScene = dispo;
  decY = dispo / ech - 900; // place en trop : le mur monte ; en paysage large on coupe le haut
  if (!debout && tiroirOuvert) decY -= Math.min(t / ech * .55, 250);
  if (camX == null) camX = LIEUX[lieu].depart - (largeur - 700) / 2;
  bouger(0);
}
function bouger(d) {
  camX = borne(camX + d, 0, Math.max(0, LIEUX[lieu].l - largeur));
  $('cam').setAttribute('transform', `scale(${ech}) translate(${-camX},${decY})`);
}
const monde = e => ({ x: e.clientX / ech + camX, y: e.clientY / ech - decY });
const ou = i => i.h ? (parId(i.h) || {}).l : i.l;
const contexte = () => ({ nuit: S.nuit, f: drap() });
const echelle = i => i.t == 'c' ? ECHELLES[i.look.ta] : 1;

function svgItem(i) {
  if (i.t != 'c') return dessinObjet(i.t, i.etat);
  const m = S.it.find(o => o.h == i.id), couche = i.pose == 'couche';
  const tenu = m ? `<g data-i="${m.id}">${dessinObjet(m.t, m.etat)}</g>` : '';
  const p = perso(i.look, { pose: i.pose == 'assis' ? 'assis' : 'debout', humeur: couche ? 3 : i.hum, tenu, salut: i.salut && !m });
  return couche ? `<g transform="rotate(-90) translate(-36,190)">${p}</g>${T(-30, -92, 40, '#3d4fc4', 'z z')}` : p;
}
function noeud(i) { return $('monde').querySelector(`[data-i="${i.id}"].o`); }
function placer(i, n = noeud(i)) { if (n) n.style.transform = `translate(${i.x}px,${i.y}px) scale(${echelle(i)})`; }
function redessiner(i) {
  if (i.h) i = parId(i.h);
  let n = noeud(i);
  if (ou(i) != lieu) { if (n) n.remove(); return; }
  if (!n) { n = document.createElementNS('http://www.w3.org/2000/svg', 'g'); n.setAttribute('class', 'o'); n.dataset.i = i.id; }
  const s = i.bouge == 'balance' ? 'balance' : '';
  n.innerHTML = `<g class="${s}"><g class="corps">${svgItem(i)}</g></g>`; n.dataset.z = i.z; placer(i, n); ranger(n);
  return n;
}
function ranger(n) { // insère à la bonne profondeur
  const z = +n.dataset.z; let avant = null;
  for (const m of $('monde').children) if (m != n && +m.dataset.z > z) { avant = m; break; }
  if (n.nextSibling != avant || n.parentNode != $('monde')) $('monde').insertBefore(n, avant);
}
function dessinerDecor() {
  const L_ = LIEUX[lieu], e = contexte();
  $('fond').innerHTML = L_.fond(e);
  $('monde').querySelectorAll('.d').forEach(n => n.remove());
  const x = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  x.innerHTML = L_.pieces(e).map(p => `<g class="d" data-z="${p.z}" ${p.tap ? `data-tap="${p.tap}" style="cursor:pointer"` : ''}>${p.svg}</g>`).join('');
  [...x.children].forEach(ranger);
  $('ombre').innerHTML = S.nuit ? `<defs><radialGradient id="halo"><stop offset="0" stop-color="#ffdc7a" stop-opacity=".34"/><stop offset="1" stop-color="#ffdc7a" stop-opacity="0"/></radialGradient></defs>${R(0, -2000, L_.l, 5200, 0, '#141046', 'opacity=".24"')}${fois(Math.round(L_.l / 520), i => E(260 + i * 520, 420, 330, 360, 'url(#halo)'))}` : '';
}
function dessinerLieu() {
  $('monde').innerHTML = ''; dessinerDecor();
  S.it.filter(i => !i.h && i.l == lieu).forEach(redessiner);
}
function anime(i, c = 'saute') { const n = noeud(i.h ? parId(i.h) : i), k = n && n.querySelector('.corps'); if (!k) return; k.classList.remove(c); k.getBoundingClientRect(); k.classList.add(c); }

/* ---------- Déplacer ---------- */
let main = null; // geste en cours : { sorte:'objet'|'fond'|'craie'|'rayon', ... }
$('scene').addEventListener('pointerdown', e => {
  if (main) return;
  e.preventDefault(); $('scene').setPointerCapture(e.pointerId);
  const o = e.target.closest('[data-i]'), t = e.target.closest('[data-tap]'), p = monde(e);
  main = { p: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, sorte: 'fond', tap: t && t.dataset.tap };
  if (o) Object.assign(main, { sorte: 'objet', i: parId(o.dataset.i) });
  else if (e.target.closest('[data-craie]')) {
    const f = drap(); f.craie = (f.craie || []).slice(-60); f.craie.push([f.couleur || '#ffffff', `M${p.x | 0},${p.y | 0} l1,1`]);
    main.sorte = 'craie'; dessinerDecor();
    main.trait = [...$('monde').querySelectorAll('[data-craie] ~ g path')].pop();
  }
});
function saisir(i, e) {
  const p = monde(e); let y;
  if (i.h) { const c = parId(i.h); i.h = null; i.l = lieu; redessiner(c); y = 30; }
  else if (i.l == lieu) { main.dx = i.x - p.x; main.dy = i.y - p.y; if (i.pose == 'couche') { main.dx = 0; main.dy = 150; } }
  if (y || main.dx == null || i.neuf) { main.dx = 0; main.dy = i.t == 'c' ? 170 * echelle(i) : 34; }
  delete i.neuf; i.l = lieu; i.pose = 'debout'; delete i.bouge; i.z = 5000; i.x = p.x + main.dx; i.y = p.y + main.dy;
  main.tenu = true; $('jeu').classList.add('prise'); SONS.prend();
  const n = redessiner(i); n.classList.remove('tombe');
}
$('scene').addEventListener('wheel', e => bouger((Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / ech), { passive: true });
function surTiroir(e) { return tiroirOuvert && e.clientY > innerHeight - $('tiroir').offsetHeight + 8; }
addEventListener('pointermove', e => {
  if (!main || e.pointerId != main.p) return;
  const loin = Math.hypot(e.clientX - main.x0, e.clientY - main.y0) > 8;
  main.bouge = main.bouge || loin;
  if (main.sorte == 'craie') {
    const p = monde(e), x = borne(p.x, 194, 846) | 0, y = borne(p.y, 164, 392) | 0, t = drap().craie, d = t[t.length - 1];
    d[1] += ` L${x},${y}`; main.trait && main.trait.setAttribute('d', d[1]);
  } else if (main.sorte == 'rayon') {
    if (e.clientY < $('rayon').getBoundingClientRect().top - 4 || (e.pointerType == 'mouse' && loin) || main.y0 - e.clientY > 22) { const i = main.cree(); i.neuf = 1; main.sorte = 'objet'; main.i = i; saisir(i, e); }
  } else if (main.sorte == 'objet') {
    if (!main.tenu && main.bouge) saisir(main.i, e);
    if (main.tenu) { const p = monde(e); main.i.x = p.x + main.dx; main.i.y = p.y + main.dy; placer(main.i); main.der = e; }
  } else if (main.bouge) bouger((main.x - e.clientX) / ech);
  main.x = e.clientX; main.y = e.clientY;
});
(function bord() { // la vue défile quand on tient un objet près du bord
  requestAnimationFrame(bord);
  if (!main || !main.tenu || !main.der || surTiroir(main.der)) return;
  const x = main.x, v = x < 46 ? -11 : x > innerWidth - 46 ? 11 : 0;
  if (v) { const a = camX; bouger(v); main.i.x += camX - a; placer(main.i); }
})();
function finGeste(e) {
  if (!main || e.pointerId != main.p) return;
  const m = main; main = null; $('jeu').classList.remove('prise');
  if (m.sorte == 'craie') return sauver();
  if (m.sorte == 'rayon') { if (e.type == 'pointerup' && !m.bouge) { const i = m.cree(); poserDevant(i); } return; }
  if (m.tenu) { surTiroir(e) ? remiser(m.i) : lacher(m.i, e); rayon(); return sauver(); }
  if (m.bouge || e.type != 'pointerup') return;
  if (m.i) toucher(m.i); else if (m.tap) action(m.tap);
}
addEventListener('pointerup', finGeste); addEventListener('pointercancel', finGeste);

function poserDevant(i) {
  delete i.h; delete i.bouge; i.l = lieu; i.pose = 'debout'; i.x = camX + largeur / 2 + hasard(160) - 80; i.y = 760 + hasard(70); i.z = i.y;
  redessiner(i); anime(i); SONS.hop(); rayon(); sauver();
}
function remiser(i) {
  const n = noeud(i); if (n) n.remove(); SONS.pose();
  if (i.t == 'c') { i.l = null; delete i.h; } else S.it.splice(S.it.indexOf(i), 1);
}
const gensIci = sauf => S.it.filter(i => i.t == 'c' && i.l == lieu && i != sauf);
function lacher(i, e) {
  const L_ = LIEUX[lieu], D = contexte();
  i.x = borne(i.x, 40, L_.l - 40);
  if (i.t == 'c') {
    const s = L_.sieges.filter(s => Math.abs(i.x - s.x) < (s.pose == 'couche' ? 190 : 75) && Math.abs(i.y - s.y) < 125 && !gensIci(i).some(g => g.x == s.x && g.y == s.y)).sort((a, b) => Math.hypot(i.x - a.x, i.y - a.y) - Math.hypot(i.x - b.x, i.y - b.y))[0];
    if (s) {
      Object.assign(i, { x: s.x, y: s.y, z: s.z, pose: s.pose, bouge: s.bouge }); redessiner(i); SONS.pose();
      if (s.bouge == 'glisse') setTimeout(() => { if (i.x == s.x && i.y == s.y && i.l == lieu) { SONS.hop(); Object.assign(i, { x: 1215, y: 712, z: 712, bouge: null }); const n = redessiner(i); n.classList.add('tombe'); setTimeout(() => { i.pose = 'debout'; i.hum = 1; if (i.l == lieu) redessiner(i); sauver(); }, 700); } }, 350);
      if (s.coiffer) setTimeout(() => creer(i, 1), 350);
      return;
    }
    const h = L_.habiller;
    if (h && Math.hypot(i.x - h.x, i.y - 150 - h.y + 60) < h.r + 30 && i.y < 690) { i.y = i.z = 700; redessiner(i); return creer(i, 4); }
  } else {
    const p = { x: i.x, y: i.y - 24 };
    for (const c of gensIci().sort((a, b) => b.z - a.z)) {
      if (c.pose == 'couche') continue;
      const k = echelle(c), x = (p.x - c.x) / k, y = (p.y - c.y) / k - (c.pose == 'assis' ? 36 : 0), o = OBJ[i.t];
      if (Math.abs(x) < 78 && y < -128 && y > -290 && (o[1] == 'manger' || o[3] && o[3].porte)) {
        const n = noeud(i); if (n) n.remove(); S.it.splice(S.it.indexOf(i), 1);
        if (o[1] == 'manger') { SONS.miam(); c.hum = 5; dire(`${c.nom} : miam !`); setTimeout(() => { c.hum = 1; redessiner(c); }, 1300); } else { c.look.a = o[3].porte; SONS.bravo(); }
        redessiner(c); anime(c); return;
      }
      if (Math.abs(x) < 95 && y < -10 && y > -215) {
        const deja = S.it.find(o => o.h == c.id); if (deja) { delete deja.h; Object.assign(deja, { l: lieu, x: c.x + 90, y: c.y, pose: 'debout' }); tomber(deja); }
        i.h = c.id; i.l = null; const n = noeud(i); if (n) n.remove(); redessiner(c); SONS.pose(); return;
      }
    }
    const m = L_.marmite;
    if (m && OBJ[i.t][1] == 'manger' && Math.hypot(p.x - m.x, p.y - m.y) < m.r && !D.f.cuisson) return cuisiner(i, m);
  }
  tomber(i);
}
function tomber(i) {
  const D = contexte(); let s = null;
  if (i.t != 'c') s = LIEUX[lieu].surf(D).filter(s => i.x > s[0] - 14 && i.x < s[1] + 14 && s[2] > i.y - 48).sort((a, b) => a[2] - b[2])[0];
  if (s && i.y > SOL + 30 && s[2] - i.y > 60) s = null; // déjà au sol, devant le meuble
  if (OBJ[i.t] && (OBJ[i.t][3] || {}).flotte && i.y < SOL) { i.z = 4000; }
  else if (s) { i.x = borne(i.x, s[0] + 10, s[1] - 10); i.y = s[2]; i.z = s[3]; }
  else { i.y = borne(i.y, SOL + 40, 885); i.z = i.y; }
  const n = redessiner(i); n.classList.add('tombe'); placer(i, n); SONS.pose();
}
function cuisiner(i, m) {
  const f = drap(), n = noeud(i); if (n) n.remove(); S.it.splice(S.it.indexOf(i), 1);
  (f.marmite = f.marmite || []).push(i.t); SONS.pose();
  if (f.marmite.length < 2) { dessinerDecor(); return dire('Ajoute encore un ingrédient !'); }
  const a = f.marmite, l = lieu, fruit = ['mangue', 'banane', 'pasteque'];
  const plat = a.includes('riz') && a.some(x => x != 'riz' && !fruit.includes(x)) ? 'rizgras' : a.includes('poisson') ? 'poissonbraise' : a.every(x => fruit.includes(x)) ? 'salade' : a.includes('oeuf') && a.some(x => fruit.includes(x)) ? 'gateau' : 'sauce';
  f.cuisson = plat; dessinerDecor(); dire('Ça cuit…'); SONS.vent(); setTimeout(() => servir(l), 2200);
}
function servir(l) {
  const f = drap(l), plat = f.cuisson; if (!plat) return;
  const [x, y, z] = LIEUX[l].marmite.pose, o = { id: 'o' + seq++, t: plat, l, x, y, z };
  f.marmite = []; f.cuisson = null; S.it.push(o);
  if (l == lieu) { dessinerDecor(); redessiner(o); anime(o); SONS.bravo(); dire(`${OBJ[plat][0]} : c’est prêt !`); }
  sauver();
}
function toucher(i) {
  if (i.t == 'c') {
    if (i.pose == 'couche') return SONS.clic();
    i.hum = ((i.hum || 0) + 1) % 5; if (i.hum == 3) i.hum = 4; i.salut = i.hum == 1; redessiner(i); anime(i); SONS.hop(); fiche(i);
  } else {
    const o = OBJ[i.t][3] || {};
    if (o.cadeau) { const l = ['peluche', 'couronne', 'gateau', 'kora', 'baudruche', 'ballon']; i.t = l[hasard(l.length)]; SONS.bravo(); dire(`Surprise : ${OBJ[i.t][0].toLowerCase()} !`); }
    else if (o.bascule) { i.etat = !i.etat; SONS.clic(); }
    else o.son ? SONS[o.son]() : SONS.clic();
    redessiner(i); anime(i);
  }
  sauver();
}
fiche = i => { // petit crayon au-dessus du personnage touché, pour le modifier
  document.querySelectorAll('.crayon').forEach(n => n.remove());
  const n = noeud(i), g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'crayon'); g.dataset.tap = 'crayon:' + i.id; g.style.cursor = 'pointer';
  const w = Math.max(150, i.nom.length * 17 + 90), k = echelle(i);
  g.setAttribute('transform', `translate(${i.x},${i.y - 318 * k})`);
  g.innerHTML = G(R(-w / 2, -48, w, 52, 26, '#fff') + P('M-10,3 L0,16 L10,3', '#fff') + C(w / 2 - 28, -22, 19, '#ffb01f', 'stroke-width="4"') + L(`M${w / 2 - 35},-15 l12,-13`, O, 7)) + T(-24, -12, 28, O, esc(i.nom));
  g.dataset.z = 6000; $('monde').append(g); clearTimeout(fiche.t); fiche.t = setTimeout(() => g.remove(), 3500);
};
function action(a) {
  const [n, v] = a.split(':'), f = drap();
  if (n == 'crayon') return creer(parId(v));
  if (n == 'note') return ton(GAMME[v], .45, { type: 'triangle', v: .3 });
  if (n == 'donne') { const i = { id: 'o' + seq++, t: v }; S.it.push(i); return poserDevant(i); }
  if (n == 'cueille') { const i = { id: 'o' + seq++, t: 'mangue', l: lieu, x: 170 + hasard(420), y: 330 }; S.it.push(i); redessiner(i); const c = noeud(i); c.getBoundingClientRect(); i.y = 740 + hasard(110); i.z = i.y; c.dataset.z = i.z; c.classList.add('tombe'); ranger(c); placer(i, c); SONS.hop(); return sauver(); }
  if (n == 'craie') f.couleur = v;
  if (n == 'eponge') f.craie = [];
  if (n == 'tele') f.tele = ((f.tele || 0) + 1) % 4;
  if (n == 'frigo' || n == 'armoire') f[n] = !f[n];
  if (n == 'armoire' && f[n]) dire('Pose un personnage devant l’armoire pour l’habiller');
  SONS.clic(); dessinerDecor(); sauver();
}

/* ---------- Tiroir ---------- */
let onglet = 'gens';
const ONGLETS = { gens: 'Personnages', manger: 'À manger', jouer: 'Objets', porter: 'À porter', animaux: 'Animaux' };
function rayon() {
  $('onglets').innerHTML = Object.entries(ONGLETS).map(([k, t]) => `<button role="tab" data-o="${k}" aria-selected="${k == onglet}">${t}</button>`).join('');
  const r = $('rayon');
  r.innerHTML = onglet == 'gens' ? `<button class="nouveau" data-neuf="1">${IC('<circle cx="20" cy="20" r="16" fill="#ffb01f"/><path d="M20 13v14M13 20h14"/>')}Nouveau</button>` + S.it.filter(i => i.t == 'c').map(i => `<button data-c="${i.id}" class="${i.l == lieu ? 'parti' : ''}"><svg viewBox="-105 -305 210 315">${perso(i.look)}</svg>${esc(i.nom)}</button>`).join('')
    : Object.entries(OBJ).filter(([, o]) => o[1] == onglet).map(([k, o]) => `<button data-t="${k}"><svg viewBox="-66 -128 132 136">${G(o[2]())}</svg>${o[0]}</button>`).join('');
}
const choisirOnglet = e => { const b = e.target.closest('[data-o]'); if (b && !(main && main.tenu)) { onglet = b.dataset.o; $('rayon').scrollLeft = 0; rayon(); SONS.clic(); } };
$('onglets').addEventListener('pointerup', choisirOnglet); // pas « click » : le navigateur l'avale juste après un glisser rapide
$('onglets').addEventListener('click', e => { if (e.detail == 0) choisirOnglet(e); });
const fabrique = b => () => { if (b.dataset.c) { const i = parId(b.dataset.c), t = noeud(i); if (t) t.remove(); return i; } const i = { id: 'o' + seq++, t: b.dataset.t, l: lieu }; S.it.push(i); return i; };
$('rayon').addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); if (!b || b.dataset.neuf || main) return;
  main = { p: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, sorte: 'rayon', cree: fabrique(b) };
  if (b.hasPointerCapture && b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId);
});
$('rayon').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.neuf) creer(null); else if (e.detail == 0) poserDevant(fabrique(b)()); });
$('ouvrirTiroir').onclick = () => { tiroirOuvert = !tiroirOuvert; taille(); SONS.clic(); };
let sur = 0;
$('ranger').onclick = () => {
  if (Date.now() - sur > 3000) { sur = Date.now(); return dire('Touche encore pour tout remettre en place'); }
  sur = 0; S.it = S.it.filter(i => i.t == 'c' || (i.h ? true : i.l != lieu)).concat(objetsDepart(lieu)); S.f[lieu] = {}; dessinerLieu(); SONS.bravo(); sauver();
};

/* ---------- Créateur de personnage ---------- */
const RUBRIQUES = [['Peau', 's'], ['Coiffure', 'h', COIFFURES, 'hc'], ['Yeux', 'y', YEUX], ['Bouche', 'b', BOUCHES], ['Tenue', 'o', TENUES, 't1'], ['À porter', 'a', ACCESSOIRES], ['Taille', 'ta', TAILLES]];
let ed = null, retour = null, rub = 0;
const auHasard = () => look(hasard(6), hasard(10), hasard(8), hasard(5), hasard(5), hasard(6), hasard(10), hasard(10), hasard(3) ? 0 : hasard(9), hasard(4));
function creer(i, r = 0) {
  retour = ecran == 'createur' ? retour : { ecran, lieu, cam: camX, tiroir: tiroirOuvert };
  ed = { id: i ? i.id : null, nom: i ? i.nom : '', look: i ? { ...i.look } : auHasard() }; rub = r; va('createur'); peindre(); $('nomPerso').value = ed.nom;
}
function peindre() {
  const l = ed.look, [, k, noms, coul] = RUBRIQUES[rub];
  const e = .75 + ECHELLES[l.ta] * .25; $('modele').innerHTML = `<g transform="scale(${e})">${perso(l, { salut: true })}</g>`;
  $('supprimer').hidden = !ed.id;
  $('rubriques').innerHTML = RUBRIQUES.map((r, i) => `<button role="tab" data-r="${i}" aria-selected="${i == rub}">${r[0]}</button>`).join('');
  const past = (cle, liste, t) => (t ? `<h3>${t}</h3>` : '') + liste.map((c, i) => `<button class="teinte" data-k="${cle}" data-v="${i}" aria-pressed="${l[cle] == i}" aria-label="${t || 'Peau'} ${i + 1}" style="background:${c}"></button>`).join('');
  let h = '';
  if (k == 's') h = past('s', PEAUX);
  else {
    if (coul == 'hc') h = past('hc', CHEVEUX, 'Couleur des cheveux') + (l.h == 9 ? past('t2', TISSUS, 'Couleur du foulard') : '') + '<h3>Coiffure</h3>';
    const vb = k == 'o' ? '-80 -150 160 160' : k == 'ta' ? '-110 -320 220 330' : k == 'h' || k == 'a' ? '-112 -312 224 236' : '-70 -250 140 130';
    h += noms.map((n, i) => { const m = { ...l, [k]: i }; return `<button data-k="${k}" data-v="${i}" aria-pressed="${l[k] == i}"><svg viewBox="${vb}"><g transform="scale(${k == 'ta' ? ECHELLES[i] : 1})">${perso(m)}</g></svg>${n}</button>`; }).join('');
    if (coul == 't1') h += past('t1', TISSUS, 'Couleur principale') + past('t2', TISSUS, 'Deuxième couleur');
  }
  $('options').innerHTML = h;
}
$('rubriques').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { rub = +b.dataset.r; peindre(); $('options').scrollTop = 0; SONS.clic(); } });
$('options').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { ed.look[b.dataset.k] = +b.dataset.v; peindre(); SONS.prend(); } });
$('nomPerso').addEventListener('input', e => ed.nom = e.target.value);
$('hasard').onclick = () => { ed.look = auHasard(); peindre(); SONS.hop(); };
function sortir() { const r = retour; ed = null; va(r.ecran == 'lieu' ? 'lieu' : r.ecran, r.lieu); if (r.ecran == 'lieu') { camX = r.cam; tiroirOuvert = r.tiroir; taille(); } }
$('annuler').onclick = () => { SONS.clic(); sortir(); };
$('garder').onclick = () => {
  const n = ed.nom.trim() || ['Nafi', 'Salif', 'Zara', 'Idriss', 'Lina', 'Karim', 'Assita', 'Noé'][hasard(8)]; let i = parId(ed.id), neuf = !i;
  if (neuf) { i = { id: 'p' + seq++, t: 'c', l: null, pose: 'debout' }; S.it.unshift(i); }
  i.nom = n; i.look = ed.look; i.hum = 1; onglet = 'gens'; const l = retour.lieu; sortir(); SONS.bravo(); if (neuf && l) poserDevant(i); dire(neuf && !l ? `${n} t’attend dans le tiroir de chaque lieu` : `${n} est prêt à jouer !`); sauver();
};
let sup = 0;
$('supprimer').onclick = () => { if (Date.now() - sup > 3000) { sup = Date.now(); return dire('Touche encore pour supprimer'); } sup = 0; const m = S.it.find(i => i.h == ed.id); if (m) S.it.splice(S.it.indexOf(m), 1); S.it = S.it.filter(i => i.id != ed.id); sortir(); sauver(); };

/* ---------- Boutons communs ---------- */
$('jouer').onclick = () => { SONS.bravo(); va('carte'); };
$('versCreer').onclick = () => creer(null);
document.querySelectorAll('[data-va]').forEach(b => b.onclick = () => { SONS.clic(); va(b.dataset.va); });
document.querySelectorAll('[data-son]').forEach(b => b.onclick = () => { S.muet = !S.muet; icones(); SONS.clic(); sauver(); });
document.querySelectorAll('[data-nuit]').forEach(b => b.onclick = () => { S.nuit = !S.nuit; icones(); lieu ? dessinerDecor() : dessinerCarte(); SONS.clic(); sauver(); });
const entrer = e => { const b = e.target.closest('[data-lieu]'); if (b) { SONS.hop(); va('lieu', b.dataset.lieu); } };
$('ville').addEventListener('click', entrer);
$('ville').addEventListener('keydown', e => { if (e.key == 'Enter' || e.key == ' ') { e.preventDefault(); entrer(e); } });
addEventListener('resize', () => { if (document.activeElement == $('nomPerso')) return; ecran == 'lieu' ? taille() : ecran == 'carte' ? dessinerCarte() : ecran == 'titre' && dessinerTitre(); });
addEventListener('contextmenu', e => e.preventDefault());

function demarrer(chaud) {
  charger(chaud); icones();
  for (const l in LIEUX) if (S.f[l] && S.f[l].cuisson) servir(l);
  va('titre');
  if (chaud && chaud.ou) { const o = chaud.ou; if (o.ed) { va(o.r.ecran, o.r.lieu); creer(null, o.rub); ed = o.ed; retour = o.r; peindre(); $('nomPerso').value = ed.nom; } else if (o.ecran != 'createur') { va(o.ecran, o.lieu); if (o.lieu) { camX = o.cam; taille(); } } }
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ partie: S, ou: { ecran, lieu, cam: camX, ed, r: retour, rub } }));
hot && hot.ready ? hot.ready(demarrer) : demarrer(hot && hot.data);
}
