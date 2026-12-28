{
const $ = (s, e = document) => e.querySelector(s), appli = $('#appli'), voile = $('#voile'), CLE = 'kpakpato-1';
let sauve = { etoiles: {}, son: true }; try { sauve = { ...sauve, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch (e) {}
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(sauve)); } catch (e) {} };
const ic = s => `<svg viewBox="0 0 24 24" aria-hidden="true">${s}</svg>`;
const etoile = p => ic(`<path d="M12 2L15 9L22 9.500L16.700 14L18.500 21.500L12 17.300L5.500 21.500L7.300 14L2 9.500L9 9Z" fill="${p ? '#ffc21a' : '#d9cdb4'}" stroke="#2a1722" stroke-width="2" stroke-linejoin="round"/>`);
const coeur = p => ic(`<path d="M12 21C-2 12 4 1 12 7C20 1 26 12 12 21Z" fill="${p ? '#ff5a5a' : '#00000040'}" stroke="#2a1722" stroke-width="2.500"/>`);
const RETOUR = ic('<path d="M15 4L7 12L15 20" fill="none" stroke="#2a1722" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>');
const icSon = () => ic(`<path d="M3 9H7L13 4V20L7 15H3Z" fill="#2a1722"/><path d="${sauve.son ? 'M16 8Q19 12 16 16M18.500 5Q24 12 18.500 19' : 'M16 9L22 15M22 9L16 15'}" fill="none" stroke="#2a1722" stroke-width="2.600" stroke-linecap="round"/>`);

/* ---------- Sons ---------- */
let ac;
function note(f, t, d, type = 'triangle', v = .15, f2) {
  if (!sauve.son) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + d);
    g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + .012); g.gain.exponentialRampToValueAtTime(.001, a + d); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + d + .02);
  } catch (e) {}
}
// Un rire qui monte d'un ton à chaque voisin
const rire = n => { for (let i = 0; i < 5; i++) note(300 * 1.12 ** n * (1 - i * .05), i * .09, .08, 'square', .05); note(520 * 1.12 ** n, 0, .2); };
const pris = () => { note(330, 0, .16, 'sawtooth', .12); note(220, .16, .5, 'sawtooth', .13, 80); };
const gagne = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * .12, .26));

/* ---------- Accueil ---------- */
let etat, boucle;
function aller(e) { cancelAnimationFrame(boucle); obs?.disconnect(); voile.hidden = true; etat = e; e.ecran === 'partie' ? partie() : accueil(); }
function accueil() {
  const suivant = Math.min(NIVEAUX.length - 1, NIVEAUX.findIndex((_, i) => !sauve.etoiles[i]) + 0); const n = suivant < 0 ? 0 : suivant;
  appli.innerHTML = `<section class="accueil"><header><h1>Kpakpato !</h1><p>Fais courir la rumeur… sans te faire voir.</p></header>
  <svg class="heros" viewBox="0 0 800 700" aria-hidden="true">${DEFS}${C(400, 350, 340, '#ff8a1f', 0)}
  ${perso(400, 330, .9, { haut: '#e8402a', cheveux: 'casquette', cc: '#2f8fd4', yeux: 'mefiant', bouche: 'triste', r: [-4, 3], sansJambes: 1, b: ['M-78 40Q-130 120 -80 200', 'M78 40Q130 120 80 200'] })}
  ${perso(190, 440, 1.12, { ...GENS[1], yeux: 'content', bouche: 'rire', sansJambes: 1, bAvant: ['M78 60Q150 60 70 -40'] })}
  ${perso(620, 450, 1.12, { ...GENS[0], yeux: 'grand', bouche: 'o', r: [-7, 2], sansJambes: 1, bAvant: ['M-78 60Q-150 60 -96 -50'] })}</svg>
  <div class="niveaux">${NIVEAUX.map((v, i) => `<button data-i="${i}" class="${sauve.etoiles[i] ? 'fait' : ''}" aria-label="Niveau ${i + 1}, ${v.nom}" ${i && !sauve.etoiles[i - 1] ? 'disabled' : ''}>${i + 1}</button>`).join('')}</div>
  <button class="fort" id="jouer">Jouer</button><button class="rond" id="son" aria-label="Son">${icSon()}</button></section>`;
  $('#jouer').onclick = () => { note(520, 0, .07); aller({ ecran: 'partie', n }); };
  appli.querySelectorAll('.niveaux button').forEach(b => b.onclick = () => aller({ ecran: 'partie', n: +b.dataset.i }));
  $('#son').onclick = () => { sauve.son = !sauve.son; garder(); $('#son').innerHTML = icSon(); };
}

/* ---------- Partie ---------- */
const maisonDe = ([x, y, l, h], i) => F(`M${x + 8} ${y + h}h${l}l24 -20v-${h * .6}h-24Z`, '#00000022') + R(x, y + h * .3, l, h * .7, 4, MAISON[i % 5]) + P(`M${x - 12} ${y + h * .42}L${x + 14} ${y - 4}H${x + l - 14}L${x + l + 12} ${y + h * .42}Z`, TOIT[i % 4]) + R(x + l / 2 - 15, y + h * .58, 30, h * .42, 3, '#94623a', 5);
// Un petit habitant vu en entier, la tête centrée sur (x, y).
function habitant(x, y, s, o) {
  const { peau = '#7a4527', haut, manche = haut } = o, jambe = k => membre(`M${26 * k} 120V166`, peau, 24) + E(32 * k, 176, 24, 13, '#38323f', 5);
  return G(x, y + 78 * s, s, jambe(-1) + jambe(1) + bras('M-76 40Q-116 74 -98 118', peau, manche) + bras('M76 40Q116 74 98 118', peau, manche)
    + P('M-28 0C-70 4 -92 20 -90 56L-86 136Q0 152 86 136L90 56C92 20 70 4 28 0Q0 26 -28 0Z', haut) + G(0, -92, 1, tete(o)));
}
// Herbes, cailloux et poules posés loin des gens et des maisons (toujours pareil pour un même niveau).
function decor(niv, n) {
  const occupe = [niv.depart, ...niv.amis, ...niv.v.map(v => [v.x, v.y])], places = []; let g = n * 97 + 13, s = ''; const h = () => (g = (g * 73 + 41) % 1009) / 1009;
  for (let i = 0; i < 400 && places.length < 15; i++) {
    const x = 50 + h() * 800, y = 60 + h() * 1080; if (occupe.some(([a, b]) => Math.hypot(a - x, b - y) < 120) || niv.m.some(([a, b, l, k]) => x > a - 55 && x < a + l + 65 && y > b - 45 && y < b + k + 45) || places.some(([a, b]) => Math.hypot(a - x, b - y) < 120)) continue;
    const k = places.push([x, y]) % 5; s += k === 1 ? G(x, y, .42, poule({ c: n % 2 ? '#94623a' : '#fff3d6' })) : k === 3 ? P(`M${x - 18} ${y + 8}q4 -24 20 -20t18 20Z`, '#c9b6a4', 4) : L(`M${x} ${y}q-4 -22 -16 -28M${x} ${y}v-34M${x} ${y}q4 -22 16 -28`, '#4d9440', 7);
  }
  return s;
}
function partie() {
  const niv = NIVEAUX[etat.n], S = .46; // taille des personnages
  Object.assign(etat, { sus: [], coeurs: 3, prises: 0, ...etat }); // sus = voisins déjà prévenus, dans l'ordre
  appli.innerHTML = `<section class="partie"><div class="haut"><button class="rond" id="ret" aria-label="Retour">${RETOUR}</button><div class="bulle" role="status"></div><div class="coeurs"></div></div>
  <div class="zone"><div class="quartier"><svg viewBox="0 0 900 1200">${DEFS}${niv.amis.map(([x, y]) => L(`M450 600Q${(x + 450) / 2 + 60} ${(y + 600) / 2 - 40} ${x} ${y + 40}`, '#f5c88a', 74)).join('')}${decor(niv, etat.n)}${niv.m.map(maisonDe).join('')}</svg>
  <canvas></canvas><svg viewBox="0 0 900 1200" id="gens">${DEFS}<g id="amis"></g><g id="vic"></g><g id="bruit"></g></svg>${etat.n === 0 && !sauve.etoiles[0] ? '<div class="conseil">Glisse la bulle jusqu’aux trois autres. Évite le regard de Karim !</div>' : ''}</div></div></section>`;
  const zone = $('.zone'), q = $('.quartier'), cv = $('canvas'), cx = cv.getContext('2d'), tous = [niv.depart, ...niv.amis];
  const mes = i => GENS[(i + etat.n * 2) % GENS.length];
  let t = etat.t || 0, der = 0, doigt = null, r = null, trace = [], doute = 0, fini = false, temps = etat.temps || 0, fige = 0, dirs = [];
  const porteur = () => tous[etat.sus.length ? etat.sus.at(-1) + 1 : 0]; // là où attend la rumeur
  function caler() { const l = zone.clientWidth - 16, h = zone.clientHeight - 14, w = Math.floor(Math.min(l, h * .75)), d = Math.min(devicePixelRatio || 1, 2); q.style.width = w + 'px'; q.style.height = w / .75 + 'px'; cv.width = w * d; cv.height = w / .75 * d; }
  caler(); obs = new ResizeObserver(caler); obs.observe(zone);
  function amis() {
    $('#amis').innerHTML = tous.map(([x, y], i) => { const su = !i || etat.sus.includes(i - 1); return E(x, y + 117, 46, 11, '#00000026', 0) + `<g class="ami ${su ? 'su' : ''}" style="animation-delay:${-i * .13}s">${habitant(x, y, S, { ...mes(i), yeux: su ? 'content' : 'ouvert', bouche: su ? 'rire' : 'plat', r: [0, 2] })}</g>`; }).join('');
  }
  function dire(saut) { const b = $('.bulle'); b.textContent = niv.rumeur[etat.sus.length]; if (saut) { b.classList.remove('saute'); void b.offsetWidth; b.classList.add('saute'); } $('.coeurs').innerHTML = [1, 2, 3].map(i => coeur(i <= etat.coeurs)).join(''); }
  function victimes(ps, fache) {
    ps.forEach((p, i) => {
      const o = Math.round(p.a / (Math.PI / 8)), cle = o + '|' + fache, c = Math.cos(p.a), s = Math.sin(p.a); let g = $('#vic').children[i];
      if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); $('#vic').append(g); }
      if (dirs[i] !== cle) {
        dirs[i] = cle; const v = niv.v[i].qui;
        g.innerHTML = E(0, v === 'chevre' ? 56 : 138, 54, 13, '#00000030', 0) + (v === 'chevre' ? (c > 0 ? M : G)(0, -4, .86, P('M-40 60Q-46 10 0 10T50 60Z', '#fffaf0') + G(6, -20, 1, chevreTete())) : habitant(0, 0, S * 1.18, { ...v, yeux: fache ? 'grand' : 'ouvert', bouche: fache ? 'o' : 'triste', sourcils: 'fache', r: [c * 8, s * 9 + 1] }));
      }
      g.setAttribute('transform', `translate(${p.x} ${p.y})`);
    });
  }
  const rumeurSvg = (x, y) => { const k = .8 + etat.sus.length * .09; return G(x, y - 42 * k, k, P('M-34 -26H34Q46 -26 46 -14V12Q46 24 34 24H6L-8 42L-10 24H-34Q-46 24 -46 12V-14Q-46 -26 -34 -26Z', '#fff', 5) + P('M-26 -2Q-13 -14 0 -8Q13 -14 26 -2Q0 22 -26 -2Z', '#e8402a', 4) + L('M-22 -1Q0 5 22 -1', K, 4)); };
  function peindre(ps) {
    const k = cv.width / 900; cx.setTransform(k, 0, 0, k, 0, 0); cx.clearRect(0, 0, 900, 1200);
    for (const p of ps) {
      cx.beginPath(); cx.moveTo(p.x, p.y); for (let i = 0; i <= 36; i++) { const a = p.a - DEMI + i / 36 * 2 * DEMI, d = rayon(p.x, p.y, a, niv.m); cx.lineTo(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d); }
      cx.closePath(); cx.fillStyle = doute > 0 || fige ? '#e8402aa8' : '#fff6a8a8'; cx.fill(); cx.strokeStyle = doute > 0 || fige ? '#b3203c' : '#fffbe0'; cx.lineWidth = 4; cx.stroke();
    }
    if (trace.length > 1) { cx.beginPath(); trace.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.lineJoin = cx.lineCap = 'round'; cx.strokeStyle = '#2a1722'; cx.lineWidth = 16; cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = 8; cx.stroke(); }
  }
  function attrape() {
    etat.coeurs--; etat.prises++; pris(); navigator.vibrate?.([60, 40, 90]); fige = .9; doigt = null; $('.conseil')?.remove(); q.classList.add('secoue'); setTimeout(() => q.classList.remove('secoue'), 420);
    $('.coeurs').innerHTML = [1, 2, 3].map(i => coeur(i <= etat.coeurs)).join(''); $('.bulle').textContent = 'QUI PARLE DE MOI ?!';
  }
  function tic(m) {
    boucle = requestAnimationFrame(tic); const dt = Math.min(.05, (m - der) / 1000 || 0); der = m; if (!voile.hidden) return;
    if (fige > 0) {
      fige -= dt; const ps = niv.v.map(v => pose(v, t)); victimes(ps, 1); peindre(ps); $('#bruit').innerHTML = r ? rumeurSvg(...r) : '';
      if (fige <= 0) { fige = 0; doute = 0; r = null; trace = []; if (etat.coeurs <= 0) perdu(); else dire(); } return;
    }
    if (!fini) t += dt; const ps = niv.v.map(v => pose(v, t)); if (temps && !fini) temps += dt;
    if (doigt && r) {
      temps ||= .001; const dx = doigt[0] - r[0], dy = doigt[1] - r[1], d = Math.hypot(dx, dy), pas = Math.min(d, VITESSE * dt), nb = Math.ceil(pas / 8);
      for (let i = 0; i < nb; i++) { const x = r[0] + dx / d * pas / nb, y = r[1] + dy / d * pas / nb; if (!mur(x, r[1], niv.m)) r[0] = x; if (!mur(r[0], y, niv.m)) r[1] = y; }
      const f = trace.at(-1); if (!f || Math.hypot(f[0] - r[0], f[1] - r[1]) > 9) trace.push([...r]);
      const p = porteur(), abri = Math.hypot(r[0] - p[0], r[1] - p[1]) < 60;
      if (!abri && ps.some(v => vu(v, r[0], r[1], niv.m))) { doute += dt; if (doute > .12) attrape(); } else doute = 0;
      if (!fige) niv.amis.forEach((a, i) => { if (!etat.sus.includes(i) && Math.hypot(a[0] - r[0], a[1] - r[1]) < ATTRAPE) {
        etat.sus.push(i); $('.conseil')?.remove(); trace = [[...r]]; rire(etat.sus.length); navigator.vibrate?.(25); amis(); dire(1); if (etat.sus.length === niv.amis.length) { fini = true; doigt = null; setTimeout(fete, 900); } } });
    }
    etat.t = t; etat.temps = temps; victimes(ps, 0); peindre(ps); const p = porteur(); $('#bruit').innerHTML = r ? rumeurSvg(...r) : `<circle class="appel" cx="${p[0]}" cy="${p[1] + 20}" r="${74 + Math.sin(m / 180) * 8}" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="18 14"/>` + rumeurSvg(p[0] + 40, p[1] - 26 + Math.sin(m / 220) * 6);
  }
  const ou = e => { const b = q.getBoundingClientRect(); return [(e.clientX - b.left - 4) / (b.width - 8) * 900, (e.clientY - b.top - 4) / (b.height - 8) * 1200]; };
  let id = null;
  q.onpointerdown = e => { if (fige || fini || id !== null) return; const [x, y] = ou(e), p = porteur(); if (Math.hypot(x - p[0], y - p[1] + 30) > 130) return; id = e.pointerId; q.setPointerCapture(id); doigt = [x, y]; r = [...p]; trace = [[...p]]; };
  q.onpointermove = e => { if (e.pointerId === id && doigt) doigt = ou(e); };
  q.onpointerup = q.onpointercancel = e => { if (e.pointerId !== id) return; id = null; doigt = null; if (!fige) { r = null; trace = []; doute = 0; } };
  $('#ret').onclick = () => aller({ ecran: 'accueil' });

  function fete() {
    const n = etat.prises ? (etat.prises > 1 ? 1 : 2) : temps < niv.amis.length * 3.5 ? 3 : 2; sauve.etoiles[etat.n] = Math.max(n, sauve.etoiles[etat.n] || 0); garder(); gagne(); const suite = etat.n + 1 < NIVEAUX.length, k = niv.rumeur.length;
    ouvrir(`<div class="etoiles" role="img" aria-label="${n} étoiles sur 3">${[1, 2, 3].map(i => etoile(i <= n)).join('')}</div><ol class="chaine">${niv.rumeur.map((x, i) => `<li style="animation-delay:${i * .32}s;font-size:${15 + i * 5 / k}px">${x}</li>`).join('')}</ol><p class="fin" style="animation-delay:${k * .32 + .5}s">${niv.fin}</p>`,
      [[suite ? 'Nouvelle rumeur' : 'Retour à l’accueil', () => aller(suite ? { ecran: 'partie', n: etat.n + 1 } : { ecran: 'accueil' }), 'fort'], ['Rejouer', () => aller({ ecran: 'partie', n: etat.n }), '']]);
  }
  function perdu() { ouvrir('<h2>Tu es grillé !</h2><p style="font-weight:900;font-size:19px;margin:0 0 16px">Tout le quartier sait que ça vient de toi.</p>', [['Recommencer', () => aller({ ecran: 'partie', n: etat.n }), 'fort'], ['Accueil', () => aller({ ecran: 'accueil' }), '']]); }
  amis(); dire(); boucle = requestAnimationFrame(tic);
}
function ouvrir(h, b) { voile.innerHTML = `<div class="fenetre" role="dialog" aria-modal="true">${h}<nav>${b.map(([t, , c]) => `<button class="${c}">${t}</button>`).join('')}</nav></div>`; voile.hidden = false; voile.querySelectorAll('nav button').forEach((x, i) => x.onclick = () => { note(520, 0, .07); b[i][1](); }); }
let obs;
document.addEventListener('contextmenu', e => e.preventDefault());
const chaud = window.claude?.hot; chaud?.snapshot?.(() => etat);
const demarrer = d => aller(d?.ecran ? d : { ecran: 'accueil' });
chaud?.ready ? chaud.ready(demarrer) : demarrer(chaud?.data);
}
