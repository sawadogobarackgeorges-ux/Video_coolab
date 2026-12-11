/* Parolia — application biblique (Louis Segond 1910, domaine public) */
'use strict';

const CLE = 'parolia';
const DEFAUT = {
  prenom: '', heures: ['06:00'], notif: false, taille: 19,
  plan: 'jean21', planJour: 0, lus: [], chapLus: {}, decalage: 0, dejaVu: false,
  favoris: [], dernier: null
};
let etat = Object.assign({}, DEFAUT, JSON.parse(localStorage.getItem(CLE) || '{}'));
let LIVRES = [], VERSETS = [];
const cacheLivres = {};

const $ = s => document.querySelector(s);
const el = (tag, attrs = {}, ...enfants) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
  }
  enfants.flat().forEach(c => c != null && e.append(c));
  return e;
};
const vibrer = (ms = 10) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

/* ---------- Dates ---------- */
const jourCle = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const numJour = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

function sauver() { localStorage.setItem(CLE, JSON.stringify(etat)); partagerConfigAvecSW(); }

/* ---------- Données ---------- */
async function chargerLivre(n) {
  if (!cacheLivres[n]) cacheLivres[n] = await fetch(`data/b${String(n).padStart(2, '0')}.json`).then(r => r.json());
  return cacheLivres[n];
}
const livre = n => LIVRES.find(l => l.n === n) || {};

/* ================= Paysages (fonds des versets) ================= */
const PALETTES = [
  { nom: 'aube',     ciel: ['#1d2a63', '#7b4f9e', '#f08a74', '#ffd59a'], soleil: '#fff1c4', monts: ['#4b2d63', '#33204e', '#1c1434'], y: .62 },
  { nom: 'matin',    ciel: ['#3a78c2', '#7fb6e6', '#cfe6f5', '#fff0c8'], soleil: '#fffbe8', monts: ['#5f8fb3', '#3f6c8f', '#21455f'], y: .55 },
  { nom: 'couchant', ciel: ['#2b1650', '#8a2f6e', '#e2585e', '#ffb35c'], soleil: '#ffe0a0', monts: ['#5a1f4a', '#3a1238', '#1e0a22'], y: .66 },
  { nom: 'nuit',     ciel: ['#03061a', '#0c1640', '#1c2c6b', '#3a4c96'], soleil: '#f4f1ff', monts: ['#16204a', '#0e1636', '#070b20'], y: .3, nuit: true },
  { nom: 'lavande',  ciel: ['#2c2160', '#6a4fa8', '#c58fc9', '#ffd3c4'], soleil: '#fff4e6', monts: ['#4a3678', '#33265a', '#1d163a'], y: .6 },
  { nom: 'désert',   ciel: ['#3f2a5a', '#c0607a', '#f2a65e', '#ffe2a6'], soleil: '#fff6da', monts: ['#a3524a', '#6e3140', '#3a1a2a'], y: .64 },
  { nom: 'océan',    ciel: ['#0d2a4a', '#1f6a8a', '#6fb6c0', '#ffe6b0'], soleil: '#fffbe6', monts: ['#16506a', '#0e3a52', '#06223a'], y: .6, mer: true }
];
function hasard(graine) { let s = graine * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
function paysage(graine, W = 800, H = 1000) {
  const p = PALETTES[((graine % PALETTES.length) + PALETTES.length) % PALETTES.length], r = hasard(graine + 7);
  const sx = W * (.3 + r() * .4), sy = H * p.y;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"><defs>
  <linearGradient id="c" x1="0" y1="0" x2="0" y2="1">${p.ciel.map((c, i) => `<stop offset="${i / (p.ciel.length - 1) * .85}" stop-color="${c}"/>`).join('')}</linearGradient>
  <radialGradient id="s" cx="${sx / W}" cy="${sy / H}" r=".6"><stop offset="0" stop-color="${p.soleil}" stop-opacity=".95"/><stop offset=".12" stop-color="${p.soleil}" stop-opacity=".45"/><stop offset=".5" stop-color="${p.soleil}" stop-opacity="0"/></radialGradient>
  <linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#c)"/>`;
  if (p.nuit) {
    for (let i = 0; i < 140; i++) s += `<circle cx="${r() * W}" cy="${r() * H * .7}" r="${r() * 1.8 + .3}" fill="#fff" opacity="${r() * .8 + .2}"/>`;
    s += `<circle cx="${sx}" cy="${sy}" r="${W * .06}" fill="${p.soleil}"/><circle cx="${sx + W * .025}" cy="${sy - W * .015}" r="${W * .055}" fill="${p.ciel[1]}"/>`;
  }
  s += `<rect width="${W}" height="${H}" fill="url(#s)"/>`;
  if (!p.nuit) for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (r() - .5) * 2.2, l = H * 1.2; s += `<path d="M${sx} ${sy} L${sx + Math.cos(a - .04) * l} ${sy + Math.sin(a - .04) * l} L${sx + Math.cos(a + .04) * l} ${sy + Math.sin(a + .04) * l}Z" fill="url(#r)" opacity="${.3 + r() * .5}"/>`; }
  if (!p.nuit) s += `<circle cx="${sx}" cy="${sy}" r="${W * .05}" fill="${p.soleil}"/>`;
  // nuages doux
  for (let i = 0; i < 4; i++) { const cy = H * (.15 + r() * .35), cx = r() * W; s += `<ellipse cx="${cx}" cy="${cy}" rx="${W * (.18 + r() * .2)}" ry="${H * .018}" fill="#fff" opacity="${p.nuit ? .04 : .12}"/>`; }
  // montagnes en couches
  p.monts.forEach((c, k) => {
    const base = H * (p.y + .04 + k * .09), amp = H * (.12 - k * .025);
    let d = `M0 ${H} L0 ${base}`; const n = 7 + k * 2;
    for (let i = 0; i <= n; i++) { const x = i / n * W, y = base - amp * (.3 + r() * .7) * (i % 2 ? 1 : .45); const px = (i - .5) / n * W; d += ` Q${px} ${y} ${x} ${base - amp * r() * .4}`; }
    d += ` L${W} ${H}Z`;
    s += `<path d="${d}" fill="${c}" opacity="${p.mer && k === 2 ? 0 : 1}"/>`;
  });
  if (p.mer) {
    s += `<rect y="${H * .8}" width="${W}" height="${H * .2}" fill="#0a2a44"/>`;
    for (let i = 0; i < 14; i++) s += `<rect x="${sx - W * .12 + (r() - .5) * W * .1}" y="${H * .8 + i * H * .013}" width="${W * (.24 - i * .012)}" height="2" fill="${p.soleil}" opacity="${.5 - i * .03}"/>`;
  }
  return s + '</svg>';
}
const urlPaysage = g => `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(paysage(g))}")`;

/* ---------- Plans de lecture ---------- */
function chapitres(de, a) { const r = []; LIVRES.filter(l => l.n >= de && l.n <= a).forEach(l => { for (let c = 1; c <= l.chapters; c++) r.push([l.n, c]); }); return r; }
function decouper(liste, jours) { const res = []; for (let i = 0; i < jours; i++) res.push(liste.slice(Math.round(i * liste.length / jours), Math.round((i + 1) * liste.length / jours))); return res; }
const PLANS = {
  jean21:      { nom: 'Jean en 21 jours', emoji: '🕊️', couleur: 'linear-gradient(135deg,#3b5bdb,#7c4dff)', desc: "Découvrir Jésus, un chapitre par jour. Idéal pour commencer.", jours: () => decouper(chapitres(43, 43), 21) },
  marc16:      { nom: 'Marc en 16 jours', emoji: '🦁', couleur: 'linear-gradient(135deg,#e8590c,#f59f00)', desc: "L'Évangile le plus court, vivant et rapide.", jours: () => decouper(chapitres(41, 41), 16) },
  proverbes31: { nom: 'Proverbes en 31 jours', emoji: '💡', couleur: 'linear-gradient(135deg,#0ca678,#74b816)', desc: "Un chapitre de sagesse chaque jour pendant un mois.", jours: () => decouper(chapitres(20, 20), 31) },
  psaumes30:   { nom: 'Psaumes en 30 jours', emoji: '🎵', couleur: 'linear-gradient(135deg,#c2255c,#f06595)', desc: "Cinq psaumes par jour pour prier et louer.", jours: () => decouper(chapitres(19, 19), 30) },
  nt260:       { nom: 'Le Nouveau Testament', emoji: '✝️', couleur: 'linear-gradient(135deg,#1864ab,#15aabf)', desc: "Tout le Nouveau Testament, un chapitre par jour.", jours: () => decouper(chapitres(40, 66), 260) },
  bible365:    { nom: 'Toute la Bible en 1 an', emoji: '📜', couleur: 'linear-gradient(135deg,#5f3dc4,#d6336c)', desc: "De la Genèse à l'Apocalypse, 3 à 4 chapitres par jour.", jours: () => decouper(chapitres(1, 66), 365) }
};
const joursPlan = {};
const planJours = id => (joursPlan[id] ||= PLANS[id].jours());
function texteChapitres(liste) {
  const parLivre = [];
  liste.forEach(([b, c]) => { const d = parLivre[parLivre.length - 1]; if (d && d.b === b) d.c.push(c); else parLivre.push({ b, c: [c] }); });
  return parLivre.map(p => `${livre(p.b).name} ${p.c.length > 1 ? p.c[0] + '–' + p.c[p.c.length - 1] : p.c[0]}`).join(', ');
}

/* ---------- Verset du jour ---------- */
const indexDuJour = () => (((numJour() * 7 + etat.decalage) % VERSETS.length) + VERSETS.length) % VERSETS.length;
const versetDuJour = () => VERSETS[indexDuJour()];

/* ---------- Série ---------- */
function serie() {
  const lus = new Set(etat.lus); let n = 0; const d = new Date();
  if (!lus.has(jourCle(d))) d.setDate(d.getDate() - 1);
  while (lus.has(jourCle(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ---------- Toast + effets ---------- */
let toastMinuteur;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('vu'); clearTimeout(toastMinuteur); toastMinuteur = setTimeout(() => t.classList.remove('vu'), 2400); }
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.btn, .rond, .ligne, .livre, .grille button');
  if (!b) return;
  const r = b.getBoundingClientRect(), t = Math.max(r.width, r.height);
  const o = el('span', { class: 'onde', style: `width:${t}px;height:${t}px;left:${e.clientX - r.left - t / 2}px;top:${e.clientY - r.top - t / 2}px` });
  if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
  b.style.overflow = 'hidden'; b.append(o); setTimeout(() => o.remove(), 650);
});
function fete() {
  const couleurs = ['#ffd27a', '#ff8f7a', '#fff1c4', '#9db4ff', '#ff6b81'];
  for (let i = 0; i < 46; i++) {
    const p = el('i', { style: `position:fixed;left:50%;top:40%;width:${6 + Math.random() * 6}px;height:${10 + Math.random() * 8}px;background:${couleurs[i % 5]};border-radius:2px;z-index:70;pointer-events:none;transition:transform 1.4s cubic-bezier(.15,.8,.3,1),opacity 1.4s` });
    document.body.append(p);
    const a = Math.random() * Math.PI * 2, r = 120 + Math.random() * 220;
    requestAnimationFrame(() => requestAnimationFrame(() => { p.style.transform = `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 160}px) rotate(${Math.random() * 720}deg)`; p.style.opacity = 0; }));
    setTimeout(() => p.remove(), 1500);
  }
}

/* ================= Accueil ================= */
function salutation() {
  const h = new Date().getHours();
  const mot = h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  return etat.prenom ? `${mot}, ${etat.prenom}` : mot;
}
const initiale = () => (etat.prenom || '✦').trim().charAt(0).toUpperCase();
function afficherVerset(anime = true) {
  const i = indexDuJour(), v = VERSETS[i];
  $('#heroFond').style.backgroundImage = urlPaysage(numJour() + etat.decalage);
  const bq = $('#vjTexte'); bq.innerHTML = '';
  `« ${v.text} »`.split(' ').forEach((m, k) => { const s = el('span', { style: anime ? `animation-delay:${.25 + k * .045}s` : 'animation:none;opacity:1;filter:none;transform:none' }, m); bq.append(s, ' '); });
  $('#vjRef').textContent = v.ref;
  majCoeur($('#btnFavori'), estFavori(v.ref));
}
function afficherAccueil() {
  $('#salut').textContent = salutation();
  $('#dateJour').textContent = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#avatar').textContent = initiale();
  afficherVerset();

  const s = serie();
  $('#serieNb').textContent = s;
  $('#serieTxt').textContent = s > 1 ? "jours d'affilée" : "jour d'affilée";
  const lusSemaine = [...Array(7)].filter((_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return etat.lus.includes(jourCle(d)); }).length;
  requestAnimationFrame(() => $('#anneauVal').style.strokeDashoffset = 213.6 * (1 - lusSemaine / 7));

  const box = $('#joursSemaine'); box.innerHTML = '';
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const lettre = d.toLocaleDateString('fr-FR', { weekday: 'narrow' });
    box.append(el('div', { class: `jour${etat.lus.includes(jourCle(d)) ? ' lu' : ''}${i === 0 ? ' aujourdhui' : ''}` }, lettre, el('i')));
  }

  const plan = PLANS[etat.plan], jours = planJours(etat.plan), fini = etat.planJour >= jours.length;
  $('#ljTuile').textContent = plan.emoji; $('#ljTuile').style.background = plan.couleur;
  $('#ljPlan').textContent = plan.nom;
  $('#ljChapitres').textContent = fini ? 'Plan terminé, bravo ! 🎉' : `Jour ${etat.planJour + 1} · ${texteChapitres(jours[etat.planJour])}`;
  const pc = Math.round(Math.min(1, etat.planJour / jours.length) * 100);
  $('#ljPourcent').textContent = `${pc} %`;
  requestAnimationFrame(() => $('#ljBarre').style.width = `${pc}%`);
  const luAuj = etat.lus.includes(jourCle());
  $('#btnJaiLu').textContent = luAuj ? '✓ Lu aujourd\'hui' : 'J\'ai lu';
  $('#btnJaiLu').classList.toggle('fait', luAuj);
  $('#btnLireJour').textContent = fini ? 'Choisir un plan' : 'Lire maintenant';

  const c = $('#carteContinuer');
  if (etat.dernier) { c.classList.remove('cache'); $('#continuerTxt').textContent = `${livre(etat.dernier[0]).name} ${etat.dernier[1]}`; }
  else c.classList.add('cache');

  afficherFavorisAccueil();
}
function afficherFavorisAccueil() {
  const bloc = $('#blocFavoris'); bloc.innerHTML = '';
  if (!etat.favoris.length) return;
  bloc.append(el('div', { class: 'section-titre' }, el('h3', {}, 'Mes versets favoris'), el('span', { class: 'petit' }, String(etat.favoris.length))),
    el('div', { class: 'defile' }, [...etat.favoris].reverse().map((f, i) => el('button', { class: 'mini', style: `background-image:${urlPaysage(f.ref.length * 13 + i)}`, onclick: () => ouvrirFeuille(f) }, el('p', {}, f.text), el('b', {}, f.ref)))));
}
function marquerLu() {
  const auj = jourCle();
  if (etat.lus.includes(auj)) { toast('Déjà validé aujourd\'hui. Continue comme ça !'); return; }
  etat.lus.push(auj);
  const jours = planJours(etat.plan);
  if (etat.planJour < jours.length) { jours[etat.planJour].forEach(([b, c]) => etat.chapLus[`${b}:${c}`] = 1); etat.planJour++; }
  sauver(); afficherAccueil(); fete(); vibrer([20, 40, 20]);
  $('#feu').classList.remove('anime'); void $('#feu').offsetWidth; $('#feu').classList.add('anime');
  const s = serie();
  toast(s > 1 ? `Bravo ! ${s} jours d'affilée 🔥` : 'Bravo ! Lecture du jour validée 🙌');
}

/* ================= Favoris ================= */
const estFavori = ref => etat.favoris.some(f => f.ref === ref);
function basculerFavori(v) {
  if (estFavori(v.ref)) { etat.favoris = etat.favoris.filter(f => f.ref !== v.ref); toast('Retiré des favoris'); }
  else { etat.favoris.push({ ref: v.ref, text: v.text }); toast('Ajouté à tes favoris ❤️'); vibrer(15); }
  sauver(); return estFavori(v.ref);
}
function majCoeur(b, oui) { b.classList.toggle('aime', oui); }

/* ================= Partage ================= */
const LIEN_APP = location.origin + location.pathname.replace(/index\.html$/, '');
async function partagerTexte(texte) {
  if (navigator.share) { try { await navigator.share({ text: texte }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  location.href = 'https://wa.me/?text=' + encodeURIComponent(texte);
}
const texteVerset = v => `« ${v.text} »\n— ${v.ref} (Louis Segond)\n\n✨ Un verset chaque jour avec Parolia : ${LIEN_APP}`;
async function copier(v) {
  try { await navigator.clipboard.writeText(`« ${v.text} » — ${v.ref}`); toast('Verset copié'); } catch (e) { toast('Copie impossible sur cet appareil'); }
}
function decouperLignes(ctx, texte, largeur) {
  const mots = texte.split(' '), lignes = []; let l = '';
  for (const m of mots) { const t = l ? l + ' ' + m : m; if (ctx.measureText(t).width > largeur && l) { lignes.push(l); l = m; } else l = t; }
  if (l) lignes.push(l); return lignes;
}
const chargerImage = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
async function imageVerset(v, graine) {
  toast('Création de l\'image…');
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const fond = await chargerImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(paysage(graine, W, H)));
  x.drawImage(fond, 0, 0, W, H);
  const voile = x.createLinearGradient(0, 0, 0, H); voile.addColorStop(0, 'rgba(5,8,25,.15)'); voile.addColorStop(.45, 'rgba(5,8,25,.45)'); voile.addColorStop(1, 'rgba(5,8,25,.85)');
  x.fillStyle = voile; x.fillRect(0, 0, W, H);
  try { const logo = await chargerImage('icons/logo.svg'); x.drawImage(logo, W / 2 - 70, 70, 140, 140); } catch (e) {}
  x.textAlign = 'center';
  let taille = 66, lignes;
  do { x.font = `italic ${taille}px Georgia, serif`; lignes = decouperLignes(x, `« ${v.text} »`, W - 170); taille -= 2; } while (lignes.length * taille * 1.42 > 720 && taille > 32);
  taille += 2; const hl = taille * 1.42, y0 = 300 + (760 - lignes.length * hl) / 2;
  x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 24;
  x.fillStyle = '#fffdf7'; lignes.forEach((l, i) => x.fillText(l, W / 2, y0 + i * hl + taille));
  x.shadowBlur = 0;
  x.fillStyle = '#f3c562'; x.fillRect(W / 2 - 40, 1128, 80, 4);
  x.font = 'bold 46px system-ui, sans-serif'; x.fillStyle = '#fff1c4'; x.fillText(v.ref, W / 2, 1200);
  x.font = '600 28px system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillText('PAROLIA  ·  LOUIS SEGOND 1910', W / 2, 1280);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const fichier = new File([blob], 'verset-parolia.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier], text: `${v.ref} · Parolia ${LIEN_APP}` }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  el('a', { href: URL.createObjectURL(blob), download: 'verset-parolia.png' }).click();
  toast('Image enregistrée dans tes téléchargements');
}

/* ================= Feuille d'actions ================= */
let versetFeuille = null, spanFeuille = null;
function ouvrirFeuille(v, span = null) {
  versetFeuille = v; spanFeuille = span;
  $('#fRef').textContent = v.ref; $('#fTexte').textContent = v.text;
  majCoeur($('#fFavori'), estFavori(v.ref));
  $('#feuille').classList.remove('cache'); vibrer(8);
}
function fermerFeuille() { $('#feuille').classList.add('cache'); if (spanFeuille) spanFeuille.classList.remove('choisi'); spanFeuille = null; }

/* ================= Bible ================= */
let testament = 'AT';
function afficherLivres() {
  $('#lireTitre').textContent = 'La Bible'; $('#lireRetour').classList.add('cache'); $('#progLecture').style.width = 0;
  const zone = $('#lireContenu'); zone.innerHTML = '';
  const champ = el('input', { class: 'recherche', type: 'search', placeholder: 'Rechercher un livre…' });
  const seg = el('div', { class: `segment${testament === 'NT' ? ' nt' : ''}` }, el('i'));
  const liste = el('div', { class: 'liste-livres' });
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const remplir = () => {
    liste.innerHTML = '';
    const f = norm(champ.value);
    LIVRES.filter(l => (f ? norm(l.name).includes(f) : l.t === testament)).forEach((l, i) => {
      let lus = 0; for (let c = 1; c <= l.chapters; c++) if (etat.chapLus[`${l.n}:${c}`]) lus++;
      liste.append(el('button', { class: 'livre', style: `animation-delay:${Math.min(i, 14) * .025}s`, onclick: () => afficherChapitres(l.n) },
        el('span', { class: 'num' }, String(l.n)), el('span', { class: 'nom' }, l.name),
        el('span', { class: 'petit' }, `${l.chapters} ch.`), el('span', { class: 'mini-barre' }, el('i', { style: `width:${lus / l.chapters * 100}%` }))));
    });
  };
  ['AT', 'NT'].forEach(t => seg.append(el('button', { class: testament === t ? 'on' : '', onclick: e => {
    testament = t; seg.classList.toggle('nt', t === 'NT'); seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); champ.value = ''; remplir();
  } }, t === 'AT' ? 'Ancien Testament' : 'Nouveau Testament')));
  champ.addEventListener('input', remplir);
  remplir(); zone.append(champ, seg, liste);
}
function afficherChapitres(n) {
  const l = livre(n);
  $('#lireTitre').textContent = l.name;
  const r = $('#lireRetour'); r.classList.remove('cache'); r.onclick = afficherLivres;
  const zone = $('#lireContenu'); zone.innerHTML = '';
  const g = el('div', { class: 'grille num' });
  for (let c = 1; c <= l.chapters; c++) g.append(el('button', { class: etat.chapLus[`${n}:${c}`] ? 'lu' : '', style: `animation-delay:${Math.min(c, 30) * .012}s`, onclick: () => ouvrirChapitre(n, c) }, String(c)));
  zone.append(el('p', { class: 'petit', style: 'margin:0 4px 12px' }, 'Choisis un chapitre'), g);
  window.scrollTo(0, 0);
}
async function ouvrirChapitre(b, c, suite = null) {
  allerVue('lire', false);
  const l = livre(b);
  etat.dernier = [b, c]; sauver();
  $('#lireTitre').textContent = `${l.name} ${c}`;
  const r = $('#lireRetour'); r.classList.remove('cache'); r.onclick = () => suite ? allerVue('accueil') : afficherChapitres(b);
  const zone = $('#lireContenu');
  const versets = (await chargerLivre(b))[c - 1] || [];
  zone.innerHTML = '';
  const texte = el('div', { class: 'texte-chapitre' }, el('span', { class: 'chap-num' }, String(c)));
  versets.forEach((t, i) => {
    const ref = `${l.name} ${c}:${i + 1}`;
    const s = el('span', { class: `v${estFavori(ref) ? ' fav' : ''}`, onclick: e => { e.currentTarget.classList.add('choisi'); ouvrirFeuille({ ref, text: t }, e.currentTarget); } }, el('sup', {}, String(i + 1)), t + ' ');
    texte.append(s);
  });
  const nav = el('div', { class: 'nav-chap' });
  const marquer = () => { etat.chapLus[`${b}:${c}`] = 1; sauver(); };
  if (suite) {
    const i = suite.findIndex(([x, y]) => x === b && y === c);
    if (i > 0) nav.append(el('button', { class: 'btn', onclick: () => ouvrirChapitre(...suite[i - 1], suite) }, '‹ Précédent'));
    if (i < suite.length - 1) nav.append(el('button', { class: 'btn principal', onclick: () => { marquer(); ouvrirChapitre(...suite[i + 1], suite); } }, 'Suivant ›'));
    else nav.append(el('button', { class: 'btn principal', onclick: () => { allerVue('accueil'); marquerLu(); } }, '✓ Terminer la lecture du jour'));
  } else {
    if (c > 1) nav.append(el('button', { class: 'btn', onclick: () => ouvrirChapitre(b, c - 1) }, `‹ ${c - 1}`));
    nav.append(el('button', { class: 'btn' + (etat.chapLus[`${b}:${c}`] ? ' fait' : ''), onclick: e => { marquer(); e.currentTarget.classList.add('fait'); e.currentTarget.textContent = '✓ Lu'; toast('Chapitre marqué comme lu'); } }, etat.chapLus[`${b}:${c}`] ? '✓ Lu' : 'Marquer lu'));
    if (c < l.chapters) nav.append(el('button', { class: 'btn principal', onclick: () => ouvrirChapitre(b, c + 1) }, `${c + 1} ›`));
  }
  zone.append(texte, nav, el('p', { class: 'aide' }, 'Touche un verset pour le garder, le copier ou le partager'));
  window.scrollTo(0, 0); majProgression();
  // glisser à gauche / droite pour changer de chapitre
  let x0 = null, y0 = null;
  texte.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  texte.addEventListener('touchend', e => {
    if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) < 80 || Math.abs(dy) > 60 || suite) return;
    if (dx < 0 && c < l.chapters) ouvrirChapitre(b, c + 1); else if (dx > 0 && c > 1) ouvrirChapitre(b, c - 1);
  });
}
function majProgression() {
  const v = $('#v-lire'); if (!v.classList.contains('active')) return;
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

/* ================= Réglages ================= */
function afficherParam() {
  $('#pPrenom').value = etat.prenom; $('#pAvatar').textContent = initiale();
  $('#pStats').textContent = `${etat.lus.length} jour${etat.lus.length > 1 ? 's' : ''} de lecture · ${Object.keys(etat.chapLus).length} chapitre${Object.keys(etat.chapLus).length > 1 ? "s" : ""} · ${etat.favoris.length} favori${etat.favoris.length > 1 ? 's' : ''}`;
  $('#pNotif').checked = etat.notif && 'Notification' in window && Notification.permission === 'granted';
  $('#pTaille').value = etat.taille;
  const box = $('#pHeures'); box.innerHTML = '';
  etat.heures.forEach((h, i) => {
    const inp = el('input', { type: 'time', value: h });
    inp.addEventListener('change', () => { etat.heures[i] = inp.value || '06:00'; etat.heures.sort(); sauver(); majEtatNotif(); });
    box.append(el('div', { class: 'heure' }, inp, etat.heures.length > 1 ? el('button', { onclick: () => { etat.heures.splice(i, 1); sauver(); afficherParam(); }, 'aria-label': 'Supprimer' }, '✕') : null));
  });
  majEtatNotif();
}
const estInstallee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function majEtatNotif() {
  const p = $('#pNotifEtat');
  if (!('Notification' in window)) { p.textContent = 'Ton navigateur ne gère pas les notifications. Ouvre Parolia avec Chrome.'; return; }
  if (Notification.permission === 'denied') { p.textContent = 'Les notifications sont bloquées. Autorise-les dans les réglages de Chrome (icône 🔒 à côté de l\'adresse).'; return; }
  if (!etat.notif) { p.textContent = 'Active-les pour recevoir ton verset et ton rappel de lecture chaque jour.'; return; }
  p.textContent = `Rappel chaque jour à ${etat.heures.map(h => h.replace(':', ' h ')).join(' et à ')}.` + (estInstallee() ? '' : ' Astuce : installe Parolia sur l\'écran d\'accueil pour des rappels plus fiables.');
}
async function activerNotif(oui) {
  if (!oui) { etat.notif = false; sauver(); majEtatNotif(); return; }
  if (!('Notification' in window)) { majEtatNotif(); $('#pNotif').checked = false; return; }
  const perm = await Notification.requestPermission();
  etat.notif = perm === 'granted'; $('#pNotif').checked = etat.notif; sauver();
  if (etat.notif) { await enregistrerSyncPeriodique(); toast('Rappels activés 🔔'); }
  majEtatNotif();
}
async function notifier(titre, corps) {
  const reg = await navigator.serviceWorker?.ready;
  const opts = { body: corps, icon: 'icons/icon-192.png', badge: 'icons/badge.png', tag: 'parolia', renotify: true, data: { url: LIEN_APP } };
  return reg ? reg.showNotification(titre, opts) : new Notification(titre, opts);
}
function messageRappel() {
  const v = versetDuJour();
  return { titre: etat.prenom ? `${etat.prenom}, c'est l'heure de ta lecture 📖` : "C'est l'heure de ta lecture 📖", corps: `« ${v.text} » — ${v.ref}` };
}
async function partagerConfigAvecSW() {
  if (!('caches' in window)) return;
  const c = await caches.open('lumi-config');
  const ancien = await c.match('config').then(r => r && r.json()).catch(() => null);
  await c.put('config', new Response(JSON.stringify({
    notif: etat.notif, heures: etat.heures, prenom: etat.prenom, lus: etat.lus.slice(-3), decalage: etat.decalage,
    versets: VERSETS.length ? VERSETS.map(x => ({ t: x.text, r: x.ref })) : (ancien && ancien.versets) || [],
    envoyes: (ancien && ancien.envoyes) || {}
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
  if (!etat.notif || !('Notification' in window) || Notification.permission !== 'granted') return;
  const c = await caches.open('lumi-config'); const r = await c.match('config'); if (!r) return;
  const conf = await r.json(); const auj = jourCle(), d = new Date();
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  let change = false;
  for (const h of etat.heures) {
    const cle = `${auj} ${h}`;
    if (hm >= h && !conf.envoyes[cle]) {
      conf.envoyes[cle] = 1; change = true;
      if (document.visibilityState === 'visible' && hm > h) continue;
      const m = messageRappel(); await notifier(m.titre, m.corps);
    }
  }
  if (change) {
    for (const k of Object.keys(conf.envoyes)) if (!k.startsWith(auj)) delete conf.envoyes[k];
    await c.put('config', new Response(JSON.stringify(conf), { headers: { 'Content-Type': 'application/json' } }));
  }
}

/* ================= Navigation ================= */
const ORDRE = ['accueil', 'lire', 'plans', 'param'];
function allerVue(nom, rafraichir = true) {
  document.querySelectorAll('.vue').forEach(v => v.classList.toggle('active', v.id === `v-${nom}`));
  document.querySelectorAll('.onglets button').forEach(b => b.classList.toggle('actif', b.dataset.vue === nom));
  $('#indic').style.transform = `translateX(${ORDRE.indexOf(nom) * 100}%)`;
  if (rafraichir) ({ accueil: afficherAccueil, lire: afficherLivres, plans: afficherPlans, param: afficherParam })[nom]();
  window.scrollTo(0, 0);
}

/* ================= Fond : poussière de lumière ================= */
function fondAnime() {
  const cv = $('#fond'), x = cv.getContext('2d'); let W, H; const pts = [];
  const taille = () => { W = cv.width = innerWidth * devicePixelRatio; H = cv.height = innerHeight * devicePixelRatio; };
  taille(); addEventListener('resize', taille);
  for (let i = 0; i < 55; i++) pts.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + .4, v: Math.random() * .00022 + .00006, p: Math.random() * 6 });
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  (function boucle(t) {
    x.clearRect(0, 0, W, H);
    for (const p of pts) {
      if (!calme) { p.y -= p.v; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); } }
      const a = .25 + .35 * Math.sin(t / 900 + p.p), px = (p.x + Math.sin(t / 5000 + p.p) * .012) * W, py = p.y * H, r = p.r * devicePixelRatio;
      const g = x.createRadialGradient(px, py, 0, px, py, r * 5); g.addColorStop(0, `rgba(255,231,170,${a})`); g.addColorStop(1, 'rgba(255,231,170,0)');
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
  // reprise des données de la version précédente
  const ancien = localStorage.getItem('parolia') || localStorage.getItem('lumiverset');
  if (!localStorage.getItem(CLE) && ancien) etat = Object.assign({}, DEFAUT, JSON.parse(ancien));
  document.documentElement.style.setProperty('--taille', etat.taille + 'px');
  fondAnime();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  [LIVRES, VERSETS] = await Promise.all([fetch('data/books.json').then(r => r.json()), fetch('data/versets.json').then(r => r.json())]);
  partagerConfigAvecSW();

  const intro = $('#intro');
  const finIntro = () => {
    if (intro.classList.contains('fin')) return;
    intro.classList.add('fin'); setTimeout(() => intro.remove(), 900);
    if (!etat.dejaVu) { $('#bienvenue').classList.remove('cache'); return; }
    $('#app').classList.remove('cache'); allerVue('accueil');
    if (location.hash === '#lire-jour') { history.replaceState(null, '', location.pathname); lireAujourdhui(); }
  };
  $('#passerIntro').onclick = finIntro;
  setTimeout(finIntro, 4600);

  // Bienvenue en 2 étapes
  const etapes = document.querySelectorAll('.bv-etapes i');
  $('#bvSuivant').onclick = () => { etat.prenom = $('#bvPrenom').value.trim(); $('#bvE1').classList.add('cache'); $('#bvE2').classList.remove('cache'); etapes[1].classList.add('on'); };
  $('#bvPrenom').addEventListener('keydown', e => { if (e.key === 'Enter') $('#bvSuivant').click(); });
  document.querySelectorAll('#bvChoix button').forEach(b => b.onclick = () => {
    document.querySelectorAll('#bvChoix button').forEach(x => x.classList.toggle('on', x === b)); $('#bvHeure').value = b.dataset.h; vibrer(8);
  });
  const entrer = () => { etat.dejaVu = true; sauver(); $('#bienvenue').classList.add('cache'); $('#app').classList.remove('cache'); allerVue('accueil'); };
  $('#bvValider').onclick = async () => { etat.heures = [$('#bvHeure').value || '06:00']; entrer(); await activerNotif(true); };
  $('#bvPlusTard').onclick = () => { etat.heures = [$('#bvHeure').value || '06:00']; entrer(); };

  document.querySelectorAll('.onglets button').forEach(b => b.onclick = () => { vibrer(6); allerVue(b.dataset.vue); });
  $('#avatar').onclick = () => allerVue('param');
  $('#btnPartager').onclick = () => partagerTexte(texteVerset(versetDuJour()));
  $('#btnCopier').onclick = () => copier(versetDuJour());
  $('#btnImage').onclick = () => imageVerset(versetDuJour(), numJour() + etat.decalage);
  $('#btnFavori').onclick = e => { majCoeur(e.currentTarget, basculerFavori(versetDuJour())); afficherFavorisAccueil(); };
  $('#hero').addEventListener('dblclick', () => { etat.decalage++; sauver(); afficherVerset(); });
  $('#btnLireJour').onclick = lireAujourdhui;
  $('#btnJaiLu').onclick = marquerLu;
  $('#carteContinuer').onclick = () => etat.dernier && ouvrirChapitre(...etat.dernier);

  $('#feuille').onclick = e => { if (e.target.id === 'feuille') fermerFeuille(); };
  $('#fFavori').onclick = () => { const oui = basculerFavori(versetFeuille); majCoeur($('#fFavori'), oui); if (spanFeuille) spanFeuille.classList.toggle('fav', oui); afficherFavorisAccueil(); };
  $('#fCopier').onclick = () => { copier(versetFeuille); fermerFeuille(); };
  $('#fImage').onclick = () => { imageVerset(versetFeuille, versetFeuille.ref.length * 13); fermerFeuille(); };
  $('#fPartager').onclick = () => { partagerTexte(texteVerset(versetFeuille)); fermerFeuille(); };

  $('#pPrenom').onchange = e => { etat.prenom = e.target.value.trim(); sauver(); $('#pAvatar').textContent = initiale(); };
  $('#pNotif').onchange = e => activerNotif(e.target.checked);
  $('#pAjoutHeure').onclick = () => { etat.heures = [...new Set([...etat.heures, '21:00'])].sort(); sauver(); afficherParam(); };
  $('#pTestNotif').onclick = async () => {
    if (!('Notification' in window)) return majEtatNotif();
    if (Notification.permission !== 'granted') { await activerNotif(true); if (Notification.permission !== 'granted') return; }
    const m = messageRappel(); await notifier(m.titre, m.corps); toast('Notification envoyée 🔔');
  };
  $('#pTaille').oninput = e => { etat.taille = +e.target.value; document.documentElement.style.setProperty('--taille', etat.taille + 'px'); };
  $('#pTaille').onchange = sauver;
  $('#pPartagerApp').onclick = () => partagerTexte(`📖 Je lis la Bible chaque jour avec Parolia : un verset par jour et un rappel pour ne pas oublier. C'est gratuit !\n${LIEN_APP}`);
  $('#pInstaller').onclick = async () => { if (invite) { invite.prompt(); await invite.userChoice; invite = null; $('#pInstaller').classList.add('cache'); } };
  $('#pEffacer').onclick = () => { if (confirm('Effacer ton prénom, ta progression, tes favoris et tes réglages ?')) { localStorage.removeItem(CLE); caches.delete('lumi-config'); location.reload(); } };

  verifierRappels(); setInterval(verifierRappels, 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && $('#v-accueil').classList.contains('active') && !$('#app').classList.contains('cache')) afficherAccueil(); });
}
demarrer();
