/* Mon agenda : cultes, prières, jeûnes, réunions… avec répétition et rappel.
   Tout reste sur l'appareil : rien n'est envoyé, et l'agenda du téléphone n'est jamais lu. */
const AGENDA = (() => {
  const tous = () => etat.agenda = etat.agenda || [];
  // id : [icône, nom, couleur, bouton utile ce jour-là, ce qu'il ouvre]
  const TYPES = {
    culte: ['⛪', 'Culte', '#2f6bff', 'Prendre des notes', () => notesCulte()],
    priere: ['🙏', 'Prière', '#8a4dff', 'Commencer à prier', () => tempsCalme()],
    jeune: ['🌿', 'Jeûne', '#16915a', 'Ouvrir « Jeûne et prière »', () => COEUR.jeune()],
    groupe: ['👥', 'Réunion', '#d9730d', 'Prier ensemble', () => ensemble('prier')],
    etude: ['📖', 'Étude biblique', '#0a8f9c', 'Découvrir la Bible', () => ETUDE.accueilBible().click()],
    fete: ['🎂', 'Anniversaire', '#d6336c', '', null],
    autre: ['📌', 'Autre', '#5b6785', '', null]
  };
  const REP = [['', 'Une seule fois'], ['s', 'Chaque semaine'], ['m', 'Chaque mois'], ['a', 'Chaque année']];
  const RAP = [[-1, 'Sans rappel'], [0, 'À l\'heure'], [30, '30 minutes avant'], [60, '1 heure avant'], [1440, 'La veille']];
  const type = e => TYPES[e.type] || TYPES.autre, nom = e => e.titre || traduire(type(e)[1]);
  const jour = cle => { const [a, m, j] = cle.split('-').map(Number); return new Date(a, m - 1, j); };
  const plus = (cle, n) => { const d = jour(cle); d.setDate(d.getDate() + n); return jourCle(d); };
  const heure = h => h.replace(':', ' h ');
  const grandJour = cle => cle === jourCle() ? 'Aujourd\'hui' : cle === plus(jourCle(), 1) ? 'Demain' : jour(cle).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });

  function tombe(e, cle) {
    if (cle === e.j) return true;
    if (!e.rep || cle < e.j) return false;
    if (e.rep === 's') return jour(cle).getDay() === jour(e.j).getDay();
    if (e.rep === 'm') return cle.slice(8) === e.j.slice(8);
    return cle.slice(5) === e.j.slice(5);
  }
  const duJour = cle => tous().filter(e => tombe(e, cle)).sort((a, b) => (a.h || '').localeCompare(b.h || ''));
  function aVenir(jours, max) {
    const L = [], auj = jourCle(), d = new Date(), h = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    for (let i = 0; i < jours && L.length < max; i++) { const c = plus(auj, i); duJour(c).forEach(e => { if (i || !e.h || e.h >= h) L.push({ e, c }); }); }
    return L.slice(0, max);
  }

  /* Rappels : un événement sans heure prévient à 8 h */
  function quand(e, cle) { const d = jour(cle), [h, m] = (e.h || '08:00').split(':').map(Number); d.setHours(h, m, 0, 0); if (e.rap === 1440) d.setDate(d.getDate() - 1); else d.setMinutes(d.getMinutes() - e.rap); return d; }
  function rappels(jours = 60) {
    const L = [], hier = plus(jourCle(), -1);
    for (let i = 0; i <= jours; i++) { const c = plus(hier, i); duJour(c).forEach(e => { if (e.rap >= 0) L.push({ e, c, d: quand(e, c) }); }); }
    return L;
  }
  const texteRappel = ({ e, c }) => ({ titre: `${type(e)[0]} ${nom(e)}`, corps: [traduire(grandJourPour(e, c)), e.h && heure(e.h), e.lieu].filter(Boolean).join(' · ') });
  // Le jour écrit dans la notification doit être juste le jour où elle s'affiche
  const grandJourPour = (e, c) => e.rap === 1440 ? 'Demain' : jourCle(quand(e, c)) === c ? 'Aujourd\'hui' : 'Demain';
  function natifs(maint) { return rappels().filter(x => x.d > maint).slice(0, 120).map(x => { const t = texteRappel(x); return { titre: t.titre, corps: t.corps || traduire('Ouvre Parolia'), quand: x.d }; }); }
  function verifier() {
    if (NATIF || !tous().length) return; // dans l'application, le téléphone s'en charge
    const m = Date.now(), faits = etat.agFaits = etat.agFaits || {};
    for (const x of rappels(3)) {
      const ecart = m - x.d, cle = `${x.c} ${x.e.id}`;
      if (ecart < 0 || ecart > 5 * 6e4 || faits[cle]) continue;
      Object.keys(faits).forEach(k => { if (k.slice(0, 10) < plus(jourCle(), -2)) delete faits[k]; });
      faits[cle] = 1; sauver();
      const t = texteRappel(x); toast(`${t.titre} · ${t.corps}`, 9000); vibrer([200, 100, 200]); prevenir(t.titre, t.corps);
    }
  }
  setInterval(verifier, 20000);

  /* La page : le mois, le jour touché, puis la suite */
  function page(cle = jourCle()) {
    const { corps } = pageCulte('Mon agenda');
    let choisi = cle, mois = jour(cle); mois.setDate(1);
    const ligne = (e, c, avecJour) => el('button', { class: 'ag-ligne', type: 'button', style: `--ag:${type(e)[2]}`, onclick: () => fiche(e, c, dessiner) },
      el('i', { 'aria-hidden': 'true' }, type(e)[0]), el('span', {}, avecJour ? el('small', {}, grandJour(c)) : '', el('b', { 'data-brut': '' }, nom(e)),
        el('small', { 'data-brut': '' }, [e.h && heure(e.h), e.lieu].filter(Boolean).join(' · ') || traduire('Toute la journée'))), e.rep ? el('em', { title: REP.find(r => r[0] === e.rep)[1] }, '↻') : '');
    const changer = n => { mois = new Date(mois.getFullYear(), mois.getMonth() + n, 1); const a = jourCle(); choisi = a.slice(0, 7) === jourCle(mois).slice(0, 7) ? a : jourCle(mois); dessiner(); };
    function dessiner() {
      const debut = new Date(mois), auj = jourCle(); debut.setDate(1 - (mois.getDay() + 6) % 7);
      const N = Math.ceil(((mois.getDay() + 6) % 7 + new Date(mois.getFullYear(), mois.getMonth() + 1, 0).getDate()) / 7) * 7;
      const cases = Array.from({ length: N }, (_, i) => { const d = new Date(debut); d.setDate(debut.getDate() + i); return d; });
      const L = duJour(choisi), suite = aVenir(60, 6).filter(x => x.c !== choisi);
      corps.replaceChildren(
        tous().length ? '' : el('div', { class: 'ct-affiche' }, el('img', { src: 'img/menu/agenda.webp', alt: '' }), el('div', {}, el('h3', {}, 'Un temps pour tout'), el('p', {}, 'Note tes cultes, tes prières et tes jeûnes. Parolia te les rappelle.'))),
        el('section', { class: 'ag-mois' },
          el('div', { class: 'ag-tete' }, el('button', { type: 'button', 'aria-label': 'Mois précédent', onclick: () => changer(-1) }, '‹'), el('h3', { 'data-brut': '', 'aria-live': 'polite' }, mois.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })), el('button', { type: 'button', 'aria-label': 'Mois suivant', onclick: () => changer(1) }, '›')),
          el('div', { class: 'ag-grille' }, cases.slice(0, 7).map(d => el('small', { 'data-brut': '' }, d.toLocaleDateString(locale(), { weekday: 'narrow' }))),
            cases.map(d => { const c = jourCle(d), E = duJour(c); return el('button', { type: 'button', class: (d.getMonth() === mois.getMonth() ? '' : 'loin ') + (c === auj ? 'auj ' : '') + (c === choisi ? 'on' : ''), 'aria-pressed': String(c === choisi), 'aria-label': d.toLocaleDateString(locale(), { day: 'numeric', month: 'long' }) + (E.length ? ' : ' + E.map(nom).join(', ') : ''),
              onclick: () => { choisi = c; if (d.getMonth() !== mois.getMonth()) mois = new Date(d.getFullYear(), d.getMonth(), 1); dessiner(); } }, el('b', { 'data-brut': '' }, String(d.getDate())), el('span', {}, E.slice(0, 3).map(e => el('i', { style: `background:${type(e)[2]}` })))); }))),
        el('h3', { class: 'et-titre ag-jour' }, grandJour(choisi)),
        ...L.map(e => ligne(e, choisi)), L.length ? '' : el('p', { class: 'petit' }, 'Rien de prévu ce jour-là.'),
        el('button', { class: 'btn principal large', type: 'button', onclick: () => formulaire(null, choisi, c => { choisi = c; mois = jour(c); mois.setDate(1); dessiner(); }) }, 'Ajouter'),
        suite.length ? el('h3', { class: 'et-titre' }, 'À venir') : '', ...suite.map(x => ligne(x.e, x.c, true)),
        el('p', { class: 'petit' }, 'Ton agenda reste sur ton appareil. Personne d\'autre ne le voit.'));
    }
    dessiner();
  }

  function formulaire(e, cle, apres) {
    const x = e || { type: 'culte', titre: '', j: cle, h: '10:00', rep: '', rap: 60, lieu: '', note: '' }; let t = x.type;
    const { corps, fermer } = pageCulte(e ? 'Modifier' : 'Ajouter à mon agenda');
    const choix = (L, v) => el('select', { class: 'r-champ' }, L.map(([k, n]) => el('option', { value: k, ...(k === v ? { selected: '' } : {}) }, n)));
    const champ = (o) => el('input', { class: 'vd-lien', ...o });
    const titre = champ({ maxlength: '80', id: 'agTitre', placeholder: 'Culte du dimanche, veillée de prière…' }), date = champ({ type: 'date', id: 'agDate' }), h = champ({ type: 'time', id: 'agHeure' }), lieu = champ({ maxlength: '120', placeholder: 'Nom de l\'église, adresse…' });
    const rep = choix(REP, x.rep), rap = choix(RAP, x.rap), note = el('textarea', { class: 'zone-priere', rows: '3', maxlength: '600' });
    titre.value = x.titre; date.value = x.j; h.value = x.h; lieu.value = x.lieu; note.value = x.note;
    const types = el('div', { class: 'ag-types', role: 'group', 'aria-label': 'Quel moment ?' }, Object.entries(TYPES).map(([id, T]) => el('button', { type: 'button', class: id === t ? 'on' : '', 'aria-pressed': String(id === t), style: `--ag:${T[2]}`, onclick: ev => {
      t = id; types.querySelectorAll('button').forEach(b => { const on = b === ev.currentTarget; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      if (!e && id === 'fete') { rep.value = 'a'; h.value = ''; } } }, el('i', { 'aria-hidden': 'true' }, T[0]), el('span', {}, T[1]))));
    const lab = (n, c) => el('label', {}, n, c);
    corps.replaceChildren(types, el('div', { class: 'pc-form' }, lab('Titre', titre),
      el('div', { class: 'pc-deux' }, lab('Jour', date), lab('Heure', h)), el('p', { class: 'petit' }, 'Laisse l\'heure vide pour toute la journée : le rappel arrive à 8 h.'),
      el('div', { class: 'pc-deux' }, lab('Répéter', rep), lab('Me prévenir', rap)), lab('Lieu', lieu), lab('Note', note),
      el('button', { class: 'btn principal large', type: 'button', onclick: async () => {
        if (!/^\d{4}-\d\d-\d\d$/.test(date.value)) { toast('Choisis un jour'); date.focus(); return; }
        const n = { type: t, titre: titre.value.trim(), j: date.value, h: h.value, rep: rep.value, rap: +rap.value, lieu: lieu.value.trim(), note: note.value.trim() };
        if (e) Object.assign(e, n); else tous().push({ id: 'g' + Date.now().toString(36), ...n });
        sauver(); fermer(); apres(n.j); vibrer(12); toast('C\'est dans ton agenda ✓'); COEUR.accueil();
        if (n.rap >= 0) await autoriser();
      } }, 'Enregistrer')));
  }
  async function autoriser() {
    if (NATIF) { if (await permissionNatif()) await demanderHeureExacte(); else toast('Autorise les notifications de Parolia dans les réglages du téléphone'); planifierNatifBientot(); } else if ('Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch (er) {} }
  }

  function fiche(e, cle, apres) {
    const { corps, fermer } = pageCulte(type(e)[1], apres), T = type(e);
    const info = (n, v, brut) => v ? el('p', { class: 'ag-info' }, el('small', {}, n), el('span', brut ? { 'data-brut': '', dir: 'auto' } : {}, v)) : '';
    const dessiner = () => corps.replaceChildren(
      el('div', { class: 'ag-grand', style: `--ag:${type(e)[2]}` }, el('i', { 'aria-hidden': 'true' }, type(e)[0]), el('h3', { 'data-brut': '', dir: 'auto' }, nom(e)), el('p', {}, el('span', {}, grandJour(cle)), e.h ? el('span', { 'data-brut': '' }, ' · ' + heure(e.h)) : '')),
      T[3] && cle === jourCle() ? el('button', { class: 'btn principal large', type: 'button', onclick: () => T[4]() }, T[3]) : '',
      info('Lieu', e.lieu, true), info('Note', e.note, true), info('Répéter', (REP.find(r => r[0] === e.rep) || REP[0])[1]), info('Me prévenir', (RAP.find(r => r[0] === e.rap) || RAP[0])[1]),
      NATIF || e.rap < 0 ? '' : el('p', { class: 'et-note' }, 'Sur le site, le rappel arrive seulement si Parolia est ouverte. Pour être prévenu à coup sûr, ajoute-le à Google Agenda.'),
      el('div', { class: 'co-outils' },
        el('button', { class: 'btn', type: 'button', onclick: () => formulaire(e, cle, c => { if (!tombe(e, cle)) cle = c; dessiner(); }) }, '✏️ Modifier'),
        el('button', { class: 'btn', type: 'button', onclick: () => partagerTexte([`${type(e)[0]} ${nom(e)}`, jour(cle).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' }) + (e.h ? ' · ' + heure(e.h) : ''), e.lieu && '📍 ' + e.lieu, e.note, LIEN_APP].filter(Boolean).join('\n')) }, '📤 Inviter'),
        el('a', { class: 'btn', target: '_blank', rel: 'noopener', href: lienGoogle(e, cle) }, '📅 Google Agenda'),
        el('button', { class: 'btn', type: 'button', onclick: () => { if (!confirm(traduire(e.rep ? 'Supprimer cet événement et toutes ses répétitions ?' : 'Supprimer cet événement ?'))) return; etat.agenda = tous().filter(y => y !== e); sauver(); fermer(); COEUR.accueil(); toast('Supprimé de ton agenda'); } }, '🗑️ Supprimer')));
    dessiner();
  }
  function lienGoogle(e, cle) {
    const court = c => c.replace(/-/g, ''), d = jour(cle); if (e.h) d.setHours(...e.h.split(':').map(Number));
    const dates = e.h ? fmtIcs(d) + '/' + fmtIcs(new Date(d.getTime() + 36e5)) : court(cle) + '/' + court(plus(cle, 1));
    const q = { action: 'TEMPLATE', text: nom(e), dates, ...(e.note ? { details: e.note } : {}), ...(e.lieu ? { location: e.lieu } : {}), ...(e.rep ? { recur: 'RRULE:FREQ=' + { s: 'WEEKLY', m: 'MONTHLY', a: 'YEARLY' }[e.rep] } : {}) };
    return 'https://calendar.google.com/calendar/render?' + Object.entries(q).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  }
  // Sur l'accueil : seulement s'il y a quelque chose aujourd'hui ou demain
  function prochain() { const x = aVenir(2, 1)[0]; return x && { titre: grandJour(x.c), texte: [x.e.h && heure(x.e.h), nom(x.e)].filter(Boolean).join(' · '), cle: x.c }; }
  return { page, natifs, prochain, verifier };
})();
