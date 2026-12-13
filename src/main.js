// Scène 3D "élimination" style voxel, rendue image par image (déterministe).
// Utilisée de deux façons :
//   - render.mjs pilote la page (setupScene puis renderFrame(i) pour chaque image) ;
//   - preview.mjs ouvre la page dans un navigateur pour la voir en temps réel.
import * as THREE from 'three';

const out = document.getElementById('out');
const octx = out.getContext('2d');
let S = null; // état de la vidéo en cours

// ---------- utilitaires ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const easeInOut = (t) => t * t * (3 - 2 * t);

const DEFAULTS = {
  title: 'Né en juin ?',
  subtitle: 'Le dernier debout gagne !',
  cardHeader: 'JUIN',
  count: 30,
  labels: null,             // ex: ["A","B",...] ; par défaut 1..count
  winner: null,             // libellé gagnant imposé (sinon tiré au sort)
  winnerText: 'Né le {label} {cardHeader} ?',
  winnerText2: 'TU AS GAGNÉ !',
  seed: 7,
  fps: 30,
  width: 1080,
  height: 1920,
  introSec: 2.2,
  roundStartSec: 1.5,       // durée d'une élimination au début
  roundEndSec: 0.75,        // ... à la fin (accélération progressive)
  finalRoundsSec: 2.2,      // les 2 dernières éliminations, plus lentes (suspense)
  outroSec: 4.5,
  theme: {
    sky: '#8fd3e8',
    grass: '#7cc95a',
    sand: '#e8d9a8',
    stone: '#c9a96e',
    stoneDark: '#a8884f',
    accent: '#5fd3b0',
    banner: '#1f6b3f',
  },
};

// ---------- matériaux ----------
const matCache = new Map();
function mat(color) {
  if (!matCache.has(color)) matCache.set(color, new THREE.MeshLambertMaterial({ color }));
  return matCache.get(color);
}
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
function box(parent, w, h, d, color, x, y, z, shadow = true) {
  const m = new THREE.Mesh(boxGeo, mat(color));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ---------- personnages ----------
const SKINS = ['#f5d0a9', '#e0ac69', '#c68642', '#8d5524', '#5c3a1e', '#ffe0bd'];
const SHIRTS = ['#e63946', '#f4a261', '#2a9d8f', '#457b9d', '#9b5de5', '#f15bb5', '#00bbf9', '#fee440', '#ffffff', '#43aa8b', '#ff7b00', '#6a4c93'];
const PANTS = ['#264653', '#1d3557', '#3a3a3a', '#6d4c41', '#2b2d42', '#4a4e69', '#ffffff', '#ffd166'];
const HAIRS = ['#2b1d14', '#4a2c17', '#a0522d', '#f2c14e', '#d9d9d9', '#111111', '#c1440e'];
const HATS = ['#111111', '#e63946', '#ffffff', '#6d4c41', '#2a9d8f', '#f4a261', '#ffd166'];

const CENTER_Y = 0.95;
const STEP = 0.8; // hauteur d'une marche des gradins // le pivot du personnage est au niveau du ventre

function makeCharacter(rng) {
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const root = new THREE.Group();
  const g = new THREE.Group();
  g.position.y = -CENTER_Y;
  root.add(g);

  const skin = pick(SKINS), shirt = pick(SHIRTS), pants = pick(PANTS);
  // jambes + chaussures
  for (const sx of [-1, 1]) {
    box(g, 0.3, 0.5, 0.32, pants, sx * 0.17, 0.3, 0);
    box(g, 0.32, 0.1, 0.36, '#2b2b2b', sx * 0.17, 0.05, 0.02);
  }
  // corps
  box(g, 0.76, 0.62, 0.42, shirt, 0, 0.86, 0);
  const style = rng();
  if (style < 0.3) { // rayures
    const stripe = pick(SHIRTS.filter((c) => c !== shirt));
    for (let k = 0; k < 3; k++) box(g, 0.78, 0.07, 0.44, stripe, 0, 0.66 + k * 0.17, 0, false);
  } else if (style < 0.45) { // croix / logo
    const c = pick(['#e63946', '#1d3557', '#ffffff']);
    box(g, 0.08, 0.3, 0.02, c, 0, 0.88, 0.22, false);
    box(g, 0.24, 0.08, 0.02, c, 0, 0.92, 0.22, false);
  } else if (style < 0.6) { // ceinture
    box(g, 0.78, 0.08, 0.44, '#3b2a1a', 0, 0.6, 0, false);
  }
  // bras
  for (const sx of [-1, 1]) {
    box(g, 0.22, 0.3, 0.3, shirt, sx * 0.49, 1.02, 0);
    box(g, 0.2, 0.32, 0.28, skin, sx * 0.49, 0.72, 0);
  }
  // tête
  box(g, 0.64, 0.62, 0.62, skin, 0, 1.48, 0);
  const eye = '#1b1b1b';
  box(g, 0.09, 0.11, 0.02, eye, -0.14, 1.52, 0.315, false);
  box(g, 0.09, 0.11, 0.02, eye, 0.14, 1.52, 0.315, false);
  if (rng() < 0.5) box(g, 0.2, 0.05, 0.02, '#7a2e2e', 0, 1.34, 0.315, false);
  if (rng() < 0.15) box(g, 0.34, 0.06, 0.02, '#3b2a1a', 0, 1.4, 0.316, false); // moustache

  // coiffure / chapeau
  const hair = pick(HAIRS);
  const h = rng();
  if (h < 0.3) { // cheveux courts
    box(g, 0.68, 0.16, 0.68, hair, 0, 1.83, 0);
    box(g, 0.68, 0.3, 0.12, hair, 0, 1.66, -0.29);
  } else if (h < 0.45) { // cheveux longs
    box(g, 0.68, 0.16, 0.68, hair, 0, 1.83, 0);
    box(g, 0.68, 0.7, 0.14, hair, 0, 1.45, -0.3);
    box(g, 0.1, 0.5, 0.6, hair, -0.33, 1.55, 0);
    box(g, 0.1, 0.5, 0.6, hair, 0.33, 1.55, 0);
  } else if (h < 0.6) { // casquette
    const c = pick(HATS);
    box(g, 0.68, 0.18, 0.68, c, 0, 1.86, 0);
    box(g, 0.6, 0.05, 0.3, c, 0, 1.79, 0.44);
  } else if (h < 0.72) { // chapeau haut-de-forme
    const c = pick(HATS);
    box(g, 0.9, 0.05, 0.9, c, 0, 1.8, 0);
    box(g, 0.56, 0.4, 0.56, c, 0, 2.02, 0);
    box(g, 0.58, 0.07, 0.58, pick(SHIRTS), 0, 1.86, 0, false);
  } else if (h < 0.82) { // crête
    box(g, 0.16, 0.3, 0.6, pick(['#e63946', '#00bbf9', '#9b5de5', hair]), 0, 1.92, 0);
  } else if (h < 0.92) { // chapeau à large bord
    const c = pick(HATS);
    box(g, 1.1, 0.06, 1.1, c, 0, 1.81, 0);
    box(g, 0.6, 0.22, 0.6, c, 0, 1.92, 0);
  }
  // sinon : chauve
  return root;
}

function makeBadge(label, color, textColor) {
  // étiquette carrée pour les nombres, plus large pour les mots
  const text = String(label);
  const c = document.createElement('canvas');
  const x0 = c.getContext('2d');
  const size = text.length > 2 ? 60 : 72;
  x0.font = `${size}px Game, sans-serif`;
  const w = Math.max(128, Math.ceil(x0.measureText(text).width) + 44);
  c.width = w; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = color;
  x.strokeStyle = 'rgba(0,0,0,0.85)';
  x.lineWidth = 8;
  x.beginPath();
  x.roundRect(8, 8, w - 16, 112, 26);
  x.fill(); x.stroke();
  x.fillStyle = textColor;
  x.font = `${size}px Game, sans-serif`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, w / 2, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData.aspect = w / 128;
  return t;
}

// ---------- décor ----------
function buildWorld(scene, cfg, rows, rng) {
  const T = cfg.theme;
  // sol
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat(T.grass));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(9, 30), mat(T.sand));
  sand.rotation.x = -Math.PI / 2;
  sand.position.set(0, 0.01, 17);
  sand.receiveShadow = true;
  scene.add(sand);

  // gradins
  const maxRow = Math.max(...rows.map((r) => r.length));
  const halfW = maxRow * 0.6 + 0.9;
  for (let r = 0; r < rows.length; r++) {
    const top = 0.5 + r * STEP;
    box(scene, halfW * 2, top, 1.0, T.stone, 0, top / 2, -r);
    box(scene, halfW * 2 + 0.02, 0.08, 1.02, T.grass, 0, top + 0.01, -r, false);
  }
  // bordure avant + blocs décoratifs
  box(scene, halfW * 2 + 0.6, 0.35, 0.5, T.stoneDark, 0, 0.175, 0.75);
  for (const sx of [-1, 1]) {
    box(scene, 1.2, 1.1, 1.4, T.stoneDark, sx * (halfW + 0.5), 0.55, 0.2);
    box(scene, 0.22, 0.22, 0.02, T.accent, sx * (halfW + 0.5) - 0.25, 0.75, 0.91, false);
    box(scene, 0.22, 0.22, 0.02, T.accent, sx * (halfW + 0.5) + 0.25, 0.75, 0.91, false);
  }

  // grand temple en arrière-plan
  const tz = -rows.length - 4.5;
  const levels = [
    { w: 26, h: 3.2 }, { w: 21, h: 3.2 }, { w: 16, h: 3.2 }, { w: 11, h: 3.0 }, { w: 6, h: 3.0 },
  ];
  let y = 0;
  levels.forEach((L, i) => {
    const z = tz - i * 1.6;
    box(scene, L.w, L.h, 6, T.stone, 0, y + L.h / 2, z - 2, false);
    box(scene, L.w + 0.1, 0.35, 6.1, T.accent, 0, y + L.h - 0.2, z - 2, false);
    // fenêtres
    const nWin = Math.floor(L.w / 3);
    for (let k = 0; k < nWin; k++) {
      const wx = -L.w / 2 + 1.5 + k * ((L.w - 3) / Math.max(1, nWin - 1));
      if (Math.abs(wx) < 4.2 && i < 4) continue; // place pour la bannière
      box(scene, 0.9, 0.9, 0.1, T.stoneDark, wx, y + L.h * 0.45, z + 1.02, false);
    }
    y += L.h;
  });
  box(scene, 2.2, 2.6, 0.2, '#2a2118', 0, y - 1.3, tz - 4 * 1.6 + 1.05, false); // porte du sommet

  // portique + bannière
  const bz = tz + 1.6;
  const bannerW = 7.2, bannerH = 9.0, bannerY = 10.2;
  for (const sx of [-1, 1]) {
    box(scene, 1.6, 15, 1.6, T.stone, sx * (bannerW / 2 + 1.6), 7.5, bz);
    for (let k = 0; k < 4; k++) box(scene, 1.7, 0.35, 1.7, T.accent, sx * (bannerW / 2 + 1.6), 3 + k * 3.4, bz, false);
  }
  box(scene, bannerW + 6, 1.4, 2.0, T.stoneDark, 0, 15.2, bz);
  box(scene, 3.2, 0.9, 0.1, T.accent, 0, 15.2, bz + 1.02, false);
  // lianes
  for (let k = 0; k < 9; k++) {
    const lx = -bannerW / 2 - 1 + k * ((bannerW + 2) / 8);
    const len = 0.8 + rng() * 1.2;
    box(scene, 0.06, len, 0.06, '#3f8f3f', lx, 14.5 - len / 2, bz + 0.6, false);
    box(scene, 0.3, 0.3, 0.3, '#2f7a32', lx, 14.5 - len, bz + 0.6, false);
  }

  const bc = document.createElement('canvas');
  bc.width = 640; bc.height = 800;
  const btex = new THREE.CanvasTexture(bc);
  btex.colorSpace = THREE.SRGBColorSpace;
  btex.anisotropy = 4;
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(bannerW, bannerH), new THREE.MeshBasicMaterial({ map: btex }));
  banner.position.set(0, bannerY, bz + 0.9);
  scene.add(banner);

  // nuages
  const clouds = [];
  for (let k = 0; k < 7; k++) {
    const c = new THREE.Group();
    const n = 3 + Math.floor(rng() * 3);
    for (let j = 0; j < n; j++) {
      box(c, 2 + rng() * 2.5, 1 + rng() * 0.8, 1.5 + rng(), '#ffffff', j * 1.6 - n * 0.8, rng() * 0.6, rng() * 0.5, false);
    }
    c.position.set(-40 + rng() * 80, 18 + rng() * 10, -45 - rng() * 20);
    c.userData.speed = 0.4 + rng() * 0.6;
    scene.add(c);
    clouds.push(c);
  }
  return { banner: { canvas: bc, tex: btex }, clouds, halfW };
}

// ---------- bannière (barre de progression + calendrier) ----------
function drawBanner(B, cfg, view) {
  const c = B.canvas, x = c.getContext('2d');
  const W = c.width, H = c.height;
  x.fillStyle = cfg.theme.banner;
  x.fillRect(0, 0, W, H);
  // rayures diagonales
  x.save();
  x.globalAlpha = 0.08;
  x.strokeStyle = '#ffffff';
  x.lineWidth = 18;
  for (let k = -H; k < W + H; k += 60) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + H, H); x.stroke(); }
  x.restore();

  // barre de progression
  x.fillStyle = 'rgba(0,0,0,0.35)';
  x.beginPath(); x.roundRect(24, 24, W - 48, 92, 24); x.fill();
  const n = view.total, barX = 48, barW = W - 250;
  const tw = barW / n;
  for (let k = 0; k < n; k++) {
    x.fillStyle = k < view.alive ? '#ffd23f' : '#d6453d';
    x.fillRect(barX + k * tw + 1, 46, Math.max(2, tw - 3), 48);
  }
  x.fillStyle = '#ffffff';
  x.font = '74px Game, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(view.alive), W - 112, 74);

  // calendrier
  const s = view.cardScale;
  x.save();
  x.translate(W / 2, 470);
  x.scale(s, s);
  const cw = 380, ch = 430;
  x.fillStyle = 'rgba(0,0,0,0.25)';
  x.beginPath(); x.roundRect(-cw / 2 + 10, -ch / 2 + 14, cw, ch, 34); x.fill();
  x.fillStyle = '#ffffff';
  x.beginPath(); x.roundRect(-cw / 2, -ch / 2, cw, ch, 34); x.fill();
  x.fillStyle = view.win ? '#f2b705' : '#e0342c';
  x.beginPath(); x.roundRect(-cw / 2, -ch / 2, cw, 110, [34, 34, 0, 0]); x.fill();
  x.fillStyle = '#ffffff';
  x.font = '68px Game, sans-serif';
  x.fillText(cfg.cardHeader, 0, -ch / 2 + 60);
  // anneaux
  x.fillStyle = '#ffffff';
  for (const sx of [-1, 1]) { x.beginPath(); x.roundRect(sx * 110 - 8, -ch / 2 - 30, 16, 50, 8); x.fill(); }
  x.fillStyle = '#1b1b1b';
  const lbl = String(view.label);
  let fs = lbl.length > 2 ? 150 : 230;
  x.font = `${fs}px Game, sans-serif`;
  while (x.measureText(lbl).width > cw - 50 && fs > 30) { fs -= 6; x.font = `${fs}px Game, sans-serif`; }
  x.fillText(lbl, 0, 70);
  if (view.cross > 0) {
    x.strokeStyle = '#ec2b2b';
    x.lineWidth = 34; x.lineCap = 'round';
    const p1 = clamp(view.cross * 2, 0, 1), p2 = clamp(view.cross * 2 - 1, 0, 1);
    const a = 140;
    x.beginPath(); x.moveTo(-a, -a + 60); x.lineTo(-a + 2 * a * p1, -a + 60 + 2 * a * p1); x.stroke();
    if (p2 > 0) { x.beginPath(); x.moveTo(a, -a + 60); x.lineTo(a - 2 * a * p2, -a + 60 + 2 * a * p2); x.stroke(); }
  }
  if (view.win) {
    x.strokeStyle = '#2bb24c'; x.lineWidth = 30; x.lineCap = 'round';
    x.beginPath(); x.moveTo(-150, 150); x.lineTo(-100, 190); x.lineTo(-30, 110); x.stroke();
  }
  x.restore();
  B.tex.needsUpdate = true;
}

// ---------- texte 2D par-dessus l'image ----------
function outlinedText(ctx, text, x, y, size, fill, stroke = '#000', maxW = Infinity) {
  ctx.font = `${size}px Game, sans-serif`;
  let s = size;
  while (ctx.measureText(text).width > maxW && s > 10) { s -= 2; ctx.font = `${s}px Game, sans-serif`; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = s * 0.18;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

// ---------- mise en place ----------
window.setupScene = async (userCfg) => {
  const cfg = { ...DEFAULTS, ...userCfg, theme: { ...DEFAULTS.theme, ...(userCfg.theme || {}) } };
  await document.fonts.load('40px Game');
  const W = Math.round(cfg.width * (cfg.scale || 1)), H = Math.round(cfg.height * (cfg.scale || 1));
  out.width = W; out.height = H;

  const rng = mulberry32(cfg.seed);
  const labels = cfg.labels || Array.from({ length: cfg.count }, (_, i) => String(i + 1));
  const n = labels.length;

  // rangées : la plus large devant
  const front = Math.max(4, Math.ceil(Math.sqrt(n * 2.7)));
  const rows = [];
  let left = n, size = front;
  while (left > 0) { const k = Math.min(size, left); rows.push(new Array(k)); left -= k; size = Math.max(2, size - 1); }

  // renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.id = 'gl';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(cfg.theme.sky);
  scene.fog = new THREE.Fog(cfg.theme.sky, 60, 140);
  scene.add(new THREE.HemisphereLight('#ffffff', '#6a8a50', 1.6));
  const sun = new THREE.DirectionalLight('#fff4e0', 2.4);
  sun.position.set(6, 14, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -10, near: 1, far: 50 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  const world = buildWorld(scene, cfg, rows, rng);

  // personnages
  const chars = [];
  let idx = 0;
  rows.forEach((row, r) => {
    for (let k = 0; k < row.length; k++) {
      const label = labels[idx];
      const x = (k - (row.length - 1) / 2) * 1.18;
      const z = -r * 1.0 + (rng() - 0.5) * 0.08;
      const feetY = 0.5 + r * STEP + 0.04;
      const obj = makeCharacter(rng);
      obj.position.set(x, feetY + CENTER_Y, z);
      obj.rotation.y = (rng() - 0.5) * 0.3;
      scene.add(obj);
      const texN = makeBadge(label, '#ffffff', '#1b1b1b');
      const texR = makeBadge(label, '#ec2b2b', '#ffffff');
      const texG = makeBadge(label, '#f2b705', '#1b1b1b');
      const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: texN, depthTest: false }));
      badge.scale.set(0.5 * texN.userData.aspect, 0.5, 1);
      badge.renderOrder = 10 + r; // les numéros restent toujours lisibles
      scene.add(badge);
      chars.push({
        label, obj, badge, texN, texR, texG, row: r,
        home: obj.position.clone(), homeRotY: obj.rotation.y,
        phase: rng() * 10,
        mode: 'idle', vel: new THREE.Vector3(), ang: new THREE.Vector3(), tGround: 0, landed: 0,
      });
      idx++;
    }
  });

  // calendrier des éliminations
  const order = chars.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  if (cfg.winner != null) {
    const wi = chars.findIndex((c) => c.label === String(cfg.winner));
    if (wi >= 0) { order.splice(order.indexOf(wi), 1); order.push(wi); }
  }
  const rounds = [];
  let t = cfg.introSec;
  for (let k = 0; k < n - 1; k++) {
    const remainingAfter = n - 1 - k;
    const dur = remainingAfter <= 2 ? cfg.finalRoundsSec : lerp(cfg.roundStartSec, cfg.roundEndSec, k / Math.max(1, n - 4));
    rounds.push({ start: t, dur, idx: order[k], launched: false, crossed: false, ticked: false });
    t += dur;
  }
  const winTime = t;
  const total = t + cfg.outroSec;

  // confettis
  const confN = 260;
  const confetti = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.02, 0.18), new THREE.MeshLambertMaterial(), confN);
  const confState = [];
  const confColors = ['#e63946', '#ffd23f', '#00bbf9', '#9b5de5', '#43aa8b', '#f15bb5', '#ffffff'];
  for (let k = 0; k < confN; k++) {
    confetti.setColorAt(k, new THREE.Color(confColors[k % confColors.length]));
    confState.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(rng() * 8, rng() * 8, rng() * 8) });
  }
  confetti.visible = false;
  scene.add(confetti);

  const camera = new THREE.PerspectiveCamera(56, W / H, 0.1, 400);

  S = {
    cfg, W, H, renderer, scene, camera, world, chars, rows, rounds, winTime, total, rng,
    frame: -1, fps: cfg.fps, events: [], alive: n, confetti, confState, confOn: false,
    winner: chars[order[n - 1]], shake: 0,
    camBase: { pos: new THREE.Vector3(0, 10.5, 20), look: new THREE.Vector3(0, 6.6, -2) },
  };
  return { totalFrames: Math.ceil(total * cfg.fps), fps: cfg.fps, width: W, height: H, winner: S.winner.label };
};

window.getEvents = () => S.events;

// ---------- simulation d'une image ----------
function step(f) {
  const { cfg, chars, rounds, rng } = S;
  const dt = 1 / S.fps;
  const t = f / S.fps;
  const ev = (type) => S.events.push({ t, type });

  // déroulé des manches
  let current = null;
  for (const R of rounds) {
    const tau = t - R.start;
    if (tau < 0) break;
    if (tau < R.dur) current = { R, tau };
    if (!R.ticked) { R.ticked = true; ev('tick'); chars[R.idx].badge.material.map = chars[R.idx].texR; }
    if (!R.crossed && tau >= R.dur * 0.3) { R.crossed = true; ev('cross'); }
    if (!R.launched && tau >= R.dur * 0.45) {
      R.launched = true;
      launch(chars[R.idx]);
      S.alive--;
      S.shake = 1;
      S.hopT = t;
      ev('pop');
    }
  }

  // personnages
  const hop = S.hopT != null ? Math.max(0, Math.sin(clamp((t - S.hopT) / 0.3, 0, 1) * Math.PI)) * 0.18 : 0;
  for (const c of chars) {
    if (c.mode === 'idle') {
      const isWinner = c === S.winner && t >= S.winTime;
      let y = c.home.y + Math.abs(Math.sin(t * 3 + c.phase)) * 0.04 + hop;
      let x = c.home.x;
      if (current && chars[current.R.idx] === c) x += Math.sin(t * 70) * 0.05; // la cible tremble
      if (isWinner) {
        const tw = t - S.winTime;
        y = c.home.y + Math.abs(Math.sin(tw * 5)) * 0.9;
        const sc = lerp(1, 1.35, clamp(tw / 0.6, 0, 1));
        c.obj.scale.setScalar(sc);
        c.obj.rotation.y = c.homeRotY + Math.sin(tw * 2.5) * 0.4;
        c.badge.material.map = c.texG;
      }
      c.obj.position.set(x, y, c.home.z);
    } else if (c.mode !== 'gone') {
      physics(c, dt, t, ev);
    }
    c.badge.position.set(c.obj.position.x, c.obj.position.y + 1.25 * c.obj.scale.y, c.obj.position.z);
  }

  // nuages
  for (const cl of S.world.clouds) { cl.position.x += cl.userData.speed * dt; if (cl.position.x > 45) cl.position.x = -45; }

  // fin : confettis
  if (t >= S.winTime && !S.confOn) {
    S.confOn = true; ev('win');
    S.confetti.visible = true;
    const wp = S.winner.obj.position;
    for (const p of S.confState) {
      p.p.set(wp.x + (rng() - 0.5) * 3, wp.y + 6 + rng() * 6, wp.z + 1 + (rng() - 0.5) * 3);
      p.v.set((rng() - 0.5) * 4, -1 - rng() * 2, (rng() - 0.5) * 2);
    }
  }
  if (S.confOn) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    S.confState.forEach((p, k) => {
      p.v.y = Math.max(p.v.y - 3 * dt, -3);
      p.p.addScaledVector(p.v, dt);
      p.p.x += Math.sin(t * 3 + k) * 0.01;
      if (p.p.y < 0.05) p.p.y = 0.05;
      p.r.set(p.r.x + p.w.x * dt, p.r.y + p.w.y * dt, p.r.z + p.w.z * dt);
      q.setFromEuler(p.r);
      m.compose(p.p, q, new THREE.Vector3(1, 1, 1));
      S.confetti.setMatrixAt(k, m);
    });
    S.confetti.instanceMatrix.needsUpdate = true;
  }

  // bannière
  let view;
  if (t >= S.winTime) {
    view = { label: S.winner.label, cross: 0, cardScale: 0.88 + 0.12 * easeOutBack(clamp((t - S.winTime) / 0.4, 0, 1)), win: true };
  } else if (current) {
    const { R, tau } = current;
    view = {
      label: chars[R.idx].label,
      cross: clamp((tau - R.dur * 0.3) / Math.min(0.25, R.dur * 0.2), 0, 1),
      cardScale: 0.85 + 0.15 * easeOutBack(clamp(tau / 0.22, 0, 1)),
    };
  } else {
    view = { label: '?', cross: 0, cardScale: 1 };
  }
  view.alive = S.alive; view.total = chars.length;
  drawBanner(S.world.banner, cfg, view);

  // caméra
  const cam = S.camera;
  const prog = clamp(t / S.winTime, 0, 1);
  const pos = S.camBase.pos.clone(); pos.z -= prog * 1.5; pos.y -= prog * 0.3;
  const look = S.camBase.look.clone();
  if (t >= S.winTime) {
    const k = easeInOut(clamp((t - S.winTime) / 1.4, 0, 1));
    const wp = S.winner.home;
    pos.lerp(new THREE.Vector3(wp.x * 0.5, wp.y + 3.2, wp.z + 11), k);
    look.lerp(new THREE.Vector3(wp.x * 0.7, wp.y + 2.2, wp.z), k);
  }
  S.shake *= 0.85;
  pos.x += Math.sin(t * 90) * 0.06 * S.shake;
  pos.y += Math.cos(t * 77) * 0.06 * S.shake;
  cam.position.copy(pos);
  cam.lookAt(look);
}

function launch(c) {
  const r = S.rng;
  c.mode = 'fly';
  c.badge.visible = false;
  const side = c.home.x === 0 ? (r() < 0.5 ? -1 : 1) : Math.sign(c.home.x);
  c.vel.set(side * (0.8 + r() * 2.2) + (r() - 0.5), 7.5 + r() * 2 + c.row * 0.4, 5.2 + r() * 2 + c.row * 0.7);
  c.ang.set(7 + r() * 6, (r() - 0.5) * 4, (r() - 0.5) * 6);
}

function physics(c, dt, t, ev) {
  const sub = 3, h = dt / sub, o = c.obj;
  for (let s = 0; s < sub; s++) {
    if (c.mode === 'fly') {
      c.vel.y -= 26 * h;
      o.position.addScaledVector(c.vel, h);
      o.rotation.x += c.ang.x * h; o.rotation.y += c.ang.y * h; o.rotation.z += c.ang.z * h;
      const floor = 0.3;
      if (o.position.y < floor && c.vel.y < 0) {
        o.position.y = floor;
        if (c.vel.y < -4 && c.landed < 2) {
          c.vel.y = -c.vel.y * 0.3; c.vel.x *= 0.5; c.vel.z *= 0.45; c.ang.multiplyScalar(0.4);
          c.landed++;
          if (c.landed === 1) ev('thud');
        } else {
          c.mode = 'ground'; c.tGround = t;
          c.targetX = Math.round((o.rotation.x - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2;
          c.targetZ = Math.round(o.rotation.z / Math.PI) * Math.PI;
          if (!c.landed) ev('thud');
        }
      }
    }
  }
  if (c.mode === 'ground') {
    const k = 1 - Math.pow(0.001, dt);
    o.rotation.x = lerp(o.rotation.x, c.targetX, k);
    o.rotation.z = lerp(o.rotation.z, c.targetZ, k);
    o.position.x += c.vel.x * dt * 0.3; c.vel.x *= 0.9;
    o.position.z += c.vel.z * dt * 0.3; c.vel.z *= 0.9;
    const age = t - c.tGround;
    o.position.y = 0.24 - Math.max(0, age - 1.6) * 0.8;
    if (age > 2.6) { c.mode = 'gone'; o.visible = false; }
  }
}

// ---------- rendu ----------
function composite(t) {
  const { W, H, cfg } = S;
  S.renderer.render(S.scene, S.camera);
  octx.drawImage(S.renderer.domElement, 0, 0, W, H);
  const u = W / 1080;
  // titre
  const intro = clamp(t / 0.5, 0, 1);
  const titleScale = t < cfg.introSec ? 0.6 + 0.4 * easeOutBack(intro) : 1;
  if (t < S.winTime) {
    octx.save();
    octx.translate(W / 2, H * 0.075);
    octx.scale(titleScale, titleScale);
    outlinedText(octx, cfg.title, 0, 0, 112 * u, '#ffffff', '#000', W * 0.9);
    octx.restore();
    if (cfg.subtitle) outlinedText(octx, cfg.subtitle, W / 2, H * 0.075 + 100 * u, 58 * u, '#ffd23f', '#000', W * 0.9);
  } else {
    const k = easeOutBack(clamp((t - S.winTime - 0.6) / 0.5, 0, 1));
    if (k > 0) {
      const txt1 = cfg.winnerText.replace('{label}', S.winner.label).replace('{cardHeader}', cfg.cardHeader.toLowerCase());
      octx.save();
      octx.translate(W / 2, H * 0.14);
      octx.scale(k, k);
      outlinedText(octx, txt1, 0, 0, 92 * u, '#ffffff', '#000', W * 0.92);
      outlinedText(octx, cfg.winnerText2, 0, 120 * u, 130 * u, '#ffd23f', '#000', W * 0.92);
      octx.restore();
    }
  }
}

// avance la simulation sans dessiner (pour qu'un rendu parallèle démarre au milieu)
window.advance = (i) => { while (S.frame < i) { S.frame++; step(S.frame); } };

window.renderFrame = (i, quality = 0.92) => {
  while (S.frame < i) { S.frame++; step(S.frame); }
  composite(i / S.fps);
  return quality ? out.toDataURL('image/jpeg', quality) : null;
};

// ---------- aperçu temps réel dans le navigateur ----------
const params = new URLSearchParams(location.search);
if (params.has('preview')) {
  (async () => {
    const cfgUrl = params.get('config') || '/configs/juin.json';
    const cfg = await (await fetch(cfgUrl)).json();
    let info = await window.setupScene({ ...cfg, scale: Number(params.get('scale') || 0.5) });
    let t0 = performance.now();
    const loop = async () => {
      let f = Math.floor(((performance.now() - t0) / 1000) * info.fps);
      if (f >= info.totalFrames) {
        S.renderer.dispose();
        info = await window.setupScene({ ...cfg, scale: Number(params.get('scale') || 0.5) });
        t0 = performance.now(); f = 0;
      }
      window.renderFrame(f, 0);
      requestAnimationFrame(loop);
    };
    loop();
  })();
}
