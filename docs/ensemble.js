/* Prier ensemble, salle de prière vocale, invitations (v5.54).
   La voix passe directement d'un téléphone à l'autre (WebRTC) : elle n'est ni enregistrée, ni envoyée à Parolia.
   Supabase Realtime sert seulement à mettre les téléphones en contact. */
window.ENSEMBLE = (() => {
  const HEURE_UTC = 19; // rendez-vous de prière de tous les jours
  const MAX_SALLE = 6; // chaque téléphone envoie sa voix à tous les autres : au-delà, la connexion ne suit plus
  const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  // Sans relais (TURN), certains réseaux mobiles bloquent l'appel direct. En ajouter un ici quand il existera.
  const RELAIS = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];

  function page(titre, auDepart) {
    const f = el('div', { class: 'eg-page', role: 'dialog', 'aria-label': titre });
    const corps = el('div', { class: 'eg-corps' });
    const fermer = () => { if (!f.isConnected) return; f.remove(); auDepart?.(); };
    f.append(el('header', { class: 'eg-haut' }, el('button', { class: 'eg-fermer', 'aria-label': 'Fermer', onclick: fermer }, '‹'), el('h2', {}, titre)), corps);
    document.body.append(f);
    return { f, corps, fermer };
  }
  let veille = null;
  const garderAllume = async () => { try { veille = await navigator.wakeLock.request('screen'); } catch (e) {} };
  const laisserDormir = () => { veille?.release().catch(() => {}); veille = null; };

  /* ---------- Prier en même temps ---------- */
  function prier() {
    let bat = null;
    const { f, corps } = page('Prier ensemble', () => { if (bat) arreter(); clearInterval(regard); });
    const nb = el('b', { class: 'en-nb', 'data-brut': '' }, '·'), quoi = el('span', {}, 'Je regarde qui prie…');
    const bouton = el('button', { class: 'btn principal large' }, '🙏 Je prie maintenant');
    const [, , , priere] = PRIERES_JOUR[numJour() % PRIERES_JOUR.length];
    const compter = async moi => {
      try {
        const n = await rpc('prier_ensemble', { p_moi: moi });
        nb.textContent = n;
        quoi.textContent = moi && n === 1 ? 'Tu es la première personne à prier en ce moment' : n > 1 ? 'personnes prient en ce moment' : n ? 'personne prie en ce moment' : 'Commence, d\'autres te rejoindront';
      } catch (e) { nb.textContent = '🙏'; quoi.textContent = 'Le compteur ne répond pas, mais tu peux prier.'; }
    };
    const arreter = () => { clearInterval(bat); bat = null; laisserDormir(); rpc('prier_fin', { p_moi: monCode() }).catch(() => {}); };
    bouton.onclick = async () => {
      if (bat) { arreter(); bouton.textContent = '🙏 Je prie maintenant'; bouton.classList.add('principal'); f.classList.remove('en-prie'); fete(); toast('Amen !'); setTimeout(() => compter(null), 800); return; }
      bat = setInterval(() => compter(monCode()), 30000);
      bouton.textContent = 'Amen, j\'ai fini'; bouton.classList.remove('principal'); f.classList.add('en-prie');
      noterJour('priere'); faitEtape('prier'); garderAllume(); new Audio('audio/notification.mp3').play().catch(() => {}); compter(monCode());
    };
    const regard = setInterval(() => { if (!bat && !document.hidden) compter(null); }, 45000);
    const h = new Date(); h.setUTCHours(HEURE_UTC, 0, 0, 0);
    const hm = `${String(h.getHours()).padStart(2, '0')}:${String(h.getMinutes()).padStart(2, '0')}`;
    const NOTE = 'Prier ensemble';
    const rappel = el('button', { class: 'btn' }, 'Me le rappeler');
    const dejaRappel = () => (etat.alarmes || []).some(a => a.note === NOTE && a.on);
    const majRappel = () => { rappel.disabled = dejaRappel(); if (rappel.disabled) rappel.textContent = 'Rappel activé ✓'; };
    rappel.onclick = async () => {
      etat.alarmes = [...(etat.alarmes || []), { id: Date.now().toString(36), h: hm, j: [], note: NOTE, on: true }]; sauver(); afficherAlarmes(); majRappel();
      if (NATIF) { if (await permissionNatif()) await demanderHeureExacte(); planifierNatifBientot(); }
      else if ('Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); await enregistrerSyncPeriodique(); } catch (e) {} }
    };
    majRappel();
    const code = el('input', { class: 'r-champ', placeholder: 'Code de la salle', maxlength: 9, autocapitalize: 'characters', autocomplete: 'off' });
    corps.append(
      el('section', { class: 'en-rond' }, nb, quoi), el('p', { class: 'en-priere' }, priere), bouton,
      el('section', { class: 'en-carte en-rdv' }, el('div', {}, el('b', {}, 'Le rendez-vous de tous'), el('small', {}, 'Chaque jour, à la même heure dans le monde entier. Chez toi :'), el('strong', { 'data-brut': '' }, hm)), rappel),
      el('section', { class: 'en-carte' }, el('b', {}, 'Salle de prière'), el('small', {}, 'Parlez, voyez-vous et priez ensemble, comme dans un appel. Jusqu\'à 6 personnes.'),
        el('button', { class: 'btn principal large', onclick: () => salle(nouveauCode()) }, '🎙️ Ouvrir une salle'),
        el('form', { class: 'eg-ville', onsubmit: e => { e.preventDefault(); salle(code.value); } }, code, el('button', { class: 'btn', type: 'submit' }, 'Rejoindre'))));
    compter(null);
  }

  /* ---------- Salle vocale ---------- */
  const nouveauCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map(n => ALPHABET[n % ALPHABET.length]).join('');
  const propre = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  let enSalle = false;
  async function salle(brut) {
    const code = propre(brut);
    if (code.length !== 8) { toast('Ce code n\'est pas complet. Il a 8 lettres et chiffres.'); return; }
    if (enSalle) { toast('Quitte d\'abord la salle ouverte.'); return; }
    enSalle = true;
    const moi = crypto.randomUUID(), nomMoi = etat.prenom || 'Ami';
    const pairs = new Map(), partis = new Set(); // pairs : id → { pc, audio, video, file, essai, essais }
    let voix = null, camera = null, face = 'user', canal = null, client = null, muet = false, fini = false, tic = null;
    const arrivee = Date.now(), presence = () => canal.track({ n: nomMoi, t: arrivee });
    const muets = new Set(), filmes = new Set(), connus = new Map(); // connus : id → { x, vu }, pour ne pas couper un appel sur une absence d'un instant
    const quitter = () => {
      if (fini) return; fini = true; enSalle = false; clearInterval(tic); laisserDormir();
      for (const id of [...pairs.keys()]) couper(id);
      voix?.getTracks().forEach(t => t.stop()); camera?.stop();
      if (client) Promise.allSettled([canal.send({ type: 'broadcast', event: 'signal', payload: { de: moi, parti: true } }), canal.untrack()]).then(() => client.removeAllChannels()).finally(() => client.realtime.disconnect());
    };
    const { corps, fermer } = page('Salle de prière', quitter);
    const etatZ = el('p', { class: 'petit eg-etat' }, 'Autorise le micro pour entrer…'), liste = el('div', { class: 'en-gens' });
    const lisible = `${code.slice(0, 4)}-${code.slice(4)}`;
    const bMuet = el('button', { class: 'btn', disabled: '' }, '🎙️ Couper mon micro');
    const bCam = el('button', { class: 'btn', disabled: '' }, '📹 Allumer ma caméra'), bTourner = el('button', { class: 'btn cache' }, 'Tourner la caméra');
    const maVideo = el('video', { class: 'en-video', autoplay: '', playsinline: '' }); maVideo.muted = true;
    const boutons = el('div', { class: 'en-boutons cache' }, bMuet, bCam, bTourner);
    corps.append(etatZ, liste, boutons,
      el('section', { class: 'en-carte' }, el('small', {}, 'Code de la salle'), el('strong', { class: 'en-code', 'data-brut': '' }, lisible),
        el('button', { class: 'btn principal large', onclick: () => partagerTexte(`🙏 Viens prier avec moi sur Parolia. Touche ce lien pour entrer dans la salle :\n${LIEN_APP}#salle=${code}\n(code : ${lisible})`) }, 'Inviter des proches'),
        el('small', {}, 'Donne ce code seulement à des gens que tu connais. La conversation n\'est pas enregistrée.')),
      el('button', { class: 'btn large en-quitter', onclick: fermer }, 'Quitter la salle'));

    const presents = () => {
      for (const [id, l] of Object.entries(canal ? canal.presenceState() : {})) if (id !== moi) connus.set(id, { x: l[l.length - 1], vu: Date.now() });
      for (const [id, c] of connus) if (partis.has(id) || (Date.now() - c.vu > 12000 && pairs.get(id)?.pc.connectionState !== 'connected')) connus.delete(id);
      return [...connus].map(([id, c]) => [id, c.x]);
    };
    const dessiner = () => {
      if (fini) return;
      const gens = [[moi, { n: nomMoi }], ...presents()];
      liste.replaceChildren(...gens.map(([id, x]) => {
        const m = id === moi ? muet : muets.has(id), s = id === moi ? 'connected' : pairs.get(id)?.pc.connectionState;
        const texte = id === moi ? 'Toi' : s === 'connected' ? (m ? 'Micro coupé' : 'Dans la salle') : s === 'failed' ? 'La voix ne passe pas entre vos deux réseaux' : 'Connexion…';
        const nom = String(x.n || '').slice(0, 30);
        const film = id === moi ? camera && maVideo : filmes.has(id) && s === 'connected' && pairs.get(id).video;
        return el('div', { class: 'en-pers' + (s === 'failed' ? ' en-echec' : '') + (film ? ' en-cam' : ''), 'data-id': id }, film || el('span', { class: 'en-av', 'data-brut': '' }, m ? '🔇' : (nom[0] || '?').toUpperCase()), el('b', { 'data-brut': '' }, nom), el('small', {}, texte));
      }));
      liste.querySelectorAll('video').forEach(v => v.play().catch(() => {})); // une vidéo déplacée dans la page se met en pause
      etatZ.textContent = gens.length > 1 ? 'Vous êtes ensemble. Vous pouvez prier.' : 'La salle est ouverte. Invite tes proches avec le bouton.';
    };
    const direMicro = () => canal.send({ type: 'broadcast', event: 'signal', payload: { de: moi, micro: muet ? 'coupe' : 'ouvert', camera: !!camera } });
    const envoyer = (a, d) => canal.send({ type: 'broadcast', event: 'signal', payload: { de: moi, a, ...d } });
    const couper = id => { const p = pairs.get(id); if (!p) return; pairs.delete(id); p.pc.close(); p.audio.srcObject = p.video.srcObject = null; p.audio.remove(); };
    // On attend les adresses réseau et on envoie tout en un message : Supabase limite le nombre de messages par seconde.
    const envoyerSdp = async (id, pc) => {
      if (pc.iceGatheringState !== 'complete') await new Promise(ok => { setTimeout(ok, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') ok(); }); });
      if (!fini && pc.signalingState !== 'closed') await envoyer(id, { sdp: pc.localDescription.toJSON() });
    };
    // Toujours deux lignes, voix puis image : allumer la caméra ne demande alors aucun nouvel appel.
    const preparer = pc => {
      if (!pc.getTransceivers().length) { pc.addTransceiver('audio'); pc.addTransceiver('video'); }
      const [a, v] = pc.getTransceivers();
      a.direction = v.direction = 'sendrecv';
      return Promise.all([a.sender.replaceTrack(voix.getAudioTracks()[0]), v.sender.replaceTrack(camera)]);
    };
    const proposer = async (id, p, relance) => { p.essai = Date.now(); await preparer(p.pc); await p.pc.setLocalDescription(await p.pc.createOffer({ iceRestart: !!relance })); await envoyerSdp(id, p.pc); };
    const pair = id => {
      let p = pairs.get(id); if (p) return p;
      const pc = new RTCPeerConnection({ iceServers: RELAIS }), audio = el('audio', { autoplay: '', playsinline: '' });
      const video = el('video', { class: 'en-video', autoplay: '', playsinline: '' }); video.muted = true;
      p = { pc, audio, video, file: Promise.resolve(), essai: Date.now(), essais: 0 }; pairs.set(id, p); document.body.append(audio);
      pc.ontrack = e => { const z = e.track.kind === 'video' ? video : audio; z.srcObject = new MediaStream([e.track]); z.play().catch(() => {}); };
      pc.onconnectionstatechange = () => { if (pc.connectionState === 'connected') { p.essais = 0; if (muet || camera) direMicro(); } dessiner(); };
      return p;
    };
    const recevoir = ({ de, a, sdp, parti, micro, camera: film }) => {
      if (micro && de) { if (micro === 'coupe') muets.add(de); else muets.delete(de); if (film) filmes.add(de); else filmes.delete(de); dessiner(); return; }
      if (parti && de) { partis.add(de); couper(de); dessiner(); return; }
      if (fini || a !== moi || !de || !sdp || (!pairs.has(de) && pairs.size >= MAX_SALLE - 1)) return;
      const p = pair(de);
      p.file = p.file.then(async () => {
        await p.pc.setRemoteDescription(sdp);
        if (sdp.type === 'offer') { await preparer(p.pc); await p.pc.setLocalDescription(await p.pc.createAnswer()); await envoyerSdp(de, p.pc); }
      }).catch(() => {});
    };
    const vus = new Set();
    const synchroniser = () => {
      if (fini) return;
      const autres = presents().map(([id]) => id);
      // quelqu'un entre après nous : une petite mélodie (et une notification si on est ailleurs)
      for (const [id, x] of presents()) if (!vus.has(id)) { vus.add(id); if (x.t > arrivee) prevenir('🙏 Salle de prière', `${String(x.n || 'Quelqu\'un').slice(0, 30)} est là pour prier avec toi`); }
      // l'appel peut arriver avant que la liste des présents soit à jour : on ne coupe pas trop vite
      for (const [id, p] of [...pairs]) if (!autres.includes(id) && p.pc.connectionState !== 'connected' && Date.now() - p.essai > 12000) couper(id);
      // un seul des deux téléphones appelle l'autre : celui dont le numéro est le plus petit
      for (const id of autres) if (moi < id && !pairs.has(id) && pairs.size < MAX_SALLE - 1) proposer(id, pair(id)).catch(() => {});
      // un appel qui n'a pas abouti est relancé, trois fois au plus
      for (const [id, p] of pairs) if (moi < id && p.pc.connectionState !== 'connected' && Date.now() - p.essai > 9000 && p.essais++ < 3) proposer(id, p, true).catch(() => {});
      dessiner();
    };

    try { voix = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) {
      if (!EST_APPLI) { etatZ.textContent = 'Le micro n\'est pas autorisé. Autorise-le dans les réglages du navigateur, puis reviens.'; return; }
      // L'appli du Play Store n'a pas encore le micro : la salle s'ouvre dans le navigateur (en http, sinon Android rouvre l'appli)
      etatZ.textContent = 'Pour parler ensemble, la salle s\'ouvre dans Chrome.';
      const lien = `${LIEN_APP}#salle=${code}`;
      etatZ.after(el('div', { class: 'en-boutons' },
        el('button', { class: 'btn principal', onclick: () => { location.href = lien.replace(/^https:/, 'http:'); } }, 'Ouvrir la salle dans Chrome'),
        el('button', { class: 'btn', onclick: async () => { try { await navigator.clipboard.writeText(lien); toast('Lien copié ✓'); } catch (e2) { partagerTexte(lien); } } }, 'Copier le lien')));
      return;
    }
    if (fini) { voix.getTracks().forEach(t => t.stop()); return; }
    etatZ.textContent = 'J\'ouvre la salle…';
    try { if (!window.supabase) await new Promise((ok, non) => { const s = document.createElement('script'); s.src = 'lib/supabase.js?v=5.54'; s.onload = ok; s.onerror = non; document.head.append(s); }); }
    catch (e) { etatZ.textContent = 'Pas de connexion internet.'; voix.getTracks().forEach(t => t.stop()); return; }
    if (fini) return;
    client = window.supabase.createClient(BASE.url, BASE.cle, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'parolia-salle' }, realtime: { params: { eventsPerSecond: 20 } } });
    canal = client.channel(`salle-${code}`, { config: { presence: { key: moi } } });
    canal.on('broadcast', { event: 'signal' }, m => recevoir(m.payload)).on('presence', { event: 'sync' }, () => {
      // arrivé après six autres : la salle est pleine
      const avant = presents().filter(([id, x]) => x.t < arrivee || (x.t === arrivee && id < moi));
      if (!fini && avant.length >= MAX_SALLE) { fermer(); toast('Cette salle est pleine (6 personnes).'); return; }
      synchroniser();
    }).subscribe(s => {
      if (fini) return;
      if (s === 'SUBSCRIBED') { bMuet.disabled = bCam.disabled = false; boutons.classList.remove('cache'); presence(); garderAllume(); noterJour('priere'); dessiner(); }
      else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') etatZ.textContent = 'La connexion est coupée. Je réessaie…';
    });
    bMuet.onclick = () => { muet = !muet; voix.getAudioTracks().forEach(t => { t.enabled = !muet; }); bMuet.textContent = muet ? '🔇 Remettre mon micro' : '🎙️ Couper mon micro'; direMicro(); dessiner(); };
    const filmer = async quoi => {
      bCam.disabled = bTourner.disabled = true;
      camera?.stop(); camera = null; maVideo.srcObject = null;
      if (quoi) {
        try {
          // petite image : elle part vers chaque personne, le forfait et le réseau doivent suivre
          const flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 15, max: 20 } } });
          if (fini) { flux.getTracks().forEach(t => t.stop()); return; }
          camera = flux.getVideoTracks()[0]; maVideo.srcObject = flux; maVideo.classList.toggle('miroir', face === 'user');
          camera.onended = () => { if (camera) filmer(false); };
        } catch (e) { toast(EST_APPLI ? 'La caméra ne marche pas encore ici. Ouvre la salle dans Chrome.' : 'La caméra n\'est pas autorisée dans les réglages.'); }
      }
      for (const p of pairs.values()) p.pc.getTransceivers()[1]?.sender.replaceTrack(camera).catch(() => {});
      bCam.textContent = camera ? 'Éteindre ma caméra' : '📹 Allumer ma caméra'; bTourner.classList.toggle('cache', !camera);
      bCam.disabled = bTourner.disabled = false; direMicro(); dessiner();
    };
    bCam.onclick = () => filmer(!camera);
    bTourner.onclick = () => { face = face === 'user' ? 'environment' : 'user'; filmer(true); };
    // un cercle autour de la personne qui parle
    let tour = 0;
    tic = setInterval(() => { if (++tour % 10 === 0) synchroniser(); pairs.forEach((p, id) => {
      const s = p.pc.getTransceivers()[0]?.receiver.getSynchronizationSources?.()[0];
      liste.querySelector(`[data-id="${id}"]`)?.classList.toggle('en-parle', (s?.audioLevel || 0) > .02);
    }); }, 300);
  }

  /* ---------- Invitations ---------- */
  const caseBadge = (b, n, texte) => {
    const gagne = n >= b[0];
    return el('button', { class: 'md-case' + (gagne ? '' : ' pas'), type: 'button', onclick: () => gagne ? montrerMedaille(b, texte(b[0])) : toast(`À gagner : ${texte(b[0])}`) }, medaille(b[1]), el('b', {}, b[2]), el('small', {}, texte(b[0])));
  };
  function badges() {
    const { corps } = page('Mes badges');
    const jours = etat.serieMax || 0, amis = etat.amisVenus || 0;
    corps.append(el('h3', {}, 'Fidélité'), el('p', { class: 'petit' }, 'Ouvre Parolia chaque jour pour les gagner.'), el('div', { class: 'md-grille' }, ...BADGES.map(b => caseBadge(b, jours, joursTexte))),
      el('h3', {}, 'Amis'), el('p', { class: 'petit' }, 'Fais connaître la Parole autour de toi.'), el('div', { class: 'md-grille' }, ...BADGES_AMIS.map(b => caseBadge(b, amis, amisTexte))),
      el('button', { class: 'btn principal large', onclick: inviter }, 'Inviter un ami'));
  }
  function inviter() {
    const { corps } = page('Inviter un ami');
    const nb = el('b', { class: 'en-nb', 'data-brut': '' }, etat.amisVenus || 0), quoi = el('span', {}, 'amis venus grâce à toi');
    const rangs = el('div', { class: 'md-grille' }), suite = el('p', { class: 'petit' });
    const lien = `${LIEN_APP}?ami=${monCode()}`;
    const maj = n => {
      nb.textContent = n; quoi.textContent = n === 1 ? 'ami venu grâce à toi' : 'amis venus grâce à toi';
      rangs.replaceChildren(...BADGES_AMIS.map(b => caseBadge(b, n, amisTexte)));
      const s = BADGES_AMIS.find(r => n < r[0]); suite.textContent = s ? `Encore ${s[0] - n} pour le badge suivant` : 'Tu as tous les badges. Merci !';
    };
    corps.append(el('section', { class: 'en-rond' }, nb, quoi), rangs, suite,
      el('button', { class: 'btn principal large', onclick: inviterAmis }, 'Envoyer mon invitation'),
      el('button', { class: 'btn large', onclick: async () => { try { await navigator.clipboard.writeText(lien); toast('Lien copié ✓'); } catch (e) { inviterAmis(); } } }, 'Copier mon lien'),
      el('p', { class: 'petit' }, 'Un ami compte quand il ouvre ton lien et commence Parolia pour la première fois.'));
    maj(etat.amisVenus || 0);
    rpc('invitations_compte', { p_moi: monCode() }).then(n => {
      const avant = etat.amisVenus || 0; etat.amisVenus = n; sauver(); maj(n);
      const b = BADGES_AMIS.filter(r => n >= r[0] && avant < r[0]).pop(); if (b) montrerMedaille(b, amisTexte(b[0]), true);
    }).catch(() => {});
  }
  return { prier, salle, inviter, badges };
})();
