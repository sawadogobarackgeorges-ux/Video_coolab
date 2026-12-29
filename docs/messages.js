/* Messages privés entre deux personnes : texte, audio, photo, vidéo (Supabase, parolia_serveur/reseau/03_messages.sql).
   Tout reste caché tant que la base et la connexion Google ne sont pas activées. On écrit seulement à quelqu'un
   qui a donné son code et accepté. Compte vérifié par Google : personne ne peut prendre le nom d'un autre email. */
const PRIVE = (() => {
  const COPIE = 'parolia-messages', CLE_DISPO = 'parolia-prive', JOURS = 30;
  let bd = null, moi = null, liste = [], ouverte = null, dessinerListe = null, minuteur = 0, canal = null, codeRecu = '';
  const ERR = [
    ['code_inconnu', 'Ce code n\'existe pas. Vérifie-le avec ton ami.'], ['ton_code', 'C\'est ton propre code 🙂 Donne-le à un ami.'],
    ['limite_jour', 'Tu as beaucoup envoyé. Attends un peu avant de continuer 🙏'], ['discussion_fermee', 'Tu ne peux plus écrire dans cette discussion.'],
    ['compte_bloque', 'Ton compte ne peut plus publier. Écris à l\'équipe Parolia si c\'est une erreur.'], ['exceeded', 'Ce fichier est trop lourd. Choisis un passage plus court.'],
    ['row-level', 'Tu ne peux plus envoyer de fichier ici pour le moment.'], ['fetch', 'Pas de connexion internet.'], ['Network', 'Pas de connexion internet.']];
  const dire = e => { const t = String(e?.message || e || ''); return (ERR.find(([k]) => t.includes(k)) || [0, 'Ça n\'a pas marché. Réessaie dans un instant.'])[1]; };
  const ok = async p => { const { data, error } = await p; if (error) throw error; return data; };
  const appel = (nom, d = {}) => ok(bd.rpc(nom, d));
  const hexa = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

  /* ---------- Est-ce activé ? ---------- */
  let dispo = false; try { dispo = localStorage.getItem(CLE_DISPO) === '1'; } catch (e) {}
  async function chercher() {
    try {
      const h = { apikey: BASE.cle, 'Content-Type': 'application/json' };
      const [r, s] = await Promise.all([fetch(`${BASE.url}/auth/v1/settings`, { headers: h }).then(x => x.json()), fetch(`${BASE.url}/rest/v1/rpc/mes_discussions`, { method: 'POST', headers: h, body: '{}' })]);
      dispo = !!r.external?.google && s.status !== 404;
      localStorage.setItem(CLE_DISPO, dispo ? '1' : '0');
    } catch (e) {}
    return dispo;
  }

  /* ---------- Compte ---------- */
  async function preparer() {
    if (bd) return;
    if (!window.supabase) await new Promise((bon, non) => { const s = document.createElement('script'); s.src = 'lib/supabase.js?v=5.88'; s.onload = bon; s.onerror = () => { s.remove(); non(new Error('fetch')); }; document.head.append(s); });
    bd = window.supabase.createClient(BASE.url, BASE.cle, { auth: { storageKey: 'parolia-reseau', detectSessionInUrl: false } });
  }
  async function compte() {
    await preparer();
    const { data } = await bd.auth.getSession(); if (!data.session) { moi = null; return null; }
    if (moi?.id === data.session.user.id) return moi;
    const p = await ok(bd.from('profils').select('id,nom,photo').eq('id', data.session.user.id).maybeSingle());
    if (!p) { await bd.auth.signOut({ scope: 'local' }); return null; }
    if (p.nom === 'Membre' && (etat.prenom || '').trim().length > 1) { const nom = etat.prenom.trim().slice(0, 40); try { await ok(bd.from('profils').update({ nom }).eq('id', p.id)); p.nom = nom; } catch (e) {} }
    moi = p; ecouter(); return moi;
  }
  // Google signe un jeton pour Parolia ; la base le vérifie elle-même
  async function entrer(jeton, brut) { await ok(bd.auth.signInWithIdToken({ provider: 'google', token: jeton, nonce: brut })); moi = null; await compte(); }
  async function boutonGoogle(zone, apres) {
    const brut = hexa(crypto.getRandomValues(new Uint8Array(24))), nonce = hexa(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(brut)));
    const finir = async jeton => { try { await entrer(jeton, brut); vibrer(20); apres(); } catch (e) { console.warn('Messages', e); toast(dire(e)); } };
    if (EST_APPLI) {
      if (!pontSait('google')) { zone.replaceChildren(el('p', { class: 'et-note' }, 'Mets Parolia à jour depuis le Play Store pour utiliser les messages privés.')); return; }
      const b = el('button', { class: 'btn principal large', type: 'button', onclick: async () => {
        b.disabled = true;
        try { const { jeton } = await PONT.google({ client: GOOGLE_ID, nonce }); await finir(jeton); } catch (e) { if (e?.message !== 'annule') toast('Google ne répond pas. Réessaie dans un instant.'); }
        b.disabled = false;
      } }, 'Continuer avec Google'); zone.replaceChildren(b); return;
    }
    if (!window.google?.accounts) await new Promise(bon => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = s.onerror = bon; document.head.append(s); });
    if (!window.google?.accounts) { zone.replaceChildren(el('p', { class: 'et-note' }, 'Pas de connexion internet.')); return; }
    google.accounts.id.initialize({ client_id: GOOGLE_ID, nonce, callback: r => finir(r.credential), use_fedcm_for_button: true });
    const case_ = el('div', { class: 'pv-google' }); zone.replaceChildren(case_);
    google.accounts.id.renderButton(case_, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', logo_alignment: 'center', locale: langueChoisie(), width: Math.min(340, innerWidth - 60) });
  }

  /* ---------- Suivre les messages ---------- */
  const nonLus = () => liste.reduce((n, d) => n + (d.non_lus || (d.statut === 'attente' && !d.a_moi ? 1 : 0)), 0);
  function badge() { document.querySelectorAll('.pv-badge').forEach(b => { const n = nonLus(); b.textContent = n > 9 ? '9+' : n || ''; b.classList.toggle('cache', !n); }); }
  async function actualiser() {
    if (!moi) return;
    const avant = new Map(liste.map(d => [d.id, d])), premiere = !liste.length;
    liste = await appel('mes_discussions'); badge(); dessinerListe?.();
    const neuf = liste.find(d => d.non_lus && d.id !== ouverte?.id && d.non_lus > (avant.get(d.id)?.non_lus || 0));
    if (neuf && !premiere) { if (document.visibilityState === 'visible') toast(`${neuf.nom} : ${apercu(neuf)}`); prevenir(neuf.nom, apercu(neuf)); }
  }
  function ecouter() {
    clearInterval(minuteur);
    minuteur = setInterval(() => { if (document.visibilityState === 'visible') actualiser().catch(() => {}); }, 30000);
    canal?.unsubscribe();
    canal = bd.channel('mes-messages').on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => { actualiser().catch(() => {}); ouverte?.charger().catch(() => {}); }).subscribe();
  }
  const GENRES = { audio: '🎙️ Audio', photo: '📷 Photo', video: '🎬 Vidéo' };
  const apercu = d => d.texte || (GENRES[d.genre] ? traduire(GENRES[d.genre]) : '');
  const rond = (nom, photo) => { const a = el('span', { class: 'commu-av', style: `background:${couleurNom(nom)}`, 'data-brut': '' }, (nom || '?').trim().charAt(0).toUpperCase()); if (photo) bd.storage.from('photos').createSignedUrl(photo, 3600).then(({ data }) => { if (data?.signedUrl) a.append(el('img', { src: data.signedUrl, alt: '' })); }).catch(() => {}); return a; };

  /* ---------- Accueil des messages ---------- */
  function page(code = '') {
    if (code) codeRecu = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    document.querySelectorAll('.pv-page').forEach(p => p.remove());
    const { corps, fermer, ouverte: vivante } = pageCulte('Messages privés', () => { dessinerListe = null; }); corps.parentElement.classList.add('pv-page');
    const attente = () => corps.replaceChildren(...[0, 1, 2].map(() => el('div', { class: 'commu-post squelette' }, el('i'), el('i'), el('i'))));
    const panne = (e, encore) => corps.replaceChildren(el('div', { class: 'commu-vide' }, el('h3', {}, 'Les messages ne répondent pas'), el('p', {}, dire(e)), el('button', { class: 'btn principal', type: 'button', onclick: encore }, 'Réessayer')));
    const demarrer = async () => {
      attente();
      try { if (!await compte()) { bienvenue(); return; } await actualiser(); if (!vivante()) return; dessinerListe = dessiner; dessiner(); if (codeRecu) { const c = codeRecu; codeRecu = ''; demander(c); } } catch (e) { if (vivante()) panne(e, demarrer); }
    };
    function bienvenue() {
      const regles = el('input', { type: 'checkbox' }), zone = el('div', { class: 'cache' });
      regles.onchange = () => { zone.classList.toggle('cache', !regles.checked); if (regles.checked && !zone.childElementCount) boutonGoogle(zone, demarrer); };
      corps.replaceChildren(el('div', { class: 'ct-affiche' }, el('img', { src: 'img/scenes/63.webp', alt: '' }), el('div', {}, el('h3', {}, 'Parle avec tes proches'), el('p', {}, 'Des messages, ta voix, des photos et des vidéos, juste entre vous deux.'))),
        codeRecu ? el('p', { class: 'et-note' }, 'Un ami t\'invite à discuter. Entre, et ta demande lui sera envoyée.') : '',
        el('ul', { class: 'pv-regles' }, el('li', {}, 'Personne ne peut t\'écrire sans ton accord.'), el('li', {}, 'Tu peux bloquer ou signaler à tout moment.'), el('li', {}, 'Ton email n\'est jamais montré.')),
        el('label', { class: 'vd-accord' }, regles, el('span', {}, 'J\'ai 13 ans ou plus, et je serai respectueux avec chacun.')), zone);
    }
    function dessiner() {
      const recues = liste.filter(d => d.statut === 'attente' && !d.a_moi), autres = liste.filter(d => !recues.includes(d));
      corps.replaceChildren(
        el('div', { class: 'co-outils' }, el('button', { class: 'btn principal', type: 'button', onclick: inviter }, 'Inviter un ami'), el('button', { class: 'btn', type: 'button', onclick: () => saisir() }, 'J\'ai un code')),
        recues.length ? el('h3', { class: 'et-titre' }, 'Ils veulent te parler') : '',
        ...recues.map(d => el('div', { class: 'pv-demande' }, rond(d.nom, d.photo), el('b', { 'data-brut': '' }, d.nom), el('div', { class: 'co-outils' },
          el('button', { class: 'btn principal', type: 'button', onclick: () => repondre(d, true) }, 'Accepter'), el('button', { class: 'btn', type: 'button', onclick: () => repondre(d, false) }, 'Refuser'), el('button', { class: 'btn', type: 'button', onclick: () => bloquer(d) }, 'Bloquer')))),
        autres.length ? el('h3', { class: 'et-titre' }, 'Mes discussions') : '',
        ...autres.map(d => el('button', { class: 'pv-ligne', type: 'button', onclick: () => d.statut === 'ok' ? discuter(d) : menu(d) }, rond(d.nom, d.photo),
          el('span', {}, el('b', { 'data-brut': '' }, d.nom), d.statut === 'ok' ? el('small', { 'data-brut': '', dir: 'auto' }, apercu(d) || traduire('Dis-lui bonjour 👋')) : el('small', {}, 'En attente de son accord')),
          el('span', { class: 'pv-droite' }, el('small', {}, d.genre ? ilYa(new Date(d.cree)) : ''), d.non_lus ? el('em', {}, d.non_lus > 9 ? '9+' : String(d.non_lus)) : ''))),
        liste.length ? '' : el('div', { class: 'commu-vide' }, el('h3', {}, 'Commence une discussion'), el('p', {}, 'Envoie ton lien à un ami. Quand il l\'ouvre, tu reçois sa demande ici.')),
        el('p', { class: 'petit' }, 'Les photos, audios et vidéos sont effacés du serveur après 30 jours.'),
        el('button', { class: 'al-stop', type: 'button', onclick: quitter }, 'Quitter les messages privés'));
    }
    async function quitter() {
      if (!confirm(traduire('Quitter les messages privés ? Toutes tes discussions et tes fichiers sont effacés pour toujours.'))) return;
      try { await menage(0); await appel('supprimer_mon_compte'); await sortir(); bd = null; fermer(); toast('Tes messages privés sont effacés.'); } catch (e) { toast(dire(e)); }
    }
    async function repondre(d, oui) { try { await appel('repondre_discussion', { p_id: d.id, p_ok: oui }); await actualiser(); if (oui) discuter(liste.find(x => x.id === d.id) || { ...d, statut: 'ok' }); } catch (e) { toast(dire(e)); } }
    async function demander(code) {
      try { const id = await appel('demander_discussion', { p_code: code }); await actualiser(); const d = liste.find(x => x.id === id); if (d?.statut === 'ok') discuter(d); else toast('Demande envoyée ✓ Tu pourras écrire dès que ton ami accepte.'); } catch (e) { toast(dire(e)); }
    }
    function saisir() {
      const { boite, fermer } = feuilleVideo('J\'ai un code');
      const c = el('input', { class: 'vd-lien', maxlength: '14', autocapitalize: 'characters', autocomplete: 'off', 'aria-label': 'Code de ton ami', placeholder: 'Code de ton ami' });
      boite.append(el('div', { class: 'vd-champ' }, c), el('button', { class: 'btn principal large', type: 'button', onclick: () => { const v = c.value.trim(); if (v.length < 6) { toast('Écris le code de ton ami'); return; } fermer(); demander(v); } }, 'Envoyer ma demande'), el('button', { class: 'al-stop', type: 'button', onclick: fermer }, 'Fermer')); c.focus();
    }
    async function inviter() {
      let code; try { code = await appel('mon_code'); } catch (e) { toast(dire(e)); return; }
      const { boite, fermer } = feuilleVideo('Inviter un ami');
      const vu = el('b', { class: 'pv-code', 'data-brut': '' }, code), lien = () => `${LIEN_APP}#ecrire=${code}`;
      boite.append(el('p', {}, 'Donne ce code seulement à des personnes que tu connais.'), vu,
        el('button', { class: 'btn principal large', type: 'button', onclick: () => partagerTexte(`${traduire('Écris-moi sur Parolia. Touche ce lien :')}\n${lien()}`) }, 'Envoyer mon lien'),
        el('button', { class: 'btn large', type: 'button', onclick: async () => { if (!confirm(traduire('Changer ton code ? L\'ancien ne marchera plus.'))) return; try { code = await appel('mon_code', { p_neuf: true }); vu.textContent = code; toast('Nouveau code ✓'); } catch (e) { toast(dire(e)); } } }, 'Changer mon code'),
        el('button', { class: 'al-stop', type: 'button', onclick: fermer }, 'Fermer'));
    }
    demarrer();
  }

  /* ---------- Bloquer, signaler, effacer ---------- */
  async function bloquer(d) {
    if (!confirm(traduire('Bloquer cette personne ? Elle ne pourra plus t\'écrire et ne sera pas prévenue.'))) return;
    try { await ok(bd.from('blocages').insert({ qui: moi.id, bloque: d.autre })); ouverte?.fermer(); await actualiser(); toast('Personne bloquée'); } catch (e) { toast(dire(e)); }
  }
  function menu(d) {
    const { boite, fermer } = feuilleVideo(d.nom); boite.firstChild.dataset.brut = '';
    boite.append(el('button', { class: 'btn large', type: 'button', onclick: () => { fermer(); bloquer(d); } }, 'Bloquer cette personne'),
      el('button', { class: 'btn large', type: 'button', onclick: async () => { if (!confirm(traduire('Supprimer toute la discussion ? Elle disparaît pour vous deux.'))) return; fermer(); try { await appel('repondre_discussion', { p_id: d.id, p_ok: false }); ouverte?.fermer(); await actualiser(); } catch (e) { toast(dire(e)); } } }, 'Supprimer la discussion'),
      el('p', { class: 'petit' }, 'Pour signaler, touche le message, puis « Signaler ».'), el('button', { class: 'al-stop', type: 'button', onclick: fermer }, 'Fermer'));
  }
  function surMessage(m, charger) {
    const { boite, fermer } = feuilleVideo('Ce message'), mien = m.auteur === moi.id;
    const b = (t, go) => el('button', { class: 'btn large', type: 'button', onclick: () => { fermer(); go(); } }, t);
    if (m.texte) boite.append(b('Copier', () => navigator.clipboard.writeText(m.texte).then(() => toast('Copié ✓'), () => {})));
    if (mien) boite.append(b('Effacer pour nous deux', async () => { try { const f = await appel('effacer_message', { p_id: m.id }); if (f) bd.storage.from('messages').remove([f]).catch(() => {}); await charger(); } catch (e) { toast(dire(e)); } }));
    else boite.append(b('Signaler', () => {
      const s = feuilleVideo('Pourquoi signaler ?');
      s.boite.append(...['Méchant ou insultant', 'Contenu choquant ou sexuel', 'Arnaque ou publicité', 'Danger pour quelqu\'un', 'Autre raison'].map(t => el('button', { class: 'btn large', type: 'button', onclick: async () => { s.fermer(); try { await appel('signaler_message', { p_id: m.id, p_motif: t }); toast('Merci, c\'est signalé 🛡️'); } catch (e) { toast(dire(e)); } } }, t)), el('p', { class: 'petit' }, 'Une copie de ce message est envoyée à l\'équipe Parolia.'));
    }));
    boite.append(el('button', { class: 'al-stop', type: 'button', onclick: fermer }, 'Fermer'));
  }

  /* ---------- Fichiers : gardés sur l'appareil une fois reçus ---------- */
  const cleFichier = f => `./message/${f}`;
  async function garder(f, blob) { try { await (await caches.open(COPIE)).put(cleFichier(f), new Response(blob, { headers: { 'Content-Type': blob.type } })); } catch (e) {} }
  async function fichier(f) {
    const r = await window.caches?.open(COPIE).then(c => c.match(cleFichier(f))).catch(() => null); if (r) return r.blob();
    const { data, error } = await bd.storage.from('messages').download(f);
    if (error) throw new Error(navigator.onLine ? 'absent' : 'reseau');
    garder(f, data); return data;
  }
  async function menage(jours = JOURS) { for (let i = 0; i < 5; i++) { const l = await appel('mes_fichiers', { p_jours: jours }); if (!l.length) return; await ok(bd.storage.from('messages').remove(l)); } }
  function voir(m, nom) {
    PIECES.arreter();
    const zone = el('div', { class: 'pv-voir' }, el('p', {}, 'Chargement…')); let lien = '';
    const { corps } = pageCulte(nom, () => { if (lien) URL.revokeObjectURL(lien); }); corps.append(zone);
    fichier(m.fichier).then(b => { lien = URL.createObjectURL(b); zone.replaceChildren(m.genre === 'photo' ? el('img', { src: lien, alt: '' }) : el('video', { src: lien, controls: '', playsinline: '', autoplay: '' }), m.texte ? el('p', { 'data-brut': '', dir: 'auto' }, m.texte) : ''); },
      e => zone.replaceChildren(el('p', {}, e.message === 'reseau' ? 'Pas de connexion internet.' : 'Ce fichier n\'est plus disponible.')));
  }

  /* ---------- Une discussion ---------- */
  function discuter(d) {
    if (ouverte?.id === d.id) return;
    let fil = [], signature = '', vuAutre = d.vu_autre, tout = false, tic = 0;
    const { corps, fermer, ouverte: vivante } = pageCulte(d.nom, () => { clearInterval(tic); PIECES.arreter(); ouverte = null; actualiser().catch(() => {}); });
    const f = corps.parentElement; f.classList.add('pv-discussion'); f.querySelector('.eg-haut h2').dataset.brut = '';
    f.querySelector('.eg-haut').append(el('button', { class: 'eg-fermer pv-plus', type: 'button', 'aria-label': 'Plus', onclick: () => menu(d) }, '⋯'));
    const bulles = el('div', { class: 'pv-fil', role: 'log', 'aria-label': 'Messages' }); corps.append(bulles);
    const champ = el('textarea', { class: 'pv-champ', id: 'pvTexte', rows: '1', maxlength: '2000', placeholder: 'Ton message', 'aria-label': 'Ton message', dir: 'auto' });
    const fleche = el('button', { class: 'ia-envoyer cache', type: 'submit', 'aria-label': 'Envoyer' }, '➤');
    const micro = el('button', { class: 'ia-envoyer', type: 'button', 'aria-label': 'Message audio', onclick: () => PIECES.enregistrer({ envoi: envoyerFichier, fini: () => charger() }) }, svgIc('i-micro'));
    const ajuster = () => { champ.style.height = 'auto'; champ.style.height = Math.min(130, champ.scrollHeight) + 'px'; const vide = !champ.value.trim(); micro.classList.toggle('cache', !vide); fleche.classList.toggle('cache', vide); };
    champ.addEventListener('input', ajuster);
    champ.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(min-width:860px)').matches) { e.preventDefault(); form.requestSubmit(); } });
    const form = el('form', { class: 'pv-saisie', onsubmit: async e => {
      e.preventDefault(); const t = champ.value.trim(); if (!t || fleche.disabled) return;
      fleche.disabled = true;
      try { await appel('envoyer_message', { p_discussion: d.id, p_texte: t }); champ.value = ''; ajuster(); vibrer(8); await charger(); } catch (x) { toast(dire(x)); }
      fleche.disabled = false;
    } }, el('button', { class: 'pv-joindre', type: 'button', 'aria-label': 'Envoyer une photo ou une vidéo', onclick: joindre }, '+'), champ, micro, fleche);
    f.append(form);

    async function envoyerFichier(x) {
      const nom = `${d.id}/${moi.id}/${crypto.randomUUID()}.${{ 'image/jpeg': 'jpg', 'audio/mpeg': 'mp3', 'video/mp4': 'mp4' }[x.format] || 'webm'}`;
      try {
        await ok(bd.storage.from('messages').upload(nom, x.blob, { contentType: x.format }));
        try { await appel('envoyer_message', { p_discussion: d.id, p_texte: x.texte || '', p_genre: x.genre, p_fichier: nom, p_duree: Math.round(x.duree || 0), p_onde: x.onde || '', p_vignette: x.vignette || '' }); }
        catch (e) { bd.storage.from('messages').remove([nom]).catch(() => {}); throw e; }
        garder(nom, x.blob); return { ok: true };
      } catch (e) { return { ok: false, erreur: 'prive', texte: dire(e) }; }
    }
    function joindre() {
      const { boite, fermer: clore } = feuilleVideo('Envoyer'), message = { envoi: envoyerFichier, fini: () => charger() };
      const choix = (icone, nom, accept, capture) => el('button', { class: 'vd-choix', type: 'button', onclick: () => {
        const c = el('input', { type: 'file', accept, class: 'cache', ...(capture ? { capture } : {}) });
        c.onchange = () => { const x = c.files[0]; c.remove(); if (x) { clore(); preparerPartage(x, message); } }; boite.append(c); c.click();
      } }, svgIc(icone), el('b', {}, nom));
      boite.append(el('div', { class: 'vd-choix-grille' }, choix('i-image', 'Photo de ma galerie', 'image/*'), choix('i-camera', 'Prendre une photo', 'image/*', 'environment'), choix('i-video', 'Vidéo de ma galerie', 'video/*'), choix('i-tel', 'Me filmer', 'video/*', 'user')), el('button', { class: 'al-stop', type: 'button', onclick: clore }, 'Fermer'));
    }
    function bulle(m) {
      const mien = m.auteur === moi.id, h = new Date(m.cree).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
      const lu = mien && vuAutre && new Date(vuAutre) >= new Date(m.cree);
      const dedans = m.genre === 'audio' ? PIECES.lecteurAudio(() => fichier(m.fichier), m.duree, m.onde, '', m.id)
        : m.fichier ? el('button', { class: 'piece-image', type: 'button', 'aria-label': m.genre === 'photo' ? 'Voir la photo' : 'Regarder la vidéo', onclick: () => voir(m, d.nom) }, el('img', { src: m.vignette ? `data:image/jpeg;base64,${m.vignette}` : '', alt: '' }), m.genre === 'video' ? el('span', { class: 'piece-play' }, svgIc('i-play')) : '', m.duree ? el('small', {}, minutes(m.duree)) : '') : '';
      return el('div', { class: `pv-bulle${mien ? ' moi' : ''}` }, dedans, m.texte ? el('p', { 'data-brut': '', dir: 'auto' }, m.texte) : '',
        el('button', { class: 'pv-heure', type: 'button', 'aria-label': 'Options du message', onclick: () => surMessage(m, charger) }, el('span', { 'data-brut': '' }, h), mien ? el('i', { class: lu ? 'lu' : '', title: lu ? 'Vu' : 'Envoyé' }, lu ? '✓✓' : '✓') : '', el('span', { 'aria-hidden': 'true' }, '⋯')));
    }
    function dessiner(enBas) {
      const sig = fil.map(m => m.id).join() + (vuAutre || ''); if (sig === signature) return; signature = sig;
      const zone = corps, bas = enBas || zone.scrollHeight - zone.scrollTop - zone.clientHeight < 120, dela = zone.scrollHeight - zone.scrollTop;
      let jourAvant = ''; const S = [];
      if (!tout && fil.length >= 50) S.push(el('button', { class: 'btn', type: 'button', onclick: async e => { e.currentTarget.disabled = true; await plusVieux().catch(x => toast(dire(x))); } }, 'Messages plus anciens'));
      if (!fil.length) S.push(el('p', { class: 'pv-debut' }, 'Dis-lui bonjour 👋'));
      fil.forEach(m => { const x = new Date(m.cree), j = jourCle(x); if (j !== jourAvant) { jourAvant = j; S.push(el('p', { class: 'pv-jour' }, j === jourCle() ? 'Aujourd\'hui' : x.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' }))); } S.push(bulle(m)); });
      bulles.replaceChildren(...S);
      requestAnimationFrame(() => { zone.scrollTop = bas ? zone.scrollHeight : zone.scrollHeight - dela; });
    }
    const lire = avant => { let q = bd.from('messages').select('id,auteur,genre,texte,fichier,duree,onde,vignette,cree').eq('discussion', d.id).order('cree', { ascending: false }).limit(50); if (avant) q = q.lt('cree', avant); return ok(q).then(l => l.reverse()); };
    async function plusVieux() { const l = await lire(fil[0]?.cree); tout = l.length < 50; fil = [...l, ...fil]; signature = ''; dessiner(); }
    async function charger() {
      const l = await lire(), depuis = l[0]?.cree || ''; if (!vivante()) return;
      if (l.length < 50) tout = true;
      const neuf = l.length && l[l.length - 1].id !== fil[fil.length - 1]?.id;
      fil = [...(l.length < 50 ? [] : fil.filter(m => m.cree < depuis)), ...l];
      const x = liste.find(y => y.id === d.id); if (x) vuAutre = x.vu_autre;
      dessiner(neuf && l[l.length - 1].auteur === moi.id);
      if (neuf && document.visibilityState === 'visible') await appel('vu_discussion', { p_id: d.id });
    }
    ouverte = { id: d.id, charger, fermer };
    charger().catch(e => bulles.replaceChildren(el('p', { class: 'pv-debut' }, dire(e))));
    tic = setInterval(async () => { if (document.visibilityState !== 'visible') return; try { liste = await appel('mes_discussions'); if (!liste.some(y => y.id === d.id)) { fermer(); toast('Cette discussion est terminée.'); return; } await charger(); } catch (e) {} }, 7000);
  }

  /* ---------- Démarrage et départ ---------- */
  const dejaEntre = () => { try { return !!localStorage.getItem('parolia-reseau'); } catch (e) { return false; } };
  async function demarrer() {
    const avant = dispo; await chercher(); if (dispo !== avant && $('#commuCartes')?.childElementCount) cartesCommu();
    if (!dispo || !dejaEntre()) return;
    try { if (await compte()) { await actualiser(); if (etat.pvMenage !== jourCle()) { await menage(); etat.pvMenage = jourCle(); sauver(); } } } catch (e) {}
  }
  setTimeout(demarrer, 5000);
  async function sortir() { try { clearInterval(minuteur); await window.caches?.delete(COPIE); if (dejaEntre()) { await preparer(); await bd.auth.signOut({ scope: 'local' }); localStorage.removeItem('parolia-reseau'); } } catch (e) {} moi = null; liste = []; }
  const carte = () => dispo ? el('button', { class: 'pv-carte', type: 'button', onclick: () => page() }, el('span', { class: 'pv-carte-ic' }, svgIc('i-bulle')), el('span', {}, el('b', {}, 'Messages privés'), el('small', {}, 'Texte, voix, photos et vidéos')), el('em', { class: 'pv-badge cache' }), svgIc('i-chevron')) : '';
  return { page, carte, badge, sortir, chercher, demarrer, menage, actif: () => dispo };
})();
