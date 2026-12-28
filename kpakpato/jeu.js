{
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const appli = $('#appli'), voile = $('#voile'), CLE = 'kpakpato-1';

/* ---------- Sauvegarde sur l'appareil ---------- */
let sauve = { niveaux: {}, son: true, musique: true, vibration: true };
try {
  const s = JSON.parse(localStorage.getItem(CLE) || '{}'); sauve = { ...sauve, ...s };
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
  ampoule: ic(`<path d="M9 18C9 15 5.500 14 5.500 9.500A6.500 6.500 0 0 1 18.500 9.500C18.500 14 15 15 15 18Z" fill="#ffe36b" ${N}/><path d="M9.500 21H14.500" ${N}/>`),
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

/* ---------- Sons et musique, fabriqués par le navigateur ---------- */
let ac;
function note(f, t, d, type = 'triangle', v = .15, f2) {
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + d);
    g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + .012); g.gain.exponentialRampToValueAtTime(.001, a + d); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + d + .02);
  } catch (e) {}
}
const son = (...a) => sauve.son && note(...a), clac = () => son(520, 0, .07), vibre = m => sauve.vibration && navigator.vibrate?.(m);
const rire = n => { for (let i = 0; i < 5; i++) son(300 * 1.1 ** n * (1 - i * .05), i * .09, .08, 'square', .05); son(520 * 1.1 ** n, 0, .2); };
const GAMME = [196, 220, 261.600, 293.700, 329.600, 392, 440, 523.300], AIR = [0, 2, 4, 5, 4, 2, 3, 1, 0, 4, 5, 7, 6, 5, 4, 2]; let temps8 = 0;
setInterval(() => { // une petite ritournelle, seulement après le premier toucher et quand la page est visible
  if (!sauve.musique || !ac || ac.state !== 'running' || document.hidden) return; const i = temps8++ % 32;
  if (i % 8 !== 7) note(GAMME[AIR[i % 16]] * (i > 15 && i % 4 === 0 ? 2 : 1), 0, .32, 'triangle', .035); if (i % 4 === 0) note(98 * (i % 16 > 7 ? 1.122 : 1), 0, .36, 'sine', .07); if (i % 4 === 2) note(1800, 0, .03, 'square', .008);
}, 230);
addEventListener('pointerdown', () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} });

/* ---------- Navigation ---------- */
let etat, boucle, obs, minut;
function mot(t) { const m = $('#mot'); m.textContent = t; m.classList.add('oui'); clearTimeout(minut); minut = setTimeout(() => m.classList.remove('oui'), 2300); }
function fermer() { voile.hidden = true; voile.className = ''; voile.innerHTML = ''; }
function aller(e) { $('#mot').classList.remove('oui'); cancelAnimationFrame(boucle); obs?.disconnect(); fermer(); etat = e; ({ accueil, parametres, niveaux, personnages, partie })[e.ecran](); }
const lier = (s, f, e = appli) => $$(s, e).forEach(b => b.onclick = v => { clac(); f(b, v); });
async function partager(t) { try { await navigator.clipboard.writeText(t); mot('Rumeur copiée ! Colle-la dans WhatsApp.'); } catch (e) { mot(t); } }

function accueil() {
  appli.innerHTML = `<section class="accueil"><h1 class="or">Kpakpato !</h1>${[[4, 21], [88, 19], [16, 30], [78, 31]].map(([x, y]) => `<svg class="brille" style="left:${x}%;top:${y}%" viewBox="0 0 24 24"><path d="M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0Z" fill="#ffe34a" stroke="#6b2f0c"/></svg>`).join('')}<div class="trio">${img('tantie')}${img('karim')}${img('papi')}</div>
  <button class="r jouer" id="b-jouer">JOUER</button><div class="deux"><button class="j" id="b-niv">NIVEAUX</button><button id="b-per">PERSONNAGES</button></div>
  <div class="coins"><button class="rond j" id="b-son" aria-label="Son">${I.son()}</button><button class="rond j" id="b-pub" aria-label="Partager">${I.partage}</button><button class="rond j" id="b-par" aria-label="Paramètres">${I.engrenage}</button></div></section>`;
  lier('#b-jouer', () => aller({ ecran: 'partie', n: prochain() })); lier('#b-niv', () => aller({ ecran: 'niveaux' })); lier('#b-per', () => aller({ ecran: 'personnages' })); lier('#b-par', () => aller({ ecran: 'parametres' }));
  lier('#b-son', b => { sauve.son = !sauve.son; sauve.musique = sauve.son; garder(); b.innerHTML = I.son(); });
  lier('#b-pub', () => partager('Tu connais la dernière ? Le vélo du quartier roule tout seul et il cherche quelqu’un ! (Kpakpato !, le jeu des rumeurs)'));
}

const TEXTES = {
  Langue: 'Le jeu est en français.',
  Aide: 'Pose le doigt sur celui qui marche et glisse : il te suit. Amène-le aux voisins qui tendent l’oreille. Ne passe jamais dans la lumière qui sort des yeux. Lève le doigt et il s’arrête : derrière un obstacle, personne ne le voit. Attention aussi à ceux qui foncent ! Dans certaines scènes, un fil relie ceux qui savent : passe-le dans l’anneau doré, et évite les ciseaux qui le coupent. L’ampoule détourne les regards pendant 3 secondes.',
  'Confidentialité': 'Le jeu ne te demande ni nom, ni compte, ni e-mail. Ta progression reste sur cet appareil.',
};
function reglages(e, fin) { // sert à la page Paramètres et à la pause
  e.innerHTML = `<div class="reglages"><div class="panneau reglages" style="margin:0"><div class="trois">${[['son', 'Son'], ['musique', 'Musique'], ['vibration', 'Vibration']].map(([k, t]) => `<label>${t}<input type="checkbox" role="switch" id="r-${k}" data-k="${k}" ${sauve[k] ? 'checked' : ''}></label>`).join('')}</div>
  <div class="trois">${[['Langue', I.globe], ['Aide', I.aide], ['Confidentialité', I.cadenas]].map(([t, i]) => `<button class="lien" data-t="${t}">${i}${t}</button>`).join('')}</div><p class="texte" role="status"></p></div><button class="r">FERMER</button></div>`;
  $$('input', e).forEach(c => c.onchange = () => { sauve[c.dataset.k] = c.checked; garder(); clac(); if (c.dataset.k === 'vibration') vibre(40); });
  lier('.lien', b => {
    const p = $('.texte', e); p.textContent = TEXTES[b.dataset.t]; if (b.dataset.t === 'Aide') p.insertAdjacentHTML('afterbegin', img('scene_quatre', 'class="exemple"'));
    if (b.dataset.t === 'Confidentialité') { const x = document.createElement('button'); x.className = 'r'; x.style.cssText = 'display:block;margin:14px auto 0;font-size:18px;min-height:48px'; x.textContent = 'Effacer ma progression'; let sur = false; x.onclick = () => { if (!sur) { sur = true; x.textContent = 'Toucher encore pour tout effacer'; return; } sauve.niveaux = {}; garder(); p.textContent = 'Ta progression est effacée.'; }; p.append(x); }
  }, e);
  lier('.reglages>.r', fin, e);
}
function parametres() {
  appli.innerHTML = `<section class="page"><div class="barre"><button class="rond" id="ret" aria-label="Retour">${I.retour}</button><h2 class="or">PARAMÈTRES</h2></div><div id="corps"></div></section>`;
  reglages($('#corps'), () => aller({ ecran: 'accueil' })); lier('#ret', () => aller({ ecran: 'accueil' }));
}

const ZIG = [[450, 1920], [220, 1800], [430, 1660], [680, 1530], [500, 1390], [260, 1270], [450, 1130], [690, 1040], [600, 950], [380, 920], [230, 830], [440, 760]];
const SERRE = d => Array.from({ length: 12 }, (_, i) => [450 + d * 260 * [0, 1, 0, -1][i % 4], 1950 - i * 80]);
const CARTE = [ // de bas en haut
  ['fond_parc', [[130, 1920], [250, 1760], [480, 1600], [690, 1440], [720, 1240], [570, 1080], [385, 985], [270, 845], [500, 745], [690, 625], [500, 535], [310, 435], [510, 335]]],
  ['fond_marche', [[450, 1950], [230, 1870], [420, 1770], [660, 1700], [700, 1570], [470, 1510], [230, 1430], [250, 1290], [480, 1220], [700, 1130], [560, 1000], [350, 920]]],
  ['fond_rue', [[300, 1960], [560, 1900], [720, 1790], [500, 1720], [240, 1660], [180, 1530], [410, 1460], [660, 1410], [730, 1280], [500, 1220], [250, 1160], [440, 1050]]],
  ['fond_place', ZIG], ['fond_terrasse', SERRE(1)], ['fond_arret', SERRE(-1)],
];
CARTE.push(...CARTE, CARTE[0], CARTE[1]); // et le chemin repart du parc
const HC = 2040 * CARTE.length, ETAPES = CARTE.flatMap(([, l], i) => l.map(([x, y]) => [x, y + HC - 2040 * (i + 1)]));
function niveaux() {
  appli.innerHTML = `<section class="page"><div class="barre"><button class="rond" id="ret" aria-label="Retour">${I.retour}</button><h2 class="or">NIVEAUX</h2></div><div class="carte"><div style="aspect-ratio:900/${HC}">${CARTE.map(([n], i) => img(n, `class="fond" loading="lazy" style="height:${100.04 / CARTE.length}%;top:${100 - 100 / CARTE.length * (i + 1)}%"`)).join('')}<svg class="fond" viewBox="0 0 900 ${HC}"><path d="M${ETAPES.slice(12, NIVEAUX.length).join('L')}" fill="none" stroke="#fffbe9" stroke-width="12" stroke-dasharray="4 30" stroke-linecap="round"/></svg>
  ${NIVEAUX.map((n, i) => { const [x, y] = ETAPES[i], o = ouvert(i), e = sauve.niveaux[n.id] || 0; return `<button class="noeud ${o && !e ? 'ici' : ''}" data-i="${i}" ${o ? '' : 'disabled'} style="left:${x / 9}%;top:${y / HC * 100}%" aria-label="Niveau ${i + 1}, ${n.nom}${o ? '' : ', fermé'}">${o ? i + 1 : I.cadenas}</button>${o ? `<div class="sous" style="left:${x / 9}%;top:${(y + 56) / HC * 100}%">${[1, 2, 3].map(k => I.etoile(k <= e)).join('')}</div>` : ''}`; }).join('')}</div></div></section>`;
  lier('#ret', () => aller({ ecran: 'accueil' })); lier('.noeud', b => aller({ ecran: 'partie', n: +b.dataset.i })); ($('.noeud.ici') || $('.noeud')).scrollIntoView({ block: 'center' });
}
function personnages() {
  const vus = new Map(); NIVEAUX.forEach(n => [n.depart, ...n.amis, ...n.v.map(v => v.s), ...(n.o || []).map(o => o.s)].filter(s => !s.visage && s.length).forEach(([p]) => vus.set(p, vus.get(p) || !!sauve.niveaux[n.id])));
  const l = [...vus].sort((a, b) => b[1] - a[1]);
  appli.innerHTML = `<section class="page"><div class="barre"><button class="rond" id="ret" aria-label="Retour">${I.retour}</button><h2 class="or">PERSONNAGES</h2></div><div class="album">${l.map(([p, o]) => `<div class="fiche ${o ? '' : 'non'}">${img(p, 'loading="lazy"')}${o ? GENS[p][2] : '? ? ?' + I.cadenas}</div>`).join('')}</div></section>`;
  lier('#ret', () => aller({ ecran: 'accueil' }));
}

/* ---------- Partie ---------- */
function partie() {
  const niv = NIVEAUX[etat.n], n = preparer(niv), { L, H } = n, nuit = niv.nuit, tous = [niv.depart, ...niv.amis], tetes = tous.map(visage), buts = tous.map(butDe), passants = niv.o || [], heros = niv.heros || 'garcon', ciseaux0 = niv.ciseaux?.length, anneau0 = niv.anneaux?.length;
  Object.assign(etat, { sus: [], coeurs: 3, prises: 0, aides: 2, ...etat }); // sus = voisins prévenus, dans l'ordre
  const boite = (s, c = '', d = '', dans = '') => { const [x, y, l, h] = cadre(s); return `<div class="perso ${c}" ${d} style="left:${x / L * 100}%;top:${y / H * 100}%;width:${l / L * 100}%;height:${h / H * 100}%;z-index:${Math.round(s[2])}">${dans || img(s[0])}</div>`; };
  const marcheur = p => { const [y, x] = JAMBES[p].map(v => v * 100); return `<i class="ombre"></i>${img(p, `class="jambe" style="clip-path:inset(${y - 5}% ${100 - x}% 0 0)"`)}${img(p, `class="jambe" style="clip-path:inset(${y - 5}% 0 0 ${x}%)"`)}${img(p, `class="corps" style="clip-path:inset(0 0 ${100 - y}% 0)"`)}`; };
  const echelle = ([x, y, h]) => boite(['echelle', x, y, h]).replace(/z-index:\d+/, 'z-index:1');
  appli.innerHTML = `<section class="colonne"><div class="hud"><button class="rond" id="ret" aria-label="Retour aux niveaux">${I.retour}</button><div class="bulle"><span role="status"></span>${coeurs(etat.coeurs)}</div><button class="rond j" id="amp" aria-label="Détourner les regards">${I.ampoule}</button><button class="rond j" id="pau" aria-label="Pause">${I.pause}</button></div>
  <div class="partie"><div class="scene"><div class="monde">${img(n.img, 'class="fond"')}${(niv.echelles || []).map(echelle).join('')}${niv.m.map(s => boite(s)).join('')}${tous.map((s, i) => s.visage ? '' : boite(s, 'ami', `data-i="${i}"`)).join('')}${niv.v.map((v, i) => v.yeux ? '' : boite(v.s, 'vic', `data-i="${i}"`, v.type === 'ronde' && JAMBES[v.s[0]] ? marcheur(v.s[0]) : '')).join('')}${passants.map((o, i) => boite(o.s, 'passant', `data-i="${i}"`)).join('')}${n.souffle ? '<div class="heros"></div>' : boite([heros, 0, 0, n.hh], 'heros', '', marcheur(heros))}</div><canvas></canvas><div class="monde dessus"><div id="badges"></div><div id="appel"></div>${BRUIT}</div><div id="alerte" hidden></div>
  ${etat.n === 0 && !sauve.niveaux.velo ? '<div class="conseil">Glisse le doigt : le garçon marche jusqu’aux voisins qui tendent l’oreille. Évite la lumière !</div>' : n.souffle && !sauve.niveaux[niv.id] ? `<div class="conseil">${ciseaux0 ? 'Attention aux ciseaux : ils coupent le fil !' : anneau0 ? 'Passe d’abord le fil dans l’anneau doré !' : 'Ici, c’est le mot qui voyage : glisse la bouche de bouche à oreille !'}</div>` : ''}</div></div></section>`;
  const zone = $('.partie'), sc = $('.scene'), mondes = $$('.monde'), cv = $('canvas'), cx = cv.getContext('2d'), bruit = $('#bruit'), appel = $('#appel'), alerte = $('#alerte'), eh = $('.heros'), vics = niv.v.map((_, i) => $(`.vic[data-i="${i}"]`)), eps = $$('.passant');
  const ombre = document.createElement('canvas'), ox = ombre.getContext('2d');
  let t = etat.t || 0, temps = etat.temps || 0, der = 0, doigt = null, prise = [0, 0], r = etat.r || debutDe(tous[0]), abri = etat.abri || r, mou = null, doute = 0, fige = 0, distrait = 0, fini = false, id = null, marche = 0, bouge = 0, tourne = 1, ech = 1, VW = L, VH = H, cam = null;
  const mesures = tous.map(s => mesure(s, n)), cous = tous.map(s => nouer(s, n)), taille = d => Math.max(38, Math.min(n.hh > 200 ? 50 : 58, d * .8)), ciseaux = niv.ciseaux || [];
  const oreilles = mesures.map(([x, y, d]) => { const q = taille(d) / 2 + 6; return [Math.max(q, Math.min(L - q, x + d * .95)), Math.max(q, y + d * .05)]; });
  etat.noeuds ||= [cous[0]]; etat.foyer ||= buts[0]; etat.enfiles ||= 0; let bout = etat.noeuds.at(-1), chute = null; // noeuds = là où le fil est déjà attaché, foyer = le dernier endroit sûr
  const anneau = () => { const a = (niv.anneaux || [])[etat.enfiles]; return a && a.k === etat.sus.length ? a : null; };
  function dit(texte) { $('.conseil')?.remove(); const e = document.createElement('div'); e.className = 'conseil'; e.textContent = texte; sc.append(e); setTimeout(() => e.remove(), 2200); }
  function caler() { // le lieu est plus grand que l'écran : la vue suit celui qui marche
    const l = zone.clientWidth, h = zone.clientHeight, d = Math.min(devicePixelRatio || 1, 2); ech = L > H ? h / H : Math.min(l, h * .72) / L; const w = Math.floor(Math.min(l, L * ech)), g = Math.floor(Math.min(h, H * ech)); VW = w / ech; VH = g / ech;
    sc.style.width = w + 'px'; sc.style.height = g + 'px'; cv.width = w * d; cv.height = g * d; ombre.width = Math.ceil(VW / 2); ombre.height = Math.ceil(VH / 2); mondes.forEach(m => { m.style.width = L * ech + 'px'; m.style.height = H * ech + 'px'; });
  }
  caler(); obs = new ResizeObserver(caler); obs.observe(zone);
  function dire(saut) {
    const b = $('.bulle'); $('span', b).textContent = niv.rumeur[etat.sus.length]; $('.coeurs', b).outerHTML = coeurs(etat.coeurs); if (saut) { b.classList.remove('saute'); void b.offsetWidth; b.classList.add('saute'); }
    $$('.ami').forEach(a => a.classList.toggle('su', a.dataset.i === '0' || etat.sus.includes(a.dataset.i - 1)));
    $('#badges').innerHTML = niv.amis.map((a, i) => { const su = etat.sus.includes(i), p = oreilles[i + 1]; return `<div class="badge ${su ? 'ok' : anneau() ? 'attend' : ''}" style="width:${taille(mesures[i + 1][2]) / L * 100}%;left:${p[0] / L * 100}%;top:${p[1] / H * 100}%">${su ? I.ok : I.oreille}</div>`; }).join('');
    $('#amp').disabled = !etat.aides; $('#amp').style.opacity = etat.aides ? 1 : .45;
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
    const [g, dr, co] = $$('img', e); if (!co) return; const f = actif ? Math.sin(d / (h * .1)) : 0; g.style.transform = `translateY(${-Math.max(0, f) * 6}%) rotate(${f * 2.5}deg)`; dr.style.transform = `translateY(${-Math.max(0, -f) * 6}%) rotate(${f * 2.5}deg)`; co.style.transform = `translateY(${-(1 - Math.abs(f)) * (actif ? 1.4 : 0)}%) rotate(${f * 1.6}deg)`;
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
    appel.style.display = doigt || fini ? 'none' : ''; appel.style.width = n.hh * 1.15 / L * 100 + '%'; appel.style.left = hx / L * 100 + '%'; appel.style.top = (hy - n.hh / 2) / H * 100 + '%';
  }
  function attrape(i, o) {
    etat.coeurs--; etat.prises++; son(330, 0, .16, 'sawtooth', .12); son(220, .16, .5, 'sawtooth', .13, 80); vibre([60, 40, 90]); doigt = null; id = null; fige = .45; $('.conseil')?.remove();
    setTimeout(() => { if (etat.ecran === 'partie' && sc.isConnected) pris(i, o); }, 420);
  }
  function pris(i, o) {
    const d = o ? null : niv.v[i], dessin = d && !d.s.length && d.yeux, s = dessin ? ['fond_' + niv.fond] : [{ karim_ascenseur: 'karim' }[(o || niv.v[i]).s[0]] || (o || niv.v[i]).s[0]], [iw, ih] = TAILLES[s[0]], [fx, fy] = dessin ? [dessin[0] / L, dessin[1] / H] : GENS[s[0]], mort = etat.coeurs <= 0; voile.className = 'pris'; voile.hidden = false;
    voile.innerHTML = `<div class="rayons"></div><svg class="boum" viewBox="-100 -100 200 200"><path d="${Array.from({ length: 36 }, (_, i) => { const a = i * Math.PI / 18, d = i % 2 ? 62 : 84 + (i * 7) % 15; return (i ? 'L' : 'M') + (Math.cos(a) * d).toFixed(1) + ' ' + (Math.sin(a) * d).toFixed(1); }).join('')}Z" fill="#ffc21a" stroke="#b3200f" stroke-width="3" stroke-linejoin="round"/></svg><section role="alertdialog" aria-label="Pris"><h2>${o ? o.cri : 'QUI PARLE DE MOI ?!'}</h2><div class="gros">${img(s[0])}</div>${coeurs(etat.coeurs)}<button class="j">${mort ? 'RECOMMENCER' : 'RÉESSAYER'}</button><button class="b">ACCUEIL</button></section>`;
    const g = $('.gros', voile), im = $('img', g), z = dessin ? g.clientHeight / (dessin[2] * iw / L * 7.5) : g.clientHeight / (ih * .52) * (ih > 440 ? 1 : .9); im.style.width = iw * z + 'px'; im.style.left = g.clientWidth / 2 - iw * z * fx + 'px'; im.style.top = g.clientHeight * .5 - ih * z * fy + 'px';
    const [a, b] = $$('button', voile); a.onclick = () => { clac(); if (mort) return aller({ ecran: 'partie', n: etat.n }); fermer(); r = [...abri]; mou = null; doute = 0; fige = 0; dire(); }; b.onclick = () => { clac(); aller({ ecran: 'accueil' }); };
  }
  function tic(m) {
    boucle = requestAnimationFrame(tic); const dt = Math.min(.05, (m - der) / 1000 || 0); der = m; if (!voile.hidden) return;
    if (!fige && !fini && !distrait) t += dt; if (distrait) distrait = Math.max(0, distrait - dt); if (temps && !fini) temps += dt; const ps = niv.v.map(v => pose(v, t)), os = passants.map(o => passe(o, t)); bouge = Math.max(0, bouge - dt);
    if (!cam) placer(ps, os, m);
    if (!fige && !fini) {
      if (doigt) {
        temps ||= .001; const dx = doigt[0] / ech + cam[0] - prise[0] - r[0], dy = doigt[1] / ech + cam[1] - prise[1] - r[1], d = Math.hypot(dx, dy), long = Math.min(d, VITESSE * dt), nb = Math.ceil(long / 8), [ax, ay] = r;
        for (let i = 0; i < nb; i++) { const x = r[0] + dx / d * long / nb, y = r[1] + dy / d * long / nb; if (!mur(x, r[1], n)) r[0] = x; if (!mur(r[0], y, n)) r[1] = y; }
        const fait = Math.hypot(r[0] - ax, r[1] - ay); if (fait > .5) { marche += fait; bouge = .09; if (Math.abs(r[0] - ax) > .8) tourne = Math.sign(r[0] - ax); }
      }
      const p = etat.foyer, sauf = Math.hypot(r[0] - p[0], r[1] - p[1]) < ABRI, qui = sauf || distrait ? -1 : ps.findIndex(v => vu(v, r[0], r[1], n)), choc = sauf ? -1 : os.findIndex(o => heurte(o, ...r));
      if (choc >= 0) attrape(0, passants[choc]); else if (qui >= 0) { doute += dt; if (doute > .14) attrape(qui); } else doute = 0;
      const q = tenu(r, n), an = anneau(), dernier = etat.noeuds.at(-1);
      if (!fige && !sauf && ciseaux.some(c => coupe(c, t, dernier, q))) { // le fil est coupé : on repart du dernier nœud, sans perdre de cœur
        chute = { p: dernier, q, m: creux(dernier, q), t: 0 }; son(1900, 0, .05, 'square', .09); son(1300, .07, .06, 'square', .09); vibre(40); doigt = null; id = null; r = [...abri]; mou = null; dit('Clac ! Les ciseaux ont coupé le fil.');
      } else if (!fige && an && Math.hypot(q[0] - an.x, q[1] - an.y) < ENFILE) { etat.enfiles++; etat.noeuds.push([an.x, an.y]); etat.foyer = [an.x, an.y + n.corps - 30]; abri = [...etat.foyer]; mou = null; son(880, 0, .12, 'sine', .15); son(1320, .1, .2, 'sine', .15); vibre(20); dire(); }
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
  lier('#amp', () => { if (!etat.aides || distrait || fini) return; etat.aides--; distrait = 3; dire(); mot('« Regardez là-bas ! » Personne ne te voit pendant 3 secondes.'); });
  function pause() {
    voile.className = ''; voile.hidden = false; voile.innerHTML = `<div class="panneau pause" role="dialog" aria-label="Pause"><h2>PAUSE</h2><button class="v">REPRENDRE</button><button class="j">RECOMMENCER</button><button class="r">ACCUEIL</button><div class="deuxr"><button class="rond j" aria-label="Son">${I.son()}</button><button class="rond j" aria-label="Paramètres">${I.engrenage}</button></div></div>`;
    const [a, b, c, d, e] = $$('button', voile); a.onclick = () => { clac(); fermer(); }; b.onclick = () => { clac(); aller({ ecran: 'partie', n: etat.n }); }; c.onclick = () => { clac(); aller({ ecran: 'accueil' }); };
    d.onclick = () => { sauve.son = !sauve.son; garder(); d.innerHTML = I.son(); clac(); }; e.onclick = () => { clac(); voile.innerHTML = '<div style="width:min(96vw,560px)"></div>'; reglages(voile.firstChild, pause); };
  }
  function bravo() {
    const n = etat.prises ? (etat.prises > 1 ? 1 : 2) : temps < niv.amis.length * 7 && etat.aides === 2 ? 3 : 2, suite = etat.n + 1 < NIVEAUX.length, k = niv.rumeur.length; sauve.niveaux[niv.id] = Math.max(n, sauve.niveaux[niv.id] || 0); garder();
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => son(f, i * .12, .26)); fete(); voile.className = ''; voile.hidden = false;
    voile.innerHTML = `<div class="panneau bravo" role="dialog" aria-label="Bravo"><div class="etoiles" role="img" aria-label="${n} étoiles sur 3">${[1, 2, 3].map(i => I.etoile(i <= n)).join('')}</div><h2>BRAVO !</h2><ol class="chaine">${niv.rumeur.map((x, i) => `<li style="animation-delay:${i * .3}s${i < k - 1 ? `;font-size:${15 + i * 4 / k}px` : ''}">${x}</li>`).join('')}</ol><p class="fin" style="animation-delay:${k * .3 + .5}s">${niv.fin}</p>
    <div class="foule">${['ado', 'tantie', 'fillette', 'papi', 'blond_carton'].map(p => img(p)).join('')}</div><nav><button class="r">${suite ? 'SUIVANT' : 'NIVEAUX'}</button><button class="j">REJOUER</button><button>PARTAGER</button></nav></div>`;
    const [a, b, c] = $$('nav button', voile); a.onclick = () => { clac(); aller(suite ? { ecran: 'partie', n: etat.n + 1 } : { ecran: 'niveaux' }); }; b.onclick = () => { clac(); aller({ ecran: 'partie', n: etat.n }); }; c.onclick = () => { clac(); partager(`Tu connais la dernière ? ${niv.rumeur.at(-1)} (Kpakpato !, le jeu des rumeurs)`); };
  }
  dire(); boucle = requestAnimationFrame(tic);
  if (etat.sus.length === niv.amis.length) { fini = true; bravo(); } else if (etat.coeurs <= 0) pris(0);
}
function fete() { for (let i = 0; i < 44; i++) { const d = document.createElement('i'); d.className = 'confetti'; d.style.cssText = `left:${Math.random() * 100}%;background:${['#e0332c', '#ffc21a', '#58b947', '#58b4ee', '#ff8a3c', '#fff'][i % 6]};animation-duration:${1.8 + Math.random() * 1.8}s;animation-delay:${Math.random() * .5}s`; document.body.append(d); setTimeout(() => d.remove(), 4300); } }

document.addEventListener('contextmenu', e => e.preventDefault());
const chaud = window.claude?.hot; chaud?.snapshot?.(() => etat);
const demarrer = d => aller(d?.ecran && !(d.n >= NIVEAUX.length) ? d : { ecran: 'accueil' });
chaud?.ready ? chaud.ready(demarrer) : demarrer(chaud?.data);
}
