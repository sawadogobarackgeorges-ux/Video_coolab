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
function aller(e) { cancelAnimationFrame(boucle); obs?.disconnect(); fermer(); etat = e; ({ accueil, parametres, niveaux, personnages, partie })[e.ecran](); }
const lier = (s, f, e = appli) => $$(s, e).forEach(b => b.onclick = v => { clac(); f(b, v); });
async function partager(t) { try { await navigator.clipboard.writeText(t); mot('Rumeur copiée ! Colle-la dans WhatsApp.'); } catch (e) { mot(t); } }

function accueil() {
  appli.innerHTML = `<section class="accueil"><h1 class="or">Kpakpato !</h1><div class="trio">${img('tantie')}${img('papi')}${img('karim')}</div>
  <button class="r jouer" id="b-jouer">JOUER</button><div class="deux"><button class="j" id="b-niv">NIVEAUX</button><button id="b-per">PERSONNAGES</button></div>
  <div class="coins"><button class="rond j" id="b-par" aria-label="Paramètres">${I.engrenage}</button><button class="rond j" id="b-pub" aria-label="Partager">${I.partage}</button></div></section>`;
  lier('#b-jouer', () => aller({ ecran: 'partie', n: prochain() })); lier('#b-niv', () => aller({ ecran: 'niveaux' })); lier('#b-per', () => aller({ ecran: 'personnages' })); lier('#b-par', () => aller({ ecran: 'parametres' }));
  lier('#b-pub', () => partager('Tu connais la dernière ? Karim loue l’ascenseur à des touristes ! (Kpakpato !, le jeu des rumeurs)'));
}

const TEXTES = {
  Langue: 'Le jeu est en français.',
  Aide: 'Pose le doigt sur la bulle et glisse-la jusqu’aux voisins qui tendent l’oreille. Ne traverse jamais la lumière : c’est le regard de ceux qui surveillent. Tu peux lâcher la bulle chez un voisin pour attendre. L’ampoule détourne les regards pendant 3 secondes.',
  'Confidentialité': 'Le jeu ne te demande ni nom, ni compte, ni e-mail. Ta progression reste sur cet appareil.',
};
function reglages(e, fin) { // sert à la page Paramètres et à la pause
  e.innerHTML = `<div class="reglages"><div class="panneau reglages" style="margin:0"><div class="trois">${[['son', 'Son'], ['musique', 'Musique'], ['vibration', 'Vibration']].map(([k, t]) => `<label>${t}<input type="checkbox" role="switch" id="r-${k}" data-k="${k}" ${sauve[k] ? 'checked' : ''}></label>`).join('')}</div>
  <div class="trois">${[['Langue', I.globe], ['Aide', I.aide], ['Confidentialité', I.cadenas]].map(([t, i]) => `<button class="lien" data-t="${t}">${i}${t}</button>`).join('')}</div><p class="texte" role="status"></p></div><button class="r">FERMER</button></div>`;
  $$('input', e).forEach(c => c.onchange = () => { sauve[c.dataset.k] = c.checked; garder(); clac(); if (c.dataset.k === 'vibration') vibre(40); });
  lier('.lien', b => {
    const p = $('.texte', e); p.textContent = TEXTES[b.dataset.t];
    if (b.dataset.t === 'Confidentialité') { const x = document.createElement('button'); x.className = 'r'; x.style.cssText = 'display:block;margin:14px auto 0;font-size:18px;min-height:48px'; x.textContent = 'Effacer ma progression'; let sur = false; x.onclick = () => { if (!sur) { sur = true; x.textContent = 'Toucher encore pour tout effacer'; return; } sauve.niveaux = {}; garder(); p.textContent = 'Ta progression est effacée.'; }; p.append(x); }
  }, e);
  lier('.reglages>.r', fin, e);
}
function parametres() {
  appli.innerHTML = `<section class="page"><div class="barre"><button class="rond" id="ret" aria-label="Retour">${I.retour}</button><h2 class="or">PARAMÈTRES</h2></div><div id="corps"></div></section>`;
  reglages($('#corps'), () => aller({ ecran: 'accueil' })); lier('#ret', () => aller({ ecran: 'accueil' }));
}

const ETAPES = [[190, 210], [470, 190], [740, 280], [640, 500], [330, 520], [160, 720], [420, 860], [720, 930], [560, 1170], [250, 1300]];
function niveaux() {
  let d = `M${ETAPES[0]}`; for (let i = 1; i < ETAPES.length; i++) { const [a, b] = ETAPES[i - 1], [c, e] = ETAPES[i]; d += `C${a + (c - a) * .5} ${b - 20} ${c - (c - a) * .3} ${e - (e - b) * .7} ${c} ${e}`; }
  const deco = [['maison_jaune', 170, 480, 170], ['maison_bleue', 480, 420, 150], ['case', 800, 720, 200], ['manguier', 480, 760, 190], ['maison_jaune', 800, 1290, 190], ['maison_bleue', 170, 1090, 170], ['manguier', 90, 1420, 200], ['case', 520, 1440, 190], ['manguier', 800, 170, 150]];
  appli.innerHTML = `<section class="page"><div class="barre"><button class="rond" id="ret" aria-label="Retour">${I.retour}</button><h2 class="or">NIVEAUX</h2></div><div class="carte"><div><svg class="fond" viewBox="0 0 900 1500"><rect width="900" height="1500" fill="#86bf4e"/>${[0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="${(i * 331) % 900}" cy="${130 + i * 250}" rx="260" ry="90" fill="#79b142"/>`).join('')}${Array.from({ length: 34 }, (_, i) => herbe((i * 257) % 890, 60 + (i * 419) % 1420, '#548f2f')).join('')}<path d="${d}" fill="none" stroke="#8a6a3c" stroke-width="66" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f0dba6" stroke-width="54" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff8e0" stroke-width="7" stroke-dasharray="20 22" stroke-linecap="round"/></svg>
  ${deco.map(([n, x, y, h]) => img(n, `style="left:${x / 9}%;top:${y / 15}%;height:${h / 15}%"`)).join('')}
  ${NIVEAUX.map((n, i) => { const [x, y] = ETAPES[i], o = ouvert(i), e = sauve.niveaux[n.id] || 0; return `<button class="noeud ${o && !e ? 'ici' : ''}" data-i="${i}" ${o ? '' : 'disabled'} style="left:${x / 9}%;top:${y / 15}%" aria-label="Niveau ${i + 1}, ${n.nom}${o ? '' : ', fermé'}">${o ? i + 1 : I.cadenas}</button>${o ? `<div class="sous" style="left:${x / 9}%;top:${(y + 62) / 15}%">${[1, 2, 3].map(k => I.etoile(k <= e)).join('')}</div>` : ''}`; }).join('')}</div></div></section>`;
  lier('#ret', () => aller({ ecran: 'accueil' })); lier('.noeud', b => aller({ ecran: 'partie', n: +b.dataset.i })); $('.noeud.ici')?.scrollIntoView({ block: 'center' });
}
function personnages() {
  const vus = new Map(); NIVEAUX.forEach(n => [n.depart, ...n.amis, ...n.v.map(v => v.s)].forEach(([p]) => vus.set(p, vus.get(p) || !!sauve.niveaux[n.id])));
  const l = [...vus].sort((a, b) => b[1] - a[1]);
  appli.innerHTML = `<section class="page"><div class="barre"><button class="rond" id="ret" aria-label="Retour">${I.retour}</button><h2 class="or">PERSONNAGES</h2></div><div class="album">${l.map(([p, o]) => `<div class="fiche ${o ? '' : 'non'}">${img(p, 'loading="lazy"')}${o ? GENS[p][2] : '? ? ?' + I.cadenas}</div>`).join('')}</div></section>`;
  lier('#ret', () => aller({ ecran: 'accueil' }));
}

/* ---------- Partie ---------- */
function partie() {
  const niv = NIVEAUX[etat.n], nuit = niv.fond === 'nuit', murs = mursDe(niv), tous = [niv.depart, ...niv.amis], pts = tous.map(visage);
  Object.assign(etat, { sus: [], coeurs: 3, prises: 0, aides: 2, ...etat }); // sus = voisins prévenus, dans l'ordre
  const place = (s, c = '', id = '') => { const [x, y, l, h] = cadre(s); return img(s[0], `class="perso ${c}" ${id} style="left:${x / 9}%;top:${y / 15}%;width:${l / 9}%;height:${h / 15}%"`); };
  appli.innerHTML = `<section class="colonne"><div class="hud"><button class="rond" id="ret" aria-label="Retour aux niveaux">${I.retour}</button><div class="bulle"><span role="status"></span>${coeurs(etat.coeurs)}</div><button class="rond j" id="amp" aria-label="Détourner les regards">${I.ampoule}</button><button class="rond j" id="pau" aria-label="Pause">${I.pause}</button></div>
  <div class="partie"><div class="scene">${decor(niv.fond)}${niv.m.map(s => place(s)).join('')}${[...tous.map((s, i) => [s, 'ami', i]), ...niv.v.map((v, i) => [v.s, 'vic', i])].sort((a, b) => a[0][2] - b[0][2]).map(([s, c, i]) => place(s, c, `data-i="${i}"`)).join('')}<canvas></canvas><div class="couche" id="badges"></div><div id="appel"></div>${BRUIT}
  ${etat.n === 0 && !sauve.niveaux.karim ? '<div class="conseil">Glisse la bulle jusqu’aux voisins qui tendent l’oreille. Évite la lumière !</div>' : ''}</div></div></section>`;
  const zone = $('.partie'), sc = $('.scene'), cv = $('canvas'), cx = cv.getContext('2d'), bruit = $('#bruit'), appel = $('#appel'), vics = $$('.vic').sort((a, b) => a.dataset.i - b.dataset.i);
  const ombre = document.createElement('canvas'), ox = ombre.getContext('2d');
  let t = etat.t || 0, temps = etat.temps || 0, der = 0, doigt = null, r = null, trace = [], doute = 0, fige = 0, distrait = 0, fini = false, id = null;
  const chez = () => etat.sus.length ? etat.sus.at(-1) + 1 : 0;
  function caler() { const l = zone.clientWidth, h = zone.clientHeight, w = Math.floor(Math.min(l, h * .6)), d = Math.min(devicePixelRatio || 1, 2); sc.style.width = w + 'px'; sc.style.height = w / .6 + 'px'; cv.width = w * d; cv.height = w / .6 * d; ombre.width = 450; ombre.height = 750; }
  caler(); obs = new ResizeObserver(caler); obs.observe(zone);
  function dire(saut) {
    const b = $('.bulle'); $('span', b).textContent = niv.rumeur[etat.sus.length]; $('.coeurs', b).outerHTML = coeurs(etat.coeurs); if (saut) { b.classList.remove('saute'); void b.offsetWidth; b.classList.add('saute'); }
    $$('.ami').forEach(a => a.classList.toggle('su', a.dataset.i === '0' || etat.sus.includes(a.dataset.i - 1)));
    $('#badges').innerHTML = niv.amis.map((a, i) => { const [x, y, l] = cadre(a), su = etat.sus.includes(i), p = pts[i + 1]; return `<div class="badge ${su ? 'ok' : ''}" style="left:${Math.min(95, (p[0] + 74) / 9)}%;top:${Math.max(3, (p[1] - 52) / 15)}%">${su ? I.ok : I.oreille}</div>`; }).join('');
    $('#amp').disabled = !etat.aides; $('#amp').style.opacity = etat.aides ? 1 : .45;
  }
  function peindre(ps) {
    const k = cv.width / LARG; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    const cones = distrait > 0 ? [] : ps.map(p => { const c = new Path2D(); c.moveTo(p.x, p.y); for (let i = 0; i <= 30; i++) { const a = p.a - DEMI + i / 30 * 2 * DEMI, d = rayon(p.x, p.y, a, murs); c.lineTo(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d); } c.closePath(); return [c, p]; });
    if (nuit) { // la nuit : tout est sombre, sauf la lumière et les gens
      ox.setTransform(.5, 0, 0, .5, 0, 0); ox.globalCompositeOperation = 'source-over'; ox.clearRect(0, 0, 900, 1500); ox.fillStyle = '#0b1036b0'; ox.fillRect(0, 0, 900, 1500); ox.globalCompositeOperation = 'destination-out'; cones.forEach(([c]) => { ox.fillStyle = '#000'; ox.fill(c); });
      for (const [x, y, q] of [...pts.map(p => [...p, 130]), ...ps.map(p => [p.x, p.y, 120]), ...(r ? [[...r, 90]] : [])]) { const g = ox.createRadialGradient(x, y, 10, x, y, q); g.addColorStop(0, '#000c'); g.addColorStop(1, '#0000'); ox.fillStyle = g; ox.fillRect(x - q, y - q, q * 2, q * 2); }
      cx.drawImage(ombre, 0, 0, cv.width, cv.height);
    }
    cx.setTransform(k, 0, 0, k, 0, 0); const mal = doute > 0 || fige > 0;
    cones.forEach(([c, p]) => { const g = cx.createRadialGradient(p.x, p.y, 20, p.x, p.y, PORTEE); g.addColorStop(0, mal ? '#ff2a1ad0' : '#fff27ae0'); g.addColorStop(1, mal ? '#ff2a1a70' : '#ffe95a55'); cx.fillStyle = g; cx.fill(c); cx.strokeStyle = mal ? '#b3101c' : '#fff6b0'; cx.lineWidth = 4; cx.stroke(c); });
    if (trace.length > 1) { cx.beginPath(); trace.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.lineJoin = cx.lineCap = 'round'; cx.strokeStyle = '#2a1722'; cx.lineWidth = 20; cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = 11; cx.stroke(); }
  }
  function placer(ps, m) {
    ps.forEach((p, i) => { const v = niv.v[i], g = Math.cos(p.a) < 0, miroir = v.miroir === 'droite' ? g : v.miroir === 'gauche' ? !g : false; vics[i].style.transform = v.x2 ? `translateX(${p.dx / 900 * sc.clientWidth * (miroir ? 1 : 1)}px)${miroir ? ' scaleX(-1)' : ''}` : `${miroir ? 'scaleX(-1) ' : ''}rotate(${Math.sin(m / 400 + i) * 1.2}deg)`; });
    const p = r || [pts[chez()][0] + 40, pts[chez()][1] - 26 + Math.sin(m / 220) * 7]; bruit.style.left = p[0] / 9 + '%'; bruit.style.top = p[1] / 15 + '%'; bruit.style.width = 12 + etat.sus.length * 1.3 + '%';
    appel.hidden = !!r || fini; appel.style.display = appel.hidden ? 'none' : ''; appel.style.left = pts[chez()][0] / 9 + '%'; appel.style.top = pts[chez()][1] / 15 + '%';
  }
  function attrape(i) {
    etat.coeurs--; etat.prises++; son(330, 0, .16, 'sawtooth', .12); son(220, .16, .5, 'sawtooth', .13, 80); vibre([60, 40, 90]); doigt = null; id = null; fige = .45; $('.conseil')?.remove();
    setTimeout(() => { if (etat.ecran === 'partie' && sc.isConnected) pris(i); }, 420);
  }
  function pris(i) {
    const s = niv.v[i].s, [fx, fy] = GENS[s[0]], [iw, ih] = TAILLES[s[0]], mort = etat.coeurs <= 0; voile.className = 'pris'; voile.hidden = false;
    voile.innerHTML = `<div class="rayons"></div><section role="alertdialog" aria-label="Pris"><h2>QUI PARLE DE MOI ?!</h2><div class="gros">${img(s[0])}</div>${coeurs(etat.coeurs)}<button class="j">${mort ? 'RECOMMENCER' : 'RÉESSAYER'}</button><button class="b">ACCUEIL</button></section>`;
    const g = $('.gros', voile), im = $('img', g), z = g.clientHeight / (ih * .52) * (ih > 440 ? 1 : .9); im.style.width = iw * z + 'px'; im.style.left = g.clientWidth / 2 - iw * z * fx + 'px'; im.style.top = g.clientHeight * .5 - ih * z * fy + 'px';
    const [a, b] = $$('button', voile); a.onclick = () => { clac(); if (mort) return aller({ ecran: 'partie', n: etat.n }); fermer(); r = null; trace = []; doute = 0; fige = 0; dire(); }; b.onclick = () => { clac(); aller({ ecran: 'accueil' }); };
  }
  function tic(m) {
    boucle = requestAnimationFrame(tic); const dt = Math.min(.05, (m - der) / 1000 || 0); der = m; if (!voile.hidden) return;
    if (!fige && !fini && !distrait) t += dt; if (distrait) distrait = Math.max(0, distrait - dt); if (temps && !fini) temps += dt; const ps = niv.v.map(v => pose(v, t));
    if (doigt && r && !fige) {
      temps ||= .001; const dx = doigt[0] - r[0], dy = doigt[1] - r[1], d = Math.hypot(dx, dy), pas = Math.min(d, VITESSE * dt), nb = Math.ceil(pas / 8);
      for (let i = 0; i < nb; i++) { const x = r[0] + dx / d * pas / nb, y = r[1] + dy / d * pas / nb; if (!mur(x, r[1], murs)) r[0] = x; if (!mur(r[0], y, murs)) r[1] = y; }
      const f = trace.at(-1); if (!f || Math.hypot(f[0] - r[0], f[1] - r[1]) > 9) trace.push([...r]);
      const p = pts[chez()], abri = Math.hypot(r[0] - p[0], r[1] - p[1]) < 60, qui = abri || distrait ? -1 : ps.findIndex(v => vu(v, r[0], r[1], murs));
      if (qui >= 0) { doute += dt; if (doute > .12) attrape(qui); } else doute = 0;
      if (!fige) niv.amis.forEach((_, i) => { const a = pts[i + 1]; if (!etat.sus.includes(i) && Math.hypot(a[0] - r[0], a[1] - r[1]) < ATTRAPE) {
        etat.sus.push(i); $('.conseil')?.remove(); trace = [[...r]]; rire(etat.sus.length); vibre(25); dire(1); if (etat.sus.length === niv.amis.length) { fini = true; doigt = null; setTimeout(() => { if (sc.isConnected) bravo(); }, 900); } } });
    }
    etat.t = t; etat.temps = temps; peindre(ps); placer(ps, m);
  }
  const ou = e => { const b = sc.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * LARG, (e.clientY - b.top) / b.height * HAUT]; };
  sc.onpointerdown = e => { if (fige || fini || id !== null) return; const [x, y] = ou(e), p = pts[chez()]; if (Math.hypot(x - p[0], y - p[1]) > 140) return; id = e.pointerId; sc.setPointerCapture(id); doigt = [x, y]; r = [...p]; trace = [[...p]]; };
  sc.onpointermove = e => { if (e.pointerId === id && doigt) doigt = ou(e); };
  sc.onpointerup = sc.onpointercancel = e => { if (e.pointerId !== id) return; id = null; doigt = null; if (!fige) { r = null; trace = []; doute = 0; } };
  lier('#ret', () => aller({ ecran: 'niveaux' })); lier('#pau', pause);
  lier('#amp', () => { if (!etat.aides || distrait || fini) return; etat.aides--; distrait = 3; dire(); mot('« Regardez là-bas ! » Personne ne te voit pendant 3 secondes.'); });
  function pause() {
    voile.className = ''; voile.hidden = false; voile.innerHTML = `<div class="panneau pause" role="dialog" aria-label="Pause"><h2>PAUSE</h2><button class="v">REPRENDRE</button><button class="j">RECOMMENCER</button><button class="r">ACCUEIL</button><div class="deuxr"><button class="rond j" aria-label="Son">${I.son()}</button><button class="rond j" aria-label="Paramètres">${I.engrenage}</button></div></div>`;
    const [a, b, c, d, e] = $$('button', voile); a.onclick = () => { clac(); fermer(); }; b.onclick = () => { clac(); aller({ ecran: 'partie', n: etat.n }); }; c.onclick = () => { clac(); aller({ ecran: 'accueil' }); };
    d.onclick = () => { sauve.son = !sauve.son; garder(); d.innerHTML = I.son(); clac(); }; e.onclick = () => { clac(); voile.innerHTML = '<div style="width:min(96vw,560px)"></div>'; reglages(voile.firstChild, pause); };
  }
  function bravo() {
    const n = etat.prises ? (etat.prises > 1 ? 1 : 2) : temps < niv.amis.length * 4 && etat.aides === 2 ? 3 : 2, suite = etat.n + 1 < NIVEAUX.length, k = niv.rumeur.length; sauve.niveaux[niv.id] = Math.max(n, sauve.niveaux[niv.id] || 0); garder();
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => son(f, i * .12, .26)); fete(); voile.className = ''; voile.hidden = false;
    voile.innerHTML = `<div class="panneau bravo" role="dialog" aria-label="Bravo"><div class="etoiles" role="img" aria-label="${n} étoiles sur 3">${[1, 2, 3].map(i => I.etoile(i <= n)).join('')}</div><h2>BRAVO !</h2><ol class="chaine">${niv.rumeur.map((x, i) => `<li style="animation-delay:${i * .3}s;font-size:${15 + i * 4 / k}px">${x}</li>`).join('')}</ol><p class="fin" style="animation-delay:${k * .3 + .5}s">${niv.fin}</p>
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
