{
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const appli = $('#appli'), voile = $('#voile'), CLE = 'kpakpato-1';

/* ---------- Sauvegarde sur l'appareil ---------- */
let sauve = { niveaux: {}, son: true, musique: true, vibration: true, style: 'c', heros: 'garcon', amis: [], pieces: 0, trophees: 0, enquetes: {}, tenue: {}, placard: [] };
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
const BRUIT = '<svg id="bruit" viewBox="-52 -36 104 84"><path d="M-34 -28H34Q48 -28 48 -14V12Q48 26 34 26H10L0 44L-8 26H-34Q-48 26 -48 12V-14Q-48 -28 -34 -28Z" fill="#fff" stroke="#2a1722" stroke-width="5" stroke-linejoin="round"/><path d="M-28 -2Q-14 -17 0 -9Q14 -17 28 -2Q0 24 -28 -2Z" fill="#d9232e" stroke="#2a1722" stroke-width="4" stroke-linejoin="round"/><path d="M-24 -1Q0 6 24 -1" fill="none" stroke="#2a1722" stroke-width="4"/></svg>';
const img = (n, x = '') => `<img src="img/${n}.webp" alt="" draggable="false" ${x}>`;
const coeurs = n => `<div class="coeurs" role="img" aria-label="${n} cœurs sur 3">${[1, 2, 3].map(i => I.coeur(i <= n)).join('')}</div>`;

/* ---------- Sons et musique (sons.js, fabriqué par outils/sons.py) ---------- */
let ac, sortie, fond; const pistes = {};
function reveiller() { // le navigateur n'autorise le son qu'après un toucher
  try {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); sortie = ac.createDynamicsCompressor(); sortie.connect(ac.destination); appli.banc = { ac, sortie, pistes, joue, musique, sauve }; /* pour outils/test_sons.cjs */ }
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
    if (typeof SONS !== 'undefined' && !pistes.pret) { pistes.pret = true; Object.entries(SONS).forEach(([n, b]) => ac.decodeAudioData(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer, d => { pistes[n] = d; if (n === 'musique') musique(); }, () => {})); }
  } catch (e) {}
}
function musique() { // la boucle tourne toujours, son volume suit le réglage
  if (!pistes.musique) return;
  if (!fond) { fond = ac.createGain(); fond.gain.value = 0; fond.connect(sortie); const s = ac.createBufferSource(); s.buffer = pistes.musique; s.loop = true; [s.loopStart, s.loopEnd] = BOUCLE; s.connect(fond); s.start(0, BOUCLE[0]); }
  fond.gain.cancelScheduledValues(ac.currentTime); fond.gain.setTargetAtTime(sauve.musique ? .3 : 0, ac.currentTime, .25);
}
function joue(nom, v = 1, r = 1, t = 0) {
  if (!sauve.son || !pistes[nom] || ac.state !== 'running') return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = pistes[nom]; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(sortie); s.start(ac.currentTime + t);
}
function devant(d) { if (fond && sauve.son && sauve.musique) { const a = ac.currentTime; fond.gain.cancelScheduledValues(a); fond.gain.setTargetAtTime(.07, a, .05); fond.gain.setTargetAtTime(.3, a + d, .5); } } // la musique baisse pour laisser passer un air
const tinte = (demi, v = .6, t = 0) => joue('lame', v, 2 ** (demi / 12), t), clac = () => joue('clic'), vibre = m => sauve.vibration && navigator.vibrate?.(m);
const MONTEE = [0, 2, 4, 7, 9, 12, 14, 16, 19]; // chaque voisin fait monter la rumeur d'une note, un sur deux pouffe
const rire = n => { const k = Math.min(n, 8); tinte(MONTEE[k - 1]); tinte(MONTEE[k], .6, .11); if (n % 2 === 0) joue('rire', .7, .92 + Math.random() * .2, .2); };
addEventListener('pointerdown', reveiller); addEventListener('pointerup', reveiller);
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

/* ---------- Navigation ---------- */
let etat, boucle, obs, minut;
function mot(t) { const m = $('#mot'); m.textContent = t; m.classList.add('oui'); clearTimeout(minut); minut = setTimeout(() => m.classList.remove('oui'), 2300); }
function fermer() { voile.hidden = true; voile.className = ''; voile.innerHTML = ''; }
function aller(e) { $('#mot').classList.remove('oui'); cancelAnimationFrame(boucle); obs?.disconnect(); fermer(); etat = e; ({ accueil, parametres, niveaux, personnages, partie, tableau, vestiaire, enquetes, enquete })[e.ecran](); }
const lier = (s, f, e = appli) => $$(s, e).forEach(b => b.onclick = v => { clac(); f(b, v); });
async function partager(t) { try { await navigator.clipboard.writeText(t); mot('Rumeur copiée ! Colle-la dans WhatsApp.'); } catch (e) { mot(t); } }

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
  lier('#b-pub', () => partager('Tu connais la dernière ? Le vélo du quartier roule tout seul et il cherche quelqu’un ! (Kpakpato !, le jeu des rumeurs)'));
}

const TEXTES = {
  Langue: 'Le jeu est en français.',
  Aide: 'Pose le doigt sur celui qui marche et glisse : il te suit. Amène-le aux voisins qui tendent l’oreille. Ne passe jamais dans la lumière qui sort des yeux. Lève le doigt et il s’arrête : derrière un obstacle, personne ne le voit. Attention aussi à ceux qui foncent ! Dans certaines scènes, un fil relie ceux qui savent : passe-le dans l’anneau doré, et évite les ciseaux qui le coupent. Dans les enquêtes, tout le monde dit la vérité, sauf celui qui a lancé la rumeur : trouve qui ment. Trois aides, une fois chacune : le mégaphone détourne les regards pendant 3 secondes, les jumelles ralentissent tout pendant 5 secondes, et le buisson te cache pendant 4 secondes.',
  'Confidentialité': 'Le jeu ne te demande ni nom, ni compte, ni e-mail. Ta progression reste sur cet appareil.',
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
  if (CALME) return apres(); const f = document.createElement('div'); f.className = 'film'; f.innerHTML = '<video src="video/attrape.mp4" playsinline preload="auto"></video><small>Toucher pour passer</small>'; const v = f.firstChild; let vu = false;
  const fin = () => { if (vu) return; vu = true; v.pause(); const la = f.isConnected; f.remove(); if (la) apres(); }; v.muted = true; v.onended = v.onerror = f.onclick = fin; setTimeout(fin, 3000); voile.append(f);
  devant(2.6); joue('roulement', .8); v.play()?.catch(fin);
}
function tampon() { // l'affiche arrive de tout près, puis le tampon tombe
  const e = $('.toile', voile); if (!e || CALME) return; e.classList.add('arrive'); const c = styleDe('attrape') === 'c';
  if (c) e.insertAdjacentHTML('beforeend', terne('ecran_c_attrape', [150, 652, 490, 236], 'polygon(1% 46%,93% 0,99% 58%,6% 100%)').replace('class="terne"', 'class="tampon"')); setTimeout(() => { if (!e.isConnected) return; joue('tampon'); vibre(60); e.classList.remove('arrive'); e.classList.add('choc'); etincelles(e, [[384, 640]], false); }, 520);
}
function etincelles(toile, coffres, feux) { // feux d'artifice, confettis étoilés et pièces qui sautent du coffre
  if (CALME) return; const c = document.createElement('canvas'), x = c.getContext('2d'); c.className = 'etincelles'; c.width = 384; c.height = 688; toile.append(c); const P = [], COUL = ['#ffd23a', '#58b4ee', '#7be04c', '#ff7a5c', '#d77bff', '#fff3b0'], H = Math.random; let der = 0, t = 0, feu = .1, or = .7, vus = 0;
  const jet = (a, b, n, v, genre, coul) => { for (let i = 0; i < n; i++) { const u = genre === 'piece' ? -Math.PI / 2 + (H() - .5) * 1.5 : H() * 6.283, w = v * (genre === 'feu' ? .85 + H() * .15 : .4 + H() * .6); P.push({ x: a / 2, y: b / 2, vx: Math.cos(u) * w, vy: Math.sin(u) * w, genre, coul: coul || COUL[H() * 6 | 0], vie: 0, dure: genre === 'feu' ? 1.1 + H() * .4 : 1.5 + H() * .6, r: H() * 6 }); } };
  if (!feux) jet(...coffres[0], 46, 260, 'papier');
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
function partie() {
  const niv = NIVEAUX[etat.n], n = preparer(niv), { L, H } = n, nuit = niv.nuit, tous = [niv.depart, ...niv.amis], tetes = tous.map(visage), buts = tous.map(butDe), passants = niv.o || [], present = [...tous.map(s => s[0]), ...niv.v.map(v => v.s[0]), ...passants.map(o => o.s[0])], heros = present.includes(sauve.heros) ? niv.heros || 'garcon' : sauve.heros, ciseaux0 = niv.ciseaux?.length, anneau0 = niv.anneaux?.length;
  Object.assign(etat, { sus: [], coeurs: 3, prises: 0, aides: { amp: 1, obs: 1, cac: 1 }, ...etat }); // sus = voisins prévenus, dans l'ordre
  const boite = (s, c = '', d = '', dans = '') => { const [x, y, l, h] = cadre(s); return `<div class="perso ${c}" ${d} style="left:${x / L * 100}%;top:${y / H * 100}%;width:${l / L * 100}%;height:${h / H * 100}%;z-index:${Math.round(s[2])}">${dans || img(s[0])}</div>`; };
  const marcheur = (p, t = {}) => { const [y, x] = JAMBES[p].map(v => v * 100); const v = habit(p, t); return `<i class="ombre"></i>${img(v, `class="jambe" style="clip-path:inset(${y - 5}% ${100 - x}% 0 0)"`)}${img(v, `class="jambe" style="clip-path:inset(${y - 5}% 0 0 ${x}%)"`)}${img(v, `class="corps" style="clip-path:inset(0 0 ${100 - y}% 0)"`)}<div class="corps habille">${t.tete || t.visage || t.objet ? accessoires(p, t) : ''}</div>`; };
  const echelle = ([x, y, h]) => boite(['echelle', x, y, h]).replace(/z-index:\d+/, 'z-index:1');
  appli.innerHTML = `<section class="colonne"><div class="hud"><button class="rond" id="ret" aria-label="Retour aux niveaux">${I.retour}</button><div class="bulle"><span role="status"></span>${coeurs(etat.coeurs)}<div class="jauge"><i></i><b></b></div></div><button class="rond j" id="pau" aria-label="Pause">${I.pause}</button></div>
  <div class="partie"><div class="scene"><div class="monde">${img(n.img, 'class="fond"')}${(niv.echelles || []).map(echelle).join('')}${niv.m.map(s => boite(s)).join('')}${tous.map((s, i) => s.visage ? '' : boite(s, 'ami', `data-i="${i}"`)).join('')}${niv.v.map((v, i) => v.yeux ? '' : boite(v.s, 'vic', `data-i="${i}"`, v.type === 'ronde' && JAMBES[v.s[0]] ? marcheur(v.s[0]) : '')).join('')}${passants.map((o, i) => boite(o.s, 'passant', `data-i="${i}"`)).join('')}${n.souffle ? '<div class="heros"></div>' : boite([heros, 0, 0, n.hh], 'heros', '', marcheur(heros, heros === sauve.heros ? sauve.tenue : {}))}</div><canvas></canvas><div class="monde dessus"><div id="badges"></div><div id="appel"></div>${BRUIT}</div><div id="alerte" hidden></div>
  ${etat.n === 0 && !sauve.niveaux.velo ? '<div class="conseil">Glisse le doigt : le garçon marche jusqu’aux voisins qui tendent l’oreille. Évite la lumière !</div>' : n.souffle && !sauve.niveaux[niv.id] ? `<div class="conseil">${ciseaux0 ? 'Attention aux ciseaux : ils coupent le fil !' : anneau0 ? 'Passe d’abord le fil dans l’anneau doré !' : 'Ici, c’est le mot qui voyage : glisse la bouche de bouche à oreille !'}</div>` : ''}</div></div><nav class="pouvoirs">${[['amp', 'megaphone', 'Mégaphone : détourner les regards'], ['obs', 'observer', 'Observer : tout ralentit'], ['cac', 'cacher', 'Se cacher']].map(([k, p, t]) => `<button id="${k}" aria-label="${t}">${img('pouvoir_' + p)}</button>`).join('')}</nav></section>`;
  $('.dessus').insertAdjacentHTML('beforeend', img('haie', 'id="touffe" hidden')); const touffe = $('#touffe');
  const aire = $('.partie'), sc = $('.scene'), mondes = $$('.monde'), cv = $('canvas'), cx = cv.getContext('2d'), bruit = $('#bruit'), appel = $('#appel'), alerte = $('#alerte'), eh = $('.heros'), vics = niv.v.map((_, i) => $(`.vic[data-i="${i}"]`)), eps = $$('.passant');
  const ombre = document.createElement('canvas'), ox = ombre.getContext('2d');
  let t = etat.t || 0, temps = etat.temps || 0, der = 0, doigt = null, prise = [0, 0], r = etat.r || debutDe(tous[0]), abri = etat.abri || r, mou = null, doute = 0, fige = 0, distrait = 0, lent = 0, cache = 0, fini = false, id = null, marche = 0, bouge = 0, tourne = 1, ech = 1, VW = L, VH = H, cam = null;
  const mesures = tous.map(s => mesure(s, n)), cous = tous.map(s => nouer(s, n)), taille = d => Math.max(38, Math.min(n.hh > 200 ? 50 : 58, d * .8)), ciseaux = niv.ciseaux || [];
  const oreilles = mesures.map(([x, y, d]) => { const q = taille(d) / 2 + 6; return [Math.max(q, Math.min(L - q, x + d * .95)), Math.max(q, y + d * .05)]; });
  etat.noeuds ||= [cous[0]]; etat.foyer ||= buts[0]; etat.enfiles ||= 0; let bout = etat.noeuds.at(-1), chute = null; // noeuds = là où le fil est déjà attaché, foyer = le dernier endroit sûr
  const anneau = () => { const a = (niv.anneaux || [])[etat.enfiles]; return a && a.k === etat.sus.length ? a : null; };
  function dit(texte) { $('.conseil')?.remove(); const e = document.createElement('div'); e.className = 'conseil'; e.textContent = texte; sc.append(e); setTimeout(() => e.remove(), 2200); }
  function caler() { // le lieu est plus grand que l'écran : la vue suit celui qui marche
    const l = aire.clientWidth, h = aire.clientHeight, d = Math.min(devicePixelRatio || 1, 2); ech = L > H ? h / H : Math.min(l, h * .72) / L; const w = Math.floor(Math.min(l, L * ech)), g = Math.floor(Math.min(h, H * ech)); VW = w / ech; VH = g / ech;
    sc.style.width = w + 'px'; sc.style.height = g + 'px'; cv.width = w * d; cv.height = g * d; ombre.width = Math.ceil(VW / 2); ombre.height = Math.ceil(VH / 2); mondes.forEach(m => { m.style.width = L * ech + 'px'; m.style.height = H * ech + 'px'; });
  }
  caler(); obs = new ResizeObserver(caler); obs.observe(aire);
  function dire(saut) {
    const b = $('.bulle'); $('span', b).textContent = niv.rumeur[etat.sus.length]; $('.coeurs', b).outerHTML = coeurs(etat.coeurs); if (saut) { b.classList.remove('saute'); void b.offsetWidth; b.classList.add('saute'); }
    $$('.ami').forEach(a => a.classList.toggle('su', a.dataset.i === '0' || etat.sus.includes(a.dataset.i - 1)));
    $('#badges').innerHTML = niv.amis.map((a, i) => { const su = etat.sus.includes(i), p = oreilles[i + 1]; return `<div class="badge ${su ? 'ok' : anneau() ? 'attend' : ''}" style="width:${taille(mesures[i + 1][2]) / L * 100}%;left:${p[0] / L * 100}%;top:${p[1] / H * 100}%">${su ? I.ok : I.oreille}</div>`; }).join('');
    for (const k of ['amp', 'obs', 'cac']) $('#' + k).disabled = !etat.aides[k]; const q = Math.round(etat.sus.length / niv.amis.length * 100); $('.jauge i').style.width = q + '%'; $('.jauge b').textContent = `RUMEUR : ${q} %`;
  }
  function fil() { // un fil de laine noué de bouche en bouche, qui pend un peu
    const { noeuds } = etat, c = new Path2D(), a = anneau();
    const laine = c => { for (const [q, l] of [['#4a0f1c', 10], ['#e0344a', 6.5], ['#ff97a0', 1.8]]) { cx.strokeStyle = q; cx.lineWidth = l; cx.stroke(c); } };
    const demi = (o, devant) => { cx.save(); cx.translate(o.x, o.y); if (o === a) { const z = 1 + Math.sin(performance.now() / 260) * .07; cx.scale(z, z); } for (const [q, l] of [['#4a2a08', 17], [o === a ? '#ffc21a' : '#c98f1c', 10], ['#fff0a8', 2.5]]) { cx.beginPath(); cx.ellipse(0, 0, 25, 46, 0, devant ? -Math.PI / 2 : Math.PI / 2, devant ? Math.PI / 2 : Math.PI * 1.5); cx.strokeStyle = q; cx.lineWidth = l; cx.stroke(); } cx.restore(); };
    cx.lineCap = 'butt'; (niv.anneaux || []).forEach(o => demi(o, false)); cx.lineCap = cx.lineJoin = 'round';
    noeuds.slice(1).forEach((q, i) => { const p = noeuds[i], [x, y] = creux(p, q); c.moveTo(...p); c.quadraticCurveTo(x + Math.sin(t * 1.6 + i) * 5, y, ...q); });
    const p = noeuds.at(-1), but = creux(p, bout); mou = mou ? mou.map((v, i) => i < 2 ? v + mou[i + 2] : v * .72 + (but[i % 2] - mou[i % 2]) * .14) : [...but, 0, 0]; // le milieu suit avec un peu de retard
    if (!fini) { c.moveTo(...p); c.quadraticCurveTo(mou[0], mou[1], ...bout); }
    laine(c);
    if (chute) { chute.t += 1 / 60; const f = chute.t * chute.t * 900, o = new Path2D(), { p, q, m } = chute; o.moveTo(p[0], p[1]); o.quadraticCurveTo(p[0] + 10, p[1] + f * .4, p[0] + 6, p[1] + Math.min(150, f)); o.moveTo(m[0], m[1] + f); o.quadraticCurveTo((m[0] + q[0]) / 2, m[1] + f + 40, q[0], q[1] + f); cx.globalAlpha = Math.max(0, 1 - chute.t / .8); laine(o); cx.globalAlpha = 1; if (chute.t > .8) chute = null; }
    for (const [x, y] of noeuds) { if ((niv.anneaux || []).some(o => o.x === x && o.y === y)) continue; cx.beginPath(); cx.arc(x, y, 8, 0, 7); cx.fillStyle = '#e0344a'; cx.fill(); cx.strokeStyle = '#4a0f1c'; cx.lineWidth = 3; cx.stroke(); }
    cx.lineCap = 'butt'; (niv.anneaux || []).forEach(o => demi(o, true)); cx.lineCap = 'round';
  }
  function couteaux() { // les ciseaux s'ouvrent et se ferment en montant et en descendant
    for (const c of ciseaux) {
      const [x, y] = lame(c, t), o = .28 + Math.sin(t * 7) * .2; cx.save(); cx.setLineDash([]); cx.strokeStyle = '#ffffff55'; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(x, c.y1); cx.lineTo(x, c.y2); cx.stroke(); cx.translate(x, y); cx.scale(1.25, 1.25); cx.lineJoin = 'round';
      for (const s of [-1, 1]) { cx.save(); cx.scale(1, s); cx.rotate(o); cx.beginPath(); cx.moveTo(-54, 0); cx.quadraticCurveTo(-24, -13, 8, -7); cx.lineTo(8, 5); cx.closePath(); cx.fillStyle = s > 0 ? '#dfe8ee' : '#b9c7d1'; cx.fill(); cx.strokeStyle = '#2a1722'; cx.lineWidth = 4; cx.stroke(); cx.beginPath(); cx.ellipse(30, 7, 20, 12, .25, 0, 7); cx.strokeStyle = '#2a1722'; cx.lineWidth = 14; cx.stroke(); cx.strokeStyle = '#1fa3b5'; cx.lineWidth = 7; cx.stroke(); cx.restore(); }
      cx.beginPath(); cx.arc(2, 0, 5, 0, 7); cx.fillStyle = '#ffc21a'; cx.fill(); cx.strokeStyle = '#2a1722'; cx.lineWidth = 3; cx.stroke(); cx.restore();
    }
  }
  function peindre(ps) {
    const k = cv.width / VW; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    const cones = distrait > 0 ? [] : ps.map(p => { // un faisceau par œil
      const c = new Path2D(); for (const e of p.e ? [-p.e, p.e] : [0]) { const x = p.x + e, y = p.y; c.moveTo(x, y); for (let i = 0; i <= 26; i++) { const a = p.a - DEMI + i / 26 * 2 * DEMI, d = rayon(x, y, a, n.ombre, p.portee); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath(); } return [c, p]; });
    if (nuit) { // la nuit : tout est sombre, sauf la lumière et les gens
      ox.setTransform(.5, 0, 0, .5, -cam[0] / 2, -cam[1] / 2); ox.globalCompositeOperation = 'source-over'; ox.clearRect(cam[0], cam[1], VW + 4, VH + 4); ox.fillStyle = '#0b1036b8'; ox.fillRect(cam[0], cam[1], VW + 4, VH + 4); ox.globalCompositeOperation = 'destination-out'; cones.forEach(([c]) => { ox.fillStyle = '#000'; ox.fill(c); });
      for (const [x, y, q] of [...tetes.map(p => [...p, 150]), ...ps.map(p => [p.x, p.y, 130]), [r[0], r[1] - n.corps, 170]]) { const g = ox.createRadialGradient(x, y, 10, x, y, q); g.addColorStop(0, '#000c'); g.addColorStop(1, '#0000'); ox.fillStyle = g; ox.fillRect(x - q, y - q, q * 2, q * 2); }
      cx.drawImage(ombre, 0, 0, VW / 2, VH / 2, 0, 0, cv.width, cv.height);
    }
    cx.setTransform(k, 0, 0, k, -cam[0] * k, -cam[1] * k); const mal = doute > 0 || fige > 0;
    fil();
    cones.forEach(([c, p]) => {
      const g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.portee), q = mal ? '#ff2a1a' : '#ffee6a'; g.addColorStop(0, q + '40'); g.addColorStop(.2, q + '90'); g.addColorStop(1, q + '50'); cx.fillStyle = g; cx.fill(c);
      for (const e of p.e ? [-p.e, p.e] : [0]) { const o = p.e ? Math.max(9, p.e * .7) : 22, h = cx.createRadialGradient(p.x + e, p.y, 0, p.x + e, p.y, o); h.addColorStop(0, '#fffef0f0'); h.addColorStop(.35, (mal ? '#ff5a3a' : '#fff27a') + 'b0'); h.addColorStop(1, '#fff27a00'); cx.fillStyle = h; cx.fillRect(p.x + e - o, p.y - o, o * 2, o * 2); }
    });
    couteaux();
  }
  function pas(e, d, h, actif) { // les deux jambes se lèvent l'une après l'autre
    const [g, dr, co] = $$('img', e); if (!co) return; const f = actif ? Math.sin(d / (h * .1)) : 0; g.style.transform = `translateY(${-Math.max(0, f) * 6}%) rotate(${f * 2.5}deg)`; dr.style.transform = `translateY(${-Math.max(0, -f) * 6}%) rotate(${f * 2.5}deg)`; co.style.transform = `translateY(${-(1 - Math.abs(f)) * (actif ? 1.4 : 0)}%) rotate(${f * 1.6}deg)`; const ha = $('.habille', e); if (ha) ha.style.transform = co.style.transform;
  }
  function placer(ps, os, m) {
    const y = r[1] - n.corps, borne = (c, p, V, M) => Math.max(0, Math.min(M - V, Math.max(p - V * .68, Math.min(p - V * .32, c)))), v = cam ? [borne(cam[0], r[0], VW, L), borne(cam[1], y, VH, H)] : [borne(r[0] - VW / 2, r[0], VW, L), borne(y - VH / 2, y, VH, H)]; cam = cam ? cam.map((c, i) => c + (v[i] - c) * .15) : v; // la vue ne bouge que près des bords, sinon le doigt perdrait le garçon
    sc.dataset.cam = [cam[0], cam[1], VW, VH]; mondes.forEach(e => e.style.transform = `translate(${-cam[0] * ech}px,${-cam[1] * ech}px)`);
    ps.forEach((p, i) => { const e = vics[i], v = niv.v[i]; if (!e) return; if (v.type === 'ronde') { e.style.transform = `translate(${(p.px - v.s[1]) * ech}px,${(p.py - v.s[2]) * ech}px)${p.miroir ? ' scaleX(-1)' : ''}`; e.style.zIndex = Math.round(p.py); pas(e, p.pas, v.s[3], p.va && !distrait); } });
    os.forEach((o, i) => { const e = eps[i], s = passants[i].s, c = SENS[s[0]] * (passants[i].x2 - s[1]) < 0; e.style.transform = `translate(${(o.x - s[1]) * ech}px,${-Math.abs(Math.sin(m / 90)) * 5}px)${c ? ' scaleX(-1)' : ''}`; });
    const a = os.findIndex(o => o.arrive); alerte.hidden = a < 0; if (a >= 0) { const o = passants[a], y = (o.s[2] - o.s[3] * .6 - cam[1]) * ech; alerte.textContent = o.cri; alerte.style.top = Math.max(8, Math.min(sc.clientHeight - 50, y)) + 'px'; alerte.className = o.x2 < o.s[1] ? 'droite' : ''; }
    const [hx, hy] = r, l = n.hh * TAILLES[heros][0] / TAILLES[heros][1]; eh.style.transform = `translate(${hx * ech}px,${hy * ech}px)${tourne * SENS[heros] < 0 ? ' scaleX(-1)' : ''}`; eh.style.zIndex = Math.round(hy); pas(eh, marche, n.hh, bouge > 0);
    let bx = hx + l * .45, by = hy - n.hh + 6, bl = 74 + etat.sus.length * 9;
    if (n.souffle) { // près de quelqu'un, la bulle se pose au-dessus de sa tête au lieu de cacher son visage
      bx = hx; by = hy - n.corps + 30; bl = 118 + etat.sus.length * 5; const [d, i] = buts.map((b, i) => [Math.hypot(b[0] - hx, b[1] - hy), i]).sort((a, b) => a[0] - b[0])[0], q = Math.max(0, Math.min(1, (150 - d) / 90)), k = q * q * (3 - 2 * q);
      bx += (mesures[i][0] - bx) * k; by += (Math.max(100, mesures[i][1] - 4) - by) * k;
    }
    by += Math.sin(m / 220) * 5; bout = n.souffle ? [bx, by - 6] : [hx, hy - n.hh * .42]; bruit.style.width = bl / L * 100 + '%'; bruit.style.left = bx / L * 100 + '%'; bruit.style.top = by / H * 100 + '%';
    $$('.badge').forEach((e, i) => { // l'oreille d'un voisin hors de l'écran reste visible au bord
      const [bx, by] = oreilles[i + 1], b = 36, x = Math.max(cam[0] + b, Math.min(cam[0] + VW - b, bx)), y = Math.max(cam[1] + b, Math.min(cam[1] + VH - b, by)); e.style.left = x / L * 100 + '%'; e.style.top = y / H * 100 + '%'; e.style.opacity = etat.sus.includes(i) && (x !== bx || y !== by) ? 0 : 1; });
    if (cache) { touffe.style.width = n.hh * (n.souffle ? 1.5 : 1.6) / L * 100 + '%'; touffe.style.left = (n.souffle ? bx : hx) / L * 100 + '%'; touffe.style.top = (n.souffle ? by + 6 : hy + 14) / H * 100 + '%'; }
    appel.style.display = doigt || fini ? 'none' : ''; appel.style.width = n.hh * 1.15 / L * 100 + '%'; appel.style.left = hx / L * 100 + '%'; appel.style.top = (hy - n.hh / 2) / H * 100 + '%';
  }
  function attrape(i, o) {
    etat.coeurs--; etat.prises++; devant(1.2); joue('oh'); joue('pris', 1, 1, .2); vibre([60, 40, 90]); doigt = null; id = null; fige = .45; $('.conseil')?.remove();
    setTimeout(() => { if (etat.ecran === 'partie' && sc.isConnected) pris(i, o); }, 420);
  }
  const reprendre = () => { fermer(); r = [...abri]; mou = null; doute = 0; fige = 0; dire(); }, encore = () => aller({ ecran: 'partie', n: etat.n, defi: etat.defi });
  function pris() { const mort = etat.coeurs <= 0; ecranAttrape({ faits: etat.sus.length, total: niv.amis.length, temps, coeurs: etat.coeurs, score: etat.sus.length * 250, raison: mort && 'Plus de cœurs : le niveau recommence.', re: mort ? encore : reprendre, retour: 'niveaux', pause, film: mort || etat.prises < 2 }); }
  function tic(m) {
    boucle = requestAnimationFrame(tic); const dt = Math.min(.05, (m - der) / 1000 || 0); der = m; if (!voile.hidden) return;
    if (!fige && !fini && !distrait) t += lent ? dt * .35 : dt; lent = Math.max(0, lent - dt); cache = Math.max(0, cache - dt); sc.classList.toggle('lent', lent > 0); touffe.hidden = !cache; if (distrait) distrait = Math.max(0, distrait - dt); if (temps && !fini) temps += dt; const ps = niv.v.map(v => pose(v, t)), os = passants.map(o => passe(o, t)); bouge = Math.max(0, bouge - dt);
    if (!cam) placer(ps, os, m);
    if (!fige && !fini) {
      if (doigt) {
        temps ||= .001; const dx = doigt[0] / ech + cam[0] - prise[0] - r[0], dy = doigt[1] / ech + cam[1] - prise[1] - r[1], d = Math.hypot(dx, dy), long = Math.min(d, VITESSE * dt), nb = Math.ceil(long / 8), [ax, ay] = r;
        for (let i = 0; i < nb; i++) { const x = r[0] + dx / d * long / nb, y = r[1] + dy / d * long / nb; if (!mur(x, r[1], n)) r[0] = x; if (!mur(r[0], y, n)) r[1] = y; }
        const fait = Math.hypot(r[0] - ax, r[1] - ay); if (fait > .5) { marche += fait; bouge = .09; if (Math.abs(r[0] - ax) > .8) tourne = Math.sign(r[0] - ax); }
      }
      const p = etat.foyer, sauf = Math.hypot(r[0] - p[0], r[1] - p[1]) < ABRI, qui = sauf || distrait || cache ? -1 : ps.findIndex(v => vu(v, r[0], r[1], n)), choc = sauf ? -1 : os.findIndex(o => heurte(o, ...r));
      if (choc >= 0) attrape(0, passants[choc]); else if (qui >= 0) { doute += dt; if (doute > .14) attrape(qui); } else doute = 0;
      const q = tenu(r, n), an = anneau(), dernier = etat.noeuds.at(-1);
      if (!fige && !sauf && ciseaux.some(c => coupe(c, t, dernier, q))) { // le fil est coupé : on repart du dernier nœud, sans perdre de cœur
        chute = { p: dernier, q, m: creux(dernier, q), t: 0 }; joue('ciseaux'); vibre(40); doigt = null; id = null; r = [...abri]; mou = null; dit('Clac ! Les ciseaux ont coupé le fil.');
      } else if (!fige && an && Math.hypot(q[0] - an.x, q[1] - an.y) < ENFILE) { etat.enfiles++; etat.noeuds.push([an.x, an.y]); etat.foyer = [an.x, an.y + n.corps - 30]; abri = [...etat.foyer]; mou = null; joue('anneau'); vibre(20); dire(); }
      if (!fige && !anneau()) niv.amis.forEach((_, i) => { const a = buts[i + 1]; if (!etat.sus.includes(i) && Math.hypot(a[0] - r[0], a[1] - r[1]) < ATTRAPE) {
        etat.sus.push(i); etat.noeuds.push(cous[i + 1]); etat.foyer = a; abri = [...r]; $('.conseil')?.remove(); mou = null; rire(etat.sus.length); vibre(25); dire(1); if (etat.sus.length === niv.amis.length) { fini = true; doigt = null; setTimeout(() => { if (sc.isConnected) bravo(); }, 900); } } });
    }
    Object.assign(etat, { t, temps, r, abri }); placer(ps, os, m); peindre(ps);
  }
  const ou = e => { const b = sc.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  sc.onpointerdown = e => { if (fige || fini || id !== null || !cam) return; const q = ou(e), x = q[0] / ech + cam[0] - r[0], y = q[1] / ech + cam[1] - r[1]; if (Math.hypot(x, y + n.corps) > n.hh * .95) return; id = e.pointerId; sc.setPointerCapture(id); prise = [x, y]; doigt = q; };
  sc.onpointermove = e => { if (e.pointerId === id && doigt) doigt = ou(e); };
  sc.onpointerup = sc.onpointercancel = e => { if (e.pointerId !== id) return; id = null; doigt = null; }; // il s'arrête là où on le laisse
  lier('#ret', () => aller({ ecran: 'niveaux' })); lier('#pau', pause);
  const aide = (k, f) => lier('#' + k, () => { if (!etat.aides[k] || fini || fige) return; etat.aides[k]--; f(); dire(); });
  aide('amp', () => { distrait = 3; mot('« Regardez là-bas ! » Personne ne te voit pendant 3 secondes.'); }); aide('obs', () => { lent = 5; mot('Tu observes : tout ralentit pendant 5 secondes.'); }); aide('cac', () => { cache = 4; mot('Caché dans le buisson pendant 4 secondes !'); });
  function pause() { ecranPause({ objectifs: [[`Prévenir les voisins (${etat.sus.length}/${niv.amis.length})`, etat.sus.length === niv.amis.length], ['Garder ses 3 cœurs', etat.coeurs === 3]], encore, quitter: 'niveaux' }); }
  function bravo() {
    const n = etat.prises ? (etat.prises > 1 ? 1 : 2) : temps < niv.amis.length * 8 && Object.values(etat.aides).filter(a => !a).length < 2 ? 3 : 2, suite = etat.n + 1 < NIVEAUX.length, k = niv.rumeur.length; gagner('niveaux', niv.id, n);
    devant(1.8); joue('bravo'); joue('rires', .8, 1.1, .9); fete(); voile.className = ''; voile.hidden = false;
    voile.innerHTML = `<div class="panneau bravo" role="dialog" aria-label="Bravo"><div class="etoiles" role="img" aria-label="${n} étoiles sur 3">${[1, 2, 3].map(i => I.etoile(i <= n)).join('')}</div><h2>BRAVO !</h2><ol class="chaine">${niv.rumeur.map((x, i) => `<li style="animation-delay:${i * .3}s${i < k - 1 ? `;font-size:${15 + i * 4 / k}px` : ''}">${x}</li>`).join('')}</ol><p class="fin" style="animation-delay:${k * .3 + .5}s">${niv.fin}</p>
    <div class="foule">${['ado', 'tantie', 'fillette', 'papi', 'blond_carton'].map(p => img(p)).join('')}</div><nav><button class="r">MES RÉCOMPENSES</button><button class="j">REJOUER</button><button>PARTAGER</button></nav></div>`;
    const [a, b, c] = $$('nav button', voile); a.onclick = () => { clac(); ecranVictoire({ n, titre: etat.defi ? 'DÉFI DU JOUR RÉUSSI !' : `NIVEAU ${etat.n + 1} RÉUSSI !`, suite: etat.defi ? { ecran: 'partie', n: prochain() } : suite ? { ecran: 'partie', n: etat.n + 1 } : { ecran: 'niveaux' }, dire: c.onclick, fin: 'niveaux' }); }; b.onclick = () => { clac(); aller({ ecran: 'partie', n: etat.n }); }; c.onclick = () => { clac(); partager(`Tu connais la dernière ? ${niv.rumeur.at(-1)} (Kpakpato !, le jeu des rumeurs)`); };
  }
  dire(); boucle = requestAnimationFrame(tic);
  if (etat.sus.length === niv.amis.length) { fini = true; bravo(); } else if (etat.coeurs <= 0) pris(0);
}
function fete() { for (let i = 0; i < 44; i++) { const d = document.createElement('i'); d.className = 'confetti'; d.style.cssText = `left:${Math.random() * 100}%;background:${['#e0332c', '#ffc21a', '#58b947', '#58b4ee', '#ff8a3c', '#fff'][i % 6]};animation-duration:${1.8 + Math.random() * 1.8}s;animation-delay:${Math.random() * .5}s`; document.body.append(d); setTimeout(() => d.remove(), 4300); } }

document.addEventListener('contextmenu', e => e.preventDefault());
const chaud = window.claude?.hot; chaud?.snapshot?.(() => etat);
const demarrer = d => aller(d?.ecran && !(d.n >= (d.ecran === 'enquete' ? ENQUETES : NIVEAUX).length) ? d : { ecran: 'accueil' });
chaud?.ready ? chaud.ready(demarrer) : demarrer(chaud?.data);
}
