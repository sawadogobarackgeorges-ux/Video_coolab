{
const $ = (s, e = document) => e.querySelector(s);
const appli = $('#appli'), voile = $('#voile'), CLE = 'tchie-differences-1';

/* ---------- Niveaux ---------- */
// Deux tours des scènes : 5 différences bien visibles, puis 7 autres plus fines.
const touche = (a, b, m = 6) => a[0] - m < b[0] + b[2] && b[0] - m < a[0] + a[2] && a[1] - m < b[1] + b[3] && b[1] - m < a[1] + a[3];
function choisir(nom, combien, exclus) {
  const pris = [];
  for (const id of SCENES[nom].ordre) if (pris.length < combien && !exclus.includes(id) && !pris.some(p => touche(REPERES[nom][p], REPERES[nom][id]))) pris.push(id);
  return pris;
}
const NOMS = Object.keys(SCENES), NIVEAUX = [];
for (const n of NOMS) NIVEAUX.push({ scene: n, diffs: choisir(n, 5, []) });
NOMS.forEach((n, i) => NIVEAUX.push({ scene: n, diffs: choisir(n, 7, NIVEAUX[i].diffs) }));

/* ---------- Sauvegarde (sur l'appareil) ---------- */
let sauve = { etoiles: {}, puzzles: {}, son: true, taille: 3 };
try { sauve = { ...sauve, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch (e) {}
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(sauve)); } catch (e) {} };

/* ---------- Images ---------- */
const cache = {};
const image = (nom, act = []) => cache[nom + act] ??= 'data:image/svg+xml,' + encodeURIComponent(rendre(nom, act));
const svg = (vb, s, x = '') => `<svg viewBox="${vb}" aria-hidden="true" ${x}>${s}</svg>`;
const IC = {
  retour: svg('0 0 24 24', '<path d="M15 4L7 12L15 20" fill="none" stroke="#2a1722" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'),
  son: () => svg('0 0 24 24', `<path d="M3 9H7L13 4V20L7 15H3Z" fill="#2a1722"/><path d="${sauve.son ? 'M16 8Q19 12 16 16M18.500 5Q24 12 18.500 19' : 'M16 9L22 15M22 9L16 15'}" fill="none" stroke="#2a1722" stroke-width="2.600" stroke-linecap="round"/>`),
  loupe: svg('0 0 24 24', '<circle cx="10" cy="10" r="6.500" fill="#8fdcef" stroke="#2a1722" stroke-width="3"/><path d="M15 15L21 21" stroke="#2a1722" stroke-width="4" stroke-linecap="round"/>'),
  oeil: svg('0 0 24 24', '<path d="M2 12Q12 1 22 12Q12 23 2 12Z" fill="#fff" stroke="#2a1722" stroke-width="2.600"/><circle cx="12" cy="12" r="4" fill="#2a1722"/>'),
  coeur: p => svg('0 0 24 24', `<path d="M12 21C-2 12 4 1 12 7C20 1 26 12 12 21Z" fill="${p ? '#ff5a5a' : '#00000040'}" stroke="#2a1722" stroke-width="2.500"/>`),
  etoile: p => svg('0 0 24 24', `<path d="M12 2L15 9L22 9.500L16.700 14L18.500 21.500L12 17.300L5.500 21.500L7.300 14L2 9.500L9 9Z" fill="${p ? '#ffc21a' : '#d9cdb4'}" stroke="#2a1722" stroke-width="2" stroke-linejoin="round"/>`),
  croix: svg('0 0 56 56', '<path d="M12 12L44 44M44 12L12 44" stroke="#2a1722" stroke-width="17" stroke-linecap="round"/><path d="M12 12L44 44M44 12L12 44" stroke="#e8402a" stroke-width="9" stroke-linecap="round"/>'),
  cadenas: svg('0 0 24 24', '<path d="M7 11V8A5 5 0 0 1 17 8V11" fill="none" stroke="#2a1722" stroke-width="3"/><rect x="4" y="10" width="16" height="12" rx="3" fill="#ffc21a" stroke="#2a1722" stroke-width="2"/><circle cx="12" cy="16" r="2" fill="#2a1722"/>', 'class="cadenas"'),
};
const etoiles = n => `<span class="etoiles" role="img" aria-label="${n} étoiles sur 3" style="padding:0;flex-direction:row">${[1, 2, 3].map(i => IC.etoile(i <= n)).join('')}</span>`;

/* ---------- Sons (fabriqués par le navigateur) ---------- */
let ac;
function note(f, t, d, type = 'triangle', v = .16, f2) {
  if (!sauve.son) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + d);
    g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + .012); g.gain.exponentialRampToValueAtTime(.001, a + d);
    o.connect(g).connect(ac.destination); o.start(a); o.stop(a + d + .02);
  } catch (e) {}
}
const SON = {
  bon: () => [660, 880, 1175].forEach((f, i) => note(f, i * .07, .22)),
  faux: () => note(200, 0, .3, 'sawtooth', .12, 90),
  clic: () => note(520, 0, .07),
  pose: () => { note(392, 0, .1); note(588, .06, .14); },
  gagne() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * .12, .26)); for (let i = 0; i < 9; i++) note(i % 2 ? 400 : 450, .95 + i * .06, .075, 'sawtooth', .07); }, // la chèvre bêle
};

/* ---------- Écrans ---------- */
let obs;
let etat = { ecran: 'accueil' };
const fond = c => document.body.style.setProperty('--fond', c);
function clic(sel, f) { appli.querySelectorAll(sel).forEach(b => b.onclick = e => { SON.clic(); f(b, e); }); }
function aller(e) { obs?.disconnect(); voile.hidden = true; etat = e; ({ accueil, liste, partie, puzzles, puzzle })[e.ecran](); }

function accueil() {
  fond('#ffc21a');
  const loupe = `<g transform="translate(300 300) rotate(12)">${L('M0 74V178', K, 34) + L('M0 74V178', '#e8402a', 20) + C(0, 0, 78, '#c9f1fa', 20) + C(0, 0, 78, 'none', 8).replace(K, '#e8402a') + G(4, 6, 2, E(0, 0, 15, 19, '#ffd45c', 4) + R(-11, -5, 22, 9, 4, K, 0))}</g>`;
  appli.innerHTML = `<section class="accueil"><header><h1>Tchié !</h1><p>Tu vois la différence ?</p></header>
  ${svg('0 0 800 620', DEFS + C(400, 400, 330, '#ff8a1f', 0) + perso(620, 330, 1.05, { haut: 'url(#wax2)', manche: '#0f7f8c', cheveux: 'foulard', cc: '#e8402a', bouche: 'rire', boucle: '#ffd01f', r: [-6, 4], bas: 'pagne', cbas: 'url(#wax2)', b: ['M-78 40Q-140 100 -110 190', 'M78 40Q170 20 130 -60'] }) + perso(150, 400, .82, { haut: '#e8402a', peau: '#6b3a20', yeux: 'grand', bouche: 'o', r: [6, 2], bas: 'short', b: ['M-78 40Q-140 110 -90 190', 'M78 40Q120 90 96 170'], sur: TX(0, 150, '10', 90, '#fff') }) + G(440, 440, 1.35, chevre({ court: 1 })) + loupe, 'class="heros"')}
  <nav><button class="fort" id="b-diff">Différences</button><button class="fort second" id="b-puz">Puzzle</button></nav>
  <button class="rond" id="b-son" aria-label="Son">${IC.son()}</button></section>`;
  clic('#b-diff', () => aller({ ecran: 'liste' })); clic('#b-puz', () => aller({ ecran: 'puzzles' }));
  clic('#b-son', b => { sauve.son = !sauve.son; garder(); b.innerHTML = IC.son(); });
}

function liste() {
  fond('#ffc21a');
  appli.innerHTML = `<section class="liste"><div class="barre"><button class="rond" id="b-ret" aria-label="Retour">${IC.retour}</button><h2>Choisis un niveau</h2></div><div class="grille">${NIVEAUX.map((n, i) => {
    const ouvert = !i || sauve.etoiles[i - 1];
    return `<button class="carte" data-i="${i}" ${ouvert ? '' : 'disabled'}><img src="${image(n.scene)}" alt="">${ouvert ? '' : IC.cadenas}<span>${i + 1}. ${SCENES[n.scene].titre}<br>${n.diffs.length} différences ${etoiles(sauve.etoiles[i] || 0)}</span></button>`;
  }).join('')}</div></section>`;
  clic('#b-ret', () => aller({ ecran: 'accueil' })); clic('.carte', b => aller({ ecran: 'partie', n: +b.dataset.i }));
}

/* ---------- Jeu des différences ---------- */
const CRIS = ['Tchié !', 'Bien vu !', 'Quel œil !', 'C’est fort !', 'Tu vois clair !', 'Trop facile !', 'Aïe aïe aïe !'];
function taillePlanches(zone, nb, reserve = 0) {
  const l = zone.clientWidth - 16, h = zone.clientHeight - 8 - reserve;
  const cote = nb === 2 && l / h > 1.34, dl = nb === 2 && cote ? (l - 10) / 2 : l, dh = nb === 2 && !cote ? (h - 10) / 2 : h;
  const w = Math.floor(Math.min(dl, dh * 4 / 3, 1500));
  return { cote, w, h: Math.floor(w * .75) };
}
function partie() {
  const niv = NIVEAUX[etat.n], sc = SCENES[niv.scene], boites = niv.diffs.map(d => REPERES[niv.scene][d]);
  Object.assign(etat, { trouves: [], coeurs: 5, indices: 3, fautes: 0, ...etat });
  fond(sc.fond);
  appli.innerHTML = `<section class="partie"><div class="barre"><button class="rond" id="b-ret" aria-label="Retour">${IC.retour}</button><div><small>Niveau ${etat.n + 1}</small><h2>${sc.titre}</h2></div><button class="rond" id="b-loupe" aria-label="Revoir l’image entière" hidden>${IC.oeil}</button></div>
  <div class="planches">${[[], niv.diffs].map((d, i) => `<div class="planche"><div class="toile"><img src="${image(niv.scene, d)}" alt="${sc.titre}, image ${i + 1}"></div></div>`).join('')}</div>
  <div class="pied"><div class="points" role="status"></div><div class="coeurs"></div><button id="b-ind">${IC.loupe}<b></b></button></div></section>`;
  const zone = $('.planches'), pl = [...appli.querySelectorAll('.planche')], toiles = pl.map(p => $('.toile', p));
  let vue = { z: 1, x: 0, y: 0 }, fini = false;

  const caler = () => { const t = taillePlanches(zone, 2); zone.classList.toggle('large', t.cote); pl.forEach(p => { p.style.width = t.w + 'px'; p.style.height = t.h + 'px'; }); };
  caler(); observer(zone, () => { caler(); vue = { z: 1, x: 0, y: 0 }; bouger(); });
  function bouger() {
    const w = pl[0].clientWidth, h = pl[0].clientHeight;
    vue.z = Math.max(1, Math.min(4, vue.z)); vue.x = Math.min(0, Math.max(w - w * vue.z, vue.x)); vue.y = Math.min(0, Math.max(h - h * vue.z, vue.y));
    toiles.forEach(t => t.style.transform = `translate(${vue.x}px,${vue.y}px) scale(${vue.z})`); const o = $('#b-loupe'); if (o) o.hidden = vue.z < 1.02;
  }
  const zoomer = (k, px, py) => { const z = Math.max(1, Math.min(4, vue.z * k)), q = z / vue.z; vue.x = px - (px - vue.x) * q; vue.y = py - (py - vue.y) * q; vue.z = z; bouger(); };
  const marque = (classe, [x, y, l, h], marge) => toiles.map(t => {
    const d = document.createElement('div'), W = Math.max(l + marge * 2, 84), H = Math.max(h + marge * 2, 84);
    d.className = classe; d.style.cssText = `left:${(x + l / 2 - W / 2) / 12}%;top:${(y + h / 2 - H / 2) / 9}%;width:${W / 12}%;height:${H / 9}%` + (l > 600 ? ';border-radius:20px' : ''); t.append(d); return d;
  });
  function tableau() {
    $('.points').innerHTML = boites.map((_, i) => `<i class="${i < etat.trouves.length ? 'ok' : ''}"></i>`).join(''); $('.points').setAttribute('aria-label', `${etat.trouves.length} trouvées sur ${boites.length}`);
    $('.coeurs').innerHTML = [1, 2, 3, 4, 5].map(i => IC.coeur(i <= etat.coeurs)).join('');
    $('#b-ind b').textContent = 'Indice × ' + etat.indices; $('#b-ind').disabled = !etat.indices;
  }
  etat.trouves.forEach(i => marque('cercle', boites[i], 16)); tableau();
  if (!sauve.etoiles[0] && !etat.trouves.length) pl[1].insertAdjacentHTML('beforeend', '<div class="aide">Touche ce qui a changé. Écarte deux doigts pour zoomer.</div>');

  function taper(p, e) {
    if (fini) return;
    const r = $('.toile', p).getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1200, y = (e.clientY - r.top) / r.height * 900;
    if (x < 0 || y < 0 || x > 1200 || y > 900) return;
    const m = Math.max(16, 20 / r.width * 1200); // le doigt est gros : marge d'environ 20 px d'écran
    const vise = boites.map((b, i) => [i, b]).filter(([, b]) => x > b[0] - m && x < b[0] + b[2] + m && y > b[1] - m && y < b[1] + b[3] + m).sort((a, b) => a[1][2] * a[1][3] - b[1][2] * b[1][3]);
    const neuf = vise.find(([i]) => !etat.trouves.includes(i));
    if (neuf) {
      etat.trouves.push(neuf[0]); $('.aide')?.remove(); appli.querySelectorAll('.indice').forEach(i => i.remove());
      marque('cercle', neuf[1], 16); SON.bon(); navigator.vibrate?.(30); tableau(); crier(p, CRIS[(etat.trouves.length - 1 + etat.n) % CRIS.length]);
      if (etat.trouves.length === boites.length) { fini = true; setTimeout(gagner, 1100); }
    } else if (!vise.length) {
      etat.coeurs--; etat.fautes++; SON.faux(); navigator.vibrate?.([40, 40, 40]); tableau();
      const c = document.createElement('div'), q = p.getBoundingClientRect(); c.className = 'croix'; c.innerHTML = IC.croix; c.style.left = e.clientX - q.left - 4 + 'px'; c.style.top = e.clientY - q.top - 4 + 'px'; p.append(c); setTimeout(() => c.remove(), 950);
      p.classList.remove('secoue'); void p.offsetWidth; p.classList.add('secoue');
      if (etat.coeurs <= 0) { fini = true; setTimeout(perdre, 700); }
    }
  }
  // Un doigt : toucher, ou déplacer si on a zoomé. Deux doigts : zoomer.
  pl.forEach(p => {
    const doigts = new Map(); let depart, glisse = false;
    p.onpointerdown = e => { p.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 1) { depart = [e.clientX, e.clientY]; glisse = false; } else glisse = true; };
    p.onpointermove = e => {
      const av = doigts.get(e.pointerId); if (!av) return; const q = p.getBoundingClientRect();
      if (doigts.size >= 2) {
        const autre = [...doigts].find(([i]) => i !== e.pointerId)[1], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, nv = [e.clientX, e.clientY];
        vue.x += (nv[0] - av[0]) / 2; vue.y += (nv[1] - av[1]) / 2; zoomer(d(nv, autre) / d(av, autre), (nv[0] + autre[0]) / 2 - q.left, (nv[1] + autre[1]) / 2 - q.top);
      } else {
        if (Math.hypot(e.clientX - depart[0], e.clientY - depart[1]) > 12) glisse = true;
        if (glisse && vue.z > 1) { vue.x += e.clientX - av[0]; vue.y += e.clientY - av[1]; bouger(); }
      }
      doigts.set(e.pointerId, [e.clientX, e.clientY]);
    };
    p.onpointerup = e => { if (!doigts.delete(e.pointerId)) return; if (!glisse && !doigts.size) taper(p, e); };
    p.onpointercancel = e => doigts.delete(e.pointerId);
    p.addEventListener('wheel', e => { e.preventDefault(); const q = p.getBoundingClientRect(); zoomer(e.deltaY < 0 ? 1.15 : .87, e.clientX - q.left, e.clientY - q.top); }, { passive: false });
  });
  clic('#b-ret', () => aller({ ecran: 'liste' }));
  clic('#b-loupe', () => { vue = { z: 1, x: 0, y: 0 }; bouger(); });
  clic('#b-ind', () => {
    const i = boites.findIndex((_, j) => !etat.trouves.includes(j)); if (i < 0 || !etat.indices || fini || $('.indice')) return;
    etat.indices--; tableau(); vue = { z: 1, x: 0, y: 0 }; bouger(); const m = marque('indice', boites[i], 34); setTimeout(() => m.forEach(d => d.remove()), 4000);
  });

  function gagner() {
    const pen = etat.fautes + (3 - etat.indices), n = pen <= 1 ? 3 : pen <= 3 ? 2 : 1, suite = etat.n + 1 < NIVEAUX.length;
    sauve.etoiles[etat.n] = Math.max(n, sauve.etoiles[etat.n] || 0); garder(); SON.gagne(); confettis();
    ouvrir(`${etoiles(n)}<h2>${n === 3 ? 'Œil de lynx !' : 'Bien joué !'}</h2><p>${sc.fin}</p>`, [
      [suite ? 'Niveau suivant' : 'Voir les niveaux', () => aller(suite ? { ecran: 'partie', n: etat.n + 1 } : { ecran: 'liste' }), 'fort'],
      ['Faire le puzzle de cette image', () => aller({ ecran: 'puzzle', scene: niv.scene }), '']]);
  }
  function perdre() {
    ouvrir('<h2>Tes yeux sont fatigués !</h2><p>La chèvre te prête 5 cœurs. Regarde bien avant de toucher.</p>', [
      ['Continuer', () => { voile.hidden = true; etat.coeurs = 5; fini = false; tableau(); }, 'fort'], ['Recommencer', () => aller({ ecran: 'partie', n: etat.n }), '']]);
  }
}
function crier(p, t) { const d = document.createElement('div'); d.className = 'cri'; d.textContent = t; p.append(d); setTimeout(() => d.remove(), 1000); }

/* ---------- Puzzle : échanger les morceaux ---------- */
function puzzles() {
  fond('#5cc0a8');
  appli.innerHTML = `<section class="liste"><div class="barre"><button class="rond" id="b-ret" aria-label="Retour">${IC.retour}</button><h2>Choisis un puzzle</h2></div>
  <div class="tailles">${[3, 4, 5, 6].map(t => `<button data-t="${t}" aria-pressed="${t === sauve.taille}">${t * t} pièces</button>`).join('')}</div>
  <div class="grille">${NOMS.map(n => `<button class="carte" data-s="${n}"><img src="${image(n)}" alt=""><span>${SCENES[n].titre}<small>${sauve.puzzles[n] ? 'Réussi en ' + sauve.puzzles[n] * sauve.puzzles[n] + ' pièces' : 'Pas encore fait'}</small></span></button>`).join('')}</div></section>`;
  clic('#b-ret', () => aller({ ecran: 'accueil' })); clic('.carte', b => aller({ ecran: 'puzzle', scene: b.dataset.s }));
  clic('.tailles button', b => { sauve.taille = +b.dataset.t; garder(); appli.querySelectorAll('.tailles button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
}
function melange(n) {
  const t = [...Array(n).keys()];
  do { for (let i = n - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [t[i], t[j]] = [t[j], t[i]]; } } while (t.filter((v, i) => v === i).length > 1);
  return t;
}
function puzzle() {
  const sc = SCENES[etat.scene], N = etat.N ??= sauve.taille; etat.coups ??= 0;
  const place = etat.place ??= melange(N * N); // place[pièce] = case occupée
  fond(sc.fond);
  appli.innerHTML = `<section class="partie"><div class="barre"><button class="rond" id="b-ret" aria-label="Retour">${IC.retour}</button><div><small>Puzzle, ${N * N} pièces</small><h2>${sc.titre}</h2></div></div>
  <div class="planches"><div class="plateau"></div></div><div class="pied"><b class="gros" style="font-size:24px"></b><button id="b-voir">${IC.oeil}Voir l’image</button></div></section>`;
  const zone = $('.planches'), pla = $('.plateau'), url = image(etat.scene); let w, h, choisie = -1, fini = false;
  pla.innerHTML = place.map((_, i) => `<div class="piece" data-i="${i}" style='background-image:url("${url}")'></div>`).join('');
  const pieces = [...pla.children];
  function poser() {
    pieces.forEach((p, i) => { const c = place[i]; p.style.left = c % N * w + 'px'; p.style.top = (c / N | 0) * h + 'px'; p.classList.toggle('calee', c === i); p.classList.toggle('choisie', i === choisie); });
    $('.pied b').textContent = `${place.filter((c, i) => c === i).length} / ${N * N} en place`;
  }
  const caler = () => { const t = taillePlanches(zone, 1); w = t.w / N; h = t.h / N; pla.style.width = t.w + 8 + 'px'; pla.style.height = t.h + 8 + 'px'; pieces.forEach((p, i) => { p.style.width = w + .5 + 'px'; p.style.height = h + .5 + 'px'; p.style.backgroundSize = `${t.w}px ${t.h}px`; p.style.backgroundOrigin = 'border-box'; p.style.backgroundPosition = `${-(i % N) * w}px ${-(i / N | 0) * h}px`; }); poser(); };
  caler(); observer(zone, caler);
  function echanger(a, b) {
    choisie = -1; if (a === b || b < 0 || place[b] === b || place[a] === a) return poser();
    [place[a], place[b]] = [place[b], place[a]]; etat.coups++; place[a] === a || place[b] === b ? SON.pose() : SON.clic(); poser();
    if (place.every((c, i) => c === i)) { fini = true; sauve.puzzles[etat.scene] = Math.max(N, sauve.puzzles[etat.scene] || 0); garder(); setTimeout(() => { SON.gagne(); confettis(); const s = NOMS[(NOMS.indexOf(etat.scene) + 1) % NOMS.length]; ouvrir(`<h2>Tout est en place !</h2><p>${etat.coups} échanges. ${sc.fin}</p>`, [['Puzzle suivant', () => aller({ ecran: 'puzzle', scene: s }), 'fort'], ['Choisir un autre puzzle', () => aller({ ecran: 'puzzles' }), '']]); }, 700); }
  }
  let tenue = null;
  pla.onpointerdown = e => { const p = e.target.closest('.piece'); if (!p || fini || tenue || p.classList.contains('calee')) return; pla.setPointerCapture(e.pointerId); tenue = { p, i: +p.dataset.i, x: e.clientX, y: e.clientY, id: e.pointerId, l: p.offsetLeft, t: p.offsetTop, bouge: false }; };
  pla.onpointermove = e => { if (tenue?.id !== e.pointerId) return; const dx = e.clientX - tenue.x, dy = e.clientY - tenue.y; if (Math.hypot(dx, dy) > 8) tenue.bouge = true; if (tenue.bouge) { tenue.p.classList.add('tenue'); tenue.p.style.left = tenue.l + dx + 'px'; tenue.p.style.top = tenue.t + dy + 'px'; } };
  pla.onpointerup = e => {
    if (tenue?.id !== e.pointerId) return; const { i, bouge, p } = tenue; tenue = null; p.classList.remove('tenue');
    if (!bouge) { if (choisie >= 0) echanger(choisie, i); else { choisie = i; SON.clic(); poser(); } return; }
    const r = pla.getBoundingClientRect(), c = (e.clientX - r.left - 4) / w | 0, l = (e.clientY - r.top - 4) / h | 0, dedans = e.clientX > r.left && e.clientY > r.top && c < N && l < N;
    echanger(i, dedans ? place.indexOf(l * N + c) : -1);
  };
  pla.onpointercancel = () => { tenue?.p.classList.remove('tenue'); tenue = null; poser(); };
  clic('#b-ret', () => aller({ ecran: 'puzzles' }));
  clic('#b-voir', () => { if ($('.modele') || fini) return; pla.insertAdjacentHTML('beforeend', `<img class="modele" src="${url}" alt="Image complète">`); setTimeout(() => $('.modele')?.remove(), 2500); });
}

/* ---------- Fenêtres et fête ---------- */
function ouvrir(html, boutons) {
  voile.innerHTML = `<div class="fenetre" role="dialog" aria-modal="true">${svg('-130 -130 260 210', chevreTete({ extra: L('M4 -12', K, 1) }), 'class="tete"')}${html}<nav>${boutons.map(([t, , c]) => `<button class="${c}">${t}</button>`).join('')}</nav></div>`;
  voile.hidden = false; voile.querySelectorAll('nav button').forEach((b, i) => b.onclick = () => { SON.clic(); boutons[i][1](); }); $('nav button', voile).focus({ preventScroll: true });
}
function confettis() {
  const c = ['#e8402a', '#ffc21a', '#2f9e58', '#2f8fd4', '#c9508c', '#fff'];
  for (let i = 0; i < 46; i++) { const d = document.createElement('i'); d.className = 'confetti'; d.style.cssText = `left:${Math.random() * 100}%;background:${c[i % 6]};animation-duration:${1.8 + Math.random() * 1.8}s;animation-delay:${Math.random() * .5}s`; document.body.append(d); setTimeout(() => d.remove(), 4300); }
}
function observer(zone, f) { obs?.disconnect(); let premier = true; obs = new ResizeObserver(() => { if (premier) { premier = false; return; } f(); }); obs.observe(zone); }

document.addEventListener('contextmenu', e => e.preventDefault());
const chaud = window.claude?.hot; // garde la partie en cours quand une nouvelle version arrive
chaud?.snapshot?.(() => etat);
const demarrer = d => aller(d?.ecran ? d : { ecran: 'accueil' });
chaud?.ready ? chaud.ready(demarrer) : demarrer(chaud?.data);
}
