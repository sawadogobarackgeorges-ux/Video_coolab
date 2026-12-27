// Les petites images voyagent dans quatre paquets (dossier paquets/, fabriqué par outils/paquets.py) ; les décors se chargent un par un.
const IMG = {};
async function paquet(n) {
  for (let essai = 0; ; essai++) try {
    const r = await fetch(`paquets/${n}.json`); if (!r.ok) throw 0;
    for (const [k, b] of Object.entries(await r.json())) { const s = atob(b), t = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) t[i] = s.charCodeAt(i); IMG[k] = URL.createObjectURL(new Blob([t], { type: 'image/webp' })); }
    return;
  } catch (e) { if (essai > 2) throw e; await new Promise(r => setTimeout(r, 800)); }
}
{
const $ = id => document.getElementById(id), CLE = 'mylittlelife-1', L = 1376, H = 768;
const borne = (v, a, b) => Math.max(a, Math.min(b, v)), hasard = n => Math.floor(Math.random() * n);
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const CHAINES = Object.values(QUARTIERS).map(q => q[1]);

/* ---------- Partie sauvegardée ---------- */
let S = null, seq = 1;
function objetsDepart(l) {
  const o = Object.entries(POSES[l] || {}).filter(([k]) => OBJETS[k]).map(([k, p]) => [k, p[0], p[1]]);
  return [...o, ...(LIEUX[l].o || []).filter(([t]) => OBJETS[t])].map(([t, x, y]) => ({ id: 'o' + seq++, t, l, x, y }));
}
function nouvellePartie() {
  const it = [], mis = new Set(), pose = (k, l, x, y) => { if (GENS[k] && !mis.has(k)) { mis.add(k); it.push({ id: k, t: 'c', img: k, nom: GENS[k][0], l, x, y }); } };
  for (const l in LIEUX) for (const [k, p] of Object.entries(POSES[l] || {})) pose(k, l, p[0], p[1]);
  for (const l in LIEUX) { for (const [k, x, y] of LIEUX[l].g) pose(k, l, x, y); it.push(...objetsDepart(l)); }
  for (const k in GENS) pose(k, null, 0, 0);
  return { v: 1, it, heros: 'chloe', nuit: {}, muet: false, manette: false, seq };
}
function charger(chaud) {
  let d = chaud && chaud.partie;
  if (!d) try { d = JSON.parse(localStorage.getItem(CLE)); } catch { }
  S = d && d.v == 1 ? d : nouvellePartie(); seq = Math.max(seq, S.seq || 1);
}
let minuterie;
const sauver = () => { clearTimeout(minuterie); minuterie = setTimeout(ecrire, 400); };
function ecrire() { S.seq = seq; try { localStorage.setItem(CLE, JSON.stringify(S)); } catch { } }
addEventListener('pagehide', () => S && ecrire());
const parId = id => S.it.find(i => i.id == id), heros = () => parId(S.heros) || S.it.find(i => i.t == 'c');

/* ---------- Sons fabriqués ---------- */
let ac;
function ton(f, d = .15, { type = 'sine', v = .2, t = 0, vers } = {}) {
  if (S.muet) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state == 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), q = ac.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, q); if (vers) o.frequency.exponentialRampToValueAtTime(vers, q + d);
    g.gain.setValueAtTime(v, q); g.gain.exponentialRampToValueAtTime(.001, q + d); o.connect(g).connect(ac.destination); o.start(q); o.stop(q + d);
  } catch { }
}
const SONS = {
  prend: () => ton(420, .1, { vers: 640 }), pose: () => ton(300, .12, { vers: 170 }), clic: () => ton(620, .07), hop: () => ton(300, .25, { vers: 700 }), pas: () => ton(150, .05, { v: .06, vers: 90 }),
  miam: () => [0, .13, .26].forEach(t => ton(210, .09, { type: 'square', v: .07, t, vers: 120 })), eau: () => [0, .08, .17, .25].forEach(t => ton(900 + hasard(700), .1, { v: .07, t, vers: 500 })),
  bravo: () => [523, 659, 784, 1047].forEach((f, i) => ton(f, .22, { type: 'triangle', t: i * .09 })), porte: () => [440, 587].forEach((f, i) => ton(f, .18, { type: 'triangle', t: i * .1 })),
  piano: () => [392, 523, 659, 587, 523, 784].forEach((f, i) => ton(f, .5, { type: 'triangle', t: i * .16, v: .2 })), danse: () => [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => { ton(110, .1, { v: .3, t: i * .25, vers: 50 }); ton([523, 659, 587, 784][i % 4], .12, { type: 'square', v: .04, t: i * .25 + .12 }); }),
  chat: () => ton(560, .45, { type: 'triangle', vers: 380 }), chien: () => [0, .2].forEach(t => ton(420, .12, { type: 'sawtooth', v: .13, t, vers: 180 })), vache: () => ton(150, .8, { type: 'sawtooth', v: .1, vers: 110 }), poule: () => [0, .11, .22].forEach((t, i) => ton(i == 2 ? 900 : 620, .09, { type: 'square', v: .06, t })), klaxon: () => [0, .2].forEach(t => ton(350, .14, { type: 'square', v: .08, t })),
};
let motT;
function dire(t) { const m = $('mot'); m.textContent = t; m.classList.add('la'); clearTimeout(motT); motT = setTimeout(() => m.classList.remove('la'), 2000); }

/* ---------- Écrans ---------- */
let ecran = 'titre', lieu = null, change = false;
function va(e, l) {
  ecran = e; lieu = e == 'lieu' ? l : null; for (const n of ['titre', 'carte', 'lieu', 'createur']) $(n).hidden = n != e;
  if (e == 'titre') film(); else $('film').pause();
  if (e == 'carte') { $('feuille').hidden = true; dessinerPlan(); }
}
function film() { const f = $('film'); $('titre').classList.remove('pret'); f.currentTime = 0; const p = f.play(); if (p) p.catch(() => $('titre').classList.add('pret')); }
$('film').addEventListener('ended', () => $('titre').classList.add('pret'));
const IC = d => `<svg viewBox="0 0 40 40" fill="none" stroke="#6b3fa0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const DESSINS = { gauche: '<path d="M24 7L10 20l14 13"/>', droite: '<path d="M16 7l14 13-14 13"/>', plan: '<path d="M4 9l11-4 10 4 11-4v26l-11 4-10-4-11 4zM15 5v26M25 9v26" stroke-width="4"/>', ferme: '<path d="M10 10l20 20M30 10L10 30"/>', perso: '<circle cx="20" cy="12" r="7"/><path d="M6 35q2-13 14-13t14 13"/>', refaire: '<path d="M33 20A13 13 0 1 1 28 9.500M29 3v8h-8"/>', tiroir: '<path d="M6 14h28v19H6ZM14 14V7h12v7M16 23h8"/>', crayon: '<path d="M7 33l3-10L27 6l7 7-17 17z" stroke="#fff"/>', manette: '<circle cx="20" cy="20" r="15"/><circle cx="20" cy="20" r="5" fill="#6b3fa0"/>', plus: '<path d="M20 8v24M8 20h24"/>', moins: '<path d="M8 20h24"/>', son: '<path d="M5 15h6l9-8v26l-9-8H5ZM27 14q5 6 0 12M32 9q9 11 0 22" stroke-width="4"/>', muet: '<path d="M5 15h6l9-8v26l-9-8H5ZM27 15l9 10M36 15l-9 10" stroke-width="4"/>' };
function icones() {
  document.querySelectorAll('[data-ic]').forEach(b => b.innerHTML = IC(DESSINS[b.dataset.ic]));
  document.querySelectorAll('[data-son]').forEach(b => b.innerHTML = IC(S.muet ? DESSINS.muet : DESSINS.son));
}
function dessinerPlan() {
  $('reperes').innerHTML = REPERES.map(([k, n, x, y]) => `<button data-lieu="${k}" class="${QUARTIERS[k] ? 'gros' : ''}" style="left:${x / L * 100}%;top:${y / H * 100}%">${n}</button>`).join('');
  if (!dessinerPlan.vu) { dessinerPlan.vu = 1; const d = $('defile'); d.scrollLeft = (d.scrollWidth - d.clientWidth) / 2; }
}
$('reperes').onclick = e => { const b = e.target.closest('button'); if (!b) return; SONS.clic(); QUARTIERS[b.dataset.lieu] ? quartier(b.dataset.lieu) : entrer(b.dataset.lieu); };
function quartier(k) {
  $('nomQuartier').textContent = QUARTIERS[k][0]; $('feuille').hidden = false;
  $('vignettes').innerHTML = QUARTIERS[k][1].map(l => `<button data-lieu="${l}"><img src="${IMG[`images/m_${l}.webp`]}" alt="">${LIEUX[l].n}</button>`).join(''); $('vignettes').scrollTop = 0;
}
$('vignettes').onclick = e => { const b = e.target.closest('button'); if (b) { SONS.porte(); entrer(b.dataset.lieu); } };
$('feuille').onclick = e => { if (e.target == $('feuille') || e.target.closest('#fermer')) $('feuille').hidden = true; };

function voisins(l) {
  const c = CHAINES.find(c => c.includes(l)), i = c.indexOf(l);
  return [i ? c[i - 1] : l == 'devant' ? 'ruecom' : l == 'place' ? 'devant' : 'place', i < c.length - 1 ? c[i + 1] : 'place'];
}
const image = src => new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => ok(i); i.src = src; });
async function entrer(l, { avec, x, y } = {}) { // un seul décor chargé à la fois
  if (change) return; change = true; $('voile').classList.add('la');
  await Promise.all([image(`images/d_${l}.webp`), new Promise(r => setTimeout(r, 180))]);
  if (avec) { const p = libre(l, x ?? L / 2, y ?? 700); Object.assign(avec, { l, x: p.x, y: p.y, h: null }); delete avec.p; delete avec.sg; sauver(); }
  va('lieu', l); $('fond').src = `images/d_${l}.webp`; $('nomLieu').textContent = LIEUX[l].n;
  const [a, b] = voisins(l); $('avant').title = LIEUX[a].n; $('apres').title = LIEUX[b].n; $('avant').setAttribute('aria-label', 'Aller : ' + LIEUX[a].n); $('apres').setAttribute('aria-label', 'Aller : ' + LIEUX[b].n);
  if (S.manette) amenerHeros(); cam.x = avec ? avec.x : L / 2; cam.y = 520; cam.suit = true; rayon(); taille(); dessinerLieu(); $('voile').classList.remove('la'); change = false;
}
function amenerHeros() { const h = heros(); if (h.l != lieu) { const p = libre(lieu, L / 2, 710); Object.assign(h, { l: lieu, x: p.x, y: p.y }); delete h.p; } }

/* ---------- Caméra ---------- */
const cam = { x: L / 2, y: 500, z: 1, suit: true }; let ech = 1, tiroirOuvert = true, haut = 0;
function taille() {
  if (!lieu) return; const W = innerWidth, V = innerHeight, debout = V > W, t = debout ? borne(V * .23, 170, 230) : borne(V * .27, 124, 190);
  $('lieu').style.setProperty('--h', t + 'px'); $('lieu').style.setProperty('--t', tiroirOuvert ? t + 'px' : '0px'); $('tiroir').classList.toggle('ferme', !tiroirOuvert);
  haut = V - (tiroirOuvert ? t - 14 : 0); cadrer();
}
function cadrer() {
  const W = innerWidth; ech = Math.max(W / L, haut / H) * cam.z;
  const lx = W / ech / 2, ly = haut / ech / 2; cam.x = borne(cam.x, lx, L - lx); cam.y = borne(cam.y, ly, H - ly);
  if (tiroirOuvert && cam.z == 1 && cam.suit) cam.y = H - ly;
  $('cam').style.transform = `translate(${W / 2 - cam.x * ech}px,${haut / 2 - cam.y * ech}px) scale(${ech})`;
}
const zoomer = f => { cam.z = borne(cam.z * f, 1, 2.6); cadrer(); };
const monde = (x, y) => ({ x: (x - innerWidth / 2) / ech + cam.x, y: (y - haut / 2) / ech + cam.y });

/* ---------- Sol, murs et meubles ---------- */
const solHaut = l => (NAV[l].f || LIEUX[l].f);
const dedans = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y != p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
function passe(l, x, y) {
  const n = NAV[l]; if (x < 14 || x > L - 14 || y > 758 || y < solHaut(l) - (n.w ? 400 : 0)) return false;
  return !(n.w && !dedans(n.w, x, y)) && !(n.b || []).some(b => x > b[0] && x < b[1] && y > b[2] && y < b[3]);
}
function libre(l, x, y) { // l'endroit libre le plus proche
  x = borne(x, 20, L - 20); y = borne(y, 200, 756); if (passe(l, x, y)) return { x, y };
  for (let r = 12; r < 900; r += 12) for (let a = 0; a < 16; a++) { const u = x + Math.cos(a * Math.PI / 8) * r, v = y + Math.sin(a * Math.PI / 8) * r * .7; if (passe(l, u, v)) return { x: u, y: v }; }
  return { x: L / 2, y: 740 };
}
const nage = (l, x, y) => (NAV[l].eau || []).some(e => x > e[0] && x < e[1] && y > e[2] && y < e[3]);
const profondeur = (l, y) => (LIEUX[l].t || 1) * (.86 + .14 * borne((y - solHaut(l)) / (756 - solHaut(l)), 0, 1.1));

/* ---------- Dessin des personnages et des objets ---------- */
const HAUT = 318, looks = {};
const source = i => i.img ? IMG[`images/p_${i.img}.webp`] : looks[i.id] || '';
function gabarit(i) { // taille affichée, avant la profondeur
  if (i.t == 'c') { const h = HAUT * (i.img ? GENS[i.img][1] : .86), d = i.img ? TAILLES[i.img] : [450, 595]; return i.img && !d ? [90, h] : [h * d[0] / d[1] * (i.img ? 1 : 1.12), h * (i.img ? 1 : 1.12)]; }
  const o = OBJETS[i.t], d = TAILLES[i.t] || [60, 60, 60], w = o[2] || borne(d[2], 34, 430); return [w, w * d[1] / d[0]];
}
const assisDeja = i => i.img && GENS[i.img][2];
function contenu(i) {
  const [w, h] = gabarit(i); if (i.t != 'c') return `<div class="image" style="width:${w}px;height:${h}px;left:${-w / 2}px;top:${-h}px"><img src="${IMG[`images/p_${i.t}.webp`]}" style="width:100%;height:100%" alt="" draggable="false"></div><div class="zone" style="left:${-Math.max(w, 60) / 2}px;top:${-Math.max(h, 60)}px;width:${Math.max(w, 60)}px;height:${Math.max(h, 60)}px"></div>`;
  const s = esc(source(i)), pas = i.img ? 0 : h * .016, morceau = (x, y, l, k, c) => `<div class="bas ${c}" style="left:${x}px;top:${y}px;width:${l}px;height:${k}px"><img src="${s}" style="width:${w}px;height:${h}px;position:absolute;left:${-x}px;top:${-y}px" alt="" draggable="false"></div>`;
  const j = h * .83, assis = i.p == 'assis' && !assisDeja(i), dort = i.p == 'dort', m = S.it.find(o => o.h == i.id);
  const corps = assisDeja(i) || dort ? morceau(0, 0, w, h, 'tronc') : morceau(0, j - 1, w / 2, h - j + 1, 'jg') + morceau(w / 2, j - 1, w / 2, h - j + 1, 'jd') + morceau(0, 0, w, j + 1, 'tronc');
  const tenu = m ? (() => { const [a, b] = gabarit(m), k = Math.min(1, 95 / Math.max(a, b)); return `<div class="tenu" data-i="${m.id}" style="left:${w * (i.img ? .74 : .66) - a * k / 2}px;top:${h * .72 - b * k}px;width:${a * k}px;height:${b * k}px"><img src="${IMG[`images/p_${m.t}.webp`]}" style="width:100%;height:100%" alt="" draggable="false"></div>`; })() : '';
  return `<div class="ombre" style="width:${w * .7}px;height:${w * .16}px;left:${-w * .35}px;top:${-w * .1}px"></div><div class="image ${assis ? 'assis' : ''} ${dort ? 'dort' : ''}" style="width:${w}px;height:${h}px;left:${-w / 2}px;top:${-h + pas}px;--j:${h * .17}px;--dy:${w * .42}px">${corps}${tenu}</div>${dort ? `<div class="zzz" style="left:-40px;top:${-w * .9}px">z z z</div>` : ''}<div class="zone" style="${dort ? `left:${-h / 2}px;top:${-w}px;width:${h}px;height:${w}px` : `left:${-w * .4}px;top:${-h}px;width:${w * .8}px;height:${h}px`}"></div>`;
}
const noeud = i => $('monde').querySelector(`.o[data-i="${i.id}"]`);
function placer(i, n = noeud(i)) {
  if (!n) return; const k = i.leve ? i.leve : profondeur(lieu, i.p || i.pl ? Math.max(i.y, solHaut(lieu)) : i.y);
  n.style.transform = `translate(${i.x}px,${i.y}px) scale(${k * (i.d == -1 ? -1 : 1)},${k})`; n.style.zIndex = i.leve ? 9000 : Math.round((i.z || i.y) * 5);
  n.classList.toggle('nage', i.t == 'c' && !i.leve && !i.p && nage(lieu, i.x, i.y));
}
function redessiner(i) {
  if (i.h) i = parId(i.h) || i; let n = noeud(i); if (i.l != lieu || i.h) { if (n) n.remove(); return; }
  if (!n) { n = document.createElement('div'); n.className = 'o'; n.dataset.i = i.id; $('monde').append(n); }
  n.innerHTML = contenu(i); placer(i, n); return n;
}
const NOMS = { lampe: 'Lampe', feu: 'Feu', frigo: 'Frigo', four: 'Four', robinet: 'Eau', miroir: 'Miroir', ordi: 'Ordinateur', glisse: 'Toboggan', douche: 'Douche', piano: 'Piano', caisse: 'Caisse', fontaine: 'Fontaine', bus: 'Prendre le bus' };
const actionsIci = () => [...(NAV[lieu].i || []).map(([s, x, y, a, b]) => ({ s, x, y, a, n: s == 'servir' ? b : s == 'miroir' && a ? a : NOMS[s] })), ...(NAV[lieu].p || []).map(([x, y, a, n]) => ({ s: 'porte', x, y, a, n }))];
function dessinerLieu() {
  $('monde').innerHTML = actionsIci().map((a, n) => `<button class="point ${a.s == 'porte' ? 'entree' : ''}" data-act="${n}" style="left:${borne(a.x, 70, L - 70)}px;top:${a.y - 6}px;z-index:${Math.round(a.y * 5) - 200}">${a.n}</button>`).join('');
  S.it.filter(i => !i.h && i.l == lieu).forEach(i => { delete i.leve; delete i.but; i.repos = 4 + hasard(12); redessiner(i); }); nuit();
}
const nuit = () => $('lieu').classList.toggle('nuit', !!S.nuit[lieu]);
function anime(i, c = 'saute') { const n = noeud(i.h ? parId(i.h) : i); if (!n) return; n.classList.remove(c); n.getBoundingClientRect(); n.classList.add(c); setTimeout(() => n.classList.remove(c), c == 'danse' ? 2400 : 600); }
function coeur(i, t = '♥') { const e = document.createElement('div'); e.className = 'coeur'; e.textContent = t; e.style.left = i.x - 14 + 'px'; e.style.top = i.y - gabarit(i)[1] * profondeur(lieu, i.y) - 30 + 'px'; $('monde').append(e); setTimeout(() => e.remove(), 1100); }

/* ---------- Le doigt : tout se prend et se déplace ---------- */
let geste = null; const doigts = new Map(); let pince = 0;
$('scene').addEventListener('pointerdown', e => {
  doigts.set(e.pointerId, [e.clientX, e.clientY]); $('scene').setPointerCapture(e.pointerId);
  if (doigts.size == 2 && !(geste && geste.tenu)) { geste = null; pince = ecart(); return; }
  if (geste) return; const o = e.target.closest('[data-i]'), a = e.target.closest('[data-act]');
  geste = { p: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, i: o && parId(o.dataset.i), a: a && a.dataset.act, bulle: e.target.closest('[data-modif]') };
});
const ecart = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
function lever(i, e) {
  const p = monde(e.clientX, e.clientY); if (i.h) { const c = parId(i.h); i.h = null; i.l = lieu; redessiner(c); geste.dx = 0; geste.dy = 30; }
  else if (geste.neuf || i.p == 'dort') { geste.dx = 0; geste.dy = i.t == 'c' ? 150 : 30; } else { geste.dx = i.x - p.x; geste.dy = i.y - p.y; }
  const k = profondeur(lieu, 700); delete i.p; delete i.pl; delete i.z; delete i.but; i.l = lieu; i.leve = k * 1.06; i.x = p.x + geste.dx; i.y = p.y + geste.dy; geste.tenu = true; $('jeu').classList.add('prise'); SONS.prend(); redessiner(i); if (i.t == 'c') { S.heros = i.id; boutons(); }
}
const surTiroir = e => tiroirOuvert && e.clientY > innerHeight - $('tiroir').offsetHeight + 6;
addEventListener('pointermove', e => {
  if (doigts.has(e.pointerId)) doigts.set(e.pointerId, [e.clientX, e.clientY]);
  if (doigts.size == 2 && !geste) { const d = ecart(); if (pince) { cam.suit = false; zoomer(d / pince); } pince = d; return; }
  if (!geste || e.pointerId != geste.p) return; const loin = Math.hypot(e.clientX - geste.x0, e.clientY - geste.y0) > 8; geste.bouge = geste.bouge || loin;
  if (geste.rayon) { if (e.clientY < $('rayon').getBoundingClientRect().top || (e.pointerType == 'mouse' && loin) || geste.y0 - e.clientY > 20) { geste.i = geste.rayon(); geste.rayon = null; geste.neuf = true; lever(geste.i, e); } }
  else if (geste.i) { if (geste.bouge && !geste.tenu) lever(geste.i, e); if (geste.tenu) { const p = monde(e.clientX, e.clientY); geste.i.x = p.x + geste.dx; geste.i.y = p.y + geste.dy; geste.sur = surTiroir(e); placer(geste.i); } }
  else if (geste.bouge) { cam.suit = false; cam.x -= (e.clientX - geste.x) / ech; cam.y -= (e.clientY - geste.y) / ech; cadrer(); }
  geste.x = e.clientX; geste.y = e.clientY;
});
function fin(e) {
  doigts.delete(e.pointerId); pince = 0; if (!geste || e.pointerId != geste.p) return; const g = geste; geste = null; $('jeu').classList.remove('prise');
  if (g.tenu) { delete g.i.leve; surTiroir(e) ? remiser(g.i) : lacher(g.i, g); rayon(); return sauver(); }
  if (g.bouge || e.type != 'pointerup') return;
  if (g.rayon) return poserDevant(g.rayon()); if (g.bulle) return creer(parId(g.bulle.dataset.modif)); if (g.a) return agir(actionsIci()[g.a]); if (g.i) toucher(g.i);
}
addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
$('scene').addEventListener('wheel', e => { if (e.ctrlKey) zoomer(e.deltaY < 0 ? 1.1 : .9); else { cam.suit = false; cam.x += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / ech; cadrer(); } }, { passive: true });
$('monde').addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a && e.detail == 0) agir(actionsIci()[a.dataset.act]); });

function supprimer(i) { const n = noeud(i); if (n) n.remove(); S.it.splice(S.it.indexOf(i), 1); }
function remiser(i) { SONS.pose(); if (i.t != 'c') return supprimer(i); const n = noeud(i); if (n) n.remove(); i.l = null; }
function poserDevant(i, x, y) { const p = libre(lieu, x ?? cam.x + hasard(200) - 100, y ?? 700 + hasard(50)); delete i.p; delete i.pl; delete i.z; i.h = null; Object.assign(i, { l: lieu, x: p.x, y: p.y }); if (i.t == 'c') { S.heros = i.id; boutons(); } redessiner(i); anime(i); SONS.hop(); rayon(); sauver(); }
const gensIci = sauf => S.it.filter(i => i.t == 'c' && i.l == lieu && i != sauf);
function siege(i, marge = 1) { // le siège ou le lit libre le plus proche
  const pris = s => gensIci(i).some(g => g.p && g.x == s[0] && Math.abs(g.y - s[1]) < 60), q = LIEUX[lieu];
  const t = [...(q.a || []).map(s => ({ s, p: 'assis' })), ...(q.lit ? [{ s: q.lit, p: 'dort' }] : [])].map(o => ({ ...o, d: Math.hypot((i.x - o.s[0]) / (o.p == 'dort' ? 2.2 : 1), (i.y - o.s[1] - 40) * .8) })).filter(o => o.d < 85 * marge && !pris(o.s)); return t.sort((a, b) => a.d - b.d)[0];
}
function asseoir(i, o) { i.x = o.s[0]; i.y = o.s[1] + (o.p == 'dort' ? 25 : (assisDeja(i) ? 26 : 46) * profondeur(lieu, 640)); i.p = o.p; i.z = o.s[1] + (o.p == 'dort' ? 120 : 110); delete i.but; redessiner(i); SONS.pose(); sauver(); }
function donner(i, c) { const v = S.it.find(o => o.h == c.id); if (v) { v.h = null; tomber(Object.assign(v, { l: lieu, x: c.x + 80, y: c.y })); } const n = noeud(i); if (n) n.remove(); i.h = c.id; i.l = null; redessiner(c); SONS.pose(); }
function manger(i, c) { supprimer(i); redessiner(c); anime(c, 'croque'); SONS.miam(); coeur(c); dire(`${c.nom} : miam !`); }
function lacher(i, g) {
  const [a, b] = voisins(lieu); if (i.t == 'c' && !g.neuf && g.x < 34) return entrer(a, { avec: i, x: 1240, y: i.y }); if (i.t == 'c' && !g.neuf && g.x > innerWidth - 34) return entrer(b, { avec: i, x: 130, y: i.y });
  i.x = borne(i.x, 20, L - 20);
  if (i.t == 'c') {
    const s = siege(i); if (s) return asseoir(i, s);
    const d = (NAV[lieu].p || []).find(p => Math.abs(p[0] - i.x) < 60 && Math.abs(p[1] - i.y) < 60); if (d) return SONS.porte(), entrer(d[2], { avec: i });
    return tomber(i);
  }
  const [, oh] = gabarit(i), py = i.y - oh * profondeur(lieu, i.y) / 2;
  for (const c of gensIci().sort((a, b) => b.y - a.y)) {
    if (c.p == 'dort') continue; const [w, h] = gabarit(c), k = profondeur(lieu, c.y), x = Math.abs(i.x - c.x) / k, y = (c.y - py) / k; if (x > w * .5 || y < h * .1 || y > h * 1.05) continue;
    if (OBJETS[i.t][1] == 'manger' && y > h * .42) return manger(i, c); if (gabarit(i)[0] < 170) return donner(i, c);
  }
  tomber(i);
}
function tomber(i) {
  let n = null; delete i.pl; delete i.z;
  if (i.t != 'c') { const s = (LIEUX[lieu].s || []).filter(s => i.x > s[0] - 10 && i.x < s[1] + 10 && s[2] > i.y - 45 && !(i.y > solHaut(lieu) + 25 && passe(lieu, i.x, i.y))).sort((a, b) => a[2] - b[2])[0]; if (s && gabarit(i)[0] < 260) { i.x = borne(i.x, s[0] + 12, s[1] - 12); i.y = s[2]; i.pl = 1; i.z = s[2] + 60; } }
  if (!i.pl) { const p = libre(lieu, i.x, Math.max(i.y, solHaut(lieu) + 6)); i.x = p.x; i.y = p.y; }
  n = redessiner(i); if (n) { n.classList.add('tombe'); setTimeout(() => n.classList.remove('tombe'), 250); } nage(lieu, i.x, i.y) ? SONS.eau() : SONS.pose(); i.repos = 15 + hasard(15); return n;
}
const CRIS = { chaton: 'chat', chatroux: 'chat', chatgris: 'chat', minichat: 'chat', golden: 'chien', chiot: 'chien', chiendort: 'chien', vache1: 'vache', vache3: 'vache', vache4: 'vache', poulerousse: 'poule', pouleblanche: 'poule' };
function toucher(i) {
  if (i.t != 'c') { const r = OBJETS[i.t][1] == 'rouler'; SONS[CRIS[i.t] || (r ? 'klaxon' : 'clic')](); if (OBJETS[i.t][1] == 'animaux') coeur(i); return anime(i.h ? i : i); }
  if (i.p == 'dort') { delete i.p; delete i.z; tomber(Object.assign(i, { y: solHaut(lieu) + 60 })); return sauver(); }
  S.heros = i.id; boutons(); anime(i); SONS.hop(); bulle(i); rayon(); sauver();
}
function bulle(i) {
  document.querySelectorAll('.bulle').forEach(n => n.remove()); const b = document.createElement('div'), k = profondeur(lieu, i.y); b.className = 'bulle' + (i.img ? ' seule' : '');
  b.style.left = borne(i.x, 120, L - 120) + 'px'; b.style.top = Math.max(110, i.y - gabarit(i)[1] * k - 8) + 'px'; b.innerHTML = `<span>${esc(i.nom)}</span>` + (i.img ? '' : `<button data-modif="${i.id}" aria-label="Modifier ${esc(i.nom)}">${IC(DESSINS.crayon)}</button>`); $('monde').append(b); setTimeout(() => b.remove(), 3000);
}

/* ---------- Actions du décor ---------- */
function agir(a) {
  if (!a) return; const h = heros(), present = h && h.l == lieu ? h : null, sers = l => { const i = { id: 'o' + seq++, t: l[hasard(l.length)] }; S.it.push(i); poserDevant2(i, a); dire(OBJETS[i.t][0] + ' !'); };
  const f = {
    porte: () => { SONS.porte(); entrer(a.a, { avec: present }); }, bus: () => { SONS.klaxon(); va('carte'); }, lampe: () => { S.nuit[lieu] = !S.nuit[lieu]; nuit(); SONS.clic(); }, feu: () => { SONS.pas(); dire('Le feu réchauffe la pièce'); },
    servir: () => sers(a.a), frigo: () => sers(['lait', 'pommerouge', 'jusorange', 'gateaufraise', 'raisin', 'avocat', 'salade']),
    four: () => { const t = present && S.it.find(i => i.h == present.id && OBJETS[i.t][1] == 'manger'); dire('Ça cuit…'); SONS.pas(); const l = lieu; setTimeout(() => { if (lieu != l) return; if (t && S.it.includes(t)) { supprimer(t); redessiner(present); } sers(['pizza', 'gateauchoco', 'painrond', 'tarte']); SONS.bravo(); }, 1500); },
    robinet: () => { SONS.eau(); eclabousse(a.x, a.y - 150); }, douche: () => { SONS.eau(); eclabousse(a.x, a.y - 180); if (present) { dire('Tout propre !'); coeur(present, '✦'); } }, fontaine: () => { SONS.eau(); eclabousse(a.x, a.y - 190); },
    piano: () => { SONS.piano(); gensIci().forEach(g => anime(g, 'danse')); }, ordi: () => { SONS.bravo(); dire('L’ordinateur s’allume'); }, caisse: () => { SONS.bravo(); dire('Merci, à bientôt !'); },
    miroir: () => present && !present.img ? creer(present) : creer(null),
    glisse: () => { if (!present) return dire('Touche d’abord un personnage'); const [x, y, u, v] = a.a, n = (delete present.p, Object.assign(present, { x, y, z: 760 }), redessiner(present)); SONS.hop(); n.style.transition = 'transform .8s ease-in .3s'; n.getBoundingClientRect(); requestAnimationFrame(() => { present.x = u; present.y = v; placer(present, n); }); setTimeout(() => { n.style.transition = ''; delete present.z; tomber(present); sauver(); }, 1200); },
  }[a.s]; if (f) f(); sauver();
}
function poserDevant2(i, a) { const p = libre(lieu, a.x + hasard(90) - 45, a.y + 45); Object.assign(i, { l: lieu, x: p.x, y: p.y }); redessiner(i); anime(i); SONS.hop(); sauver(); }
function eclabousse(x, y) { for (let k = 0; k < 9; k++) { const e = document.createElement('i'); e.className = 'goutte'; e.style.cssText = `left:${x + hasard(90) - 45}px;top:${y + hasard(40)}px;animation-delay:${k * .06}s`; $('monde').append(e); setTimeout(() => e.remove(), 1300); } }

/* ---------- Marche : manette (en option) et promenades ---------- */
const man = { x: 0, y: 0, court: false, bord: 0 }; let avant = 0, bouts = 0;
function marcher(i, dx, dy, v, dt) { // avance en glissant le long des obstacles
  const k = profondeur(lieu, i.y), x = i.x + dx * v * k * dt, y = i.y + dy * v * k * .7 * dt; let ok = false;
  if (!passe(lieu, i.x, i.y)) { const p = libre(lieu, i.x, i.y); i.x = p.x; i.y = p.y; }
  if (passe(lieu, x, y)) { i.x = x; i.y = y; ok = true; } else if (passe(lieu, x, i.y)) { i.x = x; ok = Math.abs(dx) > .15; } else if (passe(lieu, i.x, y)) { i.y = y; ok = Math.abs(dy) > .15; }
  if (Math.abs(dx) > .2) i.d = dx < 0 ? -1 : 1; placer(i); return ok;
}
function boucle(t) {
  requestAnimationFrame(boucle); const dt = Math.min(.05, (t - avant) / 1000); avant = t; if (!lieu || change || document.hidden) return;
  const h = heros(), joue = S.manette && h && h.l == lieu && !(geste && geste.tenu), f = Math.hypot(man.x, man.y);
  if (joue) {
    const n = noeud(h); let va_ = false;
    if (f > .15) {
      if (h.p) { delete h.p; delete h.z; const p = libre(lieu, h.x, h.y + 60); h.x = p.x; h.y = p.y; redessiner(h); }
      va_ = true; marcher(h, man.x, man.y, man.court ? 520 : 270, dt); cam.suit = true; bouts += dt; if (bouts > (man.court ? .2 : .32)) { bouts = 0; SONS.pas(); }
      man.bord = (h.x < 24 && man.x < -.4) || (h.x > L - 24 && man.x > .4) ? man.bord + dt : 0;
      if (man.bord > .25) { man.bord = 0; const [a, b] = voisins(lieu), g = h.x < 100; SONS.porte(); return entrer(g ? a : b, { avec: h, x: g ? 1300 : 76, y: h.y }); }
    }
    if (n) { n.classList.toggle('marche', va_); n.classList.toggle('court', va_ && man.court); }
    if (cam.suit) { const a = Math.min(1, dt * 6); cam.x += (h.x - cam.x) * a; cam.y += (h.y - 130 - cam.y) * a; cadrer(); } proche();
  }
  if (geste && geste.tenu && !geste.sur) { const v = geste.x < 60 ? -1 : geste.x > innerWidth - 60 ? 1 : 0; if (v) { const x = cam.x; cam.suit = false; cam.x += v * 520 * dt; cadrer(); geste.i.x += cam.x - x; placer(geste.i); } }
  for (const i of gensIci()) { // les autres se promènent un peu
    if (i.p || i.leve || assisDeja(i) || (joue && i == h) || (geste && geste.i == i)) continue; const n = noeud(i); if (!n) continue;
    if (i.but) { const dx = i.but[0] - i.x, dy = i.but[1] - i.y, d = Math.hypot(dx, dy); if (d < 8 || !marcher(i, dx / d, dy / d, 95, dt)) { delete i.but; i.repos = 8 + hasard(16); n.classList.remove('marche'); } else n.classList.add('marche'); }
    else if ((i.repos = (i.repos ?? 6) - dt) < 0) { if (i.t == 'c' && hasard(3)) { const p = libre(lieu, i.x + hasard(360) - 180, i.y + hasard(90) - 45); i.but = [p.x, p.y]; } else { i.repos = 6 + hasard(12); anime(i); } }
  }
}
let cible = null;
function proche() { // ce que le personnage peut faire ici
  const h = heros(); let c = null; const m = S.it.find(i => i.h == h.id);
  if (h.p) c = { n: h.p == 'dort' ? 'Se réveiller' : 'Se lever', f: () => { delete h.p; delete h.z; tomber(Object.assign(h, { y: h.y + 50 })); } };
  else {
    const q = [], k = profondeur(lieu, h.y), d = (x, y) => Math.hypot(h.x - x, (h.y - y) * 1.2) / k; if (m && OBJETS[m.t][1] == 'manger') q.push({ d: 70, n: 'Manger', f: () => manger(m, h) });
    actionsIci().forEach(a => q.push({ d: d(a.x, a.y), n: a.s == 'porte' ? 'Entrer' : a.n, f: () => agir(a) }));
    const s = siege(h, 2.3); if (s) q.push({ d: s.d * .6, n: s.p == 'dort' ? 'Dormir' : 'S’asseoir', f: () => asseoir(h, s) });
    if (!m) S.it.filter(i => i.l == lieu && i.t != 'c' && !i.h && gabarit(i)[0] < 170).forEach(i => q.push({ d: d(i.x, i.pl ? i.y + 90 : i.y) + 5, n: 'Prendre', f: () => { donner(i, h); } }));
    gensIci(h).forEach(g => q.push({ d: d(g.x, g.y) + 25, n: 'Parler', f: () => { anime(g); anime(h); coeur(g); bulle(g); SONS.hop(); } })); c = q.filter(o => o.d < 125).sort((a, b) => a.d - b.d)[0] || null;
  }
  cible = c; const b = $('faire'), t = c ? c.n : ''; if (b.textContent != t) b.textContent = t; b.classList.toggle('vide', !c); $('poser').hidden = !m;
}
function boutons() { $('pad').hidden = !S.manette; $('manette').setAttribute('aria-pressed', S.manette); if (lieu && S.manette) { const h = heros(); if (h.l != lieu) amenerHeros(), redessiner(h); } }
$('manette').onclick = () => { S.manette = !S.manette; if (S.manette) { tiroirOuvert = false; cam.z = Math.max(cam.z, 1.25); } else cam.z = 1; cam.suit = true; boutons(); taille(); SONS.clic(); if (S.manette) dire('Guide ' + heros().nom + ' avec le joystick'); sauver(); };
$('faire').onclick = () => { if (cible) { cible.f(); sauver(); } };
$('poser').onclick = () => { const h = heros(), m = S.it.find(i => i.h == h.id); if (!m) return; m.h = null; Object.assign(m, { l: lieu, x: h.x + 55 * (h.d || 1), y: h.y - 60 }); redessiner(h); const s = (LIEUX[lieu].s || []).filter(s => m.x > s[0] && m.x < s[1] && Math.abs(s[2] - h.y) < 210).sort((a, b) => b[2] - a[2])[0]; if (s) { m.y = s[2] - 5; } else m.y = h.y + 4; tomber(m); sauver(); };
$('danser').onclick = () => { const h = heros(); if (h.p) return; anime(h, 'danse'); SONS.danse(); };
$('courir').onclick = () => { man.court = !man.court; $('courir').setAttribute('aria-pressed', man.court); };
const joy = $('joy'); let jp = null;
const tire = e => { const r = joy.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * .7), y = (e.clientY - r.top - R) / (R * .7); const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } man.x = x; man.y = y; $('bille').style.transform = `translate(${x * R * .6}px,${y * R * .6}px)`; };
joy.addEventListener('pointerdown', e => { e.stopPropagation(); jp = e.pointerId; joy.setPointerCapture(jp); tire(e); }); joy.addEventListener('pointermove', e => { if (e.pointerId == jp) tire(e); });
const relache = e => { if (e.pointerId == jp) { jp = null; man.x = man.y = 0; $('bille').style.transform = ''; sauver(); } }; joy.addEventListener('pointerup', relache); joy.addEventListener('pointercancel', relache);
const TOUCHES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, bas = new Set();
const clavier = () => { man.x = man.y = 0; bas.forEach(k => { man.x += TOUCHES[k][0]; man.y += TOUCHES[k][1]; }); };
addEventListener('keydown', e => { if (lieu && S.manette && TOUCHES[e.key]) { bas.add(e.key); clavier(); e.preventDefault(); } }); addEventListener('keyup', e => { if (bas.delete(e.key)) clavier(); });

/* ---------- Tiroir ---------- */
let onglet = 'gens'; const ONGLETS = { gens: 'Personnages', manger: 'À manger', jouer: 'Jouets', animaux: 'Animaux', rouler: 'Véhicules', deco: 'Objets' };
function rayon() {
  $('onglets').innerHTML = Object.entries(ONGLETS).map(([k, t]) => `<button role="tab" data-o="${k}" aria-selected="${k == onglet}">${t}</button>`).join('');
  $('rayon').innerHTML = onglet == 'gens' ? `<button class="nouveau" data-neuf="1">${IC(DESSINS.plus)}Créer</button>` + S.it.filter(i => i.t == 'c').sort((a, b) => !!a.img - !!b.img).map(i => `<button data-c="${i.id}" class="${i.l == lieu ? 'ici' : ''}"><img src="${esc(source(i))}" alt="" loading="lazy">${esc(i.nom)}</button>`).join('') : Object.entries(OBJETS).filter(([, o]) => o[1] == onglet).map(([k, o]) => `<button data-t="${k}"><img src="${IMG[`images/p_${k}.webp`]}" alt="" loading="lazy">${o[0]}</button>`).join('');
}
const choisirOnglet = e => { const b = e.target.closest('[data-o]'); if (b && !(geste && geste.tenu)) { onglet = b.dataset.o; rayon(); $('rayon').scrollLeft = 0; SONS.clic(); } };
$('onglets').addEventListener('pointerup', choisirOnglet); $('onglets').addEventListener('click', e => { if (e.detail == 0) choisirOnglet(e); });
const fabrique = b => () => { if (b.dataset.c) { const i = parId(b.dataset.c), n = noeud(i); if (n) n.remove(); return i; } const i = { id: 'o' + seq++, t: b.dataset.t, l: lieu }; S.it.push(i); return i; };
$('rayon').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b || b.dataset.neuf || geste) return; geste = { p: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, rayon: fabrique(b) }; if (b.hasPointerCapture && b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); });
$('rayon').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.neuf) creer(null); else if (e.detail == 0) poserDevant(fabrique(b)()); });
$('ouvrirTiroir').onclick = () => { tiroirOuvert = !tiroirOuvert; taille(); SONS.clic(); };
let sur = 0;
$('ranger').onclick = () => { if (Date.now() - sur > 3000) { sur = Date.now(); return dire('Touche encore pour tout remettre en place'); } sur = 0; S.it = S.it.filter(i => i.t == 'c' || i.h || i.l != lieu).concat(objetsDepart(lieu)); S.nuit[lieu] = false; dessinerLieu(); SONS.bravo(); sauver(); };
const passer = k => { const h = heros(); SONS.porte(); entrer(voisins(lieu)[k], S.manette && h.l == lieu ? { avec: h, x: k ? 90 : 1286 } : {}); };
$('avant').onclick = () => passer(0); $('apres').onclick = () => passer(1); $('zplus').onclick = () => { cam.suit = !!S.manette; zoomer(1.25); }; $('zmoins').onclick = () => zoomer(.8);

/* ---------- Mon personnage ---------- */
const RUB = [['Peau', 'peau'], ['Coiffure', 'ch', COIFFURES], ['Cheveux', 'couleur'], ['Yeux', 'yeux'], ['Bouche', 'bo', BOUCHES], ['Robes', 'robe', ROBES], ['Hauts', 'haut', HAUTS], ['Bas', 'bas', BAS]], COULS = { peau: PEAUX, couleur: COUL_CHEVEUX, yeux: COUL_YEUX };
let ed = null, rub = 1, retour = null;
function creer(i) { retour = { e: ecran, l: lieu }; ed = { id: i ? i.id : null, nom: i ? i.nom : '', look: i ? { ...i.look } : lookAuHasard() }; rub = 1; va('createur'); $('nomPerso').value = ed.nom; $('supprimer').hidden = !ed.id; peindre(true); }
const CADRES = { ch: [30, 20, 400, 400], bo: [165, 255, 160, 90], robe: [90, 325, 280, 270], haut: [90, 325, 280, 200], bas: [110, 400, 240, 180] };
function peindre(tout) {
  dessinerMannequin($('modele'), ed.look).catch(() => dire('Image non chargée, vérifie ta connexion')); const [, k, l] = RUB[rub];
  if (tout) {
    $('rubriques').innerHTML = RUB.map((r, i) => `<button role="tab" data-r="${i}" aria-selected="${i == rub}">${r[0]}</button>`).join('');
    $('options').innerHTML = COULS[k] ? COULS[k].map(([n, c]) => `<button class="couleur" data-v="${c}" aria-label="${n}" style="background:${k == 'peau' ? ombrePeau(c) : c || (k == 'yeux' ? '#5b86c4' : 'conic-gradient(#d0481f,#f0c95a,#3fb27a,#3f8fe0,#9a5be0,#d0481f)')}"></button>`).join('') : l.map(n => `<button data-v="${n}" aria-label="${RUB[rub][0]} ${l.indexOf(n) + 1}"><canvas width="140" height="140"></canvas></button>`).join('');
    if (l) $('options').querySelectorAll('button').forEach(async b => { const c = CADRES[k], g = b.firstChild.getContext('2d'), r = 140 / Math.max(c[2], c[3]), v = b.dataset.v; try { const im = await calque(v), d = ['ch1', 'ch3'].includes(v) && await calque(v + 'd'); const dess = i => g.drawImage(i, c[0], c[1], c[2], c[3], (140 - c[2] * r) / 2, (140 - c[3] * r) / 2, c[2] * r, c[3] * r); if (d) dess(d); dess(im); } catch { } });
  }
  $('options').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v == ed.look[k]));
}
const ombrePeau = c => { const m = (a, i) => Math.round(parseInt(c.slice(i, i + 2), 16) * a / 255); return `rgb(${m(236, 1)},${m(186, 3)},${m(148, 5)})`; };
$('rubriques').onclick = e => { const b = e.target.closest('[data-r]'); if (b) { rub = +b.dataset.r; SONS.clic(); peindre(true); } };
$('options').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const k = RUB[rub][1]; ed.look[k] = b.dataset.v; if (k == 'haut' || k == 'bas') ed.look.robe = ''; SONS.clic(); peindre(); };
$('auHasard').onclick = () => { ed.look = lookAuHasard(); SONS.hop(); peindre(); };
const revenir = () => { const r = retour; if (r.e == 'lieu') entrer(r.l); else va('carte'); };
$('annuler').onclick = revenir;
let sup = 0; $('supprimer').onclick = () => { if (Date.now() - sup > 3000) { sup = Date.now(); return dire('Touche encore pour supprimer'); } const i = parId(ed.id); S.it.forEach(o => { if (o.h == i.id) { o.h = null; o.l = i.l; o.x = i.x; o.y = i.y; } }); S.it.splice(S.it.indexOf(i), 1); if (S.heros == i.id) S.heros = 'chloe'; ecrire(); revenir(); };
async function portrait(i) { const c = document.createElement('canvas'); c.width = 450; c.height = 595; await dessinerMannequin(c, i.look); looks[i.id] = c.toDataURL('image/webp', .9); }
$('garder').onclick = async () => {
  const nom = $('nomPerso').value.trim() || 'Moi', l = retour.l || 'salon'; let i = ed.id && parId(ed.id); if (i) Object.assign(i, { nom, look: ed.look }); else { i = { id: 'm' + seq++, t: 'c', nom, look: ed.look }; S.it.push(i); }
  try { await portrait(i); } catch { return dire('Image non chargée, réessaie'); } S.heros = i.id; ecrire(); SONS.bravo(); await entrer(l, { avec: i, x: L / 2 + 60, y: 710 }); anime(i, 'danse'); dire(`${nom} est prêt à jouer !`);
};

/* Après un glisser rapide, certains navigateurs avalent le « click » suivant : on le rejoue. */
let bas_ = null, dernier = 0, rejoue = 0;
addEventListener('pointerdown', e => { bas_ = { b: e.target.closest('button'), x: e.clientX, y: e.clientY }; }, true);
addEventListener('click', e => { if (e.isTrusted && e.detail && Date.now() - rejoue < 400) { e.stopPropagation(); e.preventDefault(); return; } dernier = Date.now(); }, true);
addEventListener('pointerup', e => {
  const d = bas_; bas_ = null; if (!d || !d.b || e.pointerType != 'touch' || d.b.closest('#rayon,#onglets,#scene') || e.target.closest('button') != d.b || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return;
  const t = Date.now(); setTimeout(() => { if (dernier < t && d.b.isConnected) { rejoue = Date.now(); d.b.click(); } }, 90);
}, true);

/* ---------- Démarrage ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-va],[data-son],[data-perso]'); if (!b) return; if (b.dataset.va) { SONS.clic(); va(b.dataset.va); } else if ('son' in b.dataset) { S.muet = !S.muet; icones(); SONS.clic(); sauver(); } else creer(null); });
$('jouer').onclick = () => { if (!$('jeu').classList.contains('charge')) { attend = true; return dire('Le jeu arrive…'); } SONS.bravo(); va('carte'); };
addEventListener('resize', () => { taille(); }); addEventListener('contextmenu', e => e.preventDefault());
let attend = false;
async function demarrer(chaud) {
  charger(chaud); icones(); boutons(); if (!(chaud && chaud.ecran) || chaud.ecran == 'titre') va('titre');
  try { await Promise.all(['mannequin', 'vignettes', 'objets1', 'objets2'].map(paquet)); } catch { return dire('Connexion coupée : recharge la page pour jouer'); }
  $('jeu').classList.add('charge'); if (attend) $('jouer').click(); await Promise.all(S.it.filter(i => i.look).map(i => portrait(i).catch(() => { })));
  const v = chaud && chaud.ecran; if (v == 'lieu' && LIEUX[chaud.lieu]) entrer(chaud.lieu); else if (v == 'carte') va('carte'); requestAnimationFrame(boucle);
}
const chaud = window.claude && window.claude.hot; if (chaud && chaud.snapshot) chaud.snapshot(() => ({ partie: S, ecran, lieu }));
chaud && chaud.ready ? chaud.ready(demarrer) : demarrer(chaud && chaud.data);
window.jeuTest = { get S() { return S; }, entrer, noeud, parId, passe, cam, get ech() { return ech; }, versEcran: (x, y) => [(x - cam.x) * ech + innerWidth / 2, (y - cam.y) * ech + haut / 2] };
}
