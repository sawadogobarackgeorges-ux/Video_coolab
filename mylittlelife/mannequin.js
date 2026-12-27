// Le personnage à créer : des calques d'images (corps, tenue, visage, cheveux) assemblés et colorés sur un canvas.
const PEAUX = [['1', '#ffffff'], ['2', '#fbe6d2'], ['3', '#f2d3b4'], ['4', '#e3bb94'], ['5', '#d3a67f'], ['6', '#c4926c'], ['7', '#b07c5a'], ['8', '#9c6b4c'], ['9', '#855743'], ['10', '#704738'], ['11', '#5e3b30'], ['12', '#4c302a']];
const COUL_CHEVEUX = [['Naturel', ''], ['Roux', '#d0481f'], ['Auburn', '#8c3a22'], ['Châtain', '#8f5a34'], ['Doré', '#c78a3c'], ['Blond', '#f0c95a'], ['Argent', '#9a9aa6'], ['Rose', '#ff6fae'], ['Violet', '#9a5be0'], ['Bleu', '#3f8fe0'], ['Vert', '#3fb27a']];
const COUL_YEUX = [['Bleus', ''], ['Marron', '#8a5128'], ['Verts', '#3f9a54'], ['Violets', '#8d55d6'], ['Gris', '#8c8c94'], ['Miel', '#c98a1c']];
const suite = (p, n, saut = []) => Array.from({ length: n }, (_, i) => i + 1).filter(i => !saut.includes(i)).map(i => p + i);
const COIFFURES = ['ch0', ...suite('ch', 12)], BOUCHES = ['bouche0', ...suite('bo', 8)];
const ROBES = ['corps', ...suite('ro', 12, [10])], HAUTS = suite('ha', 9), BAS = suite('ba', 12);
const calques = {};
const calque = n => calques[n] || (calques[n] = new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete calques[n]; non(new Error('image ' + n)); }; i.src = IMG[`images/m/${n}.webp`]; }));
function teinte(img, masque, couleur, mode) { // colore `img` là où `masque` est opaque
  const f = document.createElement('canvas'), t = document.createElement('canvas'); f.width = t.width = 450; f.height = t.height = 595;
  const a = f.getContext('2d'), b = t.getContext('2d');
  b.drawImage(masque, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = couleur; b.fillRect(0, 0, 450, 595);
  a.drawImage(img, 0, 0); a.globalCompositeOperation = mode; a.drawImage(t, 0, 0);
  a.globalCompositeOperation = 'destination-in'; a.drawImage(img, 0, 0); return f;
}
async function dessinerMannequin(cv, l) {
  const entier = l.robe == 'corps', noms = [entier ? 'corps' : 'nu', entier ? 'peau_robe' : 'peau', 'iris', 'sourcils', l.ch, l.bo];
  const long = ['ch1', 'ch3'].includes(l.ch), tenue = entier ? [] : l.robe ? [l.robe] : [l.bas, l.haut];
  const im = await Promise.all([...noms, ...tenue, ...(long ? [l.ch + 'd'] : [])].map(calque)), g = cv.getContext('2d');
  let corps = im[0];
  if (l.peau != '#ffffff') corps = teinte(corps, im[1], l.peau, 'multiply');
  if (l.yeux) corps = teinte(corps, im[2], l.yeux, 'color');
  const cheveux = i => l.couleur ? teinte(i, i, l.couleur, 'color') : i;
  g.clearRect(0, 0, 450, 595);
  if (long) g.drawImage(cheveux(im[im.length - 1]), 0, 0);
  g.drawImage(corps, 0, 0); tenue.forEach((_, i) => g.drawImage(im[6 + i], 0, 0));
  g.drawImage(cheveux(im[3]), 0, 0); g.drawImage(im[5], 0, 0); g.drawImage(cheveux(im[4]), 0, 0);
}
const auPif = t => t[Math.floor(Math.random() * t.length)];
function lookAuHasard() {
  const r = Math.random() < .5;
  return { peau: auPif(PEAUX)[1], yeux: auPif(COUL_YEUX)[1], ch: auPif(COIFFURES), couleur: Math.random() < .6 ? '' : auPif(COUL_CHEVEUX)[1], bo: auPif(BOUCHES), robe: r ? auPif(ROBES) : '', haut: auPif(HAUTS), bas: auPif(BAS) };
}
