/* Espace enfants : histoires à écouter, quiz en images, petites prières, verset à remettre dans l'ordre */
const enfants = () => (etat.enfants = etat.enfants || { etoiles: 0 });
const imageEnfant = n => el('img', { src: `img/livres/${String(n).padStart(2, '0')}.webp`, alt: '' });
// [numéro dans HISTOIRES, image]
const HISTOIRES_ENFANTS = [[0, 62], [1, 1], [6, 9], [8, 27], [9, 32], [10, 40], [11, 41], [12, 60], [13, 64], [15, 43]];
// [question, bonne image, autres images]
const QUIZ_ENFANTS = [
  ['Qui a avalé Jonas ?', 32, 27, 12],
  ['Quel signe Dieu a mis dans le ciel après le déluge ?', 1, 62, 34],
  ['Avec quoi David a vaincu Goliath ?', 9, 7, 65],
  ['Avec qui Daniel a passé la nuit dans la fosse ?', 27, 42, 38],
  ['Qui a rapporté une feuille à Noé ?', 43, 35, 29],
  ['Qui a guidé les mages vers Jésus ?', 40, 56, 20],
  ['Sur quel animal Jésus est entré à Jérusalem ?', 38, 12, 42],
  ['Jésus a nourri la foule avec du pain et quoi ?', 60, 22, 51],
  ['De qui s\'occupe le bon berger ?', 42, 27, 32],
  ['Comment David calmait le roi Saül ?', 19, 15, 55],
  ['Avec quoi les murs de Jéricho sont tombés ?', 6, 15, 58],
  ['Dieu a parlé à Moïse dans un buisson. Il y avait quoi ?', 3, 18, 25],
  ['Où était Jésus quand il a calmé la tempête ?', 41, 64, 16],
  ['Sur quoi l\'homme sage construit sa maison ?', 9, 2, 25],
  ['Qu\'est-ce que Dieu a ouvert pour Moïse et son peuple ?', 2, 31, 17],
  ['Que porte un roi sur la tête ?', 10, 54, 47],
  ['Quelle image montre l\'amour de Dieu ?', 46, 7, 39],
  ['Où Zachée est monté pour voir Jésus ?', 51, 28, 11],
  ['Que faisaient Pierre et André au bord du lac ?', 61, 6, 13],
];
const PRIERES_ENFANTS = [
  [62, 'Le matin', 'Merci Seigneur pour ce nouveau jour. Garde-moi et aide-moi à être gentil avec tout le monde. Amen.'],
  [8, 'Avant de manger', 'Merci Seigneur pour ce repas. Bénis ceux qui l\'ont préparé, et donne à manger à ceux qui ont faim. Amen.'],
  [4, 'Avant de dormir', 'Seigneur, merci pour cette journée. Veille sur moi et sur ma famille pendant la nuit. Amen.'],
  [49, 'Quand j\'ai peur', 'Jésus, j\'ai un peu peur. Reste près de moi. Avec toi, je ne suis jamais seul. Amen.'],
  [64, 'Pour ma famille', 'Seigneur, bénis ma maison. Aide-nous à nous aimer et à nous pardonner. Amen.'],
  [46, 'Pour demander pardon', 'Seigneur, pardonne-moi quand je fais du mal. Donne-moi un cœur doux comme le tien. Amen.'],
];
const VERSETS_ENFANTS = [[1, 1, 1], [19, 23, 1], [50, 4, 13], [52, 5, 16], [19, 119, 105], [62, 4, 19], [45, 12, 21], [19, 118, 24], [19, 136, 1]];

const enLangue = t => (typeof traduire === 'function' && traduire(t)) || t;
function gagnerEtoiles(n) { enfants().etoiles += n; sauver(); document.querySelectorAll('.enf-etoiles b').forEach(b => { b.textContent = enfants().etoiles; }); }
function pageEnfant(titre, auDepart) {
  const p = pageCulte(titre, () => { taireVoix(); auDepart?.(); });
  p.corps.classList.add('enf-corps'); p.corps.parentElement.classList.add('enf-page');
  p.corps.previousElementSibling.append(el('span', { class: 'enf-etoiles' }, imageEnfant(40), el('b', {}, String(enfants().etoiles))));
  return p;
}
const boutonVoix = texte => el('button', { class: 'btn enf-voix', type: 'button', onclick: () => { taireVoix(); dire(texte); } }, '🔊 Écouter');

function espaceEnfants() {
  const { corps } = pageEnfant('Espace enfants');
  const jeu = (classe, image, titre, go) => el('button', { class: `enf-jeu ${classe}`, type: 'button', onclick: go }, imageEnfant(image), el('b', {}, titre));
  corps.append(
    el('div', { class: 'enf-jeux' },
      jeu('a', 50, 'Le quiz en images', quizEnfants), jeu('b', 5, 'Le verset mélangé', versetMelange), jeu('c', 44, 'Mes petites prières', prieresEnfants)),
    el('h3', {}, 'Écoute une histoire'),
    el('div', { class: 'enf-histoires' }, HISTOIRES_ENFANTS.map(([i, image]) => {
      const h = HISTOIRES[i];
      return el('button', { class: 'enf-histoire', type: 'button', onclick: () => histoireEnfant(i) },
        el('span', { style: `background-image:url(img/scenes/${String(h[1]).padStart(2, '0')}.webp)` }, imageEnfant(image)), el('b', {}, h[0]));
    })));
}
async function histoireEnfant(i) {
  const [nom, b, c, v1, v2] = HISTOIRES[i];
  let vs = [];
  try { vs = ((await chargerLivre(b))[c - 1] || []).slice(v1 - 1, v2); } catch (e) {}
  if (!vs.length) { toast('Pas de connexion internet.'); return; }
  regarderHistoire(nom, `${livre(b).name} ${c}:${v1}-${v2}`, `img/scenes/${String(b).padStart(2, '0')}.webp`, vs, () => {
    if (!(etat.histVues || {})[i]) gagnerEtoiles(3);
    etat.histVues = { ...(etat.histVues || {}), [i]: 1 }; sauver(); mission('histoire');
  }, i);
}

function finEnfant(corps, etoiles, rejouer, fermer) {
  sonQuiz('fin'); fete();
  corps.replaceChildren(el('div', { class: 'enf-fin' }, imageEnfant(50), el('h3', {}, 'Bravo !'),
    el('p', { class: 'enf-gain' }, Array.from({ length: etoiles }, () => imageEnfant(40))),
    el('button', { class: 'btn principal large', type: 'button', onclick: rejouer }, 'Rejouer'),
    el('button', { class: 'btn large', type: 'button', onclick: fermer }, 'Fermer')));
}

function quizEnfants() {
  const { corps, fermer, ouverte } = pageEnfant('Le quiz en images');
  const jouer = () => {
    const qs = melanger([...QUIZ_ENFANTS]).slice(0, 5);
    let i = 0, etoiles = 0;
    const poser = () => {
      if (!ouverte()) return;
      if (i >= qs.length) { gagnerEtoiles(Math.max(1, etoiles)); finEnfant(corps, Math.max(1, etoiles), jouer, fermer); return; }
      const [question, bonne, ...autres] = qs[i], texte = enLangue(question);
      let essais = 0;
      const choix = el('div', { class: 'enf-choix' }, melanger([bonne, ...autres]).map(n => {
        const b = el('button', { type: 'button', 'aria-label': `Image ${n}`, onclick: () => {
          if (choix.classList.contains('fini')) return;
          if (n !== bonne) { essais++; b.classList.add('non'); b.disabled = true; sonQuiz('faux'); return; }
          choix.classList.add('fini'); b.classList.add('oui'); sonQuiz('bon'); vibrer(20);
          if (!essais) etoiles++;
          setTimeout(() => { i++; poser(); }, 1100);
        } }, imageEnfant(n));
        return b;
      }));
      corps.replaceChildren(el('div', { class: 'enf-points' }, qs.map((q, k) => el('i', { class: k < i ? 'fait' : k === i ? 'ici' : '' }))),
        el('h3', { class: 'enf-question' }, question), VOIX_TEL ? boutonVoix(texte) : '', choix);
      taireVoix(); dire(texte);
    };
    poser();
  };
  jouer();
}

function prieresEnfants() {
  const { corps } = pageEnfant('Mes petites prières');
  corps.append(...PRIERES_ENFANTS.map(([image, titre, texte]) => el('article', { class: 'enf-priere' }, imageEnfant(image),
    el('div', {}, el('h3', {}, titre), el('p', {}, texte), VOIX_TEL ? boutonVoix(enLangue(texte)) : ''))));
}

async function versetEnfant([b, c, v]) {
  const mots = t => String(t || '').replace(/^(Cantique|Psaume)[^.]*\.\s*/, '').trim().split(/\s+/).filter(Boolean);
  let m = [];
  try { m = mots((await chargerVersion(b))[c - 1][v - 1]); } catch (e) {}
  // Écriture sans espaces ou verset trop long : on prend la version française
  if (m.length < 3 || m.length > 18) m = mots((await chargerLivre(b))[c - 1][v - 1]);
  return m;
}
function versetMelange() {
  const { corps, fermer, ouverte } = pageEnfant('Le verset mélangé');
  const jouer = async () => {
    const [b, c, v] = VERSETS_ENFANTS[Math.floor(Math.random() * VERSETS_ENFANTS.length)];
    let mots;
    try { mots = await versetEnfant([b, c, v]); } catch (e) { corps.replaceChildren(el('p', {}, 'Pas de connexion internet.')); return; }
    if (!ouverte()) return;
    // De longs versets : les mots vont par deux ou trois, il reste au plus 8 étiquettes
    const pas = Math.ceil(mots.length / 8), blocs = [];
    for (let i = 0; i < mots.length; i += pas) blocs.push(mots.slice(i, i + pas).join(' '));
    const phrase = el('p', { class: 'enf-phrase', 'data-brut': '' });
    let i = 0, fautes = 0;
    const cartes = el('div', { class: 'enf-mots', 'data-brut': '' }, melanger([...blocs]).map(m => {
      const carte = el('button', { type: 'button', onclick: () => {
        if (m !== blocs[i]) { fautes++; sonQuiz('faux'); carte.classList.remove('non'); void carte.offsetWidth; carte.classList.add('non'); return; }
        i++; sonQuiz('bon'); phrase.append(el('span', {}, m + ' ')); carte.classList.add('pris'); carte.disabled = true;
        if (i < blocs.length) return;
        const etoiles = fautes > 3 ? 1 : fautes ? 2 : 3;
        gagnerEtoiles(etoiles); taireVoix(); dire(mots.join(' '));
        setTimeout(() => { if (ouverte()) { finEnfant(corps, etoiles, jouer, fermer); corps.firstChild.insertBefore(el('p', { class: 'enf-phrase', 'data-brut': '' }, mots.join(' ')), corps.firstChild.children[2]); } }, 1500);
      } }, m);
      return carte;
    }));
    corps.replaceChildren(el('h3', { class: 'enf-question' }, 'Touche les mots dans le bon ordre'),
      el('p', { class: 'enf-ref' }, `${livre(b).name} ${c}:${v}`), phrase, cartes, VOIX_TEL ? boutonVoix(mots.join(' ')) : '');
  };
  jouer();
}
