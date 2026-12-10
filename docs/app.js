/* Parolia — application biblique (Louis Segond 1910, domaine public) */
'use strict';

const CLE = 'parolia';
const DEFAUT = {
  prenom: '', heures: ['07:00'], notif: false, taille: 19,
  plan: 'jean21', planJour: 0, lus: [], chapLus: {}, decalage: 0, dejaVu: false
};
let etat = Object.assign({}, DEFAUT, JSON.parse(localStorage.getItem(CLE) || '{}'));
let LIVRES = [], VERSETS = [];
const cacheLivres = {};

const $ = s => document.querySelector(s);
const el = (tag, attrs = {}, ...enfants) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
  }
  enfants.flat().forEach(c => e.append(c));
  return e;
};

/* ---------- Dates ---------- */
const jourCle = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const numJour = (d = new Date()) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);

function sauver() {
  localStorage.setItem(CLE, JSON.stringify(etat));
  partagerConfigAvecSW();
}

/* ---------- Données ---------- */
async function chargerLivre(n) {
  if (!cacheLivres[n]) {
    const r = await fetch(`data/b${String(n).padStart(2, '0')}.json`);
    cacheLivres[n] = await r.json();
  }
  return cacheLivres[n];
}
const nomLivre = n => (LIVRES.find(l => l.n === n) || {}).name || '';

/* ---------- Plans de lecture ---------- */
function chapitres(de, a) { const r = []; LIVRES.filter(l => l.n >= de && l.n <= a).forEach(l => { for (let c = 1; c <= l.chapters; c++) r.push([l.n, c]); }); return r; }
function decouper(liste, jours) {
  const res = []; for (let i = 0; i < jours; i++) res.push(liste.slice(Math.round(i * liste.length / jours), Math.round((i + 1) * liste.length / jours)));
  return res;
}
const PLANS = {
  jean21:     { nom: 'Jean en 21 jours', emoji: '🕊️', desc: "Découvrir Jésus, un chapitre par jour. Idéal pour commencer.", jours: () => decouper(chapitres(43, 43), 21) },
  marc16:     { nom: 'Marc en 16 jours', emoji: '🦁', desc: "L'Évangile le plus court, vivant et rapide.", jours: () => decouper(chapitres(41, 41), 16) },
  proverbes31:{ nom: 'Proverbes en 31 jours', emoji: '💡', desc: "Un chapitre de sagesse par jour pendant un mois.", jours: () => decouper(chapitres(20, 20), 31) },
  psaumes30:  { nom: 'Psaumes en 30 jours', emoji: '🎵', desc: "5 psaumes par jour pour prier et louer.", jours: () => decouper(chapitres(19, 19), 30) },
  nt260:      { nom: 'Nouveau Testament', emoji: '✝️', desc: "Tout le Nouveau Testament, un chapitre par jour (260 jours).", jours: () => decouper(chapitres(40, 66), 260) },
  bible365:   { nom: 'Toute la Bible en 1 an', emoji: '📜', desc: "De la Genèse à l'Apocalypse, 3 à 4 chapitres par jour.", jours: () => decouper(chapitres(1, 66), 365) }
};
const joursPlan = {};
const planJours = id => (joursPlan[id] ||= PLANS[id].jours());
function texteChapitres(liste) {
  if (!liste.length) return '';
  const parLivre = [];
  liste.forEach(([b, c]) => { const d = parLivre[parLivre.length - 1]; if (d && d.b === b) d.c.push(c); else parLivre.push({ b, c: [c] }); });
  return parLivre.map(p => `${nomLivre(p.b)} ${p.c.length > 1 ? p.c[0] + '–' + p.c[p.c.length - 1] : p.c[0]}`).join(', ');
}

/* ---------- Verset du jour ---------- */
function versetDuJour(decalage = etat.decalage) {
  const i = ((numJour() * 7 + decalage) % VERSETS.length + VERSETS.length) % VERSETS.length;
  return VERSETS[i];
}

/* ---------- Série (jours d'affilée) ---------- */
function serie() {
  const lus = new Set(etat.lus); let n = 0; const d = new Date();
  if (!lus.has(jourCle(d))) d.setDate(d.getDate() - 1);
  while (lus.has(jourCle(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ---------- Toast ---------- */
let toastMinuteur;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('vu'); clearTimeout(toastMinuteur); toastMinuteur = setTimeout(() => t.classList.remove('vu'), 2600); }

/* ---------- Accueil ---------- */
function salutation() {
  const h = new Date().getHours();
  const mot = h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  return etat.prenom ? `${mot}, ${etat.prenom} 👋` : `${mot} 👋`;
}
function afficherAccueil() {
  $('#salut').textContent = salutation();
  $('#dateJour').textContent = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#serieNb').textContent = serie();
  const v = versetDuJour();
  $('#vjTexte').textContent = v.text; $('#vjRef').textContent = v.ref;

  const plan = PLANS[etat.plan], jours = planJours(etat.plan);
  const fini = etat.planJour >= jours.length;
  $('#ljPlan').textContent = `${plan.emoji} ${plan.nom}`;
  $('#ljChapitres').textContent = fini ? 'Plan terminé ! Bravo 🎉 Choisis un nouveau plan.' : `Jour ${etat.planJour + 1} : ${texteChapitres(jours[etat.planJour])}`;
  $('#ljBarre').style.width = `${Math.min(100, etat.planJour / jours.length * 100)}%`;
  $('#ljProgres').textContent = `${Math.min(etat.planJour, jours.length)} / ${jours.length} jours terminés`;
  const luAuj = etat.lus.includes(jourCle());
  $('#btnJaiLu').textContent = luAuj ? '✅ Lu aujourd\'hui' : '✅ J\'ai lu';
  $('#btnJaiLu').classList.toggle('fait', luAuj);
  $('#btnLireJour').textContent = fini ? '🗓️ Choisir un plan' : '📖 Lire maintenant';

  const box = $('#joursSemaine'); box.innerHTML = '';
  const lus = new Set(etat.lus);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const lettre = d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
    box.append(el('div', { class: `jour${lus.has(jourCle(d)) ? ' lu' : ''}${i === 0 ? ' aujourdhui' : ''}` }, lettre, el('i', {}, lus.has(jourCle(d)) ? '🔥' : '')));
  }
}
function marquerLu() {
  const auj = jourCle();
  if (etat.lus.includes(auj)) { toast('Déjà noté pour aujourd\'hui. Continue comme ça !'); return; }
  etat.lus.push(auj);
  const jours = planJours(etat.plan);
  if (etat.planJour < jours.length) {
    jours[etat.planJour].forEach(([b, c]) => etat.chapLus[`${b}:${c}`] = 1);
    etat.planJour++;
  }
  sauver(); afficherAccueil(); fete();
  const s = serie();
  toast(s > 1 ? `Bravo ! ${s} jours d'affilée 🔥` : 'Bravo ! Lecture du jour validée 🙌');
}
function fete() {
  for (let i = 0; i < 24; i++) {
    const p = el('div'); p.textContent = ['✨', '⭐', '💛', '🔥'][i % 4];
    Object.assign(p.style, { position: 'fixed', left: '50%', top: '45%', fontSize: '22px', zIndex: 70, pointerEvents: 'none', transition: 'transform 1.1s cubic-bezier(.2,.8,.3,1), opacity 1.1s' });
    document.body.append(p);
    const a = Math.random() * Math.PI * 2, r = 120 + Math.random() * 140;
    requestAnimationFrame(() => { p.style.transform = `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) rotate(${a * 90}deg)`; p.style.opacity = 0; });
    setTimeout(() => p.remove(), 1200);
  }
}

/* ---------- Partage ---------- */
const LIEN_APP = location.origin + location.pathname.replace(/index\.html$/, '');
async function partagerTexte(texte) {
  if (navigator.share) { try { await navigator.share({ text: texte }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  location.href = 'https://wa.me/?text=' + encodeURIComponent(texte);
}
function partagerVerset() {
  const v = versetDuJour();
  partagerTexte(`« ${v.text} »\n— ${v.ref} (Louis Segond)\n\n✨ Reçois un verset chaque jour avec Parolia : ${LIEN_APP}`);
}
function decouperLignes(ctx, texte, largeur) {
  const mots = texte.split(' '), lignes = []; let l = '';
  for (const m of mots) { const t = l ? l + ' ' + m : m; if (ctx.measureText(t).width > largeur && l) { lignes.push(l); l = m; } else l = t; }
  if (l) lignes.push(l); return lignes;
}
async function imageVerset() {
  const v = versetDuJour();
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#120c2b'); g.addColorStop(.5, '#2a1f55'); g.addColorStop(1, '#5a2a5f');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const halo = x.createRadialGradient(W / 2, 250, 0, W / 2, 250, 420); halo.addColorStop(0, 'rgba(255,210,90,.45)'); halo.addColorStop(1, 'rgba(255,210,90,0)');
  x.fillStyle = halo; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,236,170,${Math.random() * .6})`; x.beginPath(); x.arc(Math.random() * W, Math.random() * H, Math.random() * 3 + .5, 0, 7); x.fill(); }
  try {
    const img = new Image(); img.src = 'icons/lumi.svg'; await img.decode(); x.drawImage(img, W / 2 - 130, 90, 260, 260);
  } catch (e) { /* sans mascotte */ }
  let taille = 62; x.textAlign = 'center';
  let lignes;
  do { x.font = `italic ${taille}px Georgia, serif`; lignes = decouperLignes(x, `« ${v.text} »`, W - 160); taille -= 2; } while (lignes.length * taille * 1.4 > 640 && taille > 30);
  const hl = (taille + 2) * 1.4, y0 = 420 + (680 - lignes.length * hl) / 2;
  x.fillStyle = '#fff8e6'; lignes.forEach((l, i) => x.fillText(l, W / 2, y0 + i * hl + taille));
  x.font = 'bold 46px system-ui, sans-serif'; x.fillStyle = '#ffd25a'; x.fillText(v.ref, W / 2, 1170);
  x.font = '32px system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.65)'; x.fillText('Parolia · Louis Segond 1910', W / 2, 1260);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const fichier = new File([blob], 'verset-du-jour.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier], text: `${v.ref} — Parolia ${LIEN_APP}` }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = el('a', { href: URL.createObjectURL(blob), download: 'verset-du-jour.png' }); a.click();
  toast('Image enregistrée dans tes téléchargements');
}

/* ---------- Lecteur ---------- */
let lecture = null; // {b, c, suite:[[b,c]...]}
function afficherLivres() {
  lecture = null;
  $('#lireTitre').textContent = 'La Bible'; $('#lireRetour').classList.add('cache');
  const zone = $('#lireContenu'); zone.innerHTML = '';
  const champ = el('input', { class: 'recherche', type: 'search', placeholder: '🔎 Chercher un livre (ex. : Jean, Psaumes)…' });
  const liste = el('div', { class: 'livres' });
  const remplir = (filtre = '') => {
    liste.innerHTML = '';
    const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    [['AT', 'Ancien Testament'], ['NT', 'Nouveau Testament']].forEach(([t, titre]) => {
      const ls = LIVRES.filter(l => l.t === t && norm(l.name).includes(norm(filtre)));
      if (!ls.length) return;
      liste.append(el('h3', {}, titre), el('div', { class: 'grille' }, ls.map(l => el('button', { onclick: () => afficherChapitres(l.n) }, l.name))));
    });
  };
  champ.addEventListener('input', () => remplir(champ.value));
  remplir(); zone.append(champ, liste);
}
function afficherChapitres(n) {
  const l = LIVRES.find(x => x.n === n);
  $('#lireTitre').textContent = l.name;
  const r = $('#lireRetour'); r.classList.remove('cache'); r.onclick = afficherLivres;
  const zone = $('#lireContenu'); zone.innerHTML = '';
  const g = el('div', { class: 'grille num' });
  for (let c = 1; c <= l.chapters; c++) g.append(el('button', { class: etat.chapLus[`${n}:${c}`] ? 'lu' : '', onclick: () => ouvrirChapitre(n, c) }, String(c)));
  zone.append(el('p', { class: 'petit' }, 'Choisis un chapitre :'), g);
  window.scrollTo(0, 0);
}
async function ouvrirChapitre(b, c, suite = null) {
  allerVue('lire', false);
  lecture = { b, c, suite };
  const l = LIVRES.find(x => x.n === b);
  $('#lireTitre').textContent = `${l.name} ${c}`;
  const r = $('#lireRetour'); r.classList.remove('cache'); r.onclick = () => suite ? allerVue('accueil') : afficherChapitres(b);
  const zone = $('#lireContenu'); zone.innerHTML = '<p class="petit">Chargement…</p>';
  const livre = await chargerLivre(b);
  const versets = livre[c - 1] || [];
  const texte = el('div', { class: 'texte-chapitre carte' }, versets.map((v, i) => el('p', { onclick: e => e.currentTarget.classList.toggle('choisi') }, el('sup', {}, String(i + 1)), v)));
  zone.innerHTML = '';
  const nav = el('div', { class: 'nav-chap' });
  if (suite) {
    const i = suite.findIndex(([x, y]) => x === b && y === c);
    if (i > 0) nav.append(el('button', { class: 'btn', onclick: () => ouvrirChapitre(...suite[i - 1], suite) }, '‹ Précédent'));
    if (i < suite.length - 1) nav.append(el('button', { class: 'btn principal', onclick: () => { etat.chapLus[`${b}:${c}`] = 1; sauver(); ouvrirChapitre(...suite[i + 1], suite); } }, 'Suivant ›'));
    else nav.append(el('button', { class: 'btn principal', onclick: () => { allerVue('accueil'); marquerLu(); } }, '✅ Terminer la lecture du jour'));
  } else {
    if (c > 1) nav.append(el('button', { class: 'btn', onclick: () => ouvrirChapitre(b, c - 1) }, `‹ Chapitre ${c - 1}`));
    nav.append(el('button', { class: 'btn' + (etat.chapLus[`${b}:${c}`] ? ' fait' : ''), onclick: e => { etat.chapLus[`${b}:${c}`] = 1; sauver(); e.currentTarget.classList.add('fait'); toast('Chapitre marqué comme lu ✅'); } }, '✅ Lu'));
    if (c < l.chapters) nav.append(el('button', { class: 'btn principal', onclick: () => ouvrirChapitre(b, c + 1) }, `Chapitre ${c + 1} ›`));
  }
  zone.append(texte, nav, el('p', { class: 'petit', style: 'text-align:center' }, 'Touche un verset pour le surligner · Louis Segond 1910'));
  window.scrollTo(0, 0);
}
function lireAujourdhui() {
  const jours = planJours(etat.plan);
  if (etat.planJour >= jours.length) { allerVue('plans'); return; }
  const suite = jours[etat.planJour];
  ouvrirChapitre(...suite[0], suite);
}

/* ---------- Plans ---------- */
function afficherPlans() {
  const zone = $('#listePlans'); zone.innerHTML = '';
  Object.entries(PLANS).forEach(([id, p]) => {
    const n = planJours(id).length, actif = id === etat.plan;
    zone.append(el('div', { class: `carte plan${actif ? ' actif' : ''}` },
      el('div', { class: 'emoji' }, p.emoji),
      el('div', { style: 'flex:1' }, el('h3', {}, p.nom), el('p', { class: 'petit' }, p.desc),
        el('p', { class: 'petit' }, actif ? `En cours : jour ${Math.min(etat.planJour + 1, n)} sur ${n}` : `${n} jours`),
        actif ? el('button', { class: 'btn petit-btn', onclick: () => { if (confirmer('Recommencer ce plan depuis le jour 1 ?')) { etat.planJour = 0; sauver(); afficherPlans(); } } }, '↺ Recommencer')
          : el('button', { class: 'btn principal petit-btn', onclick: () => { etat.plan = id; etat.planJour = 0; sauver(); afficherPlans(); toast(`Plan choisi : ${p.nom}`); } }, 'Choisir ce plan'))));
  });
}
const confirmer = msg => window.confirm(msg);

/* ---------- Paramètres ---------- */
function afficherParam() {
  $('#pPrenom').value = etat.prenom;
  $('#pNotif').checked = etat.notif && Notification.permission === 'granted';
  $('#pTaille').value = etat.taille;
  const box = $('#pHeures'); box.innerHTML = '';
  etat.heures.forEach((h, i) => {
    const inp = el('input', { type: 'time', value: h });
    inp.addEventListener('change', () => { etat.heures[i] = inp.value || '07:00'; etat.heures.sort(); sauver(); });
    box.append(el('div', { class: 'heure' }, inp, etat.heures.length > 1 ? el('button', { onclick: () => { etat.heures.splice(i, 1); sauver(); afficherParam(); } }, '🗑️') : ''));
  });
  majEtatNotif();
}
function majEtatNotif() {
  const p = $('#pNotifEtat');
  if (!('Notification' in window)) { p.textContent = "Ton navigateur ne gère pas les notifications. Ouvre Parolia avec Chrome."; return; }
  if (Notification.permission === 'denied') { p.textContent = "Les notifications sont bloquées. Va dans les réglages du navigateur pour les autoriser."; return; }
  if (!etat.notif) { p.textContent = 'Active-les pour recevoir ton verset et ton rappel de lecture.'; return; }
  p.textContent = `Rappel chaque jour à ${etat.heures.map(h => h.replace(':', ' h ')).join(' et à ')}. ` +
    (estInstallee() ? '' : "Astuce : installe l'appli sur l'écran d'accueil pour que les rappels marchent mieux.");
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
  if (reg) return reg.showNotification(titre, opts);
  return new Notification(titre, opts);
}
function messageRappel() {
  const v = versetDuJour();
  return { titre: etat.prenom ? `${etat.prenom}, c'est l'heure de ta lecture 📖` : "C'est l'heure de ta lecture 📖", corps: `« ${v.text} » — ${v.ref}` };
}
const estInstallee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;

/* Le service worker lit la configuration ici pour envoyer les rappels même appli fermée */
async function partagerConfigAvecSW() {
  if (!('caches' in window)) return;
  const c = await caches.open('lumi-config');
  const ancien = await c.match('config').then(r => r && r.json()).catch(() => null);
  const v = VERSETS.length ? messageRappel() : null;
  await c.put('config', new Response(JSON.stringify({
    notif: etat.notif, heures: etat.heures, prenom: etat.prenom, lus: etat.lus.slice(-3),
    versets: VERSETS.length ? VERSETS.map(x => ({ t: x.text, r: x.ref })) : (ancien && ancien.versets) || [],
    envoyes: (ancien && ancien.envoyes) || {}, exemple: v
  }), { headers: { 'Content-Type': 'application/json' } }));
}
async function enregistrerSyncPeriodique() {
  try {
    const reg = await navigator.serviceWorker.ready;
    if ('periodicSync' in reg) {
      const st = await navigator.permissions.query({ name: 'periodic-background-sync' });
      if (st.state === 'granted') await reg.periodicSync.register('rappel-lumi', { minInterval: 60 * 60 * 1000 });
    }
  } catch (e) { /* non pris en charge */ }
}
/* Quand l'appli est ouverte (ou en arrière-plan), on vérifie chaque minute */
async function verifierRappels() {
  if (!etat.notif || Notification.permission !== 'granted') return;
  const c = await caches.open('lumi-config'); const r = await c.match('config'); if (!r) return;
  const conf = await r.json(); const auj = jourCle(); const maintenant = new Date();
  const hm = `${String(maintenant.getHours()).padStart(2, '0')}:${String(maintenant.getMinutes()).padStart(2, '0')}`;
  let change = false;
  for (const h of etat.heures) {
    const cle = `${auj} ${h}`;
    if (hm >= h && !conf.envoyes[cle]) {
      conf.envoyes[cle] = 1; change = true;
      if (document.visibilityState === 'visible' && hm > h) continue; // déjà dans l'appli : pas besoin
      const m = messageRappel(); await notifier(m.titre, m.corps);
    }
  }
  if (change) {
    for (const k of Object.keys(conf.envoyes)) if (!k.startsWith(auj)) delete conf.envoyes[k];
    await c.put('config', new Response(JSON.stringify(conf), { headers: { 'Content-Type': 'application/json' } }));
  }
}

/* ---------- Navigation ---------- */
function allerVue(nom, rafraichir = true) {
  document.querySelectorAll('.vue').forEach(v => v.classList.toggle('active', v.id === `v-${nom}`));
  document.querySelectorAll('.onglets button').forEach(b => b.classList.toggle('actif', b.dataset.vue === nom));
  if (rafraichir) {
    if (nom === 'accueil') afficherAccueil();
    if (nom === 'lire') afficherLivres();
    if (nom === 'plans') afficherPlans();
    if (nom === 'param') afficherParam();
  }
  window.scrollTo(0, 0);
}

/* ---------- Fond animé : lumières qui montent doucement ---------- */
function fondAnime() {
  const cv = $('#fond'), x = cv.getContext('2d'); let W, H; const pts = [];
  const taille = () => { W = cv.width = innerWidth * devicePixelRatio; H = cv.height = innerHeight * devicePixelRatio; };
  taille(); addEventListener('resize', taille);
  for (let i = 0; i < 45; i++) pts.push({ x: Math.random(), y: Math.random(), r: Math.random() * 2.2 + .6, v: Math.random() * .00025 + .00008, p: Math.random() * 6 });
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  (function boucle(t) {
    x.clearRect(0, 0, W, H);
    for (const p of pts) {
      if (!calme) { p.y -= p.v; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); } }
      const a = .35 + .35 * Math.sin(t / 900 + p.p), px = (p.x + Math.sin(t / 4000 + p.p) * .01) * W, py = p.y * H, r = p.r * devicePixelRatio;
      const g = x.createRadialGradient(px, py, 0, px, py, r * 4); g.addColorStop(0, `rgba(255,226,140,${a})`); g.addColorStop(1, 'rgba(255,226,140,0)');
      x.fillStyle = g; x.beginPath(); x.arc(px, py, r * 4, 0, 7); x.fill();
    }
    if (!calme) requestAnimationFrame(boucle);
  })(0);
}

/* ---------- Installation ---------- */
let invite = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; $('#pInstaller').classList.remove('cache'); });

/* ---------- Démarrage ---------- */
async function demarrer() {
  document.documentElement.style.setProperty('--taille', etat.taille + 'px');
  fondAnime();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  const [livres, versets] = await Promise.all([fetch('data/books.json').then(r => r.json()), fetch('data/versets.json').then(r => r.json())]);
  LIVRES = livres; VERSETS = versets;
  partagerConfigAvecSW();

  const intro = $('#intro');
  const finIntro = () => {
    if (intro.classList.contains('fin')) return;
    intro.classList.add('fin'); setTimeout(() => intro.remove(), 800);
    if (!etat.dejaVu) $('#bienvenue').classList.remove('cache');
    else { $('#app').classList.remove('cache'); allerVue(location.hash === '#lire-jour' ? 'accueil' : 'accueil'); if (location.hash === '#lire-jour') lireAujourdhui(); }
  };
  $('#passerIntro').onclick = finIntro;
  setTimeout(finIntro, etat.dejaVu ? 2600 : 4200);

  $('#bvValider').onclick = async () => {
    etat.prenom = $('#bvPrenom').value.trim(); etat.heures = [$('#bvHeure').value || '07:00']; etat.dejaVu = true; sauver();
    $('#bienvenue').classList.add('cache'); $('#app').classList.remove('cache'); allerVue('accueil');
    await activerNotif(true);
  };

  document.querySelectorAll('.onglets button').forEach(b => b.onclick = () => allerVue(b.dataset.vue));
  $('#btnPartager').onclick = partagerVerset;
  $('#btnImage').onclick = imageVerset;
  $('#btnAutreVerset').onclick = () => { etat.decalage++; sauver(); afficherAccueil(); };
  $('#btnLireJour').onclick = lireAujourdhui;
  $('#btnJaiLu').onclick = marquerLu;
  $('#pPrenom').onchange = e => { etat.prenom = e.target.value.trim(); sauver(); };
  $('#pNotif').onchange = e => activerNotif(e.target.checked);
  $('#pAjoutHeure').onclick = () => { etat.heures.push('21:00'); etat.heures = [...new Set(etat.heures)].sort(); sauver(); afficherParam(); };
  $('#pTestNotif').onclick = async () => {
    if (Notification.permission !== 'granted') { await activerNotif(true); if (Notification.permission !== 'granted') return; }
    const m = messageRappel(); await notifier(m.titre, m.corps); toast('Notification envoyée 🔔');
  };
  $('#pTaille').oninput = e => { etat.taille = +e.target.value; document.documentElement.style.setProperty('--taille', etat.taille + 'px'); };
  $('#pTaille').onchange = sauver;
  $('#pPartagerApp').onclick = () => partagerTexte(`📖 Je lis la Bible chaque jour avec Parolia : un verset par jour et un rappel pour ne pas oublier. C'est gratuit !\n${LIEN_APP}`);
  $('#pInstaller').onclick = async () => { if (invite) { invite.prompt(); await invite.userChoice; invite = null; $('#pInstaller').classList.add('cache'); } };
  $('#pEffacer').onclick = () => { if (confirmer('Effacer ton prénom, ta progression et tes réglages ?')) { localStorage.removeItem(CLE); caches.delete('lumi-config'); location.reload(); } };

  verifierRappels(); setInterval(verifierRappels, 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !$('#app').classList.contains('cache')) { afficherAccueil(); } });
}
demarrer();
