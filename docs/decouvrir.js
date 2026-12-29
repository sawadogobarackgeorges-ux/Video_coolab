/* Mettre en avant : « À la une » à l'accueil, une fonction à découvrir par jour,
   et l'onglet « Découvrir » avec toutes les fonctions. Le suivi reste sur l'appareil. */
const DECOUVRIR = (() => {
  const S = n => `img/scenes/${n}.webp`, M = n => `img/menu/${n}.webp`;
  const vue = n => () => { document.querySelectorAll('.eg-page').forEach(p => p.remove()); allerVue(n); };
  // [id, image, titre, ce que ça t'apporte, ouvrir] ; l'ordre est celui des propositions du jour
  const GROUPES = [
    ['Lire et comprendre la Bible', [
      ['etude', S('05'), 'Découvrir la Bible', 'Lis 3, 7 ou 15 minutes, selon ton temps', () => pageDecouvrir()],
      ['chapitre', S('44'), 'Comprendre un chapitre', 'La carte, l\'époque et les mots difficiles', () => ETUDE.comprendre(44, 13)],
      ['gens', M('apercu-gens'), 'Personnages et thèmes', 'Vois qui est relié à qui', () => SAVOIR.personnages()],
      ['verifier', S('60'), 'Vérifier un verset', 'Vu sur internet ? Regarde s\'il est vraiment dans la Bible', () => OUTILS.verifier()],
      ['mots', M('apercu-mots'), 'Hébreu et grec', 'Chaque mot de la Bible, avec son sens', () => SAVOIR.motAMot(43, 3, 16)],
      ['frise', S('02'), 'L\'histoire de la Bible', 'Les époques, du début à la fin', () => ETUDE.frise()],
      ['groupe', S('64'), 'Étudier en groupe', 'Des questions prêtes et vos notes', () => SAVOIR.groupe(43, 3)],
      ['preche', M('preche'), 'Préparer une prédication', 'Un plan à partir d\'un verset, à changer avec tes mots', () => PRECHE.page()],
      ['plans', M('plans'), 'Plans', 'Lire jour après jour', vue('plans')]]],
    ['Prier et parler à Dieu', [
      ['humeur', M('humeur'), 'Comment tu te sens ?', 'Choisis ton émotion, reçois un verset', () => COEUR.humeur()],
      ['priere', M('priere'), 'Prières', 'Par thème, et une prière chaque jour', () => PRIERES.page()],
      ['calme', M('calme'), 'Temps calme', '5, 15 ou 30 minutes avec Dieu', () => tempsCalme()],
      ['mediter', M('mediter'), 'Méditer', 'Sons, louange et carnet de prière', vue('mediter')],
      ['alarmes', M('alarmes'), 'Alarmes de prière', 'Choisis tes heures pour prier', () => { vue('mediter')(); noter('alarmes'); setTimeout(() => $('#carteAlarmes')?.scrollIntoView({ behavior: 'smooth' }), 150); }],
      ['merci', S('29'), 'Journal de gratitude', 'Un merci, un verset', () => OUTILS.gratitude()],
      ['jeune', M('jeune'), 'Jeûne et prière', 'Un temps mis à part pour Dieu', () => COEUR.jeune()],
      ['pierres', M('pierres'), 'Pierres du souvenir', 'Garde tes prières exaucées', () => COEUR.pierres()]]],
    ['Regarder, jouer, apprendre', [
      ['histoires', M('histoires'), 'Histoires de la Bible', 'À regarder et à écouter', vue('histoires')],
      ['enfants', M('enfants'), 'Espace enfants', 'Histoires, jeux et prières', () => espaceEnfants()],
      ['coeur', M('parcoeur'), 'Versets par cœur', 'Quatre petites étapes pour retenir', () => COEUR.parCoeur()],
      ['quiz', M('quiz-2'), 'Quiz', 'Teste tes connaissances', vue('quiz')]]],
    ['Avec les autres', [
      ['ensemble', M('ensemble'), 'Prier ensemble', 'Parlez et priez à plusieurs, en direct', () => ensemble('prier')],
      ['eglises', M('eglises'), 'Églises près de moi', 'Sur la carte, avec le chemin', () => eglises()],
      ['photo', S('19'), 'Un verset sur ta photo', 'Une belle image à envoyer', () => studioPhoto(versetDuJour())],
      ['qr', S('40'), 'Partager par QR code', 'Ton ami vise le carré et lit le verset', () => { const v = versetDuJour(); OUTILS.qr({ ref: v.ref, text: v.text }); }],
      ['commu', S('46'), 'Communauté', 'Prières, vidéos et défis', vue('commu')]]],
    ['Garder et retrouver', [
      ['agenda', M('agenda'), 'Mon agenda', 'Cultes, prières et jeûnes, avec un rappel', () => AGENDA.page()],
      ['culte', M('culte'), 'Notes de culte', 'Écris ou dicte, Parolia fait le résumé', () => notesCulte()],
      ['ia', S('20'), 'Parolia IA', 'Pose toutes tes questions', vue('ia')],
      ['favoris', M('favoris-2'), 'Mes favoris', 'Versets, notes et surlignages', vue('favoris')],
      ['export', S('63'), 'Exporter mes notes', 'Une copie rien que pour toi', () => { noter('export'); ETUDE.exporter(); }]]]];
  const TOUT = GROUPES.flatMap(g => g[1]), de = id => TOUT.find(x => x[0] === id);
  const UNE = ['etude', 'histoires', 'humeur', 'ensemble', 'verifier', 'enfants'];
  const ORDRE = ['agenda', 'gens', 'chapitre', 'humeur', 'verifier', 'culte', 'photo', 'histoires', 'ensemble', 'mots', 'coeur', 'alarmes', 'etude', 'merci', 'eglises', 'groupe', 'preche', 'enfants', 'frise', 'calme', 'mediter', 'qr', 'pierres', 'jeune', 'ia', 'priere', 'plans', 'quiz', 'commu', 'export', 'favoris'];
  const pageDecouvrir = () => ETUDE.accueilBible().click();

  /* Ce que la personne a déjà essayé */
  const connu = () => etat.connu = etat.connu || {};
  function noter(id) { if (!id || connu()[id]) return; connu()[id] = jourCle(); sauver(); }
  const TITRES = { 'Mon agenda': 'agenda', 'Préparer une prédication': 'preche', 'Prières': 'priere', 'Comment tu te sens ?': 'humeur', 'Jeûne et prière': 'jeune', 'Versets par cœur': 'coeur', 'Pierres du souvenir': 'pierres', 'Notes de culte': 'culte', 'L\'histoire de la Bible': 'frise', 'Découvrir la Bible': 'etude', 'Exporter mes notes': 'export', 'Vérifier un verset': 'verifier', 'Partager par QR code': 'qr', 'Journal de gratitude': 'merci', 'Personnages et thèmes': 'gens', 'Pour ton groupe': 'groupe' };
  const suivre = (f, id) => function (...a) { try { noter(typeof id === 'function' ? id(...a) : id); } catch (e) {} return f.apply(this, a); };
  pageCulte = suivre(pageCulte, t => TITRES[t] || (/^Comprendre /.test(t) ? 'chapitre' : /^(Grec|Hébreu) : /.test(t) ? 'mots' : ''));
  allerVue = suivre(allerVue, n => ['mediter', 'plans', 'histoires', 'quiz', 'commu', 'ia', 'favoris'].includes(n) ? n : '');
  priereDuJour = suivre(priereDuJour, 'priere'); tempsCalme = suivre(tempsCalme, 'calme'); studioPhoto = suivre(studioPhoto, 'photo');
  espaceEnfants = suivre(espaceEnfants, 'enfants'); eglises = suivre(eglises, 'eglises'); ensemble = suivre(ensemble, p => p === 'prier' ? 'ensemble' : '');
  // Avant ce suivi : on devine avec ce qui est déjà gardé
  function deviner() {
    if (etat.connu) return; connu();
    const plein = x => x && (Array.isArray(x) ? x.length : typeof x === 'object' ? Object.keys(x).length : true);
    Object.entries({ humeur: etat.humeurs, coeur: etat.coeur, jeune: etat.jeune, culte: etat.cultes, merci: etat.merci, alarmes: etat.alarmes, enfants: etat.enfants, favoris: etat.favoris, groupe: etat.fiches }).forEach(([k, x]) => { if (plein(x)) connu()[k] = 'avant'; });
  }

  /* Une fonction jamais essayée, une par jour */
  function duJour(suivante) {
    const d = etat.deco = etat.deco || { j: '', id: '', vus: {} };
    const libres = ORDRE.filter(id => !connu()[id]); if (!libres.length) return null;
    if (suivante || d.j !== jourCle() || !libres.includes(d.id)) {
      const reste = libres.filter(id => id !== d.id), choix = reste.length ? reste : libres;
      d.id = choix.reduce((a, b) => (d.vus[b] || 0) < (d.vus[a] || 0) ? b : a);
      d.vus[d.id] = (d.vus[d.id] || 0) + 1; d.j = jourCle(); sauver();
    }
    return de(d.id);
  }
  // Partie longtemps ? On le dit gentiment, sans compter les jours
  let absent = false;
  function visite() {
    const avant = etat.passage; if (avant === jourCle()) return;
    absent = !!avant && (Date.now() - new Date(avant + 'T12:00').getTime()) > 7 * 864e5; etat.passage = jourCle(); sauver();
  }

  function accueil() {
    const z = $('#aLaUne'); if (!z) return; deviner(); visite();
    const x = duJour(), N = TOUT.length, n = TOUT.filter(t => connu()[t[0]]).length;
    const ouvrir = t => () => { vibrer(8); t[4](); };
    z.replaceChildren(
      el('div', { class: 'du-tete' }, el('h3', {}, 'À la une'), el('button', { type: 'button', onclick: () => allerVue('menu') }, 'Tout voir ›')),
      x ? el('article', { class: 'du-carte' }, el('img', { src: x[1], alt: '' }), el('div', {},
        el('p', { class: 'du-mot' }, absent ? 'Content de te revoir ! Essaie ceci' : 'Tu connais ?'), el('h3', {}, x[2]), el('p', {}, x[3]),
        el('div', { class: 'du-actions' }, el('button', { class: 'btn principal', type: 'button', onclick: ouvrir(x) }, 'Essayer'), el('button', { class: 'du-plus-tard', type: 'button', onclick: () => { duJour(true); accueil(); } }, 'Une autre idée')))) : '',
      el('div', { class: 'du-rang' }, UNE.map(de).filter(t => !x || t[0] !== x[0]).slice(0, 5).map(t => el('button', { class: 'du-une', type: 'button', onclick: ouvrir(t) }, el('img', { src: t[1], alt: '', loading: 'lazy' }), el('b', {}, t[2])))));
    z.dataset.n = `${n}/${N}`;
  }
  // Le compteur, puis un bloc par famille de fonctions
  function groupes() {
    deviner(); const N = TOUT.length, n = TOUT.filter(t => connu()[t[0]]).length;
    return [el('div', { class: 'du-compte' }, el('p', {}, n === N ? 'Tu as tout essayé, bravo !' : `Fonctions essayées : ${n} sur ${N}`), el('div', {}, el('i', { style: `width:${n / N * 100}%` }))),
      ...GROUPES.map(([titre, L]) => el('section', { class: 'du-groupe' }, el('h3', {}, titre), el('div', { class: 'et-rang' }, L.map(([id, img, t, d, go]) => el('button', { class: 'et-carte', type: 'button', onclick: () => { vibrer(8); go(); } },
        el('img', { src: img, alt: '', loading: 'lazy' }), el('span', {}, connu()[id] ? '' : el('em', { class: 'du-neuf' }, 'À essayer'), el('b', {}, t), el('small', {}, d)))))))];
  }
  // Une fois fini, l'accueil montre la suite
  const retour = afficherAccueil; afficherAccueil = function (...a) { const r = retour.apply(this, a); try { accueil(); } catch (e) { console.error(e); } return r; };
  return { accueil, groupes, noter, liste: TOUT };
})();
