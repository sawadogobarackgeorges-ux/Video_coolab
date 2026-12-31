{
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const appli = $('#appli'), voile = $('#voile'), CLE = 'kpakpato-1';

/* ---------- Sauvegarde sur l'appareil ---------- */
let sauve = { niveaux: {}, son: true, musique: true, vibration: true, style: 'c', heros: 'garcon', amis: [], pieces: 0, trophees: 0, enquetes: {}, tenue: {}, placard: [], fins: {} };
try {
  const s = JSON.parse(localStorage.getItem(CLE) || '{}'); sauve = { ...sauve, ...s };
  if (s.niveaux && s.pieces === undefined) sauve.pieces = Object.values(s.niveaux).reduce((a, b) => a + b, 0) * 80; // ceux qui jouaient avant les pièces
  if (!s.enquetes) sauve.style = 'c'; // le style le plus récent s'ouvre une première fois
  // la première version rangeait les étoiles par numéro de niveau
  if (s.etoiles) { ['karim', 'awa', 'prof', 'moussa', 'fatou', 'paul', 'rosalie', 'chevre'].forEach((id, i) => { if (s.etoiles[i]) sauve.niveaux[id] ??= s.etoiles[i]; }); delete sauve.etoiles; }
} catch (e) {}
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(sauve)); } catch (e) {} };
const ouvert = i => !i || !!sauve.niveaux[NIVEAUX[i].id] || !!sauve.niveaux[NIVEAUX[i - 1].id];
const prochain = () => { const i = NIVEAUX.findIndex((n, i) => ouvert(i) && !sauve.niveaux[n.id]); return i < 0 ? 0 : i; };

/* ---------- Icônes ---------- */
const ic = (s, v = 24) => `<svg viewBox="0 0 ${v} ${v}" aria-hidden="true">${s}</svg>`, T = 'fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"', N = 'stroke="#2a1722" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const I = {
  retour: ic(`<path d="M20 12H5M11 5L4 12L11 19" ${T}/>`), pause: ic(`<path d="M8 5V19M16 5V19" ${T}/>`),
  engrenage: ic(`<path d="M12 2.500V6M12 18V21.500M2.500 12H6M18 12H21.500M5.300 5.300L7.800 7.800M16.200 16.200L18.700 18.700M18.700 5.300L16.200 7.800M7.800 16.200L5.300 18.700" ${T}/><circle cx="12" cy="12" r="5" ${T}/>`),
  partage: ic(`<path d="M17 6L7 12L17 18" ${T} stroke-width="2.500"/><g fill="#fff"><circle cx="18" cy="5.500" r="3.500"/><circle cx="6" cy="12" r="3.500"/><circle cx="18" cy="18.500" r="3.500"/></g>`),
  son: () => ic(`<path d="M3 9H7L13 4V20L7 15H3Z" fill="#fff"/><path d="${sauve.son ? 'M16 8Q19 12 16 16M18.500 5Q24 12 18.500 19' : 'M16 9L22 15M22 9L16 15'}" ${T} stroke-width="2.600"/>`),
  globe: ic('<circle cx="12" cy="12" r="10" fill="#2f9aa0" stroke="#2a1722" stroke-width="1.500"/><path d="M2 12H22M12 2V22M12 2Q4.500 12 12 22M12 2Q19.500 12 12 22M4 7H20M4 17H20" fill="none" stroke="#fdf0d2" stroke-width="1.400"/>'),
  aide: ic(`<path d="M9 18C9 15 5 14 5 9A7 7 0 0 1 19 9C19 14 15 15 15 18Z" fill="#ffc21a" ${N}/><path d="M9.500 21H14.500M9.800 8.300Q10 6 12 6T14.200 8.200Q14 9.800 12 10.600V12M12 14.600V14.700" fill="none" ${N}/>`),
  cadenas: ic(`<path d="M7 11V8A5 5 0 0 1 17 8V11" fill="none" stroke="#2a1722" stroke-width="4"/><path d="M7 11V8A5 5 0 0 1 17 8V11" fill="none" stroke="#e9e4dc" stroke-width="1.800"/><rect x="4" y="10" width="16" height="12" rx="3" fill="#ffb91a" ${N}/><circle cx="12" cy="15" r="1.900" fill="#2a1722"/><path d="M12 15V18.500" stroke="#2a1722" stroke-width="2"/>`),
  coeur: p => ic(`<path d="M12 21C-2 12 4 1 12 7C20 1 26 12 12 21Z" fill="${p ? '#ee3b46' : '#ffffff66'}" ${N}/>${p ? '<path d="M7 8Q5.500 9 5.800 11" stroke="#fff" stroke-width="1.800" stroke-linecap="round" fill="none"/>' : ''}`),
  etoile: p => ic(`<path d="M12 2L15 9L22 9.500L16.700 14L18.500 21.500L12 17.300L5.500 21.500L7.300 14L2 9.500L9 9Z" fill="${p ? '#ffc21a' : '#6d6a66'}" ${N} stroke-width="1.700"/>`),
  oreille: ic('<path d="M7 10A5 5 0 0 1 17 10C17 14 13 14 13 18A3 3 0 0 1 8 19M10 10.500A2 2 0 0 1 14 10.500Q14 12.500 12 13.500" fill="none" stroke="#2a1722" stroke-width="2.800" stroke-linecap="round"/>'),
  ok: ic(`<path d="M5 13L10 18L19 7" ${T} stroke-width="4"/>`),
};
const BRUIT = '<svg id="bruit" viewBox="-52 -36 104 84"><path d="M-34 -28H34Q48 -28 48 -14V12Q48 26 34 26H10L0 44L-8 26H-34Q-48 26 -48 12V-14Q-48 -28 -34 -28Z" fill="#fff" stroke="#2a1722" stroke-width="5" stroke-linejoin="round"/><g class="levres"><path d="M-28 -2Q-14 -17 0 -9Q14 -17 28 -2Q0 24 -28 -2Z" fill="#d9232e" stroke="#2a1722" stroke-width="4" stroke-linejoin="round"/><path d="M-24 -1Q0 6 24 -1" fill="none" stroke="#2a1722" stroke-width="4"/></g></svg>';
const img = (n, x = '') => `<img src="img/${n}.webp" alt="" draggable="false" ${x}>`;
const coeurs = n => `<div class="coeurs" role="img" aria-label="${n} cœurs sur 3">${[1, 2, 3].map(i => I.coeur(i <= n)).join('')}</div>`;

/* ---------- Sons et musique (sons.js, fabriqué par outils/sons.py) ---------- */
let ac, sortie, fond; const pistes = {};
function reveiller() { // le navigateur n'autorise le son qu'après un toucher
  try {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); sortie = ac.createDynamicsCompressor(); sortie.connect(ac.destination); appli.banc = { ac, sortie, pistes, joue, musique, sauve, parle, taire, chercher }; /* pour outils/test_sons.cjs */ }
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
    if (typeof SONS !== 'undefined' && !pistes.pret) { pistes.pret = true; Object.entries(SONS).forEach(([n, b]) => ac.decodeAudioData(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer, d => { pistes[n] = d; if (n.startsWith('musique')) musique(); }, () => {})); Object.keys(demandes).filter(k => k.startsWith('b_')).forEach(k => lireVoix(k.slice(2))); }
  } catch (e) {}
}
let morceau = '';
function musique(quoi = morceau) { // chaque morceau tourne en boucle ; on passe de l'un à l'autre en fondu
  morceau = quoi || 'accueil'; if (!ac || !pistes.pret) return; const b = pistes['musique_' + morceau], a = ac.currentTime;
  if (fond?.quoi !== morceau && b) { if (fond) { const v = fond; v.gain.cancelScheduledValues(a); v.gain.setTargetAtTime(0, a, .3); v.source.stop(a + 2); } fond = ac.createGain(); fond.quoi = morceau; fond.gain.value = 0; fond.connect(sortie); const q = fond.source = ac.createBufferSource(); q.buffer = b; q.loop = true; [q.loopStart, q.loopEnd] = BOUCLES[morceau]; q.connect(fond); q.start(0, q.loopStart); }
  if (fond) { fond.gain.cancelScheduledValues(a); fond.gain.setTargetAtTime(sauve.musique ? FORT : 0, a, .25); }
}
const FORT = .34;
// Les voix : un fichier par niveau, chargé quand on en a besoin. Une seule personne parle à la fois.
const demandes = {}; let bouche = null;
window.kpVoix = l => Object.entries(l).forEach(([n, b]) => { demandes['b_' + n] = b; if (ac) lireVoix(n); });
function lireVoix(n) { const b = demandes['b_' + n]; if (!b || pistes['v_' + n]) return; delete demandes['b_' + n]; ac.decodeAudioData(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer, d => { pistes['v_' + n] = d; }, () => {}); }
function chercher(id) { if (demandes[id]) return; demandes[id] = 1; const e = document.createElement('script'); e.src = `voix/${id}.js`; e.onerror = () => { delete demandes[id]; e.remove(); }; document.head.append(e); }
function taire() { if (bouche) { try { bouche.stop(); } catch (e) {} bouche = null; } }
function parle(n, retard = 0) { // renvoie la durée de la phrase, même si le son est coupé
  taire(); const d = pistes['v_' + n]; if (!d) return 0; if (!sauve.son || ac.state !== 'running') return d.duration + retard;
  const q = bouche = ac.createBufferSource(), g = ac.createGain(); q.buffer = d; g.gain.value = 1; q.connect(g).connect(sortie); q.start(ac.currentTime + retard); devant(d.duration + retard); return d.duration + retard;
}
function joue(nom, v = 1, r = 1, t = 0) {
  if (!sauve.son || !pistes[nom] || ac.state !== 'running') return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = pistes[nom]; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(sortie); s.start(ac.currentTime + t);
}
function devant(d) { if (fond && sauve.son && sauve.musique) { const a = ac.currentTime; fond.gain.cancelScheduledValues(a); fond.gain.setTargetAtTime(.1, a, .05); fond.gain.setTargetAtTime(FORT, a + d, .5); } } // la musique baisse pour laisser passer un air
const tinte = (demi, v = .6, t = 0) => joue('lame', v, 2 ** (demi / 12), t), clac = () => joue('clic'), vibre = m => sauve.vibration && navigator.vibrate?.(m);
const MONTEE = [0, 2, 4, 7, 9, 12, 14, 16, 19]; // chaque voisin fait monter la rumeur d'une note, un sur deux pouffe
const rire = n => { const k = Math.min(n, 8); tinte(MONTEE[k - 1]); tinte(MONTEE[k], .6, .11); if (n % 2 === 0) joue('rire', .7, .92 + Math.random() * .2, .2); };
addEventListener('pointerdown', reveiller); addEventListener('pointerup', reveiller);
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

/* ---------- Navigation ---------- */
let etat, boucle, obs, minut, vie = null;
function mot(t) { const m = $('#mot'); m.textContent = t; m.classList.add('oui'); clearTimeout(minut); minut = setTimeout(() => m.classList.remove('oui'), 2300); }
function fermer() { voile.hidden = true; voile.className = ''; voile.innerHTML = ''; }
function aller(e) { $('#mot').classList.remove('oui'); cancelAnimationFrame(boucle); obs?.disconnect(); vie?.finir(); vie = null; taire(); fermer(); etat = e; musique(['partie', 'enquete'].includes(e.ecran) ? 'jeu' : 'accueil'); ({ accueil, parametres, niveaux, personnages, partie, tableau, vestiaire, enquetes, enquete })[e.ecran](); }
const lier = (s, f, e = appli) => $$(s, e).forEach(b => b.onclick = v => { clac(); f(b, v); });
async function partager(t) { if (window.Pont) return Pont.partager(t); try { await navigator.clipboard.writeText(t); mot('Rumeur copiée ! Colle-la dans WhatsApp.'); } catch (e) { mot(t); } }

const styleDe = n => ZONES[sauve.style][n] ? sauve.style : 'a', dessin = n => `ecran_${styleDe(n)}_${n}`, Z = n => ZONES[styleDe(n)][n], nb = n => n.toLocaleString('fr-FR'), somme = () => Object.values(sauve.niveaux).reduce((a, b) => a + b, 0);
const jour = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }, duJour = () => Math.imul(jour(), 2654435761) % NIVEAUX.length;
const defier = () => { const n = Math.abs(duJour()); aller({ ecran: 'partie', n, defi: true }); };
function feuille(titre, html) { // une petite feuille par-dessus l'écran
  voile.className = ''; voile.hidden = false; voile.innerHTML = `<div class="panneau feuille" role="dialog" aria-label="${titre}"><h2>${titre}</h2><div class="texte">${html}</div><button class="r">FERMER</button></div>`; $('.feuille>.r').onclick = () => { clac(); fermer(); };
}
const RANGS = [[0, 'Petite oreille'], [300, 'Langue pendue'], [1000, 'Radio du quartier'], [2500, 'Grand Kpakpato'], [5000, 'Légende du village']];
function profil() { feuille('MON PROFIL', `<b class="rang">${RANGS.filter(x => sauve.trophees >= x[0]).at(-1)[1]}</b><br>${nb(sauve.trophees)} trophées · ${nb(sauve.pieces)} pièces<br>${somme()} étoiles sur ${NIVEAUX.length * 3}<br>${Object.keys(sauve.niveaux).length} niveaux réussis sur ${NIVEAUX.length}`); }

const petit = (id, b, t, c) => `<button class="petit ${c}" id="${id}" style="${place(b)};font-size:${32 / 7.68}cqw">${t}</button>`;
function accueil() {
  const z = Z('accueil'), a = sauve.style === 'a';
  appli.innerHTML = ecran(dessin('accueil'), `${zone('b-jouer', z.jouer, 'Jouer', 'bat')}${zone('b-defi', z.defi, 'Défi du jour')}${sauve.style === 'c' ? '' : zone('b-niv', z.niv, 'Niveaux')}${zone('b-per', z.per, 'Personnages')}${zone('b-bou', z.bou, 'Boutique')}${zone('b-pro', z.pro, 'Mon profil')}${zone('b-par', z.par, 'Paramètres')}${z.pub ? zone('b-pub', z.pub, 'Partager') : ''}
  ${sauve.style === 'c' ? texte(z.enq, '', 1) + texte([400, 1334, 154, 34], 'ENQUÊTES', 25, '', 'contour') + texte([552, 20, 64, 30], nb(sauve.pieces), 22) + texte([684, 20, 34, 30], somme(), 18) + texte([110, 20, 98, 30], 'NIV. ' + (prochain() + 1), 22) + petit('b-niv', z.niv, 'NIVEAUX', 'j') + zone('b-enq', z.enq, 'Enquêtes') : petit('b-enq', z.enq, 'ENQUÊTES', 'v')}${a ? texte(z.pieces, nb(sauve.pieces), 30) + ['Accueil', 'Personnages', 'Boutique', 'Niveaux'].map((t, i) => texte([i * 192, 1349, 192, 26], t, 22)).join('') : ''}`, 'accueil');
  lier('#b-jouer', () => aller({ ecran: 'partie', n: prochain() })); lier('#b-defi', defier); lier('#b-niv', () => aller({ ecran: 'niveaux' })); lier('#b-enq', () => aller({ ecran: 'enquetes' })); lier('#b-per', () => aller({ ecran: 'tableau' })); lier('#b-bou', () => aller({ ecran: 'personnages', boutique: true })); lier('#b-par', () => aller({ ecran: 'parametres' })); lier('#b-pro', profil);
  animerAccueil();
  lier('#b-pub', () => partager('Tu connais la dernière ? Le vélo du quartier roule tout seul et il cherche quelqu’un ! (Kpakpato !, le jeu des rumeurs)'));
}

const tete = (x, y, r, w, p, dy = 7, dx = 3) => ({ x, y, r, dx, dy: -dy, w, p, saut: 1 }), linge = (x, y, r, p, dx = 6) => ({ x, y, r, dx, dy: 1.5, w: 1.7, p });
const VIES = { // ce qui bouge sur chaque accueil, et ce que les gens se racontent
  a: { points: [tete(150, 665, 75, 2.1, 0), tete(690, 730, 80, 2.6, 1), tete(665, 965, 80, 3, 2), linge(80, 510, 120, 0, 5), linge(640, 530, 90, 1), linge(700, 960, 70, 2, 3), linge(30, 1010, 90, 1.5), linge(70, 1190, 100, .5), linge(710, 1200, 90, 2.5)], bulles: [[262, 560, 'Tu as vu ça ?'], [560, 640, 'Moi ? Rien dit !'], [560, 890, 'Quoi ? Un vélo ?']], etoiles: [[205, 1015], [560, 1035], [655, 155], [120, 230], [420, 215]] },
  b: { points: [tete(98, 450, 120, 5, 0, 9), tete(75, 790, 120, 5.6, 1, 10), tete(670, 450, 120, 4.4, 2, 9), tete(690, 790, 110, 1.6, 0, 3), linge(80, 620, 90, 1, 3)], bulles: [[250, 420, 'Hihihi !'], [240, 830, 'Raconte encore !'], [560, 790, 'Je vous entends…']], etoiles: [[205, 85], [160, 310], [600, 295], [608, 100], [470, 55]] },
  c: { points: [tete(192, 620, 80, 1.5, 0, 4, 8), tete(143, 840, 85, 4.6, 1), tete(248, 850, 65, 5.4, 2, 9), tete(505, 650, 80, 2.4, 0), tete(622, 650, 75, 1.3, 1, 4), linge(113, 218, 45, 0, 7), linge(372, 795, 70, 1, 8), linge(520, 555, 40, 2, 6), linge(25, 680, 80, 0), linge(735, 710, 70, 1), linge(70, 1180, 100, 2), linge(690, 1150, 100, .6), linge(50, 260, 50, 1.4)], bulles: [[330, 560, 'Je vois tout !'], [300, 770, 'Psst… tu connais la dernière ?'], [420, 590, 'Là-bas ! Regardez !'], [600, 560, 'Encore moi…']], etoiles: [[228, 233], [618, 240], [693, 350], [72, 333], [525, 218], [330, 260]] },
};
function animerAccueil() {
  const V = VIES[sauve.style], t = $('.toile'), f = $('.fond', t); if (!V || FIXE) return; vie = vivant(f, 768, 1376, V.points);
  V.etoiles.forEach(([x, y], i) => f.insertAdjacentHTML('afterend', `<i class="scintille" style="left:${x / 7.68}%;top:${y / 13.76}%;animation-delay:${i * .55}s"></i>`));
  let der = 0, n = 0, suite = 1.2; const parler = () => { const [x, y, m] = V.bulles[n++ % V.bulles.length], b = document.createElement('div'); b.className = 'potin'; b.textContent = m; b.style.cssText = `left:${x / 7.68}%;top:${y / 13.76}%`; t.append(b); b.onanimationend = () => b.remove(); };
  boucle = requestAnimationFrame(function tic(m) { boucle = requestAnimationFrame(tic); const s = m / 1000; if (!voile.hidden) return; vie?.dessiner(s); suite -= Math.min(.1, s - der || 0); der = s; if (suite < 0) { suite = 3; parler(); } });
}

const TEXTES = {
  Langue: 'Le jeu est en français.',
  Aide: 'Touche un voisin qui a une oreille jaune : la rumeur y va toute seule. Les yeux de celui qui surveille tournent, et un rond de lumière montre où ils regardent. N’envoie jamais la rumeur dans ce rond : choisis un autre voisin, ou attends que les yeux tournent. Si les ciseaux ou un coureur te gênent, tu recommences sans perdre de cœur. Dans les enquêtes, tout le monde dit la vérité, sauf celui qui a lancé la rumeur : trouve qui ment. Trois aides, une fois chacune : le mégaphone distrait tout le monde pendant 3 secondes, les jumelles ralentissent tout pendant 5 secondes, et le buisson te cache pendant 4 secondes.',
  'Confidentialité': 'Le jeu ne te demande ni nom, ni compte, ni e-mail. Ta progression reste sur cet appareil. Il n’y a ni publicité ni achat, et le jeu marche sans internet. Internet sert seulement à recevoir les nouveautés du jeu.',
};
function parametres() {
  const z = Z('parametres'), a = sauve.style !== 'b', bouton = (b, t) => `<button class="${a ? 'bois' : 'vert'}" id="r-style" style="${place(b)};font-size:${34 / 7.68}cqw">${t}</button>`;
  appli.innerHTML = ecran(dessin('parametres'), `${['son', 'musique', 'vibration'].map(k => `<input type="checkbox" role="switch" class="bascule" id="r-${k}" data-k="${k}" aria-label="${k}" style="${place(z[k])}" ${sauve[k] ? 'checked' : ''}>`).join('')}${zone('r-langue', z.langue, 'Langue').replace('<button', '<button data-t="Langue"')}${bouton(z.style, 'CHANGER DE STYLE')}
  ${z.aide ? zone('r-aide', z.aide, 'Aide').replace('<button', '<button data-t="Aide"') : ''}${z.confidentialite ? zone('r-conf', z.confidentialite, 'Confidentialité').replace('<button', '<button data-t="Confidentialité"') : ''}${zone('r-propos', z.propos, 'À propos').replace('<button', '<button data-t="À propos"')}${z.croix ? zone('croix', z.croix, 'Fermer', 'sortir') : ''}${z.fermer ? zone('b-fermer', z.fermer, 'Fermer', 'sortir') : ''}${zone('ret', z.ret, 'Retour', 'sortir')}`, 'parametres');
  $$('input').forEach(c => c.onchange = () => { sauve[c.dataset.k] = c.checked; garder(); musique(); clac(); if (c.dataset.k === 'vibration') vibre(40); });
  lier('#r-style', () => { sauve.style = { a: 'b', b: 'c', c: 'a' }[sauve.style]; garder(); parametres(); mot(`Style ${'abc'.indexOf(sauve.style) + 1} sur 3. Regarde l’accueil et la pause !`); });
  lier('[data-t]', b => {
    const t = b.dataset.t, tout = t === 'À propos', im = img('scene_quatre', 'class="exemple"');
    feuille(t.toUpperCase(), tout ? `Kpakpato ! Le jeu des rumeurs de quartier.<br><br>${a ? '' : im + TEXTES.Aide + '<br><br>'}${a ? TEXTES['Confidentialité'] : ''}` : (t === 'Aide' ? im : '') + TEXTES[t]);
    if (t === 'Confidentialité' || tout && a) { const x = document.createElement('button'); x.className = 'j efface'; x.textContent = 'Effacer ma progression'; let sur = false; x.onclick = () => { if (!sur) { sur = true; x.textContent = 'Toucher encore pour tout effacer'; return; } Object.assign(sauve, { niveaux: {}, pieces: 0, trophees: 0, amis: [], heros: 'garcon', defi: 0, enquetes: {}, tenue: {}, placard: [] }); garder(); $('.feuille .texte').textContent = 'Ta progression est effacée.'; }; $('.feuille .texte').append(x); }
  });
  lier('.sortir', () => aller(etat.de || { ecran: 'accueil' }));
}

const ZIG = [[450, 1920], [220, 1800], [430, 1660], [680, 1530], [500, 1390], [260, 1270], [450, 1130], [690, 1040], [600, 950], [380, 920], [230, 830], [440, 760]];
const SERRE = d => Array.from({ length: 12 }, (_, i) => [450 + d * 260 * [0, 1, 0, -1][i % 4], 1950 - i * 80]);
const CARTE = [ // de bas en haut
  ['fond_parc', [[130, 1920], [250, 1760], [480, 1600], [690, 1440], [720, 1240], [570, 1080], [385, 985], [270, 845], [500, 745], [690, 625], [500, 535], [310, 435], [510, 335]]],
  ['fond_marche', [[450, 1950], [230, 1870], [420, 1770], [660, 1700], [700, 1570], [470, 1510], [230, 1430], [250, 1290], [480, 1220], [700, 1130], [560, 1000], [350, 920]]],
  ['fond_rue', [[300, 1960], [560, 1900], [720, 1790], [500, 1720], [240, 1660], [180, 1530], [410, 1460], [660, 1410], [730, 1280], [500, 1220], [250, 1160], [440, 1050]]],
  ['fond_place', ZIG], ['fond_terrasse', SERRE(1)], ['fond_arret', SERRE(-1)],
];
CARTE.push(...CARTE); // et le chemin repart du parc
const V = (l, y0) => l.map(([x, y]) => [x * 900 / 768, (y - y0) * 900 / 768]); // les deux cartes de Barack, tout en bas : on commence dessus
CARTE.unshift(['fond_carte1', V([[160, 1015], [384, 1082], [608, 1015], [599, 824], [388, 740], [232, 625], [265, 472], [444, 452], [600, 395], [519, 257]], 200), 1131], ['fond_carte2', V([[504, 1180], [615, 1060], [484, 922], [289, 805], [403, 695], [563, 597], [537, 464], [371, 425], [221, 362]], 330), 1061]);
const HC = CARTE.reduce((s, c) => s + (c[2] || 2040), 0); let bas = HC; const HAUTS = CARTE.map(c => bas -= c[2] || 2040), ETAPES = CARTE.flatMap(([, l], i) => l.map(([x, y]) => [x, y + HAUTS[i]]));
const compteur = (i, t) => `<span class="compteur">${i}${t}</span>`, PIECE = ic('<circle cx="12" cy="12" r="10" fill="#ffc21a" stroke="#7a4300" stroke-width="2"/><path d="M12 6L13.800 10L18 10.400L14.900 13.200L15.800 17.300L12 15.200L8.200 17.300L9.100 13.200L6 10.400L10.200 10Z" fill="#fff3b0" stroke="#c97a00"/>');
function niveaux() {
  appli.innerHTML = `<section class="page"><div class="barre"><button class="rond" id="ret" aria-label="Retour">${I.retour}</button><h2 class="or">NIVEAUX</h2>${compteur(I.etoile(1), `${somme()}/${NIVEAUX.length * 3}`)}</div><div class="carte"><div style="aspect-ratio:900/${HC}">${CARTE.map(([n, , h = 2040], i) => img(n, `class="fond" ${i > 1 ? 'loading="lazy"' : ''} style="height:${h / HC * 100 + .02}%;top:${HAUTS[i] / HC * 100}%"`)).join('')}<svg class="fond" viewBox="0 0 900 ${HC}"><path d="M${ETAPES.slice(9, NIVEAUX.length).join('L')}" fill="none" stroke="#fffbe9" stroke-width="12" stroke-dasharray="4 30" stroke-linecap="round"/></svg>
  ${NIVEAUX.map((n, i) => { const [x, y] = ETAPES[i], o = ouvert(i), e = sauve.niveaux[n.id] || 0; return `<button class="noeud ${o && !e ? 'ici' : ''}" data-i="${i}" ${o ? '' : 'disabled'} style="left:${x / 9}%;top:${y / HC * 100}%" aria-label="Niveau ${i + 1}, ${n.nom}${o ? '' : ', fermé'}">${o ? i + 1 : I.cadenas}</button>${o ? `<div class="sous" style="left:${x / 9}%;top:${(y + 56) / HC * 100}%">${[1, 2, 3].map(k => I.etoile(k <= e)).join('')}</div>` : ''}`; }).join('')}</div></div><nav class="pied"><button class="r" id="c-defi">DÉFI DU JOUR</button><button class="b" id="c-acc">ACCUEIL</button><button class="j" id="c-per">PERSONNAGES</button></nav></section>`;
  lier('#c-defi', defier); lier('#c-per', () => aller({ ecran: 'tableau' })); lier('#ret,#c-acc', () => aller({ ecran: 'accueil' })); lier('.noeud', b => aller({ ecran: 'partie', n: +b.dataset.i })); ($('.noeud.ici') || $('.noeud')).scrollIntoView({ block: 'center' });
}
let pret = null; const libre = (p, prix) => !prix || sauve.amis.includes(p);
function debloquer(p, nom, prix) { // vrai si le personnage est à toi ; sinon il faut toucher deux fois pour l'acheter
  if (libre(p, prix)) return true; if (sauve.pieces < prix) return mot(`Il te manque ${nb(prix - sauve.pieces)} pièces pour ${nom}. Gagne des niveaux !`); if (pret !== p) { pret = p; return mot(`Touche encore pour débloquer ${nom} (${nb(prix)} pièces).`); }
  sauve.pieces -= prix; sauve.amis.push(p); pret = null; fete(); return true;
}
function tableau() {
  const vue = etat.vue ||= PHOTOS.some(p => p[0] === sauve.heros) ? sauve.heros : 'garcon', de = p => HEROS.find(h => h[0] === p);
  appli.innerHTML = ecran('ecran_c_tableau', `${texte([606, 34, 108, 44], nb(sauve.pieces), 30)}${PHOTOS.map(([p, x, y, l, h, a, c]) => { const [, nom, prix] = de(p), o = libre(p, prix); return `<button class="photo ${vue === p ? 'vue' : ''} ${o ? '' : 'non'}" data-h="${p}" style="${place([x - l / 2, y - h / 2, l, h])};rotate:${a}deg;font-size:${(nom.length > 9 ? 25 : 31) / 7.68}cqw"><span>${img(p)}${o ? '' : I.cadenas}</span><b>${nom}</b><i style="background:${c}"></i></button>${texte([x - 88, y + h / 2 - 4, 196, 52], sauve.heros === p ? 'SÉLECTIONNÉ' : o ? 'CHOISIR' : PIECE + nb(prix), 26, `rotate:${a / 2}deg`, 'etiquette ' + (sauve.heros === p ? 'oui' : o ? '' : 'non'))}`; }).join('')}
  ${texte([56, 1034, 144, 84], 'VESTIAIRE', 27, 'color:#2a1722;rotate:-4deg')}${zone('t-vest', [50, 1018, 154, 110], 'Vestiaire')}${zone('ret', [20, 26, 86, 84], 'Retour')}${zone('t-ok', [176, 1182, 416, 144], 'Sélectionner')}`, 'tableau');
  lier('#ret', () => aller({ ecran: 'accueil' })); lier('#t-vest', () => aller({ ecran: 'vestiaire' })); lier('.photo', b => { etat.vue = b.dataset.h; pret = null; tableau(); });
  lier('#t-ok', () => { const [p, nom, prix] = de(etat.vue); if (!debloquer(p, nom, prix)) return; sauve.heros = p; garder(); tableau(); mot(`${nom} portera la rumeur dans les rues.`); });
}
function vestiaire() {
  const p = etat.vue ||= sauve.heros, t = etat.tenue ||= { ...sauve.tenue }, aMoi = (k, i) => i < 2 || sauve.placard.includes(k + i), CASIERS = { tete: [50, 338], visage: [50, 588], habit: [560, 338], objet: [560, 588] }, [L, H] = TAILLES[p], h = 440, l = h * L / H;
  const icone = (k, i) => !i ? '' : k === 'habit' ? `<i class="chemise" style="background:${TENUES.habit[i - 1]}"></i>` : img('acc_' + TENUES[k][i - 1], k === 'visage' && TEINTES[i] ? `style="filter:${TEINTES[i]}"` : '');
  const manque = Object.keys(CASIERS).filter(k => t[k] && !aMoi(k, t[k])), prix = manque.length * PRIX_TENUE;
  appli.innerHTML = ecran('ecran_c_vestiaire', `${texte([650, 28, 92, 38], nb(sauve.pieces), 26, 'color:#3a2418')}${texte([664, 94, 64, 38], nb(sauve.trophees), 26, 'color:#3a2418')}
  <div class="modele" style="${place([386 - l / 2, 838 - h, l, h])}">${img(habit(p, t))}${accessoires(p, t)}</div>
  ${Object.entries(CASIERS).map(([k, [x, y]]) => { const i = t[k] || 0; return `<div class="casier" style="${place([x + 14, y + 60, 132, 108])}">${icone(k, i)}</div>${texte([x + 14, y + 176, 132, 32], !i ? 'RIEN' : aMoi(k, i) ? (sauve.tenue[k] || 0) === i ? 'ÉQUIPÉ' : i + '/3' : PIECE + PRIX_TENUE, 23, (sauve.tenue[k] || 0) === i && i ? 'background:#2f7a3c' : 'background:#0b4048', 'arrondi')}${zone('k-' + k, [x, y, 160, 220], 'Changer : ' + k)}`; }).join('')}
  <div class="rangee" style="${place([42, 992, 684, 166])}">${HEROS.map(([q, nom, pr], i) => `<button class="c${i % 4} ${q === p ? 'vue' : ''} ${libre(q, pr) ? '' : 'non'}" data-h="${q}" aria-label="${nom}">${img(q)}${libre(q, pr) ? '' : I.cadenas}</button>`).join('')}</div>
  ${zone('k-g', [48, 914, 56, 66], 'Avant')}${zone('k-d', [664, 914, 56, 66], 'Après')}${zone('ret', [16, 36, 90, 72], 'Retour')}${zone('k-ok', [184, 1208, 402, 132], 'Équiper')}${zone('k-bou', [604, 1206, 142, 134], 'Boutique')}`, 'vestiaire');
  const rang = $('.rangee'), vue = $('.rangee .vue'); rang.scrollLeft = etat.defile ?? vue.offsetLeft - rang.clientWidth / 2 + vue.offsetWidth / 2;
  const refaire = () => { etat.defile = rang.scrollLeft; vestiaire(); };
  lier('.zone[id^="k-"]', b => { const k = b.id.slice(2); if (!CASIERS[k]) return; if (k === 'habit' && p === 'chevre') return mot('La chèvre refuse de s’habiller.'); pret = null; t[k] = ((t[k] || 0) + 1) % 4; refaire(); });
  lier('#k-g', () => rang.scrollBy({ left: -rang.clientWidth * .6, behavior: 'smooth' })); lier('#k-d', () => rang.scrollBy({ left: rang.clientWidth * .6, behavior: 'smooth' }));
  lier('.rangee button', b => { const [q, nom, pr] = HEROS.find(x => x[0] === b.dataset.h); if (!libre(q, pr)) return mot(`${nom} t’attend dans la boutique (${nb(pr)} pièces).`); etat.vue = q; refaire(); });
  lier('#ret', () => aller({ ecran: 'tableau' })); lier('#k-bou', () => aller({ ecran: 'personnages', boutique: true }));
  lier('#k-ok', () => {
    if (prix) { if (sauve.pieces < prix) return mot(`Il te manque ${nb(prix - sauve.pieces)} pièces pour cette tenue.`); if (pret !== 'tenue') { pret = 'tenue'; return mot(`Touche encore pour acheter (${nb(prix)} pièces).`); } sauve.pieces -= prix; sauve.placard.push(...manque.map(k => k + t[k])); pret = null; fete(); }
    sauve.heros = p; sauve.tenue = { ...t }; garder(); refaire(); mot('Tenue équipée ! Elle se voit dans les niveaux où l’on marche.');
  });
}
function personnages() {
  const vus = new Map(); NIVEAUX.forEach(n => [n.depart, ...n.amis, ...n.v.map(v => v.s), ...(n.o || []).map(o => o.s)].filter(s => !s.visage && s.length).forEach(([p]) => vus.set(p, vus.get(p) || !!sauve.niveaux[n.id])));
  const l = [...vus].sort((a, b) => b[1] - a[1]);
  appli.innerHTML = `<section class="page"><div class="barre"><button class="rond" id="ret" aria-label="Retour">${I.retour}</button><h2 class="or">${etat.boutique ? 'BOUTIQUE' : 'PERSONNAGES'}</h2>${compteur(PIECE, nb(sauve.pieces))}</div><div class="album"><button class="j titre" id="vest">OUVRIR LE VESTIAIRE</button><p class="titre">Qui porte la rumeur ?</p>${HEROS.map(([p, nom, prix], i) => { const o = libre(p, prix), choisi = sauve.heros === p; return `<button class="carteh c${i % 4} ${o ? '' : 'non'} ${choisi ? 'choisi' : ''}" data-h="${p}">${img(p)}<b>${nom}</b><small>${choisi ? 'SÉLECTIONNÉ' : o ? 'CHOISIR' : PIECE + nb(prix)}</small>${o ? '' : I.cadenas}</button>`; }).join('')}
  <p class="titre">Album : ${l.filter(x => x[1]).length}/${l.length}</p>${l.map(([p, o]) => `<div class="fiche ${o ? '' : 'non'}">${img(p, 'loading="lazy"')}${o ? GENS[p][2] : '? ? ?' + I.cadenas}</div>`).join('')}</div></section>`;
  lier('#ret', () => aller({ ecran: 'accueil' })); lier('#vest', () => aller({ ecran: 'vestiaire' }));
  lier('.carteh', b => {
    const [p, nom, prix] = HEROS.find(h => h[0] === b.dataset.h);
    if (!debloquer(p, nom, prix)) return;
    const h = $('.album').scrollTop; sauve.heros = p; garder(); personnages(); $('.album').scrollTop = h; mot(`${nom} portera la rumeur dans les rues.`);
  });
}

/* ---------- Pause, attrapé, victoire : les mêmes pour les niveaux et les enquêtes ---------- */
const minutes = s => `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60 | 0).padStart(2, '0')}`;
function couperSon(b, k) { sauve[k] = !sauve[k]; garder(); musique(); clac(); b.classList.toggle('coupe', !sauve[k]); }
function gagner(ou, id, n) { // pièces et trophées, une seule fois par partie
  const avant = sauve[ou][id] || 0; if (etat.gain) return; const bonus = etat.defi && sauve.defi !== jour(); etat.gain = [(n > avant ? [0, 100, 150, 250][n] : 25) + (bonus ? 250 : 0), n > avant ? [0, 20, 30, 50][n] : 5];
  if (bonus) sauve.defi = jour(); sauve.pieces += etat.gain[0]; sauve.trophees += etat.gain[1]; sauve[ou][id] = Math.max(n, avant); garder();
}
function plein(html, c) { $('#mot').classList.remove('oui'); voile.className = 'plein ' + c; voile.hidden = false; voile.innerHTML = html; }
function ecranPause({ objectifs, encore, quitter }) {
  const z = Z('pause'), nom = dessin('pause'), c = sauve.style === 'c';
  plein(ecran(nom, `${c ? objectifs.map(([t, fait], i) => texte([416, 502 + i * 58, 300, 36], t, 24, 'color:#2a1722;justify-content:start') + (fait ? '' : terne(nom, [370, 502 + i * 58, 40, 38], 'none'))).join('') : ''}${zone('q-re', z.reprendre, 'Reprendre', 'v')}${zone('q-rec', z.recommencer, 'Recommencer', 'j')}${zone('q-acc', z.accueil, 'Quitter', 'r')}${zone('q-son', z.son, 'Son', 'rondz ' + (sauve.son ? '' : 'coupe'))}${zone('q-mus', z.musique, 'Musique', 'rondz ' + (sauve.musique ? '' : 'coupe'))}${z.par ? zone('q-par', z.par, 'Paramètres') : ''}`, 'pause'), '');
  lier('#q-re', fermer, voile); lier('#q-rec', encore, voile); lier('#q-acc', () => aller({ ecran: c ? quitter : 'accueil' }), voile); lier('#q-son', b => couperSon(b, 'son'), voile); lier('#q-mus', b => couperSon(b, 'musique'), voile); lier('#q-par', () => aller({ ecran: 'parametres', de: etat }), voile);
}
function ecranAttrape({ faits, total, temps, coeurs: vies, score, raison, re, retour, pause, film }) {
  const z = Z('attrape'), st = sauve.style, q = Math.round(faits / total * 100), P = 'color:#4a2c1a;justify-content:start';
  plein(ecran(dessin('attrape'), `${st === 'a' ? texte([536, 886, 76, 38], q + '%', 32, 'background:#17656f;color:#ffb43a') + texte([246, 936, 354, 22], `<i style="width:${q}%"></i>`, 10, '', 'barrev') + texte([364, 1002, 96, 34], minutes(temps), 32, 'background:#17656f;color:#ffb43a') : st === 'b' ? texte([270, 961, 310, 26], `<i style="width:${q}%"></i>`, 10, '', 'barrev') + zone('p-son', z.son, 'Son', sauve.son ? '' : 'coupe') + zone('p-retour', z.retour, 'Retour') + zone('p-pause', z.pause, 'Pause') : texte([230, 1002, 320, 40], `RUMEURS : ${faits}/${total}`, 35, P) + texte([382, 1054, 180, 40], nb(score) + ' pts', 35, P) + texte([384, 1104, 120, 40], minutes(temps), 35, P)}
  <div class="retouche" style="${place(st === 'c' ? [584, 1040, 170, 60] : [270, 400, 228, 64])}">${coeurs(vies)}</div>${raison ? texte([134, st === 'a' ? 1084 : st === 'b' ? 1050 : 1168, 500, 30], raison, 21, 'color:#fff') : ''}${zone('p-re', z.reessayer, 'Réessayer', 'j')}${zone('p-acc', z.accueil, 'Accueil', 'b')}`), 'pris');
  if (film) seance(tampon); else tampon();
  lier('#p-re', re, voile); lier('#p-acc', () => aller({ ecran: 'accueil' }), voile); lier('#p-retour', () => aller({ ecran: retour }), voile); lier('#p-pause', () => { const mort = !!raison; re(); if (!mort) pause(); }, voile); lier('#p-son', b => couperSon(b, 'son'), voile);
}
const CALME = matchMedia('(prefers-reduced-motion:reduce)').matches;
function seance(apres) { // la vidéo de Barack : le projecteur rouge, puis l'écran « attrapé ». Un toucher la passe.
  if (CALME) return apres(); const f = document.createElement('div'); f.className = 'film'; f.innerHTML = '<div class="cadre"><img src="img/film_debut.webp" alt=""><video src="video/attrape.mp4" muted playsinline preload="auto"></video></div><small>Toucher pour passer</small>'; const v = $('video', f); let vu = false; v.ontimeupdate = () => { if (v.currentTime > 0) v.classList.add('joue'); }; // avant, Android dessine son gros triangle gris
  const fin = () => { if (vu) return; vu = true; v.pause(); const la = f.isConnected; f.remove(); if (la) apres(); }; v.muted = true; v.onended = v.onerror = f.onclick = fin; setTimeout(fin, 3200); voile.append(f);
  v.play()?.catch(fin);
}
function tampon() { const e = $('.toile', voile); if (e && !CALME) e.classList.add('arrive'); } // l'affiche arrive de tout près
function etincelles(toile, coffres, feux) { // feux d'artifice, confettis étoilés et pièces qui sautent du coffre
  if (CALME) return; const c = document.createElement('canvas'), x = c.getContext('2d'); c.className = 'etincelles'; c.width = 384; c.height = 688; toile.append(c); const P = [], COUL = ['#ffd23a', '#58b4ee', '#7be04c', '#ff7a5c', '#d77bff', '#fff3b0'], H = Math.random; let der = 0, t = 0, feu = .1, or = .7, vus = 0;
  const jet = (a, b, n, v, genre, coul) => { for (let i = 0; i < n; i++) { const u = genre === 'piece' ? -Math.PI / 2 + (H() - .5) * 1.5 : H() * 6.283, w = v * (genre === 'feu' ? .85 + H() * .15 : .4 + H() * .6); P.push({ x: a / 2, y: b / 2, vx: Math.cos(u) * w, vy: Math.sin(u) * w, genre, coul: coul || COUL[H() * 6 | 0], vie: 0, dure: genre === 'feu' ? 1.1 + H() * .4 : 1.5 + H() * .6, r: H() * 6 }); } };
  requestAnimationFrame(function tic(m) {
    if (!c.isConnected) return; const dt = Math.min(.05, (m - der) / 1000 || 0); der = m; t += dt; x.clearRect(0, 0, 384, 688);
    if (feux && t > feu) { feu = t + (vus++ < 7 ? .45 : 1.6); if (vus % 3 === 1 && vus < 9) joue('feu', .5, .9 + H() * .3); jet(...[[110, 420], [650, 430], [640, 640], [130, 620], [90, 300], [690, 300]][vus % 6].map(v => v + (H() - .5) * 60), 40, 170, 'feu', COUL[H() * 5 | 0]); }
    if (feux && t > or && or < 3) { or += .75; jet(...coffres[0], 13, 330, 'piece', '#ffc21a'); [0, .09, .2].forEach((d, i) => joue('piece', .6, 1 - i * .08, d)); }
    for (let i = P.length; i--;) { const p = P[i], f = p.genre === 'feu'; p.vie += dt; if (p.vie > p.dure) { P.splice(i, 1); continue; } p.vy += (f ? 45 : 380) * dt; if (f) { p.vx *= .97; p.vy *= .97; } p.x += p.vx * dt; p.y += p.vy * dt; const a = 1 - p.vie / p.dure; x.globalAlpha = Math.min(1, a * 1.6);
      if (f) { x.strokeStyle = p.coul; x.lineWidth = 2.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * .09, p.y - p.vy * .09); x.stroke(); }
      else if (p.genre === 'piece') { x.fillStyle = p.coul; x.strokeStyle = '#7a4300'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(p.x, p.y, 7 * Math.abs(Math.cos(p.vie * 9 + p.r)) + 1.5, 7, 0, 0, 7); x.fill(); x.stroke(); }
      else { x.save(); x.translate(p.x, p.y); x.rotate(p.r + p.vie * 7); x.fillStyle = p.coul; x.fillRect(-4, -2.5, 8, 5); x.restore(); } }
    x.globalAlpha = 1; if (feux || P.length) requestAnimationFrame(tic); else c.remove();
  });
}
function ecranVictoire({ n, titre, suite, dire, fin }) {
  const z = Z('victoire'), nom = dessin('victoire'), [p, t] = etat.gain, st = sauve.style;
  plein(ecran(nom, `${z.etoiles.map((b, i) => i < n ? (CALME ? '' : terne(nom, b, FORME_ETOILE).replace('class="terne" style="', `class="terne part" style="animation-delay:${.35 + i * .4}s;`) + terne(nom, b, FORME_ETOILE).replace('class="terne" style="', `class="saute-etoile" style="animation-delay:${.35 + i * .4}s;`)) : terne(nom, b, FORME_ETOILE)).join('')}${st === 'a' ? texte([432, 840, 106, 44], '+' + p, 38, 'background:#07434a;color:#ffe9a8') + texte([440, 903, 88, 44], '+' + t, 38, 'background:#083f46;color:#ffe9a8') : st === 'b' ? texte([190, 116, 390, 46], titre, titre.length > 18 ? 28 : 34, 'background:#0a5a63;color:#fdf0d2') + texte([155, 964, 292, 82], `+${p}<small> pièces</small>`, 58, 'background:#fbeecb;color:#d9232e') : texte([116, 440, 0, 0], '', 1) + texte([122, 1040, 160, 58], `+${p}`, 44, 'color:#ffe36b', 'contour') + texte([110, 1134, 360, 40], titre, 28, '', 'contour')}
  ${zone('v-suite', z.suivant, 'Continuer', 'r')}${z.accueil ? zone('v-acc', z.accueil, 'Accueil') : ''}${z.partager ? zone('v-pub', z.partager, 'Partager') : ''}${z.croix ? zone('v-croix', z.croix, 'Fermer') + zone('v-par', [630, 96, 66, 64], 'Paramètres') : ''}`, 'victoire'), '');
  for (let i = 0; i < n; i++) { tinte([7, 12, 16][i], .9, .4 + i * .4); tinte([12, 16, 19][i], .7, .48 + i * .4); }
  devant(3.6); joue('bravos', .7, 1, .5 + n * .4);
  etincelles($('.toile', voile), [{ a: [518, 740], b: [545, 960], c: [592, 1010] }[st]], true);
  lier('#v-suite', () => aller(suite), voile); lier('#v-acc', () => aller({ ecran: 'accueil' }), voile); lier('#v-croix', () => aller({ ecran: fin }), voile); lier('#v-pub', dire, voile); lier('#v-par', () => aller({ ecran: 'parametres' }), voile);
}

/* ---------- Enquêtes : trouve le Kpakpato ! ---------- */
const enqOuverte = i => !i || !!sauve.enquetes[ENQUETES[i - 1].id];
const portrait = (S, [x, y, r]) => `<i class="portrait" style="background-image:url(img/${S.img}.webp);background-size:${76800 / (r * 2)}% ${137600 / (r * 2)}%;background-position:${(x - r) / (768 - 2 * r) * 100}% ${(y - r) / (1376 - 2 * r) * 100}%"></i>`;
function enquetes() {
  const e = Object.values(sauve.enquetes).reduce((a, b) => a + b, 0);
  appli.innerHTML = `<section class="page"><div class="barre"><button class="rond" id="ret" aria-label="Retour">${I.retour}</button><h2 class="or">ENQUÊTES</h2>${compteur(I.etoile(1), `${e}/${ENQUETES.length * 3}`)}</div><div class="album dossiers"><p class="titre">Trouve le Kpakpato !</p>${ENQUETES.map((q, i) => { const o = enqOuverte(i), n = sauve.enquetes[q.id] || 0, S = SCENES[q.lieu]; return `<button class="dossier" data-i="${i}" ${o ? '' : 'disabled'}><i style="background-image:url(img/${S.img}.webp)"></i><b>${i + 1}. ${S.nom}</b><span>${o ? '« ' + q.rumeur + ' »' : '? ? ?'}</span><small>${o ? [1, 2, 3].map(k => I.etoile(k <= n)).join('') : I.cadenas}</small></button>`; }).join('')}</div></section>`;
  lier('#ret', () => aller({ ecran: 'accueil' })); lier('.dossier', b => aller({ ecran: 'enquete', n: +b.dataset.i }));
}
function enquete() {
  const E = ENQUETES[etat.n], S = SCENES[E.lieu], { z, gens } = S, D = temoignages(E), DUREE = 120;
  Object.assign(etat, { coeurs: 3, reste: DUREE, dits: [], indices: 0, faux: [], accuse: false, lu: false, ...etat });
  const encore = () => aller({ ecran: 'enquete', n: etat.n }), score = () => Math.max(0, 1000 - etat.dits.length * 50 - etat.indices * 100 - etat.faux.length * 200 + Math.round(etat.reste) * 5);
  const V = E.lieu === 'village', sous = (b, t, y = 1346) => texte([b[0] - 20, y, b[2] + 40, 26], t, 21, '', 'contour');
  appli.innerHTML = ecran(S.img, `${z.ternes ? z.ternes.map((b, i) => `<div class="vie" data-i="${i}">${terne(S.img, b, 'none')}</div>`).join('') : `<div class="retouche vies" style="${place(z.coeurs)}"></div>`}${z.jauge ? texte(z.jauge, '<i></i>', 10, '', 'jaugee') : ''}<div class="retouche" id="tps" style="${place(z.temps)};font-size:${(E.lieu === 'village' ? 28 : 30) / 7.68}cqw"></div>${z.score ? `<div class="retouche contour" id="sco" style="${place(z.score)};font-size:${25 / 7.68}cqw"></div>` + texte([382, 1314, 112, 46], 'PARC', 38, 'color:#ffe36b', 'contour') : ''}
  ${gens.map((q, i) => `<button class="suspect" data-i="${i}" aria-label="${q.nom}" style="${place(q.corps)}"></button>`).join('')}<div id="dits"></div>
  ${zone('e-ind', z.indice, 'Indice')}${zone('e-par', z.parler, 'Interroger')}${zone('e-acc', z.accuser, 'Accuser')}${z.pause ? zone('e-pau', z.pause, 'Pause') : ''}${z.menu ? zone('e-men', z.menu, 'Aide') : ''}${z.retour ? zone('e-ret', z.retour, 'Retour') : ''}${V ? sous(z.accuser, 'ACCUSER') + sous(z.parler, 'INTERROGER') + texte([650, 1212, 100, 26], 'INDICE', 23, '', 'contour') : ''}<div id="temoin" style="${place(S.panneau)}" hidden role="status"></div>`, 'enquete');
  const sec = $('.enquete'), tem = $('#temoin'), phrase = ([, k, v]) => `La personne qui a parlé ${TRAITS[k][v ? 0 : 1]}.`;
  function parole(html, s) { tem.hidden = false; tem.className = ''; void tem.offsetWidth; tem.className = 'saute'; tem.innerHTML = `${s ? portrait(S, s.visage) : `<i class="portrait">${I.aide}</i>`}<p>${html}</p>`; }
  function maj() {
    sec.classList.toggle('accuse', etat.accuse); $('#e-acc').classList.toggle('actif', etat.accuse); $('#e-par').classList.toggle('actif', !etat.accuse); $('#e-ind').classList.toggle('coupe2', etat.indices >= 2);
    $$('.vie').forEach((e, i) => e.hidden = i < etat.coeurs); const v = $('.vies'); if (v) v.innerHTML = coeurs(etat.coeurs);
    $('#dits').innerHTML = [...new Set([...etat.dits, ...etat.faux])].map(i => { const [x, y, r] = gens[i].visage, [, k, b] = D.dits[i], f = etat.faux.includes(i), w = TRAITS[k][b ? 2 : 3].length * 11.5 + 20; return f ? texte([x - r, y - r, r * 2, r * 2], '✗', r * 2.2, 'color:#e0332c', 'contour') : texte([Math.max(2, Math.min(766 - w, x - w / 2)), y - r - 36 - (gens[i].haut || 0), w, 32], TRAITS[k][b ? 2 : 3], 22, '', 'dit'); }).join('');
  }
  function interroger(i) { if (!etat.dits.includes(i)) etat.dits.push(i); const q = gens[i]; tinte(i * 2 - 5, .7); tinte(i * 2 - 1, .6, .1); parole(`<b>${q.nom}</b> ${VOIX[q.nom]} <u>${phrase(D.dits[i])}</u>`, q); maj(); }
  function accuser(i) {
    const q = gens[i]; etat.accuse = false;
    if (i === E.c) { etat.trouve = true; maj(); return trouve(); }
    if (!etat.faux.includes(i)) { etat.faux.push(i); etat.coeurs--; } joue('non'); vibre(120); parole(`<b>${q.nom}</b> Moi ? Jamais ! J’ai dit la vérité, <u>cherche encore.</u>`, q); maj(); if (etat.coeurs <= 0) perdu('Plus de cœurs : l’enquête recommence.');
  }
  function perdu(raison) { ecranAttrape({ faits: etat.dits.length, total: gens.length, temps: DUREE - etat.reste, coeurs: etat.coeurs, score: 0, raison, re: encore, retour: 'enquetes', film: true }); }
  function trouve() {
    const n = Math.max(1, 3 - etat.faux.length - (etat.indices ? 1 : 0)), q = gens[E.c], suite = etat.n + 1 < ENQUETES.length; gagner('enquetes', E.id, n); devant(1.8); joue('bravo'); joue('rires', .8, 1.1, .9); fete(); voile.className = ''; voile.hidden = false;
    voile.innerHTML = `<div class="panneau bravo" role="dialog" aria-label="Trouvé"><div class="etoiles">${[1, 2, 3].map(i => I.etoile(i <= n)).join('')}</div><h2>TROUVÉ !</h2>${portrait(S, q.visage)}<p class="texte">${q.nom} a menti. La rumeur vient de là :</p><p class="aveu">« ${E.rumeur} »</p><p class="fin">${q.nom} : « ${E.aveu} »</p><nav><button class="r">MES RÉCOMPENSES</button><button class="j">REJOUER</button><button>PARTAGER</button></nav></div>`;
    const [a, b, c] = $$('nav button', voile), dire = () => partager(`${E.rumeur} C’est ${q.nom} qui me l’a dit ! (Kpakpato !, le jeu des rumeurs)`); b.onclick = () => { clac(); encore(); }; c.onclick = () => { clac(); dire(); };
    a.onclick = () => { clac(); ecranVictoire({ n, titre: `ENQUÊTE ${etat.n + 1} RÉUSSIE !`, suite: suite ? { ecran: 'enquete', n: etat.n + 1 } : { ecran: 'enquetes' }, dire, fin: 'enquetes' }); };
  }
  function intro() {
    feuille('QUI A DIT ÇA ?', `<p class="aveu">« ${E.rumeur} »</p>Interroge les gens. Ils décrivent celui ou celle qui a lancé la rumeur.<br><br><b class="rang">Tout le monde dit la vérité, sauf le coupable.</b><br>Trouve qui ment, puis touche ACCUSER et la bonne personne.<br><br>Celui qui brille en rouge a l’air louche, mais ce n’est peut-être pas lui !`);
    $('.feuille>.r').textContent = 'COMMENCER'; etat.lu = true;
  }
  lier('.suspect', b => { if (etat.trouve) return; (etat.accuse ? accuser : interroger)(+b.dataset.i); });
  lier('#e-par', () => { etat.accuse = false; maj(); parole('Touche quelqu’un pour l’interroger.'); }); lier('#e-acc', () => { etat.accuse = !etat.accuse; maj(); parole(etat.accuse ? '<u>Qui a menti ?</u> Touche la personne que tu accuses.' : 'Touche quelqu’un pour l’interroger.'); });
  lier('#e-ind', () => { if (etat.indices < 2) etat.indices++; parole('<b>Indice sûr</b> ' + D.indices.slice(0, etat.indices).map(phrase).join(' ')); maj(); });
  lier('#e-pau', () => ecranPause({ objectifs: [['Trouver le Kpakpato', false], [`Interroger (${etat.dits.length}/${gens.length})`, etat.dits.length === gens.length]], encore, quitter: 'enquetes' })); lier('#e-men', intro); lier('#e-ret', () => aller({ ecran: 'enquetes' }));
  maj(); let der = 0;
  boucle = requestAnimationFrame(function tic(m) {
    boucle = requestAnimationFrame(tic); const dt = Math.min(.05, (m - der) / 1000 || 0); der = m; if (voile.hidden && !etat.trouve) etat.reste = Math.max(0, etat.reste - dt);
    $('#tps').textContent = minutes(Math.ceil(etat.reste)); const sc = $('#sco'), j = $('.jaugee i'); if (sc) sc.textContent = nb(score()); if (j) j.style.width = 100 - etat.reste / DUREE * 100 + '%'; if (!etat.reste && voile.hidden) perdu('Trop tard : la rumeur a fait le tour du quartier !');
  });
  if (etat.trouve) trouve(); else if (!etat.lu) intro();
}

/* ---------- Partie ---------- */
// On touche un voisin : la rumeur y va toute seule. Les yeux du surveillant tournent ; il ne faut pas passer dans le rond de lumière, là où ils se posent.
const OEIL = `<svg viewBox="-46 -30 92 60">${[-21, 21].map(x => `<g transform="translate(${x})"><ellipse rx="20" ry="24" fill="#fff" stroke="#2a1722" stroke-width="4.500"/><g class="pupille"><circle r="9.500" fill="#2a1722"/><circle cx="3" cy="-3.500" r="3" fill="#fff"/></g></g>`).join('')}</svg>`;
const beau = t => t.replace(/ ([?!:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); // la ponctuation ne passe pas seule à la ligne
const souligner = (t, avant) => { const a = avant.toLowerCase().match(/[^\s,.!]+/g) || []; return beau(avant ? t.replace(/[^\s,.!]+/g, m => a.includes(m.toLowerCase()) ? m : `<em>${m}</em>`).replace(/<\/em> <em>/g, ' ') : t); }; // les mots qui viennent de changer
const GENRE = { e: '<b class="g">×10</b>', m: '<b class="g">?!</b>', a: ic('<path d="M12 21C4 15 2 11 2 7.500A5 5 0 0 1 12 6a5 5 0 0 1 10 1.500C22 11 20 15 12 21z" fill="#fff" stroke="#2a1722" stroke-width="1.800"/>'), p: ic('<path d="M4 21V11a8 8 0 0 1 16 0v10l-3-2-2.500 2L12 19l-2.500 2L7 19z" fill="#fff" stroke="#2a1722" stroke-width="1.800"/><circle cx="9" cy="11" r="1.700" fill="#2a1722"/><circle cx="15" cy="11" r="1.700" fill="#2a1722"/>') };
const nomDe = s => s.nom || (GENS[s[0]] || [])[2] || '';
function partie() {
  const niv = NIVEAUX[etat.n], D = DEFORME[niv.id], besoin = D ? 3 : niv.amis.length, genre = i => D.gens[niv.amis[i].nom][0], passes = () => etat.sus.map(genre), dites = k => D ? phrase(D, passes().slice(0, k ?? 9)) : niv.rumeur[etat.sus.length], n = preparer(niv), { L, H } = n, nuit = niv.nuit, tous = [niv.depart, ...niv.amis], tetes = tous.map(visage), buts = tous.map(butDe), passants = niv.o || [], present = [...tous.map(s => s[0]), ...niv.v.map(v => v.s[0]), ...passants.map(o => o.s[0])], heros = present.includes(sauve.heros) ? niv.heros || 'garcon' : sauve.heros, ciseaux = niv.ciseaux || [], regards = niv.v.map((_, i) => veille(etat.n, i, tous.length));
  Object.assign(etat, { sus: [], coeurs: 3, prises: 0, aides: { amp: 1, obs: 1, cac: 1 }, ...etat }); // sus = voisins prévenus, dans l'ordre
  const boite = (s, c = '', d = '', dans = '') => { const [x, y, l, h] = cadre(s); return `<div class="perso ${c}" ${d} style="left:${x / L * 100}%;top:${y / H * 100}%;width:${l / L * 100}%;height:${h / H * 100}%;z-index:${Math.round(s[2])}">${dans || img(s[0])}</div>`; };
  const marcheur = (p, t = {}) => { const [y, x] = JAMBES[p].map(v => v * 100); const v = habit(p, t); return `<i class="ombre"></i>${img(v, `class="jambe" style="clip-path:inset(${y - 5}% ${100 - x}% 0 0)"`)}${img(v, `class="jambe" style="clip-path:inset(${y - 5}% 0 0 ${x}%)"`)}${img(v, `class="corps" style="clip-path:inset(0 0 ${100 - y}% 0)"`)}<div class="corps habille">${t.tete || t.visage || t.objet ? accessoires(p, t) : ''}</div>`; };
  const echelle = ([x, y, h]) => boite(['echelle', x, y, h]).replace(/z-index:\d+/, 'z-index:1');
  appli.innerHTML = `<section class="colonne"><div class="hud"><button class="rond" id="ret" aria-label="Retour aux niveaux">${I.retour}</button><div class="bulle"><span role="status"></span>${coeurs(etat.coeurs)}<div class="jauge"><i></i><b></b></div></div><button class="rond j" id="pau" aria-label="Pause">${I.pause}</button></div>
  <div class="partie"><div class="scene"><div class="monde">${img(n.img, 'class="fond"')}${(niv.echelles || []).map(echelle).join('')}${niv.m.map(s => boite(s)).join('')}${tous.map((s, i) => s.visage ? '' : boite(s, 'ami', `data-i="${i}"`)).join('')}${niv.v.map((v, i) => v.yeux ? '' : boite(v.s, 'vic', `data-i="${i}"`, v.type === 'ronde' && JAMBES[v.s[0]] ? marcheur(v.s[0]) : '')).join('')}${passants.map((o, i) => boite(o.s, 'passant', `data-i="${i}"`)).join('')}${n.souffle ? '<div class="heros"></div>' : boite([heros, 0, 0, n.hh], 'heros', '', marcheur(heros, heros === sauve.heros ? sauve.tenue : {}))}</div><canvas></canvas><div class="monde dessus"><div id="badges"></div>${niv.v.map(() => `<div class="oeil">${OEIL}</div>`).join('')}${BRUIT}</div><div id="alerte" hidden></div><div class="halo"></div></div>
  <div class="cases" hidden><figure class="case garde"><div></div><figcaption>Surveille…</figcaption></figure><figure class="case qui"><div></div><figcaption></figcaption></figure></div></div><nav class="pouvoirs">${[['amp', 'megaphone', 'Mégaphone : détourner les regards'], ['obs', 'observer', 'Observer : tout ralentit'], ['cac', 'cacher', 'Se cacher']].map(([k, p, t]) => `<button id="${k}" aria-label="${t}">${img('pouvoir_' + p)}</button>`).join('')}</nav></section>`;
  $('.dessus').insertAdjacentHTML('beforeend', img('haie', 'id="touffe" hidden')); const touffe = $('#touffe');
  const aire = $('.partie'), sc = $('.scene'), cases = $('.cases'), mondes = $$('.monde'), cv = $('.scene>canvas'), cx = cv.getContext('2d'), bruit = $('#bruit'), alerte = $('#alerte'), eh = $('.heros'), vics = niv.v.map((_, i) => $(`.vic[data-i="${i}"]`)), eps = $$('.passant'), yeux = $$('.oeil');
  const ombre = document.createElement('canvas'), ox = ombre.getContext('2d');
  let vu = -1, t = etat.t || 0, temps = etat.temps || 0, der = 0, r = etat.r || debutDe(tous[0]), abri = etat.abri || r, mou = null, fige = 0, distrait = 0, lent = 0, cache = 0, fini = false, envol = false, cible = null, route = null, murmure = 0, marche = 0, bouge = 0, tourne = 1, ech = 1, VW = L, VH = H, cam = null, vise = '', gros = 1;
  const mesures = tous.map(s => mesure(s, n)), cous = tous.map(s => nouer(s, n)), oreilles = mesures.map(([x, y, d]) => [Math.max(34, Math.min(L - 34, x + d * .95)), Math.max(34, y + d * .05)]);
  const taille = d => Math.max(38, Math.min(n.hh > 200 ? 50 : 58, d * .8)) * gros; // les petits signes restent lisibles sur un petit écran
  etat.noeuds ||= [cous[0]]; etat.foyer ||= buts[0]; etat.enfiles ||= 0; let bout = etat.noeuds.at(-1), chute = null; // noeuds = là où le fil est déjà attaché
  const anneau = () => { const a = (niv.anneaux || [])[etat.enfiles]; return a && a.k === etat.sus.length ? a : null; };
  function dit(texte, duree = 2200) { $('.conseil')?.remove(); const e = document.createElement('div'); e.className = 'conseil'; e.textContent = texte; aire.append(e); if (duree) setTimeout(() => e.remove(), duree); }
  const lieux = buts.map(([x, y]) => [x, y - (n.souffle ? 50 : n.hh * .5)]), ronds = lieux.map(([x, y], i) => Math.min(n.souffle ? Math.max(92, mesures[i][2] * 1.7) : 125, ...lieux.filter((_, j) => j !== i).map(p => Math.max(58, Math.hypot(p[0] - x, p[1] - y) * .62)))); // là où les yeux se posent, et la taille du rond
  // Les têtes et le corps de ceux qui sont dessinés dans l'image bougent un peu ; ceux qui savent rient.
  const points = n.souffle ? [...mesures.map(([x, y, d], i) => ({ x, y: y + d, r: d * 1.7, dx: d * .03, dy: -d * .06, w: 1.6 + i * .23, p: i * 1.3, saut: 1 })), ...niv.v.map((v, i) => pose(v, 0)).map((p, i) => ({ x: p.x, y: p.y, r: Math.max(40, p.e * 3), dx: 0, dy: 0, w: 1.4, p: i }))] : [];
  if (n.souffle) vie = vivant($('.monde .fond'), L, H, points);
  function caler() { // toute l'image est visible ; la place qui reste montre de près celui qui écoute et celui qui surveille
    const l = aire.clientWidth, h = aire.clientHeight, d = Math.min(devicePixelRatio || 1, 2); ech = L < H && l > h * 1.2 ? Math.min(l, h * .72) / L : Math.min(l / L, h / H); const w = Math.floor(Math.min(l, L * ech)), g = Math.floor(Math.min(h, H * ech)), bas = h - g, cote = l - w; VW = w / ech; VH = g / ech; gros = Math.max(1, .56 / ech); cam = null;
    sc.style.width = w + 'px'; sc.style.height = g + 'px'; cv.width = w * d; cv.height = g * d; ombre.width = Math.ceil(VW / 2); ombre.height = Math.ceil(VH / 2); mondes.forEach(m => { m.style.width = L * ech + 'px'; m.style.height = H * ech + 'px'; }); vise = '';
    cases.hidden = bas < 110 && cote < 120; aire.classList.toggle('cote', bas < 110); cases.style.width = bas < 110 ? Math.min(cote - 8, 300) + 'px' : ''; cases.style.height = bas < 110 ? Math.min(g, 620) + 'px' : Math.min(bas - 8, 380) + 'px'; dire();
  }
  function portrait(e, s, p) { // un visage vu de près, pris dans l'image de Barack ; p = [x, y, demi-hauteur de la tête]
    const seul = !s.visage && !s.yeux, b = $('div', e); let im = n.img, lg = L, [x, y, d] = p; if (seul) { const [a, o, l, h] = cadre(s); im = s[0]; lg = l; x -= a; y -= o; }
    const k = 27 / d; b.innerHTML = img(im, `style="width:${lg * k}cqh;left:calc(50cqw - ${x * k}cqh);top:calc(52cqh - ${y * k}cqh)"`);
  }
  function dire(saut) {
    const b = $('.bulle'); $('span', b).innerHTML = D ? souligner(dites(), etat.sus.length ? dites(etat.sus.length - 1) : dites()) : dites(); $('.coeurs', b).outerHTML = coeurs(etat.coeurs); if (saut) { b.classList.remove('saute'); void b.offsetWidth; b.classList.add('saute'); }
    $$('.ami').forEach(a => a.classList.toggle('su', a.dataset.i === '0' || etat.sus.includes(a.dataset.i - 1)));
    points.slice(0, tous.length).forEach((p, i) => { const su = !i || etat.sus.includes(i - 1), d = mesures[i][2]; p.dy = -d * (su ? .16 : .06); p.w = su ? 5 + i * .3 : 1.6 + i * .23; });
    $('#badges').innerHTML = niv.amis.map((a, i) => { const su = etat.sus.includes(i), p = oreilles[i + 1]; return `<div class="badge ${D ? 'g' + genre(i) : ''} ${su ? 'ok' : i === cible ? 'vise' : ''}" style="width:${taille(mesures[i + 1][2]) / L * 100}%;left:${p[0] / L * 100}%;top:${p[1] / H * 100}%">${su ? I.ok : D ? GENRE[genre(i)] : I.oreille}</div>`; }).join('');
    for (const k of ['amp', 'obs', 'cac']) $('#' + k).disabled = !etat.aides[k]; const q = Math.round(etat.sus.length / besoin * 100); $('.jauge i').style.width = q + '%'; $('.jauge b').textContent = `RUMEUR : ${q} %`;
  }
  function surveiller(ps) { // où va chaque regard ; les pupilles tournent vers lui ; en gros plan, celui qui surveille et celui qu'il regarde
    const L_ = regards.map((f, i) => { const { de, vers, k } = f(t), m = (a, b) => a + (b - a) * k; return { i, vers, k, x: m(lieux[de][0], lieux[vers][0]), y: m(lieux[de][1], lieux[vers][1]), r: m(ronds[de], ronds[vers]) }; });
    yeux.forEach((o, i) => { const p = ps[i], z = 92 * gros, q = L_[i], haut = vics[i] ? p.py - niv.v[i].s[3] - z * .2 : p.y - Math.max(46, p.e * 3.4) - z * .3, x = Math.max(z / 2, Math.min(L - z / 2, p.x)), y = Math.max(z * .33 + 4, haut), a = Math.atan2(q.y - y, q.x - x); o.style.width = z / L * 100 + '%'; o.style.left = x / L * 100 + '%'; o.style.top = y / H * 100 + '%'; $$('.pupille', o).forEach(e => e.setAttribute('transform', distrait ? `translate(0 -11)` : `translate(${Math.cos(a) * 8.5} ${Math.sin(a) * 11.5})`)); });
    const vus = distrait ? [] : L_.filter(q => q.k > .5).map(q => q.vers), c = distrait + '|' + vus; $$('.badge').forEach((b, i) => b.classList.toggle('attend', vus.includes(i + 1) && !b.classList.contains('ok')));
    const q = L_.find(q => q.k > .5 && !vise.split(',').includes(q.i + ':' + q.vers)); if (q) { const premier = !vise; vise = L_.map(q => q.i + ':' + (q.k > .5 ? q.vers : '')).join(','); if (!cases.hidden) montrer(q, ps[q.i]); else if (premier) vise = ''; }
    return L_;
  }
  function montrer(q, p) {
    const v = niv.v[q.i], s = tous[q.vers], [x, y, d] = mesures[q.vers]; portrait($('.qui'), s, [x, y + d, d]); $('.qui figcaption').textContent = nomDe(s) + (D && q.vers ? ' ' + GENRES[genre(q.vers - 1)][0] : '');
    if (!vics[q.i]) portrait($('.garde'), v, [p.x, p.y, Math.max(26, p.e * 2.3)]); else { const w = [v.s[0], p.px, p.py, v.s[3]], [a, b, l, h] = cadre(w), f = GENS[v.s[0]]; portrait($('.garde'), w, [a + l * f[0], b + h * f[1], h * .2]); }
  }
  function fil() { // un fil de laine noué de bouche en bouche, qui pend un peu
    const { noeuds } = etat, c = new Path2D(), a = anneau(), F = Math.min(2, gros);
    const laine = c => { for (const [q, l] of [['#4a0f1c', 10], ['#e0344a', 6.5], ['#ff97a0', 1.8]]) { cx.strokeStyle = q; cx.lineWidth = l * F; cx.stroke(c); } };
    const demi = (o, devant) => { cx.save(); cx.translate(o.x, o.y); if (o === a) { const z = 1 + Math.sin(performance.now() / 260) * .07; cx.scale(z, z); } for (const [q, l] of [['#4a2a08', 17], [o === a ? '#ffc21a' : '#c98f1c', 10], ['#fff0a8', 2.5]]) { cx.beginPath(); cx.ellipse(0, 0, 25, 46, 0, devant ? -Math.PI / 2 : Math.PI / 2, devant ? Math.PI / 2 : Math.PI * 1.5); cx.strokeStyle = q; cx.lineWidth = l; cx.stroke(); } cx.restore(); };
    cx.lineCap = 'butt'; (niv.anneaux || []).forEach(o => demi(o, false)); cx.lineCap = cx.lineJoin = 'round';
    noeuds.slice(1).forEach((q, i) => { const p = noeuds[i], [x, y] = creux(p, q); c.moveTo(...p); c.quadraticCurveTo(x + Math.sin(performance.now() / 600 + i) * 5, y, ...q); });
    const p = noeuds.at(-1), but = creux(p, bout); mou = mou ? mou.map((v, i) => i < 2 ? v + mou[i + 2] : v * .72 + (but[i % 2] - mou[i % 2]) * .14) : [...but, 0, 0]; // le milieu suit avec un peu de retard
    if (!fini) { c.moveTo(...p); c.quadraticCurveTo(mou[0], mou[1], ...bout); }
    laine(c);
    if (chute) { chute.t += 1 / 60; const f = chute.t * chute.t * 900, o = new Path2D(), { p, q, m } = chute; o.moveTo(p[0], p[1]); o.quadraticCurveTo(p[0] + 10, p[1] + f * .4, p[0] + 6, p[1] + Math.min(150, f)); o.moveTo(m[0], m[1] + f); o.quadraticCurveTo((m[0] + q[0]) / 2, m[1] + f + 40, q[0], q[1] + f); cx.globalAlpha = Math.max(0, 1 - chute.t / .8); laine(o); cx.globalAlpha = 1; if (chute.t > .8) chute = null; }
    for (const [x, y] of noeuds) { if ((niv.anneaux || []).some(o => o.x === x && o.y === y)) continue; cx.beginPath(); cx.arc(x, y, 8 * F, 0, 7); cx.fillStyle = '#e0344a'; cx.fill(); cx.strokeStyle = '#4a0f1c'; cx.lineWidth = 3 * F; cx.stroke(); }
    cx.lineCap = 'butt'; (niv.anneaux || []).forEach(o => demi(o, true)); cx.lineCap = 'round';
  }
  function couteaux() { // les ciseaux s'ouvrent et se ferment en montant et en descendant
    for (const c of ciseaux) {
      const [x, y] = lame(c, t), o = .28 + Math.sin(t * 7) * .2, z = 1.25 * Math.min(1.5, gros); cx.save(); cx.setLineDash([]); cx.translate(x, y); cx.scale(z, z); cx.lineJoin = 'round';
      for (const s of [-1, 1]) { cx.save(); cx.scale(1, s); cx.rotate(o); cx.beginPath(); cx.moveTo(-54, 0); cx.quadraticCurveTo(-24, -13, 8, -7); cx.lineTo(8, 5); cx.closePath(); cx.fillStyle = s > 0 ? '#dfe8ee' : '#b9c7d1'; cx.fill(); cx.strokeStyle = '#2a1722'; cx.lineWidth = 4; cx.stroke(); cx.beginPath(); cx.ellipse(30, 7, 20, 12, .25, 0, 7); cx.strokeStyle = '#2a1722'; cx.lineWidth = 14; cx.stroke(); cx.strokeStyle = '#1fa3b5'; cx.lineWidth = 7; cx.stroke(); cx.restore(); }
      cx.beginPath(); cx.arc(2, 0, 5, 0, 7); cx.fillStyle = '#ffc21a'; cx.fill(); cx.strokeStyle = '#2a1722'; cx.lineWidth = 3; cx.stroke(); cx.restore();
    }
  }
  function peindre(ps, L_) {
    const k = cv.width / VW; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    if (nuit) { // la nuit : tout est sombre, sauf autour des gens
      ox.setTransform(.5, 0, 0, .5, -cam[0] / 2, -cam[1] / 2); ox.globalCompositeOperation = 'source-over'; ox.clearRect(cam[0], cam[1], VW + 4, VH + 4); ox.fillStyle = '#0b1036a0'; ox.fillRect(cam[0], cam[1], VW + 4, VH + 4); ox.globalCompositeOperation = 'destination-out';
      for (const [x, y, q] of [...(distrait ? [] : L_.map(q => [q.x, q.y, q.r * 1.7])), ...tetes.map(p => [...p, 190]), ...ps.map(p => [p.x, p.y, 210]), [r[0], r[1] - n.corps, 200]]) { const g = ox.createRadialGradient(x, y, 10, x, y, q); g.addColorStop(0, '#000e'); g.addColorStop(1, '#0000'); ox.fillStyle = g; ox.fillRect(x - q, y - q, q * 2, q * 2); }
      cx.drawImage(ombre, 0, 0, VW / 2, VH / 2, 0, 0, cv.width, cv.height);
    }
    cx.setTransform(k, 0, 0, k, -cam[0] * k, -cam[1] * k); fil();
    if (!distrait) for (const q of L_) { // le rond de lumière se pose là où les yeux regardent
      const rouge = fige > 0 && vu === q.i, g = cx.createRadialGradient(q.x, q.y, q.r * .2, q.x, q.y, q.r), c = rouge ? '#ff3a2a' : '#fff07a'; g.addColorStop(0, c + '1c'); g.addColorStop(.7, c + '60'); g.addColorStop(.93, c + 'd0'); g.addColorStop(1, c + '00'); cx.fillStyle = g; cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 7); cx.fill();
    }
    couteaux();
  }
  function pas(e, d, h, actif) { // les deux jambes se lèvent l'une après l'autre
    const [g, dr, co] = $$('img', e); if (!co) return; const f = actif ? Math.sin(d / (h * .1)) : 0; g.style.transform = `translateY(${-Math.max(0, f) * 6}%) rotate(${f * 2.5}deg)`; dr.style.transform = `translateY(${-Math.max(0, -f) * 6}%) rotate(${f * 2.5}deg)`; co.style.transform = `translateY(${-(1 - Math.abs(f)) * (actif ? 1.4 : 0)}%) rotate(${f * 1.6}deg)`; const ha = $('.habille', e); if (ha) ha.style.transform = co.style.transform;
  }
  function placer(ps, os, m) {
    const y = r[1] - n.corps, borne = (c, p, V, M) => Math.max(0, Math.min(M - V, Math.max(p - V * .68, Math.min(p - V * .32, c)))), v = cam ? [borne(cam[0], r[0], VW, L), borne(cam[1], y, VH, H)] : [borne(r[0] - VW / 2, r[0], VW, L), borne(y - VH / 2, y, VH, H)]; cam = cam ? cam.map((c, i) => c + (v[i] - c) * .15) : v; // ne sert que pour un lieu tout en hauteur sur un écran couché
    mondes.forEach(e => e.style.transform = `translate(${-cam[0] * ech}px,${-cam[1] * ech}px)`);
    ps.forEach((p, i) => { const e = vics[i], v = niv.v[i]; if (!e) return; if (v.type === 'ronde') { e.style.transform = `translate(${(p.px - v.s[1]) * ech}px,${(p.py - v.s[2]) * ech}px)${p.miroir ? ' scaleX(-1)' : ''}`; e.style.zIndex = Math.round(p.py); pas(e, p.pas, v.s[3], p.va); } });
    os.forEach((o, i) => { const e = eps[i], s = passants[i].s, c = SENS[s[0]] * (passants[i].x2 - s[1]) < 0; e.style.transform = `translate(${(o.x - s[1]) * ech}px,${-Math.abs(Math.sin(m / 90)) * 5}px)${c ? ' scaleX(-1)' : ''}`; });
    const a = os.findIndex(o => o.arrive); alerte.hidden = a < 0; if (a >= 0) { const o = passants[a], y = (o.s[2] - o.s[3] * .6 - cam[1]) * ech; alerte.textContent = o.cri; alerte.style.top = Math.max(8, Math.min(sc.clientHeight - 50, y)) + 'px'; alerte.className = o.x2 < o.s[1] ? 'droite' : ''; }
    const [hx, hy] = r, l = n.hh * TAILLES[heros][0] / TAILLES[heros][1]; eh.style.transform = `translate(${hx * ech}px,${hy * ech}px)${tourne * SENS[heros] < 0 ? ' scaleX(-1)' : ''}`; eh.style.zIndex = Math.round(hy); pas(eh, marche, n.hh, bouge > 0);
    let bx = hx + l * .45, by = hy - n.hh + 6, bl = (74 + etat.sus.length * 9) * gros;
    if (n.souffle) { // près de quelqu'un, la bulle se pose au-dessus de sa tête au lieu de cacher son visage
      bx = hx; by = hy - n.corps + 30; bl = (100 + etat.sus.length * 5) * gros; const [d, i] = buts.map((b, i) => [Math.hypot(b[0] - hx, b[1] - hy), i]).sort((a, b) => a[0] - b[0])[0], q = Math.max(0, Math.min(1, (150 - d) / 90)), k = q * q * (3 - 2 * q);
      bx += (mesures[i][0] - bx) * k; by += (Math.max(100 * gros, mesures[i][1] - 4) - by) * k;
    }
    by += Math.sin(m / 220) * (bouge > 0 ? 7 : 2); bout = n.souffle ? [bx, by - 6] : [hx, hy - n.hh * .42]; bruit.classList.toggle('parle', bouge > 0); bruit.style.width = bl / L * 100 + '%'; bruit.style.left = Math.max(bl / 2, Math.min(L - bl / 2, bx)) / L * 100 + '%'; bruit.style.top = by / H * 100 + '%';
    if (cache) { touffe.style.width = n.hh * (n.souffle ? 1.5 : 1.6) / L * 100 + '%'; touffe.style.left = (n.souffle ? bx : hx) / L * 100 + '%'; touffe.style.top = (n.souffle ? by + 6 : hy + 14) / H * 100 + '%'; }
  }
  function attrape(i) { // vu : on revient chez le dernier voisin et on continue tout de suite ; l'écran « attrapé » ne vient que sans cœurs
    etat.coeurs--; etat.prises++; envol = false; vu = i; fige = 1; vibre([40, 40, 40]); [4, 0, -5].forEach((d, k) => tinte(d, .5, k * .14)); if (D) parle(etat.coeurs ? 'vu' : 'perdu', .1); aire.dataset.humeur = 2; dire();
    if (etat.coeurs > 0) dit('Oh non, les yeux ont vu la rumeur ! Envoie-la quand ils regardent ailleurs.', 2600);
    setTimeout(() => { if (etat.ecran !== 'partie' || !sc.isConnected) return; delete aire.dataset.humeur; if (etat.coeurs > 0) { revenir(); dire(); } else pris(); }, 900);
  }
  const revenir = () => { r = [...abri]; mou = null; route = null; cible = null; envol = false; }, encore = () => aller({ ecran: 'partie', n: etat.n, defi: etat.defi });
  function pris() { ecranAttrape({ faits: etat.sus.length, total: besoin, temps, coeurs: 0, score: etat.sus.length * 250, raison: 'Plus de cœurs : le niveau recommence.', re: encore, retour: 'niveaux', pause, film: true }); }
  const vuPar = c => distrait || cache ? undefined : regards.findIndex(f => { const q = f(t); return q.vers === c + 1 && q.k > .6; }); // seul compte le voisin à qui on l'envoie, au moment où il écoute
  function avancer(dt) { // vers l'anneau s'il y en a un, sinon vers le voisin choisi ; renvoie vrai si on a bougé
    const an = anneau(), c = cible; const cle = an ? 'a' + etat.enfiles : c, but = an ? [an.x, an.y + n.corps - 30] : buts[c + 1]; if (route?.cle !== cle) route = { cle, pts: n.souffle ? [but] : trajet(r, but, n) };
    let reste = VITESSE[n.souffle ? 'mot' : 'marche'] * dt; const [ax] = r;
    while (reste > 0 && route.pts.length) { const [x, y] = route.pts[0], d = Math.hypot(x - r[0], y - r[1]), k = Math.min(1, reste / (d || 1)); r = [r[0] + (x - r[0]) * k, r[1] + (y - r[1]) * k]; marche += d * k; reste -= d; if (k === 1) route.pts.shift(); if (!an && Math.hypot(r[0] - but[0], r[1] - but[1]) < (n.souffle ? 34 : 88)) route.pts = []; }
    if (Math.abs(r[0] - ax) > .5) tourne = Math.sign(r[0] - ax); bouge = .12; murmure -= dt; if (murmure < 0) { murmure = .19; joue('clic', .35, .8 + Math.random() * .7); }
    if (!route.pts.length) {
      route = null; if (an) { etat.enfiles++; etat.noeuds.push([an.x, an.y]); mou = null; joue('anneau'); vibre(20); }
      else if (vuPar(c) >= 0) return attrape(vuPar(c));
      else { etat.sus.push(c); cible = null; etat.noeuds.push(cous[c + 1]); etat.foyer = buts[c + 1]; abri = [...r]; envol = false; $('.conseil')?.remove(); mou = null; rire(etat.sus.length); vibre(25); const der = etat.sus.length === besoin; if (der) fini = true; if (D) reagir(c, der); else { eclats(c + 1); if (der) setTimeout(() => { if (sc.isConnected) bravo(); }, 900); } }
      dire(!an);
    }
    return true;
  }
  // Les sensations : une onde sous le doigt, des étoiles et un petit sursaut de l'image quand un voisin apprend la nouvelle.
  function onde(x, y) { const e = document.createElement('i'); e.className = 'onde'; e.style.cssText = `left:${x / L * 100}%;top:${y / H * 100}%`; $('.dessus').append(e); setTimeout(() => e.remove(), 500); }
  function eclats(i) { if (CALME) return; const [x, y, d] = mesures[i]; for (let k = 0; k < 9; k++) { const e = document.createElement('i'), a = k / 9 * 6.283, q = 70 + Math.random() * 60; e.className = 'eclat'; e.style.cssText = `left:${x / L * 100}%;top:${(y + d) / H * 100}%;--x:${Math.cos(a) * q}px;--y:${Math.sin(a) * q}px;background:${['#ffc21a', '#ff5a4d', '#fff'][k % 3]}`; $('.dessus').append(e); setTimeout(() => e.remove(), 700); } sc.classList.remove('sursaut'); void sc.offsetWidth; sc.classList.add('sursaut'); }
  function reagir(c, der) { // le voisin répète à sa façon : sa voix, sa bulle, puis la phrase change en haut
    const g = genre(c), [x, y, d] = mesures[c + 1], long = Math.max(1.5, parle(`${niv.id}_${g}`, .25)), e = document.createElement('div'), haut = y > H * .3; $$('.replique').forEach(q => q.remove()); eclats(c + 1);
    e.className = `replique ${haut ? '' : 'sous'}`; e.innerHTML = `<b>${beau(D.gens[niv.amis[c].nom][1])}</b>`; e.style.cssText = `left:${Math.max(21, Math.min(79, x / L * 100))}%;top:${(haut ? y - 8 : y + d * 2.3) / H * 100}%`; $('.dessus').append(e);
    setTimeout(() => e.remove(), long * 1000 + 250); if (der) setTimeout(() => { if (sc.isConnected) finale(); }, long * 1000 + 350);
  }
  function finale() { // la rumeur arrive chez celui dont on parle, puis il répond
    const reste = [...'emap'].find(g => !passes().includes(g)), deja = sauve.fins[niv.id] || '', neuve = !deja.includes(reste), p = pose(niv.v[0], t), v = niv.v[0], k = D.qui; if (neuve) { sauve.fins[niv.id] = deja + reste; garder(); }
    const e = document.createElement('div'); e.className = 'finale'; e.innerHTML = `<p class="dite">${souligner(dites(), '')}</p><div class="tete"><div></div></div><p class="reponse" hidden><small>${k}</small>${beau(D.fins[reste])}</p><small class="passer">Toucher pour passer</small>`; aire.append(e);
    const cote = Math.max(26, p.e * 2.3), z = 30 / cote; $('.tete>div', e).innerHTML = img(n.img, `style="width:${L * z}cqh;left:calc(50cqw - ${p.x * z}cqh);top:calc(50cqh - ${p.y * z}cqh)"`);
    let etape = 0, min; const suite = () => { clearTimeout(min); if (!e.isConnected) return; etape++; if (etape === 1) { $('.reponse', e).hidden = false; e.classList.add('repond'); joue('non', .35); vibre([30, 60, 30]); min = setTimeout(suite, Math.max(2.4, parle(`${niv.id}_f${reste}`, .3) + .8) * 1000); } else { taire(); e.remove(); bravo(reste, neuve); } };
    min = setTimeout(suite, Math.max(2.6, parle(`${niv.id}_r${reste}`, .2) + .5) * 1000); e.onpointerdown = q => { q.stopPropagation(); suite(); };
  }
  function tic(m) {
    boucle = requestAnimationFrame(tic); const dt = Math.min(.05, (m - der) / 1000 || 0); der = m; if (!voile.hidden) return;
    if (!fige && !fini) t += lent ? dt * .35 : dt;
    lent = Math.max(0, lent - dt); cache = Math.max(0, cache - dt); distrait = Math.max(0, distrait - dt); bouge = Math.max(0, bouge - dt); fige = Math.max(0, fige - dt); sc.classList.toggle('lent', lent > 0); touffe.hidden = !cache; if (temps && !fini) temps += dt;
    const ps = niv.v.map(v => pose(v, t)), os = passants.map(o => passe(o, t)), L_ = surveiller(ps);
    if (envol && !fige && !fini) {
      avancer(dt); const q = tenu(r, n), loin = Math.hypot(r[0] - abri[0], r[1] - abri[1]) > 40;
      if (envol && !fini) {
        if (!D && loin && os.some(o => heurte(o, ...r))) { revenir(); joue('non', .6); dit('Aïe, ça roule ! Laisse passer et recommence.'); dire(); } // pas de cœur perdu
        else if (loin && ciseaux.some(c => { const [a, b] = lame(c, t); return Math.hypot(q[0] - a, q[1] - b) < 46; })) {
          chute = { p: etat.noeuds.at(-1), q, m: creux(etat.noeuds.at(-1), q), t: 0 }; while (etat.enfiles && anneauAvant()) { etat.enfiles--; etat.noeuds.pop(); } joue('ciseaux', .7); revenir(); dit('Clac ! Les ciseaux ont coupé le fil. Recommence.'); dire();
        }
      }
    }
    Object.assign(etat, { t, temps, r: envol ? abri : r, abri }); placer(ps, os, m); peindre(ps, L_); vie?.dessiner(m / 1000);
  }
  const anneauAvant = () => (niv.anneaux || [])[etat.enfiles - 1].k === etat.sus.length; // l'anneau passé depuis le dernier voisin est à refaire
  function envoyer(i) { if (fini || fige || etat.sus.includes(i) || i === cible) return; cible = i; route = null; envol = true; temps ||= .001; $('.conseil')?.remove(); clac(); dire(); }
  aire.onpointerdown = e => {
    if (fini || !cam) return; const b = sc.getBoundingClientRect(), x = (e.clientX - b.left) / ech + cam[0], y = (e.clientY - b.top) / ech + cam[1];
    const o = D && passants.findIndex((o, i) => { const [a, h, l, k] = cadre(passe(o, t).la ? [o.s[0], passe(o, t).x, o.s[2], o.s[3]] : [o.s[0], -9999, 0, 9]); return x > a - 40 && x < a + l + 40 && y > h - 40 && y < h + k + 40; });
    if (o >= 0 && D && !distrait) { distrait = 4; parle('perroquet'); vibre([15, 30, 15]); mot('Le perroquet répète tout : le prof ne regarde que lui !'); onde(x, y); return; }
    onde(x, y); let m = null; mesures.slice(1).forEach(([a, h, d], i) => { if (etat.sus.includes(i)) return; const [u, v] = oreilles[i + 1], c = lieux[i + 1], k = Math.min(Math.hypot(a - x, h + d - y), Math.hypot(u - x, v - y), Math.hypot(c[0] - x, c[1] - y)); if (k < Math.max(150, 85 / ech) && (!m || k < m[0])) m = [k, i]; }); if (m) envoyer(m[1]); else if (!envol) dit(D ? 'Touche un voisin pour lui raconter la rumeur.' : 'Touche un voisin qui a une oreille jaune.');
  };
  aire.oncontextmenu = e => e.preventDefault();
  lier('#ret', () => aller({ ecran: 'niveaux' })); lier('#pau', () => pause());
  const aide = (k, f) => lier('#' + k, () => { if (!etat.aides[k] || fini || fige) return; etat.aides[k]--; f(); dire(); });
  aide('amp', () => { distrait = 3; mot('« Regardez là-bas ! » Personne ne te voit pendant 3 secondes.'); }); aide('obs', () => { lent = 5; mot('Tu observes : tout ralentit pendant 5 secondes.'); }); aide('cac', () => { cache = 4; mot('Caché dans le buisson pendant 4 secondes !'); });
  function pause() { ecranPause({ objectifs: [[`Prévenir les voisins (${etat.sus.length}/${besoin})`, etat.sus.length === besoin], ['Garder ses 3 cœurs', etat.coeurs === 3]], encore, quitter: 'niveaux' }); }
  function bravo(reste, neuve) {
    const n = etat.prises ? (etat.prises > 1 ? 1 : 2) : temps < besoin * 9 && Object.values(etat.aides).filter(a => !a).length < 2 ? 3 : 2, suite = etat.n + 1 < NIVEAUX.length, histoire = D ? [0, 1, 2, 3].map(dites) : niv.rumeur, k = histoire.length, fins = sauve.fins[niv.id] || ''; reste ||= D && [...'emap'].find(g => !passes().includes(g)); gagner('niveaux', niv.id, n);
    devant(1.8); if (neuve && reste === 'e') parle('secret', 1.2); joue('bravo'); joue('rires', .8, 1.1, .9); fete(); voile.className = ''; voile.hidden = false;
    voile.innerHTML = `<div class="panneau bravo" role="dialog" aria-label="Bravo"><div class="etoiles" role="img" aria-label="${n} étoiles sur 3">${[1, 2, 3].map(i => I.etoile(i <= n)).join('')}</div><h2>BRAVO !</h2><ol class="chaine">${histoire.map((x, i) => `<li style="animation-delay:${i * .3}s${i < k - 1 ? `;font-size:${15 + i * 4 / k}px` : ''}">${x}</li>`).join('')}</ol><p class="fin" style="animation-delay:${k * .3 + .5}s">${beau(D ? `${D.qui} : « ${D.fins[reste]} »` : niv.fin)}</p>${D ? `<div class="fins" role="img" aria-label="${fins.length} fins trouvées sur 4">${[...'pame'].map(g => `<i class="${fins.includes(g) ? 'vue' : ''} ${g === reste ? 'la' : ''}">${fins.includes(g) ? (g === 'e' ? '★' : '✓') : '?'}</i>`).join('')}<b>${fins.length === 4 ? 'Toutes les fins trouvées !' : `${fins.length} fin${fins.length > 1 ? 's' : ''} sur 4`}</b></div>` : ''}
    <div class="foule">${['ado', 'tantie', 'fillette', 'papi', 'blond_carton'].map(p => img(p)).join('')}</div><nav><button class="r">MES RÉCOMPENSES</button><button class="j">${D && fins.length < 4 ? "AUTRE FIN" : "REJOUER"}</button><button>PARTAGER</button></nav></div>`;
    const [a, b, c] = $$('nav button', voile); a.onclick = () => { clac(); ecranVictoire({ n, titre: etat.defi ? 'DÉFI DU JOUR RÉUSSI !' : `NIVEAU ${etat.n + 1} RÉUSSI !`, suite: etat.defi ? { ecran: 'partie', n: prochain() } : suite ? { ecran: 'partie', n: etat.n + 1 } : { ecran: 'niveaux' }, dire: c.onclick, fin: 'niveaux' }); }; b.onclick = () => { clac(); aller({ ecran: 'partie', n: etat.n }); }; c.onclick = () => { clac(); partager(`Tu connais la dernière ? ${histoire.at(-1)} (Kpakpato !, le jeu des rumeurs)`); };
  }
  aire.banc = () => ({ envoyer, envol, fini, temps, fige, sus: etat.sus, n: tous.length, coeurs: etat.coeurs, essai: (i, d) => { const f = t + d; return { regards: regards.map((g, j) => { const { de, vers, k } = g(f); return [lieux[de][0] + (lieux[vers][0] - lieux[de][0]) * k, lieux[de][1] + (lieux[vers][1] - lieux[de][1]) * k, Math.max(ronds[de], ronds[vers]), vers, k]; }), os: passants.map(o => passe(o, f)), ciseaux: ciseaux.map(c => lame(c, f)) }; }, r, corps: n.souffle ? 50 : n.hh * .5, but: i => { const a = anneau(); return [...(a ? [[a.x, a.y + n.corps - 30]] : []), ...(n.souffle ? [buts[i + 1]] : trajet(r, buts[i + 1], n))]; }, vit: VITESSE[n.souffle ? 'mot' : 'marche'], tenu: p => tenu(p, n) }); // pour outils/joue_tout.cjs
  if (D) { chercher('communs'); chercher(niv.id); if (!etat.sus.length) { const d = Date.now(), dire0 = () => { if (!sc.isConnected || etat.sus.length || cible !== null || Date.now() - d > 4000) return; if (!pistes[`v_${niv.id}_0`]) return setTimeout(dire0, 150); parle(niv.id + '_0'); }; setTimeout(dire0, 350); } }
  caler(); obs = new ResizeObserver(caler); obs.observe(aire); if (!Object.keys(sauve.niveaux).length || etat.n < 2 && !sauve.niveaux[niv.id]) dit(D ? 'Raconte la rumeur à 3 voisins. Attends que les yeux regardent ailleurs !' : 'Les yeux tournent. Touche un voisin qu’ils ne regardent pas !', 0); else if (ciseaux.length && !sauve.niveaux[niv.id]) dit('Attends que les ciseaux soient loin, puis touche un voisin !', 3500);
  boucle = requestAnimationFrame(tic);
  if (etat.sus.length === besoin) { fini = true; bravo(); } else if (etat.coeurs <= 0) pris();
}
function fete() { for (let i = 0; i < 44; i++) { const d = document.createElement('i'); d.className = 'confetti'; d.style.cssText = `left:${Math.random() * 100}%;background:${['#e0332c', '#ffc21a', '#58b947', '#58b4ee', '#ff8a3c', '#fff'][i % 6]};animation-duration:${1.8 + Math.random() * 1.8}s;animation-delay:${Math.random() * .5}s`; document.body.append(d); setTimeout(() => d.remove(), 4300); } }

// Le bouton Retour d'Android : pause pendant une partie, sinon l'écran d'avant, et on quitte depuis l'accueil.
window.kpRetour = () => {
  if (!voile.hidden) { if ($('#q-re', voile)) $('#q-re', voile).click(); else aller({ ecran: etat.ecran === 'partie' ? 'niveaux' : 'accueil' }); return 'ok'; }
  if (etat.ecran === 'partie') { $('.finale')?.remove(); $('#pau').click(); return 'ok'; } if (etat.ecran === 'accueil') return 'quitter';
  aller(etat.de || { ecran: 'accueil' }); return 'ok';
};
document.addEventListener('contextmenu', e => e.preventDefault());
const chaud = window.claude?.hot; chaud?.snapshot?.(() => etat);
const demarrer = d => aller(d?.ecran && !(d.n >= (d.ecran === 'enquete' ? ENQUETES : NIVEAUX).length) ? d : { ecran: 'accueil' });
chaud?.ready ? chaud.ready(demarrer) : demarrer(chaud?.data);
}
