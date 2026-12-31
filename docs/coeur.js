/* Jeûne et prière, versets par cœur, « Comment tu te sens ? », pierres du souvenir, mon année avec Dieu.
   Tout reste sur l'appareil, sans serveur. */
const COEUR = (() => {
  const JOUR = 864e5;
  const visage = n => el('img', { src: `img/coeur/${n}.webp`, alt: '', loading: 'lazy' });
  const refDe = ([b, c, v, f]) => `${livre(b).name} ${c}:${v}${f ? '-' + f : ''}`;
  const texteDe = async ([b, c, v, f]) => (await chapitreLangue(b, c)).slice(v - 1, f || v).filter(Boolean).join(' ');
  const horsReseau = zone => zone.replaceChildren(el('p', { class: 'ct-vide' }, 'Pas de connexion internet.'));
  // Un verset affiché, avec ses boutons
  function carteVerset(v, extra = []) {
    const texte = el('p', { class: 'ct-verset', 'data-brut': '' }, '…'), z = el('article', { class: 'co-verset' }, texte, el('b', {}, refDe(v)));
    texteDe(v).then(t => {
      texte.textContent = `« ${t} »`;
      z.append(el('div', { class: 'co-outils' },
        VOIX_TEL ? el('button', { class: 'btn', type: 'button', onclick: () => { taireVoix(); dire(t); } }, '🔊 Écouter') : '',
        el('button', { class: 'btn', type: 'button', onclick: () => partagerTexte(texteVerset({ ref: refDe(v), text: t, dans: 1 })) }, '📤 Partager'), ...extra));
    }).catch(() => { texte.removeAttribute('data-brut'); texte.textContent = 'Pas de connexion internet.'; });
    return z;
  }
  const affiche = (image, titre, texte) => el('div', { class: 'ct-affiche' }, el('img', { src: `img/menu/${image}.webp`, alt: '' }), el('div', {}, el('h3', {}, titre), el('p', {}, texte)));

  /* ================= Comment tu te sens ? ================= */
  const HUMEURS = [
    ['triste', 'Triste', [[19, 34, 18], [66, 21, 4]], 'Seigneur, tu vois mes larmes. Reste près de moi et console mon cœur. Je crois que la joie reviendra. Amen.', 'Appelle une personne qui t\'aime et dis-lui comment tu vas.', 1],
    ['peur', 'J\'ai peur', [[23, 41, 10], [19, 56, 4]], 'Seigneur, j\'ai peur, mais tu es avec moi. Tiens ma main et donne-moi du courage. Amen.', 'Respire doucement cinq fois, puis relis le verset à voix haute.', 1],
    ['stress', 'Stressé', [[50, 4, 6, 7], [60, 5, 7]], 'Père, je te donne tout ce qui m\'inquiète. Garde mon cœur et mes pensées dans ta paix. Amen.', 'Écris les trois choses qui te pèsent, puis confie-les à Dieu une par une.'],
    ['colere', 'En colère', [[59, 1, 19, 20], [49, 4, 26]], 'Seigneur, calme ma colère. Aide-moi à parler avec douceur et à pardonner. Amen.', 'Attends dix minutes avant de répondre. Marche un peu si tu peux.'],
    ['seul', 'Seul', [[5, 31, 8], [40, 28, 20]], 'Jésus, je me sens seul, mais tu as promis d\'être avec moi tous les jours. Fais-moi sentir ta présence. Amen.', 'Envoie un message à quelqu\'un aujourd\'hui, même très court.', 1],
    ['fatigue', 'Fatigué', [[40, 11, 28], [23, 40, 31]], 'Jésus, je viens à toi avec ma fatigue. Donne-moi ton repos et renouvelle mes forces. Amen.', 'Pose ton téléphone plus tôt ce soir et repose-toi.'],
    ['coupable', 'Coupable', [[62, 1, 9], [45, 8, 1]], 'Père, pardonne-moi. Merci parce que ta grâce est plus grande que ma faute. Aide-moi à recommencer. Amen.', 'Si tu as blessé quelqu\'un, va lui demander pardon.'],
    ['malade', 'Malade', [[19, 103, 2, 3], [59, 5, 15]], 'Seigneur, tu connais mon corps. Donne-moi la guérison, la patience et de bons soignants. Amen.', 'Prie, et va aussi voir un médecin. Les deux vont ensemble.'],
    ['perdu', 'Perdu', [[20, 3, 5, 6], [59, 1, 5]], 'Seigneur, je ne sais pas quoi choisir. Montre-moi le chemin et donne-moi ta sagesse. Amen.', 'Parle de ton choix à une personne sage avant de décider.'],
    ['merci', 'Reconnaissant', [[19, 118, 24], [52, 5, 18]], 'Merci Seigneur pour ce jour, pour ma vie et pour tout ce que tu fais. Mon cœur est plein de joie. Amen.', 'Dis merci à une personne aujourd\'hui et explique-lui pourquoi.'],
  ];
  function humeur() {
    const { corps, fermer } = pageCulte('Comment tu te sens ?', taireVoix);
    const choix = () => {
      taireVoix();
      corps.replaceChildren(el('p', { class: 'co-intro' }, 'Touche ce que tu ressens. La Bible a une parole pour toi.'),
        el('div', { class: 'co-humeurs' }, HUMEURS.map(h => el('button', { type: 'button', onclick: () => ouvrir(h) }, visage(h[0]), el('b', {}, h[1])))));
      corps.parentElement.scrollTop = 0;
    };
    const ouvrir = ([image, nom, versets, priere, geste, aide]) => {
      vibrer(10); etat.humeurs = [...(etat.humeurs || []), [jourCle(), image]].slice(-400); sauver(); mission('humeur');
      corps.replaceChildren(
        el('div', { class: 'co-tete' }, visage(image), el('div', {}, el('h3', {}, nom), el('button', { class: 'co-lien', type: 'button', onclick: choix }, 'Changer'))),
        ...versets.map(v => carteVerset(v)),
        el('article', { class: 'co-priere' }, el('h3', {}, 'Prie avec ces mots'), el('p', {}, priere),
          el('div', { class: 'co-outils' }, VOIX_TEL ? el('button', { class: 'btn', type: 'button', onclick: () => { taireVoix(); dire(priere); } }, '🔊 Écouter') : '',
            el('button', { class: 'btn principal', type: 'button', onclick: e => { e.currentTarget.disabled = true; noterJour('priere'); faitEtape('prier'); fete(); toast('Amen 🙏'); } }, '🙏 Amen'))),
        el('article', { class: 'co-geste' }, el('h3', {}, 'Un petit pas aujourd\'hui'), el('p', {}, geste)),
        aide ? el('p', { class: 'co-aide' }, 'Si tu as envie de te faire du mal, ou si tu es en danger, ne reste pas seul. Parle maintenant à un adulte de confiance, ou appelle les secours de ton pays.') : '',
        el('button', { class: 'btn large', type: 'button', onclick: () => { fermer(); allerVue('mediter'); setTimeout(() => $('#priereTexte')?.scrollIntoView({ block: 'center' }), 300); } }, 'Écrire ma prière'));
      corps.parentElement.scrollTop = 0;
    };
    choix();
  }

  /* ================= Jeûne et prière ================= */
  // [id, image, nom, explication, durées en heures, adulte]
  const JEUNES = [
    ['ecran', 'telephone', 'Sans écran', 'Pas de réseaux sociaux ni de vidéos. Ce temps est pour Dieu.', [3, 6, 12, 24]],
    ['sucre', 'bonbon', 'Sans sucreries', 'Ni bonbons ni boissons sucrées, et tu manges normalement.', [24, 72, 168]],
    ['repas', 'assiette', 'Sauter un repas', 'Le temps du repas devient un temps de prière. Bois de l\'eau.', [5], 1],
    ['jour', 'soleil', 'Jusqu\'au soir', 'Tu manges de nouveau au coucher du soleil. Bois de l\'eau.', [12], 1],
    ['daniel', 'raisin', 'Jeûne de Daniel', 'Des fruits, des légumes et de l\'eau, comme Daniel.', [240, 504], 1],
  ];
  const VERSETS_JEUNE = [[29, 2, 12], [40, 6, 17, 18], [40, 4, 4], [23, 58, 6], [15, 8, 23], [44, 13, 2, 3], [19, 42, 1], [59, 4, 8]];
  const dureeTexte = h => h < 48 ? `${h} heures` : `${h / 24} jours`;
  const leJeune = id => JEUNES.find(j => j[0] === id) || JEUNES[0];
  const resteTexte = ms => { const m = Math.max(0, Math.ceil(ms / 6e4)), j = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return j ? `${j} j ${h} h` : h ? `${h} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
  function jeune() {
    let tic;
    const { corps, ouverte } = pageCulte('Jeûne et prière', () => { clearInterval(tic); taireVoix(); });
    const faits = () => etat.jeunesFaits || [];
    const dessiner = () => { clearInterval(tic); etat.jeune ? enCours() : accueil(); corps.parentElement.scrollTop = 0; };
    const accueil = () => {
      corps.replaceChildren(affiche('jeune', 'Mets Dieu en premier', 'Laisse quelque chose un moment pour lui parler davantage.'),
        carteVerset(VERSETS_JEUNE[0]), el('h3', {}, 'Choisis ton jeûne'),
        el('div', { class: 'co-jeunes' }, JEUNES.map(j => el('button', { type: 'button', onclick: () => preparer(j) }, visage(j[1]), el('span', {}, el('b', {}, j[2]), el('small', {}, j[3]), j[5] ? el('em', {}, 'Adultes en bonne santé') : el('em', { class: 'tous' }, 'Pour tous les âges'))))),
        faits().length ? el('h3', {}, 'Mes jeûnes terminés') : '',
        ...faits().slice(-10).reverse().map(f => el('div', { class: 'ct-carte' }, el('b', {}, leJeune(f.id)[2]), el('small', {}, dureeTexte(f.h)), el('small', {}, dateCulte(f.t)), f.sujet ? el('span', { 'data-brut': '' }, f.sujet) : '')));
    };
    const preparer = j => {
      let h = j[4][0];
      const sujet = el('input', { class: 'r-champ', maxlength: 120, placeholder: 'Ma famille, mes études, une décision…' });
      const accord = el('input', { type: 'checkbox' });
      const durees = el('div', { class: 'lec-durees' });
      const boutons = () => durees.replaceChildren(...j[4].map(x => el('button', { type: 'button', class: x === h ? 'on' : '', onclick: () => { h = x; boutons(); } }, dureeTexte(x))));
      boutons();
      const f = el('div', { class: 'al-feuille', onclick: e => { if (e.target === f) f.remove(); } }, el('div', { class: 'al-feuille-boite co-feuille' },
        el('div', { class: 'co-tete' }, visage(j[1]), el('div', {}, el('h3', {}, j[2]), el('p', {}, j[3]))),
        el('b', {}, 'Combien de temps ?'), durees, el('label', { class: 'eg-champ' }, 'Pour quoi veux-tu prier ?', sujet),
        j[5] ? el('p', { class: 'co-aide' }, 'Ne fais pas ce jeûne si tu as moins de 18 ans, si tu es enceinte ou malade, si tu prends un traitement, ou si la nourriture est une souffrance pour toi. Demande d\'abord à un médecin. Arrête tout de suite si tu te sens mal.') : '',
        j[5] ? el('label', { class: 'co-accord' }, accord, el('span', {}, 'J\'ai 18 ans ou plus et je suis en bonne santé')) : '',
        el('button', { class: 'btn principal large', type: 'button', onclick: () => {
          if (j[5] && !accord.checked) { toast('Coche d\'abord la case, ou choisis un jeûne pour tous les âges.'); return; }
          etat.jeune = { id: j[0], h, debut: Date.now(), fin: Date.now() + h * 36e5, sujet: sujet.value.trim(), pri: 0 };
          sauver(); f.remove(); vibrer(20); toast('Ton jeûne commence. Que Dieu te fortifie 🙏'); dessiner();
        } }, 'Commencer'), el('button', { class: 'al-stop', type: 'button', onclick: () => f.remove() }, 'Annuler')));
      document.body.append(f);
    };
    const enCours = () => {
      const x = etat.jeune, j = leJeune(x.id), n = Math.floor((Date.now() - x.debut) / (x.h * 36e5) * VERSETS_JEUNE.length);
      const reste = el('b', { 'data-brut': '' }), anneau = el('div', { class: 'co-anneau' }, visage(j[1]), reste, el('small', {}, 'encore'));
      const maj = () => {
        if (!ouverte()) { clearInterval(tic); return; }
        const r = x.fin - Date.now(); if (r <= 0) { finir(); return; }
        reste.textContent = resteTexte(r); anneau.style.setProperty('--p', Math.min(1, (Date.now() - x.debut) / (x.h * 36e5)));
      };
      const compte = k => k === 1 ? '1 prière pendant ce jeûne' : `${k} prières pendant ce jeûne`;
      const nb = el('small', {}, compte(x.pri || 0));
      corps.replaceChildren(anneau, el('h3', { class: 'co-centre' }, j[2]), x.sujet ? el('p', { class: 'co-sujet', 'data-brut': '' }, x.sujet) : '',
        el('button', { class: 'btn principal large', type: 'button', onclick: () => { x.pri = (x.pri || 0) + 1; sauver(); nb.textContent = compte(x.pri); noterJour('priere'); faitEtape('prier'); vibrer(20); toast('Dieu entend ta prière 🙏'); } }, '🙏 Je viens de prier'), el('div', { class: 'co-centre' }, nb),
        carteVerset(VERSETS_JEUNE[(Math.max(0, n) + 1) % VERSETS_JEUNE.length]),
        el('p', { class: 'ct-vide' }, j[5] ? 'Bois de l\'eau souvent. Si tu te sens mal, mange et repose-toi : Dieu regarde ton cœur.' : 'Quand l\'envie revient, dis une phrase à Dieu.'),
        el('button', { class: 'btn large', type: 'button', onclick: () => { if (confirm('Arrêter ton jeûne maintenant ? Dieu regarde ton cœur, pas les heures.')) { etat.jeune = null; sauver(); dessiner(); } } }, 'Arrêter maintenant'));
      maj(); tic = setInterval(maj, 5000);
    };
    const finir = () => {
      clearInterval(tic); const x = etat.jeune, j = leJeune(x.id);
      etat.jeunesFaits = [...faits(), { id: x.id, h: x.h, t: x.fin, sujet: x.sujet }].slice(-60); etat.jeune = null; sauver(); fete(); vibrer([60, 40, 90]);
      corps.replaceChildren(affiche('jeune', 'Ton jeûne est terminé', 'Merci Seigneur pour ce temps avec toi.'), carteVerset([19, 34, 8]),
        j[5] ? el('p', { class: 'co-aide' }, 'Reprends doucement : un peu d\'eau, une soupe ou un fruit, puis un petit repas.') : '',
        el('button', { class: 'btn principal large', type: 'button', onclick: dessiner }, 'Continuer'));
    };
    dessiner();
  }

  /* ================= Versets par cœur ================= */
  // Révisions de plus en plus espacées : 1, 3, 7, 14, 30, 90 jours
  const PAUSES = [1, 3, 7, 14, 30, 90];
  const A_APPRENDRE = [[43, 3, 16], [19, 23, 1], [50, 4, 13], [20, 3, 5], [6, 1, 9], [45, 8, 28], [40, 11, 28], [23, 41, 10], [19, 119, 105], [24, 29, 11], [52, 5, 16, 18], [43, 14, 6]];
  const appris = () => (etat.coeur = etat.coeur || {});
  const cleDe = v => v.filter(Boolean).join('.');
  // Écritures sans espaces (chinois, japonais, thaï…) : on coupe par petits groupes de signes
  const motsDe = t => { const m = t.trim().split(/\s+/).filter(Boolean); return m.length > 2 ? m : t.match(/.{1,3}/gu) || m; };
  const lettresDe = m => sansAccent(m).replace(/[^\p{L}\p{N}]/gu, '');
  function parCoeur() {
    const { corps, ouverte } = pageCulte('Versets par cœur', taireVoix);
    const accueil = () => {
      taireVoix();
      const L = Object.values(appris()), dus = L.filter(x => x.du <= Date.now()), favoris = etat.favoris.map(f => numRef(f.ref)).filter(Boolean);
      const neufs = [...favoris, ...A_APPRENDRE].filter((v, i, t) => !appris()[cleDe(v)] && t.findIndex(o => cleDe(o) === cleDe(v)) === i).slice(0, 16);
      const ligne = (v, x) => el('button', { class: 'co-ligne', type: 'button', onclick: () => apprendre(v) }, el('span', { class: 'co-pousse', style: `--n:${x ? x.niv : 0}` }), el('b', {}, refDe(v)),
        el('small', {}, !x ? 'Nouveau' : x.du <= Date.now() ? 'À revoir' : `Dans ${Math.max(1, Math.ceil((x.du - Date.now()) / JOUR))} j`));
      corps.replaceChildren(affiche('parcoeur', 'Garde la Parole dans ton cœur', 'Quatre petites étapes par verset, puis Parolia te le fait revoir au bon moment.'),
        el('div', { class: 'co-chiffres' }, el('div', {}, el('b', {}, L.length), el('small', {}, 'appris')), el('div', {}, el('b', {}, dus.length), el('small', {}, 'à revoir')), el('div', {}, el('b', {}, L.filter(x => x.niv >= 4).length), el('small', {}, 'bien ancrés'))),
        dus.length ? el('h3', {}, 'À revoir aujourd\'hui') : '', ...dus.map(x => ligne(x.v, x)),
        neufs.length ? el('h3', {}, 'Apprendre un nouveau verset') : '', el('div', { class: 'co-lignes' }, neufs.map(v => ligne(v))),
        L.length > dus.length ? el('h3', {}, 'Déjà appris') : '', el('div', { class: 'co-lignes' }, L.filter(x => x.du > Date.now()).map(x => ligne(x.v, x))));
      corps.parentElement.scrollTop = 0;
    };
    const apprendre = async v => {
      let t; try { t = await texteDe(v); } catch (e) {} if (!ouverte()) return; if (!t) { horsReseau(corps); return; }
      const mots = motsDe(t), deja = appris()[cleDe(v)], lien = mots.length > 2 && /\s/.test(t.trim()) ? ' ' : '';
      let etape = deja ? 2 : 0, aide = 0;
      const suite = () => { etape++; poser(); };
      const cadre = (titre, texte, ...reste) => {
        corps.replaceChildren(el('div', { class: 'enf-points' }, [0, 1, 2, 3].map(k => el('i', { class: k < etape ? 'fait' : k === etape ? 'ici' : '' }))),
          el('h3', { class: 'co-centre' }, titre), el('p', { class: 'enf-ref' }, refDe(v)), texte, ...reste);
        corps.parentElement.scrollTop = 0;
      };
      const phrase = enfants => el('p', { class: 'co-phrase', 'data-brut': '' }, enfants.flatMap(m => [m, lien]));
      const poser = () => {
        taireVoix();
        if (etape === 0) return cadre('Lis-le trois fois à voix haute', phrase(mots), VOIX_TEL ? el('button', { class: 'btn large', type: 'button', onclick: () => { taireVoix(); dire(t); } }, '🔊 Écouter') : '', el('button', { class: 'btn principal large', type: 'button', onclick: suite }, 'C\'est fait'));
        if (etape === 1) return trous();
        if (etape === 2) return initiales();
        reciter();
      };
      const trous = () => {
        const nb = Math.min(5, Math.max(2, Math.round(mots.length / 4))), cand = melanger(mots.map((m, i) => i).filter(i => lettresDe(mots[i]).length > (lien ? 3 : 0) || mots.length < 6)).slice(0, nb).sort((a, b) => a - b);
        if (!cand.length) return suite();
        let k = 0; const vides = new Map(cand.map(i => [i, el('span', { class: 'co-trou' }, '\u00a0')]));
        const cartes = el('div', { class: 'enf-mots', 'data-brut': '' }, melanger([...cand]).map(i => { const b = el('button', { type: 'button', onclick: () => {
          if (mots[i] !== mots[cand[k]]) { aide++; sonQuiz('faux'); b.classList.remove('non'); void b.offsetWidth; b.classList.add('non'); return; }
          const s = vides.get(cand[k]); s.textContent = mots[i]; s.classList.add('plein'); b.disabled = true; b.classList.add('pris'); sonQuiz('bon'); k++;
          vides.get(cand[k])?.classList.add('la'); if (k === cand.length) setTimeout(() => ouverte() && suite(), 900);
        } }, mots[i]); return b; }));
        vides.get(cand[0]).classList.add('la');
        cadre('Remets les mots qui manquent', phrase(mots.map((m, i) => vides.get(i) || m)), cartes);
      };
      const initiales = () => {
        const cache = m => { const c = [...m], i = c.findIndex(x => /[\p{L}\p{N}]/u.test(x)); return i < 0 ? m : c.map((x, k) => k <= i || !/[\p{L}\p{N}\p{M}]/u.test(x) ? x : '·').join(''); };
        cadre('Dis-le avec la première lettre', phrase(mots.map(m => { const b = el('button', { type: 'button', class: 'co-mot', onclick: () => { if (b.textContent !== m) { aide++; b.textContent = m; b.classList.add('vu'); } } }, cache(m)); return b; })),
          el('p', { class: 'ct-vide' }, 'Touche un mot si tu ne le trouves pas.'), el('button', { class: 'btn principal large', type: 'button', onclick: suite }, 'J\'y arrive'));
      };
      const reciter = () => {
        const R = window.SpeechRecognition || window.webkitSpeechRecognition, zone = el('div', { class: 'co-recite' }), champ = phrase(mots); champ.classList.add('flou');
        champ.onclick = () => { if (champ.classList.contains('flou')) { aide++; champ.classList.remove('flou'); } };
        const juger = dit => {
          const dits = dit.split(/\s+/).map(lettresDe).filter(Boolean); let bons = 0, ou = 0;
          champ.replaceChildren(...mots.flatMap(m => { const c = lettresDe(m), k = c ? dits.indexOf(c, ou) : -1, ok = !c || (k >= 0 && k - ou < 7); if (ok) { bons++; if (c) ou = k + 1; } return [el('span', { class: ok ? 'co-bon' : 'co-rate' }, m), lien]; }));
          champ.classList.remove('flou'); const p = Math.round(bons / mots.length * 100);
          zone.replaceChildren(el('b', { class: 'co-note' }, `${p} %`), el('p', {}, p >= 90 ? 'Magnifique, tu le connais !' : p >= 60 ? 'Très bien, encore un petit effort.' : 'Continue, ça vient.'), ...fins());
          if (p >= 90) fete();
        };
        const micro = lien && (R || PONT) ? el('button', { class: 'btn principal large', type: 'button', onclick: async () => {
          taireVoix(); micro.disabled = true; micro.textContent = 'Je t\'écoute…'; vibrer(15);
          let dit = '';
          try {
            dit = PONT ? (await PONT.dicter()).texte : await new Promise((ok, ko) => { const r = new R(); let s = ''; r.lang = locale(); r.continuous = false; r.interimResults = true; r.onresult = e => { s = [...e.results].map(x => x[0].transcript).join(' '); }; r.onerror = e => ko(e); r.onend = () => ok(s); r.start(); });
          } catch (e) {}
          if (!ouverte()) return; micro.disabled = false; micro.textContent = '🎤 Réciter';
          if (dit) juger(dit); else toast('Je n\'ai rien entendu. Réessaie, ou touche « Je le sais ».');
        } }, '🎤 Réciter') : '';
        const fins = () => [el('div', { class: 'co-outils' }, el('button', { class: 'btn', type: 'button', onclick: () => noter(false) }, 'Pas encore'), el('button', { class: 'btn principal', type: 'button', onclick: () => noter(true) }, 'Je le sais'))];
        zone.append(...fins()); cadre('Récite-le sans regarder', champ, el('p', { class: 'ct-vide' }, 'Touche le texte flou pour vérifier.'), micro, zone);
      };
      const noter = su => {
        const niv = su ? Math.min(PAUSES.length, (deja ? deja.niv : 0) + (aide > 4 && deja ? 0 : 1)) : 0, dans = PAUSES[Math.max(0, niv - 1)];
        // On revoit le matin du jour prévu, pas à la minute près
        const d = new Date(); d.setHours(4, 0, 0, 0); appris()[cleDe(v)] = { v, niv, t: deja ? deja.t : Date.now(), du: d.getTime() + dans * JOUR };
        sauver(); noterJour('coeur'); if (su) fete(); toast(su ? `Bravo ! On le revoit dans ${dans} j` : 'On le revoit demain. Tu vas y arriver 💪'); accueil();
      };
      poser();
    };
    accueil();
  }
  const aRevoir = () => Object.values(etat.coeur || {}).filter(x => x.du <= Date.now()).length;

  /* ================= Pierres du souvenir (Josué 4) ================= */
  function mur(liste, montrer) {
    // Un tas de pierres : large en bas, étroit en haut ; la plus récente brille au sommet
    const nb = liste.length, rangs = []; let reste = nb, large = 1;
    while (reste > 0) { rangs.push(Math.min(large, reste)); reste -= large; if (large < 6) large++; }
    // le rang incomplet (le dernier calculé) se met au-dessus des autres, pour que le tas tienne debout
    if (rangs.length > 1 && rangs[rangs.length - 1] < rangs[rangs.length - 2]) rangs.sort((a, b) => a - b);
    let k = nb - 1;
    return el('div', { class: 'co-pierres', style: 'background-image:url(img/scenes/04.webp)' }, nb ? rangs.map(n => el('div', {}, Array.from({ length: n }, () => {
      const p = liste[k--], g = (p.d % 97) / 97;
      return el('button', { type: 'button', class: 'co-pierre' + (p === liste[nb - 1] ? ' neuve' : ''), 'aria-label': 'Voir cette prière', style: `--r:${(g * 8 - 4).toFixed(1)}deg;--l:${(62 + g * 16).toFixed(0)}%;border-radius:${46 + g * 10}% ${54 - g * 8}% ${40 + g * 9}% ${44 + g * 6}%/${56 - g * 9}% ${60 - g * 6}% ${38 + g * 6}% ${42 + g * 8}%`, onclick: () => montrer(p) });
    }))) : el('p', {}, 'Ta première pierre t\'attend'));
  }
  function pierres() {
    const { corps, ouverte } = pageCulte('Pierres du souvenir', taireVoix);
    const accueil = () => {
      const toutes = etat.prieres || [], ok = toutes.filter(p => p.ex).sort((a, b) => (a.exd || a.d) - (b.exd || b.d)), attente = toutes.filter(p => !p.ex && p.t);
      const champ = el('textarea', { class: 'r-champ', rows: 2, maxlength: 400, placeholder: 'Un sujet de prière…' });
      corps.replaceChildren(mur(ok, voir), el('p', { class: 'co-centre' }, ok.length ? ok.length === 1 ? '1 prière exaucée' : `${ok.length} prières exaucées` : 'Chaque prière exaucée devient une pierre, pour ne jamais oublier ce que Dieu a fait.'),
        carteVerset([6, 4, 6, 7]),
        attente.length ? el('button', { class: 'btn principal large', type: 'button', onclick: () => prier(melanger([...attente])) }, `🙏 Prier pour mes sujets (${attente.length})`) : '',
        el('h3', {}, 'Ajouter un sujet'), champ, el('button', { class: 'btn large', type: 'button', onclick: () => {
          const t = champ.value.trim(); if (!t) { champ.focus(); return; }
          etat.prieres = [...toutes, { t, d: Date.now(), ex: false }]; sauver(); mission('carnet'); toast('Sujet gardé 🙏'); accueil();
        } }, 'Garder ce sujet'),
        attente.length ? el('h3', {}, 'Mes sujets') : '',
        ...attente.slice().reverse().map(p => el('div', { class: 'ct-carte' }, el('b', { 'data-brut': '' }, p.t), el('small', {}, dateCulte(p.d)), p.n ? el('small', {}, `Tu as prié ${p.n} fois`) : '', el('div', { class: 'co-outils' }, el('button', { class: 'btn', type: 'button', onclick: () => exaucer(p) }, 'Dieu a répondu')))));
    };
    const exaucer = p => {
      const champ = el('textarea', { class: 'r-champ', rows: 3, maxlength: 400, placeholder: 'Raconte en quelques mots (si tu veux)' });
      const f = el('div', { class: 'al-feuille', onclick: e => { if (e.target === f) f.remove(); } }, el('div', { class: 'al-feuille-boite co-feuille' }, el('h3', {}, 'Comment Dieu a répondu ?'), el('p', { 'data-brut': '' }, p.t), champ,
        el('button', { class: 'btn principal large', type: 'button', onclick: () => { p.ex = true; p.exd = Date.now(); p.rep = champ.value.trim(); sauver(); f.remove(); fete(); vibrer([60, 40, 90]); toast('Gloire à Dieu ! 🙌'); if (ouverte()) { accueil(); corps.parentElement.scrollTop = 0; } } }, 'Poser ma pierre'), el('button', { class: 'al-stop', type: 'button', onclick: () => f.remove() }, 'Annuler')));
      document.body.append(f);
    };
    const voir = p => {
      const f = el('div', { class: 'al-feuille', onclick: e => { if (e.target === f) f.remove(); } }, el('div', { class: 'al-feuille-boite co-feuille' }, el('h3', { 'data-brut': '' }, p.t || '…'), p.rep ? el('p', { 'data-brut': '' }, p.rep) : '', el('p', { class: 'ct-date' }, dateCulte(p.exd || p.d)),
        p.t ? el('button', { class: 'btn large', type: 'button', onclick: () => partagerTexte(`Dieu a répondu à ma prière !\n${p.t}${p.rep ? '\n' + p.rep : ''}\n${LIEN_APP}`) }, '📤 Partager mon témoignage') : '', el('button', { class: 'al-stop', type: 'button', onclick: () => f.remove() }, 'Fermer')));
      document.body.append(f);
    };
    const prier = file => {
      let i = 0;
      const poser = () => {
        if (!ouverte()) return;
        if (i >= file.length) { noterJour('priere'); faitEtape('prier'); fete(); toast('Amen 🙏'); accueil(); return; }
        const p = file[i];
        corps.replaceChildren(el('div', { class: 'enf-points' }, file.slice(0, 12).map((_, k) => el('i', { class: k < i ? 'fait' : k === i ? 'ici' : '' }))),
          el('p', { class: 'co-phrase', 'data-brut': '' }, p.t), el('p', { class: 'ct-vide' }, 'Parle à Dieu de ce sujet, avec tes mots.'),
          el('button', { class: 'btn principal large', type: 'button', onclick: () => { p.n = (p.n || 0) + 1; sauver(); vibrer(12); i++; poser(); } }, '🙏 J\'ai prié'),
          el('button', { class: 'btn large', type: 'button', onclick: accueil }, 'Arrêter'));
        corps.parentElement.scrollTop = 0;
      };
      poser();
    };
    accueil();
  }

  /* ================= Mon année avec Dieu ================= */
  const anneeVue = () => { const d = new Date(); return d.getMonth() === 0 && d.getDate() <= 20 ? d.getFullYear() - 1 : d.getFullYear(); };
  const saison = () => { const d = new Date(); return (d.getMonth() === 11 && d.getDate() >= 15) || (d.getMonth() === 0 && d.getDate() <= 20); };
  function bilan(an) {
    const dans = t => new Date(t).getFullYear() === an, jours = l => (l || []).filter(j => j.startsWith(an + '-')).length;
    const chap = Object.entries(etat.chapDate || {}).filter(([, t]) => dans(t)), parLivre = {};
    chap.forEach(([k]) => { const b = k.split(':')[0]; parLivre[b] = (parLivre[b] || 0) + 1; });
    const prefere = Object.entries(parLivre).sort((a, b) => b[1] - a[1])[0], P = (etat.prieres || []);
    return { an, livre: prefere ? livre(+prefere[0]).name : '', lignes: [
      [new Set([...(etat.lus || []), ...(etat.joursLec || [])].filter(j => j.startsWith(an + '-'))).size, 'jours avec la Bible', 'jour avec la Bible'], [chap.length, 'chapitres lus', 'chapitre lu'],
      [jours(etat.joursAct?.priere), 'jours de prière', 'jour de prière'], [P.filter(p => p.ex && dans(p.exd || p.d)).length, 'prières exaucées', 'prière exaucée'],
      [Object.values(etat.coeur || {}).filter(x => dans(x.t)).length, 'versets appris', 'verset appris'], [jours(etat.joursAct?.quiz), 'jours de quiz', 'jour de quiz']].filter(x => x[0] > 0) };
  }
  async function imageAnnee(b) {
    const W = 1080, H = 1920, c = el('canvas', { width: W, height: H }), x = c.getContext('2d');
    await document.fonts.ready;
    try { const im = await chargerImage('img/scenes/01.webp'), e = Math.max(W / im.width, H / im.height); x.drawImage(im, (W - im.width * e) / 2, (H - im.height * e) / 2, im.width * e, im.height * e); } catch (e) {}
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(12,14,40,.3)'); g.addColorStop(.5, 'rgba(14,20,66,.6)'); g.addColorStop(1, 'rgba(10,14,50,.88)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.textAlign = 'center'; const ecrire = (t, y, taille, police, couleur) => { x.font = `${police.replace('@', taille + 'px')}`; while (x.measureText(t).width > W - 120 && taille > 24) { taille -= 4; x.font = police.replace('@', taille + 'px'); } x.fillStyle = couleur; x.fillText(t, W / 2, y); };
    const T = '700 @ "Playfair Display", Georgia, serif', S = '600 @ Jakarta, system-ui, sans-serif';
    ecrire(traduire('Mon année avec Dieu'), 250, 84, T, '#fff'); ecrire(String(b.an), 390, 130, T, '#ffd27a');
    const L = b.lignes.slice(0, 5), pas = Math.min(230, 1050 / Math.max(1, L.length));
    L.forEach(([n, t, un], i) => { const y = 580 + i * pas; ecrire(String(n), y, 110, T, '#ffd27a'); ecrire(traduire(n === 1 ? un : t), y + 62, 42, S, '#fff'); });
    if (b.livre) ecrire(`${traduire('Mon livre préféré')} : ${traduire(b.livre)}`, 1690, 46, S, '#fff');
    ecrire('Parolia', 1800, 60, T, '#fff');
    return c;
  }
  async function annee() {
    const b = bilan(anneeVue()), { corps, ouverte } = pageCulte('Mon année avec Dieu');
    corps.append(el('p', { class: 'ct-vide' }, 'Je prépare ton image…'));
    const c = await imageAnnee(b); if (!ouverte()) return;
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .9)), nom = `mon_annee_avec_dieu_${b.an}.jpg`;
    c.className = 'co-annee-image'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Mon année avec Dieu');
    corps.replaceChildren(c, el('div', { class: 'co-outils' },
      el('button', { class: 'btn principal', type: 'button', onclick: async () => { const f = new File([blob], nom, { type: 'image/jpeg' }); if (!await partagerFichier(f, `${traduire('Mon année avec Dieu')} ${b.an} · ${LIEN_APP}`)) telecharger(blob, nom, 'Image enregistrée'); } }, '📤 Partager'),
      el('button', { class: 'btn', type: 'button', onclick: () => telecharger(blob, nom, 'Image enregistrée') }, '⬇️ Enregistrer')));
  }
  // Rappels de l'accueil : jeûne en cours, versets à revoir, bilan de fin d'année
  function accueil() {
    const z = $('#rappelsCoeur'); if (!z) return;
    const carte = (image, titre, texte, go) => el('button', { class: 'co-rappel', type: 'button', onclick: go }, el('img', { src: image, alt: '' }), el('span', {}, el('b', {}, titre), el('small', {}, texte)), svgIc('i-chevron'));
    const n = aRevoir(), x = etat.jeune, b = saison() && bilan(anneeVue()), g = AGENDA.prochain();
    z.replaceChildren(...[
      x && carte('img/menu/jeune.webp', x.fin > Date.now() ? 'Ton jeûne continue' : 'Ton jeûne est terminé', leJeune(x.id)[2], jeune),
      g && carte('img/menu/agenda.webp', g.titre, g.texte, () => AGENDA.page(g.cle)),
      n && carte('img/menu/parcoeur.webp', 'Tes versets par cœur', n > 1 ? `${n} versets à revoir` : '1 verset à revoir', parCoeur),
      b && b.lignes.length && carte('img/scenes/01.webp', 'Mon année avec Dieu', 'Ton bilan en image, à partager', annee),
    ].filter(Boolean));
  }
  return { humeur, jeune, parCoeur, pierres, annee, accueil, refDe };
})();
