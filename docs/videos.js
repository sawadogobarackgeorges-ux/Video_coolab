/* Vidéos chrétiennes : des liens YouTube publics, vérifiés par l'IA avant d'apparaître */
const VIDEOS = { liste: null, erreur: '', genre: '' };
const GENRES_VIDEO = {
  louange: 'Louange', predication: 'Prédication', temoignage: 'Témoignage',
  enseignement: 'Enseignement', enfants: 'Enfants', autre: 'Autre',
};
const ERREURS_VIDEO = {
  lien: 'Ce lien n\'est pas un lien YouTube. Dans YouTube, touche « Partager » puis « Copier le lien ».',
  deja: 'Cette vidéo est déjà dans Parolia 🙏',
  limite: 'Tu as déjà proposé 3 vidéos aujourd\'hui. Reviens demain 🙏',
  compte: 'Connecte-toi avec ton email pour proposer une vidéo.',
  introuvable: 'Cette vidéo est privée, supprimée ou ne peut pas être lue ici. Choisis une vidéo publique.',
  occupe: 'La vérification est occupée. Ta vidéo n\'est pas publiée, réessaie dans quelques minutes 🙏',
  patiente: 'Parolia regarde déjà ta vidéo. Attends un petit moment 🙏',
  reseau: 'Pas de connexion internet.',
  serveur: 'Le serveur Parolia ne répond pas. Réessaie plus tard 🙏',
};
const imageVideo = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const vignette = id => el('img', { src: imageVideo(id), alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: e => e.currentTarget.remove() });
const iconeLecture = () => el('span', { class: 'vd-play' }, svgIc('i-play'));

async function chargerVideos() {
  const r = await serveur('video_lire', { email: etat.email });
  if (r.ok) { VIDEOS.liste = r.videos || []; VIDEOS.erreur = ''; }
  else if (!VIDEOS.liste) VIDEOS.erreur = r.erreur === 'action inconnue' ? 'bientot' : r.erreur === 'reseau' ? 'reseau' : 'serveur';
  if (DEFI.onglet === 'videos') dessinerVideos();
}

function videVideos(image, titre, texte, ...suite) {
  return el('div', { class: 'commu-vide' }, el('div', { class: 'commu-vide-ic' }, image), el('h3', {}, titre), el('p', {}, texte), ...suite);
}

function dessinerVideos() {
  const zone = $('#commuVideos');
  if (VIDEOS.erreur) {
    const [image, titre, texte] = {
      bientot: ['🎬', 'Les vidéos s\'ouvrent bientôt', 'Tu pourras partager tes vidéos YouTube chrétiennes ici.'],
      reseau: ['📡', 'Pas de connexion', 'Vérifie ta connexion internet, puis réessaie.'],
      serveur: ['🕊️', 'Le serveur ne répond pas', 'Réessaie un peu plus tard.'],
    }[VIDEOS.erreur];
    zone.replaceChildren(videVideos(image, titre, texte,
      el('button', { class: 'btn', type: 'button', onclick: () => { VIDEOS.erreur = ''; dessinerVideos(); chargerVideos(); } }, 'Réessayer')));
    return;
  }
  if (!VIDEOS.liste) {
    zone.replaceChildren(el('div', { class: 'vd-grille' }, [0, 1, 2].map(() => el('div', { class: 'commu-post squelette' }, el('i'), el('i'), el('i')))));
    return;
  }
  const cachees = etat.videosCachees || [];
  const visibles = VIDEOS.liste.filter(v => !cachees.includes(v.id));
  const presents = Object.keys(GENRES_VIDEO).filter(g => visibles.some(v => v.genre === g));
  if (!presents.includes(VIDEOS.genre)) VIDEOS.genre = '';
  const filtre = (g, nom) => el('button', { type: 'button', class: VIDEOS.genre === g ? 'on' : '', onclick: () => { VIDEOS.genre = g; dessinerVideos(); } }, nom);
  const liste = visibles.filter(v => !VIDEOS.genre || v.genre === VIDEOS.genre);
  zone.replaceChildren(
    el('button', { class: 'vd-ajouter', type: 'button', onclick: proposerVideo }, iconeLecture(),
      el('span', {}, el('b', {}, 'Partager une vidéo'), el('small', {}, 'Colle un lien YouTube chrétien')), svgIc('i-chevron')),
    presents.length > 1 ? el('div', { class: 'commu-filtres' }, filtre('', 'Tout'), presents.map(g => filtre(g, GENRES_VIDEO[g]))) : '',
    liste.length ? el('div', { class: 'vd-grille' }, liste.map(carteVideo))
      : videVideos('🎬', 'Sois le premier !', 'Partage une louange, une prédication ou un témoignage.'));
}

function boutonAmen(v) {
  const aime = () => !!(etat.videosAmen || {})[v.id];
  const b = el('button', { class: 'commu-act' + (aime() ? ' on' : ''), type: 'button', onclick: () => {
    const annuler = aime();
    etat.videosAmen = { ...etat.videosAmen };
    if (annuler) delete etat.videosAmen[v.id]; else etat.videosAmen[v.id] = 1;
    v.amen = Math.max(0, v.amen + (annuler ? -1 : 1)); sauver();
    b.classList.toggle('on', !annuler); b.querySelector('b').textContent = v.amen || '';
    if (!annuler) { vibrer(15); b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 500); }
    serveur('video_amen', { id: v.id, annuler });
  } }, '🙌 Amen', el('b', {}, v.amen || ''));
  return b;
}

function carteVideo(v) {
  return el('article', { class: 'vd-carte' },
    el('button', { class: 'vd-image', type: 'button', 'aria-label': `Regarder : ${v.titre}`, onclick: () => regarderVideo(v) },
      vignette(v.yt), iconeLecture(), el('span', { class: 'vd-genre' }, GENRES_VIDEO[v.genre] || GENRES_VIDEO.autre)),
    el('h3', {}, v.titre),
    el('p', { class: 'vd-qui' }, el('span', {}, v.chaine), el('small', {}, `Partagé par ${v.prenom} · ${ilYa(v.t)}`)),
    el('div', { class: 'commu-actions' }, boutonAmen(v),
      el('button', { class: 'commu-act commu-plus', type: 'button', 'aria-label': 'Plus', onclick: () => menuVideo(v) }, '⋯')));
}

function regarderVideo(v) {
  const f = el('div', { class: 'eg-page vd-page', role: 'dialog', 'aria-label': v.titre },
    el('header', { class: 'eg-haut' }, el('button', { class: 'eg-fermer', type: 'button', 'aria-label': 'Fermer', onclick: () => { f.remove(); dessinerVideos(); } }, '‹'), el('h2', {}, v.titre)),
    el('div', { class: 'vd-lecteur' + (v.court ? ' court' : '') }, el('iframe', {
      src: `https://www.youtube-nocookie.com/embed/${v.yt}?autoplay=1&rel=0&playsinline=1`, title: v.titre,
      allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: '', referrerpolicy: 'strict-origin-when-cross-origin' })),
    el('div', { class: 'vd-bas' }, el('p', { class: 'vd-qui' }, el('span', {}, v.chaine), el('small', {}, `Partagé par ${v.prenom}`)),
      el('div', { class: 'commu-actions' }, boutonAmen(v),
        el('button', { class: 'commu-act', type: 'button', onclick: () => partagerVideo(v) }, 'Partager'),
        el('a', { class: 'commu-act', href: `https://www.youtube.com/watch?v=${v.yt}`, target: '_blank', rel: 'noopener' }, 'Ouvrir dans YouTube'))));
  document.body.append(f);
}

const partagerVideo = v => partagerTexte(`${v.titre}\nhttps://youtu.be/${v.yt}\n\n${LIEN_APP}`);

function feuilleVideo(titre) {
  const boite = el('div', { class: 'al-feuille-boite' }, el('h3', {}, titre));
  const f = el('div', { class: 'al-feuille', onclick: e => { if (e.target === f) f.remove(); } }, boite);
  document.body.append(f);
  return { boite, fermer: () => f.remove(), ouverte: () => f.isConnected };
}

function menuVideo(v) {
  const { boite, fermer } = feuilleVideo(v.titre);
  const oter = () => { VIDEOS.liste = VIDEOS.liste.filter(x => x.id !== v.id); dessinerVideos(); };
  boite.append(
    el('button', { class: 'btn large', type: 'button', onclick: () => { fermer(); partagerVideo(v); } }, '📤 Partager'),
    v.moi ? el('button', { class: 'btn large', type: 'button', onclick: async () => {
      if (!confirm('Retirer ta vidéo ?')) return;
      fermer();
      const r = await serveur('video_retirer', { id: v.id, email: etat.email });
      if (r.ok) { oter(); toast('Vidéo retirée'); } else toast('Impossible de retirer pour le moment');
    } }, '🗑️ Retirer ma vidéo')
      : el('button', { class: 'btn large', type: 'button', onclick: () => {
        fermer();
        etat.videosCachees = [...(etat.videosCachees || []), v.id]; sauver(); oter();
        serveur('video_signaler', { id: v.id, email: etat.email });
        toast('Merci, la vidéo est signalée et cachée pour toi 🛡️');
      } }, '🚩 Signaler cette vidéo'),
    el('button', { class: 'al-stop', type: 'button', onclick: fermer }, 'Fermer'));
}

function proposerVideo() {
  if (!etat.email) { toast(ERREURS_VIDEO.compte); return; }
  const { boite, fermer, ouverte } = feuilleVideo('Partager une vidéo');
  const champ = el('input', { type: 'url', class: 'vd-lien', inputmode: 'url', autocomplete: 'off', placeholder: 'Lien YouTube', 'aria-label': 'Lien YouTube' });
  const apercu = el('div', { class: 'vd-apercu cache' });
  const avis = el('p', { class: 'vd-avis cache', role: 'status' });
  const accord = el('input', { type: 'checkbox' }); accord.checked = !!etat.videosRegles;
  const envoyer = el('button', { class: 'btn principal large', type: 'button', disabled: '' }, 'Faire vérifier ma vidéo');
  const dire = (texte, genre = '') => { avis.textContent = texte; avis.className = `vd-avis ${genre}${texte ? '' : ' cache'}`; };
  const suivre = () => {
    const id = idYouTube(champ.value);
    envoyer.disabled = !id || !accord.checked;
    apercu.classList.toggle('cache', !id);
    if (id && apercu.dataset.id !== id) { apercu.dataset.id = id; apercu.replaceChildren(vignette(id)); }
    dire(champ.value.trim() && !id ? ERREURS_VIDEO.lien : '');
  };
  champ.addEventListener('input', suivre); accord.addEventListener('change', suivre);
  const coller = navigator.clipboard?.readText && !EST_APPLI ? el('button', { class: 'btn', type: 'button', onclick: async () => {
    try { champ.value = await navigator.clipboard.readText(); suivre(); } catch (e) { champ.focus(); }
  } }, 'Coller') : '';
  envoyer.addEventListener('click', async () => {
    const yt = idYouTube(champ.value), court = /\/shorts\//.test(champ.value);
    etat.videosRegles = true; sauver();
    champ.disabled = accord.disabled = envoyer.disabled = true;
    apercu.classList.add('verifie');
    dire('Parolia regarde et écoute le début de ta vidéo. Ça peut prendre une minute.');
    const r = await serveur('video_proposer', { email: etat.email, prenom: etat.prenom, yt, court });
    apercu.classList.remove('verifie');
    champ.disabled = accord.disabled = false;
    if (r.ok) {
      fermer(); toast('Ta vidéo est publiée 🎬'); mission('commu');
      VIDEOS.genre = ''; chargerVideos(); return;
    }
    const texte = r.erreur === 'refuse' ? 'Cette vidéo n\'est pas acceptée dans Parolia.' : r.coupe && r.erreur !== 'reseau'
      ? 'La connexion a été coupée. Regarde dans une minute si ta vidéo est publiée.' : ERREURS_VIDEO[r.erreur] || ERREURS_VIDEO.serveur;
    if (!ouverte()) { toast(texte); return; }
    dire(texte, 'non');
    if (r.erreur === 'refuse' && r.raison) avis.append(el('small', {}, r.raison));
    envoyer.disabled = r.erreur === 'refuse' || r.erreur === 'deja';
  });
  boite.append(el('div', { class: 'vd-champ' }, champ, coller), apercu, avis,
    el('label', { class: 'vd-accord' }, accord, el('span', {}, 'Ma vidéo parle de la foi chrétienne. Rien de violent, de sexuel, de haineux, ni d\'arnaque.')),
    envoyer, el('button', { class: 'al-stop', type: 'button', onclick: fermer }, 'Fermer'));
  if (!coller) champ.focus();
}
