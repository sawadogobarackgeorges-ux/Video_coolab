/* Parolia — réseau chrétien : profils, fil avec photos, groupes, modération.
   Chargé seulement si RESEAU.url est rempli dans app.js. Base : parolia_serveur/reseau/01_base.sql */
const R = { bd: null, moi: null, page: { nom: 'fil' }, filtre: '', suivis: false, liens: {}, posts: [], fin: false, jeton: 0 };
const TYPES_R = { priere: ['🙏', 'Prière'], temoignage: ['✨', 'Témoignage'], question: ['❓', 'Question'], encouragement: ['💛', 'Encouragement'], verset: ['📖', 'Verset'] };
const GENRES_R = { priere: ['🙏', 'Prière'], eglise: ['⛪', 'Église'], chorale: ['🎶', 'Chorale'], lecture: ['📖', 'Lecture de la Bible'], jeunes: ['🌱', 'Jeunes'], autre: ['💛', 'Autre'] };
const ERREURS_R = [
  ['infos_interdites', 'Pour ta sécurité : pas de numéro, d\'email ni de lien 🙏'],
  ['limite_jour', 'Tu as beaucoup publié aujourd\'hui. Reviens demain 🙏'],
  ['limite_groupes', 'Tu as déjà créé 5 groupes. C\'est le maximum.'],
  ['compte_bloque', 'Ton compte ne peut plus publier. Écris à l\'équipe Parolia si c\'est une erreur.'],
  ['groupe_introuvable', 'Aucun groupe avec ce code. Vérifie les lettres.'],
  ['pas_membre', 'Rejoins d\'abord le groupe pour y publier.'],
  ['rate limit', 'Trop d\'essais. Attends quelques minutes, puis réessaie.'],
  ['security purposes', 'Un code vient d\'être envoyé. Attends une minute avant d\'en demander un autre.'],
  ['expired', 'Ce code n\'est pas bon, ou il est trop vieux. Demandes-en un nouveau.'],
  ['Invalid login', 'Ce code n\'est pas bon.'],
  ['fetch', 'Pas de connexion internet.'], ['NetworkError', 'Pas de connexion internet.']
];
const messageR = e => { const t = String(e?.message || e || ''); return (ERREURS_R.find(([k]) => t.includes(k)) || [0, 'Ça n\'a pas marché. Réessaie dans un instant.'])[1]; };
// Toutes les demandes à la base passent par ici : une erreur devient une exception.
async function demande(p) { const { data, error } = await p; if (error) throw error; return data; }
const uid = () => R.moi?.id;
const zoneR = () => $('#reseau');

/* ---------- Photos ---------- */
async function liensPhotos(chemins) {
  const vieux = Date.now() - 50 * 60e3;
  const manque = [...new Set(chemins.filter(c => c && !(R.liens[c]?.t > vieux)))];
  if (!manque.length) return;
  try {
    const l = await demande(R.bd.storage.from('photos').createSignedUrls(manque, 3600));
    l.forEach(x => { if (x.signedUrl) R.liens[x.path] = { u: x.signedUrl, t: Date.now() }; });
  } catch (e) {}
}
// Réduit la photo sur le téléphone. La copie n'a plus ni lieu ni date cachés.
async function reduirePhotoR(fichier, max) {
  const u = URL.createObjectURL(fichier);
  try {
    const i = new Image(); i.src = u; await i.decode();
    const k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    return await new Promise((ok, non) => c.toBlob(b => b ? ok(b) : non(new Error('photo')), 'image/jpeg', .8));
  } finally { URL.revokeObjectURL(u); }
}
async function envoyerPhotoR(blob) {
  const chemin = `${uid()}/${crypto.randomUUID()}.jpg`;
  await demande(R.bd.storage.from('photos').upload(chemin, blob, { contentType: 'image/jpeg' }));
  return chemin;
}
const effacerPhotoR = chemin => { if (chemin) R.bd.storage.from('photos').remove([chemin]).catch(() => {}); };

/* ---------- Petits éléments ---------- */
function avatarR(nom, photo, taille = '') {
  const u = photo && R.liens[photo]?.u;
  return el('span', { class: `commu-av ${taille}`, style: u ? `background:center/cover url("${u}")` : `background:${couleurNom(nom)}` }, u ? '' : (nom || '?').trim().charAt(0).toUpperCase());
}
function feuilleR(titre, ...contenu) {
  const f = el('div', { class: 'al-feuille' }), fermer = () => f.remove();
  f.append(el('div', { class: 'al-feuille-boite r-feuille' }, titre ? el('h3', {}, titre) : null, ...contenu, el('button', { class: 'al-stop', type: 'button', onclick: fermer }, 'Fermer')));
  f.addEventListener('click', e => { if (e.target === f) fermer(); });
  document.body.append(f); f.fermer = fermer; return f;
}
function confirmerR(titre, texte, bouton, action) {
  const f = feuilleR(titre, el('p', { class: 'r-doux' }, texte), el('button', { class: 'btn principal large', onclick: async e => { e.currentTarget.disabled = true; try { await action(); f.fermer(); } catch (err) { toast(messageR(err)); f.fermer(); } } }, bouton));
}
const videR = (ic, t, p, ...suite) => el('div', { class: 'commu-vide' }, el('div', { class: 'commu-vide-ic' }, ic), el('h3', {}, t), el('p', {}, p), ...suite);
const attenteR = () => [0, 1, 2].map(() => el('div', { class: 'commu-post squelette' }, el('i'), el('i'), el('i')));
const pucesR = (choix, actif, clic) => el('div', { class: 'commu-types r-puces' }, ...choix.map(([v, t]) => el('button', { type: 'button', class: v === actif ? 'on' : '', onclick: e => { e.currentTarget.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); clic(v); } }, t)));

/* ---------- Entrée ---------- */
async function ouvrirReseau() {
  const z = zoneR();
  if (!R.bd) {
    z.replaceChildren(...attenteR());
    if (!window.supabase) await new Promise((ok, non) => { const s = document.createElement('script'); s.src = 'lib/supabase.js?v=5.47'; s.onload = ok; s.onerror = () => { s.remove(); non(new Error('fetch')); }; document.head.append(s); }).catch(() => {});
    if (!window.supabase) { z.replaceChildren(videR('📡', 'Pas de connexion', 'Vérifie ta connexion internet, puis réessaie.', el('button', { class: 'btn principal', onclick: ouvrirReseau }, 'Réessayer'))); return; }
    R.bd = window.supabase.createClient(RESEAU.url, RESEAU.cle, { auth: { storageKey: 'parolia-reseau', detectSessionInUrl: false } });
  }
  try {
    const { data } = await R.bd.auth.getSession();
    if (!data.session) { R.moi = null; return pageEntree(); }
    if (R.moi?.id !== data.session.user.id) {
      R.moi = await demande(R.bd.from('profils').select('*').eq('id', data.session.user.id).maybeSingle());
      if (!R.moi) { await R.bd.auth.signOut(); return pageEntree(); }
      await liensPhotos([R.moi.photo]);
    }
    allerR(R.page);
  } catch (e) { z.replaceChildren(videR('📡', 'La communauté ne répond pas', messageR(e), el('button', { class: 'btn principal', onclick: ouvrirReseau }, 'Réessayer'))); }
}
function pageEntree() {
  const mail = el('input', { type: 'email', class: 'r-champ', autocomplete: 'email', placeholder: 'ton email', value: etat.email || '' });
  const code = el('input', { type: 'text', class: 'r-champ r-code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '10', placeholder: '••••••' });
  const regles = el('input', { type: 'checkbox' });
  const b1 = el('button', { class: 'btn principal large' }, 'Recevoir mon code'), b2 = el('button', { class: 'btn principal large' }, 'Entrer');
  const e1 = el('div', { class: 'r-etape' }, el('label', { class: 'r-coche' }, regles, el('span', {}, 'J\'ai 13 ans ou plus, et je serai respectueux avec chacun.')), mail, b1);
  const e2 = el('div', { class: 'r-etape cache' }, el('p', { class: 'r-doux' }, 'Regarde tes emails (et les spams), puis écris le code ici.'), code, b2, el('button', { class: 'commu-verif', onclick: () => { e2.classList.add('cache'); e1.classList.remove('cache'); } }, 'Changer d\'email ou renvoyer un code'));
  b1.onclick = async () => {
    const m = mail.value.trim().toLowerCase();
    if (!regles.checked) { toast('Coche d\'abord la case 🙏'); return; }
    if (!/^\S+@\S+\.\S+$/.test(m)) { toast('Vérifie ton email.'); return; }
    b1.disabled = true;
    try { await demande(R.bd.auth.signInWithOtp({ email: m, options: { data: { prenom: etat.prenom || '' } } })); e1.classList.add('cache'); e2.classList.remove('cache'); code.focus(); } catch (e) { toast(messageR(e)); }
    b1.disabled = false;
  };
  b2.onclick = async () => {
    b2.disabled = true;
    try { await demande(R.bd.auth.verifyOtp({ email: mail.value.trim().toLowerCase(), token: code.value.replace(/\s/g, ''), type: 'email' })); fete(); toast('Bienvenue dans la famille 🙌'); await ouvrirReseau(); } catch (e) { toast(messageR(e)); }
    b2.disabled = false;
  };
  zoneR().replaceChildren(el('article', { class: 'carte r-entree' }, el('div', { class: 'commu-vide-ic' }, '🕊️'), el('h3', {}, 'Entre dans la famille Parolia'),
    el('p', { class: 'r-doux' }, 'Partage tes prières et tes photos, suis tes frères et sœurs, crée un groupe pour ton église. Ton email reste caché.'), e1, e2));
}

/* ---------- Navigation ---------- */
function allerR(page) {
  R.page = page; const j = ++R.jeton;
  const racine = { fil: 'fil', groupes: 'groupes', groupe: 'groupes', defis: 'defis', profil: page.id && page.id !== uid() ? '' : 'profil', verifier: 'profil' }[page.nom];
  document.querySelectorAll('#commuOnglets button').forEach(b => b.classList.toggle('on', b.dataset.r === racine));
  $('#commuDefis').classList.toggle('cache', page.nom !== 'defis'); zoneR().classList.toggle('cache', page.nom === 'defis');
  if (page.nom === 'defis') { DEFI.onglet = 'defis'; dessinerDefis(); chargerDefis(); return; }
  DEFI.onglet = 'msg';
  const p = { fil: pageFil, groupes: pageGroupes, groupe: pageGroupe, profil: pageProfil, verifier: pageVerifier }[page.nom];
  Promise.resolve(p(page, () => j === R.jeton)).catch(e => { if (j === R.jeton) zoneR().replaceChildren(videR('📡', 'Impossible de charger', messageR(e), el('button', { class: 'btn principal', onclick: () => allerR(page) }, 'Réessayer'))); });
}
const retourR = (texte, page) => el('button', { class: 'retour-menu', type: 'button', onclick: () => allerR(page) }, svgIc('i-retour'), texte);

/* ---------- Liste de publications ---------- */
async function listeR(cible, filtres, actif, vide) {
  let dernier = null;
  const plus = el('button', { class: 'btn large cache', onclick: () => suite().catch(e => { plus.disabled = false; toast(messageR(e)); }) }, 'Voir plus');
  const boite = el('div', {}, ...attenteR()); cible.append(boite, plus);
  const suite = async () => {
    plus.disabled = true;
    const l = await demande(R.bd.rpc('fil', { ...filtres, p_avant: dernier }));
    await liensPhotos(l.flatMap(p => [p.photo, p.auteur_photo]));
    if (!actif()) return;
    if (!dernier) boite.replaceChildren();
    if (!l.length && !dernier) boite.append(vide);
    boite.append(...l.map(p => carteR(p, filtres)));
    if (l.length) dernier = l[l.length - 1].cree;
    plus.classList.toggle('cache', l.length < 20); plus.disabled = false;
  };
  await suite();
}
function carteR(p, filtres = {}) {
  const [ic, nomType] = TYPES_R[p.type] || TYPES_R.encouragement, moi = p.auteur === uid();
  const versProfil = () => allerR({ nom: 'profil', id: p.auteur, retour: R.page });
  const nbAmen = el('b', {}, p.nb_amen || ''), nbCom = el('b', {}, p.nb_com || '');
  const amen = el('button', { class: 'commu-act' + (p.mon_amen ? ' on' : ''), onclick: async () => {
    if (amen.disabled) return; amen.disabled = true; const met = !p.mon_amen;
    const peindre = () => { amen.classList.toggle('on', p.mon_amen); nbAmen.textContent = p.nb_amen || ''; };
    p.mon_amen = met; p.nb_amen += met ? 1 : -1; peindre();
    try {
      await demande(met ? R.bd.from('amens').insert({ publication: p.id, qui: uid() }) : R.bd.from('amens').delete().eq('publication', p.id).eq('qui', uid()));
      if (met) { vibrer(15); mission('commu'); }
    } catch (e) { p.mon_amen = !met; p.nb_amen += met ? -1 : 1; peindre(); toast(messageR(e)); }
    amen.disabled = false;
  } }, p.type === 'priere' ? '🙏 Je prie' : '🙌 Amen', nbAmen);
  const zone = el('div', { class: 'commu-reponses cache' });
  const carte = el('article', { class: `commu-post t-${p.type}` },
    el('div', { class: 'commu-tete' }, el('button', { class: 'r-nu', 'aria-label': `Profil de ${p.nom}`, onclick: versProfil }, avatarR(p.nom, p.auteur_photo)),
      el('button', { class: 'commu-qui r-nu', onclick: versProfil }, el('b', {}, p.nom + (moi ? ' (toi)' : '')), el('small', {}, (p.groupe_nom && !filtres.p_groupe ? p.groupe_nom + ' · ' : '') + ilYa(new Date(p.cree)))),
      el('span', { class: 'commu-badge' }, `${ic} ${nomType}`)),
    p.statut === 'attente' ? el('p', { class: 'r-attente' }, '⏳ Ta photo sera visible par les autres après vérification.') : null,
    p.texte ? el('p', { class: 'commu-texte' }, p.texte) : null,
    p.photo && R.liens[p.photo] ? el('img', { class: 'r-photo', src: R.liens[p.photo].u, alt: `Photo de ${p.nom}`, loading: 'lazy' }) : null,
    p.statut === 'attente' ? null : el('div', { class: 'commu-actions' }, amen,
      el('button', { class: 'commu-act', onclick: () => { zone.classList.toggle('cache'); if (!zone.classList.contains('cache')) commentairesR(p, zone, nbCom); } }, '💬 Répondre', nbCom),
      el('button', { class: 'commu-act commu-plus', 'aria-label': 'Plus', onclick: () => menuR(p, carte) }, '⋯')),
    p.statut === 'attente' ? el('div', { class: 'commu-actions' }, el('button', { class: 'commu-act commu-plus', 'aria-label': 'Plus', onclick: () => menuR(p, carte) }, '⋯')) : null, zone);
  return carte;
}
async function commentairesR(p, zone, nb) {
  const champ = el('input', { type: 'text', maxlength: '600', placeholder: `Répondre à ${p.nom}…` }), b = el('button', { class: 'ia-envoyer', 'aria-label': 'Envoyer' }, '➤');
  const liste = el('div', { class: 'r-coms' }, el('p', { class: 'r-doux' }, 'Chargement…'));
  zone.replaceChildren(liste, el('form', { class: 'commu-rep-form', onsubmit: async e => {
    e.preventDefault(); const t = champ.value.trim(); if (!t || b.disabled) return; b.disabled = true;
    try { await demande(R.bd.from('commentaires').insert({ publication: p.id, auteur: uid(), texte: t })); champ.value = ''; mission('commu'); await charger(); } catch (err) { toast(messageR(err)); }
    b.disabled = false;
  } }, champ, b));
  const charger = async () => {
    const l = await demande(R.bd.from('commentaires').select('id,auteur,texte,cree,profils(nom,photo,photo_statut)').eq('publication', p.id).order('cree').limit(100));
    await liensPhotos(l.map(c => c.profils?.photo_statut === 'ok' ? c.profils.photo : null));
    p.nb_com = l.length; nb.textContent = l.length || '';
    liste.replaceChildren(...l.map(c => {
      const nom = c.profils?.nom || 'Membre', ligne = el('div', { class: 'commu-rep' }, avatarR(nom, c.profils?.photo_statut === 'ok' ? c.profils.photo : null),
        el('div', {}, el('p', { class: 'commu-rep-tete' }, el('b', {}, nom), el('small', {}, ' · ' + ilYa(new Date(c.cree)))), el('p', {}, c.texte)),
        el('button', { class: 'r-mini', 'aria-label': 'Plus', onclick: () => c.auteur === uid()
          ? confirmerR('Effacer ta réponse ?', c.texte, 'Effacer', async () => { await demande(R.bd.from('commentaires').delete().eq('id', c.id)); await charger(); })
          : signalerR('commentaire', c.id, () => ligne.remove()) }, '⋯'));
      return ligne;
    }));
  };
  try { await charger(); } catch (e) { liste.replaceChildren(el('p', { class: 'r-doux' }, messageR(e))); }
}
function signalerR(genre, cible, apres) {
  const choix = ['Méchant ou insultant', 'Contenu choquant ou sexuel', 'Arnaque ou publicité', 'Danger pour quelqu\'un', 'Autre raison'];
  const f = feuilleR('Pourquoi signaler ?', ...choix.map(m => el('button', { class: 'btn large', onclick: async () => {
    f.fermer();
    try { await demande(R.bd.from('signalements').insert({ qui: uid(), genre, cible, motif: m })); } catch (e) { if (e.code !== '23505') { toast(messageR(e)); return; } }
    toast('Merci, c\'est signalé 🛡️'); if (apres) apres();
  } }, m)));
}
function bloquerR(id, nom, apres) {
  confirmerR(`Bloquer ${nom} ?`, 'Vous ne verrez plus vos messages, ni l\'un ni l\'autre. Cette personne ne sera pas prévenue.', 'Bloquer', async () => {
    await demande(R.bd.from('blocages').insert({ qui: uid(), bloque: id })); toast(`${nom} est bloqué(e)`); apres();
  });
}
function menuR(p, carte) {
  const moi = p.auteur === uid();
  const f = feuilleR(moi ? 'Ta publication' : `Publication de ${p.nom}`,
    p.texte && !p.groupe ? el('button', { class: 'btn large', onclick: () => { f.fermer(); partagerTexte(`${p.texte}\n\n— ${p.nom}, sur Parolia\n${LIEN_APP}`); } }, '📤 Partager') : null,
    moi ? el('button', { class: 'btn large', onclick: () => { f.fermer(); confirmerR('Effacer ta publication ?', 'Elle disparaît pour tout le monde.', 'Effacer', async () => { await demande(R.bd.from('publications').delete().eq('id', p.id)); effacerPhotoR(p.photo); carte.remove(); toast('Publication effacée'); }); } }, '🗑️ Effacer') : null,
    moi ? null : el('button', { class: 'btn large', onclick: () => { f.fermer(); signalerR('publication', p.id, () => carte.remove()); } }, '🚩 Signaler'),
    moi ? null : el('button', { class: 'btn large', onclick: () => { f.fermer(); bloquerR(p.auteur, p.nom, () => allerR({ nom: 'fil' })); } }, '🚫 Bloquer cette personne'));
}

/* ---------- Publier ---------- */
function choisirPhotoR(suite) {
  const i = el('input', { type: 'file', accept: 'image/*', class: 'cache' });
  i.onchange = () => { const f = i.files[0]; i.remove(); if (f) suite(f); }; document.body.append(i); i.click();
}
function publierR(groupe, texteDepart = '', type = 'priere') {
  let photo = null, apercu = null;
  const champ = el('textarea', { class: 'zone-priere', rows: '5', maxlength: '1500', placeholder: 'Écris ta prière, ton témoignage, un verset…' }); champ.value = texteDepart;
  const zonePhoto = el('div', { class: 'r-apercu' });
  const bPhoto = el('button', { class: 'btn', type: 'button', onclick: () => choisirPhotoR(async fichier => {
    try { photo = await reduirePhotoR(fichier, 1280); } catch (e) { toast('Cette photo ne s\'ouvre pas. Essaie avec une autre.'); return; }
    if (apercu) URL.revokeObjectURL(apercu); apercu = URL.createObjectURL(photo);
    zonePhoto.replaceChildren(el('img', { class: 'r-photo', src: apercu, alt: 'Ta photo' }), el('button', { class: 'commu-verif', onclick: () => { photo = null; zonePhoto.replaceChildren(); } }, 'Retirer la photo'));
  }) }, '🖼️ Photo');
  const b = el('button', { class: 'btn principal', onclick: async () => {
    const t = champ.value.trim();
    if (t.length < 2 && !photo) { toast('Écris quelque chose, ou ajoute une photo.'); return; }
    b.disabled = true; b.textContent = 'Envoi…'; let chemin = null;
    try {
      if (photo) chemin = await envoyerPhotoR(photo);
      await demande(R.bd.from('publications').insert({ auteur: uid(), groupe: groupe?.id || null, type, texte: t, photo: chemin }));
      f.fermer(); fete(); mission('commu'); toast(chemin ? 'Reçu ! Ta photo sera visible après vérification 🙏' : 'Publié 🎉'); allerR(R.page.nom === 'groupe' ? R.page : { nom: 'fil' });
    } catch (e) { effacerPhotoR(chemin); toast(messageR(e)); b.disabled = false; b.textContent = 'Publier'; }
  } }, 'Publier');
  const f = feuilleR(groupe ? `Dans « ${groupe.nom} »` : 'Nouvelle publication', pucesR(Object.entries(TYPES_R).map(([k, [ic, n]]) => [k, `${ic} ${n}`]), type, v => { type = v; }), champ, zonePhoto,
    el('div', { class: 'commu-bas' }, bPhoto, b),
    el('p', { class: 'petit commu-regles' }, 'Ne donne jamais ton numéro, ton adresse, ton école ni un lien. Ne montre pas le visage de quelqu\'un sans son accord.'));
  champ.focus();
}
const barreEcrire = groupe => el('button', { class: 'carte r-ecrire', onclick: () => publierR(groupe) }, avatarR(R.moi.nom, R.moi.photo), el('span', {}, `Qu'as-tu sur le cœur, ${R.moi.nom} ?`), svgIc('i-image'));

/* ---------- Pages ---------- */
async function pageFil(page, actif) {
  const filtres = pucesR([['', 'Tout'], ['suivis', 'Ceux que je suis'], ...Object.entries(TYPES_R).map(([k, [, n]]) => [k, n])], R.filtre, v => { R.filtre = v; allerR({ nom: 'fil' }); });
  zoneR().replaceChildren(barreEcrire(), filtres);
  await listeR(zoneR(), { p_type: R.filtre && R.filtre !== 'suivis' ? R.filtre : null, p_suivis: R.filtre === 'suivis' }, actif,
    R.filtre === 'suivis' ? videR('🤝', 'Tu ne suis encore personne', 'Touche le nom de quelqu\'un dans le fil, puis « Suivre ».') : videR('🌱', 'Sois le premier !', 'Partage une prière ou un témoignage.'));
}
async function pageProfil(page, actif) {
  const id = page.id || uid(), moi = id === uid();
  zoneR().replaceChildren(...attenteR());
  const compte = (table, col) => R.bd.from(table).select('*', { count: 'exact', head: true }).eq(col, id).then(r => r.count || 0);
  const [p, abonnes, suit, pubs, dejaSuivi] = await Promise.all([
    demande(R.bd.from('profils').select('*').eq('id', id).maybeSingle()), compte('suivis', 'suivi'), compte('suivis', 'qui'), compte('publications', 'auteur'),
    moi ? null : demande(R.bd.from('suivis').select('suivi').eq('qui', uid()).eq('suivi', id).maybeSingle())]);
  if (!p) { if (actif()) zoneR().replaceChildren(retourR('Retour', page.retour || { nom: 'fil' }), videR('🕊️', 'Profil introuvable', 'Cette personne n\'est plus là.')); return; }
  if (moi) R.moi = p;
  const photo = moi || p.photo_statut === 'ok' ? p.photo : null; await liensPhotos([photo]);
  if (!actif()) return;
  let suivi = !!dejaSuivi, nbAb = abonnes; const bAb = el('b', {}, nbAb);
  const bSuivre = moi ? el('button', { class: 'btn principal', onclick: modifierProfil }, 'Modifier mon profil')
    : el('button', { class: 'btn' + (suivi ? '' : ' principal'), onclick: async () => {
      bSuivre.disabled = true;
      try {
        await demande(suivi ? R.bd.from('suivis').delete().eq('qui', uid()).eq('suivi', id) : R.bd.from('suivis').insert({ qui: uid(), suivi: id }));
        suivi = !suivi; nbAb += suivi ? 1 : -1; bAb.textContent = nbAb; bSuivre.textContent = suivi ? 'Suivi ✓' : 'Suivre'; bSuivre.classList.toggle('principal', !suivi);
      } catch (e) { toast(messageR(e)); }
      bSuivre.disabled = false;
    } }, suivi ? 'Suivi ✓' : 'Suivre');
  const plus = el('button', { class: 'rond', 'aria-label': 'Plus', onclick: () => {
    if (moi) return reglagesR();
    const f = feuilleR(p.nom, el('button', { class: 'btn large', onclick: () => { f.fermer(); signalerR('profil', id); } }, '🚩 Signaler ce profil'), el('button', { class: 'btn large', onclick: () => { f.fermer(); bloquerR(id, p.nom, () => allerR({ nom: 'fil' })); } }, '🚫 Bloquer'));
  } }, '⋯');
  zoneR().replaceChildren(moi ? '' : retourR('Retour', page.retour || { nom: 'fil' }),
    el('article', { class: 'carte r-profil' }, avatarR(p.nom, photo, 'grand'), el('h3', {}, p.nom, p.role === 'membre' ? '' : el('small', { class: 'r-role' }, p.role === 'admin' ? 'Équipe Parolia' : 'Modérateur')),
      p.eglise ? el('p', { class: 'r-doux' }, `⛪ ${p.eglise}`) : null, p.bio ? el('p', {}, p.bio) : null,
      moi && p.photo_statut === 'attente' ? el('p', { class: 'r-attente' }, '⏳ Ta photo de profil sera visible après vérification.') : null,
      moi && p.photo_statut === 'refuse' ? el('p', { class: 'r-attente' }, 'Ta photo de profil n\'a pas été acceptée. Choisis-en une autre.') : null,
      el('div', { class: 'r-chiffres' }, el('span', {}, el('b', {}, pubs), 'publications'), el('span', {}, bAb, 'abonnés'), el('span', {}, el('b', {}, suit), 'suivis')),
      el('div', { class: 'r-boutons' }, bSuivre, plus)),
    moi && p.role !== 'membre' ? el('button', { class: 'btn large r-verif', onclick: () => allerR({ nom: 'verifier' }) }, '🛡️ À vérifier') : '');
  await listeR(zoneR(), { p_auteur: id }, actif, videR('🌱', 'Rien pour l\'instant', moi ? 'Ta première publication apparaîtra ici.' : 'Pas encore de publication.'));
}
function modifierProfil() {
  const m = R.moi; let blob = null;
  const champ = (v, n, ph) => el('input', { type: 'text', class: 'r-champ', maxlength: n, placeholder: ph, value: v || '' });
  const nom = champ(m.nom, 40, 'Ton prénom'), eglise = champ(m.eglise, 60, 'Ton église (facultatif)');
  const bio = el('textarea', { class: 'zone-priere', rows: '3', maxlength: '200', placeholder: 'Quelques mots sur toi et ta foi…' }); bio.value = m.bio;
  const vue = el('div', { class: 'r-centre' }, avatarR(m.nom, m.photo, 'grand'));
  const b = el('button', { class: 'btn principal large', onclick: async () => {
    if (nom.value.trim().length < 2) { toast('Écris ton prénom.'); return; }
    b.disabled = true; let chemin = null;
    try {
      const n = { nom: nom.value.trim(), eglise: eglise.value.trim(), bio: bio.value.trim() };
      if (blob) n.photo = chemin = await envoyerPhotoR(blob);
      await demande(R.bd.from('profils').update(n).eq('id', uid()));
      if (chemin) effacerPhotoR(m.photo);
      f.fermer(); toast('Profil enregistré ✓'); allerR({ nom: 'profil' });
    } catch (e) { effacerPhotoR(chemin); toast(messageR(e)); b.disabled = false; }
  } }, 'Enregistrer');
  const f = feuilleR('Mon profil', vue, el('button', { class: 'btn large', onclick: () => choisirPhotoR(async x => {
    try { blob = await reduirePhotoR(x, 512); } catch (e) { toast('Cette photo ne s\'ouvre pas. Essaie avec une autre.'); return; }
    vue.replaceChildren(el('img', { class: 'r-rond', src: URL.createObjectURL(blob), alt: 'Ta photo' }));
  }) }, '🖼️ Changer ma photo'), nom, eglise, bio, b);
}
function reglagesR() {
  const f = feuilleR('Mon compte',
    el('button', { class: 'btn large', onclick: () => { f.fermer(); confirmerR('Débloquer tout le monde ?', 'Tu reverras les personnes que tu avais bloquées.', 'Débloquer', async () => { await demande(R.bd.from('blocages').delete().eq('qui', uid())); toast('C\'est fait ✓'); }); } }, 'Débloquer les personnes bloquées'),
    el('button', { class: 'btn large', onclick: async () => { f.fermer(); await R.bd.auth.signOut({ scope: 'local' }); R.moi = null; R.page = { nom: 'fil' }; pageEntree(); } }, 'Sortir de la communauté'),
    el('button', { class: 'btn large r-danger', onclick: () => { f.fermer(); confirmerR('Supprimer ton compte ?', 'Ton profil, tes publications, tes photos et tes réponses sont effacés pour toujours. Ta lecture et tes favoris restent sur ton téléphone.', 'Tout supprimer', async () => { await supprimerCompteR(); toast('Ton compte est supprimé'); pageEntree(); }); } }, 'Supprimer mon compte'));
}
async function supprimerCompteR() {
  const dossier = R.bd.storage.from('photos');
  for (let i = 0; i < 20; i++) { // 100 photos à la fois
    const l = await demande(dossier.list(uid(), { limit: 100 })); if (!l.length) break;
    await demande(dossier.remove(l.map(x => `${uid()}/${x.name}`)));
  }
  await demande(R.bd.rpc('supprimer_mon_compte'));
  await R.bd.auth.signOut({ scope: 'local' }).catch(() => {}); R.moi = null; R.page = { nom: 'fil' };
}
function ligneGroupe(g, moi) {
  const [ic, genre] = GENRES_R[g.genre] || GENRES_R.autre;
  return el('button', { class: 'carte r-groupe', onclick: () => allerR({ nom: 'groupe', id: g.id }) }, el('span', { class: 'r-groupe-ic' }, ic),
    el('span', {}, el('b', {}, g.nom), el('small', {}, `${genre} · ${g.nb_membres} membre${g.nb_membres > 1 ? 's' : ''}${g.prive ? ' · privé 🔒' : ''}`)), el('span', { class: 'va' }, moi ? '›' : 'Voir ›'));
}
async function pageGroupes(page, actif) {
  zoneR().replaceChildren(...attenteR());
  const [m, tous] = await Promise.all([demande(R.bd.from('membres').select('groupes(*)').eq('qui', uid())), demande(R.bd.from('groupes').select('*').eq('prive', false).eq('statut', 'ok').order('nb_membres', { ascending: false }).limit(50))]);
  if (!actif()) return;
  const miens = m.map(x => x.groupes).filter(Boolean), ids = new Set(miens.map(g => g.id)), autres = tous.filter(g => !ids.has(g.id));
  zoneR().replaceChildren(el('div', { class: 'r-boutons r-gauche' }, el('button', { class: 'btn principal', onclick: creerGroupeR }, 'Créer un groupe'), el('button', { class: 'btn', onclick: codeGroupeR }, 'J\'ai un code')),
    el('h3', { class: 'r-titre' }, 'Mes groupes'), ...(miens.length ? miens.map(g => ligneGroupe(g, true)) : [el('p', { class: 'r-doux' }, 'Tu n\'as pas encore de groupe. Crée celui de ton église ou de ta chorale.')]),
    ...(autres.length ? [el('h3', { class: 'r-titre' }, 'À découvrir'), ...autres.map(g => ligneGroupe(g))] : []));
}
function codeGroupeR() {
  const c = el('input', { type: 'text', class: 'r-champ r-code', maxlength: '8', autocapitalize: 'characters', placeholder: 'CODE' });
  const f = feuilleR('Rejoindre avec un code', c, el('button', { class: 'btn principal large', onclick: async () => {
    if (c.value.trim().length < 8) { toast('Le code a 8 lettres et chiffres.'); return; }
    try { const id = await demande(R.bd.rpc('rejoindre_groupe', { p_code: c.value })); f.fermer(); toast('Bienvenue dans le groupe 🙌'); allerR({ nom: 'groupe', id }); } catch (e) { toast(messageR(e)); }
  } }, 'Rejoindre')); c.focus();
}
function creerGroupeR() {
  let genre = 'priere'; const prive = el('input', { type: 'checkbox' });
  const nom = el('input', { type: 'text', class: 'r-champ', maxlength: '50', placeholder: 'Nom du groupe' }), d = el('textarea', { class: 'zone-priere', rows: '3', maxlength: '300', placeholder: 'À quoi sert ce groupe ?' });
  const b = el('button', { class: 'btn principal large', onclick: async () => {
    if (nom.value.trim().length < 3) { toast('Donne un nom au groupe.'); return; } b.disabled = true;
    try { const id = await demande(R.bd.rpc('creer_groupe', { p_nom: nom.value, p_description: d.value, p_genre: genre, p_prive: prive.checked })); f.fermer(); fete(); allerR({ nom: 'groupe', id }); } catch (e) { toast(messageR(e)); b.disabled = false; }
  } }, 'Créer le groupe');
  const f = feuilleR('Nouveau groupe', nom, pucesR(Object.entries(GENRES_R).map(([k, [ic, n]]) => [k, `${ic} ${n}`]), genre, v => { genre = v; }), d,
    el('label', { class: 'r-coche' }, prive, el('span', {}, 'Groupe privé : seuls ceux qui ont le code peuvent entrer et lire.')), b);
}
async function pageGroupe(page, actif) {
  zoneR().replaceChildren(...attenteR());
  const [g, moi, code] = await Promise.all([demande(R.bd.from('groupes').select('*').eq('id', page.id).maybeSingle()), demande(R.bd.from('membres').select('role').eq('groupe', page.id).eq('qui', uid()).maybeSingle()), demande(R.bd.from('groupe_codes').select('code').eq('groupe', page.id).maybeSingle())]);
  if (!actif()) return;
  if (!g) { zoneR().replaceChildren(retourR('Groupes', { nom: 'groupes' }), videR('🕊️', 'Groupe introuvable', 'Il a peut-être été fermé.')); return; }
  const [ic, genre] = GENRES_R[g.genre] || GENRES_R.autre;
  zoneR().replaceChildren(retourR('Groupes', { nom: 'groupes' }),
    el('article', { class: 'carte r-profil' }, el('div', { class: 'r-groupe-ic grand' }, ic), el('h3', {}, g.nom), el('p', { class: 'r-doux' }, `${genre} · ${g.nb_membres} membre${g.nb_membres > 1 ? 's' : ''}${g.prive ? ' · privé 🔒' : ''}`), g.description ? el('p', {}, g.description) : null,
      el('div', { class: 'r-boutons' }, moi ? el('button', { class: 'btn principal', onclick: () => partagerTexte(`Rejoins notre groupe « ${g.nom} » sur Parolia 🙏\nOuvre Communauté › Groupes › « J'ai un code », puis écris : ${code?.code}\n${LIEN_APP}`) }, 'Inviter')
        : el('button', { class: 'btn principal', onclick: async e => { e.currentTarget.disabled = true; try { await demande(R.bd.rpc('rejoindre_groupe', { p_groupe: g.id })); toast('Bienvenue dans le groupe 🙌'); } catch (err) { toast(messageR(err)); } allerR(page); } }, 'Rejoindre'),
      el('button', { class: 'rond', 'aria-label': 'Plus', onclick: () => { const f = feuilleR(g.nom,
        code ? el('p', { class: 'r-doux' }, 'Code du groupe : ', el('b', {}, code.code)) : null,
        moi ? el('button', { class: 'btn large', onclick: () => { f.fermer(); confirmerR('Quitter le groupe ?', 'Tu pourras revenir plus tard.', 'Quitter', async () => { await demande(R.bd.from('membres').delete().eq('groupe', g.id).eq('qui', uid())); allerR({ nom: 'groupes' }); }); } }, 'Quitter le groupe') : null,
        el('button', { class: 'btn large', onclick: () => { f.fermer(); signalerR('groupe', g.id); } }, '🚩 Signaler ce groupe')); } }, '⋯'))),
    moi ? barreEcrire(g) : '');
  await listeR(zoneR(), { p_groupe: g.id }, actif, videR('🌱', 'Le groupe commence', moi ? 'Écris le premier message.' : 'Rejoins-le pour écrire le premier message.'));
}
// Réservé aux modérateurs (la base refuse les autres)
async function pageVerifier(page, actif) {
  zoneR().replaceChildren(...attenteR());
  const [pubs, coms, photos, sig] = await Promise.all([
    demande(R.bd.from('publications').select('*,profils!publications_auteur_fkey(nom)').in('statut', ['attente', 'cache']).order('cree').limit(50)),
    demande(R.bd.from('commentaires').select('*,profils(nom)').eq('statut', 'cache').order('cree').limit(50)),
    demande(R.bd.from('profils').select('id,nom,photo').eq('photo_statut', 'attente').limit(50)),
    demande(R.bd.from('signalements').select('*').eq('traite', false).order('cree').limit(100))]);
  await liensPhotos([...pubs, ...photos].map(x => x.photo)); if (!actif()) return;
  const ligne = (genre, id, titre, texte, photo, motifs = []) => {
    const c = el('article', { class: 'carte r-ligne' }, el('b', {}, titre), texte ? el('p', { class: 'commu-texte' }, texte) : null, photo && R.liens[photo] ? el('img', { class: 'r-photo', src: R.liens[photo].u, alt: '' }) : null,
      motifs.length ? el('p', { class: 'r-attente' }, '🚩 ' + motifs.join(' · ')) : null,
      el('div', { class: 'r-boutons r-gauche' }, ...[[genre === 'profil' ? 'Garder le compte' : 'Accepter', true], [genre === 'profil' ? 'Bannir le compte' : 'Refuser', false]].map(([t, ok]) => el('button', { class: 'btn' + (ok ? ' principal' : ''), onclick: async () => { try { await demande(R.bd.rpc('moderer', { p_genre: genre, p_cible: id, p_ok: ok })); c.remove(); } catch (e) { toast(messageR(e)); } } }, t))));
    return c;
  };
  const motifs = (g, id) => sig.filter(s => s.genre === g && s.cible === id).map(s => s.motif), vus = new Set([...pubs, ...coms].map(x => x.id));
  const reste = sig.filter((s, i) => !vus.has(s.cible) && sig.findIndex(x => x.cible === s.cible && x.genre === s.genre) === i);
  const signales = await Promise.all(reste.map(async s => {
    if (s.genre === 'publication' || s.genre === 'commentaire') { const x = await demande(R.bd.from(s.genre + 's').select(`*,profils!${s.genre}s_auteur_fkey(nom)`).eq('id', s.cible).maybeSingle()); if (!x) return null; await liensPhotos([x.photo]); return ligne(s.genre, s.cible, `${s.genre === 'publication' ? 'Publication' : 'Réponse'} de ${x.profils?.nom}`, x.texte, x.photo, motifs(s.genre, s.cible)); }
    const x = await demande(R.bd.from(s.genre === 'groupe' ? 'groupes' : 'profils').select('*').eq('id', s.cible).maybeSingle());
    return x && ligne(s.genre, s.cible, `${s.genre === 'groupe' ? 'Groupe' : 'Profil'} : ${x.nom}`, x.description || x.bio, null, motifs(s.genre, s.cible));
  }));
  if (!actif()) return;
  const tout = [...pubs.map(p => ligne('publication', p.id, `Publication de ${p.profils?.nom}`, p.texte, p.photo, motifs('publication', p.id))), ...photos.map(p => ligne('photo', p.id, `Photo de profil de ${p.nom}`, '', p.photo)), ...coms.map(c => ligne('commentaire', c.id, `Réponse de ${c.profils?.nom}`, c.texte, null, motifs('commentaire', c.id))), ...signales.filter(Boolean)];
  zoneR().replaceChildren(retourR('Profil', { nom: 'profil' }), el('h3', { class: 'r-titre' }, 'À vérifier'), ...(tout.length ? tout : [videR('✅', 'Tout est vérifié', 'Rien n\'attend pour le moment.')]));
}
