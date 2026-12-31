/* Photos et vidéos du téléphone : choisies dans la galerie ou filmées, coupées à une minute,
   allégées sur l'appareil, puis envoyées au serveur qui les fait vérifier par l'IA */
const MEDIA = { duree: 60, cote: 854, debit: 900000, octetsMax: 11e6, photo: 1280, copie: 'parolia-medias' };
const ERREURS_MEDIA = {
  ...ERREURS_VIDEO,
  limite: 'Tu as déjà partagé 5 fois aujourd\'hui. Reviens demain 🙏',
  compte: 'Connecte-toi avec ton email pour partager.',
  occupe: 'La vérification est occupée. Rien n\'est publié, réessaie dans quelques minutes 🙏',
  patiente: 'Parolia vérifie déjà ton partage. Attends un petit moment 🙏',
  titre: 'Écris un petit titre.',
  contact: 'Pour ta sécurité, n\'écris ni lien, ni numéro, ni email dans le titre 🙏',
  lourd: 'Cette vidéo est trop lourde. Choisis un passage plus court.',
  fichier: 'Ce fichier ne peut pas être envoyé. Choisis une autre vidéo ou une photo.',
  illisible: 'Ton téléphone ne peut pas lire ce fichier ici. Choisis une autre vidéo ou une photo.',
  ancien: 'Ton navigateur est trop ancien pour préparer une vidéo. Mets-le à jour, ou passe par YouTube.',
};

/* ---------- Choisir ---------- */
function choisirPartage() {
  if (!etat.email) { toast(ERREURS_MEDIA.compte); return; }
  if (!VIDEOS.telephone) { proposerVideo(); return; }
  const { boite, fermer } = feuilleVideo('Partager');
  const prendre = (accept, capture) => {
    const champ = el('input', { type: 'file', accept, class: 'cache', ...(capture ? { capture } : {}) });
    champ.addEventListener('change', () => { const f = champ.files[0]; champ.remove(); if (f) { fermer(); preparerPartage(f); } });
    boite.append(champ); champ.click();
  };
  const choix = (icone, nom, go) => el('button', { class: 'vd-choix', type: 'button', onclick: go }, svgIc(icone), el('b', {}, nom));
  boite.append(el('div', { class: 'vd-choix-grille' },
    choix('i-video', 'Vidéo de ma galerie', () => prendre('video/*')),
    choix('i-tel', 'Me filmer', () => prendre('video/*', 'user')),
    choix('i-image', 'Photo de ma galerie', () => prendre('image/*')),
    choix('i-camera', 'Prendre une photo', () => prendre('image/*', 'environment')),
    VIDEOS.youtube ? choix('i-play', 'Lien YouTube', () => { fermer(); proposerVideo(); }) : ''),
  el('button', { class: 'al-stop', type: 'button', onclick: fermer }, 'Fermer'));
}

/* ---------- Préparer sur le téléphone ---------- */
function toile(source, l, h, cote) {
  const k = Math.min(1, cote / Math.max(l, h)), c = document.createElement('canvas');
  c.width = Math.max(2, Math.round(l * k / 2) * 2); c.height = Math.max(2, Math.round(h * k / 2) * 2);
  c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
  return c;
}
// Petite image du fil : elle doit tenir dans une case du tableau du serveur
function faireVignette(source, l, h) {
  for (let cote = 480; ; cote -= 80) for (const q of [.72, .55, .4]) {
    const t = toile(source, l, h, cote).toDataURL('image/jpeg', q).split(',')[1];
    if (t.length < 46000 || cote <= 160) return t;
  }
}
async function preparerPhoto(fichier) {
  const lien = URL.createObjectURL(fichier);
  try {
    const img = new Image(); img.src = lien; await img.decode();
    const l = img.naturalWidth, h = img.naturalHeight;
    const blob = await new Promise(ok => toile(img, l, h, MEDIA.photo).toBlob(ok, 'image/jpeg', .8));
    return { blob, format: 'image/jpeg', vignette: faireVignette(img, l, h) };
  } finally { URL.revokeObjectURL(lien); }
}
const attendre = (cible, bon, delai = 15000) => new Promise((ok, non) => {
  const fin = setTimeout(() => non(new Error('illisible')), delai);
  cible.addEventListener(bon, () => { clearTimeout(fin); ok(); }, { once: true });
  cible.addEventListener('error', () => { clearTimeout(fin); non(new Error('illisible')); }, { once: true });
});
// Une vidéo déjà courte, légère et au format lu partout part telle quelle
async function dejaPrete(fichier, duree) {
  if (fichier.type !== 'video/mp4' || fichier.size > MEDIA.octetsMax || duree > MEDIA.duree + .5) return false;
  const texte = async (a, b) => new TextDecoder('latin1').decode(await fichier.slice(a, b).arrayBuffer());
  return /avc1/.test(await texte(0, 5e5) + await texte(Math.max(0, fichier.size - 1e6), fichier.size));
}
function formatEnregistrement() {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return '';
  return ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
}
// Rejoue le passage choisi et l'enregistre en plus petit (dure le temps du passage)
async function preparerVideo(v, fichier, debut, avancer, arret) {
  const fin = Math.min(v.duration, debut + MEDIA.duree);
  v.pause();
  if (await dejaPrete(fichier, v.duration)) {
    if (v.readyState < 2 || v.currentTime !== debut) { v.currentTime = Math.min(1, v.duration / 3); await attendre(v, 'seeked'); }
    return { blob: fichier, format: 'video/mp4', vignette: faireVignette(v, v.videoWidth, v.videoHeight) };
  }
  const type = formatEnregistrement();
  if (!type) throw new Error('ancien');
  if (Math.abs(v.currentTime - debut) > .05) { v.currentTime = debut; await attendre(v, 'seeked'); }
  const c = toile(v, v.videoWidth, v.videoHeight, MEDIA.cote), x = c.getContext('2d');
  const son = new (window.AudioContext || window.webkitAudioContext)(), sortie = son.createMediaStreamDestination();
  v.controls = false; v.muted = false; v.volume = 1;
  son.createMediaElementSource(v).connect(sortie); // le son va dans l'enregistrement, pas dans le haut-parleur
  await son.resume();
  const flux = new MediaStream([...c.captureStream(30).getVideoTracks(), ...sortie.stream.getAudioTracks()]);
  const rec = new MediaRecorder(flux, { mimeType: type, videoBitsPerSecond: MEDIA.debit, audioBitsPerSecond: 96000 });
  const morceaux = []; rec.ondataavailable = e => { if (e.data.size) morceaux.push(e.data); };
  let vignetteFaite = '', dessin = 0, veille = null;
  // Appli mise en arrière-plan : on attend le retour, sinon l'image se fige
  const visible = () => {
    if (rec.state === 'inactive') return;
    if (document.hidden) { v.pause(); if (rec.state === 'recording') rec.pause(); } else { if (rec.state === 'paused') rec.resume(); v.play().catch(() => {}); }
  };
  document.addEventListener('visibilitychange', visible);
  try { veille = await navigator.wakeLock?.request('screen'); } catch (e) {}
  try {
    rec.start(1000); await v.play();
    await new Promise((ok, non) => {
      const image = () => {
        if (arret.oui) { non(new Error('annule')); return; }
        if (v.error) { non(new Error('illisible')); return; }
        x.drawImage(v, 0, 0, c.width, c.height);
        if (!vignetteFaite && v.currentTime > debut + Math.min(1, (fin - debut) / 3)) vignetteFaite = faireVignette(c, c.width, c.height);
        avancer(Math.min(1, (v.currentTime - debut) / (fin - debut)));
        if (v.ended || v.currentTime >= fin) { ok(); return; }
        dessin = requestAnimationFrame(image);
      };
      image();
    });
    v.pause();
    await new Promise(ok => { rec.onstop = ok; rec.stop(); });
  } finally {
    cancelAnimationFrame(dessin); document.removeEventListener('visibilitychange', visible);
    if (rec.state !== 'inactive') rec.stop();
    flux.getTracks().forEach(t => t.stop()); son.close().catch(() => {}); veille?.release().catch(() => {});
  }
  const format = type.split(';')[0], blob = new Blob(morceaux, { type: format });
  if (blob.size > MEDIA.octetsMax) throw new Error('lourd');
  return { blob, format, vignette: vignetteFaite || faireVignette(c, c.width, c.height) };
}

const minutes = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// message : { type } quand le fichier part dans un message de la Communauté (pieces.js)
async function preparerPartage(fichier, message = null) {
  const photo = fichier.type.startsWith('image/');
  const lien = URL.createObjectURL(fichier), arret = { oui: false };
  const prive = message?.envoi, { boite, fermer, ouverte } = feuilleVideo(prive ? 'Envoyer' : photo ? 'Partager ma photo' : 'Partager ma vidéo');
  const feuille = boite.parentElement;
  const vue = photo ? el('img', { src: lien, alt: '' }) : el('video', { src: lien, playsinline: '', controls: '', preload: 'auto' });
  const cadre = el('div', { class: 'vd-apercu vd-local' }, vue);
  const curseur = el('input', { type: 'range', min: '0', step: '0.1', value: '0', 'aria-label': 'Début du passage' });
  const passage = el('b', {});
  const coupe = el('label', { class: 'vd-coupe cache' }, el('span', {}, 'Choisis ta minute', passage), curseur);
  const titre = el('input', { type: 'text', class: 'vd-lien', maxlength: message ? '600' : '100', placeholder: message ? 'Ajoute un message (facultatif)' : photo ? 'Titre de ta photo' : 'Titre de ta vidéo', 'aria-label': message ? 'Message' : 'Titre' });
  if (message) titre.value = message.texte || '';
  const avis = el('p', { class: 'vd-avis cache', role: 'status' });
  const barre = el('progress', { class: 'vd-barre cache', max: '1', value: '0' });
  const accord = el('input', { type: 'checkbox' }); accord.checked = !!prive;
  const envoyer = el('button', { class: 'btn principal large', type: 'button', disabled: '' }, prive ? 'Envoyer' : photo ? 'Faire vérifier ma photo' : 'Faire vérifier ma vidéo');
  const dire = (texte, genre = '') => { avis.textContent = texte; avis.className = `vd-avis ${genre}${texte ? '' : ' cache'}`; };
  let pret = false, occupe = false, prepare = null;
  const suivre = () => { envoyer.disabled = occupe || !pret || !accord.checked || (!message && titre.value.trim().length < 3); };
  titre.addEventListener('input', suivre); accord.addEventListener('change', suivre);
  const figer = oui => { occupe = oui; titre.disabled = accord.disabled = curseur.disabled = oui || !!prepare; suivre(); };
  curseur.addEventListener('input', () => {
    prepare = null; vue.pause(); vue.currentTime = +curseur.value;
    passage.textContent = `${minutes(+curseur.value)} – ${minutes(+curseur.value + MEDIA.duree)}`;
  });
  // Fermée par le fond, le bouton ou « Retour » : on arrête tout et on libère la mémoire
  const guet = new MutationObserver(() => { if (!feuille.isConnected) { guet.disconnect(); arret.oui = true; if (!photo) vue.pause(); URL.revokeObjectURL(lien); } });
  guet.observe(document.body, { childList: true });
  envoyer.addEventListener('click', async () => {
    figer(true); dire(''); barre.value = 0;
    try {
      if (!prepare) {
        if (!photo) { dire('Je prépare ta vidéo. Garde Parolia ouverte, ça dure le temps de la vidéo.'); barre.classList.remove('cache'); }
        prepare = photo ? await preparerPhoto(fichier) : await preparerVideo(vue, fichier, +curseur.value, p => { barre.value = p; }, arret);
      }
      barre.classList.add('cache'); cadre.classList.add('verifie');
      dire(prive ? 'J\'envoie…' : photo ? 'Parolia regarde ta photo. Ça prend quelques secondes.' : 'J\'envoie ta vidéo, puis Parolia la regarde et l\'écoute. Ça peut prendre deux minutes.');
      const duree = photo ? 0 : Math.min(MEDIA.duree, vue.duration || 0);
      const r = prive ? await prive({ genre: photo ? 'photo' : 'video', blob: prepare.blob, format: prepare.format, vignette: prepare.vignette, duree, texte: titre.value.trim() }) : await serveur(message ? 'piece_envoyer' : 'media_envoyer', { email: etat.email, prenom: etat.prenom, ...(message ? { type: message.type, duree } : {}), texte: titre.value.trim(), format: prepare.format, vignette: prepare.vignette, data: await enBase64(prepare.blob) });
      if (r.ok && prive) { fermer(); message.fini(); return; }
      if (r.ok) {
        garderVignette(r.id, prepare.vignette); LUS.set(r.id, prepare.blob);
        fermer(); toast(photo ? 'Ta photo est publiée 📷' : 'Ta vidéo est publiée 🎬'); mission('commu');
        if (message) { message.fini(); return; }
        VIDEOS.genre = ''; chargerVideos(); return;
      }
      const texte = r.erreur === 'prive' ? r.texte : r.erreur === 'refuse' ? (photo ? 'Cette photo n\'est pas acceptée dans Parolia.' : 'Cette vidéo n\'est pas acceptée dans Parolia.')
        : r.coupe && r.erreur !== 'reseau' ? 'La connexion a été coupée. Regarde dans une minute si c\'est publié.' : (message && ERREURS_PIECE[r.erreur]) || ERREURS_MEDIA[r.erreur] || ERREURS_MEDIA.serveur;
      if (!ouverte()) { toast(texte); return; }
      dire(texte, 'non');
      if (r.erreur === 'refuse' && r.raison) avis.append(el('small', {}, r.raison));
      figer(false);
      if (r.erreur === 'refuse') envoyer.disabled = true;
    } catch (e) {
      if (arret.oui) return;
      console.warn('Partage', e); dire(ERREURS_MEDIA[e.message] || ERREURS_MEDIA.illisible, 'non'); figer(false);
      // Le lecteur a servi à l'enregistrement : il faut repartir du fichier
      if (!photo) envoyer.disabled = true;
    } finally { cadre.classList.remove('verifie'); barre.classList.add('cache'); }
  });
  boite.append(cadre, coupe, titre, barre, avis,
    prive ? el('p', { class: 'petit' }, 'Seule la personne de cette discussion le verra.') : el('label', { class: 'vd-accord' }, accord, el('span', {}, 'C\'est chrétien, c\'est à moi, et les personnes visibles sont d\'accord. Rien de violent, de sexuel, de haineux, ni d\'arnaque.')),
    envoyer, el('button', { class: 'al-stop', type: 'button', onclick: fermer }, 'Fermer'));
  try {
    if (photo) await vue.decode();
    else {
      if (vue.readyState < 1) await attendre(vue, 'loadedmetadata');
      // Certaines vidéos enregistrées n'annoncent pas leur durée : aller à la fin la révèle
      if (vue.duration === Infinity) { vue.currentTime = 1e7; await attendre(vue, 'durationchange'); vue.currentTime = 0; await attendre(vue, 'seeked'); }
      if (!vue.videoWidth) throw new Error('illisible');
      if (vue.duration > MEDIA.duree + .5) { curseur.max = String(vue.duration - MEDIA.duree); passage.textContent = `0:00 – ${minutes(MEDIA.duree)}`; coupe.classList.remove('cache'); }
    }
    pret = true; suivre();
  } catch (e) { if (ouverte()) dire(ERREURS_MEDIA.illisible, 'non'); }
}

/* ---------- Afficher ---------- */
const LUS = new Map(); // fichiers déjà reçus pendant cette visite
const VIGNETTES = new Map();
const cleVignette = id => `./vignette-media/${id}`;
function garderVignette(id, b64) {
  VIGNETTES.set(id, b64);
  window.caches?.open(MEDIA.copie).then(c => c.put(cleVignette(id), new Response(b64))).catch(() => {});
}
// Les vignettes sont demandées par douze, en un seul appel
let fileVignettes = [];
function vignetteTel(id, action = 'media_images') {
  const img = el('img', { alt: '', class: 'vd-attend' });
  const poser = b64 => { img.src = `data:image/jpeg;base64,${b64}`; img.classList.remove('vd-attend'); };
  if (VIGNETTES.has(id)) { poser(VIGNETTES.get(id)); return img; }
  if (!fileVignettes.length) setTimeout(chargerVignettes, 30);
  fileVignettes.push({ id, poser, action });
  return img;
}
async function chargerVignettes() {
  const file = fileVignettes; fileVignettes = [];
  const copie = await window.caches?.open(MEDIA.copie).catch(() => null);
  const manque = [];
  await Promise.all(file.map(async v => {
    const r = await copie?.match(cleVignette(v.id));
    if (r) { const b64 = await r.text(); VIGNETTES.set(v.id, b64); v.poser(b64); } else manque.push(v);
  }));
  for (const action of new Set(manque.map(v => v.action))) {
    const liste = manque.filter(v => v.action === action);
    for (let i = 0; i < liste.length; i += 12) {
      const lot = liste.slice(i, i + 12), r = await serveur(action, { ids: lot.map(v => v.id) });
      lot.forEach(v => { const b64 = r.images?.[v.id]; if (b64) { garderVignette(v.id, b64); v.poser(b64); } });
    }
  }
}
async function telechargerMedia(v, avancer, continuer) {
  if (LUS.has(v.id)) return LUS.get(v.id);
  const parts = [];
  for (let n = 0; n < v.morceaux; n++) {
    const r = await serveur(v.piece ? 'piece_lire' : 'media_lire', { id: v.id, n });
    if (!continuer()) return null;
    if (!r.ok) throw new Error(r.erreur || 'serveur');
    parts.push(await (await fetch(`data:application/octet-stream;base64,${r.data}`)).blob());
    avancer((n + 1) / v.morceaux);
  }
  const blob = new Blob(parts, { type: v.format });
  LUS.set(v.id, blob);
  if (LUS.size > 6) LUS.delete(LUS.keys().next().value);
  return blob;
}
function lecteurTel(v) {
  const barre = el('progress', { class: 'vd-barre', max: '1' });
  const zone = el('div', { class: 'vd-tel' }, vignetteTel(v.id, v.piece ? 'piece_images_lire' : undefined), barre);
  const charger = async () => {
    try {
      const blob = await telechargerMedia(v, p => { barre.value = p; }, () => zone.isConnected);
      if (!blob || !zone.isConnected) return;
      const src = URL.createObjectURL(blob);
      const media = v.genre === 'photo' ? el('img', { src, alt: v.titre }) : el('video', { src, controls: '', autoplay: '', playsinline: '' });
      const guet = new MutationObserver(() => { if (!zone.isConnected) { guet.disconnect(); if (media.pause) media.pause(); URL.revokeObjectURL(src); } });
      guet.observe(document.body, { childList: true });
      zone.replaceChildren(media);
    } catch (e) {
      barre.replaceWith(el('p', { class: 'vd-avis non' }, e.message === 'reseau' ? ERREURS_MEDIA.reseau : 'Impossible d\'ouvrir pour le moment. Réessaie plus tard 🙏'));
    }
  };
  setTimeout(charger, 0);
  return zone;
}
