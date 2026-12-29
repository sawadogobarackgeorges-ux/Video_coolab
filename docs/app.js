/* Parolia — application biblique (Louis Segond 1910, domaine public) */
'use strict';

const CLE = 'parolia';
const DEFAUT = {
  prenom: '', email: '', ia: [], visite: '', quiz: { record: 0, etoiles: {}, parties: 0, bonnes: 0, total: 0 }, heures: ['06:00'], notif: false, taille: 20,
  interligne: 1.8, pure: false, plan: 'jean21', planJour: 0, lus: [], chapLus: {}, chapDate: {}, joursLec: [], joursAct: {}, decalage: 0, dejaVu: false,
  favoris: [], dernier: null, recents: [], vitesse: 1, prieres: [], ytLiens: [], medMin: 10, medVolume: 60, medTotal: 0
};
const lireEtat = () => { try { return JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch (e) { return {}; } };
let etat = Object.assign({}, DEFAUT, lireEtat());
let LIVRES = [], VERSETS = [];
// Appli Android : notifications du téléphone (voir « Application Android » en bas du fichier)
const NATIF = window.Capacitor?.isNativePlatform?.() && window.Capacitor.Plugins?.LocalNotifications || null;
// Dans l'appli Android, la page n'a ni partage, ni dictée, ni voix, ni téléchargement :
// c'est le module « ParoliaPont » (MainActivity) qui les fournit. Absent des anciennes versions de l'appli.
const EST_APPLI = !!window.Capacitor?.isNativePlatform?.();
const PONT = EST_APPLI && window.Capacitor.Plugins?.ParoliaPont || null;
// Le téléphone sait-il lire à voix haute ?
const VOIX_TEL = 'speechSynthesis' in window || !!PONT;
const cacheLivres = {};

const $ = s => document.querySelector(s);
const el = (tag, attrs = {}, ...enfants) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
  }
  enfants.flat().forEach(c => c != null && e.append(c));
  return e;
};
const svgIc = id => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.innerHTML = `<use href="#${id}"/>`; return s; };
const vibrer = (ms = 10) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

/* ---------- Dates ---------- */
const jourCle = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const numJour = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
function sauver() {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch (e) { toast('Mémoire du téléphone pleine : libère un peu de place pour garder ta progression'); }
  partagerConfigAvecSW(); planifierNatifBientot();
}

/* ---------- Données ---------- */
async function chargerLivre(n) {
  if (!cacheLivres[n]) cacheLivres[n] = await fetch(`data/b${String(n).padStart(2, '0')}.json`).then(r => r.json());
  return cacheLivres[n];
}
// Le livre dans la Bible de la langue de l'application (en français : Louis Segond)
async function livreLangue(n) {
  if (langueChoisie() !== 'fr' && versionActuelle().id) {
    try { const l = await chargerVersion(n); if (l && l.length) return l; } catch (e) {}
  }
  return chargerLivre(n);
}
async function chapitreLangue(b, c) {
  const ch = (await livreLangue(b))[c - 1];
  return ch && ch.length ? ch : (await chargerLivre(b))[c - 1] || [];
}
const livre = n => LIVRES.find(l => l.n === n) || {};
function famille(n) {
  if (n <= 5) return ['Loi', 'linear-gradient(135deg,#8a6a3a,#b08a4e)'];
  if (n <= 17) return ['Histoire', 'linear-gradient(135deg,#3d5a80,#5f7fa3)'];
  if (n <= 22) return ['Poésie', 'linear-gradient(135deg,#a3566a,#c07a86)'];
  if (n <= 39) return ['Prophètes', 'linear-gradient(135deg,#b9822e,#d9a44e)'];
  if (n <= 43) return ['Évangiles', 'linear-gradient(135deg,#a8492f,#cc6e4b)'];
  if (n === 44) return ['Actes', 'linear-gradient(135deg,#5f7a3a,#84a05a)'];
  if (n <= 65) return ['Lettres', 'linear-gradient(135deg,#2f6f6a,#4f9690)'];
  return ['Prophétie', 'linear-gradient(135deg,#5a3a5a,#7f5a7f)'];
}

/* ================= Paysages ================= */
const PALETTES = [
  { ciel: ['#2a2a3a', '#8a5a44', '#e59a5c', '#ffd9a0'], soleil: '#fff1c4', monts: ['#5a3b2e', '#3b261d', '#1e140f'], y: .62 },
  { ciel: ['#3a78c2', '#7fb6e6', '#cfe6f5', '#fff0c8'], soleil: '#fffbe8', monts: ['#5f8fb3', '#3f6c8f', '#21455f'], y: .55 },
  { ciel: ['#2d1e1a', '#8a3b2a', '#e0703e', '#ffc06a'], soleil: '#ffe0a0', monts: ['#5a2a1e', '#3a1a14', '#1e0d0a'], y: .66 },
  { ciel: ['#05070d', '#0c1424', '#1a2a44', '#33476a'], soleil: '#f4f1ea', monts: ['#141c2c', '#0c121e', '#060a12'], y: .3, nuit: true },
  { ciel: ['#3a4a4a', '#8a9a7a', '#d9c89a', '#fbe8c0'], soleil: '#fff8e6', monts: ['#5a6a4a', '#3e4a34', '#222a1c'], y: .6 },
  { ciel: ['#3a2a2a', '#b8604a', '#f0a45e', '#ffe2a6'], soleil: '#fff6da', monts: ['#8a4a3a', '#5e3028', '#321a16'], y: .64 },
  { ciel: ['#0d2a4a', '#1f6a8a', '#6fb6c0', '#ffe6b0'], soleil: '#fffbe6', monts: ['#16506a', '#0e3a52', '#06223a'], y: .6, mer: true }
];
function hasard(g) { let s = Math.abs(g) * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
function paysage(graine, W = 1200, H = 900) {
  const p = PALETTES[((graine % PALETTES.length) + PALETTES.length) % PALETTES.length], r = hasard(graine + 7);
  const sx = W * (.35 + r() * .4), sy = H * p.y;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"><defs>
  <linearGradient id="c" x1="0" y1="0" x2="0" y2="1">${p.ciel.map((c, i) => `<stop offset="${i / (p.ciel.length - 1) * .85}" stop-color="${c}"/>`).join('')}</linearGradient>
  <radialGradient id="s" cx="${sx / W}" cy="${sy / H}" r=".6"><stop offset="0" stop-color="${p.soleil}" stop-opacity=".95"/><stop offset=".12" stop-color="${p.soleil}" stop-opacity=".45"/><stop offset=".5" stop-color="${p.soleil}" stop-opacity="0"/></radialGradient>
  <linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#c)"/>`;
  if (p.nuit) {
    for (let i = 0; i < 160; i++) s += `<circle cx="${r() * W}" cy="${r() * H * .7}" r="${r() * 1.8 + .3}" fill="#fff" opacity="${r() * .8 + .2}"/>`;
    s += `<circle cx="${sx}" cy="${sy}" r="${H * .07}" fill="${p.soleil}"/><circle cx="${sx + H * .03}" cy="${sy - H * .018}" r="${H * .064}" fill="${p.ciel[1]}"/>`;
  }
  s += `<rect width="${W}" height="${H}" fill="url(#s)"/>`;
  if (!p.nuit) for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (r() - .5) * 2.2, l = H * 1.4; s += `<path d="M${sx} ${sy} L${sx + Math.cos(a - .04) * l} ${sy + Math.sin(a - .04) * l} L${sx + Math.cos(a + .04) * l} ${sy + Math.sin(a + .04) * l}Z" fill="url(#r)" opacity="${.3 + r() * .5}"/>`; }
  if (!p.nuit) s += `<circle cx="${sx}" cy="${sy}" r="${H * .06}" fill="${p.soleil}"/>`;
  for (let i = 0; i < 4; i++) s += `<ellipse cx="${r() * W}" cy="${H * (.15 + r() * .35)}" rx="${W * (.12 + r() * .15)}" ry="${H * .02}" fill="#fff" opacity="${p.nuit ? .04 : .12}"/>`;
  p.monts.forEach((c, k) => {
    const base = H * (p.y + .04 + k * .09), amp = H * (.12 - k * .025);
    let d = `M0 ${H} L0 ${base}`; const n = 8 + k * 2;
    for (let i = 0; i <= n; i++) { const x = i / n * W, y = base - amp * (.3 + r() * .7) * (i % 2 ? 1 : .45); d += ` Q${(i - .5) / n * W} ${y} ${x} ${base - amp * r() * .4}`; }
    s += `<path d="${d} L${W} ${H}Z" fill="${c}" opacity="${p.mer && k === 2 ? 0 : 1}"/>`;
  });
  if (p.mer) {
    s += `<rect y="${H * .8}" width="${W}" height="${H * .2}" fill="#0a2a44"/>`;
    for (let i = 0; i < 14; i++) s += `<rect x="${sx - W * .1 + (r() - .5) * W * .08}" y="${H * .8 + i * H * .013}" width="${W * (.2 - i * .01)}" height="2" fill="${p.soleil}" opacity="${.5 - i * .03}"/>`;
  }
  return s + '</svg>';
}
const urlPaysage = g => `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(paysage(g))}")`;

/* ---------- Plans ---------- */
function chapitres(de, a) { const r = []; LIVRES.filter(l => l.n >= de && l.n <= a).forEach(l => { for (let c = 1; c <= l.chapters; c++) r.push([l.n, c]); }); return r; }
function decouper(liste, jours) { const res = []; for (let i = 0; i < jours; i++) res.push(liste.slice(Math.round(i * liste.length / jours), Math.round((i + 1) * liste.length / jours))); return res; }
const PLANS = {
  jean21:      { nom: 'Jean en 21 jours', emoji: '🕊️', couleur: 'linear-gradient(135deg,#5b3cf5,#a66bff)', desc: "Découvrir Jésus, un chapitre par jour. Idéal pour commencer.", jours: () => decouper(chapitres(43, 43), 21) },
  marc16:      { nom: 'Marc en 16 jours', emoji: '🦁', couleur: 'linear-gradient(135deg,#e8590c,#fbb040)', desc: "L'Évangile le plus court, vivant et rapide.", jours: () => decouper(chapitres(41, 41), 16) },
  proverbes31: { nom: 'Proverbes en 31 jours', emoji: '💡', couleur: 'linear-gradient(135deg,#0ca678,#94d82d)', desc: "Un chapitre de sagesse chaque jour pendant un mois.", jours: () => decouper(chapitres(20, 20), 31) },
  psaumes30:   { nom: 'Psaumes en 30 jours', emoji: '🎵', couleur: 'linear-gradient(135deg,#c2255c,#ff7eb3)', desc: "Cinq psaumes par jour pour prier et louer.", jours: () => decouper(chapitres(19, 19), 30) },
  nt260:       { nom: 'Le Nouveau Testament', emoji: '✝️', couleur: 'linear-gradient(135deg,#1864ab,#22b8cf)', desc: "Tout le Nouveau Testament, un chapitre par jour.", jours: () => decouper(chapitres(40, 66), 260) },
  bible365:    { nom: 'Toute la Bible en 1 an', emoji: '📜', couleur: 'linear-gradient(135deg,#7c5cff,#ff7a59)', desc: "De la Genèse à l'Apocalypse, 3 à 4 chapitres par jour.", jours: () => decouper(chapitres(1, 66), 365) }
};
const joursPlan = {};
const planJours = id => joursPlan[id] || (joursPlan[id] = PLANS[id].jours());
function texteChapitres(liste) {
  const pl = [];
  liste.forEach(([b, c]) => { const d = pl[pl.length - 1]; if (d && d.b === b) d.c.push(c); else pl.push({ b, c: [c] }); });
  return pl.map(p => `${livre(p.b).name} ${p.c.length > 1 ? p.c[0] + '–' + p.c[p.c.length - 1] : p.c[0]}`).join(', ');
}

/* ---------- Verset du jour, série ---------- */
const indexDuJour = () => (((numJour() * 7 + etat.decalage) % VERSETS.length) + VERSETS.length) % VERSETS.length;
const versetDuJour = () => VERSETS[indexDuJour()];
const STUDIO = 'https://animestudio1.sawadogobarackgeorges.workers.dev/';
function videoVerset(v) {
  if (!v) return;
  let idee = `Explique à un enfant de 8 ans, avec une petite histoire, le verset ${v.ref} : « ${v.text} »`;
  if (idee.length > 600) idee = idee.slice(0, 597) + '…';
  toast('🎬 Ouverture du studio vidéo…');
  vibrer(10);
  setTimeout(() => { const w = window.open(STUDIO + '?idee=' + encodeURIComponent(idee) + '&style=cartoon&auto=1', '_blank'); if (!w) location.href = STUDIO + '?idee=' + encodeURIComponent(idee) + '&style=cartoon&auto=1'; }, 300);
}
function serie() {
  const lus = new Set(etat.lus); let n = 0; const d = new Date();
  if (!lus.has(jourCle(d))) d.setDate(d.getDate() - 1);
  while (lus.has(jourCle(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ---------- Effets ---------- */
let toastMinuteur;
function toast(msg, ms = Math.max(2400, String(msg).length * 60)) { const t = $('#toast'); t.textContent = msg; t.classList.add('vu'); clearTimeout(toastMinuteur); toastMinuteur = setTimeout(() => t.classList.remove('vu'), ms); }
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.btn, .rond, .ligne, .livre, .grille button, .puces button, .pilule');
  if (!b) return;
  const r = b.getBoundingClientRect(), t = Math.max(r.width, r.height);
  const o = el('span', { class: 'onde', style: `width:${t}px;height:${t}px;left:${e.clientX - r.left - t / 2}px;top:${e.clientY - r.top - t / 2}px` });
  if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
  b.style.overflow = 'hidden'; b.append(o); setTimeout(() => o.remove(), 650);
});
function fete() {
  if (etat.calme) return;
  const couleurs = ['#ffc24a', '#ff7a59', '#f25f8c', '#9b7bff', '#7ea6ff', '#ffffff'];
  for (let i = 0; i < 60; i++) {
    const p = el('i', { style: `position:fixed;left:50%;top:42%;width:${6 + Math.random() * 7}px;height:${10 + Math.random() * 9}px;background:${couleurs[i % 6]};border-radius:2px;z-index:99;pointer-events:none;transition:transform 1.5s cubic-bezier(.15,.8,.3,1),opacity 1.5s` });
    document.body.append(p);
    const a = Math.random() * Math.PI * 2, r = 140 + Math.random() * 260;
    requestAnimationFrame(() => requestAnimationFrame(() => { p.style.transform = `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 180}px) rotate(${Math.random() * 720}deg)`; p.style.opacity = 0; }));
    setTimeout(() => p.remove(), 1600);
  }
}
function compter(elm, cible) {
  const depart = +elm.textContent || 0; if (depart === cible) { elm.textContent = cible; return; }
  const t0 = performance.now();
  (function pas(t) { const k = Math.min(1, (t - t0) / 700); elm.textContent = Math.round(depart + (cible - depart) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(pas); })(t0);
}

/* ================= Accueil ================= */
function salutation() {
  const h = new Date().getHours();
  const mot = h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  return `${mot}${etat.prenom ? ', ' + etat.prenom : ''} 👋`;
}
const initiale = () => (etat.prenom || '✦').trim().charAt(0).toUpperCase();
function majCompteurs() {
  compter($('#cSerie'), serie());
  compter($('#cChap'), Object.keys(etat.chapLus).length);
  compter($('#cFav'), etat.favoris.length);
  majAvatars();
}
// Le ciel du verset suit l'heure (aube, jour, couchant, nuit)
function cielDeLHeure() {
  const h = new Date().getHours();
  if (h < 5 || h >= 21) return 3;
  if (h < 8) return 0;
  if (h < 11) return 4;
  if (h < 16) return 1;
  if (h < 19) return 5;
  return 2;
}
function afficherVerset(anime = true) {
  const v = versetDuJour();
  const fond = $('#heroFond'); fond.style.opacity = 0;
  setTimeout(() => { fond.style.backgroundImage = urlPaysage(cielDeLHeure() + 7 * (numJour() + etat.decalage)); fond.style.opacity = 1; }, anime ? 150 : 0);
  const bq = $('#vjTexte'); bq.innerHTML = '';
  `« ${v.text} »`.split(' ').forEach((m, k) => bq.append(el('span', { style: anime ? `animation-delay:${.2 + k * .04}s` : 'animation:none;opacity:1;filter:none;transform:none' }, m), ' '));
  $('#vjRef').textContent = v.ref;
  majCoeur($('#btnFavori'), estFavori(v.ref));
  const pts = $('#pointsHero'); pts.innerHTML = '';
  for (let i = 0; i < 5; i++) pts.append(el('i', { class: i === ((etat.decalage % 5) + 5) % 5 ? 'on' : '' }));
}
// Parcours du jour (4 étapes)
const ETAPES = [
  { id: 'verset', ic: 'i-son', t: 'Écouter le verset du jour',
    d: 'Une minute pour ton cœur', go: () => { faitEtape('verset'); ecouterSeul(versetDuJour()); } },
  { id: 'lire', ic: 'i-livre', t: 'Lire un chapitre',
    get d() { const j = planJours(etat.plan)[etat.planJour]; return j ? texteChapitres(j) : 'Ta lecture du jour'; }, go: () => lireAujourdhui() },
  { id: 'prier', ic: 'i-bougie', t: 'Prier et méditer',
    d: 'Un temps de calme avec Dieu', go: () => allerVue('mediter') },
  { id: 'quiz', ic: 'i-trophee', t: 'Jouer au quiz',
    d: 'Un niveau pour grandir', go: () => allerVue('quiz') }
];
function etapesDuJour() {
  if (!etat.parcours || etat.parcours.j !== jourCle()) {
    etat.parcours = { j: jourCle(), f: [] };
  }
  const f = etat.parcours.f;
  if (etat.lus.includes(jourCle()) && !f.includes('lire')) {
    f.push('lire');
  }
  return f;
}
function faitEtape(id) {
  const f = etapesDuJour();
  if (f.includes(id)) return;
  f.push(id); sauver();
  if (f.length === ETAPES.length) {
    setTimeout(() => { fete(); toast('Ton moment avec Dieu est complet 🙌'); }, 400);
  }
  if ($('#v-accueil').classList.contains('active')) afficherParcours();
}
function afficherParcours() {
  const f = etapesDuJour(), n = f.length;
  const suiv = ETAPES.find(e => !f.includes(e.id));
  $('#parcoursNb').textContent = `${n}/${ETAPES.length}`;
  $('#parcoursAnneau .v').style.strokeDashoffset =
    String(119.4 * (1 - n / ETAPES.length));
  $('#parcoursTitre').textContent = n === ETAPES.length
    ? 'Tout est fait aujourd\'hui 🙏'
    : n ? `Encore ${ETAPES.length - n} étape${ETAPES.length - n > 1 ? 's' : ''}` : '4 étapes pour aujourd\'hui';
  $('#parcoursEtapes').replaceChildren(...ETAPES.map(e => {
    const ok = f.includes(e.id);
    const ic = svgIc(ok ? 'i-check' : e.ic); ic.classList.add('ic');
    return el('button', { class: `etape${ok ? ' fait' : ''}${e === suiv ? ' suivante' : ''}`, onclick: () => { vibrer(8); e.go(); } },
      el('span', { class: 'etape-ic' }, ic),
      el('span', {}, el('b', {}, e.t), el('small', {}, e.d)),
      el('span', { class: 'va' }, ok ? 'Fait' : e === suiv ? 'Go ›' : '›'));
  }));
}
/* ================= Mission du jour (v5.44) ================= */
// Une petite mission par jour. ev = l'action qui la valide.
const MISSIONS = [
  { ev: 'lire:19:23', ic: 'i-livre', t: 'Lis le Psaume 23', d: '« L\'Éternel est mon berger ». Touche « Marquer lu » à la fin.', go: () => ouvrirChapitre(19, 23) },
  { ev: 'quiz', ic: 'i-trophee', t: 'Joue une partie de quiz', d: '10 questions pour tester ce que tu sais.', go: () => allerVue('quiz') },
  { ev: 'favori', ic: 'i-coeur', t: 'Garde un verset en favori', d: 'Dans Jean 3, touche le verset qui te parle, puis le cœur.', go: () => ouvrirChapitre(43, 3) },
  { ev: 'priere', ic: 'i-bougie', t: 'Prie une minute', d: 'Ouvre la prière du jour et dis « Amen ».', go: () => priereDuJour() },
  { ev: 'histoire', ic: 'i-play', t: 'Regarde une histoire de la Bible', d: 'Noé, David, Jonas… Choisis celle que tu veux.', go: () => allerVue('histoires') },
  { ev: 'lire:19:121', ic: 'i-livre', t: 'Lis le Psaume 121', d: 'Seulement 8 versets. Touche « Marquer lu » à la fin.', go: () => ouvrirChapitre(19, 121) },
  { ev: 'carnet', ic: 'i-plume', t: 'Écris une prière', d: 'Dans ton carnet de prière. Personne d\'autre ne la voit.', go: () => { allerVue('mediter'); setTimeout(() => $('#priereTexte').scrollIntoView({ behavior: 'smooth', block: 'center' }), 500); } },
  { ev: 'ia', ic: 'i-ia', t: 'Pose une question à Parolia IA', d: 'Sur un verset, un personnage ou ta vie.', go: () => allerVue('ia') },
  { ev: 'surligner', ic: 'i-plume', t: 'Surligne un verset', d: 'Dans Romains 8, touche un verset et choisis une couleur.', go: () => ouvrirChapitre(45, 8) },
  { ev: 'partager', ic: 'i-partager', t: 'Envoie un verset à quelqu\'un', d: 'Un ami ou ta famille : ça peut changer sa journée.', go: () => partagerTexte(texteVerset(versetDuJour())) },
  { ev: 'calme', ic: 'i-mediter', t: 'Prends 5 minutes de calme', d: 'Silence, un psaume, puis ta prière.', go: () => tempsCalme() },
  { ev: 'commu', ic: 'i-groupe', t: 'Encourage la communauté', d: 'Prie pour un message, ou écris le tien.', go: () => allerVue('commu') },
  { ev: 'lire:43:15', ic: 'i-livre', t: 'Lis Jean 15', d: 'Jésus est la vigne. Touche « Marquer lu » à la fin.', go: () => ouvrirChapitre(43, 15) },
  { ev: 'coeur', ic: 'i-livre', t: 'Apprends un verset par cœur', d: 'Quatre petites étapes, et tu le gardes pour la vie.', go: () => COEUR.parCoeur() },
  { ev: 'humeur', ic: 'i-coeur', t: 'Dis à Dieu comment tu te sens', d: 'Choisis ton émotion et reçois un verset.', go: () => COEUR.humeur() },
  EST_APPLI
    ? { ev: 'avis', ic: 'i-coeur', t: 'Donne ton avis sur Parolia', d: 'Dis ce que tu aimes et ce qui ne marche pas.', go: () => { mission('avis'); window.open('https://play.google.com/store/apps/details?id=com.parolia.bible', '_blank'); } }
    : { ev: 'partager', ic: 'i-partager', t: 'Invite un ami sur Parolia', d: 'Envoie-lui le lien de l\'application.', go: () => partagerTexte(`Je lis la Bible chaque jour avec Parolia. Viens essayer : ${LIEN_APP}`) }
];
// k = mission en cours, nb = missions réussies, j = jour de la dernière réussite
function missionDuJour() {
  const m = etat.mission = { k: 0, nb: 0, j: '', ...(etat.mission || {}) };
  if (m.fait && m.j !== jourCle()) { m.fait = false; m.k++; sauver(); }
  return m;
}
function mission(ev) {
  const m = missionDuJour();
  if (m.fait || MISSIONS[m.k % MISSIONS.length].ev !== ev) return;
  m.fait = true; m.nb++; m.j = jourCle(); sauver();
  const tour = m.nb % MISSIONS.length === 0;
  if (!etat.calme) setTimeout(() => { fete(); toast(tour ? `${MISSIONS.length} missions réussies, bravo ! 🏆` : 'Mission du jour réussie 🎉'); }, 900);
  afficherMission();
}
function afficherMission() {
  const z = $('#missionJour'); if (!z) return;
  const m = missionDuJour(), x = MISSIONS[m.k % MISSIONS.length], N = MISSIONS.length;
  const faites = m.nb ? (m.nb - (m.fait ? 1 : 0)) % N + (m.fait ? 1 : 0) : 0;
  const ic = svgIc(m.fait ? 'i-check' : x.ic); ic.classList.add('ic');
  z.classList.toggle('fait', !!m.fait);
  z.replaceChildren(
    el('div', { class: 'mj-tete' }, el('p', { class: 'etiquette' }, 'Mission du jour'), el('span', { class: 'mj-nb' }, `${faites} sur ${N}`)),
    el('div', { class: 'mj-corps' }, el('span', { class: 'mj-ic' }, ic),
      el('div', {}, el('h3', {}, m.fait ? 'Mission réussie !' : x.t), el('p', {}, m.fait ? 'Bravo. Reviens demain pour la suivante.' : x.d))),
    el('div', { class: 'mj-points' }, ...MISSIONS.map((_, i) => el('i', { class: i < faites ? 'ok' : i === faites && !m.fait ? 'la' : '' }))),
    m.fait ? '' : el('div', { class: 'mj-actions' },
      el('button', { class: 'btn principal', onclick: () => { vibrer(8); x.go(); } }, 'Commencer'),
      el('button', { class: 'mj-autre', onclick: () => { m.k++; sauver(); afficherMission(); } }, 'Une autre mission')));
}
function afficherAccueil() {
  afficherMission(); if (typeof COEUR !== 'undefined') COEUR.accueil();
  $('#salut').textContent = salutation();
  majCompteurs(); afficherVerset(); afficherParcours(); afficherReprendre(); afficherBadges();

  const s = serie();
  $('#serieNb').textContent = s; $('#serieTxt').textContent = s > 1 ? "jours d'affilée" : "jour d'affilée";
  const box = $('#joursSemaine'); box.innerHTML = ''; let nb = 0;
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i); const lu = etat.lus.includes(jourCle(d)); if (lu) nb++;
    box.append(el('div', { class: `jour${lu ? ' lu' : ''}${i === 0 ? ' aujourdhui' : ''}` }, d.toLocaleDateString(locale(), { weekday: 'short' }).replace('.', '').slice(0, 4), el('i', {}, lu ? '🔥' : '')));
  }
  $('#semaineMsg').textContent = nb === 7 ? 'Semaine parfaite ! 🏆' : nb ? `${nb} jour${nb > 1 ? 's' : ''} de lecture cette semaine. Continue !` : 'Commence ta série aujourd\'hui ✨';

}
function afficherLectureJour() {
  const plan = PLANS[etat.plan], jours = planJours(etat.plan), fini = etat.planJour >= jours.length;
  $('#ljTuile').textContent = plan.emoji; $('#ljTuile').style.background = plan.couleur;
  $('#ljPlan').textContent = plan.nom;
  $('#ljChapitres').textContent = fini ? 'Plan terminé, bravo ! 🎉' : `Jour ${etat.planJour + 1} · ${texteChapitres(jours[etat.planJour])}`;
  const pc = Math.min(1, etat.planJour / jours.length);
  $('#ljPourcent').textContent = `${Math.round(pc * 100)}%`;
  requestAnimationFrame(() => $('#ljAnneau').style.strokeDashoffset = 113.1 * (1 - pc));
  const luAuj = etat.lus.includes(jourCle());
  $('#btnJaiLu').textContent = luAuj ? '✓ Lu aujourd\'hui' : 'J\'ai lu';
  $('#btnJaiLu').classList.toggle('fait', luAuj);
  $('#btnLireJour').textContent = fini ? 'Choisir un plan' : 'Lire maintenant';

}
function titreSection(t, action) {
  return el('div', { class: 'section-titre' }, el('h3', {}, t), action ? el('button', { onclick: action }, 'Tout voir', svgIc('i-chevron')) : null);
}
function afficherReprendre() {
  const bloc = $('#blocReprendre'); bloc.innerHTML = '';
  if (!etat.recents.length) return;
  bloc.append(titreSection('Reprendre', () => allerVue('lire')), el('div', { class: 'defile' }, etat.recents.slice(0, 8).map(([b, c], i) => {
    const l = livre(b);
    return el('button', { class: 'vignette', style: `animation-delay:${i * .06}s`, onclick: () => ouvrirChapitre(b, c) },
      el('div', { class: 'image', style: `background-image:${urlPaysage(b * 3 + c)}` },
        el('span', { class: 'lecture' }, svgIc('i-livre')), el('span', { class: 'barre-v' }, el('i', { style: `width:${c / l.chapters * 100}%` }))),
      el('h4', {}, `${l.name} ${c}`), el('p', {}, `${famille(b)[0]} · chapitre ${c} sur ${l.chapters}`));
  })));
}
function carteCitation(f, i) { return el('button', { class: 'citation', style: `background-image:${urlPaysage(f.ref.length * 13 + i)};animation-delay:${i * .05}s`, onclick: () => ouvrirFeuille(f) }, el('p', {}, f.text), el('b', {}, f.ref)); }
function afficherFavoris() {
  afficherEtude();
  const z = $('#listeFavoris'); z.innerHTML = '';
  if (!etat.favoris.length) {
    z.append(el('div', { class: 'vide', style: 'grid-column:1/-1' }, el('img', { src: 'icons/app.webp', alt: '' }), el('p', {}, 'Pas encore de favoris. Touche ❤️ sur un verset pour le garder ici.')));
    return;
  }
  [...etat.favoris].reverse().forEach((f, i) => z.append(carteCitation(f, i)));
}
function marquerLu() {
  const auj = jourCle();
  if (etat.lus.includes(auj)) { toast('Déjà validé aujourd\'hui. Continue comme ça !'); return; }
  etat.lus.push(auj); faitEtape('lire');
  const jours = planJours(etat.plan);
  if (etat.planJour < jours.length) { jours[etat.planJour].forEach(([b, c]) => { etat.chapLus[`${b}:${c}`] = 1; etat.chapDate[`${b}:${c}`] = Date.now(); }); etat.planJour++; }
  setTimeout(() => synchroLectures(true), 1500);
  sauver(); afficherAccueil(); fete(); vibrer([20, 40, 20]);
  const s = serie();
  toast(s > 1 ? `Bravo ! ${s} jours d'affilée 🔥` : 'Bravo ! Lecture du jour validée 🙌');
}

/* ================= Favoris ================= */
const estFavori = ref => etat.favoris.some(f => f.ref === ref);
function basculerFavori(v) {
  if (estFavori(v.ref)) { etat.favoris = etat.favoris.filter(f => f.ref !== v.ref); toast('Retiré des favoris'); }
  else { etat.favoris.push({ ref: v.ref, text: v.text }); toast('Ajouté à tes favoris ❤️'); vibrer(15); }
  sauver(); majCompteurs(); if (estFavori(v.ref)) mission('favori'); return estFavori(v.ref);
}
function majCoeur(b, oui) { b.classList.toggle('aime', oui); }

/* ================= Partage ================= */
const LIEN_APP = location.origin + location.pathname.replace(/index\.html$/, '');
async function partagerTexte(texte) {
  mission('partager');
  const lignes = String(texte).split('\n').map(traduire).join('\n');
  texte = lignes === texte ? traduire(texte) : lignes;
  if (PONT) { try { await PONT.partager({ texte }); return; } catch (e) {} }
  if (navigator.share) { try { await navigator.share({ text: texte }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  location.href = 'https://wa.me/?text=' + encodeURIComponent(texte);
}
// « ✨ Un verset chaque jour avec Parolia : lien », dans la langue choisie
function finPartage() {
  const t = LG.dico && LG.dico['« {0} » — {1} (Louis Segond) ✨ Un verset chaque jour avec Parolia : {2}'];
  return t && t.includes('✨') ? t.slice(t.indexOf('✨')).replace('{2}', LIEN_APP) : `✨ Un verset chaque jour avec Parolia : ${LIEN_APP}`;
}
const texteVerset = v => `« ${v.text} »\n— ${v.ref} (${langueChoisie() !== 'fr' && v.dans ? versionActuelle().nom : 'Louis Segond'})\n\n${finPartage()}`;
async function copier(v) { try { await navigator.clipboard.writeText(`« ${v.text} » — ${v.ref}`); toast('Verset copié'); } catch (e) { toast('Copie impossible sur cet appareil'); } }
function decouperLignes(ctx, texte, largeur) {
  const mots = texte.split(' '), lignes = []; let l = '';
  for (const m of mots) { const t = l ? l + ' ' + m : m; if (ctx.measureText(t).width > largeur && l) { lignes.push(l); l = m; } else l = t; }
  if (l) lignes.push(l); return lignes;
}
const chargerImage = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
/* ================= Feuille d'actions ================= */
let versetFeuille = null, spanFeuille = null;
function ouvrirFeuille(v, span = null) {
  versetFeuille = v; spanFeuille = span;
  $('#fRef').textContent = v.ref; $('#fTexte').textContent = v.text;
  majCoeur($('#fFavori'), estFavori(v.ref));
  etudeFeuille(v);
  $('#feuille').classList.remove('cache', 'tout'); vibrer(8);
}
function fermerFeuille() { $('#feuille').classList.add('cache'); if (spanFeuille) spanFeuille.classList.remove('choisi'); spanFeuille = null; }

/* ================= Bible ================= */
let testament = 'AT';
function afficherLivres(focus = false) {
  $('#lireEcouter').classList.add('cache'); $('#lireAide').classList.add('cache'); $('#lireEspace').classList.remove('cache');
  $('#lireTitre').textContent = 'La Bible'; $('#lireRetour').classList.add('cache'); $('#progLecture').style.width = 0;
  const zone = $('#lireContenu'); zone.innerHTML = '';
  const champ = el('input', { class: 'recherche', type: 'search', placeholder: '🔎  Un livre, un mot ou Jean 3:16' });
  const seg = el('div', { class: `segment${testament === 'NT' ? ' nt' : ''}` }, el('i'));
  const liste = el('div', { class: 'liste-livres' });
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const remplir = () => {
    liste.innerHTML = '';
    const f = norm(champ.value.trim());
    if (f.length >= 3) liste.append(el('button', { class: 'btn principal chercher-tout', onclick: () => chercherBible(champ.value) }, `Chercher « ${champ.value.trim()} » dans toute la Bible`));
    LIVRES.filter(l => (f ? norm(l.name).includes(f) : l.t === testament)).forEach((l, i) => {
      let lus = 0; for (let c = 1; c <= l.chapters; c++) if (etat.chapLus[`${l.n}:${c}`]) lus++;
      const [fam, coul] = famille(l.n);
      liste.append(el('button', { class: 'livre', style: `animation-delay:${Math.min(i, 16) * .025}s`, onclick: () => afficherChapitres(l.n) },
        el('span', { class: 'num', style: `background:${coul}` }, String(l.n)),
        el('span', { class: 'nom' }, l.name, el('br'), el('small', { class: 'petit' }, `${fam} · ${l.chapters} ch.`)),
        el('span', { class: 'mini-barre' }, el('i', { style: `width:${lus / l.chapters * 100}%` }))));
    });
  };
  ['AT', 'NT'].forEach(t => seg.append(el('button', { class: testament === t ? 'on' : '', onclick: e => {
    testament = t; seg.classList.toggle('nt', t === 'NT'); seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); champ.value = ''; remplir();
  } }, t === 'AT' ? 'Ancien Testament' : 'Nouveau Testament')));
  champ.addEventListener('input', remplir);
  champ.addEventListener('keydown', e => { if (e.key === 'Enter' && champ.value.trim().length >= 3) { champ.blur(); chercherBible(champ.value); } });
  remplir(); zone.append(champ, bandeVersions(), ETUDE.accueilBible(), seg, liste);
  if (focus) setTimeout(() => champ.focus(), 300);
}
function afficherChapitres(n) {
  $('#lireEcouter').classList.add('cache'); $('#lireAide').classList.add('cache'); $('#lireEspace').classList.remove('cache');
  const l = livre(n);
  $('#lireTitre').textContent = l.name;
  const r = $('#lireRetour'); r.classList.remove('cache'); r.onclick = () => afficherLivres();
  const zone = $('#lireContenu'); zone.innerHTML = '';
  const g = el('div', { class: 'grille num' });
  for (let c = 1; c <= l.chapters; c++) g.append(el('button', { class: etat.chapLus[`${n}:${c}`] ? 'lu' : '', style: `animation-delay:${Math.min(c, 40) * .01}s`, onclick: () => ouvrirChapitre(n, c) }, String(c)));
  zone.append(el('p', { class: 'petit', style: 'margin:0 4px 14px' }, `${famille(n)[0]} · choisis un chapitre`), PRIERES.carteLivre(n), g);
  window.scrollTo(0, 0);
}
async function ouvrirChapitre(b, c, suite = null) {
  if (V.actif && !V.enchaine) arreterVoix();
  V.enchaine = false;
  allerVue('lire', false);
  const l = livre(b), demande = V.demande = Symbol();
  etat.dernier = [b, c];
  etat.recents = [[b, c], ...etat.recents.filter(([x]) => x !== b)].slice(0, 10);
  sauver();
  $('#lireTitre').textContent = `${l.name} ${c}`;
  const r = $('#lireRetour'); r.classList.remove('cache'); r.onclick = () => { arreterVoix(); suite ? allerVue('accueil') : afficherChapitres(b); };
  $('#lireEcouter').classList.remove('cache'); $('#lireAide').classList.remove('cache'); $('#lireEspace').classList.add('cache');
  if (!V.actif) { V.b = b; V.c = c; V.suite = suite; } else { V.b = b; V.c = c; V.suite = suite; }
  const zone = $('#lireContenu');
  const ver = versionActuelle();
  let livreLu;
  try { livreLu = await chargerVersion(b); } catch (e) {
    if (V.demande !== demande) return;
    arreterVoix();
    zone.replaceChildren(el('p', { class: 'petit' }, 'Ce livre n\'est pas encore gardé sur ton appareil. Connecte-toi à Internet une fois pour l\'ouvrir, puis tu pourras le relire sans connexion.'),
      el('button', { class: 'btn principal', onclick: () => ouvrirChapitre(b, c, suite) }, 'Réessayer'));
    return;
  }
  let versets = livreLu[c - 1] || [], repli = false;
  if (ver.id && !versets.length) { versets = (await chargerLivre(b).catch(() => []))[c - 1] || []; repli = true; }
  if (V.demande !== demande) return; // un autre chapitre a été touché entre-temps
  zone.innerHTML = '';
  zone.append(el('button', { class: 'version-pill', onclick: choisirVersion },
    drapeau(ver.id), el('span', {}, ver.nom), el('b', {}, '▾')));
  if (repli) zone.append(el('p', { class: 'petit' }, `Ce chapitre n'existe pas dans ${ver.nom} : texte Louis Segond affiché.`));
  const texte = el('div', { class: 'texte-chapitre', lang: repli ? 'fr' : ver.lang, dir: !repli && ver.rtl ? 'rtl' : 'ltr' }, el('span', { class: 'chap-num' }, String(c)));
  versets.forEach((t, i) => {
    if (!t) return; // verset réuni avec le précédent dans cette traduction
    const ref = `${l.name} ${c}:${i + 1}`;
    texte.append(el('span', { class: `v${estFavori(ref) ? ' fav' : ''}${(etat.notesV || {})[ref] ? ' a-note' : ''}`, 'data-t': t, ...((etat.surl || {})[ref] ? { 'data-s': etat.surl[ref] } : {}), onclick: e => { e.currentTarget.classList.add('choisi'); ouvrirFeuille({ ref, text: t }, e.currentTarget); } }, el('sup', {}, String(i + 1)), t + ' '));
  });
  const nav = el('div', { class: 'nav-chap' });
  const marquer = () => noterLecture(b, c);
  if (suite) {
    const i = suite.findIndex(([x, y]) => x === b && y === c);
    if (i > 0) nav.append(el('button', { class: 'btn', onclick: () => ouvrirChapitre(...suite[i - 1], suite) }, '‹ Précédent'));
    if (i < suite.length - 1) nav.append(el('button', { class: 'btn principal', onclick: () => { marquer(); ouvrirChapitre(...suite[i + 1], suite); } }, 'Suivant ›'));
    else nav.append(el('button', { class: 'btn principal', onclick: () => { marquer(); allerVue('accueil'); marquerLu(); } }, '✓ Terminer la lecture du jour'));
  } else {
    if (c > 1) nav.append(el('button', { class: 'btn', onclick: () => ouvrirChapitre(b, c - 1) }, `‹ ${c - 1}`));
    nav.append(el('button', { class: 'btn' + (etat.chapLus[`${b}:${c}`] ? ' fait' : ''), onclick: e => { marquer(); e.currentTarget.classList.add('fait'); e.currentTarget.textContent = '✓ Lu'; toast('Chapitre marqué comme lu ⚡'); } }, etat.chapLus[`${b}:${c}`] ? '✓ Lu' : 'Marquer lu'));
    if (c < l.chapters) nav.append(el('button', { class: 'btn principal', onclick: () => { marquer(); ouvrirChapitre(b, c + 1); } }, `${c + 1} ›`));
  }
  zone.append(texte, nav, ETUDE.bande(b, c), el('p', { class: 'aide' }, 'Touche un verset pour le garder, le copier ou le partager · glisse pour changer de chapitre'));
  window.scrollTo(0, 0); majProgression();
  let x0 = null, y0 = null;
  texte.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  texte.addEventListener('touchend', e => {
    if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) < 80 || Math.abs(dy) > 60 || suite) return;
    if (dx < 0 && c < l.chapters) ouvrirChapitre(b, c + 1); else if (dx > 0 && c > 1) ouvrirChapitre(b, c - 1);
  });
}
function majProgression() {
  if (!$('#v-lire').classList.contains('active')) return;
  const h = document.documentElement.scrollHeight - innerHeight;
  $('#progLecture').style.width = $('#lireContenu .texte-chapitre') && h > 0 ? `${Math.min(100, scrollY / h * 100)}%` : 0;
}
addEventListener('scroll', majProgression, { passive: true });
function lireAujourdhui() {
  const jours = planJours(etat.plan);
  if (etat.planJour >= jours.length) { allerVue('plans'); return; }
  ouvrirChapitre(...jours[etat.planJour][0], jours[etat.planJour]);
}

/* ================= Plans ================= */
function afficherPlans() {
  afficherLectureJour();
  const zone = $('#listePlans'); zone.innerHTML = '';
  Object.entries(PLANS).forEach(([id, p], i) => {
    const n = planJours(id).length, actif = id === etat.plan;
    zone.append(el('div', { class: `carte plan${actif ? ' actif' : ''}`, style: `animation-delay:${i * .06}s` },
      el('div', { class: 'plan-haut', style: `background:${p.couleur}` }, p.emoji),
      el('div', { class: 'plan-corps' }, el('h3', {}, p.nom), el('p', { class: 'petit' }, p.desc),
        el('div', { class: 'meta' },
          el('span', { class: 'pastille' }, actif ? `En cours · jour ${Math.min(etat.planJour + 1, n)}/${n}` : `${n} jours`),
          actif ? el('button', { class: 'btn', onclick: () => { if (confirm('Recommencer ce plan depuis le jour 1 ?')) { etat.planJour = 0; sauver(); afficherPlans(); } } }, '↺ Recommencer')
            : el('button', { class: 'btn principal', onclick: () => { etat.plan = id; etat.planJour = 0; sauver(); afficherPlans(); toast(`Plan choisi : ${p.nom}`); vibrer(12); } }, 'Commencer')))));
  });
}

/* ================= Réglages + notifications ================= */
function afficherParam() {
  $('#pPrenom').value = etat.prenom; $('#pEmail').value = etat.email || ''; $('#pEmail').readOnly = !!etat.email; $('#pEmail').classList.toggle('verrouille', !!etat.email); majAvatars(); afficherThemes(); afficherPolices();
  const nc = Object.keys(etat.chapLus).length, pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
  $('#pStats').textContent = `${pl(etat.lus.length, 'jour')} de lecture · ${pl(nc, 'chapitre')} · ${pl(etat.favoris.length, 'favori')}`;
  $('#pNotif').checked = etat.notif && (NATIF ? true : 'Notification' in window && Notification.permission === 'granted');
  $('#pTaille').value = etat.taille;
  const box = $('#pHeures'); box.innerHTML = '';
  etat.heures.forEach((h, i) => {
    const inp = el('input', { type: 'time', value: h });
    inp.addEventListener('change', () => { etat.heures[i] = inp.value || '06:00'; etat.heures.sort(); sauver(); majEtatNotif(); });
    box.append(el('div', { class: 'heure' }, inp, etat.heures.length > 1 ? el('button', { onclick: () => { etat.heures.splice(i, 1); sauver(); afficherParam(); }, 'aria-label': 'Supprimer' }, '✕') : null));
  });
  majEtatNotif(); majBibleLocale();
}
// Dans l'appli Android (Capacitor), Parolia est déjà installée : pas de bannière « Ouvre dans Chrome » ni « Installe »
const estInstallee = () => !!window.Capacitor?.isNativePlatform?.() || matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function majEtatNotif() {
  const p = $('#pNotifEtat');
  if (NATIF) { p.textContent = etat.notif ? `Tu recevras le verset du jour à ${etat.heures.map(h => h.replace(':', ' h ')).join(' et à ')}, même quand Parolia est fermée.` : 'Active-les pour recevoir le verset du jour en notification.'; return; }
  if (!('Notification' in window)) { p.textContent = 'Ton navigateur ne gère pas les notifications. Ouvre Parolia avec Chrome.'; return; }
  if (Notification.permission === 'denied') { p.textContent = 'Les notifications sont bloquées. Autorise-les dans les réglages de Chrome (icône à gauche de l\'adresse).'; return; }
  if (!etat.notif) { p.textContent = 'Active-les pour recevoir le verset du jour en notification.'; return; }
  p.textContent = `Tu recevras le verset du jour à ${etat.heures.map(h => h.replace(':', ' h ')).join(' et à ')}. Pour le son : Paramètres Android › Notifications › Parolia (ou Chrome) › choisis « Son » / « Alerte ».` + (estInstallee() ? '' : ' Installe Parolia sur l\'écran d\'accueil pour des rappels plus fiables.');
}
async function activerNotif(oui) {
  if (!oui) { etat.notif = false; sauver(); majEtatNotif(); majCompteurs(); return; }
  if (NATIF) {
    etat.notif = await permissionNatif(); $('#pNotif').checked = etat.notif; sauver();
    if (etat.notif) toast('Rappels activés 🔔'); else toast('Autorise les notifications de Parolia dans les réglages du téléphone');
    majEtatNotif(); majCompteurs(); return;
  }
  if (!('Notification' in window)) { majEtatNotif(); $('#pNotif').checked = false; return; }
  const perm = await Notification.requestPermission();
  etat.notif = perm === 'granted'; $('#pNotif').checked = etat.notif; sauver();
  if (etat.notif) { await enregistrerSyncPeriodique(); toast('Rappels activés 🔔'); }
  majEtatNotif(); majCompteurs();
}
const finNotif = lu => lu ? traduire('Belle journée avec Dieu ✨') : langueChoisie() === 'fr' && etat.prenom ? `${etat.prenom}, c'est l'heure de ta lecture 🙏` : traduire("C'est l'heure de ta lecture 🙏");
/* La notification montre le verset lui-même, avec son et vibration */
function optionsNotif(v) {
  const dejaLu = etat.lus.includes(jourCle());
  return {
    titre: `📖 ${traduire(v.ref)}`,
    body: `« ${v.text} »\n\n${finNotif(dejaLu)}`,
    icon: 'icons/icon-192.png', badge: 'icons/badge-2.png', tag: 'parolia-verset', renotify: true, silent: false,
    vibrate: [200, 100, 200, 100, 300], requireInteraction: false, timestamp: Date.now(),
    actions: [{ action: 'lire', title: traduire('📖 Lire') }, { action: 'partager', title: traduire('📤 Partager') }],
    data: { url: './#lire-jour', ref: v.ref, text: v.text }
  };
}
async function notifier(v = versetDuJour()) {
  const o = optionsNotif(v); const titre = o.titre; delete o.titre;
  const reg = await navigator.serviceWorker?.ready;
  return reg ? reg.showNotification(titre, o) : new Notification(titre, o);
}
async function partagerConfigAvecSW() {
  if (!('caches' in window)) return;
  const c = await caches.open('lumi-config');
  const ancien = await c.match('config').then(r => r && r.json()).catch(() => null);
  await c.put('config', new Response(JSON.stringify({
    notif: etat.notif && !etat.calme, heures: etat.heures, prenom: etat.prenom, lus: etat.lus.slice(-3), decalage: etat.decalage,
    versets: VERSETS.length ? VERSETS.map(x => ({ t: x.text, r: x.ref })) : (ancien && ancien.versets) || [],
    envoyes: (ancien && ancien.envoyes) || {},
    alarmes: etat.alarmes || [], alFaits: etat.alFaits || {},
    mots: { lu: finNotif(true), aLire: finNotif(false), prier: traduire('⏰ C\'est l\'heure de prier 🙏'), moment: traduire('Prends un moment avec Dieu.') }
  }), { headers: { 'Content-Type': 'application/json' } }));
}
async function enregistrerSyncPeriodique() {
  try {
    const reg = await navigator.serviceWorker.ready;
    if ('periodicSync' in reg) {
      const st = await navigator.permissions.query({ name: 'periodic-background-sync' });
      if (st.state === 'granted') await reg.periodicSync.register('rappel-lumi', { minInterval: 60 * 60 * 1000 });
    }
  } catch (e) {}
}
async function verifierRappels() {
  if (!etat.notif || etat.calme || !('Notification' in window) || Notification.permission !== 'granted') return;
  const c = await caches.open('lumi-config'); const r = await c.match('config'); if (!r) return;
  const conf = await r.json(); const auj = jourCle(), d = new Date();
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  let change = false;
  for (const h of etat.heures) {
    const cle = `${auj} ${h}`;
    if (hm >= h && !conf.envoyes[cle]) {
      conf.envoyes[cle] = 1; change = true;
      if (document.visibilityState === 'visible' && hm > h) continue;
      await notifier();
    }
  }
  if (change) {
    for (const k of Object.keys(conf.envoyes)) if (!k.startsWith(auj)) delete conf.envoyes[k];
    await c.put('config', new Response(JSON.stringify(conf), { headers: { 'Content-Type': 'application/json' } }));
  }
}

/* ================= Méditer : musique, respiration, minuteur, prière ================= */
const A = { ctx: null, maitre: null, reverb: null, mode: 'aucune', noeuds: [], boucle: null };
function audioPret() {
  if (!A.ctx) {
    A.ctx = new (window.AudioContext || window.webkitAudioContext)();
    A.maitre = A.ctx.createGain(); A.maitre.gain.value = (etat.medVolume ?? 60) / 100 * .8; A.maitre.connect(A.ctx.destination);
    // réverbération douce (salle d'église)
    const sr = A.ctx.sampleRate, len = sr * 3.5, ir = A.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    A.reverb = A.ctx.createConvolver(); A.reverb.buffer = ir;
    const wet = A.ctx.createGain(); wet.gain.value = .55; A.reverb.connect(wet).connect(A.maitre);
  }
  if (A.ctx.state === 'suspended') A.ctx.resume();
  return A.ctx;
}
function sortie(dry = .5) { const g = A.ctx.createGain(); g.gain.value = 0; const d = A.ctx.createGain(); d.gain.value = dry; g.connect(d).connect(A.maitre); g.connect(A.reverb); return g; }
function bruit(sec = 4, type = 'rose') {
  const sr = A.ctx.sampleRate, b = A.ctx.createBuffer(2, sr * sec, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (type === 'brun') { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; }
      else { b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * .1848) * .11; }
    }
  }
  const s = A.ctx.createBufferSource(); s.buffer = b; s.loop = true; return s;
}
const ACCORDS = [[146.83, 185, 220, 293.66], [110, 164.81, 220, 277.18], [123.47, 185, 246.94, 293.66], [98, 146.83, 196, 246.94]]; // Ré, La, Si m, Sol
function jouerAccord(i) {
  const t = A.ctx.currentTime, sor = A.mode === 'louange' && A.sortiePad; if (!sor) return;
  ACCORDS[i % 4].forEach((f, k) => [-4, 4].forEach(dt => {
    const o = A.ctx.createOscillator(), g = A.ctx.createGain(), filt = A.ctx.createBiquadFilter();
    o.type = k === 0 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = dt;
    filt.type = 'lowpass'; filt.frequency.value = 900;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k === 0 ? .09 : .05, t + 3); g.gain.setValueAtTime(k === 0 ? .09 : .05, t + 7); g.gain.linearRampToValueAtTime(0, t + 11.5);
    o.connect(filt).connect(g).connect(sor); o.start(t); o.stop(t + 12);
  }));
  if (Math.random() < .7) { // petite note cristalline
    const o = A.ctx.createOscillator(), g = A.ctx.createGain(), notes = [587.33, 739.99, 880, 1174.66];
    o.type = 'sine'; o.frequency.value = notes[Math.floor(Math.random() * 4)];
    const t2 = t + 2 + Math.random() * 4; g.gain.setValueAtTime(0, t2); g.gain.linearRampToValueAtTime(.035, t2 + .05); g.gain.exponentialRampToValueAtTime(.0001, t2 + 4);
    o.connect(g).connect(sor); o.start(t2); o.stop(t2 + 4.2);
  }
}
function arreterAmbiance() {
  clearInterval(A.boucle); A.boucle = null;
  const anciens = A.noeuds; A.noeuds = []; A.sortiePad = null;
  if (!A.ctx) return;
  const t = A.ctx.currentTime;
  anciens.forEach(n => { if (n.gain) { n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(n.gain.value, t); n.gain.linearRampToValueAtTime(0, t + 1.5); } });
  setTimeout(() => anciens.forEach(n => { try { n.stop && n.stop(); n.disconnect(); } catch (e) {} }), 1700);
}
function choisirAmbiance(mode) {
  arreterAmbiance(); A.mode = mode;
  document.querySelectorAll('#ambiances button').forEach(b => b.classList.toggle('on', b.dataset.amb === mode));
  if (mode === 'aucune') return;
  audioPret(); const t = A.ctx.currentTime;
  const s = sortie(mode === 'louange' ? .45 : .8); s.gain.linearRampToValueAtTime(1, t + 2); A.noeuds.push(s);
  if (mode === 'louange') {
    A.sortiePad = s; let i = 0; jouerAccord(i++); A.boucle = setInterval(() => jouerAccord(i++), 8000);
  } else if (mode === 'pluie') {
    const n = bruit(5, 'rose'), hp = A.ctx.createBiquadFilter(), lp = A.ctx.createBiquadFilter(), g = A.ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 500; lp.type = 'lowpass'; lp.frequency.value = 5500; g.gain.value = .9;
    n.connect(hp).connect(lp).connect(g).connect(s); n.start(); A.noeuds.push(n);
    const n2 = bruit(5, 'brun'), g2 = A.ctx.createGain(); g2.gain.value = .5; n2.connect(g2).connect(s); n2.start(); A.noeuds.push(n2);
  } else if (mode === 'vagues') {
    const n = bruit(6, 'rose'), lp = A.ctx.createBiquadFilter(), g = A.ctx.createGain(), lfo = A.ctx.createOscillator(), prof = A.ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 700; g.gain.value = .55; lfo.frequency.value = .09; prof.gain.value = .5;
    lfo.connect(prof).connect(g.gain); n.connect(lp).connect(g).connect(s); n.start(); lfo.start(); A.noeuds.push(n, lfo);
    const lfo2 = A.ctx.createOscillator(), p2 = A.ctx.createGain(); lfo2.frequency.value = .09; p2.gain.value = 450; lfo2.connect(p2).connect(lp.frequency); lfo2.start(); A.noeuds.push(lfo2);
  }
}
function cloche() {
  audioPret(); const t0 = A.ctx.currentTime;
  [0, 2.2, 4.4].forEach(dt => [528, 792, 1056].forEach((f, k) => {
    const o = A.ctx.createOscillator(), g = A.ctx.createGain(); o.type = 'sine'; o.frequency.value = f; const t = t0 + dt;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22 / (k + 1), t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 5);
    o.connect(g); g.connect(A.maitre); g.connect(A.reverb); o.start(t); o.stop(t + 5.2);
  }));
}

/* YouTube */
function idYouTube(lien) {
  const m = String(lien).trim().match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})/);
  return m ? m[1] : (/^[\w-]{11}$/.test(lien.trim()) ? lien.trim() : null);
}
function jouerYouTube(id) {
  const c = $('#ytCadre'); c.classList.remove('cache');
  c.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&loop=1&playlist=${id}&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Louange YouTube"></iframe>`;
}
function afficherMesYT() {
  const z = $('#ytMes'); z.innerHTML = '';
  (etat.ytLiens || []).forEach((id, i) => z.append(el('button', { onclick: () => jouerYouTube(id) }, '▶️', el('span', {}, `Ma louange ${i + 1} · youtu.be/${id}`),
    el('b', { onclick: e => { e.stopPropagation(); etat.ytLiens = etat.ytLiens.filter(x => x !== id); sauver(); afficherMesYT(); } }, '✕'))));
}

/* Respiration + minuteur */
let souffleMinuteur = null, medMinuteur = null, medFin = 0, medVerset = 0;
function cycleSouffle() {
  clearInterval(souffleMinuteur);
  const r = $('.souffle-rond'); r.style.animation = 'none'; void r.offsetWidth; r.style.animation = '';
  const t0 = performance.now();
  const maj = () => { const s = ((performance.now() - t0) / 1000) % 10; $('#souffleTxt').textContent = s < 4 ? 'Inspire…' : s < 5 ? 'Garde…' : 'Expire…'; };
  maj(); souffleMinuteur = setInterval(maj, 250);
}
function afficherVersetMed() {
  const v = VERSETS[(((numJour() * 11 + medVerset) % VERSETS.length) + VERSETS.length) % VERSETS.length];
  $('#medVerset').textContent = `« ${v.text} »`; $('#medRef').textContent = v.ref;
}
function demarrerMeditation() {
  const min = etat.medMin || 10; medFin = Date.now() + min * 60000;
  if (A.mode === 'aucune' && $('#ytCadre').classList.contains('cache')) choisirAmbiance('louange');
  $('#medMinuteur').classList.remove('cache'); $('#medScene').scrollIntoView({ behavior: 'smooth', block: 'start' });
  clearInterval(medMinuteur);
  const tic = () => {
    const reste = Math.max(0, medFin - Date.now()), m = Math.floor(reste / 60000), s = Math.floor(reste / 1000) % 60;
    $('#medReste').textContent = `${m}:${String(s).padStart(2, '0')}`;
    if (!reste) { clearInterval(medMinuteur); finMeditation(min); }
  };
  tic(); medMinuteur = setInterval(tic, 500); vibrer(10);
}
function finMeditation(min) {
  $('#medMinuteur').classList.add('cache'); cloche(); vibrer([100, 80, 100]);
  etat.medTotal = (etat.medTotal || 0) + min; sauver(); majStatsMed(); noterJour('priere');
  toast('Amen 🙏 Que la paix de Dieu soit avec toi'); fete();
}
function majStatsMed() { const t = etat.medTotal || 0; $('#medStats').textContent = t ? `Tu as déjà passé ${t} minute${t > 1 ? 's' : ''} en prière avec Parolia 🕯️` : 'Choisis une durée, mets ta musique, et prie en paix.'; }

/* Carnet de prière */
function afficherPrieres() {
  const z = $('#prieres'); z.innerHTML = '';
  [...(etat.prieres || [])].reverse().slice(0, 20).forEach(p => z.append(el('div', { class: `priere${p.ex ? ' exaucee' : ''}` }, p.t ? el('p', {}, p.t) : '',
    p.a ? el('button', { class: 'voix-jouer', onclick: e => jouerVoix(p.a, e.currentTarget) }, `▶ Écouter ma voix · ${duree(p.s || 0)}`) : '',
    el('div', { class: 'bas' }, new Date(p.d).toLocaleDateString(locale(), { day: 'numeric', month: 'long' }),
      el('span', {}, el('button', { class: 'ex', onclick: () => { p.ex = !p.ex; p.exd = p.ex ? Date.now() : 0; sauver(); afficherPrieres(); if (p.ex) { fete(); toast('Gloire à Dieu ! 🙌'); } } }, p.ex ? '✓ Exaucée' : 'Exaucée ?'), ' ',
        el('button', { onclick: () => { if (confirm('Supprimer cette prière ?')) { etat.prieres = etat.prieres.filter(x => x !== p); if (p.a) effacerVoix(p.a); sauver(); afficherPrieres(); } } }, '✕'))))));
}
function afficherMediter() { afficherVersetHeure(); afficherVersetMed(); cycleSouffle(); afficherMesYT(); afficherPrieres(); afficherAlarmes(); majStatsMed();
  document.querySelectorAll('#minutes button').forEach(b => b.classList.toggle('on', +b.dataset.min === (etat.medMin || 10)));
  $('#medVolume').value = etat.medVolume ?? 60; }
function brancherMediter() {
  document.querySelectorAll('#ambiances button').forEach(b => b.onclick = () => choisirAmbiance(b.dataset.amb));
  $('#medVolume').oninput = e => { etat.medVolume = +e.target.value; if (A.maitre) A.maitre.gain.value = etat.medVolume / 100 * .8; };
  $('#medVolume').onchange = sauver;
  $('#ytJouer').onclick = () => {
    const id = idYouTube($('#ytLien').value);
    if (!id) { toast('Ce lien YouTube n\'est pas reconnu'); return; }
    etat.ytLiens = [id, ...(etat.ytLiens || []).filter(x => x !== id)].slice(0, 8); sauver();
    jouerYouTube(id); afficherMesYT(); $('#ytLien').value = '';
    if (A.mode !== 'aucune') choisirAmbiance('aucune');
  };
  document.querySelectorAll('#minutes button').forEach(b => b.onclick = () => { etat.medMin = +b.dataset.min; sauver(); document.querySelectorAll('#minutes button').forEach(x => x.classList.toggle('on', x === b)); });
  $('#medCommencer').onclick = () => { faitEtape('prier'); demarrerMeditation(); };
  $('#medStop').onclick = () => { clearInterval(medMinuteur); $('#medMinuteur').classList.add('cache'); toast('Méditation arrêtée'); };
  $('#medVerset').onclick = () => { medVerset++; afficherVersetMed(); };
  $('#medZen').onclick = async () => {
    const on = document.body.classList.toggle('zen');
    try { if (on) await document.documentElement.requestFullscreen(); else if (document.fullscreenElement) await document.exitFullscreen(); } catch (e) {}
  };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('zen'); });
  $('#priereGarder').onclick = async () => {
    const t = $('#priereTexte').value.trim();
    const v = voixAttente.priereTexte;
    if (!t && !v) { toast('Écris ou dis d\'abord ta prière ✍️'); return; }
    const d = Date.now(), p = { t, d, ex: false };
    if (v) {
      try { await garderVoix('p' + d, v.blob); p.a = 'p' + d; p.s = Math.round(v.sec); }
      catch (e) { toast('Audio non gardé (mémoire pleine ?)'); }
      delete voixAttente.priereTexte;
      $('#priereTexte').dispatchEvent(new Event('voix'));
    }
    faitEtape('prier');
    etat.prieres = [...(etat.prieres || []), p]; sauver(); noterJour('priere'); mission('carnet'); $('#priereTexte').value = ''; afficherPrieres(); toast('Prière gardée 🙏');
  };
}

/* ================= Écouter : la Bible lue à voix haute ================= */
const V = { rates: 0, actif: false, pause: false, i: 0, spans: [], b: 0, c: 0, suite: null, vitesse: 1, seul: false };
const VITESSES = [.8, 1, 1.2, 1.5];
let voixPont = 0;
function taireVoix() {
  voixPont++; // la lecture en cours ne doit plus enchaîner
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  else if (PONT) PONT.taire().catch(() => {});
}
function voixFr() {
  const vs = speechSynthesis.getVoices();
  return vs.find(v => /^fr(-|_)FR/i.test(v.lang) && /google/i.test(v.name)) || vs.find(v => /^fr(-|_)FR/i.test(v.lang)) || vs.find(v => /^fr/i.test(v.lang)) || null;
}
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => {};
function dire(texte, fin, lang = locale()) {
  if (!VOIX_TEL) return;
  if (lang === locale()) texte = traduire(texte);
  if (!('speechSynthesis' in window)) {
    const n = ++voixPont;
    PONT.parler({ texte: texte.replace(/«|»/g, ''), langue: lang, vitesse: V.vitesse }).catch(() => {}).then(() => { if (n === voixPont && fin) fin(); });
    return;
  }
  const u = new SpeechSynthesisUtterance(texte.replace(/«|»/g, ''));
  u.lang = lang;
  const v = lang === 'fr-FR' ? voixFr() : speechSynthesis.getVoices().find(x => x.lang.replace('_', '-').startsWith(lang.slice(0, 2)));
  if (v) u.voice = v; u.rate = V.vitesse; u.pitch = 1;
  u.onend = fin; u.onerror = e => { if (e.error !== 'interrupted' && e.error !== 'canceled') fin && fin(); };
  speechSynthesis.speak(u);
}
function majLecteur() {
  const l = livre(V.b);
  $('#lvTitre').textContent = `${l.name} ${V.c}`;
  $('#lvVerset').textContent = `Verset ${Math.min(V.i + 1, V.spans.length)} sur ${V.spans.length}`;
  $('#lvProg').style.width = `${V.spans.length ? (V.i + 1) / V.spans.length * 100 : 0}%`;
  $('#lvPlay').textContent = V.pause ? '▶' : '⏸';
  $('#lvVitesse').textContent = `${V.vitesse}×`.replace('.', ',');
}
function lireVerset(i) {
  if (!V.actif || V.pause) return;
  V.spans.forEach(s => s.classList.remove('voix'));
  if (i >= V.spans.length) { finChapitreVoix(); return; }
  V.i = i; const s = V.spans[i]; s.classList.add('voix');
  s.scrollIntoView({ behavior: 'smooth', block: 'center' }); majLecteur();
  const texte = s.dataset.t;
  const jeton = Symbol(); V.jeton = jeton; const t0 = Date.now();
  dire(texte, () => {
    if (V.jeton !== jeton || !V.actif || V.pause) return;
    // sécurité : si la voix ne parle pas vraiment (aucune voix installée), on s'arrête
    if (texte.length > 40 && Date.now() - t0 < 300) { if (++V.rates >= 3) { arreterVoix(); toast('Aucune voix française trouvée. Installe « Synthèse vocale Google » dans les paramètres Android.'); return; } } else V.rates = 0;
    lireVerset(i + 1);
  }, versionActuelle().lang);
}
async function finChapitreVoix() {
  noterLecture(V.b, V.c);
  if (ETUDE.stopChapitre()) { arreterVoix(); return; }
  const l = livre(V.b);
  let prochain = null;
  if (V.suite) { const k = V.suite.findIndex(([x, y]) => x === V.b && y === V.c); if (k < V.suite.length - 1) prochain = V.suite[k + 1]; }
  else if (V.c < l.chapters) prochain = [V.b, V.c + 1];
  if (!prochain) {
    const suite = V.suite; arreterVoix();
    if (suite) { dire('Fin de la lecture du jour. Amen.'); allerVue('accueil'); marquerLu(); } else toast(`Fin du livre ${l.name} 🙏`);
    return;
  }
  V.enchaine = true;
  await ouvrirChapitre(...prochain, V.suite);
  demarrerVoix(0, true);
}
function demarrerVoix(depuis = 0, enchaine = false) {
  const telOk = VOIX_TEL, iaOk = etat.voixIA !== false && !versionActuelle().id && navigator.onLine !== false && !!SERVEUR;
  if (!telOk && !(iaOk && depuis === 0)) { toast(iaOk ? 'Appuie sur 🔊 en haut pour la voix IA du chapitre' : 'Voix IA : choisis la version Louis Segond et vérifie Internet'); return; }
  taireVoix();
  V.spans = [...document.querySelectorAll('#lireContenu .texte-chapitre span.v')];
  if (!V.spans.length) return;
  V.actif = true; V.pause = false; V.seul = false;
  $('#lecteurVoix').classList.remove('cache'); document.body.classList.add('ecoute');
  majLecteur();
  const l = livre(V.b);
  const parTel = () => { if (!telOk) { arreterVoix(); const R = { quota: 'limite gratuite de Google atteinte aujourd\'hui, réessaie demain', limite: 'limite du jour atteinte, réessaie demain', long: 'chapitre trop long pour la voix IA', 'vieux-serveur': 'le serveur n\'a pas la partie Voix (Nouvelle version ?)', serveur: 'le serveur ne répond pas' }; toast('Voix IA : ' + (R[V.raisonIA] || V.raisonIA || 'pas de réponse')); return; } if (depuis === 0) dire(langueChoisie() === 'fr' ? `${l.name}, chapitre ${V.c}.` : `${l.name} ${V.c}.`, () => lireVerset(0)); else lireVerset(depuis); };
  if (depuis === 0 && iaOk) voixHumaine(`${l.name}, chapitre ${V.c}`).then(ok => { if (!ok && V.actif && !V.audio) parTel(); });
  else parTel();
  if (!enchaine) vibrer(10);
}
function arreterVoix() {
  if (V.audio) { V.audio.pause(); V.audio = null; }
  V.actif = false; V.pause = false; V.jeton = null;
  taireVoix();
  $('#lecteurVoix').classList.add('cache'); document.body.classList.remove('ecoute');
  V.spans.forEach(s => s.classList.remove('voix'));
}
function ecouterSeul(v) {
  if (!VOIX_TEL) { toast('La lecture à voix haute n\'est pas disponible sur cet appareil'); return; }
  arreterVoix(); dire(`${v.text}. ${v.ref.replace(':', langueChoisie() === 'fr' ? ', verset ' : ', ')}.`);
  toast('🔊 Lecture du verset');
}
function brancherVoix() {
  $('#lvPlay').onclick = () => {
    if (V.audio) { V.pause = !V.pause; V.pause ? V.audio.pause() : V.audio.play(); majLecteur(); return; }
    if (V.pause) { V.pause = false; lireVerset(V.i); } else { V.pause = true; V.jeton = null; taireVoix(); }
    majLecteur();
  };
  $('#lvSuiv').onclick = () => { if (V.audio) { sautAudio(V.i + 1); return; } V.jeton = null; taireVoix(); V.pause = false; lireVerset(V.i + 1); };
  $('#lvPrec').onclick = () => { if (V.audio) { sautAudio(Math.max(0, V.i - 1)); return; } V.jeton = null; taireVoix(); V.pause = false; lireVerset(Math.max(0, V.i - 1)); };
  $('#lvFermer').onclick = arreterVoix;
  $('#lvVitesse').onclick = () => {
    V.vitesse = VITESSES[(VITESSES.indexOf(V.vitesse) + 1) % VITESSES.length]; etat.vitesse = V.vitesse; sauver(); majLecteur();
    if (V.audio) { V.audio.playbackRate = V.vitesse; return; }
    if (V.actif && !V.pause) { V.jeton = null; taireVoix(); lireVerset(V.i); }
  };
  $('#lireEcouter').onclick = () => V.actif ? arreterVoix() : demarrerVoix(0);
  $('#btnEcouterVerset').onclick = () => ecouterSeul(versetDuJour());
  $('#fEcouter').onclick = () => {
    const span = spanFeuille; fermerFeuille();
    if (span) { const i = [...document.querySelectorAll('#lireContenu .texte-chapitre span.v')].indexOf(span); if (i >= 0) { demarrerVoix(i); return; } }
    ecouterSeul(versetFeuille);
  };
  V.vitesse = etat.vitesse || 1;
}

/* ================= Navigation ================= */
const ORDRE = ['accueil', 'lire', 'commu', 'ia', 'menu'];
// Écrans rangés dans le Menu : le bouton Menu reste allumé quand on y est
const DANS_MENU = ['plans', 'quiz', 'mediter', 'histoires', 'favoris', 'param'];
const boutonDe = nom => DANS_MENU.includes(nom) ? 'menu' : nom;

function placerIndic(nom) {
  const i = ORDRE.indexOf(nom), ind = $('#indic'); ind.style.opacity = i < 0 ? 0 : 1; if (i < 0) return;
  if (matchMedia('(min-width:860px)').matches) {
    const b = document.querySelectorAll('.menu-liens button')[i];
    ind.style.transform = `translateY(${b.offsetTop}px)`; ind.style.height = b.offsetHeight + 'px';
  } else { ind.style.transform = `translateX(${i * 100}%)`; ind.style.height = ''; }
}
function allerVue(nom, rafraichir = true) {
  if (nom !== 'lire' && typeof V !== 'undefined' && V.actif) arreterVoix();
  if (nom !== 'quiz') arreterQuiz();
  document.querySelectorAll('.vue').forEach(v => v.classList.toggle('active', v.id === `v-${nom}`));
  document.querySelectorAll('.menu-liens button').forEach(b => b.classList.toggle('actif', b.dataset.vue === boutonDe(nom)));
  placerIndic(boutonDe(nom));
  if (rafraichir) ({ accueil: afficherAccueil, lire: () => afficherLivres(), plans: afficherPlans, mediter: afficherMediter, favoris: afficherFavoris, param: afficherParam, quiz: afficherQuiz, ia: afficherIA, commu: afficherCommu, menu: afficherMenu, histoires: afficherToutesHistoires })[nom]();
  if (nom !== 'commu') clearInterval(COM.minuteur);
  window.scrollTo(0, 0);
}
addEventListener('resize', () => { const a = document.querySelector('.menu-liens button.actif'); if (a) placerIndic(a.dataset.vue); });

/* ================= Fond animé ================= */
function fondAnime() {
  const cv = $('#fond'), x = cv.getContext('2d'); let W, H; const pts = [];
  const taille = () => { W = cv.width = innerWidth * devicePixelRatio; H = cv.height = innerHeight * devicePixelRatio; };
  taille(); addEventListener('resize', taille);
  const coul = ['59,130,246', '217,154,43', '99,140,240'];
  for (let i = 0; i < 60; i++) pts.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + .4, v: Math.random() * .0002 + .00005, p: Math.random() * 6, c: coul[i % 3] });
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let avant = -99;
  (function boucle(t) {
    if (t - avant < 30) { requestAnimationFrame(boucle); return; } // 30 images par seconde : moins de batterie
    avant = t; x.clearRect(0, 0, W, H);
    for (const p of pts) {
      if (!calme) { p.y -= p.v * 2; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); } }
      const a = .2 + .3 * Math.sin(t / 900 + p.p), px = (p.x + Math.sin(t / 5000 + p.p) * .012) * W, py = p.y * H, r = p.r * devicePixelRatio;
      const g = x.createRadialGradient(px, py, 0, px, py, r * 5); g.addColorStop(0, `rgba(${p.c},${a})`); g.addColorStop(1, `rgba(${p.c},0)`);
      x.fillStyle = g; x.beginPath(); x.arc(px, py, r * 5, 0, 7); x.fill();
    }
    if (!calme) requestAnimationFrame(boucle);
  })(0);
}

/* ================= Installation ================= */
let invite = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; $('#pInstaller').classList.remove('cache'); });

/* ================= Démarrage ================= */
async function demarrer() {
  if (!localStorage.getItem(CLE) && localStorage.getItem('lumiverset')) etat = Object.assign({}, DEFAUT, JSON.parse(localStorage.getItem('lumiverset')));
  if (etat.dernier && !etat.recents.length) etat.recents = [etat.dernier];
  document.documentElement.style.setProperty('--taille', etat.taille + 'px'); appliquerLecture();
  fondAnime();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data && e.data.type === 'partager') partagerTexte(texteVerset(e.data));
      if (e.data && e.data.type === 'lire') lireAujourdhui();
      if (e.data && e.data.type === 'prier') { arreterSonnerie(); allerVue('mediter'); setTimeout(() => $('#priereTexte')?.scrollIntoView({ block: 'center' }), 250); }
    });
  }
  // les autres fichiers (étude, outils…) doivent être prêts avant d'ouvrir un écran
  if (document.readyState === 'loading') await new Promise(ok => document.addEventListener('DOMContentLoaded', ok, { once: true }));
  while (!LIVRES.length) {
    try {
      [LIVRES, VERSETS] = await Promise.all([fetch('data/books.json').then(r => r.json()), fetch('data/versets.json').then(r => r.json())]);
      if (etat.langue && etat.langue !== 'fr') { await Promise.race([appliquerLangue(), new Promise(ok => setTimeout(ok, 3000))]); await versetsLangue(true); }
    } catch (e) {
      LIVRES = []; toast('Connexion trop faible. Parolia réessaie…');
      await new Promise(ok => setTimeout(ok, 3000));
    }
  }
  partagerConfigAvecSW(); demarrerNatif(); noterInvitation();
  addEventListener('hashchange', () => { const h = location.hash; if (h.startsWith('#v=') && !$('#coquille').classList.contains('cache')) { history.replaceState(history.state, '', location.pathname); OUTILS.ouvrirLien(h); } if (h.startsWith('#salle=') && !$('#coquille').classList.contains('cache')) { history.replaceState(history.state, '', location.pathname); ensemble('salle', h.slice(7)); } if (h.startsWith('#ecrire=') && !$('#coquille').classList.contains('cache')) { history.replaceState(history.state, '', location.pathname); PRIVE.page(h.slice(8)); } });

  const intro = $('#intro');
  const entrerApp = () => {
    $('#coquille').classList.remove('cache'); allerVue('accueil');
    brancherRetour(); setTimeout(bibleHorsLigneAuto, 20000);
    const h = location.hash; if (h) history.replaceState(history.state, '', location.pathname);
    if (h === '#lire-jour') lireAujourdhui();
    if (h.startsWith('#v=')) OUTILS.ouvrirLien(h);
    if (h === '#quiz') allerVue('quiz');
    // liens du widget Android
    if (h === '#ia') { allerVue('ia'); setTimeout(() => $('#iaTexte')?.focus(), 400); }
    if (h === '#ia-micro') { allerVue('ia'); setTimeout(() => $('#iaMicro')?.click(), 500); }
    if (h.startsWith('#atelier=')) { allerVue('ia'); setTimeout(() => ouvrirAtelier(h.slice(9)), 500); }
    if (h === '#lire') allerVue('lire');
    if (h.startsWith('#ia=')) { allerVue('ia'); setTimeout(() => envoyerIA(decodeURIComponent(h.slice(4))), 500); }
    if (h === '#prier') { allerVue('mediter'); setTimeout(() => $('#priereTexte')?.scrollIntoView({ block: 'center' }), 300); }
    if (h === '#installer') { if (!window.giVu) { window.giVu = 1; setTimeout(() => guideInstallation(), 400); } }
    else setTimeout(() => { if (!$('.tour:not(.cache),.fete,.gi-fond,#bienvenue:not(.cache)')) banniereInstallation(); }, 9000);
    if (h === '#eglises') setTimeout(eglises, 600);
    if (h.startsWith('#salle=')) setTimeout(() => ensemble('salle', h.slice(7)), 600);
    if (h.startsWith('#ecrire=')) setTimeout(() => PRIVE.page(h.slice(8)), 600);
    setTimeout(direInvitation, 4000);
    if (h.startsWith('#defi=')) setTimeout(() => defiDepuisLien(h), 600);
    setTimeout(chargerDefis, 3000);
    if (h.startsWith('#partager')) partagerTexte(texteVerset(versetDuJour()));
  };
  // Ouverte depuis le widget ou une notification : on va droit au but, sans l'ouverture.
  const direct = etat.dejaVu && etat.email && /^#(ia|atelier|lire|quiz|prier|partager|salle|eglises|v=)/.test(location.hash);
  const finIntro = () => {
    if (intro.classList.contains('fin')) return;
    intro.classList.add('fin'); setTimeout(() => intro.remove(), 900);
    if (location.hash === '#installer' && !estInstallee() && !window.giVu) { window.giVu = 1; setTimeout(() => guideInstallation(), 1000); }
    const suite = () => { if (!etat.dejaVu || !etat.email) { $('#bvPrenom').value = etat.prenom || ''; $('#bienvenue').classList.remove('cache'); } else { entrerApp(); if (!direct) assemblerApp(intro); } };
    if (!etat.tourVu || etat.tourVu !== 2) presentation(() => { etat.tourVu = 2; sauver(); suite(); }); else suite();
  };
  $('#passerIntro').onclick = finIntro;
  if (direct) finIntro();
  else generique(intro, finIntro);

  const etapes = document.querySelectorAll('.bv-etapes i');
  $('#bvSuivant').onclick = () => {
    const prenom = $('#bvPrenom').value.trim(), email = $('#bvEmail').value.trim().toLowerCase(), err = $('#bvErreur');
    const dire = t => { err.textContent = t; err.classList.remove('cache'); vibrer(30); };
    if (!prenom) return dire('Écris ton prénom 🙂');
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) return dire('Écris une adresse email valide (ex. : marie@gmail.com)');
    err.classList.add('cache'); etat.prenom = prenom; etat.email = email; sauver(); serveur('inscription', { prenom, email, appareil: navigator.userAgent.slice(0, 80) });
    if (etat.dejaVu) { $('#bienvenue').classList.add('cache'); entrerApp(); return; }
    $('#bvE1').classList.add('cache'); $('#bvE2').classList.remove('cache'); etapes[1].classList.add('on');
  };
  connexionGoogle(etapes, entrerApp);
  $('#bvEmail').addEventListener('keydown', e => { if (e.key === 'Enter') $('#bvSuivant').click(); });
  $('#bvPrenom').addEventListener('keydown', e => { if (e.key === 'Enter') $('#bvEmail').focus(); });
  document.querySelectorAll('#bvChoix button').forEach(b => b.onclick = () => { document.querySelectorAll('#bvChoix button').forEach(x => x.classList.toggle('on', x === b)); $('#bvHeure').value = b.dataset.h; vibrer(8); });
  const fin = () => { etat.dejaVu = true; etat.heures = [$('#bvHeure').value || '06:00']; sauver(); $('#bienvenue').classList.add('cache'); entrerApp();
    if (etat.feteVue !== etat.email) { etat.feteVue = etat.email; sauver(); setTimeout(feteBienvenue, 350); } };
  $('#bvValider').onclick = async () => { fin(); await activerNotif(true); };
  $('#bvPlusTard').onclick = fin;

  document.querySelectorAll('.menu-liens button').forEach(b => b.onclick = () => { vibrer(6); allerVue(b.dataset.vue); });
  document.querySelectorAll('.retour-menu').forEach(b => b.onclick = () => allerVue('menu'));
  $('#avatar').onclick = () => allerVue('param');
  brancherPhoto();
  $('#hautRecherche').onclick = () => { allerVue('lire', false); afficherLivres(true); };
  $('#btnPartager').onclick = () => partagerTexte(texteVerset(versetDuJour()));
  $('#btnPlusVerset').onclick = () => ouvrirFeuille(versetDuJour());
  $('#btnFavori').onclick = e => { majCoeur(e.currentTarget, basculerFavori(versetDuJour())); };
  $('#btnLireJour').onclick = lireAujourdhui;
  $('#fVideo').onclick = () => { const v = versetFeuille; fermerFeuille(); videoVerset(v); };
  brancherQuiz(); brancherIA();
  $('#btnJaiLu').onclick = marquerLu;
  // glisser sur le verset du jour pour en voir un autre
  let hx = null;
  $('#hero').addEventListener('touchstart', e => hx = e.touches[0].clientX, { passive: true });
  $('#hero').addEventListener('touchend', e => { if (hx != null && Math.abs(e.changedTouches[0].clientX - hx) > 70) { etat.decalage += e.changedTouches[0].clientX < hx ? 1 : -1; sauver(); afficherVerset(); } hx = null; });

  brancherMediter(); brancherAlarmes(); brancherCommu(); brancherVoix();
  $('#feuille').onclick = e => { if (e.target.id === 'feuille') fermerFeuille(); };
  $('#fFavori').onclick = () => { const oui = basculerFavori(versetFeuille); majCoeur($('#fFavori'), oui); if (spanFeuille) spanFeuille.classList.toggle('fav', oui); if ($('#v-favoris').classList.contains('active')) afficherFavoris(); };
  $('#fCopier').onclick = () => { copier(versetFeuille); fermerFeuille(); };
  $('#fImage').onclick = () => { const v = versetFeuille; fermerFeuille(); studioPhoto(v, v.ref.length * 13); };
  $('#fPartager').onclick = () => { partagerTexte(texteVerset(versetFeuille)); fermerFeuille(); };

  $('#pEmail').onclick = e => { if (etat.email) toast('Ton email est lié à ton compte : il ne peut pas être changé 🔒'); };
  $('#pEmail').onchange = e => { if (etat.email) { e.target.value = etat.email; return; } const m = e.target.value.trim().toLowerCase(); if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(m)) { etat.email = m; sauver(); e.target.readOnly = true; e.target.classList.add('verrouille'); toast('Email enregistré ✓'); } else { e.target.value = etat.email || ''; toast('Adresse email non valide'); } };
  $('#pPrenom').onchange = e => { etat.prenom = e.target.value.trim(); sauver(); majAvatars(); majCompteurs(); };
  $('#pNotif').onchange = e => activerNotif(e.target.checked);
  $('#pAjoutHeure').onclick = () => {
    const libre = ['21:00', '12:00', '18:00', '06:00', '09:00', '15:00'].find(h => !etat.heures.includes(h));
    if (!libre) return toast('Tu as déjà beaucoup de rappels');
    etat.heures = [...etat.heures, libre].sort(); sauver(); afficherParam();
  };
  $('#pTestNotif').onclick = async () => {
    if (NATIF) {
      if (!(await permissionNatif())) return toast('Autorise les notifications de Parolia dans les réglages du téléphone');
      const v = versetDuJour(), o = optionsNotif(v);
      await NATIF.schedule({ notifications: [{ id: 9999, title: o.titre, body: o.body, largeBody: o.body, ...canalNatif('verset'), extra: { type: 'lire' } }] });
      return toast('Notification envoyée 🔔');
    }
    if (!('Notification' in window)) return majEtatNotif();
    if (Notification.permission !== 'granted') { await activerNotif(true); if (Notification.permission !== 'granted') return; }
    await notifier(); toast('Notification envoyée 🔔');
  };
  $('#pTaille').oninput = e => { etat.taille = +e.target.value; document.documentElement.style.setProperty('--taille', etat.taille + 'px'); };
  $('#pTaille').onchange = sauver;
  $('#pInterligne').value = etat.interligne || 1.8;
  $('#pInterligne').oninput = e => { etat.interligne = +e.target.value; appliquerLecture(); };
  $('#pInterligne').onchange = sauver;
  $('#pWidget').classList.toggle('cache', !EST_APPLI);
  $('#pWidget').onclick = ajouterWidget;
  $('#pVoixIA').checked = etat.voixIA !== false;
  $('#pVoixIA').onchange = e => { etat.voixIA = e.target.checked; sauver(); };
  $('#pPure').checked = !!etat.pure;
  $('#pPure').onchange = e => { etat.pure = e.target.checked; sauver(); appliquerLecture(); };
  $('#lireAide').onclick = () => ETUDE.comprendre(V.b, V.c);
  $('#fPlusActions').onclick = () => $('#feuille').classList.add('tout');
  $('#fNote').onclick = () => noteVerset(versetFeuille);
  $('#fComparer').onclick = () => comparerVerset(versetFeuille);
  $('#pRevoirTour').onclick = () => presentation(() => {});
  $('#pInstaller').onclick = async () => { if (invite) { invite.prompt(); await invite.userChoice; invite = null; $('#pInstaller').classList.add('cache'); } };
  $('#pGuideInst').onclick = () => guideInstallation();
  if (EST_APPLI) $('#pGuideInst').classList.add('cache');
  $('#pLangue').onclick = $('#bvLangue').onclick = choisirLangue; majLangue();
  $('#pHorsLigne').onclick = ouvrirHorsLigne;
  $('#pSauvegarde').onclick = sauvegarder;
  $('#pRestaurer').onchange = restaurer;
  $('#pSupprimerCompte').onclick = () => { location.href = 'supprimer-compte.html'; };
  $('#pDeconnexion').onclick = () => {
    if (!confirm('Se déconnecter de Parolia sur cet appareil ?')) return;
    try { window.google && google.accounts && google.accounts.id.disableAutoSelect(); if (pontSait('googleSortir')) PONT.googleSortir().catch(() => {}); } catch (e) {}
    etat.email = ''; etat.prenom = ''; etat.photo = ''; delete etat.photoPublique; etat.photoAEnvoyer = etat.photoARetirer = false; sauver();
    toast('Tu es déconnecté 👋'); Promise.race([PRIVE.sortir(), new Promise(ok => setTimeout(ok, 3000))]).then(() => setTimeout(() => location.reload(), 700));
  };
  $('#pEffacer').onclick = async () => { if (confirm('Effacer ton prénom, ta progression, tes favoris et tes réglages ?')) { await Promise.race([Promise.all([PORTRAITS.retirer(), PRIVE.sortir()]), new Promise(ok => setTimeout(ok, 4000))]); localStorage.removeItem(CLE); caches.delete('lumi-config'); location.reload(); } };

  verifierRappels(); setInterval(verifierRappels, 60 * 1000);
  verifierAlarmes(); setInterval(verifierAlarmes, 15 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && $('#v-accueil').classList.contains('active') && !$('#coquille').classList.contains('cache')) afficherAccueil(); });
}
demarrer();


/* ================= Ouverture =================
   Deux vidéos (téléphone debout / écran couché) où les éléments arrivent
   de partout et forment le logo. Le titre et les versets sont du vrai
   texte ; à la fin, le logo s'envole vers sa place et l'application
   s'assemble (assemblerApp). */
const VERSETS_DEBUT = [
  ["L'Éternel est mon berger : je ne manquerai de rien.", 'Psaume 23:1'],
  ['Je suis le chemin, la vérité, et la vie.', 'Jean 14:6'],
  ['Je suis la lumière du monde.', 'Jean 8:12'],
  ['Ne crains rien, car je suis avec toi.', 'Ésaïe 41:10'],
  ['Je puis tout par celui qui me fortifie.', 'Philippiens 4:13'],
  ["L'Éternel est ma lumière et mon salut.", 'Psaume 27:1'],
  ['Voici, je fais toutes choses nouvelles.', 'Apocalypse 21:5'],
  ['Vous êtes la lumière du monde.', 'Matthieu 5:14'],
  ['Je vous laisse la paix, je vous donne ma paix.', 'Jean 14:27'],
  ['Lève-toi, sois éclairée, car ta lumière arrive.', 'Ésaïe 60:1']
];
// Place du logo sur la dernière image de chaque vidéo (en pixels de la vidéo)
const LOGO_DEBUT = { h: { w: 720, h: 1280, x: 364, y: 645, t: 476 }, l: { w: 1280, h: 720, x: 640, y: 360, t: 373 } };
const mouvementReduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function generique(intro, fin) {
  const vid = $('#introVideo'), logo = $('#introLogo'), sens = vid.dataset.sens, L = LOGO_DEBUT[sens];
  // le logo et le titre suivent la vidéo, qui remplit l'écran (object-fit: cover)
  const placer = () => {
    const W = innerWidth, H = innerHeight, e = Math.max(W / L.w, H / L.h), t = L.t * e;
    const cx = W / 2 + (L.x - L.w / 2) * e, cy = H / 2 + (L.y - L.h / 2) * e;
    Object.assign(logo.style, { width: t + 'px', height: t + 'px', left: cx - t / 2 + 'px', top: cy - t / 2 + 'px' });
    intro.style.setProperty('--bas', Math.min(cy + t / 2, H * .82) + 'px');
  };
  placer(); addEventListener('resize', placer);

  const hasard = n => ((Math.random() - .5) * n).toFixed(0);
  $('#introTitre').innerHTML = [...'PAROLIA'].map((l, i) => `<span style="--i:${i};--x:${hasard(innerWidth)}px;--y:${hasard(innerHeight)}px;--r:${hasard(240)}deg">${l}</span>`).join('');
  const [texte, ref] = VERSETS_DEBUT[Math.floor(Math.random() * VERSETS_DEBUT.length)];
  $('#introVerset').innerHTML = `<span>«\u00a0${texte}\u00a0»</span><cite>${ref}</cite>`;
  const voix = $('#introVoix');
  const dire = (cote, t, r) => {
    voix.className = 'db-voix ' + cote;
    voix.innerHTML = t.split(' ').map((m, i) => `<span style="--i:${i};--x:${hasard(160)}px;--y:${hasard(90)}px">${m}</span>`).join(' ') + `<cite style="--i:${t.split(' ').length}">${r}</cite>`;
  };
  const taire = () => voix.classList.add('part');

  // ---------- son (déjà mixé) : part tout seul si l'appareil le permet, sinon au premier toucher ----------
  const AC = window.AudioContext || window.webkitAudioContext, ctx = AC ? new AC() : null;
  let volume = null, son = null, joue = false;
  if (ctx) fetch(`audio/debut_${sens}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ctx.decodeAudioData(b)).then(b => { son = b; lancerSon(); }).catch(() => {});
  const lancerSon = () => {
    if (joue || !son || !lancee || vid.paused || ctx.state !== 'running' || vid.currentTime >= son.duration - .3) return;
    joue = true; volume = ctx.createGain(); volume.connect(ctx.destination);
    const s = ctx.createBufferSource(); s.buffer = son; s.connect(volume); s.start(0, vid.currentTime);
  };
  intro.addEventListener('pointerdown', () => ctx && ctx.resume().then(lancerSon).catch(() => {}));

  // ---------- déroulé, calé sur l'image réellement affichée ----------
  const couche = sens === 'l'; // écran couché : les coins bleus passent plus tôt sur le verset
  const etapes = [
    [.15, () => dire('haut', 'Au commencement était la Parole…', 'Jean 1:1')],
    [couche ? 1.8 : 2.2, taire],
    [couche ? 2 : 2.45, () => dire('cote', 'Ta parole est une lampe à mes pieds.', 'Psaume 119:105')],
    [couche ? 3.35 : 4, taire],
    [4.35, () => intro.classList.add('titre')],
    [5.1, () => intro.classList.add('logo')]
  ];
  let lancee = false, finie = false;
  const terminer = delai => {
    if (finie) return; finie = true; taire(); intro.classList.add('titre', 'logo');
    setTimeout(fin, delai);
  };
  const suivre = () => {
    if (!intro.isConnected || intro.classList.contains('fin') || finie) return;
    while (etapes.length && vid.currentTime >= etapes[0][0]) etapes.shift()[1]();
    if (vid.ended) return terminer(2200);
    requestAnimationFrame(suivre);
  };
  const partir = () => {
    if (lancee || finie) return; lancee = true;
    intro.classList.add('joue'); lancerSon(); requestAnimationFrame(suivre);
    setTimeout(() => terminer(1200), 12000); // réseau qui coupe au milieu
  };
  // hors ligne, vidéo bloquée ou réseau trop lent : le logo et le titre seuls
  const secours = () => { if (lancee || finie) return; vid.pause(); vid.remove(); terminer(3000); };
  if (mouvementReduit()) secours();
  else {
    vid.addEventListener('playing', partir, { once: true });
    vid.addEventListener('error', secours, { once: true });
    vid.lastElementChild?.addEventListener('error', secours, { once: true });
    if (vid.error || vid.networkState === 3) secours(); else vid.play().catch(() => setTimeout(secours, 300));
    setTimeout(secours, 5000);
  }
  const couper = new MutationObserver(() => {
    if (!intro.classList.contains('fin')) return; couper.disconnect();
    removeEventListener('resize', placer); vid.pause();
    if (volume) volume.gain.setTargetAtTime(0, ctx.currentTime, .3);
    if (ctx) setTimeout(() => ctx.close().catch(() => {}), 1800);
  });
  couper.observe(intro, { attributes: true, attributeFilter: ['class'] });
}

// Les vrais éléments de l'accueil arrivent de partout et prennent leur place.
function assemblerApp(intro) {
  if (mouvementReduit() || !Element.prototype.animate || !CSS.supports('translate', '1px')) return;
  const W = innerWidth, H = innerHeight, coquille = $('#coquille');
  const visible = e => { const r = e.getBoundingClientRect(); return r.width && r.top < H && r.bottom > 0; };
  // 1. le logo de l'ouverture s'envole jusqu'à sa place dans l'application
  const logo = $('#introLogo'), cible = [...document.querySelectorAll('.menu-logo,.hero-logo')].find(visible);
  if (intro.classList.contains('logo')) {
    intro.classList.add('vole');
    const a = logo.getBoundingClientRect(), b = cible ? cible.getBoundingClientRect() : { left: W / 2 - 20, top: H * .3, width: 40 };
    logo.animate([{ transform: 'none' }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})`, opacity: cible ? 1 : 0 }], { duration: 800, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
    if (cible) cible.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 780 });
  }
  // 2. le reste arrive de tous les côtés
  coquille.classList.add('assemble');
  const venir = (e, loin, delai) => {
    const r = e.getBoundingClientRect(), angle = Math.atan2(r.top + r.height / 2 - H / 2, r.left + r.width / 2 - W / 2) + (Math.random() - .5) * 1.4;
    const d = Math.max(W, H) * loin;
    e.animate([
      { translate: `${Math.cos(angle) * d}px ${Math.sin(angle) * d}px`, rotate: `${(Math.random() - .5) * 70}deg`, scale: .4, opacity: 0 },
      { opacity: 1, offset: .45 },
      { translate: '0px 0px', rotate: '0deg', scale: 1, opacity: 1 }
    ], { duration: 950, delay: delai, easing: 'cubic-bezier(.18,1.12,.32,1)', fill: 'backwards' });
  };
  [...document.querySelectorAll('#v-accueil > *')].filter(visible).forEach((e, i) => venir(e, .75, 60 + i * 90));
  document.querySelectorAll('.compteur,.haut-droite > *').forEach((e, i) => venir(e, .6, 250 + i * 55));
  $('#menu').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 350, fill: 'backwards' });
  document.querySelectorAll('.menu-liens button').forEach((e, i) => venir(e, .6, 300 + i * 55));
  setTimeout(() => coquille.classList.remove('assemble'), 2000);
}

/* ================= Quiz biblique ================= */
const THEMES = [
  { id: 'mix', nom: 'Grand mélange', scene: '🎲✨📖', g: 3 },
  { id: 'at', nom: 'Ancien Testament', scene: '🚢🌈🦁', g: 11 },
  { id: 'nt', nom: 'Nouveau Testament', scene: '⭐🍞🌊', g: 23 },
  { id: 'perso', nom: 'Personnages', scene: '👑🧔🏽👩🏽', g: 37 },
  { id: 'vers', nom: 'Versets à compléter', scene: '📖✍️💡', g: 41 },
];
const Z = { qs: [], i: 0, score: 0, combo: 0, bonnes: 0, theme: 'mix', niveau: 1, minuteur: null, reste: 20, fini: true, joker5050: true, jokerPlus: true, repondu: false };
let QUIZ = null;
const melanger = a => { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
function sonQuiz(type) {
  try { audioPret(); } catch (e) { return; }
  const t0 = A.ctx.currentTime, notes = type === 'bon' ? [659.25, 830.6, 987.8, 1318.5] : type === 'fin' ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : type === 'tic' ? [880] : [196, 155.6];
  notes.forEach((f, k) => {
    const o = A.ctx.createOscillator(), g = A.ctx.createGain(); o.type = type === 'faux' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
    const t = t0 + k * (type === 'faux' ? .16 : .08), d = type === 'tic' ? .08 : type === 'faux' ? .3 : .35;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(type === 'faux' ? .08 : type === 'tic' ? .05 : .16, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(A.maitre); if (type !== 'faux') g.connect(A.reverb); o.start(t); o.stop(t + d + .05);
  });
}
async function chargerQuiz() { if (!QUIZ) QUIZ = await fetch('data/quiz.json').then(r => r.json()); return QUIZ; }
function afficherQuiz() {
  arreterQuiz();
  ['#quizJeu', '#quizFin'].forEach(s => $(s).classList.add('cache')); $('#quizAccueil').classList.remove('cache');
  const q = etat.quiz, taux = q.total ? Math.round(q.bonnes / q.total * 100) : 0;
  $('#quizStats').replaceChildren(
    el('div', { class: 'qs-tuile' }, el('b', {}, String(niveauActuel())), el('span', {}, 'Niveau')),
    el('div', { class: 'qs-tuile' }, el('b', {}, String(Object.values(q.etoiles).reduce((a, b) => a + b, 0) + Object.values(q.niv || {}).reduce((a, b) => a + b, 0))), el('span', {}, 'Étoiles ⭐')),
    el('div', { class: 'qs-tuile' }, el('b', {}, taux + ' %'), el('span', {}, 'Bonnes réponses')));
  afficherChemin();
  $('#quizThemes').replaceChildren(...THEMES.map((t, i) => {
    const et = [1, 2, 3].map(n => q.etoiles[`${t.id}-${n}`] || 0).reduce((a, b) => Math.max(a, b), 0);
    return el('button', { class: 'quiz-theme', style: `background-image:linear-gradient(180deg,rgba(17,12,36,.05),rgba(17,12,36,.85)),${urlPaysage(t.g)};animation-delay:${i * .06}s`, onclick: () => lancerQuiz(t.id) },
      el('span', { class: 'qt-scene' }, t.scene), el('b', {}, t.nom), el('small', {}, '★'.repeat(et) + '☆'.repeat(3 - et)));
  }));
}
// La banque de questions est en français : dans les autres langues, les questions viennent du texte de la Bible
async function quizLangue(theme) {
  const [de, a] = theme === 'at' ? [1, 39] : theme === 'nt' ? [40, 66] : [1, 66], qs = [];
  for (let k = 0; k < 24 && qs.length < 10; k++) {
    const b = de + Math.floor(Math.random() * (a - de + 1));
    try { qs.push(...melanger(await questionsVerset(b, 3, Z.niveau)).slice(0, 2)); } catch (e) {}
  }
  return qs.slice(0, 10).map(q => ({ n: Z.niveau, th: theme, ...q }));
}
async function lancerQuiz(theme) {
  const essai = Z.essai = (Z.essai || 0) + 1;
  try { await chargerQuiz(); } catch (e) { toast(ERREURS_COM.reseau); return; }
  Z.theme = theme;
  let pool = QUIZ.filter(q => (theme === 'mix' || q.th === theme));
  const exact = pool.filter(q => q.n === Z.niveau), autres = pool.filter(q => q.n !== Z.niveau && Math.abs(q.n - Z.niveau) <= 1);
  Z.qs = [...melanger(exact), ...melanger(autres)].slice(0, 10); melanger(Z.qs);
  if (langueChoisie() !== 'fr') { const l = await quizLangue(theme); if (l.length >= 5) Z.qs = l; }
  if (Z.essai !== essai) return; // la personne a quitté pendant la préparation
  Z.mode = 'theme';
  Object.assign(Z, { i: 0, score: 0, combo: 0, bonnes: 0, fini: false, joker5050: true, jokerPlus: true });
  $('#quizAccueil').classList.add('cache'); $('#quizFin').classList.add('cache'); $('#quizJeu').classList.remove('cache');
  $('#qjBarres').replaceChildren(...Z.qs.map(() => el('i')));
  $('#qjScore').textContent = '0'; $('#qjCombo').textContent = '';
  $('#qj5050').disabled = false; $('#qjPlus').disabled = false;
  window.scrollTo(0, 0); questionQuiz();
}
// Temps pour répondre selon la longueur à lire :
// 12 s + environ 0,5 s par mot (question + réponses).
function tempsQuestion(q) {
  const mots = t => (t || '').split(/\s+/)
    .filter(Boolean).length;
  const n = mots(q.q) + q.r.reduce((a, r) => a + mots(r), 0);
  let t = 12 + n * 0.5;
  if ((q.n || 1) === 1) t *= 1.2; // enfants
  return Math.max(20, Math.min(75, Math.round(t / 5) * 5));
}
// Intl.Segmenter manque sur certains navigateurs
const lettres = t => window.Intl && Intl.Segmenter ? [...new Intl.Segmenter().segment(t)].map(x => x.segment) : [...t].filter(c => !/[\uFE0F\u200D]/.test(c));
function questionQuiz() {
  const q = Z.qs[Z.i]; Z.repondu = false; Z.reste = tempsQuestion(q); Z.duree = Z.reste;
  $('#qjExplic').classList.add('cache');
  $('#qjNum').textContent = `Question ${Z.i + 1} / ${Z.qs.length} · ${Z.mode === 'niveau' ? `Niveau ${Z.lvl} · ${livre(livreDuNiveau(Z.lvl)).name}` : (THEMES.find(t => t.id === q.th) || THEMES[0]).nom}`;
  const scene = $('#qjScene');
  scene.style.backgroundImage = urlPaysage(q.q.length * 7 + Z.i);
  scene.classList.remove('illus');
  if (Z.mode === 'niveau' && aIllus(Z.lvl)) {
    scene.style.backgroundImage = `url(${sceneLivre(Z.lvl)})`;
    scene.classList.add('illus');
    scene.replaceChildren();
  } else if (Z.mode === 'niveau') {
    scene.classList.remove('illus');
    scene.replaceChildren(el('div', { class: 'qj-livre' }, el('i', { class: 'niv-halo' }), el('img', { src: imgLivre(Z.lvl), alt: '' })));
  } else scene.replaceChildren(q.video && !q.s ? el('video', { src: q.video, autoplay: '', muted: '', loop: '', playsinline: '' }) :
    el('div', { class: 'qj-emojis' }, ...lettres(q.s || '📖✨').map((s, k) => el('span', { style: `--k:${k}` }, s))));
  const h = $('#qjQuestion'); h.textContent = q.q; h.classList.remove('entre'); void h.offsetWidth; h.classList.add('entre');
  const bonne = q.r[0], opts = melanger([...q.r]);
  $('#qjReponses').replaceChildren(...opts.map((r, k) => el('button', { class: 'qj-rep', style: `animation-delay:${.1 + k * .07}s`, 'data-bonne': r === bonne ? '1' : '', onclick: e => repondre(e.currentTarget) },
    el('span', { class: 'qj-lettre' }, 'ABCD'[k]), el('span', {}, r))));
  majChrono(); clearInterval(Z.minuteur);
  Z.minuteur = setInterval(() => { Z.reste--; majChrono(); if (Z.reste <= 5 && Z.reste > 0) sonQuiz('tic'); if (Z.reste <= 0) repondre(null); }, 1000);
}
function majChrono() {
  const c = 2 * Math.PI * 19, f = Math.max(0, Z.reste / Z.duree);
  const arc = $('#qjArc'); arc.style.strokeDasharray = c; arc.style.strokeDashoffset = c * (1 - f);
  arc.style.stroke = f > .5 ? '#46d28c' : f > .25 ? '#ffc24a' : '#ff5c6c';
  $('#qjTemps').textContent = Math.max(0, Z.reste); $('#qjTemps').classList.toggle('urgent', Z.reste <= 5);
}
function repondre(btn) {
  if (Z.repondu) return; Z.repondu = true; clearInterval(Z.minuteur);
  const q = Z.qs[Z.i], boutons = [...document.querySelectorAll('.qj-rep')], bonneBtn = boutons.find(b => b.dataset.bonne);
  const juste = btn && btn.dataset.bonne;
  boutons.forEach(b => b.disabled = true);
  const barre = $('#qjBarres').children[Z.i];
  if (juste) {
    Z.combo++; Z.bonnes++;
    const pts = 100 + Z.reste * 5 + (Z.combo > 1 ? (Z.combo - 1) * 20 : 0); Z.score += pts;
    btn.classList.add('juste'); barre.classList.add('ok'); sonQuiz('bon'); vibrer(15);
    const r = btn.getBoundingClientRect();
    const f = el('div', { class: 'qj-points', style: `left:${r.left + r.width / 2}px;top:${r.top}px` }, `+${pts}`); document.body.append(f); setTimeout(() => f.remove(), 1200);
    if (Z.combo >= 3) fete();
    compter($('#qjScore'), Z.score);
  } else {
    Z.combo = 0; if (btn) btn.classList.add('faux'); barre.classList.add('ko'); sonQuiz('faux'); vibrer([40, 60, 40]);
    $('.qj-carte').classList.add('secoue'); setTimeout(() => $('.qj-carte').classList.remove('secoue'), 500);
  }
  bonneBtn.classList.add('juste');
  $('#qjCombo').textContent = Z.combo >= 2 ? `🔥 x${Z.combo}` : '';
  $('#qjCombo').classList.remove('pop'); void $('#qjCombo').offsetWidth; $('#qjCombo').classList.add('pop');
  $('#qjExplicTxt').replaceChildren(el('b', {}, juste ? '✅ Bravo !' : btn ? '❌ Pas tout à fait…' : '⏰ Temps écoulé !'), ` ${q.x} `, el('i', {}, q.ref));
  $('#qjExplic').classList.remove('cache');
  setTimeout(() => $('#qjExplic').scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 250);
  $('#qjSuivant').textContent = Z.i + 1 < Z.qs.length ? 'Suivant ▶' : 'Voir mon score 🏆';
}
function finQuiz() {
  faitEtape('quiz');
  Z.fini = true; clearInterval(Z.minuteur);
  if (Z.mode === 'niveau') return finNiveau();
  $('#qfSuivant').classList.add('cache'); $('#qfRejouer').textContent = 'Rejouer';
  const n = Z.qs.length, taux = Z.bonnes / n, et = taux >= .9 ? 3 : taux >= .6 ? 2 : taux >= .3 ? 1 : 0;
  const q = etat.quiz, cle = `${Z.theme}-${Z.niveau}`, record = Z.score > q.record;
  noterJour('quiz'); q.parties++; q.bonnes += Z.bonnes; q.total += n; q.etoiles[cle] = Math.max(q.etoiles[cle] || 0, et); if (record) q.record = Z.score; sauver();
  $('#quizJeu').classList.add('cache'); $('#quizFin').classList.remove('cache'); window.scrollTo(0, 0);
  const etoiles = [...$('#qfEtoiles').children]; etoiles.forEach((e, k) => { e.className = ''; if (k < et) setTimeout(() => { e.className = 'on'; sonQuiz('tic'); vibrer(12); }, 500 + k * 380); });
  $('#qfTitre').textContent = record ? '🎉 Nouveau record !' : ['Courage, continue !', 'Pas mal !', 'Très bien !', 'Excellent !'][et];
  $('#qfScore').textContent = '0'; setTimeout(() => compter($('#qfScore'), Z.score), 300);
  $('#qfDetail').textContent = `${Z.bonnes} bonne${Z.bonnes > 1 ? 's' : ''} réponse${Z.bonnes > 1 ? 's' : ''} sur ${n}`;
  sonQuiz('fin'); if (et >= 2 || record) setTimeout(fete, 600);
}
function arreterQuiz() { Z.essai = (Z.essai || 0) + 1; clearInterval(Z.minuteur); Z.fini = true; }
function brancherQuiz() {
  document.querySelectorAll('#quizNiveaux button').forEach(b => b.onclick = () => { Z.niveau = +b.dataset.n; document.querySelectorAll('#quizNiveaux button').forEach(x => x.classList.toggle('on', x === b)); vibrer(8); });
  $('#qjQuitter').onclick = () => { arreterQuiz(); afficherQuiz(); };
  $('#qjSuivant').onclick = () => { Z.i++; if (Z.i < Z.qs.length) questionQuiz(); else finQuiz(); };
  $('#qj5050').onclick = e => { if (Z.repondu || !Z.joker5050) return; Z.joker5050 = false; e.currentTarget.disabled = true;
    melanger([...document.querySelectorAll('.qj-rep')].filter(b => !b.dataset.bonne)).slice(0, 2).forEach(b => { b.disabled = true; b.classList.add('efface'); }); };
  $('#qjPlus').onclick = e => { if (Z.repondu || !Z.jokerPlus) return; Z.jokerPlus = false; e.currentTarget.disabled = true; Z.reste += 10; Z.duree = Math.max(Z.duree, Z.reste); majChrono(); };
  $('#qfRejouer').onclick = () => Z.mode === 'niveau' ? lancerNiveau(Z.lvl) : lancerQuiz(Z.theme);
  $('#qfSuivant').onclick = () => lancerNiveau(Z.lvl + 1);
  $('#nivJouer').onclick = () => lancerNiveau(niveauActuel());
  $('#nivPlus').onclick = () => { Z.vus += 20; afficherChemin(); };
  $('#qfThemes').onclick = afficherQuiz;
  $('#qfPartager').onclick = () => partagerTexte(Z.mode === 'niveau' ? `🏆 J'ai réussi le niveau ${Z.lvl} du Quiz biblique de Parolia (${livre(livreDuNiveau(Z.lvl)).name}) ! Tu peux me rattraper ?\n${LIEN_APP}` : `🏆 J'ai fait ${Z.score} points au Quiz biblique de Parolia (${Z.bonnes}/${Z.qs.length} bonnes réponses) ! Tu peux me battre ?\n${LIEN_APP}`);
}

/* ================= Quiz : niveaux illimités ================= */
// Niveau n → un livre de la Bible (Genèse → Apocalypse), puis on recommence en plus difficile.
Z.vus = 20; Z.lvl = 1; Z.mode = 'theme';
const livreDuNiveau = n => ((n - 1) % 66) + 1;
const tourDuNiveau = n => Math.floor((n - 1) / 66) + 1;
const difficulte = n => Math.min(3, tourDuNiveau(n));
const niveauActuel = () => { const niv = etat.quiz.niv || {}; let n = 1; while (niv[n]) n++; return n; };
const COULEURS_NIV = [['#ffb347', '#ff7a59'], ['#46d28c', '#2b9f6b'], ['#7ea6ff', '#5b2ee8'], ['#ff5c8a', '#d64fd0'], ['#0fb9b1', '#2b6cf6'], ['#ffc24a', '#e08a1e']];
function afficherChemin() {
  const niv = etat.quiz.niv || {}, act = niveauActuel(), max = Math.max(act + 8, Z.vus);
  $('#nivTitre').textContent = `Niveau ${act}`;
  $('#nivImg').src = imgLivre(act);
  const tete = document.querySelector('.niv-tete');
  tete.classList.toggle('illus', aIllus(act));
  tete.style.setProperty('--scene', aIllus(act) ? `url(${sceneLivre(act)})` : 'none');
  $('#nivSous').textContent = `${livre(livreDuNiveau(act)).name || ''} · ${['', 'Facile 🌱', 'Moyen 🔥', 'Expert 👑'][difficulte(act)]}${tourDuNiveau(act) > 1 ? ` · Tour ${tourDuNiveau(act)}` : ''}`;
  const ch = $('#nivChemin'); ch.replaceChildren();
  for (let n = 1; n <= max; n++) {
    if ((n - 1) % 66 === 0) ch.append(el('div', { class: 'niv-palier' }, tourDuNiveau(n) === 1 ? '📖 Tour 1 · De la Genèse à l\'Apocalypse' : `🔥 Tour ${tourDuNiveau(n)} · encore plus difficile`));
    const x = Math.round(Math.sin(n * 0.9) * 70), c = COULEURS_NIV[n % COULEURS_NIV.length];
    if (n > 1 && (n - 1) % 66 !== 0) ch.append(el('div', { class: 'niv-trait', style: `--x:${Math.round((x + Math.sin((n - 1) * 0.9) * 70) / 2)}` }));
    const verrou = n > act, et = niv[n] || 0;
    ch.append(el('div', { class: `niv-noeud${verrou ? ' verrou' : ''}${n === act ? ' actuel' : ''}`, style: `--x:${x};--c1:${c[0]};--c2:${c[1]};animation-delay:${Math.min(n, 12) * .03}s` },
      el('button', { class: 'niv-rond', 'aria-label': `Niveau ${n}`, onclick: () => verrou ? (toast('Termine d\'abord les niveaux précédents 🔒'), vibrer(20)) : lancerNiveau(n) },
        aIllus(n) ? el('img', { class: 'niv-photo', src: rondLivre(n), alt: '', loading: 'lazy' }) : el('img', { class: 'niv-img', src: imgLivre(n), alt: '', loading: 'lazy' }),
        el('span', { class: 'niv-num' }, verrou ? '🔒' : String(n))),
      el('div', { class: 'niv-etoiles' }, et ? '★'.repeat(et) + '☆'.repeat(3 - et) : ''),
      el('div', { class: 'niv-livre' }, livre(livreDuNiveau(n)).name || '')));
  }
  setTimeout(() => { const a = ch.querySelector('.actuel'); if (a && $('#v-quiz').classList.contains('active') && !$('#quizAccueil').classList.contains('cache')) a.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 400);
}
// Illustrations peintes (envoyées par Barack) : livres qui en ont une
// Les 66 livres ont leur illustration peinte
const ILLUS = new Set(Array.from({ length: 66 }, (_, i) => i + 1));
const nn = n => String(livreDuNiveau(n)).padStart(2, '0');
const aIllus = n => ILLUS.has(livreDuNiveau(n));
const imgLivre = n => `img/livres/${nn(n)}.webp`;
const rondLivre = n => aIllus(n) ? `img/ronds/${nn(n)}.webp` : imgLivre(n);
const sceneLivre = n => `img/scenes/${nn(n)}.webp`;
const nomLivre = s => (s || '').replace(/\s*\d+[:.]\d+.*$/, '').trim().toLowerCase();
async function questionsVerset(b, nb, d = 1) {
  // Questions toujours justes, tirées du texte de la Bible : « complète le verset » et « de quel livre ? »
  const chap = await livreLangue(b), L = livre(b), res = [];
  // thaï, chinois, japonais… : pas d'espace entre les mots, on ne demande que le livre ou le chapitre
  const colle = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u3040-\u30ff\u4e00-\u9fff]/.test((chap[0] || []).join(' '));
  const mots = t => t.replace(/[«»“”"(),;:!?.]/g, ' ').split(/\s+/).filter(m => m.length >= 5 && !/^[A-ZÀ-Ý]/.test(m) && !/['’]/.test(m));
  for (let essai = 0; essai < 60 && res.length < nb; essai++) {
    const c = Math.floor(Math.random() * chap.length), vs = chap[c] || [], v = Math.floor(Math.random() * vs.length), txt = vs[v];
    if (!txt || txt.length < (colle ? 14 : 40) || txt.length > 230) continue;
    const ref = `${L.name} ${c + 1}:${v + 1}`;
    // Niveaux plus durs : « dans quel chapitre ? »
    if (d >= 2 && chap.length >= 4 && res.length % 4 === 1) {
      const prox = melanger([-3, -2, -1, 1, 2, 3].map(k => c + 1 + k).filter(k => k >= 1 && k <= chap.length)).slice(0, 3);
      if (prox.length === 3) {
        res.push({ q: `Dans quel chapitre de ${L.name} trouve-t-on ce verset ? « ${txt} »`, r: [`Chapitre ${c + 1}`, ...prox.map(k => `Chapitre ${k}`)], ref, x: `C'est ${ref}.`, s: '📖🔎🧠' });
        continue;
      }
    }
    if (colle || res.length % 3 === 2) {
      // plus dur : des livres voisins (même partie de la Bible)
      const voisins = LIVRES.filter(x => x.n !== b && (d === 1 || Math.abs(x.n - b) <= 8));
      const autres = melanger(voisins).slice(0, 3).map(x => x.name);
      res.push({ q: `De quel livre vient ce verset ? « ${txt} »`, r: [L.name, ...autres], ref, x: `Ce verset se trouve dans le livre ${L.name}.`, s: '📖🔍❓' });
      continue;
    }
    const m = mots(txt); if (m.length < 2) continue;
    const bon = m[Math.floor(Math.random() * m.length)];
    const pool = [...new Set(mots(chap[Math.floor(Math.random() * chap.length)].join(' ') + ' ' + vs.join(' ')))].filter(w => w.toLowerCase() !== bon.toLowerCase());
    if (pool.length < 3) continue;
    const faux = melanger(pool).slice(0, 3);
    res.push({ q: `Complète le verset : « ${txt.replace(new RegExp(`(^|[^\\p{L}])${bon.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'u'), '$1_____')} »`, r: [bon, ...faux], ref, x: `« ${txt} »`, s: '✍️📖💡' });
  }
  return res;
}
async function questionsIA(n) {
  etat.quiz.ia = etat.quiz.ia || {};
  const cle = langueChoisie() === 'fr' ? n : `${langueChoisie()}-${n}`;
  if (etat.quiz.ia[cle]) return etat.quiz.ia[cle];
  if (!SERVEUR || !navigator.onLine) return [];
  const L = livre(livreDuNiveau(n)), d = difficulte(n);
  const nbChap = L.chapters || 0;
  const zone = nbChap > 6 ? (() => {
    const a = 1 + Math.floor(Math.random() * Math.max(1, nbChap - 5));
    return ` Concentre-toi surtout sur les chapitres ${a} à ${Math.min(nbChap, a + 5)}.`;
  })() : '';
  const consigne = `Crée 6 questions de quiz à choix multiples sur le livre biblique « ${L.name} » (Louis Segond), niveau ${['', 'facile, pour des enfants de 8 à 12 ans', 'moyen', 'difficile, pour ceux qui connaissent bien la Bible'][d]}.${zone} ` +
    `Va en profondeur, pas seulement les histoires connues : détails précis des chapitres, qui a dit quoi et à qui, pourquoi un événement arrive, ordre des événements, lieux, nombres, sens d'un enseignement et ce qu'il nous apprend aujourd'hui. ` +
    `Chaque question doit être vérifiable dans la Bible, sans piège, avec des mauvaises réponses crédibles. L'explication cite le passage et explique en 1 ou 2 phrases. ` +
    `Réponds UNIQUEMENT avec un tableau JSON, sans texte autour, au format : ` +
    `[{"q":"question","r":["bonne réponse","faux 1","faux 2","faux 3"],"ref":"Livre chapitre:verset","x":"explication","s":"3 emojis"}]`;
  const r = await Promise.race([serveur('ia', { email: etat.email, prenom: '', messages: [{ role: 'moi', text: consigne + consigneLangue() }] }), new Promise(ok => setTimeout(() => ok({ ok: false }), 15000))]);
  if (!r.ok) return [];
  try {
    const t = r.texte, a = JSON.parse(t.slice(t.indexOf('['), t.lastIndexOf(']') + 1));
    const ok = a.filter(q => q && typeof q.q === 'string' && Array.isArray(q.r) && q.r.length === 4 && q.r.every(x => typeof x === 'string' && x.trim()) && new Set(q.r).size === 4)
      .slice(0, 6).map(q => ({ q: q.q, r: q.r, ref: String(q.ref || L.name), x: String(q.x || ''), s: String(q.s || '📖✨🕊️').slice(0, 12) }));
    if (ok.length) { etat.quiz.ia[cle] = ok; const cles = Object.keys(etat.quiz.ia); if (cles.length > 40) delete etat.quiz.ia[cles[0]]; sauver(); }
    return ok;
  } catch (e) { return []; }
}
async function lancerNiveau(n) {
  if (n > niveauActuel()) return;
  Z.mode = 'niveau'; Z.lvl = n;
  $('#quizAccueil').classList.add('cache'); $('#quizFin').classList.add('cache'); $('#quizJeu').classList.remove('cache');
  $('#qjReponses').replaceChildren(); $('#qjExplic').classList.add('cache');
  $('#qjQuestion').textContent = ''; $('#qjNum').textContent = '';
  $('#qjScene').replaceChildren(el('div', { class: 'qj-chargement' }, el('div', { class: 'niv-colombe' }, '🕊️'), el('b', {}, `Niveau ${n}`), el('span', {}, `${livre(livreDuNiveau(n)).name} · je prépare tes questions…`)));
  window.scrollTo(0, 0);
  const essai = Z.essai = (Z.essai || 0) + 1;
  try { await preparerNiveau(n, essai); } catch (e) {
    if (Z.essai !== essai) return;
    afficherQuiz(); toast('Ce niveau a besoin d\'Internet la première fois. Vérifie ta connexion 📡');
  }
}
async function preparerNiveau(n, essai) {
  await chargerQuiz();
  const b = livreDuNiveau(n), d = difficulte(n);
  const banque = langueChoisie() !== 'fr' ? [] : melanger(QUIZ.filter(q => LIVRES.find(l => l.name.toLowerCase() === nomLivre(q.ref))?.n === b && Math.abs(q.n - d) <= 1)).slice(0, 2);
  const [ia, verset] = await Promise.all([questionsIA(n), questionsVerset(b, 10, d)]);
  if (Z.essai !== essai) return; // la personne a quitté pendant la préparation
  let qs = [...banque, ...melanger([...ia])].slice(0, 7);
  qs = [...qs, ...verset].slice(0, 10);
  Z.qs = melanger(qs).map(q => ({ n: d, ...q }));
  Object.assign(Z, { i: 0, score: 0, combo: 0, bonnes: 0, fini: false, joker5050: true, jokerPlus: true });
  $('#qjBarres').replaceChildren(...Z.qs.map(() => el('i')));
  $('#qjScore').textContent = '0'; $('#qjCombo').textContent = '';
  $('#qj5050').disabled = false; $('#qjPlus').disabled = false;
  questionQuiz();
}
function finNiveau() {
  faitEtape('quiz');
  const n = Z.qs.length, taux = Z.bonnes / n, et = taux >= .99 ? 3 : taux >= .8 ? 2 : taux >= .5 ? 1 : 0;
  const q = etat.quiz; q.niv = q.niv || {};
  const avant = niveauActuel();
  noterJour('quiz'); q.parties++; q.bonnes += Z.bonnes; q.total += n; if (Z.score > q.record) q.record = Z.score;
  if (et) q.niv[Z.lvl] = Math.max(q.niv[Z.lvl] || 0, et);
  sauver();
  $('#quizJeu').classList.add('cache'); $('#quizFin').classList.remove('cache'); window.scrollTo(0, 0);
  const etoiles = [...$('#qfEtoiles').children]; etoiles.forEach((e, k) => { e.className = ''; if (k < et) setTimeout(() => { e.className = 'on'; sonQuiz('tic'); vibrer(12); }, 500 + k * 380); });
  $('#qfTitre').textContent = et ? (niveauActuel() > avant ? `🎉 Niveau ${Z.lvl} réussi !` : `Niveau ${Z.lvl} : ${['', 'réussi', 'très bien', 'parfait !'][et]}`) : `Presque ! Il faut ${Math.ceil(n / 2)} bonnes réponses`;
  $('#qfScore').textContent = '0'; setTimeout(() => compter($('#qfScore'), Z.score), 300);
  $('#qfDetail').textContent = `${Z.bonnes} bonne${Z.bonnes > 1 ? 's' : ''} réponse${Z.bonnes > 1 ? 's' : ''} sur ${n}${et && niveauActuel() > avant ? ` · Niveau ${Z.lvl + 1} débloqué 🔓` : ''}`;
  $('#qfSuivant').classList.toggle('cache', !et);
  $('#qfRejouer').textContent = et ? 'Rejouer' : 'Réessayer';
  sonQuiz('fin'); if (et >= 2) setTimeout(fete, 600);
}

/* ================= Présentation des fonctions ================= */
function presentation(fin) {
  const t = $('#tour'), piste = $('#tourPiste'), slides = [...piste.children], pts = $('#tourPoints');
  let i = -1, auto = null, x0 = null;
  pts.replaceChildren(...slides.map(() => el('i')));
  t.classList.remove('cache');
  const etoiles = tourEtoiles(t);
  const aller = k => {
    i = Math.max(0, Math.min(slides.length - 1, k));
    piste.style.transform = `translateX(${-i * 100}%)`;
    slides.forEach((s, n) => s.classList.toggle('vu', n === i));
    [...pts.children].forEach((p, n) => p.classList.toggle('on', n === i));
    $('#tourSuivant').textContent = i === slides.length - 1 ? 'Commencer ✨' : 'Suivant';
    if (i === 2) animerSerie();
    vibrer(8); clearTimeout(auto); auto = setTimeout(() => { if (i < slides.length - 1) aller(i + 1); }, 4200);
  };
  const fermer = () => { clearTimeout(auto); etoiles.stop(); t.classList.add('cache'); fin(); };
  $('#tourSuivant').onclick = () => i === slides.length - 1 ? fermer() : aller(i + 1);
  $('#tourPasser').onclick = fermer;
  t.ontouchstart = e => x0 = e.touches[0].clientX;
  t.ontouchend = e => { if (x0 == null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 60) aller(i + (d < 0 ? 1 : -1)); x0 = null; };
  aller(0);
}
function animerSerie() {
  const b = $('#tsSerie'), jours = [...document.querySelectorAll('.ts-jours i')];
  jours.forEach(j => j.classList.remove('on')); b.textContent = '0';
  jours.forEach((j, k) => setTimeout(() => { j.classList.add('on'); b.textContent = String(k + 1); }, 600 + k * 260));
}
function tourEtoiles(t) {
  const cv = $('#tourCiel'), x = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2); let actif = true;
  const taille = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }; taille();
  const pts = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + .3, v: Math.random() * .0006 + .0002, p: Math.random() * 6 }));
  (function boucle(s) {
    if (!actif) return; x.clearRect(0, 0, cv.width, cv.height);
    for (const p of pts) { p.y -= p.v; if (p.y < 0) p.y = 1; x.globalAlpha = .3 + .7 * Math.abs(Math.sin(s / 700 + p.p)); x.fillStyle = '#ffe9b8'; x.beginPath(); x.arc(p.x * cv.width, p.y * cv.height, p.r * dpr, 0, 7); x.fill(); }
    requestAnimationFrame(boucle);
  })(0);
  return { stop: () => actif = false };
}

/* ================= Serveur Parolia (Google Apps Script) ================= */
// Adresse du serveur gratuit (Google Apps Script). Vide = cerveau IA pas encore branché.
// « Continuer avec Google » : identifiant client OAuth
// (console.cloud.google.com). Vide = bouton caché.
const GOOGLE_ID = '266244483161-5dtu41i14835p059n94ap377idj3p4ca.apps.googleusercontent.com';
function lireJeton(j) {
  const b = j.split('.')[1].replace(/-/g, '+')
    .replace(/_/g, '/');
  const t = atob(b);
  const o = Uint8Array.from(t, c => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(o));
}
// Une version de l'appli sans ce module ne sait pas ouvrir la connexion de Google
const pontSait = nom => !!PONT && !!(window.Capacitor.PluginHeaders || []).find(x => x.name === 'ParoliaPont')?.methods?.some(m => m.name === nom);
function connexionGoogle(etapes, entrerApp) {
  if (!GOOGLE_ID || (EST_APPLI ? !pontSait('google') : !navigator.onLine)) return; // il reste l'email
  const form = $('#bvForm');
  const montrerEmail = () => { form.classList.remove('cache'); $('#bvOu').classList.remove('cache'); $('#bvParEmail').classList.add('cache'); };
  $('#bvParEmail').onclick = () => { montrerEmail(); $(etat.prenom ? '#bvEmail' : '#bvPrenom').focus(); };
  const proposer = () => {
    $('#bvGoogleZone').classList.remove('cache');
    // la personne a peut-être déjà commencé à écrire
    if ($('#bvEmail').value || form.contains(document.activeElement)) montrerEmail(); else form.classList.add('cache');
  };
  const entrer = jeton => {
    let p;
    try { p = lireJeton(jeton); } catch (e) { return false; }
    if (!p.email) return false;
    etat.prenom = p.given_name || p.name || '';
    etat.email = p.email.toLowerCase();
    etat.photo = etat.photo || p.picture || '';
    sauver(); vibrer(20);
    serveur('inscription', { prenom: etat.prenom, email: etat.email, google: true, appareil: navigator.userAgent.slice(0, 80) });
    toast('Bienvenue ' + etat.prenom + ' ✓');
    if (etat.dejaVu) { $('#bienvenue').classList.add('cache'); entrerApp(); return true; }
    $('#bvE1').classList.add('cache'); $('#bvE2').classList.remove('cache'); etapes[1].classList.add('on');
    return true;
  };
  if (EST_APPLI) {
    const b = $('#bvGoogleAppli'); b.classList.remove('cache'); proposer();
    b.onclick = async () => {
      if (b.disabled) return; b.disabled = true;
      try {
        const nonce = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join('');
        const { jeton } = await PONT.google({ client: GOOGLE_ID, nonce });
        if (lireJeton(jeton).nonce !== nonce || !entrer(jeton)) throw new Error('jeton');
      } catch (e) {
        console.warn('Google', e && e.message);
        if (!e || e.message !== 'annule') { montrerEmail(); toast('Continuer avec ton email'); }
      }
      b.disabled = false;
    };
    return;
  }
  const sc = document.createElement('script');
  sc.src = 'https://accounts.google.com/gsi/client';
  sc.async = true;
  sc.onload = () => {
    const g = window.google && google.accounts;
    if (!g) return;
    // les comptes s'affichent dans la page, sans ouvrir d'onglet, quand Chrome sait le faire
    g.id.initialize({ client_id: GOOGLE_ID, callback: r => entrer(r.credential), use_fedcm_for_button: true });
    const zone = $('#bvGoogle');
    g.id.renderButton(zone, {
      theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', logo_alignment: 'center',
      locale: langueChoisie(), width: Math.min(360, $('#bvE1').clientWidth || innerWidth - 48)
    });
    proposer();
  };
  document.head.appendChild(sc);
}

// Voix : dictée + enregistrement (bouton 🎤)
// Les audios sont gardés dans le téléphone
// (IndexedDB « parolia-voix »).
let baseVoix = null;
function ouvrirVoix() {
  if (baseVoix) return baseVoix;
  baseVoix = new Promise((ok, ko) => {
    const r = indexedDB.open('parolia-voix', 1);
    r.onupgradeneeded = () =>
      r.result.createObjectStore('a');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
  return baseVoix;
}
async function voixOp(mode, cle, val) {
  const db = await ouvrirVoix();
  return new Promise((ok, ko) => {
    const t = db.transaction('a',
      mode === 'lire' ? 'readonly' : 'readwrite');
    const st = t.objectStore('a');
    const r = mode === 'lire' ? st.get(cle)
      : mode === 'suppr' ? st.delete(cle)
      : st.put(val, cle);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
}
const garderVoix = (cle, b) => voixOp('mettre', cle, b);
const lireVoix = cle => voixOp('lire', cle);
const effacerVoix = cle =>
  voixOp('suppr', cle).catch(() => {});
let lecteurVoix = null;
async function jouerVoix(cle, bouton) {
  if (lecteurVoix) {
    const ancien = lecteurVoix;
    lecteurVoix = null; ancien.a.pause();
    ancien.fin();
    if (ancien.cle === cle) return;
  }
  let b;
  try { b = await lireVoix(cle); } catch (e) {}
  if (!b) { toast('Audio introuvable'); return; }
  const url = URL.createObjectURL(b);
  const a = new Audio(url);
  const texte = bouton.innerHTML;
  const fin = () => {
    bouton.innerHTML = texte;
    bouton.classList.remove('on');
    URL.revokeObjectURL(url);
    if (lecteurVoix && lecteurVoix.a === a) {
      lecteurVoix = null;
    }
  };
  lecteurVoix = { a, cle, fin };
  a.onended = fin;
  bouton.textContent = '⏸ Pause';
  bouton.classList.add('on');
  a.play().catch(fin);
}
const duree = s => Math.floor(s / 60) + ':'
  + String(Math.round(s % 60)).padStart(2, '0');
// Vagues animées quand on ne peut pas lire le micro (Android + dictée)
function ondeFausse(cv) {
  let fin = false, energie = .25, dernier = 0;
  const niveaux = [];
  const coul = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#1f4fd1';
  const boucle = t => {
    if (fin) return;
    const r = window.devicePixelRatio || 1, W = cv.clientWidth * r, H = cv.clientHeight * r;
    if (cv.width !== W) { cv.width = W; cv.height = H; }
    if (t - dernier > 70) {
      dernier = t; energie = Math.max(.12, energie * .9);
      niveaux.push(Math.min(1, energie * (.4 + Math.random() * .9)));
    }
    const x = cv.getContext('2d'); x.clearRect(0, 0, W, H);
    const pas = 6 * r, n = Math.floor(W / pas);
    while (niveaux.length > n) niveaux.shift();
    x.fillStyle = coul;
    niveaux.forEach((v, i) => {
      const h = Math.max(3 * r, v * H * .95), px = W - (niveaux.length - i) * pas;
      x.globalAlpha = .45 + v * .55; x.fillRect(px, (H - h) / 2, 3.2 * r, h);
    });
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
  return { stop: () => { fin = true; }, pulse: () => { energie = 1; } };
}
// Petites vagues qui bougent avec la voix (comme WhatsApp)
function ondeVoix(flux, cv) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || !cv) return () => {};
  let ctx; try { ctx = new AC(); } catch (e) { return () => {}; }
  const an = ctx.createAnalyser(); an.fftSize = 512;
  ctx.createMediaStreamSource(flux).connect(an);
  const d = new Uint8Array(an.fftSize), niveaux = [];
  let fin = false, dernier = 0;
  const coul = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#1f4fd1';
  const boucle = t => {
    if (fin) return;
    const r = window.devicePixelRatio || 1, W = cv.clientWidth * r, H = cv.clientHeight * r;
    if (cv.width !== W) { cv.width = W; cv.height = H; }
    if (t - dernier > 55) {
      dernier = t; an.getByteTimeDomainData(d);
      let m = 0; for (const v of d) m = Math.max(m, Math.abs(v - 128));
      niveaux.push(Math.min(1, m / 70));
    }
    const x = cv.getContext('2d'); x.clearRect(0, 0, W, H);
    const pas = 6 * r, n = Math.floor(W / pas);
    while (niveaux.length > n) niveaux.shift();
    x.fillStyle = coul; x.lineCap = 'round';
    niveaux.forEach((v, i) => {
      const h = Math.max(3 * r, v * H * .95), px = W - (niveaux.length - i) * pas;
      x.globalAlpha = .45 + v * .55;
      x.beginPath(); x.roundRect ? x.roundRect(px, (H - h) / 2, 3.2 * r, h, 2 * r) : x.rect(px, (H - h) / 2, 3.2 * r, h); x.fill();
    });
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
  return () => { fin = true; ctx.close().catch(() => {}); };
}
async function demarrerEnreg(cv) {
  if (!navigator.mediaDevices
    || !window.MediaRecorder) return null;
  const flux = await navigator.mediaDevices
    .getUserMedia({ audio: true });
  const stopOnde = ondeVoix(flux, cv);
  const mr = new MediaRecorder(flux);
  const morceaux = [];
  const t0 = Date.now();
  mr.ondataavailable = e => {
    if (e.data.size) morceaux.push(e.data);
  };
  mr.start(500);
  return {
    arreter: () => new Promise(ok => {
      mr.onstop = () => {
        stopOnde();
        flux.getTracks().forEach(t => t.stop());
        ok({
          blob: new Blob(morceaux,
            { type: mr.mimeType || 'audio/webm' }),
          sec: (Date.now() - t0) / 1000
        });
      };
      try { mr.stop(); } catch (e) { mr.onstop(); }
    })
  };
}
// voixAttente[id du champ] = { blob, sec }
const voixAttente = {};
let dicteEnCours = null;
function dicter(champ, bouton, puce) {
  const R = window.SpeechRecognition
    || window.webkitSpeechRecognition;
  const peutEnreg = !!(navigator.mediaDevices
    && window.MediaRecorder);
  if (EST_APPLI) {
    bouton.onclick = async () => {
      if (!PONT) {
        champ.focus();
        toast('Touche le micro 🎤 de ton clavier pour parler');
        return;
      }
      vibrer(15); bouton.classList.add('ecoute');
      try {
        const { texte } = await PONT.dicter();
        if (texte) {
          champ.value = (champ.value.trim() + ' ' + texte).trim();
          champ.dispatchEvent(new Event('input'));
        }
      } catch (e) {
        champ.focus();
        toast('Dictée indisponible : utilise le micro 🎤 de ton clavier');
      }
      bouton.classList.remove('ecoute');
    };
    return;
  }
  if (!R && !peutEnreg) {
    bouton.classList.add('cache'); return;
  }
  const texteBouton = bouton.innerHTML;
  const long = bouton.id !== 'iaMicro';
  const majPuce = () => {
    const v = voixAttente[champ.id];
    if (!puce) return;
    puce.replaceChildren();
    puce.classList.toggle('cache', !v);
    if (!v) return;
    const url = URL.createObjectURL(v.blob);
    const a = el('audio', { src: url, controls: '' });
    puce.append(
      el('span', {}, '🎧 Ta voix · ' + duree(v.sec)),
      a,
      el('button', {
        type: 'button', 'aria-label': 'Retirer',
        onclick: () => {
          delete voixAttente[champ.id]; majPuce();
        }
      }, '✕'));
  };
  champ.addEventListener('voix', majPuce);
  bouton.onclick = async () => {
    if (dicteEnCours) {
      dicteEnCours.arreter(); return;
    }
    let actif = true, reco = null, enreg = null, faux = null;
    const avant = champ.value.trim();
    let base = avant ? avant + ' ' : '';
    let enCours = '';
    const ecrire = () => {
      champ.value = (base + enCours).trim();
      champ.dispatchEvent(new Event('input'));
    };
    const lancerReco = () => {
      if (!R || !actif) return;
      reco = new R();
      reco.lang = locale();
      reco.interimResults = true;
      reco.continuous = false;
      reco.onresult = e => {
        let fini = '', prov = '';
        for (const x of e.results) {
          if (x.isFinal) fini += x[0].transcript + ' ';
          else prov += x[0].transcript;
        }
        enCours = fini + prov;
        ecrire(); if (faux) faux.pulse();
      };
      reco.onerror = e => {
        if (enreg) return;
        if (e.error === 'not-allowed') toast('Autorise le micro pour Parolia');
        else if (e.error === 'network') toast('Pas de connexion internet.');
        else if (!/service-not-allowed|audio-capture|language-not-supported/.test(e.error)) return;
        else toast('Dictée indisponible : utilise le micro 🎤 de ton clavier');
        arreter();
      };
      reco.onend = () => {
        // Android s'arrête après un silence :
        // on relance tant qu'on écoute.
        base = (base + enCours).trim() + ' ';
        if (base === ' ') base = '';
        enCours = '';
        if (actif) setTimeout(lancerReco, 150);
      };
      try { reco.start(); } catch (e) {}
    };
    const arreter = async (garder = true) => {
      if (!actif) return;
      actif = false;
      try { reco && reco.stop(); } catch (e) {}
      bouton.classList.remove('ecoute');
      if (long) bouton.innerHTML = texteBouton;
      dicteEnCours = null;
      document.querySelectorAll('.micro-onde').forEach(o => o.remove());
      if (faux) faux.stop();
      if (enreg) {
        const v = await enreg.arreter();
        if (garder && v.blob.size > 1500 && v.sec > 0.8) {
          voixAttente[champ.id] = v;
          toast('Ta voix est enregistrée 🎧');
        }
        majPuce();
      }
    };
    dicteEnCours = { arreter };
    bouton.classList.add('ecoute');
    if (long) {
      bouton.textContent = '⏹ J\'écoute… touche pour arrêter';
    }
    vibrer(15);
    const onde = el('canvas', { class: 'micro-onde' + (long ? '' : ' ia') });
    if (long) bouton.after(onde); else $('#iaForm').prepend(onde);
    // Sur Android, la dictée et l'enregistrement ne peuvent pas
    // utiliser le micro en même temps : on garde la dictée (le texte)
    // et des vagues animées.
    // (même en « Version ordinateur » : on regarde l'écran tactile)
    const android = /android/i.test(navigator.userAgent) || navigator.maxTouchPoints > 0;
    if (R && android) { faux = ondeFausse(onde); lancerReco(); return; }
    try { enreg = await demarrerEnreg(onde); }
    catch (e) {
      if (!R) {
        toast('Autorise le micro pour Parolia');
        arreter(); return;
      }
    }
    lancerReco();
  };
}

// Icônes « réalistes » : l'émoji au début d'un
// bouton est remplacé par une icône vectorielle.
const ICONES = {
  '🔊': 'i-son', '📋': 'i-copier', '📤': 'i-partager',
  '🎬': 'i-video', '▶': 'i-play', '⏸': 'i-pause',
  '⏹': 'i-stop', '✕': 'i-x', '🗑': 'i-poubelle',
  '🎤': 'i-micro', '➤': 'i-envoyer', '📲': 'i-tel',
  '⬇': 'i-telecharger', '✂': 'i-ciseaux',
  '⏱': 'i-chrono', '🔔': 'i-cloche', '🎧': 'i-casque',
  '✍': 'i-plume', '🕯': 'i-bougie', '❤': 'i-coeur',
  '🖼': 'i-image', '📖': 'i-livre'
};
const RE_ICONE = new RegExp('^\\s*(' + Object.keys(ICONES)
  .join('|') + ')[\\uFE0F\\u{1F3FB}-\\u{1F3FF}]*(\\s+|$)', 'u');
const RE_FIN = new RegExp('\\s+(' + ['▶', '⬇', '➤']
  .join('|') + ')\\uFE0F?\\s*$', 'u');
function iconiser(b) {
  const w = document.createTreeWalker(b,
    NodeFilter.SHOW_TEXT);
  let t;
  while ((t = w.nextNode()) && !t.data.trim());
  if (!t) return;
  const m = t.data.match(RE_ICONE);
  if (m) {
    const ic = svgIc(ICONES[m[1]]);
    ic.classList.add('ic', 'ic-b');
    t.data = t.data.slice(m[0].length);
    t.parentNode.insertBefore(ic, t);
  }
  // « Suivant ▶ » : icône à la fin
  const f = t.data.match(RE_FIN);
  if (f && t.data.trim() !== f[1]) {
    const ic = svgIc(ICONES[f[1]]);
    ic.classList.add('ic', 'ic-b');
    t.data = t.data.slice(0, f.index);
    t.parentNode.insertBefore(ic, t.nextSibling);
  }
}
// Style naturel : pas d'émoji devant les titres
const RE_EMO = /^[\s\p{Extended_Pictographic}\uFE0F\u200D]+/u;
function sansEmoji(e) {
  const t = e.firstChild;
  if (t && t.nodeType === 3 && RE_EMO.test(t.data)) {
    t.data = t.data.replace(RE_EMO, '');
  }
}
function iconiserTout(rac) {
  if (rac.nodeType !== 1) return;
  if (rac.matches('.etiquette')) sansEmoji(rac);
  rac.querySelectorAll('.etiquette').forEach(sansEmoji);
  if (rac.matches('button, .btn')) iconiser(rac);
  rac.querySelectorAll('button, .btn')
    .forEach(iconiser);
}
iconiserTout(document.body);
new MutationObserver(ms => ms.forEach(m => {
  if (m.type === 'characterData') {
    const b = m.target.parentElement
      && m.target.parentElement.closest('button, .btn');
    if (b) iconiser(b);
  } else {
    m.addedNodes.forEach(n => {
      if (n.nodeType === 1) iconiserTout(n);
      else if (n.parentElement) {
        const b = n.parentElement.closest('button, .btn');
        if (b) iconiser(b);
      }
    });
  }
})).observe(document.body,
  { childList: true, subtree: true, characterData: true });

// Photo de profil : gardée dans le téléphone
// (carré 256 px, JPEG) dans etat.photo.
function majAvatars() {
  ['#avatar', '#pAvatar', '#menuAvatar'].forEach(id => {
    const a = $(id);
    if (!a) return;
    if (etat.photo) {
      a.textContent = '';
      a.style.backgroundImage = `url("${etat.photo}")`;
      a.classList.add('a-photo');
    } else {
      a.style.backgroundImage = '';
      a.classList.remove('a-photo');
      a.textContent = initiale();
    }
  });
  const r = $('#pPhotoRetirer');
  if (r) r.classList.toggle('cache', !etat.photo);
  PORTRAITS.majReglage();
}
// Portraits de la Communauté : chacun choisit de montrer sa photo aux autres.
// Le serveur donne la photo de l'auteur de chaque message (parolia_serveur/Zphoto.gs).
const PORTRAITS = (() => {
  let garde = { qui: {}, photos: {} }, absent = false, dernier = {}, occupe = false;
  try { garde = { ...garde, ...JSON.parse(localStorage.getItem('parolia-portraits')) }; } catch (e) {}
  const garder = () => { try { localStorage.setItem('parolia-portraits', JSON.stringify(garde)); } catch (e) {} };
  const cachees = () => etat.photosCachees || [];
  function de(id) {
    const code = garde.qui[id], p = code && !cachees().includes(code) && garde.photos[code];
    return p && /^[A-Za-z0-9+/=]+$/.test(p.image) ? 'data:image/jpeg;base64,' + p.image : '';
  }
  // Vrai si une photo a changé. Pas plus d'une demande toutes les 5 minutes sans nouveau message.
  async function chercher(genre, ids) {
    if (absent || !ids.length) return false;
    const cle = genre + ids.join();
    if (dernier[genre]?.cle === cle && Date.now() - dernier[genre].t < 300000) return false;
    dernier[genre] = { cle, t: Date.now() };
    const connus = Object.fromEntries(Object.entries(garde.photos).map(([c, p]) => [c, p.v]));
    const r = await serveur('photo_lire', { genre, ids: ids.slice(-400), connus });
    if (!r.ok) { if (r.erreur === 'action inconnue') absent = true; else delete dernier[genre]; majReglage(); return false; }
    const vu = i => [de(i), (etat.personnesBloquees || []).includes(code(i))], avant = JSON.stringify(ids.map(vu));
    ids.forEach(i => delete garde.qui[i]);
    Object.assign(garde.qui, r.qui); Object.assign(garde.photos, r.photos);
    // On ne garde que les 600 derniers messages et leurs photos
    garde.qui = Object.fromEntries(Object.entries(garde.qui).slice(-600));
    const utiles = new Set(Object.values(garde.qui));
    garde.photos = Object.fromEntries(Object.entries(garde.photos).filter(([c]) => utiles.has(c)));
    garder(); disponible = true; majReglage();
    if (etat.photoPublique && etat.photoAEnvoyer) envoyer(true); else if (etat.photoARetirer) retirer();
    return JSON.stringify(ids.map(vu)) !== avant;
  }
  let disponible = false;
  function majReglage() {
    const l = $('#lignePhotoPublique'); if (!l) return;
    l.classList.toggle('cache', !(etat.photo && etat.email && (disponible || etat.photoPublique)));
    $('#pPhotoPublique').checked = !!etat.photoPublique;
  }
  const REFUS = {
    refuse: 'Cette photo n\'est pas acceptée dans la Communauté. Choisis-en une autre.',
    bloquee: 'Ta photo a été signalée. Elle reste cachée aux autres.',
    limite: 'Tu as beaucoup changé de photo aujourd\'hui. Réessaie demain 🙏',
    compte: 'Connecte-toi avec ton email pour montrer ta photo.'
  };
  async function envoyer(discret = false) {
    if (occupe || !etat.photo) return; occupe = true;
    etat.photoPublique = true; etat.photoAEnvoyer = true; sauver(); majReglage();
    if (!discret) toast('Vérification de ta photo…');
    const envoyee = etat.photo;
    let image = ''; try { image = (await reduireImage(envoyee, 128, 0.75)).split(',')[1]; } catch (e) {}
    const r = image ? await serveur('photo_mettre', { email: etat.email, photo: image }) : { ok: false, erreur: 'refuse' };
    occupe = false;
    if (!etat.photoPublique) { retirer(); return; } // retirée pendant l'envoi
    if (etat.photo !== envoyee) { envoyer(discret); return; } // changée pendant l'envoi
    if (r.ok) { etat.photoAEnvoyer = false; toast('Les autres voient maintenant ta photo ✓'); }
    else if (REFUS[r.erreur]) { etat.photoPublique = etat.photoAEnvoyer = false; toast(REFUS[r.erreur]); serveur('photo_retirer', { email: etat.email }); }
    else if (!discret) toast('Ta photo sera envoyée un peu plus tard.');
    sauver(); majReglage();
  }
  async function retirer() {
    if (!etat.photoPublique && !etat.photoARetirer && !occupe) return;
    etat.photoPublique = etat.photoAEnvoyer = false; etat.photoARetirer = true; sauver(); majReglage();
    if (occupe) return;
    const r = await serveur('photo_retirer', { email: etat.email });
    if (r.ok) { etat.photoARetirer = false; sauver(); }
  }
  // Demandé une seule fois, après une publication
  function proposer() {
    if (!disponible || !etat.photo || etat.photoPublique !== undefined || document.querySelector('.al-feuille')) return;
    const f = el('div', { class: 'al-feuille' }), choisir = oui => { f.remove(); if (oui) envoyer(); else { etat.photoPublique = false; sauver(); majReglage(); } };
    f.append(el('div', { class: 'al-feuille-boite' }, el('img', { class: 'portrait-grand', src: etat.photo, alt: '' }),
      el('h3', {}, 'Montrer ta photo aux autres ?'),
      el('p', { class: 'petit' }, 'Elle sera visible par tous, à côté de ton prénom. Tu peux changer d\'avis dans les Réglages.'),
      el('button', { class: 'btn principal large', onclick: () => choisir(true) }, 'Oui, montrer ma photo'),
      el('button', { class: 'al-stop', onclick: () => choisir(false) }, 'Non, garder la lettre')));
    document.body.append(f);
  }
  function signaler(id) {
    const code = garde.qui[id]; if (!code) return;
    etat.photosCachees = [...cachees(), code].slice(-300); sauver();
    serveur('photo_signaler', { email: etat.email, code }); toast('Merci, c\'est signalé et caché pour toi 🛡️');
  }
  const code = id => garde.qui[id] || '';
  function bloquer(id) {
    etat.personnesBloquees = [...(etat.personnesBloquees || []), code(id)].slice(-300); sauver();
    toast('Tu ne verras plus ce que cette personne partage');
  }
  return { de, code, bloquer, chercher, envoyer, retirer, proposer, signaler, majReglage };
})();
// Un carré de la taille voulue, en JPEG. Marche aussi avec la photo du compte Google.
function reduireImage(source, taille, qualite) {
  return new Promise((ok, ko) => {
    const img = new Image();
    if (/^https?:/.test(source)) img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas'), x = c.getContext('2d'), m = Math.min(img.width, img.height);
        c.width = c.height = taille; x.fillStyle = '#fff'; x.fillRect(0, 0, taille, taille);
        x.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, taille, taille);
        ok(c.toDataURL('image/jpeg', qualite));
      } catch (e) { ko(e); }
    };
    img.onerror = ko; img.src = source;
  });
}
function photoCarree(fichier) {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(fichier);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const m = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img,
        (img.width - m) / 2, (img.height - m) / 2,
        m, m, 0, 0, 256, 256);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url); ko();
    };
    img.src = url;
  });
}
// Choisir une image : l'appareil photo (camera = 'user' ou 'environment') ou la galerie (camera vide)
function prendreImage(suite, camera = '') {
  const champ = el('input', { type: 'file', accept: 'image/*', class: 'cache', ...(camera ? { capture: camera } : {}) });
  champ.onchange = () => { const f = champ.files[0]; champ.remove(); if (f) suite(f); };
  champ.oncancel = () => champ.remove();
  document.body.append(champ); champ.click();
}
// Petite feuille : prendre une photo maintenant, ou en choisir une
function choisirImage(titre, suite, camera = 'environment') {
  const f = el('div', { class: 'al-feuille', onclick: e => { if (e.target === f) f.remove(); } });
  const choix = (icone, nom, cam) => el('button', { class: 'vd-choix', type: 'button', onclick: () => { f.remove(); prendreImage(suite, cam); } }, svgIc(icone), el('b', {}, nom));
  f.append(el('div', { class: 'al-feuille-boite' }, el('h3', {}, titre),
    el('div', { class: 'vd-choix-grille' }, choix('i-camera', 'Prendre une photo', camera), choix('i-image', 'Photo de ma galerie', '')),
    el('button', { class: 'al-stop', type: 'button', onclick: () => f.remove() }, 'Fermer')));
  document.body.append(f);
}
function brancherPhoto() {
  const changer = async f => {
    try {
      etat.photo = await photoCarree(f);
      sauver(); majAvatars(); vibrer(15);
      toast('Photo de profil changée ✓');
      if (etat.photoPublique) PORTRAITS.envoyer();
    } catch (er) {
      toast('Impossible de lire cette image');
    }
  };
  document.querySelectorAll('label[for="pPhoto"]').forEach(l => l.onclick = e => { e.preventDefault(); choisirImage('Changer ma photo', changer, 'user'); });
  $('#pPhoto').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) changer(f); };
  $('#pPhotoPublique').onchange = e => { if (e.target.checked) PORTRAITS.envoyer(); else PORTRAITS.retirer(); };
  $('#pPhotoRetirer').onclick = () => {
    etat.photo = ''; sauver(); majAvatars();
    PORTRAITS.retirer();
    toast('Photo retirée');
  };
}

// Adresse actuelle du serveur, puis les anciennes en secours
const SERVEURS = [
  'https://script.google.com/macros/s/AKfycbzSA9IPg-Rhdq7t5BukosMnHiJ9eriKqZkML981w36plNOWZ6GNrS0ghoXOzw7_hO62/exec',
  'https://script.google.com/macros/s/AKfycbxXrLhWLRlYK5xQG3dSxGqbA3tJ8TuNs8WG8i4ObjXKcMuLxMGmehKcHn-xUb6FoJF8/exec',
  'https://script.google.com/macros/s/AKfycbwk6iGXqXAnoXZsJUKW8fl8dSjJSTtQ2B6VQ_TCg7G_9LnGR3Hk5rydiMKqu7T4yt1Z/exec',
];
const SERVEUR = SERVEURS[0];
let serveurBon = 0; // le dernier qui a répondu
const LECTURE = /_(lire|joueurs)$/; // demandes qu'on peut refaire sans risque de doublon
async function appelServeur(url, action, donnees) {
  const stop = new AbortController(), delai = LECTURE.test(action) ? setTimeout(() => stop.abort(), 25000) : 0;
  try {
    const r = await fetch(url, { method: 'POST', body: JSON.stringify({ action, ...donnees }), signal: stop.signal });
    const t = await r.text();
    try { return JSON.parse(t); } catch (e) {
      console.warn('Serveur : réponse non JSON', r.status, t.slice(0, 120));
      return { ok: false, erreur: 'serveur', detail: `${r.status} ${t.replace(/<(style|script)[\s\S]*?<\/\1>|<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 110)}` };
    }
  } catch (e) { return { detail: e.name === 'AbortError' ? 'trop lent (25 s)' : 'connexion coupée', ok: false, erreur: navigator.onLine === false ? 'reseau' : 'serveur', coupe: true }; } finally { clearTimeout(delai); }
}
// Le téléphone se dit connecté, mais internet passe-t-il vraiment ? (HEAD ne passe jamais par la copie hors ligne)
async function internetPasse() {
  const stop = new AbortController(), delai = setTimeout(() => stop.abort(), 8000);
  try { return (await fetch(`sw.js?essai=${Date.now()}`, { method: 'HEAD', cache: 'no-store', signal: stop.signal })).ok; } catch (e) { return false; } finally { clearTimeout(delai); }
}
async function serveur(action, donnees = {}, essai = 1) {
  const premier = serveurBon;
  let rep = null;
  for (let k = 0; k < SERVEURS.length; k++) {
    const n = (premier + k) % SERVEURS.length;
    const r = await appelServeur(SERVEURS[n], action, donnees);
    if (r.erreur !== 'serveur' && r.erreur !== 'reseau' && r.erreur !== 'action inconnue') {
      serveurBon = n;
      return r;
    }
    rep = rep || r;
    if (r.erreur === 'reseau') break;
    // Connexion coupée pendant un envoi : il est peut-être arrivé, on ne l'envoie pas deux fois
    if (r.coupe && /_(poster|envoyer|proposer)$/.test(action)) break;
  }
  if (rep.erreur === 'serveur') {
    if (rep.coupe && !await internetPasse()) return { ...rep, erreur: 'reseau' };
    if (essai < 2 && LECTURE.test(action)) { await new Promise(ok => setTimeout(ok, 2500)); return serveur(action, donnees, essai + 1); }
  }
  return rep;
}
function visiteDuJour() {
  if (!etat.email || etat.visite === jourCle()) return;
  serveur('visite', { email: etat.email, prenom: etat.prenom, appareil: navigator.userAgent.slice(0, 80) }).then(r => { if (r.ok) { etat.visite = jourCle(); sauver(); } });
}

/* ================= Parolia IA ================= */
const SUGGESTIONS = [
  () => ['📖', 'Comprendre', `Explique-moi le verset du jour : ${versetDuJour().ref}`],
  () => ['🕊️', 'Réconfort', 'Donne-moi 3 versets quand j\'ai peur'],
  () => ['🌱', 'Débuter', 'Comment commencer à lire la Bible ?'],
];
/* Références bibliques cliquables : « Jean 3:16 », « Psaume 23 », « 1 Corinthiens 13:4-7 » */
let regexRefs = null;
function trouverRefs() {
  if (regexRefs || !LIVRES.length) return regexRefs;
  const noms = [];
  LIVRES.forEach(l => { noms.push([l.name, l.n]); if (l.name === 'Psaumes') noms.push(['Psaume', l.n]); });
  noms.sort((a, b) => b[0].length - a[0].length);
  const echap = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  regexRefs = { carte: Object.fromEntries(noms.map(([n, i]) => [n.toLowerCase(), i])),
    re: new RegExp(`(${noms.map(x => echap(x[0])).join('|')})\\s+(\\d{1,3})(?:[:.,]\\s?(\\d{1,3})(?:\\s?[-–]\\s?(\\d{1,3}))?)?`, 'g') };
  return regexRefs;
}
function inlineRiche(t) {
  t = t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])[*_]([^*_\n]+?)[*_](?=[\s.,;:!?)]|$)/g, '$1<i>$2</i>');
  const R = trouverRefs();
  if (R) t = t.replace(R.re, (m, nom, c, v, v2) => {
    const n = R.carte[nom.toLowerCase()], L = livre(n);
    if (!n || +c < 1 || +c > (L.chapters || 0)) return m;
    return `<a class="ia-ref" data-b="${n}" data-c="${c}" data-v="${v || ''}">${m}</a>`;
  });
  return t;
}
function texteRiche(t) {
  const esc = t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const out = []; let liste = null;
  const fermer = () => { if (liste) { out.push(`</${liste}>`); liste = null; } };
  esc.split('\n').forEach(l => {
    const ligne = l.trim(); let m;
    if (!ligne) { fermer(); return; }
    if (/^([*_-])(\s*\1){2,}$/.test(ligne)) { fermer(); out.push('<hr class="ia-sep">'); return; }
    if ((m = ligne.match(/^#{1,4}\s*(.+)$/))) { fermer(); out.push(`<h4>${inlineRiche(m[1])}</h4>`); return; }
    if ((m = ligne.match(/^&gt;\s?(.*)$/))) { fermer(); out.push(`<blockquote>${inlineRiche(m[1])}</blockquote>`); return; }
    if ((m = ligne.match(/^(\d+)[.)]\s+(.+)$/))) { if (liste !== 'ol') { fermer(); out.push('<ol>'); liste = 'ol'; } out.push(`<li>${inlineRiche(m[2])}</li>`); return; }
    if ((m = ligne.match(/^[*\-•]\s+(.+)$/))) { if (liste !== 'ul') { fermer(); out.push('<ul>'); liste = 'ul'; } out.push(`<li>${inlineRiche(m[1])}</li>`); return; }
    fermer(); out.push(`<p>${inlineRiche(ligne)}</p>`);
  });
  fermer(); return out.join('');
}
async function ouvrirRef(a) {
  const b = +a.dataset.b, c = +a.dataset.c, v = +a.dataset.v;
  await ouvrirChapitre(b, c);
  if (v) setTimeout(() => {
    const s = [...document.querySelectorAll('#lireContenu .texte-chapitre .v')].filter(x => +x.querySelector('sup').textContent <= v).pop();
    if (s) { s.scrollIntoView({ behavior: 'smooth', block: 'center' }); s.classList.add('ia-eclaire'); setTimeout(() => s.classList.remove('ia-eclaire'), 2600); }
  }, 350);
}
const texteSimple = t => t.replace(/^\s*([*_-])(\s*\1){2,}\s*$/gm, '').replace(/\*\*/g, '').replace(/^#{1,4}\s*/gm, '');
function bulleIA(m, animer = false) {
  if (m.role !== 'ia') {
    const b = el('div', { class: 'ia-msg moi' }); b.textContent = m.text;
    if (m.a) b.append(el('button', { class: 'voix-jouer', onclick: e => jouerVoix(m.a, e.currentTarget) }, `▶ Ma voix · ${duree(m.s || 0)}`));
    return b;
  }
  const corps = el('div', { class: 'ia-corps' });
  const outils = el('div', { class: 'ia-outils' },
    el('button', { onclick: () => ecouterSeul({ ref: 'Parolia IA', text: texteSimple(m.text) }) }, '🔊 Écouter'),
    el('button', { onclick: async () => { try { await navigator.clipboard.writeText(texteSimple(m.text)); toast('Copié ✓'); } catch (e) {} } }, '📋 Copier'),
    el('button', { onclick: () => partagerTexte(`${texteSimple(m.text)}\n\n✨ Parolia IA : ${LIEN_APP}`) }, '📤 Partager'));
  const b = el('div', { class: 'ia-msg ia' + (m.err ? ' erreur' : '') },
    el('div', { class: 'ia-tete' }, el('img', { src: 'icons/app.webp', alt: '' }), el('b', {}, 'Parolia IA')), corps);
  corps.addEventListener('click', e => { const a = e.target.closest('.ia-ref'); if (a) { e.preventDefault(); ouvrirRef(a); } });
  if (m.err) {
    corps.innerHTML = texteRiche(m.text);
    if (m.reessayer) b.append(el('div', { class: 'ia-outils' }, el('button', { onclick: () => { b.remove(); envoyerIA(m.reessayer, m.affiche); } }, '↻ Réessayer')));
    return b;
  }
  if (!animer) { corps.innerHTML = texteRiche(m.text); b.append(outils); return b; }
  // Effet « machine à écrire », comme les grandes IA
  const mots = m.text.split(/(\s+)/); let k = 0;
  corps.classList.add('ecrit');
  const pas = () => {
    k = Math.min(mots.length, k + Math.max(2, Math.round(mots.length / 120)));
    corps.innerHTML = texteRiche(mots.slice(0, k).join(''));
    const fil = $('#iaFil'); if (fil && b.getBoundingClientRect().bottom > innerHeight - 160) scrollBy(0, 40);
    if (k < mots.length) setTimeout(pas, 28); else { corps.classList.remove('ecrit'); b.append(outils); iconiserTout && iconiserTout(b); }
  };
  setTimeout(pas, 60);
  return b;
}
function afficherIA() {
  majReste();
  const fil = $('#iaFil');
  if (!etat.ia.length) {
    fil.replaceChildren(el('div', { class: 'ia-bienvenue' }, el('div', { class: 'ia-orbe' }, el('img', { src: 'icons/app.webp', alt: '' })),
      el('h3', {}, `${etat.prenom ? etat.prenom + ', q' : 'Q'}ue veux-tu découvrir ?`),
      el('p', {}, 'Je connais toute la Bible. Pose-moi une question, demande un verset, une prière ou une explication.')));
  } else fil.replaceChildren(...etat.ia.map(m => bulleIA(m)));
  $('#iaSugg').replaceChildren(...(etat.ia.length ? [] : SUGGESTIONS.map((s, i) => {
    const [ic, cat, t] = s();
    return el('button', { class: 'ia-carte', style: `animation-delay:${i * .06}s`, onclick: () => envoyerIA(t) },
      el('span', { class: 'ia-carte-ic' }, ic), el('small', {}, cat), el('span', { class: 'ia-carte-t' }, t));
  })));
  setTimeout(() => fil.lastElementChild && fil.lastElementChild.scrollIntoView({ block: 'end' }), 50);
}
// Limites par personne et par jour : la clé gratuite est partagée entre tout le monde.
const IA_PAR_JOUR = 20, VOIX_PAR_JOUR = 5, PRO_IA = 100, PRO_VOIX = 30;
// Parolia Pro : abonnement Google Play (module « ParoliaAchat » de l'appli Android, absent des anciennes versions).
const ACHAT = EST_APPLI && window.Capacitor.Plugins?.ParoliaAchat || null;
// Sans internet, l'abonnement déjà vu reste valable quelques jours.
const estPro = () => !!(ACHAT && etat.pro && Date.now() - etat.pro.vu < 7 * 864e5);
const iaMax = () => estPro() ? PRO_IA : IA_PAR_JOUR;
const voixMax = () => estPro() ? PRO_VOIX : VOIX_PAR_JOUR;
const iaRestant = () => Math.max(0, iaMax() - (etat.iaJour && etat.iaJour.j === jourCle() ? etat.iaJour.n : 0));
const voixDuJour = () => etat.voixJour && etat.voixJour.j === jourCle() ? etat.voixJour.l : [];
function compterIA() { etat.iaJour = { j: jourCle(), n: iaMax() - iaRestant() + 1 }; sauver(); majReste(); }
function majReste() {
  const z = $('#iaReste'); if (!z) return;
  const n = iaRestant();
  z.replaceChildren(el('span', {}, n ? `${n} question${n > 1 ? 's' : ''} restante${n > 1 ? 's' : ''} aujourd'hui` : 'Plus de question aujourd\'hui'),
    estPro() ? el('span', { class: 'pro-badge' }, 'PRO') : el('button', { type: 'button', class: 'pro-lien', onclick: () => ouvrirPro() }, '👑 En avoir plus'));
}
// Widget de l'appli Android : fenêtre du téléphone si possible, sinon les étapes à la main.
async function ajouterWidget() {
  try { if (PONT && (await PONT.ajouterWidget()).ok) return; } catch (e) {}
  const f = el('div', { class: 'al-feuille' }), fermer = () => f.remove();
  f.append(el('div', { class: 'al-feuille-boite' }, el('h3', {}, 'Ajouter le widget'),
    el('ol', { class: 'etapes-widget' }, ...['Va sur l\'écran d\'accueil de ton téléphone.', 'Appuie longtemps sur un endroit vide.', 'Touche « Widgets », puis cherche Parolia.', 'Appuie longtemps sur « Parolia IA » et pose-le où tu veux.'].map(t => el('li', {}, t))),
    el('button', { class: 'al-stop', onclick: fermer }, 'J\'ai compris')));
  f.addEventListener('click', e => { if (e.target === f) fermer(); });
  document.body.append(f);
}
// Page de don de Barack (PayPal, Ko-fi…). Vide : la ligne « Faire un don » reste cachée.
// Google Play l'accepte sans son paiement si 100 % va au créateur et si le don ne débloque rien dans l'appli.
const LIEN_DON = 'https://ko-fi.com/parolia';
const VERSIONS_NB = 7 + LANGUES_BIBLE.length;
const PRO = [
  [`Toute la Bible, ${VERSIONS_NB} versions`, true, true],
  ['Plans, quiz et prières', true, true],
  ['Alarmes et communauté', true, true],
  ['Zéro pub, même plus tard', false, true],
  ['Questions à l\'IA par jour', IA_PAR_JOUR, PRO_IA],
  ['Chapitres en voix IA par jour', VOIX_PAR_JOUR, PRO_VOIX],
];
function ouvrirPro(raison) {
  $('.pro-plein')?.remove();
  const f = el('div', { class: 'pro-plein', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Parolia Pro' });
  const fermer = () => { f.remove(); document.body.classList.remove('pro-ouvert'); };
  const cel = v => el('td', {}, v === true ? el('span', { class: 'pro-oui', role: 'img', 'aria-label': 'Inclus' }, '✓') : v === false ? el('span', { class: 'pro-nope', role: 'img', 'aria-label': 'Non inclus' }, '–') : el('b', {}, v));
  // La couronne reste sur la carte du menu ; ici, le logo qui s'envole au-dessus des nuages (choix de Barack)
  const ciel = el('div', { class: 'pro-ciel', 'aria-hidden': 'true' });
  ciel.innerHTML = '<i class="pro-rayon"></i><img src="icons/app.webp" alt="">'
    + '<svg viewBox="0 0 1200 260" preserveAspectRatio="none"><path class="loin" d="M0 150C80 60 210 60 280 150C350 90 470 90 540 160C640 90 760 90 850 150C930 40 1110 40 1200 130V260H0Z"/>'
    + '<path class="pres" d="M0 210C90 120 230 130 310 205C400 140 520 150 600 210C700 150 820 150 900 205C980 120 1120 120 1200 190V260H0Z"/></svg>';
  f.append(
    el('div', { class: 'pro-haut' }, el('button', { class: 'pro-x', 'aria-label': 'Fermer', onclick: fermer }, '✕'), el('span', { class: 'pro-badge' }, 'PRO')),
    el('div', { class: 'pro-titre' }, el('h2', {}, 'Pose ', el('em', {}, `${PRO_IA / IA_PAR_JOUR}x`), ' plus de questions sur la Bible\u00a0!'),
      raison ? el('p', {}, raison) : ''),
    ciel,
    el('div', { class: 'pro-bas' },
      el('table', { class: 'pro-table' },
        el('thead', {}, el('tr', {}, el('td'), el('th', { scope: 'col' }, 'SIMPLE'), el('th', { scope: 'col' }, el('span', { class: 'pro-badge' }, 'PRO')))),
        el('tbody', {}, ...PRO.map(([t, a, b]) => el('tr', {}, el('th', { scope: 'row' }, t), cel(a), cel(b)))))),
    el('div', { class: 'pro-pied' },
      el('button', { class: 'pro-cta', disabled: '' }, 'Bientôt disponible'),
      el('button', { class: 'pro-non', onclick: fermer }, 'Continuer avec Simple, gratuit')));
  document.body.append(f); document.body.classList.add('pro-ouvert');
  const bleu = () => f.isConnected ? f.style.setProperty('--ciel', `${ciel.offsetTop + ciel.offsetHeight}px`) : removeEventListener('resize', bleu);
  bleu(); addEventListener('resize', bleu);
  piedPro(f.querySelector('.pro-pied'), fermer);
}
const LIEN_ABONNEMENT = 'https://play.google.com/store/account/subscriptions?sku=parolia_pro&package=com.parolia.bible';
// Bas de l'écran Pro : les prix de Google Play si l'abonnement est en vente, sinon « Bientôt disponible » reste.
async function piedPro(pied, fermer) {
  if (!ACHAT) return;
  if (estPro()) {
    pied.replaceChildren(el('p', { class: 'pro-merci' }, 'Tu as Parolia Pro. Merci pour ton soutien !'),
      el('a', { class: 'pro-cta', href: LIEN_ABONNEMENT, target: '_blank', rel: 'noopener' }, 'Gérer mon abonnement'),
      el('button', { class: 'pro-non', onclick: fermer }, 'Fermer'));
    return;
  }
  let forfaits = [];
  try { ({ forfaits } = await ACHAT.forfaits()); } catch (e) { return; }
  const mois = forfaits.find(p => p.plan === 'mensuel'), an = forfaits.find(p => p.plan === 'annuel');
  const vendus = [an, mois].filter(Boolean);
  if (!vendus.length || !pied.isConnected) return;
  let choix = vendus[0].plan;
  const gain = an && mois && an.monnaie === mois.monnaie ? Math.round(100 - an.micros / (mois.micros * 12) * 100) : 0;
  const cta = el('button', { class: 'pro-cta' }, 'Passer à Pro');
  const carte = p => el('label', { class: 'pro-prix' },
    el('input', { type: 'radio', name: 'proPlan', value: p.plan, ...(p.plan === choix ? { checked: '' } : {}), onchange: () => { choix = p.plan; } }),
    el('span', {}, el('b', {}, p === an ? 'Par an' : 'Par mois'), p === an && gain > 0 ? el('small', {}, `−${gain} %`) : ''),
    el('strong', { translate: 'no' }, p.prix));
  cta.addEventListener('click', async () => {
    cta.disabled = true;
    try {
      const r = await ACHAT.acheter({ plan: choix });
      noterPro(r);
      if (r.pro) { fermer(); toast('Bienvenue dans Parolia Pro !'); }
      else if (r.attente) toast('Paiement en attente. Pro s\'ouvrira dès que Google l\'aura accepté.');
    } catch (e) {
      const m = e && e.message;
      if (m === 'deja') { await verifierPro(); if (estPro()) { fermer(); return; } }
      if (m !== 'annule') toast('Le paiement n\'a pas marché. Réessaie.');
    }
    cta.disabled = false;
  });
  pied.replaceChildren(
    el('div', { class: 'pro-choix', role: 'radiogroup', 'aria-label': 'Choisis ton abonnement' }, ...vendus.map(carte)), cta,
    el('p', { class: 'pro-regle' }, 'L\'abonnement se renouvelle tout seul. Tu peux l\'arrêter quand tu veux dans Google Play.'),
    el('div', { class: 'pro-liens' },
      el('button', { class: 'pro-non', onclick: async () => { await verifierPro(); if (estPro()) { fermer(); toast('Ton abonnement Pro est retrouvé'); } else toast('Aucun abonnement Pro sur ce compte Google Play'); } }, 'J\'ai déjà payé'),
      el('button', { class: 'pro-non', onclick: fermer }, 'Continuer avec Simple, gratuit')));
}
function noterPro(r) {
  etat.pro = r.pro ? { jeton: r.jeton, vu: Date.now() } : null;
  sauver(); majReste();
  if ($('#v-menu').classList.contains('active')) afficherMenu();
}
async function verifierPro() {
  if (!ACHAT) return;
  try { noterPro(await ACHAT.etat()); } catch (e) {} // Google Play injoignable : on garde le dernier état connu
}
if (ACHAT) { ACHAT.addListener('achat', noterPro); setTimeout(verifierPro, 3000); }
// Carte Parolia Pro, la même dans le Menu et dans les Réglages
function cartePro() {
  return el('button', { class: 'offre offre-pro', type: 'button', onclick: e => ouvrirEnGrand(e.currentTarget, () => ouvrirPro()) },
    el('img', { class: 'offre-img', src: 'img/menu/pro.webp', alt: '', loading: 'lazy' }),
    el('span', { class: 'offre-haut' }, el('span', { class: 'pro-badge' }, 'PRO'), estPro() || !ACHAT ? el('small', {}, estPro() ? 'Actif' : 'Bientôt disponible') : ''),
    el('b', { class: 'offre-titre' }, estPro() ? 'Tu as Parolia Pro' : 'Va plus loin avec Parolia Pro'),
    el('span', { class: 'offre-points' },
      el('span', {}, el('b', {}, PRO_IA), 'questions à l\'IA par jour'),
      el('span', {}, el('b', {}, PRO_VOIX), 'chapitres en voix IA par jour'),
      el('span', {}, el('b', {}, '0'), 'pub, même plus tard')),
    el('span', { class: 'offre-cta' }, estPro() ? 'Gérer mon abonnement' : 'Voir la différence'));
}
// Carte du don, la même dans le Menu et dans les Réglages
function carteDon() {
  return el('button', { class: 'offre offre-don', type: 'button', onclick: () => open(LIEN_DON, '_blank', 'noopener') },
    el('img', { class: 'offre-img', src: 'img/menu/don.webp', alt: '', loading: 'lazy' }),
    el('b', { class: 'offre-titre' }, 'Soutiens Parolia'),
    el('span', { class: 'offre-texte' }, 'Parolia est gratuite. Ton don aide à payer le serveur et les nouveautés.'),
    el('span', { class: 'offre-cta' }, svgIc('i-coeur'), 'Faire un don'));
}
// La carte touchée grandit jusqu'à remplir l'écran, puis la page apparaît
function ouvrirEnGrand(source, suite) {
  if ($('.agrandi')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !source.animate) { suite(); return; }
  const r = source.getBoundingClientRect(), img = source.querySelector('img'), ic = source.querySelector('.mt-ic svg, svg');
  const f = el('div', { class: 'agrandi', 'aria-hidden': 'true' });
  if (img) f.append(el('img', { src: img.currentSrc || img.src, alt: '' }));
  if (ic) f.append(ic.cloneNode(true));
  document.body.append(f);
  const bord = parseFloat(getComputedStyle(source).borderRadius) || 0;
  const depart = `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round ${bord}px)`;
  const dx = r.left + r.width / 2 - innerWidth / 2, dy = r.top + r.height / 2 - innerHeight / 2;
  const doux = { duration: 380, easing: 'cubic-bezier(.3,.8,.25,1)', fill: 'forwards' };
  [...f.children].forEach(x => x.animate([{ transform: `translate(${dx}px,${dy}px) scale(${x.tagName === 'IMG' ? Math.max(r.width / innerWidth, r.height / innerHeight) : .35})` }, { transform: 'none' }], doux));
  f.animate([{ clipPath: depart }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], doux);
  setTimeout(() => {
    try { suite(); } finally { f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }); setTimeout(() => f.remove(), 260); }
  }, 390);
}

/* ================= Menu (v5.43) ================= */
const inviterAmis = () => partagerTexte(`📖 Je lis la Bible chaque jour avec Parolia : un verset par jour et un rappel pour ne pas oublier. C'est gratuit !\n${LIEN_APP}?ami=${monCode()}`);
// Carte illustrée du Menu et de la Communauté
const tuile = (img, icone, titre, texte, go) => el('button', { class: 'mt', type: 'button', onclick: e => ouvrirEnGrand(e.currentTarget, go) },
  el('img', { src: `img/menu/${img}.webp`, alt: '' }), el('span', { class: 'mt-ic' }, svgIc(`i-${icone}`)), el('b', {}, titre), el('small', {}, texte));
function cartesCommu() {
  $('#commuPrive').replaceChildren(PRIVE.carte()); setTimeout(PRIVE.badge);
  $('#commuCartes').replaceChildren(
    tuile('ensemble', 'groupe', 'Prier ensemble', 'En même temps, ou en se parlant', () => ensemble('prier')),
    tuile('eglises', 'eglise', 'Églises près de moi', 'Sur la carte, avec le chemin', eglises),
    tuile('invite', 'partager', 'Inviter un ami', 'Gagne des badges à chaque ami', () => ensemble('inviter')),
    tuile('badges', 'trophee', 'Mes badges', 'Tes médailles et les prochaines', () => ensemble('badges')));
}
// L'onglet Découvrir : le profil, puis toutes les fonctions en images (decouvrir.js)
const versVue = vue => () => { document.querySelectorAll('.eg-page').forEach(p => p.remove()); allerVue(vue); };
function afficherMenu() {
  const [compte, premier, ...groupes] = DECOUVRIR.groupes();
  $('#menuContenu').replaceChildren(
    el('button', { class: 'carte menu-profil', type: 'button', onclick: versVue('param') }, el('span', { class: 'avatar', id: 'menuAvatar' }),
      el('span', {}, el('b', {}, etat.prenom || 'Mon profil'), el('small', {}, 'Mon profil et mes réglages')), svgIc('i-chevron')),
    compte, premier, el('div', { class: 'offres' }, LIEN_DON ? carteDon() : '', cartePro()), ...groupes);
  majAvatars();
}
// Prier ensemble, salle vocale, invitations : fichier chargé à la demande
async function ensemble(page, ...args) {
  if (!window.ENSEMBLE) await new Promise(ok => { const s = document.createElement('script'); s.src = 'ensemble.js?v=5.88'; s.onload = ok; s.onerror = () => { s.remove(); ok(); }; document.head.append(s); });
  if (window.ENSEMBLE) ENSEMBLE[page](...args); else toast('Pas de connexion internet.');
}
const monCode = () => { if (!etat.code) { etat.code = crypto.randomUUID(); sauver(); } return etat.code; };
// Quelqu'un de nouveau arrive par le lien d'un ami : on le compte une seule fois
function noterInvitation() {
  const par = new URLSearchParams(location.search).get('ami');
  if (par && /^[0-9a-f-]{36}$/.test(par) && !etat.dejaVu && !etat.invitePar) { etat.invitePar = par; sauver(); }
}
function direInvitation() {
  if (!etat.invitePar || etat.inviteDit) return;
  rpc('invitation_arrivee', { p_ami: monCode(), p_par: etat.invitePar }).then(() => { etat.inviteDit = true; sauver(); }).catch(() => {});
}
async function eglises() {
  if (typeof ouvrirEglises !== 'function') await new Promise(ok => { const s = document.createElement('script'); s.src = 'eglises.js?v=5.88'; s.onload = ok; s.onerror = () => { s.remove(); ok(); }; document.head.append(s); });
  if (typeof ouvrirEglises === 'function') ouvrirEglises(); else toast('Pas de connexion internet.');
}
let iaOccupe = false;
async function envoyerIA(texte, affiche) {
  texte = (texte || '').trim(); if (!texte || iaOccupe) return;
  if (dicteEnCours) dicteEnCours.arreter(false); // on envoie : la dictée s'arrête
  if (!SERVEUR) { toast('Le cerveau IA sera branché très bientôt ✨'); return; }
  if ($('#v-ia').classList.contains('active') === false) allerVue('ia');
  majReste();
  if (!iaRestant() && estPro()) { toast('Tu as posé toutes tes questions du jour. Reviens demain.'); return; }
  if (!iaRestant()) { ouvrirPro(ACHAT ? 'Tu as posé toutes tes questions du jour. Reviens demain, ou passe à Pro.' : `Tu as posé tes ${IA_PAR_JOUR} questions du jour. Reviens demain. La version Pro, avec plus de questions, arrive bientôt.`); return; }
  if (!etat.ia.length) $('#iaFil').replaceChildren();
  $('#iaSugg').replaceChildren(); $('#iaTexte').value = ''; ajusterSaisie();
  const m = affiche ? { role: 'moi', text: affiche, prompt: texte } : { role: 'moi', text: texte };
  const v = voixAttente.iaTexte;
  if (v) {
    delete voixAttente.iaTexte; $('#iaTexte').dispatchEvent(new Event('voix'));
    try { const c = 'i' + Date.now(); await garderVoix(c, v.blob); m.a = c; m.s = Math.round(v.sec); } catch (e) {}
  }
  etat.ia.push(m); $('#iaFil').append(bulleIA(m)); mission('ia');
  const ecrit = el('div', { class: 'ia-msg ia ia-ecrit' }, el('img', { src: 'icons/app.webp', alt: '' }), el('span', {}, 'Parolia réfléchit'), el('i'), el('i'), el('i')); $('#iaFil').append(ecrit);
  ecrit.scrollIntoView({ behavior: 'smooth', block: 'end' });
  iaOccupe = true; $('#iaEnvoyer').disabled = true;
  const r = await Promise.race([
    serveur('ia', { email: etat.email, prenom: etat.prenom, ...(estPro() ? { jeton: etat.pro.jeton } : {}), messages: etat.ia.slice(-12).map((x, i, l) => ({ role: x.role, text: (x.prompt || x.text) + (i === l.length - 1 ? consigneLangue() : '') })) }),
    new Promise(ok => setTimeout(() => ok({ ok: false, erreur: 'lent' }), 90000))]);
  iaOccupe = false; $('#iaEnvoyer').disabled = false; ecrit.remove();
  const erreurs = { limite: 'Tu as posé beaucoup de questions aujourd\'hui 🙏 Reviens demain pour continuer.', occupe: 'Je suis très demandé en ce moment. Réessaie dans une minute 🙏', reseau: 'Pas de connexion internet. Vérifie ta connexion et réessaie.', cle: 'Le cerveau IA n\'est pas encore activé sur le serveur.', lent: 'Le serveur met trop de temps à répondre. Réessaie 🙏', serveur: 'Le serveur Parolia ne répond pas pour le moment. Ton internet marche, réessaie un peu plus tard 🙏' };
  const rep = r.ok && r.texte ? { role: 'ia', text: r.texte } : { role: 'ia', err: true, reessayer: texte, affiche, text: erreurs[r.erreur] || 'Oups, je n\'ai pas pu répondre. Réessaie dans un instant 🙏' };
  if (!rep.err) { etat.ia.push(rep); etat.ia = etat.ia.slice(-30); compterIA(); } else etat.ia.pop();
  const b = bulleIA(rep, !rep.err); $('#iaFil').append(b); b.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (r.ok) vibrer(8);
}
function ajusterSaisie() { const t = $('#iaTexte'); t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; }
function brancherIA() {
  $('#iaForm').onsubmit = e => { e.preventDefault(); envoyerIA($('#iaTexte').value); };
  $('#iaTexte').addEventListener('input', ajusterSaisie);
  dicter($('#iaTexte'), $('#iaMicro'), $('#iaVoix'));
  dicter($('#priereTexte'), $('#priereMicro'), $('#priereVoix'));
  $('#iaTexte').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(min-width:860px)').matches) { e.preventDefault(); envoyerIA($('#iaTexte').value); } });
  brancherAtelier();
  $('#iaEffacer').onclick = () => { if (!etat.ia.length || !confirm('Effacer toute la conversation ?')) return; etat.ia.forEach(x => x.a && effacerVoix(x.a)); etat.ia = []; sauver(); afficherIA(); };
  $('#fExpliquer').onclick = () => { const v = versetFeuille; fermerFeuille(); if (v) { allerVue('ia'); envoyerIA(`Explique-moi ce verset : « ${v.text} » (${v.ref})`); } };
  visiteDuJour();
}

/* ================= Alarmes de prière ================= */
// etat.alarmes = [{ id, h: '06:00', j: [jours 0-6], note, on }]
const JOURS_COURTS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const ALR = { ctx: null, boucle: null, vib: null, fin: null, actuelle: null };
const minutesDe = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const texteJours = j => !j || !j.length || j.length === 7 ? 'Tous les jours'
  : [1, 2, 3, 4, 5, 6, 0].filter(x => j.includes(x)).map(x => JOURS_COURTS[x]).join(' ');

function afficherAlarmes() {
  const z = $('#alListe'); if (!z) return; z.innerHTML = '';
  const liste = [...(etat.alarmes || [])].sort((a, b) => a.h.localeCompare(b.h));
  liste.forEach(a => {
    const inter = el('label', { class: 'al-inter' }, el('input', { type: 'checkbox' }), el('i'));
    const cb = inter.querySelector('input'); cb.checked = a.on !== false;
    cb.onchange = () => { a.on = cb.checked; sauver(); afficherAlarmes(); toast(a.on ? 'Alarme activée ⏰' : 'Alarme coupée'); };
    z.append(el('div', { class: 'al-item' + (a.on === false ? ' off' : '') },
      el('div', { class: 'al-haut' },
        el('div', {}, el('b', { class: 'al-h' }, a.h.replace(':', ' h ')), el('span', { class: 'al-j' }, texteJours(a.j))),
        inter),
      a.note ? el('p', { class: 'al-note' }, a.note) : '',
      el('div', { class: 'al-actions' },
        el('button', { onclick: () => sonnerAlarme(a, true) }, '🔔 Tester'),
        el('button', { onclick: () => ouvrirAgenda(a) }, '📅 Agenda du téléphone'),
        el('button', { onclick: () => { if (confirm('Supprimer cette alarme ?')) { etat.alarmes = etat.alarmes.filter(x => x !== a); sauver(); afficherAlarmes(); } } }, '✕'))));
  });
  if (!liste.length) z.append(el('p', { class: 'petit al-vide' }, 'Aucune alarme pour l\'instant.'));
  majInfoAlarmes();
}
function majInfoAlarmes() {
  const p = $('#alInfo'); if (!p) return;
  if (NATIF) {
    p.textContent = 'Parolia ouverte, l\'alarme sonne et vibre. Parolia fermée, tu reçois une notification avec le son du téléphone. '
      + 'Pour une vraie sonnerie de réveil, touche « 📅 Agenda du téléphone ».';
    return;
  }
  const notifOk = 'Notification' in window && Notification.permission === 'granted';
  p.textContent = 'Quand Parolia est ouverte (même en arrière-plan), l\'alarme sonne et vibre. '
    + (notifOk ? 'Appli fermée, tu reçois une notification, mais Android ne la garantit pas toujours. '
      : 'Autorise les notifications pour être prévenu aussi appli fermée. ')
    + 'Pour une sonnerie 100 % sûre, touche « 📅 Agenda du téléphone » : ton agenda sonnera à l\'heure, même appli fermée.';
}
function brancherAlarmes() {
  if (!$('#alAjouter')) return;
  document.querySelectorAll('#alJours button').forEach(b => b.onclick = () => { b.classList.toggle('on'); vibrer(); });
  $('#alAjouter').onclick = async () => {
    const h = $('#alHeure').value || '06:00';
    const j = [...document.querySelectorAll('#alJours button.on')].map(b => +b.dataset.j);
    const a = { id: Date.now().toString(36), h, j: j.length === 7 ? [] : j, note: $('#alNote').value.trim(), on: true };
    etat.alarmes = [...(etat.alarmes || []), a]; sauver();
    $('#alNote').value = ''; document.querySelectorAll('#alJours button').forEach(b => b.classList.remove('on'));
    afficherAlarmes(); fete(); toast(`Alarme à ${h.replace(':', ' h ')} ⏰`);
    if (NATIF) {
      if (await permissionNatif()) await demanderHeureExacte();
      else toast('Autorise les notifications de Parolia dans les réglages du téléphone');
      planifierNatifBientot(); majInfoAlarmes();
    }
    else if ('Notification' in window && Notification.permission === 'default') {
      try { await Notification.requestPermission(); await enregistrerSyncPeriodique(); } catch (e) {}
      majInfoAlarmes();
    }
  };
  $('#alCopie').onclick = copieNotes;
}

/* Le son : une cloche douce mais forte, en boucle */
function clocheNote(ctx, f, t, vol) {
  const g = ctx.createGain(); g.connect(ctx.destination);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
  [[1, 1], [2, .5], [2.76, .3], [4.07, .15], [5.4, .08]].forEach(([m, v]) => {
    const o = ctx.createOscillator(), gg = ctx.createGain();
    o.frequency.value = f * m; gg.gain.value = v; o.connect(gg); gg.connect(g); o.start(t); o.stop(t + 2.5);
  });
}
function sonnerieTour() {
  const c = ALR.ctx; if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const t = c.currentTime + 0.05;
  [659.3, 784, 987.8, 1318.5, 987.8, 784].forEach((f, i) => clocheNote(c, f, t + i * 0.32, 0.32));
}
function arreterSonnerie() {
  ALR.son?.pause(); clearInterval(ALR.boucle); clearInterval(ALR.vib); clearTimeout(ALR.fin);
  try { navigator.vibrate && navigator.vibrate(0); } catch (e) {}
  const o = $('#alSonne'); if (o) { o.classList.add('fin'); setTimeout(() => o.remove(), 400); }
  ALR.actuelle = null;
}
function sonnerAlarme(a, test = false) {
  arreterSonnerie(); ALR.actuelle = a;
  try { ALR.ctx = ALR.ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  // La mélodie de prière ; si le téléphone la refuse, la cloche fabriquée par l'application
  ALR.son = ALR.son || Object.assign(new Audio('audio/alarme.mp3'), { loop: true });
  ALR.son.currentTime = 0;
  ALR.son.play().catch(() => { if (ALR.actuelle !== a) return; sonnerieTour(); ALR.boucle = setInterval(sonnerieTour, 2600); });
  const vib = () => { try { navigator.vibrate && navigator.vibrate([700, 300, 700, 300, 700]); } catch (e) {} };
  vib(); ALR.vib = setInterval(vib, 2600);
  ALR.fin = setTimeout(arreterSonnerie, 3 * 60 * 1000);
  const prenom = etat.prenom ? etat.prenom + ', c' : 'C';
  const o = el('div', { id: 'alSonne', class: 'al-sonne' },
    el('div', { class: 'al-halo' }),
    el('div', { class: 'al-cloche' }, '🔔'),
    el('p', { class: 'al-heure' }, a.h.replace(':', ' h ')),
    el('h2', {}, `${prenom}'est l'heure de prier 🙏`),
    el('p', { class: 'al-msg' }, a.note || 'Prends un moment avec Dieu. Il t\'attend.'),
    el('button', { class: 'btn principal large', onclick: () => {
      arreterSonnerie(); faitEtape('prier'); noterJour('priere'); allerVue('mediter');
      setTimeout(() => { const t = $('#priereTexte'); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (a.note && !t.value) t.value = a.note + ' : '; } }, 250);
    } }, '🙏 Je prie maintenant'),
    el('button', { class: 'btn large', onclick: () => {
      arreterSonnerie(); etat.alReport = { id: a.id, t: Date.now() + 5 * 60 * 1000 }; sauver(); toast('Je te rappelle dans 5 minutes 😴');
    } }, '😴 Dans 5 minutes'),
    el('button', { class: 'al-stop', onclick: arreterSonnerie }, 'Arrêter'));
  o.addEventListener('pointerdown', () => ALR.ctx && ALR.ctx.state === 'suspended' && ALR.ctx.resume());
  document.body.append(o);
  if (!test && document.visibilityState !== 'visible') notifierAlarme(a);
}
// Petite mélodie, et notification si Parolia est derrière une autre application
async function prevenir(titre, texte, son = 'arrivee') {
  new Audio(`audio/${son}.mp3`).play().catch(() => {});
  if (document.visibilityState === 'visible') return;
  try {
    if (NATIF) { if ((await NATIF.checkPermissions()).display === 'granted') await NATIF.schedule({ notifications: [{ id: 9998, title: titre, body: texte, ...canalNatif('verset') }] }); return; }
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    (await navigator.serviceWorker.ready).showNotification(titre, { body: texte, icon: 'icons/icon-192.png', badge: 'icons/badge-2.png', tag: 'parolia-salle', renotify: true, vibrate: [200, 100, 200] });
  } catch (e) {}
}
async function notifierAlarme(a) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker?.ready;
    const o = optionsAlarme(a);
    if (reg) await reg.showNotification(o.titre, o); else new Notification(o.titre, o);
  } catch (e) {}
}
function optionsAlarme(a) {
  return {
    titre: traduire('⏰ C\'est l\'heure de prier 🙏'), body: a.note || traduire('Prends un moment avec Dieu.'),
    icon: 'icons/icon-192.png', badge: 'icons/badge-2.png', tag: 'parolia-alarme', renotify: true,
    requireInteraction: true, silent: false, vibrate: [700, 300, 700, 300, 700, 300, 700],
    actions: [{ action: 'prier', title: '🙏 Prier' }], data: { alarme: a.id }
  };
}
function verifierAlarmes() {
  const d = new Date(), maint = d.getHours() * 60 + d.getMinutes(), auj = jourCle();
  if (ALR.actuelle) return;
  const r = etat.alReport;
  if (r && Date.now() >= r.t) {
    delete etat.alReport; sauver();
    const a = (etat.alarmes || []).find(x => x.id === r.id); if (a) return sonnerAlarme(a);
  }
  etat.alFaits = etat.alFaits || {};
  for (const a of etat.alarmes || []) {
    if (a.on === false) continue;
    if (a.j && a.j.length && !a.j.includes(d.getDay())) continue;
    const ecart = maint - minutesDe(a.h), cle = `${auj} ${a.id}`;
    if (ecart >= 0 && ecart <= 2 && !etat.alFaits[cle]) {
      etat.alFaits[cle] = 1;
      for (const k of Object.keys(etat.alFaits)) if (!k.startsWith(auj)) delete etat.alFaits[k];
      sauver(); sonnerAlarme(a); return;
    }
  }
}

/* Agenda du téléphone : sonne même appli fermée */
function prochaineDate(a) {
  const d = new Date(), [h, m] = a.h.split(':').map(Number);
  for (let i = 0; i < 8; i++) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, h, m);
    if (x > d && (!a.j || !a.j.length || a.j.includes(x.getDay()))) return x;
  }
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, h, m);
}
const fmtIcs = x => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}T${String(x.getHours()).padStart(2, '0')}${String(x.getMinutes()).padStart(2, '0')}00`;
const regleAlarme = a => !a.j || !a.j.length ? 'RRULE:FREQ=DAILY'
  : 'RRULE:FREQ=WEEKLY;BYDAY=' + a.j.map(x => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][x]).join(',');
function ouvrirAgenda(a) {
  const deb = prochaineDate(a), fin = new Date(deb.getTime() + 15 * 60 * 1000);
  const titre = '🙏 Prière (Parolia)', desc = (a.note ? a.note + '\n\n' : '') + 'Ouvre Parolia : ' + LIEN_APP;
  const f = el('div', { class: 'al-feuille' },
    el('div', { class: 'al-feuille-boite' },
      el('h3', {}, '📅 Mettre dans l\'agenda'),
      el('p', { class: 'petit' }, 'Ton agenda sonnera à l\'heure de prière, même si Parolia est fermée. Dans l\'agenda, choisis la notification « Au moment de l\'événement ».'),
      el('a', { class: 'btn principal large', target: '_blank', rel: 'noopener',
        href: 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(titre)
          + '&details=' + encodeURIComponent(desc) + '&dates=' + fmtIcs(deb) + '/' + fmtIcs(fin)
          + '&recur=' + encodeURIComponent(regleAlarme(a)) }, 'Google Agenda'),
      el('button', { class: 'btn large', onclick: () => {
        const esc = t => t.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
        const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Parolia//FR', 'BEGIN:VEVENT',
          'UID:parolia-' + a.id + '@parolia', 'DTSTAMP:' + fmtIcs(new Date()), 'DTSTART:' + fmtIcs(deb), 'DTEND:' + fmtIcs(fin),
          regleAlarme(a), 'SUMMARY:' + esc(titre), 'DESCRIPTION:' + esc(desc),
          'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(titre), 'TRIGGER:PT0M', 'END:VALARM',
          'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
        telecharger(new Blob([ics], { type: 'text/calendar' }), 'priere_' + a.h.replace(':', 'h') + '.ics', 'Fichier téléchargé : ouvre-le pour l\'ajouter à ton agenda');
      } }, 'Autre agenda (Samsung…)'),
      el('button', { class: 'al-stop', onclick: () => f.remove() }, 'Fermer')));
  f.addEventListener('click', e => { if (e.target === f) f.remove(); });
  document.body.append(f);
}
const enBase64 = blob => new Promise((ok, ko) => { const l = new FileReader(); l.onload = () => ok(l.result.split(',')[1]); l.onerror = () => ko(l.error); l.readAsDataURL(blob); });
// true = partagé (ou annulé par la personne), false = partage impossible ici
async function partagerFichier(fichier, texte) {
  mission('partager');
  if (PONT) { try { await PONT.partager({ texte, nom: fichier.name, type: fichier.type, donnees: await enBase64(fichier) }); return true; } catch (e) { return false; } }
  if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier], text: texte }); return true; } catch (e) { return e.name === 'AbortError'; }
  }
  return false;
}
async function telecharger(blob, nom, message) {
  if (EST_APPLI) {
    try {
      if (!PONT) throw new Error('ancienne version');
      await PONT.enregistrer({ nom, type: blob.type.split(';')[0], donnees: await enBase64(blob) });
      toast(message);
    } catch (e) { toast(PONT ? 'Enregistrement impossible sur cet appareil' : 'Mets Parolia à jour dans le Play Store pour enregistrer ce fichier'); }
    return;
  }
  const u = URL.createObjectURL(blob), l = el('a', { href: u, download: nom });
  document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); toast(message);
}
/* Copie des alarmes et des prières dans le téléphone (fichier texte) */
function copieNotes() {
  const L = ['PAROLIA — Mes alarmes et mes prières', 'Copie du ' + new Date().toLocaleString(locale()), '', '⏰ ALARMES DE PRIÈRE'];
  (etat.alarmes || []).forEach(a => L.push(`• ${a.h} — ${texteJours(a.j)}${a.on === false ? ' (coupée)' : ''}${a.note ? '\n  ' + a.note : ''}`));
  if (!(etat.alarmes || []).length) L.push('(aucune)');
  L.push('', '✍️ CARNET DE PRIÈRE');
  [...(etat.prieres || [])].reverse().forEach(p => L.push(`• ${new Date(p.d).toLocaleDateString(locale())}${p.ex ? ' ✓ exaucée' : ''}\n  ${p.t || '(prière vocale)'}`));
  if (!(etat.prieres || []).length) L.push('(aucune)');
  telecharger(new Blob([L.join('\n')], { type: 'text/plain;charset=utf-8' }), 'parolia_mes_prieres.txt', 'Copie enregistrée dans Téléchargements 💾');
}

/* ================= Thèmes au choix ================= */
const STYLES_APPLI = [
  { id: '', nom: 'Lumière', desc: 'Blanc et bleu', c: ['#f4f7fc', '#1f4fd1', '#d99a2b'], meta: '#f4f7fc' },
  { id: 'nuit', nom: 'Nuit', desc: 'Sombre et élégant', c: ['#101014', '#6d8bff', '#f3f3f6'], meta: '#101014' },
  { id: 'or', nom: 'Or', desc: 'Sombre et doré', c: ['#14110d', '#e2b766', '#fff1c4'], meta: '#14110d' },
  { id: 'rose', nom: 'Rose', desc: 'Doux et lumineux', c: ['#fdf4f7', '#d6457a', '#f0a35e'], meta: '#fdf4f7' },
  { id: 'nature', nom: 'Nature', desc: 'Vert et paisible', c: ['#f3f8f2', '#2f8a4f', '#d8a43a'], meta: '#f3f8f2' },
  { id: 'royal', nom: 'Royal', desc: 'Violet profond', c: ['#151027', '#9a7bff', '#ffd27a'], meta: '#151027' }
];
function appliquerTheme(id) {
  if (id) document.documentElement.dataset.theme = id; else delete document.documentElement.dataset.theme;
  const t = STYLES_APPLI.find(x => x.id === (id || '')) || STYLES_APPLI[0];
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.meta);
  // appli Android : heure et batterie en clair sur un thème sombre, en foncé sur un thème clair
  if (EST_APPLI) window.Capacitor.Plugins?.SystemBars?.setStyle?.({ style: ['nuit', 'or', 'royal'].includes(t.id) ? 'DARK' : 'LIGHT' })?.catch?.(() => {});
}
function afficherThemes() {
  const z = $('#pThemes'); if (!z) return; z.innerHTML = '';
  STYLES_APPLI.forEach(t => {
    const b = el('button', { class: 'theme-choix' + ((etat.theme || '') === t.id ? ' on' : ''), type: 'button',
      onclick: () => { etat.theme = t.id; sauver(); appliquerTheme(t.id); afficherThemes(); vibrer(15); toast(`Thème ${t.nom} ✨`); } },
      el('span', { class: 'theme-apercu', style: `background:${t.c[0]}` },
        el('i', { style: `background:${t.c[1]}` }), el('i', { style: `background:${t.c[2]}` })),
      el('b', {}, t.nom), el('small', {}, t.desc));
    z.append(b);
  });
}
appliquerTheme(etat.theme || '');


/* ================= Versions de la Bible (libres de droits) ================= */
const VERSIONS = [
  { id: '', court: 'LSG', nom: 'Louis Segond 1910', langue: 'Français', lang: 'fr-FR' },
  { id: 'darby', court: 'DBY', nom: 'Darby 1885', langue: 'Français', lang: 'fr-FR' },
  { id: 'martin', court: 'MAR', nom: 'David Martin 1744', langue: 'Français', lang: 'fr-FR' },
  { id: 'crampon', court: 'CRA', nom: 'Crampon 1923 (catholique)', langue: 'Français', lang: 'fr-FR' },
  { id: 'kjv', court: 'KJV', nom: 'King James Version', langue: 'English', lang: 'en-GB' },
  { id: 'rv1909', court: 'RV', nom: 'Reina-Valera 1909', langue: 'Español', lang: 'es-ES' },
  { id: 'livre', court: 'BL', nom: 'Bíblia Livre', langue: 'Português', lang: 'pt-BR' }
];
VERSIONS.push(...LANGUES_BIBLE.map(b => ({ ...b, court: b.court })));
const cacheVersions = {};
const versionActuelle = () => VERSIONS.find(v => v.id === (etat.version || '')) || VERSIONS[0];
async function chargerVersion(n) {
  const v = versionActuelle(); if (!v.id) return chargerLivre(n);
  const cle = v.id + n;
  if (!cacheVersions[cle]) cacheVersions[cle] = await lireBible(v.id, n);
  return cacheVersions[cle];
}
async function prendreVersion(v) {
  etat.version = v.id; sauver(); toast(`Version : ${v.nom} 📖`);
  if (V.actif) arreterVoix();
  const [b, c] = etat.dernier || [];
  if ($('#lireEcouter') && !$('#lireEcouter').classList.contains('cache') && b) ouvrirChapitre(b, c); else afficherLivres();
}
// Toutes les versions et les langues, avec leur drapeau, en haut de la Bible
function bandeVersions() {
  const ici = versionActuelle();
  const carte = v => el('button', { class: 'bv-carte' + (v === ici ? ' on' : ''), type: 'button', 'aria-pressed': String(v === ici), onclick: () => { if (v !== ici) prendreVersion(v); } },
    drapeau(v.id), el('b', { 'data-brut': '' }, v.z ? v.nom : v.nom.replace(/^David /, '').replace(/ \(.*/, '')), el('small', {}, v.z ? v.langue.replace(/ \(.*/, '') : v.langue));
  const b = el('div', { class: 'bv-bande' },
    el('button', { class: 'bv-carte bv-toutes', type: 'button', onclick: choisirLangue }, el('span', { class: 'drapeau dr-monde' }, svgIc('i-globe')), el('b', {}, 'Toutes'), el('small', {}, `${VERSIONS.length} Bibles`)),
    ...(ici.z ? [carte(ici)] : []), ...VERSIONS.filter(v => !v.z).map(carte));
  requestAnimationFrame(() => { const on = b.querySelector('.on'); if (on && on.offsetLeft + on.offsetWidth > b.clientWidth) b.scrollLeft = on.offsetLeft - 120; });
  return b;
}
function choisirVersion() {
  const f = el('div', { class: 'al-feuille' }), ici = versionActuelle(), grille = el('div', { class: 'lg-grille' });
  VERSIONS.filter(x => !x.z || x === ici).forEach(v => grille.append(el('button', { class: 'lg-tuile' + (v === ici ? ' on' : ''), onclick: () => { f.remove(); prendreVersion(v); } },
    drapeau(v.id), el('b', { 'data-brut': '' }, v.nom), el('small', {}, v.langue))));
  grille.append(el('button', { class: 'lg-tuile', onclick: () => { f.remove(); choisirLangue(); } }, el('span', { class: 'drapeau dr-monde' }, svgIc('i-globe')), el('b', {}, 'Toutes les autres langues')));
  f.append(el('div', { class: 'al-feuille-boite version-boite' }, el('h3', {}, 'Choisis ta version'), grille,
    ici.lic ? el('p', { class: 'petit' }, `Texte : ${ici.nom}, ${ici.lic}, via eBible.org`) : '',
    el('p', { class: 'petit' }, 'Ces versions sont libres de droits. Les versions récentes (Segond 21, Semeur, TOB…) appartiennent à leurs éditeurs.'),
    el('button', { class: 'al-stop', onclick: () => f.remove() }, 'Fermer')));
  f.addEventListener('click', e => { if (e.target === f) f.remove(); });
  document.body.append(f);
}

/* ================= Écriture de la Bible au choix ================= */
const POLICES = [
  { id: '', nom: 'Garamond', f: "'EB Garamond'" },
  { id: 'cormorant', nom: 'Cormorant', f: "'Cormorant Garamond'" },
  { id: 'literata', nom: 'Literata', f: "'Literata'" },
  { id: 'playfair', nom: 'Playfair', f: "'Playfair Display'" },
  { id: 'lora', nom: 'Lora', f: "'Lora'" },
  { id: 'moderne', nom: 'Moderne', f: "'Jakarta'" }
];
function afficherPolices() {
  const z = $('#pPolices'); if (!z) return; z.innerHTML = '';
  POLICES.forEach(p => z.append(el('button', { type: 'button', class: 'police-choix' + ((etat.police || '') === p.id ? ' on' : ''),
    onclick: () => {
      etat.police = p.id; sauver();
      if (p.id) document.documentElement.dataset.police = p.id; else delete document.documentElement.dataset.police;
      afficherPolices(); vibrer(10);
    } }, el('span', { style: `font-family:${p.f},serif` }, 'Aa'), el('small', {}, p.nom))));
}

/* Bloquer le zoom avec deux doigts et le double-tap (comme une vraie appli) */
(() => {
  const non = e => { e.preventDefault(); };
  document.addEventListener('gesturestart', non, { passive: false });
  document.addEventListener('gesturechange', non, { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  // Rotation : on autorise toutes les orientations quand c'est possible
  try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) {}
})();

/* ================= Communauté ================= */
// Réseau chrétien (Supabase). Vide = l'ancienne Communauté reste. La clé est la clé publique « publishable ».
// Pas encore ouvert à tous : le lien …/#reseau-essai l'allume sur un appareil, #reseau-fin l'éteint.
const RESEAU = { url: 'https://dbkxguibwothuporljqa.supabase.co', cle: 'sb_publishable_2QXDuxZFrTCoMs2Gdr8aPw_MQmJAut2' };
const BASE = { ...RESEAU }; // églises, prière ensemble, invitations : ouverts à tous, sans compte
async function rpc(nom, donnees) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
  try {
    const r = await fetch(`${BASE.url}/rest/v1/rpc/${nom}`, { method: 'POST', headers: { apikey: BASE.cle, 'Content-Type': 'application/json' }, body: JSON.stringify(donnees), signal: c.signal });
    if (!r.ok) throw new Error(r.status === 404 ? 'absente' : 'serveur');
    return r.status === 204 ? null : await r.json();
  } finally { clearTimeout(t); }
}
try {
  if (location.hash === '#reseau-essai') localStorage.setItem('parolia-essai', '1');
  if (location.hash === '#reseau-fin') localStorage.removeItem('parolia-essai');
  if (!localStorage.getItem('parolia-essai')) RESEAU.url = '';
} catch (e) { RESEAU.url = ''; }
async function lancerReseau() {
  const v = $('#v-commu');
  if (!$('#reseau')) {
    $('#commuMsg').classList.add('cache'); $('#commuRafraichir').onclick = () => allerR(R.page);
    v.querySelector('.commu-intro').remove();
    $('#commuOnglets').replaceChildren(...[['fil', 'Fil'], ['groupes', 'Groupes'], ['defis', 'Défis'], ['profil', 'Profil']].map(([k, t]) => el('button', { 'data-r': k, onclick: () => { if (R.moi || k === 'defis') allerR({ nom: k }); } }, t, k === 'defis' ? el('b', { id: 'defiBadge', class: 'cache' }) : null)));
    v.append(el('div', { id: 'reseau' }));
  }
  if (typeof ouvrirReseau !== 'function') await new Promise(ok => { const s = document.createElement('script'); s.src = 'reseau.js?v=5.88'; s.onload = ok; s.onerror = () => { s.remove(); ok(); }; document.head.append(s); });
  if (typeof ouvrirReseau !== 'function') { $('#reseau').replaceChildren(el('div', { class: 'commu-vide' }, el('h3', {}, 'Pas de connexion'), el('p', {}, 'Vérifie ta connexion internet, puis réessaie.'), el('button', { class: 'btn principal', onclick: lancerReseau }, 'Réessayer'))); return; }
  ouvrirReseau();
}
const COM = { posts: [], reponses: [], filtre: '', type: 'priere', minuteur: null, ouverts: {}, charge: false };
const TYPES_COM = {
  priere: ['🙏', 'Prière', 'Partage un sujet de prière avec la communauté…'],
  temoignage: ['✨', 'Témoignage', 'Raconte ce que Dieu a fait pour toi…'],
  question: ['❓', 'Question', 'Pose une question sur la Bible ou la foi…'],
  encouragement: ['💛', 'Encouragement', 'Écris un mot pour encourager les autres…']
};
const ERREURS_COM = {
  lien: 'Les liens ne sont pas autorisés dans la communauté 🙏',
  contact: 'Pour ta sécurité, ne partage ni numéro, ni email, ni adresse 🙏',
  refuse: 'Ce message n\'a pas été accepté. Reste bienveillant et respectueux 🙏',
  limite: 'Tu as beaucoup publié aujourd\'hui. Reviens demain 🙏',
  compte: 'Connecte-toi avec ton email pour publier.',
  vide: 'Ton message est trop court.',
  occupe: 'La vérification des messages est occupée. Réessaie dans une minute 🙏',
  reseau: 'Pas de connexion internet.',
  serveur: 'Le serveur Parolia ne répond pas. Réessaie plus tard 🙏'
};
const ilYa = t => {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return 'à l\'instant';
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  if (s < 604800) return `il y a ${Math.floor(s / 86400)} j`;
  return new Date(t).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
};
const couleurNom = n => `hsl(${[...(n || '?')].reduce((a, c) => a + c.charCodeAt(0), 0) * 37 % 360} 62% 52%)`;
const prie = () => (etat.commuPrie = etat.commuPrie || {});
const reponseEnCours = () => [...document.querySelectorAll('#commuFil input')].some(i => i.value || i === document.activeElement);
async function chargerCommu(silence = false) {
  if (COM.charge) { if (!silence) COM.encore = true; return; } COM.charge = true;
  const r = await serveur('commu_lire', { email: etat.email });
  COM.charge = false;
  if (COM.encore) { COM.encore = false; if (r.ok) return chargerCommu(); } // un message vient d'être publié : on relit
  if (r.ok) {
    COM.posts = r.posts || []; COM.reponses = r.reponses || []; COM.erreur = ''; COM.vieux = false;
    try { localStorage.setItem('parolia-commu', JSON.stringify({ p: COM.posts.slice(0, 60), r: COM.reponses.slice(0, 200) })); } catch (e) {}
  }
  else {
    const err = r.erreur === 'reseau' || r.erreur === 'serveur' ? r.erreur : 'bientot';
    if (COM.posts.length) { if (!silence) toast(ERREURS_COM[err] || ERREURS_COM.serveur); } // on garde les messages déjà affichés
    else {
      // Rien à l'écran : les derniers messages gardés sur l'appareil, sinon l'explication
      let g = null; try { g = JSON.parse(localStorage.getItem('parolia-commu')); } catch (e) {}
      if (g?.p?.length) { COM.posts = g.p; COM.reponses = g.r || []; COM.erreur = ''; } else COM.erreur = err;
    }
    COM.vieux = COM.posts.length ? err : false;
  }
  if (r.ok) PIECES.chercher([...COM.posts, ...COM.reponses].map(x => x.id)).then(neuf => { if (neuf && !reponseEnCours()) dessinerCommu(); });
  if (r.ok) PORTRAITS.chercher('commu', [...COM.posts, ...COM.reponses].map(x => x.id)).then(neuf => { if (neuf && !reponseEnCours()) dessinerCommu(); });
  // ne pas effacer une réponse en train d'être écrite
  if (silence && reponseEnCours()) return;
  if ($('#v-commu').classList.contains('active')) dessinerCommu();
  else if (!silence) dessinerCommu();
}
function afficherCommu() { cartesCommu();
  if (RESEAU.url) { lancerReseau(); return; }
  if (DEFI.onglet === 'defis') dessinerDefis();
  if (DEFI.onglet === 'videos') { dessinerVideos(); chargerVideos(); }
  chargerDefis();
  document.querySelectorAll('#commuTypes button').forEach(b => b.classList.toggle('on', b.dataset.t === COM.type));
  if (!COM.posts.length && !COM.erreur) $('#commuFil').replaceChildren(...[0, 1, 2].map(() => el('div', { class: 'commu-post squelette' }, el('i'), el('i'), el('i'))));
  else dessinerCommu();
  chargerCommu();
  clearInterval(COM.minuteur);
  COM.minuteur = setInterval(() => { if (document.visibilityState === 'visible') chargerCommu(true); }, 25000);
}
// Montre ce que répond chaque serveur, pour savoir quoi réparer
async function verifierServeurs(bouton) {
  bouton.disabled = true; bouton.textContent = 'Vérification…';
  const actions = [['Messages', 'commu_lire'], ['Défis', 'defi_lire'], ['Lectures', 'lec_lire']];
  const lignes = await Promise.all(SERVEURS.map(async (url, i) => {
    const res = await Promise.all(actions.map(async ([nom, a]) => {
      const r = await appelServeur(url, a, { email: etat.email });
      return `${nom} : ${r.ok ? 'OK' : String(r.detail || r.erreur || 'refusé').slice(0, 140)}`;
    }));
    return `Serveur ${i + 1} (…${url.slice(-10, -5)})\n${res.join('\n')}`;
  }));
  const version = ($('#v-param')?.textContent.match(/version ([\d.]+)/) || [])[1] || '?';
  bouton.replaceWith(el('pre', { class: 'commu-detail' }, `Parolia ${version}\n\n${lignes.join('\n\n')}`));
}
function dessinerCommu() {
  const fil = $('#commuFil');
  if (COM.erreur) {
    fil.replaceChildren(el('div', { class: 'commu-vide' }, el('div', { class: 'commu-vide-ic' }, COM.erreur === 'reseau' ? '📡' : '🕊️'),
      el('h3', {}, COM.erreur === 'reseau' ? 'Pas de connexion' : COM.erreur === 'serveur' ? 'Le serveur ne répond pas' : 'La communauté s\'ouvre bientôt'),
      el('p', {}, COM.erreur === 'reseau' ? 'Vérifie ta connexion internet, puis réessaie.' : COM.erreur === 'serveur' ? 'Parolia réessaie tout seul. Tu peux aussi toucher « Réessayer ».' : 'Encore un petit instant : la communauté Parolia se prépare.'),
      el('button', { class: 'btn principal', onclick: e => { e.currentTarget.disabled = true; chargerCommu(); } }, 'Réessayer'),
      COM.erreur === 'reseau' ? null : el('button', { class: 'commu-verif', onclick: e => verifierServeurs(e.currentTarget) }, 'Voir pourquoi')));
    return;
  }
  const liste = COM.posts.filter(p => (!COM.filtre || p.type === COM.filtre) && visibleCommu(p));
  if (!liste.length) {
    fil.replaceChildren(el('div', { class: 'commu-vide' }, el('div', { class: 'commu-vide-ic' }, '🌱'),
      el('h3', {}, 'Sois le premier !'), el('p', {}, 'Partage une prière ou un témoignage pour commencer la communauté.')));
    return;
  }
  fil.replaceChildren(COM.vieux ? el('p', { class: 'petit commu-vieux' }, COM.vieux === 'reseau' ? 'Pas de connexion internet.' : 'Le serveur ne répond pas', ' ', 'Voici les derniers messages gardés.') : '', ...liste.map(carteCommu));
}
// Ni signalé par moi, ni écrit par une personne que j'ai bloquée
const visibleCommu = p => !(etat.commuCaches || []).includes(p.id) && (p.moi || !(etat.personnesBloquees || []).includes(PORTRAITS.code(p.id)));
function avatarCommu(p) {
  const photo = p.moi && etat.photo ? etat.photo : PORTRAITS.de(p.id);
  const lettre = (p.prenom || '?').trim().charAt(0).toUpperCase();
  // La lettre reste dessous : elle se voit si la photo ne se charge pas
  return el('span', { class: 'commu-av', style: `background-color:${couleurNom(p.prenom)}` }, lettre,
    photo ? el('img', { src: photo, alt: '', onerror: e => e.currentTarget.remove() }) : '');
}
function carteCommu(p) {
  const [ic, nomType] = TYPES_COM[p.type] || TYPES_COM.encouragement;
  const reps = COM.reponses.filter(r => r.parent === p.id && visibleCommu(r));
  const dejaPrie = !!prie()[p.id];
  const boutonPrier = el('button', { class: 'commu-act' + (dejaPrie ? ' on' : ''), onclick: async e => {
    const b = e.currentTarget, annuler = !!prie()[p.id];
    if (annuler) delete prie()[p.id]; else prie()[p.id] = 1;
    p.prieres = Math.max(0, p.prieres + (annuler ? -1 : 1)); sauver();
    b.classList.toggle('on', !annuler); b.querySelector('b').textContent = p.prieres || '';
    if (!annuler) { mission('commu'); vibrer(15); b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 500); toast(p.type === 'priere' ? 'Merci de prier pour ce sujet 🙏' : 'Amen 🙏'); }
    serveur('commu_prier', { id: p.id, annuler });
  } }, p.type === 'priere' ? '🙏 Je prie' : '🙌 Amen', el('b', {}, p.prieres ? String(p.prieres) : ''));
  const zoneRep = el('div', { class: 'commu-reponses' + (COM.ouverts[p.id] ? '' : ' cache') },
    ...reps.map(r => el('div', { class: 'commu-rep' }, avatarCommu(r),
      el('div', {}, el('p', { class: 'commu-rep-tete' }, el('b', {}, r.prenom), el('small', {}, ' · ' + ilYa(r.t))), PIECES.texte(r) ? el('p', {}, r.texte) : '', PIECES.vue(r)),
      el('button', { class: 'commu-act commu-plus', 'aria-label': 'Plus', onclick: () => menuCommu(r) }, '⋯'))),
    formReponse(p));
  const plus = el('button', { class: 'commu-act commu-plus', 'aria-label': 'Plus', onclick: () => menuCommu(p) }, '⋯');
  return el('article', { class: `commu-post t-${p.type}` },
    el('div', { class: 'commu-tete' }, avatarCommu(p),
      el('div', { class: 'commu-qui' }, el('b', {}, p.prenom + (p.moi ? ' (toi)' : '')), el('small', {}, ilYa(p.t))),
      el('span', { class: 'commu-badge' }, `${ic} ${nomType}`)),
    PIECES.texte(p) ? el('p', { class: 'commu-texte' }, p.texte) : '', PIECES.vue(p),
    el('div', { class: 'commu-actions' }, boutonPrier,
      el('button', { class: 'commu-act', onclick: () => { COM.ouverts[p.id] = !COM.ouverts[p.id]; zoneRep.classList.toggle('cache'); if (COM.ouverts[p.id]) zoneRep.querySelector('input')?.focus(); } },
        '💬 Répondre', el('b', {}, reps.length ? String(reps.length) : '')),
      plus),
    zoneRep);
}
function formReponse(p) {
  const champ = el('input', { type: 'text', maxlength: '400', placeholder: `Répondre à ${p.prenom}…` });
  const f = el('form', { class: 'commu-rep-form', onsubmit: async e => {
    e.preventDefault(); const t = champ.value.trim(); if (!t) return;
    if (!etat.email) { toast(ERREURS_COM.compte); return; }
    const btn = f.querySelector('button'); btn.disabled = true;
    const r = await serveur('commu_poster', { email: etat.email, prenom: etat.prenom, type: p.type, texte: t, parent: p.id });
    btn.disabled = false;
    if (r.ok) { champ.value = ''; COM.ouverts[p.id] = true; toast('Réponse publiée 💬'); mission('commu'); chargerCommu(); PORTRAITS.proposer(); }
    else toast(ERREURS_COM[r.erreur] || 'Impossible de publier pour le moment');
  } }, champ, el('button', { class: 'ia-envoyer', 'aria-label': 'Envoyer' }, '➤'));
  PIECES.microReponse(f, champ, p);
  return f;
}
function menuCommu(p) {
  const f = el('div', { class: 'al-feuille' });
  const fermer = () => f.remove();
  const boite = el('div', { class: 'al-feuille-boite' }, el('h3', {}, `Message de ${p.prenom}`),
    el('button', { class: 'btn large', onclick: () => { fermer(); partagerTexte(`${p.texte}\n\n— ${p.prenom}, communauté Parolia\n${LIEN_APP}`); } }, '📤 Partager'),
    p.moi ? el('button', { class: 'btn large', onclick: async () => {
      if (!confirm('Supprimer ton message ?')) return;
      fermer(); const r = await serveur('commu_supprimer', { id: p.id, email: etat.email });
      if (r.ok) { COM.posts = COM.posts.filter(x => x.id !== p.id); COM.reponses = COM.reponses.filter(x => x.id !== p.id); dessinerCommu(); toast('Message supprimé'); } else toast('Impossible de supprimer');
    } }, '🗑️ Supprimer mon message')
      : el('button', { class: 'btn large', onclick: async () => {
        fermer(); etat.commuCaches = [...(etat.commuCaches || []), p.id]; sauver();
        dessinerCommu(); toast('Merci, le message est signalé et caché pour toi 🛡️');
        serveur('commu_signaler', { id: p.id, email: etat.email });
      } }, '🚩 Signaler ce message'),
    !p.moi && PORTRAITS.code(p.id) ? el('button', { class: 'btn large', onclick: () => {
      if (!confirm(`Ne plus voir les messages de ${p.prenom} ?`)) return;
      fermer(); PORTRAITS.bloquer(p.id); dessinerCommu();
    } }, '🚫 Bloquer cette personne') : null,
    !p.moi && PORTRAITS.de(p.id) ? el('button', { class: 'btn large', onclick: () => { fermer(); PORTRAITS.signaler(p.id); dessinerCommu(); } }, '🚩 Signaler sa photo') : null,
    el('button', { class: 'al-stop', onclick: fermer }, 'Fermer'));
  f.append(boite); f.addEventListener('click', e => { if (e.target === f) fermer(); });
  document.body.append(f);
}
function brancherCommu() {
  if (!$('#commuPublier')) return;
  document.querySelectorAll('#commuOnglets button').forEach(b => b.onclick = () => ongletCommu(b.dataset.o));
  document.querySelectorAll('#commuTypes button').forEach(b => b.onclick = () => {
    COM.type = b.dataset.t; document.querySelectorAll('#commuTypes button').forEach(x => x.classList.toggle('on', x === b));
    $('#commuTexte').placeholder = TYPES_COM[COM.type][2];
  });
  PIECES.brancher();
  $('#commuFiltres').onchange = e => { COM.filtre = e.target.value; dessinerCommu(); };
  $('#commuTexte').onfocus = () => $('.commu-ecrire').classList.add('ouvert');
  $('#commuTexte').oninput = e => { $('#commuCompte').textContent = `${e.target.value.length} / 600`; };
  $('#commuRafraichir').onclick = () => { chargerCommu(); toast('Actualisé ✓'); };
  $('#commuPublier').onclick = async () => {
    const t = $('#commuTexte').value.trim();
    if (t.length < 3) { toast('Écris d\'abord ton message ✍️'); return; }
    if (!etat.email) { toast(ERREURS_COM.compte); return; }
    const b = $('#commuPublier'); b.disabled = true; b.textContent = 'Vérification…';
    const r = await serveur('commu_poster', { email: etat.email, prenom: etat.prenom, type: COM.type, texte: t });
    b.disabled = false; b.textContent = 'Publier';
    if (r.ok) { $('#commuTexte').value = ''; $('#commuCompte').textContent = '0 / 600'; fete(); toast('Publié dans la communauté 🎉'); mission('commu'); chargerCommu(); PORTRAITS.proposer(); }
    else toast(r.erreur === 'action inconnue' ? 'La communauté s\'ouvre bientôt 🕊️' : (ERREURS_COM[r.erreur] || 'Impossible de publier pour le moment'));
  };
}


/* ================= Fête de bienvenue (1re connexion) ================= */
function feteBienvenue() {
  const prenom = etat.prenom || 'toi';
  const lignes = [
    ['grand', `Bienvenue, ${prenom} ✨`],
    ['', 'Tu fais maintenant partie de la grande famille Parolia.'],
    ['verset', '« Car je connais les projets que j\'ai formés sur vous, dit l\'Éternel, projets de paix et non de malheur, afin de vous donner un avenir et de l\'espérance. »'],
    ['ref', 'Jérémie 29:11'],
    ['', 'Chaque jour, Dieu a une parole pour toi. Ne lâche rien : ta foi va grandir. 🌱'],
    ['doux', 'Nous espérons de tout cœur que tu ne seras pas déçu, et que Parolia t\'aidera à marcher avec Dieu. 🙏']
  ];
  const cv = el('canvas', { class: 'fete-ciel' });
  const boite = el('div', { class: 'fete-boite' },
    el('img', { class: 'fete-logo', src: 'icons/app.webp', alt: '' }),
    ...lignes.map(([c, t]) => el('p', { class: 'fete-l ' + c }, t)));
  const bouton = el('button', { class: 'btn principal large fete-go' }, 'Commencer mon aventure 🚀');
  const o = el('div', { class: 'fete' }, cv, boite, bouton);
  document.body.append(o);
  // Paillettes dorées et bleues
  const ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
  const taille = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
  taille(); addEventListener('resize', taille);
  const couleurs = ['#ffd98a', '#ffffff', '#e8b452', '#8fb2ff', '#ffe9b8', '#4a7ff2', '#f7c6ff'];
  const P = [];
  const jet = (x, y, n, force) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = force * (0.3 + Math.random());
    P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - force * .5, r: 1.5 + Math.random() * 3.5, c: couleurs[i % couleurs.length], vie: 1, rot: Math.random() * 6, f: Math.random() < .5 }); } };
  let actif = true;
  const W = () => cv.width, H = () => cv.height;
  jet(W() * .5, H() * .38, 260, 10 * dpr);
  [700, 2600, 4800, 7000].forEach((d, k) => setTimeout(() => { if (!actif) return; jet(W() * (k % 2 ? .82 : .18), H() * .32, 90, 7 * dpr); jet(W() * (k % 2 ? .18 : .82), H() * .5, 60, 6 * dpr); }, d));
  const boucle = t => {
    if (!actif) return;
    ctx.clearRect(0, 0, W(), H());
    if (Math.random() < .35) P.push({ x: Math.random() * W(), y: -10, vx: (Math.random() - .5) * dpr, vy: (1 + Math.random() * 1.5) * dpr, r: 1 + Math.random() * 2.5, c: couleurs[(Math.random() * couleurs.length) | 0], vie: 1, rot: 0, f: Math.random() < .5, pluie: 1 });
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.x += p.vx; p.y += p.vy; p.vy += p.pluie ? 0 : .12 * dpr; p.vx *= .99; p.rot += .1;
      if (!p.pluie) p.vie -= .006;
      if (p.vie <= 0 || p.y > H() + 20) { P.splice(i, 1); continue; }
      const sc = .6 + .4 * Math.sin(t / 120 + i);
      ctx.globalAlpha = Math.max(0, p.vie) * (p.pluie ? .8 : 1);
      ctx.fillStyle = p.c;
      if (p.f) { // étoile scintillante
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath();
        const r = p.r * dpr * 1.6 * sc;
        for (let k = 0; k < 4; k++) { ctx.lineTo(0, -r); ctx.rotate(Math.PI / 4); ctx.lineTo(0, -r * .3); ctx.rotate(Math.PI / 4); }
        ctx.fill(); ctx.restore();
      } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * dpr * sc, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
  // Petite mélodie de fête
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => clocheNote(ac, f, ac.currentTime + 0.1 + i * 0.16, 0.18));
    setTimeout(() => ac.close(), 4000);
  } catch (e) {}
  vibrer([30, 40, 30, 40, 80]);
  // Les phrases apparaissent une à une
  const ps = [...boite.querySelectorAll('.fete-l')];
  ps.forEach((p, i) => setTimeout(() => p.classList.add('vu'), 600 + i * 1300));
  setTimeout(() => bouton.classList.add('vu'), 600 + ps.length * 1300);
  bouton.onclick = () => {
    actif = false; removeEventListener('resize', taille);
    o.classList.add('fin'); setTimeout(() => o.remove(), 600); fete && fete();
  };
}

/* ================= Guide d'installation en images (v5.16) ================= */
const GUIDE_INST = {
  android: [
    { t: 'Ouvre le lien dans Chrome', d: 'Ouvre l’application Chrome et tape l’adresse de Parolia dans la barre du haut (pas dans Google).', e: 'adresse' },
    { t: 'Touche les 3 points ⋮', d: 'Tout en haut à droite de Chrome.', e: 'points' },
    { t: '« Installer et créer un raccourci »', d: 'Descends un peu dans le menu et touche ce bouton. (Si le lien s’est ouvert depuis WhatsApp, le menu est plus court, mais le bouton est le même.)', e: 'menu' },
    { t: 'Touche « Installer »', d: 'Une petite fenêtre s’ouvre : touche « Installer ».', e: 'confirmer' },
    { t: 'C’est prêt ! 🎉', d: 'L’icône Parolia apparaît sur ton écran d’accueil. Ouvre-la comme une vraie appli.', e: 'accueil' }
  ],
  iphone: [
    { t: 'Ouvre Safari', d: 'Sur iPhone, ouvre Safari (la boussole bleue) et tape l’adresse de Parolia.', e: 'adresse' },
    { t: 'Touche « Partager »', d: 'En bas de l’écran, touche le carré avec une flèche vers le haut.', e: 'partager' },
    { t: '« Sur l’écran d’accueil »', d: 'Fais défiler un peu et touche « Sur l’écran d’accueil ».', e: 'menuIos' },
    { t: 'Touche « Ajouter »', d: 'En haut à droite, touche « Ajouter ».', e: 'ajouter' },
    { t: 'C’est prêt ! 🎉', d: 'L’icône Parolia apparaît sur ton écran d’accueil.', e: 'accueil' }
  ]
};

function ecranGuide(e, os) {
  const dom = LIEN_APP.replace(/^https?:\/\//, '').split('/')[0];
  const t = el('div', { class: 'gi-tel gi-' + os });
  const etat_ = el('div', { class: 'gi-etat' }, el('span', {}, '9:41'), el('span', {}, '▾ ◢ ▮'));
  if (e === 'accueil') {
    const apps = ['📷', '💬', '🎵', '📞', '⚙️', '🗓️', '🧭', ''];
    const grille = el('div', { class: 'gi-maison' });
    apps.forEach((a, i) => grille.append(i === 5
      ? el('div', { class: 'gi-app gi-vise' }, el('img', { src: 'icons/app.webp', alt: '' }), el('small', {}, 'Parolia'))
      : el('div', { class: 'gi-app' }, el('span', {}, a), el('small', {}, ''))));
    t.append(etat_, el('div', { class: 'gi-heure' }, '9:41'), grille);
    return t;
  }
  const page = el('div', { class: 'gi-page' }, el('img', { src: 'img/guide/page.webp', alt: '' }));
  if (os === 'android') {
    const cibles = { adresse: [30.7, 7, 46, 3.9], points: [92.4, 7, 6.6, 3.9], menu: [45.7, 86.4, 51.6, 4.6] };
    const r = el('div', { class: 'gi-tel gi-reel' }, el('img', { src: 'img/guide/' + (e === 'menu' ? 'chrome_menu' : 'chrome_page') + '.webp', alt: '' }));
    const c = cibles[e];
    if (c) r.append(el('span', { class: 'gi-cible gi-vise', style: 'left:' + c[0] + '%;top:' + c[1] + '%;width:' + c[2] + '%;height:' + c[3] + '%' }));
    if (e === 'confirmer') r.append(el('div', { class: 'gi-voile' }), el('div', { class: 'gi-dialogue' },
      el('p', {}, 'Installer l’application'),
      el('div', { class: 'gi-mini' }, el('img', { src: 'icons/app.webp', alt: '' }), el('div', {}, el('b', {}, 'Parolia'), el('small', {}, dom))),
      el('div', { class: 'gi-btns' }, el('span', {}, 'Annuler'), el('span', { class: 'gi-vise gi-ok' }, 'Installer'))));
    return r;
  }
  t.append(etat_, page);
  if (e === 'menuIos') t.append(el('div', { class: 'gi-voile' }), el('div', { class: 'gi-menu ios' },
    el('div', { class: 'gi-mini' }, el('img', { src: 'icons/app.webp', alt: '' }), el('div', {}, el('b', {}, 'Parolia'), el('small', {}, dom))),
    el('div', {}, 'Copier'), el('div', {}, 'Ajouter à la liste de lecture'), el('div', {}, 'Ajouter un signet'), el('div', {}, 'Ajouter aux favoris'),
    el('div', { class: 'gi-vise' }, 'Sur l’écran d’accueil  ⊞'), el('div', {}, 'Imprimer')));
  if (e === 'ajouter') t.append(el('div', { class: 'gi-voile' }), el('div', { class: 'gi-ios-ajout' },
    el('div', { class: 'gi-ios-tete' }, el('span', {}, 'Annuler'), el('b', {}, 'Ajouter à l’écran'), el('span', { class: 'gi-vise gi-ok' }, 'Ajouter')),
    el('div', { class: 'gi-mini' }, el('img', { src: 'icons/app.webp', alt: '' }), el('div', {}, el('b', {}, 'Parolia'), el('small', {}, dom)))));
  t.append(el('div', { class: 'gi-barre bas' }, el('span', { class: 'gi-adr' + (e === 'adresse' ? ' gi-vise' : '') }, 'ᴀA  ' + dom + '  ↻')),
    el('div', { class: 'gi-ios-outils' }, el('span', {}, '‹'), el('span', {}, '›'),
      el('span', { class: e === 'partager' ? 'gi-vise' : '' }, '⬆'), el('span', {}, '📖'), el('span', {}, '⧉')));
  return t;
}

function guideInstallation(os) {
  $('.gi-fond')?.remove();
  os = os || (/iphone|ipad|ipod/i.test(navigator.userAgent) ? 'iphone' : 'android');
  let n = 0;
  const f = el('div', { class: 'gi-fond' });
  const boite = el('div', { class: 'gi-boite' });
  const dessiner = () => {
    const etapes = GUIDE_INST[os], s = etapes[n];
    boite.innerHTML = '';
    boite.append(
      el('button', { class: 'gi-fermer', 'aria-label': 'Fermer', onclick: () => f.remove() }, '✕'),
      el('h3', {}, 'Installer Parolia'),
      el('div', { class: 'gi-onglets' }, ...['android', 'iphone'].map(o => el('button', {
        class: o === os ? 'on' : '', onclick: () => { os = o; n = 0; dessiner(); } }, o === 'android' ? '🤖 Android' : '📱 iPhone'))),
      estInstallee() ? el('p', { class: 'gi-deja' }, '✅ Parolia est déjà installée sur cet appareil. Montre ce guide à tes amis !') : '',
      el('div', { class: 'gi-scene' }, ecranGuide(s.e, os)),
      el('div', { class: 'gi-texte' }, el('span', { class: 'gi-num' }, n + 1), el('div', {}, el('b', {}, s.t), el('p', {}, s.d))),
      el('div', { class: 'gi-points' }, ...etapes.map((_, i) => el('i', { class: i === n ? 'on' : '', onclick: () => { n = i; dessiner(); } }))),
      el('div', { class: 'gi-nav' },
        el('button', { class: 'gi-prec', ...(n === 0 ? { disabled: '' } : {}), onclick: () => { n--; dessiner(); } }, '‹ Retour'),
        n < etapes.length - 1
          ? el('button', { class: 'gi-suiv', onclick: () => { n++; dessiner(); } }, 'Suivant ›')
          : el('button', { class: 'gi-suiv', onclick: () => f.remove() }, 'J’ai compris ✓')),
      invite && os === 'android' ? el('button', { class: 'gi-direct', onclick: async () => {
        invite.prompt(); await invite.userChoice; invite = null; f.remove(); } }, '⬇️ Installer maintenant en 1 touche') : '',
      el('button', { class: 'gi-partage', onclick: () => partagerTexte(
        '📲 Installe Parolia, la Bible gratuite :\n' + LIEN_APP + '#installer') }, '📤 Envoyer ce guide à un ami'));
  };
  let x0 = null;
  boite.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  boite.addEventListener('touchend', e => {
    if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
    const max = GUIDE_INST[os].length - 1;
    if (dx < -50 && n < max) { n++; dessiner(); } else if (dx > 50 && n > 0) { n--; dessiner(); }
  });
  dessiner();
  f.append(boite); f.addEventListener('click', e => { if (e.target === f) f.remove(); });
  document.body.append(f);
}

// Lien ouvert dans WhatsApp, Facebook, Instagram, TikTok… : ces navigateurs intégrés ne peuvent pas installer
const navInterne = () => !estInstallee() && /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview|Snapchat|Line\/|WhatsApp|; wv\)/i.test(navigator.userAgent);
function ouvrirDansNavigateur() {
  const u = location.href.replace(/#.*$/, '') + '#installer';
  if (/android/i.test(navigator.userAgent)) location.href = 'intent://' + u.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end';
  else toast('Touche ⋯ ou ⬆️ en bas, puis « Ouvrir dans Safari »', 6000);
}
function banniereNavInterne() {
  if (!navInterne() || $('.gi-banniere.interne')) return;
  const b = el('div', { class: 'gi-banniere interne' },
    el('img', { src: 'icons/app.webp', alt: '' }),
    el('div', {}, el('b', {}, 'Ouvre Parolia dans ' + (/android/i.test(navigator.userAgent) ? 'Chrome' : 'Safari')), el('small', {}, 'Ici, l\'appli ne peut pas s\'installer')),
    el('button', { class: 'gi-voir', onclick: ouvrirDansNavigateur }, 'Ouvrir'),
    el('button', { class: 'gi-x', 'aria-label': 'Fermer', onclick: () => b.remove() }, '✕'));
  document.body.append(b);
}
setTimeout(banniereNavInterne, 2500);
function banniereInstallation() {
  if (navInterne()) return banniereNavInterne();
  if (estInstallee() || etat.banInst || $('.gi-banniere')) return;
  const b = el('div', { class: 'gi-banniere' },
    el('img', { src: 'icons/app.webp', alt: '' }),
    el('div', {}, el('b', {}, 'Installe Parolia'), el('small', {}, 'Comme une vraie appli, en 1 minute')),
    el('button', { class: 'gi-voir', onclick: () => { b.remove(); guideInstallation(); } }, 'Voir comment'),
    el('button', { class: 'gi-x', 'aria-label': 'Fermer', onclick: () => { etat.banInst = 1; sauver(); b.remove(); } }, '✕'));
  document.body.append(b);
}

/* ================= Défis entre joueurs (v5.18) ================= */
// Sécurité : aucun texte libre entre joueurs, seulement des quiz.
const DEFI = { joueurs: null, defis: [], lectures: [], onglet: 'msg', charge: false };
const LIEN_WHATSAPP = ''; // lien d'invitation du groupe WhatsApp Parolia (à remplir)
const DEFI_N = 5, DEFI_TEMPS = 15;

async function questionsDefi(ids) {
  let Q = []; try { Q = await chargerQuiz(); } catch (e) { toast(ERREURS_COM.reseau); }
  if (!ids) ids = melanger([...Q.keys()]).slice(0, DEFI_N);
  return { ids, qs: ids.map(i => Q[i]).filter(Boolean) };
}

// Joue un défi : renvoie le score (0..5) quand c'est fini, ou null si abandon
function jouerDefi(qs, info = {}) {
  if (!qs.length) return Promise.resolve(null);
  return new Promise(fin => {
    let i = 0, score = 0, minuteur = null;
    const f = el('div', { class: 'df-jeu' });
    const quitter = () => { clearInterval(minuteur); f.remove(); fin(null); };
    const tete = el('div', { class: 'df-tete' },
      el('button', { class: 'df-quitter', 'aria-label': 'Quitter', onclick: quitter }, '✕'),
      el('b', {}, info.contre ? '⚔️ Défi contre ' + info.contre : '⚔️ Ton défi'),
      el('span', { class: 'df-score' }, '0 pt'));
    const barre = el('div', { class: 'df-barre' }, ...qs.map(() => el('i')));
    const zone = el('div', { class: 'df-zone' });
    f.append(tete, barre, zone); document.body.append(f);
    const question = () => {
      const q = qs[i], bonne = q.r[0];
      let reste = DEFI_TEMPS;
      const anneau = el('div', { class: 'df-temps' }, el('span', {}, String(reste)));
      const reps = el('div', { class: 'df-reps' });
      const repondre = btn => {
        clearInterval(minuteur);
        reps.querySelectorAll('button').forEach(b => { b.disabled = true; if (b.dataset.bonne) b.classList.add('juste'); });
        const juste = btn && btn.dataset.bonne;
        if (btn && !juste) btn.classList.add('faux');
        if (juste) { score++; vibrer(15); } else vibrer([40, 40, 40]);
        barre.children[i].classList.add(juste ? 'ok' : 'ko');
        tete.querySelector('.df-score').textContent = score + ' pt' + (score > 1 ? 's' : '');
        setTimeout(() => { if (!f.isConnected) return; i++; i < qs.length ? question() : resultat(); }, 1300);
      };
      melanger([...q.r]).forEach(r => reps.append(el('button', { class: 'df-rep', 'data-bonne': r === bonne ? '1' : '', onclick: e => repondre(e.currentTarget) }, r)));
      zone.replaceChildren(el('p', { class: 'df-num' }, 'Question ' + (i + 1) + ' / ' + qs.length), anneau,
        el('h3', { class: 'df-q' }, q.q), reps);
      anneau.style.setProperty('--p', 1);
      minuteur = setInterval(() => {
        reste--; anneau.querySelector('span').textContent = reste;
        anneau.style.setProperty('--p', reste / DEFI_TEMPS);
        if (reste <= 0) repondre(null);
      }, 1000);
    };
    const resultat = () => {
      const n = qs.length; let titre = 'Bravo ! 🎉', cls = 'gagne';
      if (info.scoreDe != null) {
        if (score > info.scoreDe) titre = 'Tu as gagné ! 🏆';
        else if (score === info.scoreDe) { titre = 'Égalité ! 🤝'; cls = 'egal'; }
        else { titre = info.contre + ' a gagné 💪'; cls = 'perdu'; }
      }
      if (cls !== 'perdu') fete();
      zone.replaceChildren(el('div', { class: 'df-resultat ' + cls },
        el('div', { class: 'df-coupe' }, cls === 'perdu' ? '💪' : cls === 'egal' ? '🤝' : '🏆'),
        el('h2', {}, titre),
        el('p', { class: 'df-gros' }, score + ' / ' + n),
        info.scoreDe != null ? el('p', {}, info.contre + ' avait fait ' + info.scoreDe + ' / ' + n) : '',
        el('button', { class: 'btn principal', onclick: () => { f.remove(); fin(score); } }, info.bouton || 'Continuer')));
    };
    question();
  });
}

async function chargerDefis() {
  if (!etat.email || DEFI.charge) return;
  DEFI.charge = true;
  const [r, rl] = await Promise.all([serveur('defi_lire', { email: etat.email }), serveur('lec_lire', { email: etat.email })]);
  DEFI.charge = false;
  if (r.ok) DEFI.defis = r.defis || [];
  if (rl.ok) DEFI.lectures = rl.lectures || [];
  DEFI.erreur = r.ok ? '' : (r.erreur === 'reseau' || r.erreur === 'serveur' ? r.erreur : 'bientot');
  if (rl.ok) synchroLectures(false);
  const attente = DEFI.defis.filter(d => d.recu && d.statut === 'attente').length + DEFI.lectures.filter(L => L.recu && L.statut === 'attente').length;
  const b = $('#defiBadge'); if (b) { b.textContent = attente || ''; b.classList.toggle('cache', !attente); }
  const m = document.querySelector('.menu-liens [data-vue="commu"]');
  if (m) m.classList.toggle('a-defi', attente > 0);
  if (DEFI.onglet === 'defis' && $('#v-commu').classList.contains('active')) dessinerDefis();
}

function texteDefiWhatsApp(ids, score) {
  const lien = LIEN_APP + '#defi=' + ids.join('.') + '~' + score + '~' + encodeURIComponent((etat.prenom || '').slice(0, 20));
  return '⚔️ Je te lance un défi biblique sur Parolia !\nJ\'ai fait ' + score + '/' + ids.length + ' au quiz. Tu peux me battre ? 😏\n👉 ' + lien;
}

async function defiWhatsApp() {
  const { ids, qs } = await questionsDefi();
  const s = await jouerDefi(qs, { bouton: 'Envoyer mon défi sur WhatsApp' });
  if (s == null) return;
  const t = texteDefiWhatsApp(ids, s);
  location.href = 'https://wa.me/?text=' + encodeURIComponent(t);
}

async function choisirJoueur(action = lancerDefi, titre = '⚔️ Qui veux-tu défier ?', verbe = 'Défier ⚔️') {
  const f = el('div', { class: 'al-feuille' });
  const boite = el('div', { class: 'al-feuille-boite df-choix' }, el('h3', {}, titre));
  const champ = el('input', { class: 'recherche', type: 'search', placeholder: '🔎  Cherche un prénom' });
  const liste = el('div', { class: 'df-joueurs' }, el('p', { class: 'petit' }, 'Chargement des joueurs…'));
  boite.append(champ, liste, el('button', { class: 'al-stop', onclick: () => f.remove() }, 'Fermer'));
  f.append(boite); f.addEventListener('click', e => { if (e.target === f) f.remove(); });
  document.body.append(f);
  if (!DEFI.joueurs) { const r = await serveur('defi_joueurs', { email: etat.email }); DEFI.joueurs = r.ok ? r.joueurs || [] : null; if (!r.ok) { liste.replaceChildren(el('p', { class: 'petit' }, r.erreur === 'reseau' ? 'Pas de connexion internet 📡' : r.erreur === 'serveur' ? 'Le serveur ne répond pas, réessaie plus tard 🕊️' : 'Les défis s\'ouvrent bientôt 🕊️')); return; } }
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const remplir = () => {
    const q = norm(champ.value.trim());
    const j = DEFI.joueurs.filter(x => !q || norm(x.prenom).includes(q)).slice(0, 60);
    if (!j.length) { liste.replaceChildren(el('p', { class: 'petit' }, DEFI.joueurs.length ? 'Personne avec ce prénom.' : 'Pas encore d\'autres joueurs. Invite tes amis !')); return; }
    liste.replaceChildren(...j.map(x => el('button', { class: 'df-joueur', onclick: () => { f.remove(); action(x); } },
      avatarCommu({ prenom: x.prenom }), el('b', {}, x.prenom), el('span', {}, verbe))));
  };
  champ.oninput = remplir; remplir();
}

async function lancerDefi(joueur) {
  const { ids, qs } = await questionsDefi();
  const s = await jouerDefi(qs, { bouton: 'Envoyer le défi à ' + joueur.prenom });
  if (s == null) return;
  const r = await serveur('defi_envoyer', { email: etat.email, prenom: etat.prenom, a: joueur.id, q: ids, score: s });
  if (r.ok) { toast('Défi envoyé à ' + joueur.prenom + ' ⚔️'); chargerDefis(); }
  else toast(r.erreur === 'limite' ? 'Tu as envoyé beaucoup de défis aujourd\'hui. Reviens demain 🙏' : 'Impossible d\'envoyer le défi pour le moment');
}

async function releverDefi(d) {
  const { qs } = await questionsDefi(d.q);
  const s = await jouerDefi(qs, { contre: d.de, scoreDe: d.scoreDe, bouton: 'Terminer' });
  if (s == null) return;
  d.statut = 'fini'; d.scoreA = s; dessinerDefis();
  await serveur('defi_repondre', { email: etat.email, id: d.id, score: s });
  chargerDefis();
}

function carteDefi(d) {
  const n = (d.q || []).length || DEFI_N;
  const autre = d.recu ? d.de : d.a;
  let etatTxt, actions = [];
  if (d.statut === 'attente' && d.recu) {
    etatTxt = d.de + ' te défie ! Score à battre : ' + d.scoreDe + ' / ' + n;
    actions = [el('button', { class: 'btn principal petit-btn', onclick: () => releverDefi(d) }, 'Relever le défi ⚔️'),
      el('button', { class: 'df-refus', onclick: async () => { d.statut = 'refuse'; dessinerDefis(); await serveur('defi_repondre', { email: etat.email, id: d.id, refuse: true }); chargerDefis(); } }, 'Non merci')];
  } else if (d.statut === 'attente') etatTxt = 'En attente de ' + d.a + '… (ton score : ' + d.scoreDe + ' / ' + n + ')';
  else if (d.statut === 'refuse') etatTxt = d.recu ? 'Tu as passé ce défi' : d.a + ' a passé ton défi';
  else {
    const moi = d.recu ? d.scoreA : d.scoreDe, lui = d.recu ? d.scoreDe : d.scoreA;
    etatTxt = (moi > lui ? '🏆 Tu as gagné ' : moi === lui ? '🤝 Égalité ' : '💪 ' + autre + ' a gagné ') + moi + ' – ' + lui;
  }
  return el('article', { class: 'carte df-carte' + (d.statut === 'attente' && d.recu ? ' nouveau' : '') },
    el('div', { class: 'df-ligne' }, avatarCommu({ prenom: autre }),
      el('div', {}, el('b', {}, (d.recu ? 'De ' : 'À ') + autre), el('small', {}, ilYa(d.t)))),
    el('p', {}, etatTxt), actions.length ? el('div', { class: 'df-actions' }, ...actions) : '');
}

function dessinerDefis() {
  const z = $('#commuDefis'); if (!z) return;
  const lancer = el('article', { class: 'carte df-lancer' },
    el('div', { class: 'df-lancer-ic' }, '⚔️'),
    el('h3', {}, 'Défie un autre joueur'),
    el('p', {}, DEFI_N + ' questions sur la Bible. Fais ton meilleur score, puis ton ami essaie de te battre !'),
    el('button', { class: 'btn principal', onclick: () => choisirJoueur() }, 'Choisir un joueur'),
    el('button', { class: 'df-wa', onclick: defiWhatsApp }, '💬 Défier un ami sur WhatsApp'),
    LIEN_WHATSAPP ? el('a', { class: 'df-wa groupe', href: LIEN_WHATSAPP, target: '_blank', rel: 'noopener' }, '👥 Rejoindre le groupe WhatsApp Parolia') : '');
  const lecture = el('article', { class: 'carte df-lancer lec-lancer' },
    el('div', { class: 'df-lancer-ic' }, '🎯'),
    el('h3', {}, 'Défis à deux'),
    el('p', {}, 'Lire chaque jour pendant un mois, finir un livre, course aux chapitres, prier chaque jour, un quiz par jour… Encouragez-vous et voyez vos progrès !'),
    el('button', { class: 'btn principal', onclick: () => choisirJoueur(proposerLecture, '🎯 Avec qui ?', 'Inviter 🎯') }, 'Choisir un ami'));
  const L = DEFI.lectures;
  const lecRecus = L.filter(x => x.recu && x.statut === 'attente');
  const lecCours = L.filter(lecActive);
  const lecAutres = L.filter(x => !lecRecus.includes(x) && !lecCours.includes(x)).slice(0, 20);
  const recus = DEFI.defis.filter(d => d.recu && d.statut === 'attente');
  const autres = DEFI.defis.filter(d => !(d.recu && d.statut === 'attente')).slice(0, 30);
  const parts = [lecture];
  if (lecRecus.length) parts.push(el('p', { class: 'groupe-titre' }, 'Invitations reçues'), ...lecRecus.map(carteLecture));
  if (lecCours.length) parts.push(el('p', { class: 'groupe-titre' }, 'Mes défis en cours'), ...lecCours.map(carteLecture));
  parts.push(lancer);
  if (DEFI.erreur === 'bientot' && !DEFI.defis.length) parts.push(el('p', { class: 'petit df-info' }, 'Les défis entre joueurs s\'ouvrent bientôt. En attendant, défie tes amis sur WhatsApp !'));
  else if (DEFI.erreur && !DEFI.defis.length) parts.push(el('p', { class: 'petit df-info' }, ERREURS_COM[DEFI.erreur]));
  if (recus.length) parts.push(el('p', { class: 'groupe-titre' }, 'Défis reçus'), ...recus.map(carteDefi));
  if (autres.length) parts.push(el('p', { class: 'groupe-titre' }, 'Mes défis quiz'), ...autres.map(carteDefi));
  if (lecAutres.length) parts.push(el('p', { class: 'groupe-titre' }, 'Défis terminés'), ...lecAutres.map(carteLecture));
  z.replaceChildren(...parts);
}

function ongletCommu(o) {
  DEFI.onglet = o;
  document.querySelectorAll('#commuOnglets button').forEach(b => b.classList.toggle('on', b.dataset.o === o));
  $('#commuMsg').classList.toggle('cache', o !== 'msg');
  $('#commuDefis').classList.toggle('cache', o !== 'defis');
  $('#commuVideos').classList.toggle('cache', o !== 'videos');
  if (o === 'defis') { dessinerDefis(); chargerDefis(); }
  if (o === 'videos') { dessinerVideos(); chargerVideos(); }
}

// Lien WhatsApp « #defi=1.2.3.4.5~3~Marie » : on joue le même défi
async function defiDepuisLien(h) {
  const [q, sc, pr] = h.slice(6).split('~');
  const ids = (q || '').split('.').map(Number).filter(x => x >= 0);
  if (ids.length < 3) return;
  const prenom = decodeURIComponent(pr || '') || 'Ton ami';
  const { qs } = await questionsDefi(ids);
  if (!qs.length) return;
  const s = await jouerDefi(qs, { contre: prenom, scoreDe: +sc || 0, bouton: 'Continuer' });
  if (s == null) return;
  if (confirm('Renvoyer le défi à ' + prenom + ' sur WhatsApp avec ton score ?')) location.href = 'https://wa.me/?text=' + encodeURIComponent(texteDefiWhatsApp(ids, s));
}

/* ================= Défis de lecture à deux (v5.22) ================= */
// « Lire chaque jour pendant 30 jours », « Finir Jean en 30 jours »… Aucun texte libre.
const DUREES_LEC = [7, 14, 21, 30, 40, 60, 90];
const CIBLES_LEC = [10, 20, 30, 50, 100, 150];
const TYPES_LEC = {
  jours: ['📅', 'Lire chaque jour', 'Au moins un chapitre par jour'],
  livre: ['📘', 'Finir un livre', 'Lire tout un livre ensemble'],
  chapitres: ['🔥', 'Course aux chapitres', 'Lire un nombre de chapitres'],
  priere: ['🙏', 'Prier chaque jour', 'Carnet de prière ou minuteur'],
  quiz: ['🧠', 'Un quiz par jour', 'Jouer au quiz chaque jour']
};
const totalLec = L => L.type === 'livre' ? (livre(L.livre).chapters || 1) : L.type === 'chapitres' ? (L.livre || 10) : L.jours;
function noterJour(k) {
  mission(k);
  const a = etat.joursAct[k] || [], auj = jourCle();
  if (a.includes(auj)) return;
  etat.joursAct = { ...etat.joursAct, [k]: [...a.slice(-400), auj] }; sauver();
  clearTimeout(DEFI.minuterieLec); DEFI.minuterieLec = setTimeout(() => synchroLectures(true), 1500);
}
const finLec = L => L.debut + L.jours * 864e5;
const titreLec = L => L.type === 'livre' ? `Finir ${livre(L.livre).name || 'le livre'} en ${L.jours} jours`
  : L.type === 'chapitres' ? `Lire ${L.livre} chapitres en ${L.jours} jours`
  : L.type === 'priere' ? `Prier chaque jour pendant ${L.jours} jours`
  : L.type === 'quiz' ? `Un quiz par jour pendant ${L.jours} jours`
  : `Lire la Bible chaque jour pendant ${L.jours} jours`;
function noterLecture(b, c) {
  const k = `${b}:${c}`;
  etat.chapLus[k] = 1; etat.chapDate[k] = Date.now(); mission('lire:' + k);
  const auj = jourCle(); if (!etat.joursLec.includes(auj)) etat.joursLec = [...etat.joursLec.slice(-400), auj];
  sauver(); majCompteurs();
  clearTimeout(DEFI.minuterieLec); DEFI.minuterieLec = setTimeout(() => synchroLectures(true), 1500);
}
function progLec(L) {
  if (!L.debut) return 0;
  const d0 = new Date(L.debut); d0.setHours(0, 0, 0, 0);
  if (L.type === 'livre') {
    const l = livre(L.livre); let n = 0;
    for (let c = 1; c <= (l.chapters || 0); c++) { const t = etat.chapDate[`${L.livre}:${c}`]; if (t && t >= d0.getTime()) n++; }
    return n;
  }
  if (L.type === 'chapitres') {
    const fin = finLec(L) + 864e5;
    return Object.values(etat.chapDate).filter(t => t >= d0.getTime() && t <= fin).length;
  }
  const jours = new Set(L.type === 'priere' || L.type === 'quiz' ? (etat.joursAct[L.type] || []) : [...etat.lus, ...etat.joursLec]); let n = 0; const maint = new Date();
  for (let i = 0; i < L.jours; i++) { const d = new Date(d0); d.setDate(d.getDate() + i); if (d > maint) break; if (jours.has(jourCle(d))) n++; }
  return n;
}
const monProg = L => L.recu ? L.progA : L.progDe;
const sonProg = L => L.recu ? L.progDe : L.progA;
const lecActive = L => L.statut === 'encours' && Date.now() < finLec(L) + 864e5;
async function synchroLectures(annoncer) {
  if (!etat.email) return;
  for (const L of DEFI.lectures.filter(lecActive)) {
    const p = progLec(L), avant = monProg(L);
    if (p === avant) continue;
    if (L.recu) L.progA = p; else L.progDe = p;
    serveur('lec_progres', { email: etat.email, id: L.id, prog: p });
    if (annoncer && p > avant) toast(`📖 Défi avec ${L.recu ? L.de : L.a} : ${Math.min(p, totalLec(L))} / ${totalLec(L)} ✨`);
  }
  if (DEFI.onglet === 'defis' && $('#v-commu').classList.contains('active')) dessinerDefis();
}

function proposerLecture(joueur) {
  const f = el('div', { class: 'al-feuille' });
  const ch = { type: 'jours', jours: 30, livre: 43, cible: 30 };
  const boite = el('div', { class: 'al-feuille-boite lec-choix' });
  const dessiner = () => {
    const type = t => el('button', { class: 'lec-type' + (ch.type === t ? ' on' : ''), onclick: () => { ch.type = t; dessiner(); } },
      el('span', { class: 'lec-ic' }, TYPES_LEC[t][0]), el('b', {}, TYPES_LEC[t][1]), el('small', {}, TYPES_LEC[t][2]));
    const sel = el('select', { class: 'lec-livre', onchange: e => { ch.livre = +e.target.value; dessiner(); } },
      ...LIVRES.map(l => { const o = el('option', { value: l.n }, `${l.name} (${l.chapters} ch.)`); if (l.n === ch.livre) o.selected = true; return o; }));
    const parJour = ch.type === 'livre' ? Math.ceil((livre(ch.livre).chapters || 1) / ch.jours) : 0;
    boite.replaceChildren(
      el('h3', {}, `🎯 Défi avec ${joueur.prenom}`),
      el('div', { class: 'lec-types' }, ...Object.keys(TYPES_LEC).map(type)),
      ch.type === 'livre' ? el('label', { class: 'lec-label' }, 'Quel livre ?', sel) : '',
      ch.type === 'chapitres' ? el('p', { class: 'lec-label' }, 'Combien de chapitres ?') : '',
      ch.type === 'chapitres' ? el('div', { class: 'lec-durees' }, ...CIBLES_LEC.map(n => el('button', { class: ch.cible === n ? 'on' : '', onclick: () => { ch.cible = n; dessiner(); } }, `${n}`))) : '',
      el('p', { class: 'lec-label' }, 'Pendant combien de temps ?'),
      el('div', { class: 'lec-durees' }, ...DUREES_LEC.map(j => el('button', { class: ch.jours === j ? 'on' : '', onclick: () => { ch.jours = j; dessiner(); } }, j === 30 ? '1 mois' : j === 60 ? '2 mois' : j === 90 ? '3 mois' : `${j} jours`))),
      el('p', { class: 'petit lec-resume' }, (ch.type === 'livre'
        ? `${livre(ch.livre).name} en ${ch.jours} jours : environ ${parJour} chapitre${parJour > 1 ? 's' : ''} par jour. `
        : ch.type === 'chapitres' ? `Le premier à lire ${ch.cible} chapitres gagne ! `
        : ch.type === 'priere' ? 'Chaque jour où tu écris une prière dans ton carnet ou finis un temps de prière compte. '
        : ch.type === 'quiz' ? 'Chaque jour où tu finis un quiz compte. '
        : 'Chaque jour où tu lis un chapitre dans Parolia compte. ') + `Le défi commence quand ${joueur.prenom} accepte.`),
      el('button', { class: 'btn principal', onclick: envoyer }, `Envoyer à ${joueur.prenom}`),
      el('button', { class: 'al-stop', onclick: () => f.remove() }, 'Annuler'));
  };
  const envoyer = async () => {
    const r = await serveur('lec_proposer', { email: etat.email, prenom: etat.prenom, a: joueur.id, type: ch.type, livre: ch.type === 'chapitres' ? ch.cible : ch.livre, jours: ch.jours });
    if (r.ok) { f.remove(); fete(); toast(`Défi envoyé à ${joueur.prenom} 🎯`); chargerDefis(); }
    else toast(r.erreur === 'limite' ? 'Tu as envoyé beaucoup de défis aujourd\'hui. Reviens demain 🙏'
      : r.erreur === 'action inconnue' ? 'Les défis de lecture s\'ouvrent bientôt 🕊️' : 'Impossible d\'envoyer le défi pour le moment');
  };
  dessiner();
  f.append(boite); f.addEventListener('click', e => { if (e.target === f) f.remove(); });
  document.body.append(f);
}

function lireDefi(L) {
  if (L.type === 'priere') { allerVue('mediter'); setTimeout(() => { const t = $('#priereTexte'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 250); return; }
  if (L.type === 'quiz') { allerVue('quiz'); return; }
  if (L.type === 'livre') {
    const l = livre(L.livre), d0 = new Date(L.debut); d0.setHours(0, 0, 0, 0);
    for (let c = 1; c <= l.chapters; c++) { const t = etat.chapDate[`${L.livre}:${c}`]; if (!t || t < d0.getTime()) return ouvrirChapitre(L.livre, c); }
    return ouvrirChapitre(L.livre, 1);
  }
  const [b, c] = etat.dernier || [43, 1];
  ouvrirChapitre(b, c);
}

async function repondreLec(L, choix) {
  if (choix === 'abandon' && !confirm('Abandonner ce défi de lecture ?')) return;
  L.statut = choix === 'accepte' ? 'encours' : choix === 'abandon' ? 'abandon' : 'refuse';
  if (choix === 'accepte') { L.debut = Date.now(); fete(); toast('C\'est parti ! Que Dieu bénisse ta lecture 🙏'); }
  dessinerDefis();
  await serveur('lec_repondre', { email: etat.email, id: L.id, choix });
  chargerDefis();
}

function carteLecture(L) {
  const autre = L.recu ? L.de : L.a, tot = totalLec(L);
  const moi = Math.min(tot, L.statut === 'encours' ? progLec(L) : monProg(L)), lui = Math.min(tot, sonProg(L));
  const termine = L.statut === 'encours' && (Date.now() > finLec(L) || (moi >= tot && lui >= tot) || (L.type === 'chapitres' && (moi >= tot || lui >= tot)));
  const barre = (nom, p) => el('div', { class: 'lec-prog' }, el('span', {}, nom), el('div', { class: 'lec-barre' }, el('i', { style: `width:${Math.round(p / tot * 100)}%` })), el('b', {}, `${p}/${tot}`));
  let corps = [], actions = [];
  if (L.statut === 'attente' && L.recu) {
    corps = [el('p', {}, `${L.de} te propose ce défi. Vous lirez chacun de votre côté et vous verrez vos progrès.`)];
    actions = [el('button', { class: 'btn principal petit-btn', onclick: () => repondreLec(L, 'accepte') }, 'J\'accepte 🙌'),
      el('button', { class: 'df-refus', onclick: () => repondreLec(L, 'refuse') }, 'Non merci')];
  } else if (L.statut === 'attente') corps = [el('p', {}, `En attente de ${L.a}…`)];
  else if (L.statut === 'refuse') corps = [el('p', {}, L.recu ? 'Tu as passé ce défi' : `${L.a} a passé ce défi`)];
  else if (L.statut === 'abandon') corps = [el('p', {}, 'Défi arrêté')];
  else {
    const jour = Math.min(L.jours, Math.floor((Date.now() - L.debut) / 864e5) + 1), reste = Math.max(0, L.jours - jour);
    corps = [barre('Toi', moi), barre(autre, lui)];
    if (termine) {
      const t = L.type === 'chapitres' && (moi >= tot || lui >= tot) && moi !== lui ? (moi > lui ? '🏆 Tu as gagné la course !' : `💪 ${autre} a gagné la course !`) : moi >= tot && lui >= tot ? '🏆 Défi réussi tous les deux ! Gloire à Dieu' : moi >= tot ? '🏆 Tu as réussi ton défi !' : lui >= tot ? `💪 ${autre} a réussi. La prochaine fois, c'est toi !` : '⏳ Le temps est fini. Vous pouvez recommencer !';
      corps.push(el('p', { class: 'lec-fin' }, t));
    } else {
      corps.push(el('p', { class: 'petit' }, `Jour ${jour} / ${L.jours} · ${reste ? `encore ${reste} jour${reste > 1 ? 's' : ''}` : 'dernier jour !'}`));
      actions = [el('button', { class: 'btn principal petit-btn', onclick: () => lireDefi(L) }, L.type === 'priere' ? '🙏 Prier maintenant' : L.type === 'quiz' ? '🧠 Jouer maintenant' : '📖 Lire maintenant'),
        el('button', { class: 'df-refus', onclick: () => repondreLec(L, 'abandon') }, 'Abandonner')];
    }
  }
  return el('article', { class: 'carte df-carte lec-carte' + (L.statut === 'attente' && L.recu ? ' nouveau' : '') },
    el('div', { class: 'df-ligne' }, avatarCommu({ prenom: autre }),
      el('div', {}, el('b', {}, `${(TYPES_LEC[L.type] || TYPES_LEC.jours)[0]} ${titreLec(L)}`), el('small', {}, `Avec ${autre} · ${ilYa(L.t)}`))),
    ...corps, actions.length ? el('div', { class: 'df-actions' }, ...actions) : '');
}

/* ================= Temps calme : séance guidée (v5.27) ================= */
// Silence → psaume lu lentement (Lectio Divina) → méditer → prier → bénédiction.
const PSAUMES_CALMES = { 5: [23, 121, 131, 4, 46, 100, 150], 15: [23, 27, 62, 121, 46, 84, 16], 30: [103, 139, 91, 27, 34, 145, 63] };
const PHASES_CALME = [
  ['silence', .15, '🕊️', 'Fais silence', 'Respire lentement. Dépose tes soucis devant Dieu.'],
  ['lecture', .40, '📖', 'Écoute la Parole', ''],
  ['mediter', .15, '💭', 'Médite', 'Quel mot ou quelle phrase t\'a touché ? Répète-le doucement dans ton cœur.'],
  ['priere', .25, '🙏', 'Parle à Dieu', 'Dis-lui merci, confie-lui ta journée, les personnes que tu aimes, ce qui te pèse.'],
  ['benediction', .05, '✨', 'Va en paix', '']
];
async function tempsCalme() {
  if ($('.tc')) return;
  const f = el('div', { class: 'tc' }, el('div', { class: 'aurore' }, el('i'), el('i'), el('i')));
  const boite = el('div', { class: 'tc-boite' });
  f.append(boite); document.body.append(f);
  requestAnimationFrame(() => f.classList.add('vu'));
  let tic = null, musique = false, voix = true, pause = false;
  const fermer = () => {
    clearInterval(tic); taireVoix();
    if (musique) choisirAmbiance('aucune');
    f.classList.remove('vu'); setTimeout(() => f.remove(), 500);
  };
  boite.append(el('p', { class: 'etiquette' }, 'Temps calme'),
    el('h2', {}, 'Un moment seul avec Dieu'),
    el('p', { class: 'tc-txt' }, 'Silence, un psaume lu lentement, puis ta prière. Installe-toi, coupe les notifications, et choisis ta durée.'),
    el('div', { class: 'tc-durees' }, ...[5, 15, 30].map(m => el('button', { onclick: () => lancer(m) }, el('b', {}, String(m)), el('small', {}, 'minutes')))),
    el('button', { class: 'lien tc-plus-tard', onclick: fermer }, 'Plus tard'));

  let lance = false;
  async function lancer(min) {
    if (lance) return; lance = true; vibrer(10);
    const liste = PSAUMES_CALMES[min], num = liste[numJour() % liste.length];
    const [psaume, nombres] = await Promise.all([[19, num], [4, 6]].map(x => chapitreLangue(...x).catch(() => [])));
    if (!f.isConnected || !f.classList.contains('vu')) return; // fermé pendant le chargement
    if (!psaume.length) { lance = false; toast(ERREURS_COM.reseau); return; }
    faitEtape('prier');
    const ps = psaume.slice(0, min === 5 ? 9 : min === 15 ? 18 : 40);
    const ben = nombres.slice(23, 26).join(' ') || 'Que l\'Éternel te bénisse, et qu\'il te garde !';
    if (A.mode === 'aucune') { choisirAmbiance('louange'); musique = true; }
    const total = min * 60, debut = Date.now(); let ecoule = 0, dernier = Date.now(), phaseVue = -1, versetVu = -1;
    const anneau = el('div', { class: 'tc-anneau' }, el('b', {}, ''));
    const icone = el('div', { class: 'tc-ic' }), titre = el('h2', {}), texte = el('p', { class: 'tc-txt' }), ref = el('p', { class: 'tc-ref' });
    const extra = el('div', { class: 'tc-extra' });
    const bPause = el('button', { class: 'rond', 'aria-label': 'Pause', onclick: () => { pause = !pause; bPause.textContent = pause ? '▶' : '⏸'; if (pause) taireVoix(); } }, '⏸');
    const bVoix = el('button', { class: 'tc-pill on', 'aria-label': 'Voix', onclick: () => { voix = !voix; bVoix.classList.toggle('on', voix); if (!voix) taireVoix(); } }, '🗣️ Voix');
    const bMus = el('button', { class: 'tc-pill' + (A.mode !== 'aucune' ? ' on' : ''), 'aria-label': 'Musique', onclick: () => { const on = A.mode === 'aucune'; choisirAmbiance(on ? 'louange' : 'aucune'); musique = on || musique; bMus.classList.toggle('on', on); } }, '🎵 Musique');
    boite.replaceChildren(anneau, icone, titre, texte, ref, extra,
      el('div', { class: 'tc-ctrl' }, bPause, bVoix, bMus, el('button', { class: 'rond tc-x', 'aria-label': 'Quitter', onclick: () => { if (confirm('Arrêter le temps calme ?')) fermer(); } }, '✕')));
    const montrer = (i, t) => {
      const [id, , ic, ti, tx] = PHASES_CALME[i];
      icone.textContent = ic; titre.textContent = ti; texte.textContent = tx; ref.textContent = ''; extra.replaceChildren();
      boite.dataset.phase = id; texte.classList.remove('verset');
      if (id === 'lecture') ref.textContent = `Psaume ${num}`;
      if (id === 'silence' && voix) dire('Fais silence. Respire lentement.');
      if (id === 'mediter' && voix) dire(tx);
      if (id === 'priere') {
        if (voix) dire('Parle à Dieu, librement.');
        const zone = el('textarea', { class: 'tc-priere', rows: 3, placeholder: 'Si tu veux, écris ta prière ici…' });
        extra.append(zone, el('button', { class: 'btn', onclick: e => {
          const v = zone.value.trim(); if (!v) return;
          etat.prieres = [...(etat.prieres || []), { t: v, d: Date.now() }]; sauver(); noterJour('priere');
          zone.value = ''; e.currentTarget.textContent = '✓ Gardée dans ton carnet'; } }, '✍️ Garder ma prière'));
      }
      if (id === 'benediction') { texte.textContent = `« ${ben} »`; texte.classList.add('verset'); ref.textContent = 'Nombres 6:24-26'; if (voix) dire(ben); }
    };
    const finir = () => {
      clearInterval(tic); taireVoix();
      cloche(); vibrer([100, 80, 100]); fete();
      etat.medTotal = (etat.medTotal || 0) + min; etat.tcFaits = (etat.tcFaits || 0) + 1; sauver(); noterJour('priere'); mission('calme');
      if (musique) setTimeout(() => choisirAmbiance('aucune'), 4000);
      musique = false;
      boite.replaceChildren(el('div', { class: 'tc-ic' }, '🙌'), el('h2', {}, 'Amen'),
        el('p', { class: 'tc-txt' }, `Tu as passé ${min} minutes avec Dieu. Que sa paix t'accompagne aujourd'hui.`),
        el('button', { class: 'btn principal', onclick: fermer }, 'Terminer'));
    };
    tic = setInterval(() => {
      const maint = Date.now(); if (!pause) ecoule += (maint - dernier) / 1000; dernier = maint;
      if (ecoule >= total) { finir(); return; }
      const reste = Math.ceil(total - ecoule);
      anneau.firstChild.textContent = `${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, '0')}`;
      anneau.style.setProperty('--p', ecoule / total);
      let acc = 0, i = 0; while (i < PHASES_CALME.length - 1 && ecoule >= (acc + PHASES_CALME[i][1]) * total) { acc += PHASES_CALME[i][1]; i++; }
      if (i !== phaseVue) { phaseVue = i; versetVu = -1; montrer(i); }
      if (PHASES_CALME[i][0] === 'lecture' && ps.length) {
        const dans = ecoule - acc * total, duree = PHASES_CALME[i][1] * total, k = Math.min(ps.length - 1, Math.floor(dans / duree * ps.length));
        if (k !== versetVu) {
          versetVu = k; texte.classList.add('verset'); texte.classList.remove('entre'); void texte.offsetWidth; texte.classList.add('entre');
          texte.textContent = ps[k]; ref.textContent = `Psaume ${num}:${k + 1}`;
          if (voix && !pause) { taireVoix(); dire(ps[k]); }
        }
      }
    }, 400);
  }
}

/* ================= Lecteur : lecture pure + interligne (v5.27) ================= */
function appliquerLecture() {
  document.documentElement.style.setProperty('--interligne', etat.interligne || 1.8);
  document.documentElement.classList.toggle('lecture-pure', !!etat.pure);
}

/* ================= Atelier IA (v5.28) ================= */
// 4 outils qui utilisent le même serveur IA : on envoie une consigne précise, l'utilisateur voit un titre court.
const PERSONNAGES = ['Salomon', 'Paul', 'David', 'Moïse', 'Pierre', 'Job', 'Esther', 'Jean', 'Élie', 'Jacques', 'Ruth', 'Daniel'];
const PARABOLES = [['Le semeur', 'Matthieu 13:1-23'], ['Les talents', 'Matthieu 25:14-30'], ['Le fils prodigue', 'Luc 15:11-32'], ['Le bon Samaritain', 'Luc 10:25-37'], ['La brebis perdue', 'Luc 15:1-7'], ['Les deux maisons', 'Matthieu 7:24-27'], ['Le grain de sénevé', 'Matthieu 13:31-32'], ['Les dix vierges', 'Matthieu 25:1-13']];
const ATELIER = {
  dialogue: ['🎭', 'Dialogues croisés', 'Deux personnages de la Bible débattent de ta question'],
  avocat: ['🛡️', 'Avocat du diable', 'Entraîne-toi à défendre ta foi face à un sceptique'],
  parabole: ['🌾', 'Parabole moderne', 'Une parabole de Jésus racontée dans ta vie'],
  psaume: ['🎶', 'Mon psaume', 'Tes mots deviennent un psaume, à chanter']
};
function brancherAtelier() {
  const z = $('#iaAtelier'); if (!z) return;
  z.replaceChildren(...Object.entries(ATELIER).map(([id, [ic, t, d]]) => el('button', { class: 'at-tuile at-' + id, onclick: () => ouvrirAtelier(id) },
    el('span', { class: 'at-ic' }, ic), el('b', {}, t), el('small', {}, d))));
}
function ouvrirAtelier(id) {
  const [ic, titre, desc] = ATELIER[id];
  const f = el('div', { class: 'al-feuille' });
  const boite = el('div', { class: 'al-feuille-boite at-feuille' }, el('h3', {}, ic + ' ' + titre), el('p', { class: 'petit' }, desc));
  const champ = (ph, n = 3) => el('textarea', { class: 'at-champ', rows: n, maxlength: 600, placeholder: ph });
  const puces = (liste, max, choix) => {
    const z = el('div', { class: 'lec-durees at-puces' });
    const dessiner = () => z.replaceChildren(...liste.map(x => el('button', { class: choix.includes(x) ? 'on' : '', type: 'button', onclick: () => {
      const i = choix.indexOf(x); if (i >= 0) choix.splice(i, 1); else { choix.push(x); if (choix.length > max) choix.shift(); } dessiner(); } }, x)));
    dessiner(); return z;
  };
  let lancer;
  if (id === 'dialogue') {
    const q = champ('Ta question. Ex : Comment réussir sans perdre sa foi ?'), duo = ['Salomon', 'Paul'];
    boite.append(q, el('p', { class: 'lec-label' }, 'Choisis 2 personnages'), puces(PERSONNAGES, 2, duo));
    lancer = () => {
      const t = q.value.trim(); if (t.length < 5 || duo.length < 2) return toast('Écris ta question et choisis 2 personnages');
      return [`Mets en scène un dialogue respectueux entre ${duo[0]} et ${duo[1]} sur cette question : « ${t} ». ` +
        `Chacun défend son point de vue en s'appuyant UNIQUEMENT sur ses propres écrits ou sur les passages de la Bible qui racontent sa vie, avec les références exactes (Louis Segond). ` +
        `Écris 6 à 8 répliques courtes, chacune au format « **${duo[0]} :** … » ou « **${duo[1]} :** … ». ` +
        `Termine par « ## Ce que la Bible nous apprend » en 2 ou 3 phrases, puis une ligne en italique qui rappelle que c'est une mise en scène imaginée à partir des textes.`,
        `🎭 Dialogue : ${duo[0]} et ${duo[1]}\n« ${t} »`];
    };
  } else if (id === 'avocat') {
    const q = champ('Un passage ou un sujet. Ex : la création (Genèse 1), les miracles, la souffrance', 2), niv = ['Facile'];
    boite.append(q, el('p', { class: 'lec-label' }, 'Niveau'), puces(['Facile', 'Moyen', 'Difficile'], 1, niv));
    lancer = () => {
      const t = q.value.trim(); if (t.length < 3) return toast('Écris un passage ou un sujet');
      return [`Entraînement d'apologétique, niveau ${niv[0] || 'Facile'}. Joue le rôle d'un sceptique bienveillant et poli au sujet de : « ${t} ». ` +
        `Pose-moi UNE seule question difficile mais respectueuse, puis attends ma réponse. ` +
        `Après chacune de mes réponses : dis en une phrase ce qui est solide, donne un indice biblique ou historique avec sa référence pour l'améliorer, puis pose la question suivante. ` +
        `Après 3 questions, fais un bilan encourageant avec 2 versets à retenir. Ne te moque jamais de la foi.`,
        `🛡️ Avocat du diable (${(niv[0] || 'Facile').toLowerCase()}) : « ${t} »`];
    };
  } else if (id === 'parabole') {
    const choix = [PARABOLES[0][0]], q = champ('Ta vie en quelques mots. Ex : élève de 3e, footballeur, développeur', 2);
    boite.append(el('p', { class: 'lec-label' }, 'Quelle parabole ?'), puces(PARABOLES.map(x => x[0]), 1, choix), q);
    lancer = () => {
      const t = q.value.trim(), pa = PARABOLES.find(x => x[0] === choix[0]); if (!pa || t.length < 3) return toast('Choisis une parabole et décris ta vie');
      return [`Réécris la parabole « ${pa[0]} » (${pa[1]}) comme une histoire courte d'aujourd'hui (200 mots environ), qui se passe dans cette vie : « ${t} ». ` +
        `Donne-lui un titre. Puis « ## Le sens profond » en 3 phrases simples, et termine par la référence ${pa[1]} et un verset clé cité exactement (Louis Segond).`,
        `🌾 Parabole moderne : ${pa[0]}\n« ${t} »`];
    };
  } else {
    const q = champ('Dis ce que tu ressens avec tes mots : une joie, une peine, un merci…', 4), ton = ['Louange'];
    boite.append(q, el('p', { class: 'lec-label' }, 'Ton psaume est plutôt…'), puces(['Louange', 'Merci', 'Peine', 'Au secours', 'Confiance'], 1, ton));
    lancer = () => {
      const t = q.value.trim(); if (t.length < 8) return toast('Écris un peu plus ce que tu ressens');
      return [`Transforme ce que je ressens en un psaume de ${(ton[0] || 'louange').toLowerCase()}, à la manière des Psaumes de la Bible (parallélisme, images de la nature, cri vers Dieu, confiance à la fin). ` +
        `Ce que je ressens : « ${t} ». Titre : « Psaume de ${etat.prenom || 'ton enfant'} ». 3 strophes de 4 lignes et un refrain court répété, faciles à chanter. ` +
        `Puis « ## Pour en faire une chanson » : une ligne de style musical en anglais à coller dans Suno (ex : acoustic gospel, warm choir, 80 bpm). ` +
        `Puis « ## Psaumes qui te ressemblent » : 2 vrais psaumes avec référence et un verset cité exactement (Louis Segond).`,
        `🎶 Mon psaume (${(ton[0] || 'Louange').toLowerCase()}) : « ${t.length > 90 ? t.slice(0, 90) + '…' : t} »`];
    };
  }
  boite.append(el('button', { class: 'btn principal', onclick: () => { const r = lancer(); if (!r) return; f.remove(); envoyerIA(r[0], r[1]); } }, 'Lancer ✨'),
    el('button', { class: 'al-stop', onclick: () => f.remove() }, 'Annuler'));
  f.append(boite); f.addEventListener('click', e => { if (e.target === f) f.remove(); });
  document.body.append(f); setTimeout(() => { const c = boite.querySelector('textarea'); if (c && matchMedia('(min-width:860px)').matches) c.focus(); }, 200);
}

/* ================= Mode photo : ton verset sur ta photo (v5.19) ================= */
const FORMATS_PHOTO = { story: [1080, 1920, 'Story'], portrait: [1080, 1350, 'Portrait'], carre: [1080, 1080, 'Carré'] };
const POLICES_PHOTO = [['Lora', 'italic 500', 'Lora'], ['Playfair Display', 'italic 600', 'Playfair'], ['EB Garamond', 'italic 500', 'Garamond'], ['Jakarta', '800', 'Moderne']];
const FONDS_COULEUR = [['#0f2a6b', '#2b5cff'], ['#3a1c71', '#d76d77'], ['#0b3d2e', '#3ddc84'], ['#1a1a1a', '#4a4a4a'], ['#7a4b00', '#ffb000']];

async function dessinerPhoto(c, v, o) {
  const [W, H] = FORMATS_PHOTO[o.format]; c.width = W; c.height = H;
  const x = c.getContext('2d');
  if (o.img) { // photo en mode « cover »
    const im = o.img, r = Math.max(W / im.width, H / im.height), w = im.width * r, h = im.height * r;
    x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  } else if (o.couleur) {
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, o.couleur[0]); g.addColorStop(1, o.couleur[1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
  } else x.drawImage(await chargerImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(paysage(o.graine, W, H))), 0, 0, W, H);
  // voile sombre réglable pour que le texte se lise
  x.fillStyle = 'rgba(8,10,25,' + o.voile + ')'; x.fillRect(0, 0, W, H);
  const pos = o.position, zoneH = H * .5;
  const grad = x.createLinearGradient(0, pos === 'haut' ? 0 : pos === 'bas' ? H : H / 2, 0, pos === 'haut' ? zoneH : pos === 'bas' ? H - zoneH : H / 2 + 1);
  grad.addColorStop(0, 'rgba(8,10,25,' + Math.min(.6, o.voile + .25) + ')'); grad.addColorStop(1, 'rgba(8,10,25,0)');
  if (pos !== 'centre') { x.fillStyle = grad; x.fillRect(0, 0, W, H); }
  const [fam, poids] = POLICES_PHOTO[o.police];
  x.textAlign = 'center';
  let taille = W > 1000 && H > 1500 ? 72 : 64, lignes;
  const maxH = H * .42;
  do { x.font = poids + ' ' + taille + 'px "' + fam + '", Georgia, serif'; lignes = decouperLignes(x, '« ' + v.text + ' »', W - 160); taille -= 2; } while (lignes.length * taille * 1.38 > maxH && taille > 30);
  taille += 2;
  const hl = taille * 1.38, bloc = lignes.length * hl + 110;
  const y0 = pos === 'haut' ? H * .12 : pos === 'bas' ? H - bloc - H * .1 : (H - bloc) / 2;
  x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = 26; x.fillStyle = '#fffdf7';
  lignes.forEach((l, i) => x.fillText(l, W / 2, y0 + i * hl + taille));
  x.shadowBlur = 14;
  x.font = '800 44px Jakarta, system-ui, sans-serif'; x.fillStyle = '#ffd76a';
  x.fillText(v.ref, W / 2, y0 + lignes.length * hl + 70);
  x.shadowBlur = 0;
  try { const logo = await chargerImage('icons/app.webp'); x.drawImage(logo, W / 2 - 110, H - 96, 44, 44); } catch (e) {}
  x.font = '700 26px Jakarta, system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.85)'; x.textAlign = 'left';
  x.fillText('Parolia', W / 2 - 54, H - 64);
}

function studioPhoto(v, graine = 1) {
  const o = { format: 'portrait', police: 0, position: 'centre', voile: .35, graine, img: null, couleur: null };
  const f = el('div', { class: 'ph-fond' });
  const c = el('canvas', { class: 'ph-canvas' });
  let attente = null;
  const redessiner = () => { clearTimeout(attente); attente = setTimeout(() => dessinerPhoto(c, v, o), 60); };
  const choixFichier = capture => {
    const i = el('input', { type: 'file', accept: 'image/*' }); if (capture) i.setAttribute('capture', capture);
    i.onchange = () => {
      const fi = i.files && i.files[0]; if (!fi) return;
      const im = new Image(); im.onload = () => { o.img = im; o.couleur = null; o.voile = Math.max(o.voile, .3); voile.value = String(o.voile); marquer(); redessiner(); };
      im.src = URL.createObjectURL(fi);
    };
    i.click();
  };
  const ligne = (titre, ...enfants) => el('div', { class: 'ph-ligne' }, el('small', {}, titre), el('div', { class: 'ph-choix' }, ...enfants));
  const fonds = ligne('Fond',
    el('button', { class: 'ph-btn grand', onclick: () => choixFichier('environment') }, '📷 Photo'),
    el('button', { class: 'ph-btn grand', onclick: () => choixFichier('user') }, '🤳 Selfie'),
    el('button', { class: 'ph-btn grand', onclick: () => choixFichier(null) }, '🖼 Galerie'),
    el('button', { class: 'ph-btn ph-pays', 'data-k': 'pays', onclick: () => { o.img = null; o.couleur = null; o.graine = Math.floor(Math.random() * 999); marquer(); redessiner(); } }, '🏞'),
    ...FONDS_COULEUR.map((cl, k) => el('button', { class: 'ph-btn ph-coul', 'data-k': 'c' + k, style: 'background:linear-gradient(135deg,' + cl[0] + ',' + cl[1] + ')', onclick: () => { o.img = null; o.couleur = cl; marquer(); redessiner(); } })));
  const marquer = () => f.querySelectorAll('.ph-pays,.ph-coul').forEach(b => b.classList.toggle('on', !o.img && (b.dataset.k === 'pays' ? !o.couleur : o.couleur === FONDS_COULEUR[+b.dataset.k.slice(1)])));
  const groupe = (cle, liste) => liste.map(([val, nom]) => el('button', { class: 'ph-btn' + (o[cle] === val ? ' on' : ''), onclick: e => {
    o[cle] = val; e.currentTarget.parentNode.querySelectorAll('.ph-btn').forEach(b => b.classList.toggle('on', b === e.currentTarget)); redessiner(); } }, nom));
  const voile = el('input', { type: 'range', class: 'ph-voile', min: '0', max: '0.8', step: '0.05', value: String(o.voile) });
  voile.oninput = () => { o.voile = +voile.value; redessiner(); };
  const exporter = async partager => {
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92));
    const fichier = new File([blob], 'verset-parolia.jpg', { type: 'image/jpeg' });
    if (partager && await partagerFichier(fichier, v.ref + ' · Parolia ' + LIEN_APP)) return;
    telecharger(blob, 'verset-parolia.jpg', 'Image enregistrée dans tes téléchargements 📥');
  };
  const boite = el('div', { class: 'ph-boite' },
    el('div', { class: 'ph-tete' }, el('button', { class: 'gi-fermer', 'aria-label': 'Fermer', onclick: () => f.remove() }, '✕'), el('h3', {}, '📸 Mode photo')),
    el('div', { class: 'ph-apercu' }, c),
    el('div', { class: 'ph-outils' },
      fonds,
      ligne('Format', ...groupe('format', Object.entries(FORMATS_PHOTO).map(([k, [, , n]]) => [k, n]))),
      ligne('Écriture', ...groupe('police', POLICES_PHOTO.map((p, i) => [i, p[2]]))),
      ligne('Texte', ...groupe('position', [['haut', 'En haut'], ['centre', 'Au milieu'], ['bas', 'En bas']])),
      ligne('Assombrir', voile),
      el('div', { class: 'ph-actions' },
        el('button', { class: 'btn', onclick: () => exporter(false) }, '📥 Enregistrer'),
        el('button', { class: 'btn principal', onclick: () => exporter(true) }, '📤 Partager'))));
  f.append(boite); document.body.append(f);
  marquer(); document.fonts.ready.then(() => dessinerPhoto(c, v, o));
}

/* ================= Application Android (Capacitor) =================
   Dans l'appli Android, les notifications passent par le téléphone lui-même
   (elles arrivent même quand Parolia est fermée). Sur le site web, rien ne change. */
// (NATIF est défini en haut du fichier)
async function permissionNatif() {
  if (!NATIF) return false;
  try {
    let p = await NATIF.checkPermissions();
    if (p.display !== 'granted') p = await NATIF.requestPermissions();
    return p.display === 'granted';
  } catch (e) { return false; }
}
// Deux catégories dans les réglages du téléphone, pour régler le son de chacune
// Les mélodies sont dans l'appli Android (res/raw) depuis la version qui contient ParoliaAchat.
// Un son de catégorie ne peut pas être changé après coup : d'où les nouveaux noms « -2 ».
// Le grand logo n'existe que dans les applis Android récentes (celles qui ont aussi l'achat)
const canalNatif = id => ({ channelId: 'parolia-' + id + (ACHAT ? '-2' : ''), iconColor: '#14245c', ...(ACHAT ? { largeIcon: 'logo_parolia' } : {}) });
async function creerCanaux() {
  try {
    const son = f => ACHAT ? { sound: f } : {};
    await NATIF.createChannel({ id: canalNatif('verset').channelId, name: 'Verset du jour', importance: 4, visibility: 1, vibration: true, ...son('notification_parolia.mp3') });
    await NATIF.createChannel({ id: canalNatif('alarme').channelId, name: 'Alarmes de prière', importance: 5, visibility: 1, vibration: true, ...son('alarme_priere.mp3') });
    if (ACHAT) for (const id of ['parolia-verset', 'parolia-alarme']) await NATIF.deleteChannel({ id });
  } catch (e) {}
}
// Depuis Android 14, l'heure exacte est refusée par défaut. Ne jamais planifier en « exact » sans cet accord :
// le module ouvrirait la page des réglages du téléphone à chaque enregistrement.
async function heureExacte() {
  try { return (await NATIF.checkExactNotificationSetting()).exact_alarm === 'granted'; } catch (e) { return false; }
}
async function demanderHeureExacte() {
  if (etat.exactDemande || await heureExacte()) return;
  etat.exactDemande = true; sauver();
  if (!confirm('Pour que l\'alarme arrive à la minute près, autorise « Alarmes et rappels » pour Parolia sur la page suivante.')) return;
  try { await NATIF.changeExactNotificationSetting(); } catch (e) {}
}
let minuteurNatif = null;
function planifierNatifBientot() { if (NATIF) { clearTimeout(minuteurNatif); minuteurNatif = setTimeout(planifierNatif, 800); } }
async function planifierNatif() {
  if (!NATIF || !VERSETS.length) return;
  try {
    const { notifications: anciennes } = await NATIF.getPending();
    if (anciennes.length) await NATIF.cancel({ notifications: anciennes.map(n => ({ id: n.id })) });
    if ((await NATIF.checkPermissions()).display !== 'granted') return;
    const exact = await heureExacte();
    const liste = [], maint = new Date(), L = VERSETS.length;
    let id = 1;
    const aLHeure = (jours, h) => { const d = new Date(); d.setDate(d.getDate() + jours); const [hh, mm] = h.split(':').map(Number); d.setHours(hh, mm, 0, 0); return d; };
    // Verset du jour, pour les 21 prochains jours
    if (etat.notif && !etat.calme) for (let j = 0; j < 21; j++) for (const h of etat.heures) {
      const quand = aLHeure(j, h); if (quand <= maint) continue;
      const v = VERSETS[(((numJour(quand) * 7 + etat.decalage) % L) + L) % L];
      const suite = finNotif(j === 0 && etat.lus.includes(jourCle())), ref = traduire(v.ref);
      liste.push({ id: id++, title: `📖 ${ref}`, body: `« ${v.text} »\n\n${suite}`, largeBody: `« ${v.text} »\n\n${suite}`,
        ...canalNatif('verset'), isExactNotification: exact, schedule: { at: quand, allowWhileIdle: true }, extra: { type: 'lire' } });
    }
    // Alarmes de prière, pour les 14 prochains jours
    for (const a of etat.alarmes || []) {
      if (a.on === false) continue;
      for (let j = 0; j < 14; j++) {
        const quand = aLHeure(j, a.h); if (quand <= maint || (a.j && a.j.length && !a.j.includes(quand.getDay()))) continue;
        liste.push({ id: id++, title: traduire('⏰ C\'est l\'heure de prier 🙏'), body: a.note || traduire('Prends un moment avec Dieu.'),
          ...canalNatif('alarme'), isExactNotification: exact, schedule: { at: quand, allowWhileIdle: true }, extra: { type: 'prier', alarme: a.id } });
      }
    }
    if (etat.jeune && etat.jeune.fin > Date.now()) liste.push({ id: id++, title: traduire('Ton jeûne est terminé'), body: traduire('Merci Seigneur pour ce temps avec toi.'), ...canalNatif('verset'), schedule: { at: new Date(etat.jeune.fin), allowWhileIdle: true }, extra: { type: 'jeune' } });
    // Mon agenda, pour les 60 prochains jours
    for (const x of AGENDA.natifs(maint)) liste.push({ id: id++, title: x.titre, body: x.corps, ...canalNatif('verset'), isExactNotification: exact, schedule: { at: x.quand, allowWhileIdle: true }, extra: { type: 'agenda' } });
    // « Dans 5 minutes »
    const rep = etat.alReport;
    if (rep && rep.t > Date.now()) {
      const a = (etat.alarmes || []).find(x => x.id === rep.id);
      liste.push({ id: id++, title: traduire('⏰ C\'est l\'heure de prier 🙏'), body: a && a.note || traduire('Prends un moment avec Dieu.'),
        ...canalNatif('alarme'), isExactNotification: exact, schedule: { at: new Date(rep.t), allowWhileIdle: true }, extra: { type: 'prier', alarme: rep.id } });
    }
    liste.sort((x, y) => x.schedule.at - y.schedule.at);
    if (liste.length) await NATIF.schedule({ notifications: liste.slice(0, 400) });
  } catch (e) { console.warn('Parolia : notifications', e); }
}
function demarrerNatif() {
  if (!NATIF) return;
  creerCanaux();
  NATIF.addListener('localNotificationActionPerformed', ({ notification: n }) => {
    const t = n.extra && n.extra.type;
    if (t === 'lire') lireAujourdhui();
    if (t === 'jeune') COEUR.jeune();
    if (t === 'agenda') AGENDA.page();
    if (t === 'prier') { allerVue('mediter'); setTimeout(() => $('#priereTexte')?.scrollIntoView({ block: 'center' }), 250); }
  });
  // Rappels déjà activés avant l'appli : demander l'autorisation du téléphone une fois
  if (etat.notif) permissionNatif().then(ok => { if (!ok) { etat.notif = false; sauver(); } planifierNatif(); });
  else planifierNatif();
}

/* ================= Bible d'étude (v5.28) : surligneur, notes, comparer, références ================= */
var COULEURS_SURL = [['jaune', '#ffe27a'], ['vert', '#a8ecb0'], ['bleu', '#a9cbff'], ['rose', '#ffb3cf'], ['violet', '#d3b8ff']];
function numRef(ref) {
  const m = /^(.+) (\d+):(\d+)/.exec(ref || ''); if (!m) return null;
  const l = LIVRES.find(x => x.name === m[1]); return l ? [l.n, +m[2], +m[3]] : null;
}
function nomRef(code) {
  const [a, fin] = code.split('-'); const [b, c, v] = a.split('.').map(Number);
  let t = `${livre(b).name} ${c}:${v}`;
  if (fin) t += '-' + (fin.includes('.') ? fin.replace('.', ':') : fin);
  return { b, c, v, t, fin };
}
var cacheXref = {};
async function chargerXref(b) {
  if (!cacheXref[b]) cacheXref[b] = fetch(`data/xref/${String(b).padStart(2, '0')}.json`).then(r => r.json()).catch(() => { delete cacheXref[b]; return {}; });
  return cacheXref[b];
}
async function texteRef(r) {
  const ch = await chapitreLangue(r.b, r.c);
  let fin = r.v;
  if (r.fin && !r.fin.includes('.')) fin = +r.fin;
  return ch.slice(r.v - 1, Math.min(fin, r.v + 5)).join(' ');
}
function etudeFeuille(v) {
  etat.surl = etat.surl || {}; etat.notesV = etat.notesV || {};
  const zc = $('#fCouleurs'), zp = $('#fPlus'); if (!zc || !zp) return;
  zc.replaceChildren(...COULEURS_SURL.map(([id, c]) => el('button', { class: 'f-pt' + (etat.surl[v.ref] === id ? ' on' : ''), style: `background:${c}`, 'aria-label': 'Surligner ' + id, onclick: () => surligner(v, id) })),
    el('button', { class: 'f-pt f-pt-x', 'aria-label': 'Sans couleur', onclick: () => surligner(v, '') }, '✕'));
  zp.replaceChildren();
  const n = etat.notesV[v.ref];
  if (n) zp.append(el('button', { class: 'f-note', onclick: () => noteVerset(v) }, el('b', {}, '✏️ Ma note'), el('span', {}, n.t)));
  const p = numRef(v.ref); if (!p) return;
  chargerXref(p[0]).then(x => {
    const liste = x[`${p[1]}:${p[2]}`]; if (!liste || versetFeuille !== v) return;
    const lu = el('div', { class: 'f-xlu' });
    zp.append(el('p', { class: 'etiquette f-xt' }, '🔗 Références croisées'),
      el('div', { class: 'f-xref' }, ...liste.map(code => {
        const r = nomRef(code);
        return el('button', { onclick: async e => {
          zp.querySelectorAll('.f-xref button').forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on');
          lu.replaceChildren(el('p', {}, await texteRef(r)), el('button', { class: 'lien', onclick: () => { fermerFeuille(); ouvrirRef({ dataset: { b: r.b, c: r.c, v: r.v } }); } }, `Ouvrir ${livre(r.b).name} ${r.c} ›`));
        } }, r.t);
      })), lu);
  });
}
function surligner(v, id) {
  etat.surl = { ...(etat.surl || {}) };
  if (id) etat.surl[v.ref] = id; else delete etat.surl[v.ref];
  etat.surlDate = { ...(etat.surlDate || {}), [v.ref]: Date.now() };
  sauver(); vibrer(8); if (id) mission('surligner');
  if (spanFeuille) { if (id) spanFeuille.dataset.s = id; else delete spanFeuille.dataset.s; }
  etudeFeuille(v); if ($('#v-favoris').classList.contains('active')) afficherFavoris();
}
function noteVerset(v) {
  const f = el('div', { class: 'al-feuille' }), fermer = () => f.remove();
  const champ = el('textarea', { class: 'at-champ', rows: 6, placeholder: 'Ce que ce verset me dit, une question, une prière…' });
  champ.value = (etat.notesV || {})[v.ref]?.t || '';
  const ok = () => {
    etat.notesV = { ...(etat.notesV || {}) }; const t = champ.value.trim();
    if (t) etat.notesV[v.ref] = { t, d: Date.now(), x: v.text }; else delete etat.notesV[v.ref];
    sauver(); fermer(); toast(t ? 'Note gardée ✏️' : 'Note effacée');
    if (spanFeuille) spanFeuille.classList.toggle('a-note', !!t);
    if (!$('#feuille').classList.contains('cache')) etudeFeuille(v);
    if ($('#v-favoris').classList.contains('active')) afficherFavoris();
  };
  f.append(el('div', { class: 'al-feuille-boite at-feuille' }, el('h3', {}, '✏️ Ma note'),
    el('p', { class: 'petit' }, `${v.ref} · « ${v.text.slice(0, 120)}${v.text.length > 120 ? '…' : ''} »`), champ,
    el('div', { class: 'actions' }, el('button', { class: 'btn principal', onclick: ok }, 'Enregistrer'), el('button', { class: 'btn', onclick: fermer }, 'Annuler'))));
  f.onclick = e => { if (e.target === f) fermer(); };
  document.body.append(f); setTimeout(() => champ.focus(), 100);
}
async function comparerVerset(v) {
  const p = numRef(v.ref); if (!p) return;
  const f = el('div', { class: 'al-feuille' }), fermer = () => f.remove();
  const liste = el('div', { class: 'cmp-liste' }, el('p', { class: 'petit' }, 'Chargement…'));
  f.append(el('div', { class: 'al-feuille-boite at-feuille' }, el('h3', {}, `⇄ ${v.ref}`), el('p', { class: 'petit' }, 'Le même verset dans toutes les versions'), liste,
    el('button', { class: 'btn', onclick: fermer }, 'Fermer')));
  f.onclick = e => { if (e.target === f) fermer(); };
  document.body.append(f);
  const lignes = await Promise.all(VERSIONS.filter(x => !x.z || x.id === etat.version).map(async ver => {
    let t = '';
    try {
      const d = ver.id ? await lireBible(ver.id, p[0]) : await chargerLivre(p[0]);
      t = (d[p[1] - 1] || [])[p[2] - 1] || '';
    } catch (e) {}
    return t ? el('div', { class: 'cmp-v' }, el('span', { class: 'vp-court' }, ver.court), el('div', {}, el('small', {}, `${ver.nom} · ${ver.langue}`), el('p', { lang: ver.lang.slice(0, 2) }, t),
      el('button', { class: 'lien', onclick: () => { dire(t, null, ver.lang); toast('🔊 ' + ver.court); } }, '🔊 Écouter'))) : null;
  }));
  liste.replaceChildren(...lignes.filter(Boolean));
}
function afficherEtude() {
  const z = $('#listeEtude'); if (!z) return; z.innerHTML = '';
  const s = Object.entries(etat.surl || {}).sort((a, b) => ((etat.surlDate || {})[b[0]] || 0) - ((etat.surlDate || {})[a[0]] || 0));
  const n = Object.entries(etat.notesV || {}).sort((a, b) => b[1].d - a[1].d);
  if (n.length) z.append(el('h3', { class: 'etude-t' }, `✏️ Mes notes (${n.length})`), el('div', { class: 'etude-liste' }, ...n.map(([ref, o]) =>
    el('button', { class: 'etude-el', onclick: () => noteVerset({ ref, text: o.x || '' }) }, el('b', {}, ref), el('p', {}, o.t)))));
  if (s.length) {
    z.append(el('h3', { class: 'etude-t' }, `🖍️ Mes surlignages (${s.length})`));
    const g = el('div', { class: 'etude-liste' }); z.append(g);
    s.slice(0, 60).forEach(async ([ref, c]) => {
      const p = numRef(ref); if (!p) return;
      const t = ((await chargerLivre(p[0]))[p[1] - 1] || [])[p[2] - 1] || '';
      g.append(el('button', { class: 'etude-el', 'data-s': c, onclick: () => ouvrirRef({ dataset: { b: p[0], c: p[1], v: p[2] } }) }, el('b', {}, ref), el('p', {}, t)));
    });
  }
}

/* ================= Dévotion (v5.28) : verset de l'heure, badges, prière du jour ================= */
function versetHeure() {
  const d = new Date(), h = d.getHours();
  return { h, v: VERSETS[((numJour() * 24 + h) * 37 + 11) % VERSETS.length] };
}
function afficherVersetHeure() {
  const z = $('#versetHeure'); if (!z || !VERSETS.length) return;
  const { h, v } = versetHeure(); if (z.dataset.h === String(h) && z.childNodes.length) return;
  z.dataset.h = h;
  const pts = el('div', { class: 'vh-pts' });
  for (let i = 0; i < 24; i += 3) pts.append(el('i', { class: h >= i && h < i + 3 ? 'on' : h >= i + 3 ? 'fait' : '' }));
  z.replaceChildren(el('div', { class: 'vh-tete' }, el('span', { class: 'etiquette' }, `⏳ Verset de l'heure · ${h}h`), el('span', { class: 'vh-prochain' }, `prochain à ${(h + 1) % 24}h`)),
    el('p', { class: 'vh-texte' }, `« ${v.text} »`), el('p', { class: 'vh-ref' }, v.ref), pts,
    el('div', { class: 'actions' }, el('button', { class: 'btn', onclick: () => ecouterSeul(v) }, '🔊 Écouter'), el('button', { class: 'btn', onclick: () => ouvrirFeuille(v) }, '⋯ Plus')));
}
setInterval(() => { if (document.visibilityState === 'visible' && $('#v-mediter').classList.contains('active')) afficherVersetHeure(); }, 60000);
// [seuil, image de img/badges/, nom]
var BADGES = [[3, 'graine', 'Graine'], [7, 'disciple', 'Disciple'], [15, 'pionnier', 'Pionnier'], [30, 'fidele', 'Fidèle'], [60, 'veilleur', 'Veilleur'], [100, 'pilier', 'Pilier'], [200, 'aigle', 'Aigle'], [365, 'couronne', 'Couronne de vie']];
var BADGES_AMIS = [[1, 'messager', 'Messager'], [3, 'semeur', 'Semeur'], [10, 'rassembleur', 'Rassembleur'], [25, 'ambassadeur', 'Ambassadeur']];
const medaille = (id, attrs = {}) => el('img', { src: `img/badges/${id}.webp`, alt: '', width: 220, height: 220, loading: 'lazy', onerror: e => { e.target.style.visibility = 'hidden'; }, ...attrs });
const joursTexte = n => `${n} jours`, amisTexte = n => n > 1 ? `${n} amis invités` : '1 ami invité';
// La médaille en grand : quand on la gagne, ou en la touchant dans « Mes badges »
function montrerMedaille([, id, nom], texte, nouvelle) {
  $('.md-plein')?.remove();
  const fermer = () => { f.classList.remove('vu'); setTimeout(() => f.remove(), 300); };
  const f = el('div', { class: 'md-plein', role: 'dialog', 'aria-modal': 'true', 'aria-label': nom, onclick: e => { if (e.target === f) fermer(); } },
    el('i', { class: 'md-rayons', 'aria-hidden': 'true' }), nouvelle ? el('p', { class: 'md-sur' }, 'Nouveau badge !') : '',
    medaille(id, { class: 'md-grande', loading: 'eager' }), el('h2', {}, nom), el('p', {}, texte),
    el('button', { class: 'btn principal md-fermer', onclick: fermer }, nouvelle ? 'Merci Seigneur !' : 'Fermer'),
    el('button', { class: 'btn md-partager', onclick: () => partagerTexte(`🏅 J'ai gagné le badge « ${nom} » sur Parolia !\n${LIEN_APP}?ami=${monCode()}`) }, 'Partager'));
  document.body.append(f); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add('vu')));
  if (nouvelle) { setTimeout(fete, 350); new Audio('audio/notification.mp3').play().catch(() => {}); vibrer([60, 40, 90]); }
}
function afficherBadges() {
  const z = $('#badgesSerie'); if (!z) return;
  const s = serie(); etat.serieMax = Math.max(etat.serieMax || 0, s);
  const nouveau = BADGES.filter(b => etat.serieMax >= b[0]).length;
  if (nouveau > (etat.badgesVus || 0)) { const b = BADGES[nouveau - 1]; etat.badgesVus = nouveau; sauver(); setTimeout(() => montrerMedaille(b, joursTexte(b[0]), true), 900); }
  const suiv = BADGES.find(b => etat.serieMax < b[0]), but = suiv || BADGES[BADGES.length - 1];
  z.replaceChildren(el('button', { class: 'bd-suivant', type: 'button', onclick: () => ensemble('badges') },
    medaille(but[1], { class: suiv ? 'md-attente' : '' }),
    el('span', {}, el('b', {}, suiv ? but[2] : 'Tous les badges gagnés !'),
      suiv ? el('small', {}, suiv[0] - s > 1 ? `Encore ${suiv[0] - s} jours pour ce badge` : 'Encore 1 jour pour ce badge') : '',
      suiv ? el('i', { class: 'bd-barre' }, el('i', { style: `width:${Math.max(4, Math.min(100, s / suiv[0] * 100))}%` })) : ''),
    svgIc('i-chevron')));
}
var PRIERES_JOUR = [
  [19, 23, 1, 'Seigneur, tu es mon berger. Aujourd\'hui je ne veux pas avoir peur de manquer. Conduis-moi, garde mon cœur en paix, et apprends-moi à te faire confiance dans chaque petite chose. Amen.'],
  [43, 14, 27, 'Jésus, tu me donnes ta paix. Je te confie ce qui m\'inquiète. Calme mes pensées, et aide-moi à apporter la paix autour de moi aujourd\'hui. Amen.'],
  [50, 4, 13, 'Père, quand je me sens faible, rappelle-moi que ta force est avec moi. Donne-moi le courage de faire ce qui est juste, même quand c\'est difficile. Amen.'],
  [20, 3, 5, 'Seigneur, je ne veux pas compter seulement sur ce que je comprends. Guide mes choix, mes paroles et mes pas. Montre-moi le bon chemin. Amen.'],
  [23, 41, 10, 'Dieu fidèle, tu es avec moi. Quand j\'ai peur, tiens ma main. Fortifie-moi, et rappelle-moi que je ne suis jamais seul. Amen.'],
  [40, 11, 28, 'Jésus, je viens à toi avec ma fatigue. Prends ce qui est trop lourd pour moi, et donne-moi ton repos. Merci de m\'accueillir tel que je suis. Amen.'],
  [45, 8, 28, 'Père, même quand je ne comprends pas tout, je crois que tu fais concourir toutes choses au bien. Aide-moi à garder confiance aujourd\'hui. Amen.'],
  [19, 46, 1, 'Seigneur, tu es mon refuge. Quand tout bouge autour de moi, sois mon rocher. Je me cache en toi et je trouve la paix. Amen.'],
  [24, 29, 11, 'Dieu, tu as des projets de paix pour moi. Je te confie mon avenir, mes études, ma famille. Donne-moi l\'espérance. Amen.'],
  [52, 5, 16, 'Seigneur, apprends-moi à être toujours joyeux, à prier sans cesse et à dire merci en toute chose. Merci pour ce jour que tu me donnes. Amen.'],
  [46, 13, 4, 'Jésus, apprends-moi à aimer comme toi : avec patience et bonté. Aide-moi à pardonner et à être doux avec les autres aujourd\'hui. Amen.'],
  [19, 119, 105, 'Seigneur, ta Parole est une lampe pour mes pieds. Éclaire mon chemin aujourd\'hui, et donne-moi envie de te lire chaque jour. Amen.'],
  [6, 1, 9, 'Dieu, tu me demandes d\'être fort et courageux. Je ne veux pas trembler, car tu es avec moi partout où je vais. Amen.'],
  [62, 1, 9, 'Père, je te demande pardon pour ce que j\'ai mal fait. Merci de me pardonner et de me purifier. Donne-moi un cœur nouveau. Amen.']
];
function momentPriere() { const h = new Date().getHours(); return h < 12 ? ['Prière du matin', '🌅'] : h >= 18 ? ['Prière du soir', '🌙'] : ['Prière du jour', '🙏']; }
async function priereDuJour() {
  if ($('.tc')) return;
  const [b, c, v, priere] = PRIERES_JOUR[numJour() % PRIERES_JOUR.length];
  let t = ''; try { t = (await chapitreLangue(b, c))[v - 1] || ''; } catch (e) { toast(ERREURS_COM.reseau); return; }
  const ref = `${livre(b).name} ${c}:${v}`;
  const [titre, ic] = momentPriere(), n = numJour() % 66 + 1;
  const f = el('div', { class: 'tc pj' }, el('div', { class: 'pj-fond', style: `background-image:url(img/scenes/${String(n).padStart(2, '0')}.webp)` }));
  const boite = el('div', { class: 'tc-boite' }); f.append(boite); document.body.append(f);
  requestAnimationFrame(() => f.classList.add('vu'));
  let voix = true;
  let fermerSon = () => {};
  const fermer = () => { fermerSon(); taireVoix(); f.classList.remove('vu'); setTimeout(() => f.remove(), 500); };
  const amen = () => { fermerSon(); taireVoix(); noterJour('priere'); faitEtape('prier'); fete(); vibrer([60, 40, 60]); 
    boite.replaceChildren(el('div', { class: 'tc-ic' }, '🙌'), el('h2', {}, 'Amen'), el('p', { class: 'tc-txt' }, 'Que la paix de Dieu garde ton cœur aujourd\'hui.'), el('button', { class: 'btn principal', onclick: fermer }, 'Terminer')); };
  const txt = el('p', { class: 'tc-txt verset entre' }, `« ${t} »`), pr = el('p', { class: 'tc-txt pj-priere' });
  const bVoix = el('button', { class: 'tc-pill on', onclick: () => { voix = !voix; bVoix.classList.toggle('on', voix); if (!voix) taireVoix(); } }, '🗣️ Voix');
  boite.append(el('p', { class: 'etiquette' }, `${ic} ${titre}`), txt, el('p', { class: 'tc-ref' }, ref), pr,
    el('div', { class: 'tc-ctrl' }, bVoix, el('button', { class: 'btn principal', onclick: amen }, '🙏 Amen'), el('button', { class: 'rond tc-x', 'aria-label': 'Fermer', onclick: fermer }, '✕')));
  const mots = traduire(priere).split(' ');
  const ecrire = () => { let i = 0; const tic = setInterval(() => { if (!f.isConnected) return clearInterval(tic); pr.textContent = mots.slice(0, ++i).join(' '); if (i >= mots.length) clearInterval(tic); }, 260); };
  const ip = numJour() % PRIERES_JOUR.length, son = new Audio(`audio/prieres/p${String(ip).padStart(2, '0')}.mp3`);
  const voixTel = () => { if (VOIX_TEL) { taireVoix(); dire(`${t}. ${ref.replace(':', langueChoisie() === 'fr' ? ', verset ' : ', ')}.`, () => { if (voix && f.isConnected) dire(priere); }); } };
  const enFr = langueChoisie() === 'fr'; // les prières enregistrées sont en français
  if (enFr) son.play().catch(() => voixTel()); else voixTel();
  bVoix.onclick = () => { voix = !voix; bVoix.classList.toggle('on', voix); if (!voix) { son.pause(); taireVoix(); } else if (enFr) son.play().catch(() => {}); else voixTel(); };
  fermerSon = () => son.pause();
  setTimeout(ecrire, 2500);
}

/* ================= Histoires de la Bible (v5.28) ================= */
var HISTOIRES = [
  ['La Création', 1, 1, 1, 31, 'Dieu crée le monde en six jours'],
  ['Noé et le déluge', 1, 7, 1, 24, 'Une arche, des animaux et une promesse'],
  ['Abraham et Isaac', 1, 22, 1, 19, 'La foi d\'Abraham mise à l\'épreuve'],
  ['Joseph vendu par ses frères', 1, 37, 12, 36, 'Du rêve à la trahison'],
  ['La mer Rouge s\'ouvre', 2, 14, 15, 31, 'Dieu sauve son peuple'],
  ['Balaam et son ânesse', 4, 22, 21, 35, 'Un âne qui parle !'],
  ['David et Goliath', 9, 17, 32, 51, 'Un berger contre un géant'],
  ['Élie et le feu du ciel', 11, 18, 20, 39, 'Le vrai Dieu répond'],
  ['Daniel dans la fosse aux lions', 27, 6, 10, 28, 'Fidèle même en danger'],
  ['Jonas et le grand poisson', 32, 1, 1, 17, 'On ne fuit pas Dieu'],
  ['La naissance de Jésus', 42, 2, 1, 20, 'Une crèche à Bethléhem'],
  ['Jésus marche sur l\'eau', 40, 14, 22, 33, 'Pierre, viens !'],
  ['Les pains multipliés', 43, 6, 1, 14, '5 pains, 2 poissons, 5000 personnes'],
  ['Le fils prodigue', 42, 15, 11, 32, 'Un père qui attend son fils'],
  ['Lazare revient à la vie', 43, 11, 32, 44, 'Lazare, sors !'],
  ['La résurrection', 40, 28, 1, 10, 'Il n\'est point ici, il est ressuscité']
];
const vignetteHistoire = (h, i) => el('button', { class: 'vignette hist-v', style: `animation-delay:${i * .05}s`, onclick: () => ouvrirHistoire(i) },
  el('div', { class: 'image', style: `background-image:url(img/scenes/${String(h[1]).padStart(2, '0')}.webp)` },
    el('span', { class: 'lecture' }, '▶'), (etat.histVues || {})[i] ? el('span', { class: 'hist-vu' }, '✓') : null),
  el('h4', {}, h[0]), el('p', {}, `${livre(h[1]).name} ${h[2]} · ${h[5]}`));
function afficherToutesHistoires() { $('#listeHistoires').replaceChildren(...HISTOIRES.map(vignetteHistoire)); }
async function ouvrirHistoire(i) {
  const [nom, b, c, v1, v2, sous] = HISTOIRES[i], l = livre(b);
  let vs; try { vs = (await chapitreLangue(b, c)).slice(v1 - 1, v2); } catch (e) { toast(ERREURS_COM.reseau); return; }
  const ref = `${l.name} ${c}:${v1}-${v2}`;
  const img = `img/scenes/${String(b).padStart(2, '0')}.webp`;
  const f = el('div', { class: 'al-feuille' }), fermer = () => { taireVoix(); f.remove(); };
  const marquer = () => { etat.histVues = { ...(etat.histVues || {}), [i]: 1 }; sauver(); if ($('#v-histoires').classList.contains('active')) afficherToutesHistoires(); mission('histoire'); };
  f.append(el('div', { class: 'al-feuille-boite at-feuille hist-feuille' },
    el('div', { class: 'hist-image', style: `background-image:url(${img})` }, el('div', {}, el('b', {}, nom), el('small', {}, `${ref} · ${sous}`))),
    el('div', { class: 'hist-onglets' },
      el('button', { class: 'btn principal', onclick: () => { fermer(); regarderHistoire(nom, ref, img, vs, marquer, i); } }, '▶ Regarder'),
      el('button', { class: 'btn', onclick: () => { fermer(); marquer(); ouvrirRef({ dataset: { b, c, v: v1 } }); } }, '📖 Lire'),
      el('button', { class: 'btn', onclick: () => { fermer(); regarderHistoire(nom, ref, img, vs, marquer, i); } }, '🎧 Écouter'),
      el('button', { class: 'btn', onclick: () => { fermer(); marquer(); allerVue('ia'); envoyerIA(`Aide-moi à étudier l'histoire « ${nom} » (${ref}). Raconte-la simplement, explique le contexte, ce qu'elle nous apprend sur Dieu, une leçon pour ma vie aujourd'hui, puis pose-moi 3 questions pour vérifier que j'ai compris.`, `📚 Étudier : ${nom}`); } }, '✨ Étudier')),
    el('p', { class: 'hist-extrait' }, vs.slice(0, 3).join(' ') + (vs.length > 3 ? ' …' : '')),
    el('button', { class: 'btn', onclick: fermer }, 'Fermer')));
  f.onclick = e => { if (e.target === f) fermer(); };
  document.body.append(f);
}
function regarderHistoire(nom, ref, img, vs, marquer, num = -1) {
  if ($('.tc')) return;
  const f = el('div', { class: 'tc pj hist-film' }, el('div', { class: 'pj-fond zoom', style: `background-image:url(${img})` }));
  const boite = el('div', { class: 'tc-boite' }); f.append(boite); document.body.append(f);
  requestAnimationFrame(() => f.classList.add('vu'));
  let i = -1, pause = false, voix = VOIX_TEL, tm = null;
  const titre = el('h2', {}, nom), sous = el('p', { class: 'tc-txt verset entre' }), compte = el('p', { class: 'tc-ref' }, ref);
  const barre = el('div', { class: 'hist-barre' }, el('i'));
  const son = num >= 0 && langueChoisie() === 'fr' ? new Audio(`audio/histoires/h${String(num).padStart(2, '0')}.mp3`) : null;
  const fermer = () => { clearTimeout(tm); i = 1e9; if (son) son.pause(); taireVoix(); f.classList.remove('vu'); setTimeout(() => f.remove(), 500); };
  const finFilm = () => { marquer(); fete(); boite.replaceChildren(el('div', { class: 'tc-ic' }, '🎬'), el('h2', {}, 'Fin'), el('p', { class: 'tc-txt' }, nom), compte,
      el('div', { class: 'tc-ctrl' }, el('button', { class: 'btn principal', onclick: fermer }, 'Terminer'))); };
  const montrer = k => { if (k === i || k >= vs.length) return; i = k; sous.classList.remove('entre'); void sous.offsetWidth; sous.classList.add('entre'); sous.textContent = vs[i]; barre.firstChild.style.width = `${(i + 1) / vs.length * 100}%`; };
  let modeSon = false;
  if (son) {
    const poids = [nom.length + 25, ...vs.map(v => v.length + 25)], tot = poids.reduce((a, b) => a + b, 0);
    son.ontimeupdate = () => { if (!son.duration) return; let x = son.currentTime / son.duration * tot - poids[0], k = 0; if (x < 0) return; while (k < vs.length - 1 && x > poids[k + 1]) { x -= poids[k + 1]; k++; } montrer(k); };
    son.onended = finFilm;
  }
  const suivant = () => {
    if (pause || !f.isConnected) return; i++;
    if (i >= vs.length) { finFilm(); return; }
    sous.classList.remove('entre'); void sous.offsetWidth; sous.classList.add('entre'); sous.textContent = vs[i];
    barre.firstChild.style.width = `${(i + 1) / vs.length * 100}%`;
    clearTimeout(tm);
    if (voix) dire(vs[i], () => { tm = setTimeout(suivant, 400); });
    else tm = setTimeout(suivant, 1500 + vs[i].split(' ').length * 380);
  };
  const bP = el('button', { class: 'rond', 'aria-label': 'Pause', onclick: () => { pause = !pause; bP.textContent = pause ? '▶' : '⏸'; if (modeSon) { pause ? son.pause() : son.play(); return; } if (pause) { clearTimeout(tm); taireVoix(); } else { i--; suivant(); } } }, '⏸');
  const bV = el('button', { class: 'tc-pill' + (voix ? ' on' : ''), onclick: () => { voix = !voix; bV.classList.toggle('on', voix); taireVoix(); } }, '🗣️ Voix');
  boite.append(el('p', { class: 'etiquette' }, '📽️ Histoire de la Bible'), titre, sous, barre,
    el('div', { class: 'tc-ctrl' }, bP, bV, el('button', { class: 'rond tc-x', 'aria-label': 'Fermer', onclick: fermer }, '✕')));
  taireVoix();
  const voixTel = () => { if (voix) dire(nom, () => { tm = setTimeout(suivant, 300); }); else tm = setTimeout(suivant, 1200); };
  if (!son) { voixTel(); return; }
  son.play().then(() => { modeSon = true; bV.remove(); }).catch(voixTel);
}

/* ================= Bible lue par une voix IA (v5.29) ================= */
function poidsAudio() { const p = [30, ...V.spans.map(x => x.dataset.t.length + 20)]; return { p, tot: p.reduce((a, b) => a + b, 0) }; }
function sautAudio(k) {
  if (!V.audio || !V.audio.duration) return;
  const { p, tot } = poidsAudio(); let x = p[0]; for (let j = 0; j < k && j < V.spans.length; j++) x += p[j + 1];
  V.audio.currentTime = x / tot * V.audio.duration;
}
async function voixHumaine(titre) {
  const b = V.b, c = V.c;
  const cle = `${b}-${c}`, deja = voixDuJour();
  if (!deja.includes(cle) && deja.length >= voixMax()) {
    V.raisonIA = 'limite';
    if (VOIX_TEL) toast(`Tes ${voixMax()} chapitres en voix IA du jour sont écoutés. Je continue avec la voix du téléphone`);
    return false;
  }
  toast('🎙️ Préparation de la voix…');
  const r = await Promise.race([serveur('voix', { b, c, titre }), new Promise(ok => setTimeout(() => ok({ ok: false }), 120000))]);
  V.raisonIA = (r && r.erreur) || (r && r.ok && !r.url ? 'vieux-serveur' : '');
  if (r && r.ok && r.url && !voixDuJour().includes(cle)) { etat.voixJour = { j: jourCle(), l: [...voixDuJour(), cle] }; sauver(); }
  if (!r || !r.ok || !r.url || !V.actif || V.b !== b || V.c !== c) return false;
  const a = new Audio(r.url); a.playbackRate = V.vitesse;
  try { await a.play(); } catch (e) { V.raisonIA = 'lecture:' + e.name; return false; }
  if (!V.actif || V.b !== b || V.c !== c) { a.pause(); return true; }
  taireVoix(); V.jeton = null; V.audio = a; V.i = -1;
  a.ontimeupdate = () => {
    if (!a.duration || V.audio !== a) return;
    const { p, tot } = poidsAudio(); let x = a.currentTime / a.duration * tot - p[0], k = 0; if (x < 0) return;
    while (k < V.spans.length - 1 && x > p[k + 1]) { x -= p[k + 1]; k++; }
    if (k !== V.i) { V.spans.forEach(s => s.classList.remove('voix')); V.i = k; const s = V.spans[k]; s.classList.add('voix'); s.scrollIntoView({ behavior: 'smooth', block: 'center' }); majLecteur(); }
  };
  a.onended = () => { if (V.audio !== a) return; V.audio = null; V.spans.forEach(s => s.classList.remove('voix')); finChapitreVoix(); };
  a.onerror = () => { if (V.audio !== a) return; V.audio = null; lireVerset(Math.max(0, V.i)); };
  return true;
}

/* ================= Recherche dans toute la Bible (v5.30) ================= */
const sansAccent = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/’/g, "'").toLowerCase();
async function chercherBible(saisie) {
  const q = sansAccent(saisie.trim());
  // « jean 3:16 », « 1 corinthiens 13 »
  const m = /^(.+?)\s+(\d{1,3})(?:\s*[:.,]\s*(\d{1,3}))?$/.exec(q);
  const l = m && (LIVRES.find(x => sansAccent(x.name) === m[1]) || LIVRES.find(x => sansAccent(x.name).startsWith(m[1])));
  if (l && +m[2] >= 1 && +m[2] <= l.chapters) return ouvrirRef({ dataset: { b: l.n, c: +m[2], v: +m[3] || '' } });
  if (q.split(/\s+/).length > 6) { OUTILS.verifier(saisie.trim()); return; } // une phrase entière : on vérifie la citation
  const zone = $('#lireContenu'), r = $('#lireRetour');
  $('#lireTitre').textContent = 'Recherche'; r.classList.remove('cache'); r.onclick = () => afficherLivres();
  const info = el('p', { class: 'petit' }, 'Recherche…'), liste = el('div', { class: 'resultats' });
  zone.replaceChildren(info, liste); window.scrollTo(0, 0);
  const mots = q.split(/\s+/).filter(Boolean), MAX = 200;
  let n = 0, absents = 0;
  for (const x of LIVRES) {
    let chap;
    try { chap = await chargerVersion(x.n); } catch (e) { absents++; continue; }
    if (!info.isConnected) return; // la personne est partie ailleurs
    chap.forEach((vs, c) => vs.forEach((t, v) => {
      const simple = sansAccent(t || '');
      if (!mots.every(k => simple.includes(k)) || ++n > MAX) return;
      liste.append(el('button', { class: 'resultat', onclick: () => ouvrirRef({ dataset: { b: x.n, c: c + 1, v: v + 1 } }) }, el('b', {}, `${x.name} ${c + 1}:${v + 1}`), el('span', {}, t)));
    }));
  }
  info.textContent = (n ? `${n} verset${n > 1 ? 's' : ''} pour « ${saisie.trim()} »` + (n > MAX ? `, voici les ${MAX} premiers` : '') : `Aucun verset avec « ${saisie.trim()} »`)
    + (absents ? `. ${absents} livres pas encore gardés sur ton appareil n'ont pas été lus.` : '');
}

/* ================= Toute la Bible hors ligne (v5.30) ================= */
let bibleEnCours = null; // { id, n } : la version en cours et le livre atteint
const dossierVersion = id => id ? `data/${id}/` : 'data/';
const horsLigne = () => { if (!etat.horsLigne) etat.horsLigne = etat.bibleLocale ? [''] : []; return etat.horsLigne; };
const versionsPrincipales = () => VERSIONS.filter(v => !v.z);
async function garderVersion(v) {
  const cache = 'caches' in window ? await caches.open('parolia-bible') : null;
  if (!cache) throw new Error('cache');
  for (let n = 1; n <= 66; n++) {
    bibleEnCours = { id: v.id, n }; majBibleLocale();
    if (v.m && v.m.includes(n)) continue; // livre absent de cette traduction
    const u = `${dossierVersion(v.id)}b${String(n).padStart(2, '0')}.${v.z ? 'gz' : 'json'}`;
    if (await cache.match(u)) continue;
    const r = await fetch(u);
    if (!r.ok) throw new Error(u);
    if (!(await cache.match(u))) await cache.put(u, r);
  }
  if (!horsLigne().includes(v.id)) etat.horsLigne.push(v.id);
  if (!v.id) etat.bibleLocale = true;
  sauver();
}
async function telechargerBible(visible, liste = [versionActuelle()]) {
  if (bibleEnCours) { if (visible) toast('Téléchargement déjà en cours…'); return; }
  bibleEnCours = { id: null, n: 0 };
  try {
    for (const v of liste) if (!horsLigne().includes(v.id)) await garderVersion(v);
    if (visible) toast('C\'est sur ton appareil. Tu peux lire sans internet ✓');
  } catch (er) {
    if (visible) toast('Téléchargement arrêté. Vérifie ta connexion, puis réessaie : il reprendra où il était.');
  }
  bibleEnCours = null; majBibleLocale();
}
function majBibleLocale() {
  const toutes = versionsPrincipales(), faites = toutes.filter(v => horsLigne().includes(v.id)).length;
  $('#pHorsLigneEtat').textContent = `${faites} / ${toutes.length} versions sur ton appareil`;
  document.querySelectorAll('.hl-v').forEach(b => {
    const id = b.dataset.id, enCours = bibleEnCours?.id === id, fait = horsLigne().includes(id);
    b.classList.toggle('on', fait); b.style.setProperty('--p', enCours ? bibleEnCours.n / 66 : fait ? 1 : 0);
    b.querySelector('.hl-etat').replaceChildren(enCours ? `${Math.round(bibleEnCours.n / 66 * 100)} %` : svgIc(fait ? 'i-check' : 'i-telecharger'));
  });
}
function ouvrirHorsLigne() {
  const f = el('div', { class: 'al-feuille' }), ici = versionActuelle();
  const liste = [...(ici.z ? [ici] : []), ...versionsPrincipales()];
  f.append(el('div', { class: 'al-feuille-boite version-boite' }, el('h3', {}, 'Lire sans internet'),
    el('p', { class: 'petit' }, 'Touche une Bible pour la garder sur ton appareil. Environ 4 Mo chacune.'),
    el('div', { class: 'lg-liste' }, ...liste.map(v => el('button', { class: 'version-choix hl-v', 'data-id': v.id, onclick: () => horsLigne().includes(v.id) ? toast('Déjà sur ton appareil ✓') : telechargerBible(true, [v]) },
      drapeau(v.id), el('span', { class: 'vc-nom', 'data-brut': '' }, v.nom), el('span', { class: 'hl-etat' })))),
    el('button', { class: 'btn principal large', onclick: () => telechargerBible(true, liste) }, 'Tout garder sur mon appareil'),
    el('button', { class: 'al-stop', onclick: () => f.remove() }, 'Fermer')));
  f.addEventListener('click', e => { if (e.target === f) f.remove(); });
  document.body.append(f); majBibleLocale();
}
// Sans rien demander, mais seulement sur une bonne connexion : la version choisie, puis les autres grandes versions
function bibleHorsLigneAuto() {
  const c = navigator.connection;
  if (navigator.onLine === false || (c && (c.saveData || c.type === 'cellular' || (c.effectiveType && c.effectiveType !== '4g')))) return;
  const wifi = c && c.type === 'wifi';
  telechargerBible(false, wifi ? [versionActuelle(), ...versionsPrincipales()] : [versionActuelle(), VERSIONS[0]]);
}

/* ================= Sauvegarde de la progression (v5.30) ================= */
function sauvegarder() {
  telecharger(new Blob([JSON.stringify({ parolia: 1, date: new Date().toISOString(), etat })], { type: 'application/json' }), `parolia_sauvegarde_${jourCle()}.json`,
    'Sauvegarde enregistrée. Garde ce fichier pour ton prochain téléphone 💾');
}
async function restaurer(e) {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let d;
  try { d = JSON.parse(await f.text()); } catch (er) {}
  const x = d && d.parolia === 1 && d.etat;
  if (!x || typeof x !== 'object' || !Array.isArray(x.favoris) || !Array.isArray(x.lus)) { toast('Ce fichier n\'est pas une sauvegarde Parolia'); return; }
  if (!confirm('Remplacer la progression de cet appareil par celle de la sauvegarde ?')) return;
  // le compte de cet appareil reste le même
  const compte = etat.email ? { email: etat.email, prenom: etat.prenom } : {};
  etat = Object.assign({}, DEFAUT, x, compte, { bibleLocale: false, horsLigne: [] }); sauver();
  toast('Progression restaurée ✓'); setTimeout(() => location.reload(), 900);
}

/* ================= Bouton Retour du téléphone (v5.30) ================= */
// Sans cela, « Retour » fermait l'appli depuis n'importe quel écran.
function fermerDessus() {
  if ($('#alSonne')) { arreterSonnerie(); return true; }
  const clic = s => { const b = [...document.querySelectorAll(s)].pop(); if (b) b.click(); return !!b; };
  if (clic('.md-plein .md-fermer')) return true;
  if (clic('.hist-film.vu .tc-x') || clic('.hist-film.vu .btn.principal')) return true;
  if (clic('.pro-plein .pro-x')) return true;
  const page = [...document.querySelectorAll('.eg-page,.al-feuille')].pop();
  if (page) { (page.querySelector('.eg-fermer') || page).click(); return true; }
  if (clic('.fete:not(.fin) .fete-go')) return true;
  if (clic('.gi-fond') || clic('.ph-fond .gi-fermer') || clic('.df-jeu .df-quitter') || clic('.df-jeu .btn')) return true;
  if ($('.tc.vu')) return clic('.tc.vu .tc-plus-tard') || clic('.tc.vu .tc-x') || clic('.tc.vu .btn.principal');
  if (!$('#tour').classList.contains('cache')) { $('#tourPasser').click(); return true; }
  if (!$('#feuille').classList.contains('cache')) { fermerFeuille(); return true; }
  if (document.body.classList.contains('zen')) { $('#medZen').click(); return true; }
  return false;
}
// Un pas en arrière dans l'appli. Faux = on est déjà à l'accueil, plus rien à fermer.
function retourArriere() {
  if (fermerDessus()) return true;
  const vue = $('.vue.active'), retour = $('#lireRetour');
  if (!vue || vue.id === 'v-accueil') return false;
  if (vue.id === 'v-lire' && !retour.classList.contains('cache')) retour.click();
  else if (vue.id === 'v-quiz' && !$('#quizJeu').classList.contains('cache')) $('#qjQuitter').click();
  else allerVue(DANS_MENU.includes(vue.id.slice(2)) ? 'menu' : 'accueil');
  return true;
}
// Appelé par l'appli Android quand on touche le triangle.
let quitterAvant = 0;
window.paroliaRetour = () => {
  if ($('#coquille').classList.contains('cache')) return false;
  if (retourArriere()) return true;
  if (Date.now() - quitterAvant < 2400) return false;
  quitterAvant = Date.now(); toast('Appuie encore sur Retour pour quitter', 2400); return true;
};
let retourPret = false;
function brancherRetour() {
  if (retourPret) return; retourPret = true;
  if (!history.state?.parolia) history.pushState({ parolia: 1 }, '');
  // Chrome saute les étapes ajoutées sans toucher l'écran : deux « Retour » de suite fermaient l'appli.
  // On revient donc sur la même étape au lieu d'en ajouter une nouvelle.
  const garder = () => history.forward();
  addEventListener('popstate', () => {
    if (history.state?.parolia) return;
    if (retourArriere()) return garder();
    toast('Appuie encore sur Retour pour quitter', 2400);
    // Il touche l'écran ou attend : il reste, on se remet en place.
    const rester = () => { clearTimeout(minuterie); removeEventListener('pointerdown', rester, true); if (!history.state?.parolia) garder(); };
    const minuterie = setTimeout(rester, 2400); addEventListener('pointerdown', rester, true);
  });
}
