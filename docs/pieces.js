/* Messages de la Communauté avec un audio, une photo ou une vidéo.
   Tout est vérifié par l'IA avant d'apparaître (parolia_serveur/Zpiece.gs). */
const ERREURS_PIECE = {
  ...ERREURS_COM,
  limite: 'Tu as déjà envoyé 8 audios, photos ou vidéos aujourd\'hui. Reviens demain 🙏',
  occupe: 'La vérification est occupée. Rien n\'est publié, réessaie dans quelques minutes 🙏',
  patiente: 'Parolia vérifie déjà ton message. Attends un petit moment 🙏',
  absent: 'Ce message n\'existe plus.',
  lourd: 'Ce fichier est trop lourd. Choisis un passage plus court.',
  fichier: 'Ce fichier ne peut pas être envoyé.',
};
const PIECES = (() => {
  const DUREE = 120, BARRES = 40; // deux minutes au plus
  const SANS_TEXTE = ['Message audio', 'Photo', 'Vidéo'];
  let infos = {}, dispo = false, dernier = { cle: '', t: 0 }, joue = null;
  try { infos = JSON.parse(localStorage.getItem('parolia-pieces')) || {}; } catch (e) {}

  async function chercher(ids) {
    const cle = ids.join();
    if (dernier.cle === cle && Date.now() - dernier.t < 300000) return false;
    dernier = { cle, t: Date.now() };
    const r = await serveur('piece_infos_lire', { ids: ids.slice(-400) });
    if (!r.ok) { if (r.erreur !== 'action inconnue') dernier.t = 0; return false; }
    const neuf = !dispo || JSON.stringify(infos) !== JSON.stringify(r.pieces);
    infos = r.pieces || {}; dispo = true;
    try { localStorage.setItem('parolia-pieces', JSON.stringify(infos)); } catch (e) {}
    $('#commuJoindre').classList.remove('cache');
    return neuf;
  }
  // Le serveur met « Message audio » quand la personne n'a rien écrit : inutile sous le lecteur
  const texte = p => !(infos[p.id] && SANS_TEXTE.includes(p.texte));
  function vue(p) {
    const i = infos[p.id];
    if (!i) return '';
    const v = { id: p.id, piece: true, genre: i.genre, format: i.format, morceaux: i.morceaux, titre: texte(p) ? p.texte : '' };
    if (i.genre === 'audio') return lecteurAudio(() => telechargerMedia(v, () => {}, () => true), i.duree, i.onde, i.paroles, p.id);
    return el('button', { class: 'piece-image', type: 'button', 'aria-label': i.genre === 'photo' ? 'Voir la photo' : 'Regarder la vidéo', onclick: () => ouvrir(v, p) },
      vignetteTel(p.id, 'piece_images_lire'), i.genre === 'video' ? el('span', { class: 'piece-play' }, svgIc('i-play')) : '', i.genre === 'video' && i.duree ? el('small', {}, minutes(i.duree)) : '');
  }
  function ouvrir(v, p) {
    arreter();
    const f = el('div', { class: 'eg-page vd-page', role: 'dialog', 'aria-label': p.prenom },
      el('header', { class: 'eg-haut' }, el('button', { class: 'eg-fermer', type: 'button', 'aria-label': 'Fermer', onclick: () => f.remove() }, '‹'), el('h2', {}, p.prenom)),
      lecteurTel(v), v.titre ? el('div', { class: 'vd-bas' }, el('p', { class: 'commu-texte' }, v.titre)) : '');
    document.body.append(f);
  }

  /* ---------- Écouter ---------- */
  const positions = {}; // le fil se redessine : un message en lecture garde sa place
  function arreter() { joue?.son.pause(); }
  function lecteurAudio(trouver, duree, onde, paroles = '', cle = '') {
    const barres = [...(onde || '').padEnd(BARRES, '2').slice(0, 60)].map(n => el('i', { style: `height:${14 + n * 9}%` }));
    const temps = el('small', {}, minutes(duree)), bouton = el('button', { class: 'piece-lire', type: 'button', 'aria-label': 'Écouter' }, svgIc('i-play'));
    const vitesse = el('button', { class: 'piece-vite cache', type: 'button', 'aria-label': 'Vitesse' }, '1×');
    const ligne = el('div', { class: 'piece-onde', role: 'slider', tabindex: '0', 'aria-label': 'Avancer dans l\'audio', 'aria-valuemin': '0', 'aria-valuemax': String(duree), 'aria-valuenow': '0' }, ...barres);
    let etatA = cle && joue?.cle === cle ? joue : null;
    const montrer = () => {
      const s = etatA?.son, marche = !!s && !s.paused, t = s ? s.currentTime : 0, total = duree || 1;
      bouton.replaceChildren(svgIc(marche ? 'i-pause' : 'i-play')); bouton.setAttribute('aria-label', marche ? 'Pause' : 'Écouter');
      barres.forEach((b, n) => b.classList.toggle('lu', !!t && n / barres.length < t / total));
      temps.textContent = minutes(t || duree); vitesse.classList.toggle('cache', !marche);
      vitesse.textContent = `${String(s?.playbackRate || 1).replace('.', ',')}×`; ligne.setAttribute('aria-valuenow', String(Math.round(t)));
    };
    const suivre = () => { ['timeupdate', 'play', 'pause', 'ended', 'ratechange'].forEach(n => etatA.son.addEventListener(n, montrer)); };
    const lancer = async (place = null) => {
      if (!etatA) {
        bouton.disabled = true; bouton.classList.add('attend');
        try {
          const blob = await trouver(), son = new Audio(URL.createObjectURL(blob));
          etatA = { son, cle }; suivre();
          son.addEventListener('ended', () => { son.currentTime = 0; });
        } catch (e) { toast(e.message === 'reseau' ? ERREURS_COM.reseau : 'Impossible d\'écouter pour le moment. Réessaie plus tard 🙏'); return; }
        finally { bouton.disabled = false; bouton.classList.remove('attend'); }
      }
      if (joue && joue !== etatA) joue.son.pause();
      joue = etatA;
      if (place !== null) etatA.son.currentTime = place * (duree || 0);
      etatA.son.play().catch(() => {});
    };
    if (etatA) suivre();
    bouton.onclick = () => { if (etatA && !etatA.son.paused) etatA.son.pause(); else lancer(); };
    vitesse.onclick = () => { const s = etatA.son; s.playbackRate = s.playbackRate === 1 ? 1.5 : s.playbackRate === 1.5 ? 2 : 1; };
    ligne.onclick = e => { const r = ligne.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width; if (getComputedStyle(ligne).direction === 'rtl') x = 1 - x; lancer(Math.max(0, Math.min(.98, x))); };
    ligne.onkeydown = e => { const pas = { ArrowRight: 5, ArrowLeft: -5 }[e.key]; if (pas && etatA) { e.preventDefault(); etatA.son.currentTime = Math.max(0, etatA.son.currentTime + pas); } };
    montrer();
    const ecrit = el('p', { class: 'piece-paroles' + (positions[cle] ? '' : ' cache') }, paroles);
    return el('div', { class: 'piece-audio' }, el('div', { class: 'piece-bulle' }, bouton, ligne, vitesse, temps),
      paroles ? el('button', { class: 'piece-texte', type: 'button', onclick: e => { positions[cle] = !positions[cle]; ecrit.classList.toggle('cache', !positions[cle]); e.currentTarget.textContent = positions[cle] ? 'Cacher le texte' : 'Lire le texte'; } }, positions[cle] ? 'Cacher le texte' : 'Lire le texte') : '', ecrit);
  }

  /* ---------- Enregistrer ---------- */
  // Le téléphone enregistre à sa façon ; on en fait un MP3 léger, que tous les appareils savent lire
  async function enMp3(blob) {
    if (!window.lamejs) await new Promise((ok, non) => { const e = document.createElement('script'); e.src = 'lib/mp3/lame.js?v=1.2.7'; e.onload = ok; e.onerror = () => { e.remove(); non(new Error('reseau')); }; document.head.append(e); });
    const AC = window.AudioContext || window.webkitAudioContext, ctx = new AC();
    let brut; try { brut = await ctx.decodeAudioData(await blob.arrayBuffer()); } finally { ctx.close().catch(() => {}); }
    const HZ = 24000, long = Math.min(brut.duration, DUREE), off = new OfflineAudioContext(1, Math.max(1, Math.ceil(long * HZ)), HZ);
    const src = off.createBufferSource(); src.buffer = brut; src.connect(off.destination); src.start();
    const son = (await off.startRendering()).getChannelData(0);
    // Une voix enregistrée trop bas est remontée
    let haut = 0; for (const v of son) haut = Math.max(haut, Math.abs(v));
    if (haut < .01) throw new Error('muet');
    const gain = Math.min(4, .9 / haut), pcm = new Int16Array(son.length);
    for (let n = 0; n < son.length; n++) pcm[n] = son[n] * gain * 32767;
    const enc = new lamejs.Mp3Encoder(1, HZ, 48), parts = [], BLOC = 1152 * 40;
    for (let n = 0; n < pcm.length; n += BLOC) {
      parts.push(new Uint8Array(enc.encodeBuffer(pcm.subarray(n, n + BLOC))));
      if (n % (BLOC * 8) === 0) await new Promise(ok => setTimeout(ok)); // l'écran reste vivant
    }
    parts.push(new Uint8Array(enc.flush()));
    const pas = Math.max(1, Math.floor(son.length / BARRES)); let onde = '';
    for (let b = 0; b < BARRES; b++) { let m = 0; for (let n = b * pas; n < (b + 1) * pas && n < son.length; n++) m = Math.max(m, Math.abs(son[n])); onde += Math.min(9, Math.round(m / haut * 9)); }
    return { blob: new Blob(parts, { type: 'audio/mpeg' }), duree: long, onde };
  }
  function enregistrer(message) {
    if (!etat.email && !message.envoi) { toast(ERREURS_COM.compte); return; }
    arreter();
    const { boite, fermer, ouverte } = feuilleVideo(message.parent ? `Répondre à ${message.prenom}` : 'Message audio');
    const feuille = boite.parentElement, zone = el('div', { class: 'piece-zone' }), avis = el('p', { class: 'vd-avis cache', role: 'status' });
    const dire = (t, genre = '') => { avis.textContent = t; avis.className = `vd-avis ${genre}${t ? '' : ' cache'}`; };
    let enreg = null, horloge = 0, pret = null, essai = 0;
    const guet = new MutationObserver(() => { if (!feuille.isConnected) { guet.disconnect(); essai++; clearInterval(horloge); enreg?.arreter(); enreg = null; arreter(); } });
    guet.observe(document.body, { childList: true });
    const depart = async () => {
      const moi = ++essai; arreter(); pret = null; dire('');
      const cv = el('canvas', { class: 'piece-vague' }), chrono = el('b', { class: 'piece-chrono' }, '0:00');
      const stop = el('button', { class: 'piece-stop', type: 'button', 'aria-label': 'Terminer', disabled: '' }, svgIc('i-stop'));
      zone.replaceChildren(cv, chrono, stop, el('p', { class: 'petit' }, 'Parle, puis touche le carré quand tu as fini.'));
      let e; try { e = await demarrerEnreg(cv); if (!e) throw new Error('ancien'); }
      catch (x) {
        if (!ouverte()) return;
        zone.replaceChildren();
        dire(EST_APPLI && !pontSait('google') ? 'Le micro arrive avec la prochaine mise à jour de l\'application. En attendant, ouvre Parolia dans Chrome.' : 'Le micro n\'est pas autorisé. Autorise-le dans les réglages, puis réessaie.', 'non');
        zone.append(el('button', { class: 'btn large', type: 'button', onclick: depart }, 'Réessayer'));
        return;
      }
      if (moi !== essai) { e.arreter(); return; } // fermé pendant la demande d'accès au micro
      enreg = e; vibrer(20); stop.disabled = false; const t0 = Date.now();
      const finir = async () => {
        if (!enreg) return;
        clearInterval(horloge); stop.disabled = true; const en = enreg; enreg = null; vibrer(20);
        const { blob, sec } = await en.arreter();
        if (moi !== essai) return;
        if (sec < 1) { dire('C\'est trop court. Recommence.', 'non'); revoir(null); return; }
        dire('Je prépare ton audio…');
        try { const m = await enMp3(blob); if (moi === essai) { dire(''); revoir(m); } }
        catch (x) { if (moi !== essai) return; dire(x.message === 'muet' ? 'Je n\'entends rien. Rapproche-toi du micro et recommence.' : x.message === 'reseau' ? ERREURS_COM.reseau : 'Impossible de préparer ton audio. Recommence.', 'non'); revoir(null); }
      };
      stop.onclick = finir;
      horloge = setInterval(() => { const s = (Date.now() - t0) / 1000; chrono.textContent = `${minutes(s)} / ${minutes(DUREE)}`; if (s >= DUREE) finir(); }, 250);
    };
    const revoir = m => {
      pret = m;
      const encore = el('button', { class: 'btn large', type: 'button', onclick: depart }, 'Recommencer');
      if (!m) { zone.replaceChildren(encore); return; }
      const envoyer = el('button', { class: 'btn principal large', type: 'button', onclick: async () => {
        arreter(); envoyer.disabled = encore.disabled = true; dire(message.envoi ? 'J\'envoie ton audio…' : 'Parolia écoute ton message. Ça prend quelques secondes.');
        const r = message.envoi ? await message.envoi({ genre: 'audio', blob: m.blob, format: 'audio/mpeg', duree: Math.round(m.duree), onde: m.onde }) : await serveur('piece_envoyer', { email: etat.email, prenom: etat.prenom, type: message.type, parent: message.parent || '', texte: message.texte || '', format: 'audio/mpeg', duree: Math.round(m.duree), onde: m.onde, data: await enBase64(m.blob) });
        if (r.ok && message.envoi) { fermer(); message.fini(); return; }
        if (r.ok) { LUS.set(r.id, m.blob); fermer(); toast(message.parent ? 'Réponse publiée 💬' : 'Ton audio est publié 🎙️'); mission('commu'); message.fini(); return; }
        const t = r.erreur === 'prive' ? r.texte : r.erreur === 'refuse' ? ERREURS_COM.refuse : r.coupe && r.erreur !== 'reseau' ? 'La connexion a été coupée. Regarde dans une minute si c\'est publié.' : ERREURS_PIECE[r.erreur] || ERREURS_PIECE.serveur;
        if (!ouverte()) { toast(t); return; }
        dire(t, 'non'); if (r.erreur === 'refuse' && r.raison) avis.append(el('small', {}, r.raison));
        encore.disabled = false; envoyer.disabled = r.erreur === 'refuse';
      } }, message.envoi ? 'Envoyer' : 'Publier');
      zone.replaceChildren(lecteurAudio(async () => m.blob, Math.round(m.duree), m.onde), message.texte ? el('p', { class: 'commu-texte' }, message.texte) : '', el('div', { class: 'piece-choix' }, encore, envoyer));
    };
    boite.append(zone, avis, el('p', { class: 'petit' }, message.envoi ? 'Seule la personne de cette discussion l\'entendra.' : 'Ta voix sera entendue par toute la communauté. Ne donne ni numéro, ni adresse.'), el('button', { class: 'al-stop', type: 'button', onclick: fermer }, 'Fermer'));
    depart();
  }

  /* ---------- Boutons ---------- */
  function publie() { $('#commuTexte').value = ''; $('#commuCompte').textContent = '0 / 600'; dernier.t = 0; chargerCommu(); PORTRAITS.proposer(); }
  function joindre(genre) {
    if (!etat.email) { toast(ERREURS_COM.compte); return; }
    const message = { type: COM.type, texte: $('#commuTexte').value.trim(), fini: publie };
    if (genre === 'audio') { enregistrer(message); return; }
    if (genre === 'photo') { choisirImage('Photo', f => preparerPartage(f, message)); return; }
    const { boite, fermer } = feuilleVideo('Vidéo');
    const choix = (icone, nom, capture) => el('button', { class: 'vd-choix', type: 'button', onclick: () => {
      const champ = el('input', { type: 'file', accept: 'video/*', class: 'cache', ...(capture ? { capture } : {}) });
      champ.onchange = () => { const f = champ.files[0]; champ.remove(); if (f) { fermer(); preparerPartage(f, message); } };
      boite.append(champ); champ.click();
    } }, svgIc(icone), el('b', {}, nom));
    boite.append(el('div', { class: 'vd-choix-grille' }, choix('i-video', 'Vidéo de ma galerie'), choix('i-tel', 'Me filmer', 'user')), el('button', { class: 'al-stop', type: 'button', onclick: fermer }, 'Fermer'));
  }
  function brancher() { document.querySelectorAll('#commuJoindre button').forEach(b => b.onclick = () => joindre(b.dataset.j)); }
  // Comme dans une messagerie : micro quand la case est vide, flèche dès qu'on écrit
  function microReponse(f, champ, p) {
    if (!dispo) return;
    const fleche = f.querySelector('.ia-envoyer');
    const micro = el('button', { class: 'ia-envoyer', type: 'button', 'aria-label': 'Répondre avec un audio', onclick: () => enregistrer({ type: p.type, parent: p.id, prenom: p.prenom, fini: () => { COM.ouverts[p.id] = true; dernier.t = 0; chargerCommu(); PORTRAITS.proposer(); } }) }, svgIc('i-micro'));
    const choisir = () => { const vide = !champ.value.trim(); micro.classList.toggle('cache', !vide); fleche.classList.toggle('cache', vide); };
    champ.addEventListener('input', choisir); f.append(micro); choisir();
  }
  return { chercher, texte, vue, brancher, microReponse, arreter, enregistrer, lecteurAudio };
})();
