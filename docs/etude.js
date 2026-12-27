/* Étudier la Bible : carte et époque du chapitre, récits parallèles, mots expliqués,
   lecture selon le temps, mode calme, lecture facile, minuterie audio, export des notes.
   Données : data/lieux.json (OpenBible.info, CC BY) et data/etude.json (écrites pour Parolia, versets à l'appui). */
const ETUDE = (() => {
  const donnees = {};
  const charger = nom => donnees[nom] = donnees[nom] || fetch(`data/${nom}.json?v=5.72`).then(r => { if (!r.ok) throw new Error('reseau'); return r.json(); }).catch(e => { delete donnees[nom]; throw e; });
  const refTexte = ([b, c, v, f]) => `${livre(b).name} ${c}:${v}${f > v ? '-' + f : ''}`;
  const allerRef = ([b, c, v]) => { document.querySelectorAll('.eg-page,.al-feuille').forEach(x => x.remove()); ouvrirRef({ dataset: { b, c, v } }); };
  const vignette = (img, titre, sous, clic) => el('button', { class: 'et-carte', type: 'button', onclick: clic }, el('img', { src: img, alt: '', loading: 'lazy' }), el('span', {}, el('b', {}, titre), el('small', {}, sous)));
  const affiche = (img, titre, texte) => el('div', { class: 'ct-affiche' }, el('img', { src: img, alt: '' }), el('div', {}, el('h3', {}, titre), el('p', {}, texte)));

  /* ================= Les époques ================= */
  // Dates habituelles, arrondies. Les spécialistes ne sont pas tous d'accord pour les plus anciennes.
  const EPOQUES = [
    ['01', 'Les commencements', 'Avant l\'histoire écrite', 'La création, Noé, la tour de Babel', [1, 1]],
    ['18', 'Les patriarches', 'Vers 2000 à 1700 avant Jésus-Christ', 'Abraham, Isaac, Jacob, Joseph', [1, 12]],
    ['02', 'La sortie d\'Égypte', 'Entre 1450 et 1250 avant Jésus-Christ', 'Moïse, Aaron, Miriam', [2, 1]],
    ['06', 'Le pays promis et les juges', 'Entre 1400 et 1050 avant Jésus-Christ', 'Josué, Débora, Gédéon, Ruth, Samuel', [6, 1]],
    ['19', 'Le royaume de David et de Salomon', 'Vers 1050 à 930 avant Jésus-Christ', 'Saül, David, Salomon', [9, 9]],
    ['35', 'Deux royaumes', 'Vers 930 à 722 avant Jésus-Christ', 'Élie, Élisée, Amos, Osée, Ésaïe', [11, 12]],
    ['25', 'Juda reste seul', '722 à 586 avant Jésus-Christ', 'Ézéchias, Josias, Jérémie', [12, 18]],
    ['27', 'L\'exil à Babylone', '586 à 538 avant Jésus-Christ', 'Daniel, Ézéchiel', [27, 1]],
    ['15', 'Le retour à Jérusalem', '538 à 430 avant Jésus-Christ', 'Zorobabel, Esther, Esdras, Néhémie', [15, 1]],
    ['33', 'La vie de Jésus', 'Vers 5 avant à 30 après Jésus-Christ', 'Jésus, Marie, Jean-Baptiste, les douze', [42, 2]],
    ['64', 'Les premiers chrétiens', 'Vers 30 à 70 après Jésus-Christ', 'Pierre, Étienne, Paul, Lydie', [44, 1]],
    ['66', 'La fin du premier siècle', 'Vers 70 à 100 après Jésus-Christ', 'Jean et les sept Églises', [66, 1]]
  ];
  // [époque, remarque] ; vide quand la date du récit est vraiment inconnue
  function epoque(b, c) {
    const plusieurs = 'Ce livre rassemble des textes de plusieurs époques.', discute = 'La date de ce livre est discutée.';
    if (b === 1) return c < 12 ? [0] : [1];
    if (b < 6) return [2];
    if (b < 9) return [3];
    if (b === 9) return c < 9 ? [3] : [4];
    if (b === 10) return [4];
    if (b === 11) return c < 12 ? [4] : [5];
    if (b === 12) return c < 18 ? [5] : [6];
    if (b === 13) return c < 10 ? null : [4];
    if (b === 14) return c < 10 ? [4] : c < 29 ? [5] : [6];
    if (b < 18) return [8];
    if (b === 18) return null;
    if (b === 19 || b === 20) return [4, plusieurs];
    if (b < 23) return [4, discute];
    if (b === 23) return c < 40 ? [5] : [7, 'Ces chapitres parlent au peuple en exil. La date où ils ont été écrits est discutée.'];
    if (b === 24) return [6];
    if (b < 28) return [7];
    if (b === 28 || b === 30 || b === 33) return [5];
    if (b === 32) return [5, 'Jonas a vécu à cette époque. La date du livre est discutée.'];
    if (b === 29) return null;
    if (b === 31) return [7, discute];
    if (b < 37) return [6];
    if (b < 40) return [8];
    if (b < 44) return [9];
    if (b < 62) return [10, b === 61 ? discute : ''];
    if (b === 65) return [10, discute];
    return [11, b === 66 ? '' : discute];
  }
  function frise(ici, remarque) {
    const { corps } = pageCulte('L\'histoire de la Bible');
    corps.append(affiche('img/scenes/21.webp', 'Du début à la fin', 'Touche une époque pour aller la lire.'));
    if (remarque) corps.append(el('p', { class: 'et-note' }, remarque));
    const z = el('div', { class: 'et-frise' });
    EPOQUES.forEach(([img, nom, dates, gens, [b, c]], i) => z.append(el('button', { class: 'et-ep' + (i === ici ? ' ici' : ''), type: 'button', onclick: () => allerRef([b, c, 0]) },
      el('img', { src: `img/scenes/${img}.webp`, alt: '', loading: 'lazy' }),
      el('span', {}, i === ici ? el('em', {}, 'Tu lis ici') : '', el('b', {}, nom), el('i', {}, dates), el('small', {}, gens)))));
    corps.append(z, el('p', { class: 'petit' }, 'Les dates sont arrondies. Pour les époques les plus anciennes, les spécialistes ne sont pas tous d\'accord.'));
    if (ici != null) setTimeout(() => z.children[ici].scrollIntoView({ block: 'center', behavior: 'smooth' }), 350);
  }

  /* ================= La carte du chapitre ================= */
  const fichier = (balise, attrs) => new Promise((ok, non) => { const e = Object.assign(document.createElement(balise), attrs); e.onload = ok; e.onerror = () => { e.remove(); non(new Error('reseau')); }; document.head.append(e); });
  const chargerPlan = async () => { if (!window.L) await Promise.all([fichier('link', { rel: 'stylesheet', href: 'lib/leaflet/leaflet.css?v=1.9.4' }), fichier('script', { src: 'lib/leaflet/leaflet.js?v=1.9.4' })]); };
  async function carte(b, c) {
    const { corps, ouverte } = pageCulte(`Carte : ${livre(b).name} ${c}`);
    const zone = el('div', { class: 'eg-carte et-plan' }), liste = el('div', { class: 'et-lieux' });
    corps.append(zone, el('p', { class: 'petit' }, 'Touche un lieu pour le voir sur la carte et lire son verset.'), liste, el('p', { class: 'petit' }, 'Lieux : OpenBible.info (CC BY).'));
    let D; try { D = await charger('lieux'); } catch (e) { liste.append(el('p', {}, 'La carte a besoin d\'internet la première fois.')); zone.remove(); return; }
    const lieux = (D.c[`${b}:${c}`] || []).map(([i, v]) => ({ nom: D.l[i][0], lat: D.l[i][2], lon: D.l[i][3], sur: D.l[i][4], v }));
    let plan = null; const reperes = [];
    const choisir = i => {
      [...liste.children].forEach((x, k) => x.classList.toggle('on', k === i));
      if (plan) { plan.setView([lieux[i].lat, lieux[i].lon], Math.max(plan.getZoom(), 8)); reperes[i].openPopup(); zone.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    };
    lieux.forEach((x, i) => liste.append(el('div', { class: 'et-lieu' },
      el('button', { type: 'button', onclick: () => choisir(i) }, el('i', {}, String(i + 1)), el('span', {}, el('b', { 'data-brut': '' }, x.nom), x.sur ? '' : el('small', {}, 'Lieu supposé'))),
      el('button', { class: 'et-verset', type: 'button', onclick: () => allerRef([b, c, x.v]) }, `Verset ${x.v}`))));
    try { await chargerPlan(); } catch (e) { zone.replaceChildren(el('p', { class: 'et-sans' }, 'La carte s\'affichera quand tu auras internet.')); return; }
    if (!ouverte()) return;
    plan = L.map(zone, { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 13, attribution: '© OpenStreetMap' }).addTo(plan);
    lieux.forEach((x, i) => reperes.push(L.marker([x.lat, x.lon], { icon: L.divIcon({ className: 'et-repere' + (x.sur ? '' : ' flou'), html: `<b>${i + 1}</b>`, iconSize: [30, 30] }), title: x.nom })
      .addTo(plan).bindPopup(el('b', { 'data-brut': '' }, x.nom)).on('click', () => [...liste.children].forEach((y, k) => y.classList.toggle('on', k === i)))));
    plan.fitBounds(L.latLngBounds(lieux.map(x => [x.lat, x.lon])), { padding: [34, 34], maxZoom: 8 });
  }

  /* ================= Récits parallèles ================= */
  const dansChapitre = (P, b, c) => P.filter(p => p.slice(1).some(r => r[0] === b && r[1] === c));
  async function parallele(p) {
    const { corps, ouverte } = pageCulte('Récits côte à côte');
    const refs = p.slice(1), cols = el('div', { class: 'et-cols', style: `--n:${refs.length}` });
    corps.classList.add('large'); corps.append(el('h3', { class: 'et-titre' }, p[0]), cols);
    const textes = await Promise.all(refs.map(([b, c]) => chapitreLangue(b, c).catch(() => null)));
    if (!ouverte()) return;
    refs.forEach((r, k) => {
      const [b, , v, f] = r, col = el('article', { class: 'et-col' }, el('button', { class: 'et-col-haut', type: 'button', onclick: () => allerRef(r) }, el('img', { src: `img/scenes/${String(b).padStart(2, '0')}.webp`, alt: '' }), el('b', {}, refTexte(r))));
      if (!textes[k]) col.append(el('p', {}, 'Ce livre n\'est pas encore gardé sur ton appareil.'));
      else col.append(el('p', { class: 'et-texte', 'data-brut': '', dir: 'auto' }, textes[k].slice(v - 1, f).flatMap((t, i) => t ? [el('sup', {}, String(v + i)), t + ' '] : [])));
      cols.append(col);
    });
    if (refs.length > 1) corps.append(el('p', { class: 'petit et-glisse' }, 'Glisse sur le côté pour voir les autres récits.'));
  }
  const ligneRecit = p => el('button', { class: 'et-ligne', type: 'button', onclick: () => parallele(p) }, el('b', {}, p[0]), el('small', { 'data-brut': '' }, p.slice(1).map(refTexte).join(' · ')));
  async function recits(b, c) {
    let D; try { D = await charger('etude'); } catch (e) { toast('Connecte-toi à internet une première fois'); return; }
    const choix = b ? dansChapitre(D.p, b, c) : D.p;
    if (choix.length === 1) { parallele(choix[0]); return; }
    const { corps } = pageCulte('Récits côte à côte');
    corps.append(affiche('img/scenes/24.webp', 'Le même récit, plusieurs témoins', 'Compare les Évangiles, ou les livres de Samuel, des Rois et des Chroniques.'), el('div', { class: 'et-lignes' }, choix.map(ligneRecit)));
  }

  /* ================= Mots à comprendre ================= */
  async function mots(b, c) {
    let D; try { D = await charger('etude'); } catch (e) { toast('Connecte-toi à internet une première fois'); return; }
    const L = b ? D.mc[`${b}:${c}`] || [] : D.m.map((m, i) => [i]).sort((x, y) => D.m[x[0]][0].localeCompare(D.m[y[0]][0]));
    const { corps } = pageCulte('Mots à comprendre');
    corps.append(affiche('img/menu/parcoeur.webp', b ? `${livre(b).name} ${c}` : 'Les mots de la Bible', 'Une explication simple, avec les versets pour vérifier.'),
      ...L.map(([i, v]) => { const [mot, sens, refs] = D.m[i]; return el('article', { class: 'et-mot' }, el('h3', {}, mot), el('p', {}, sens),
        el('div', {}, v ? el('button', { type: 'button', onclick: () => allerRef([b, c, v]) }, `Verset ${v}`) : '', refs.map(r => el('button', { type: 'button', onclick: () => allerRef(r) }, refTexte(r))))); }));
  }

  /* ================= Une seule porte sous le chapitre ================= */
  function comprendre(b, c) {
    const { corps } = pageCulte(`Comprendre ${livre(b).name} ${c}`), rang = el('div', { class: 'et-rang' });
    corps.append(rang);
    Promise.all([charger('lieux').catch(() => null), charger('etude').catch(() => null)]).then(([G, D]) => {
      const lieux = G?.c[`${b}:${c}`] || [], ep = epoque(b, c), P = D ? dansChapitre(D.p, b, c) : [], M = D?.mc[`${b}:${c}`] || [];
      rang.append(vignette(`img/scenes/${String(b).padStart(2, '0')}.webp`, 'Le livre', 'Qui l\'a écrit, quand, pour qui', () => PRIERES.livreEn(b)));
      if (lieux.length) rang.append(vignette('img/scenes/05.webp', 'Voir sur la carte', lieux.length > 1 ? `${lieux.length} lieux` : '1 lieu', () => carte(b, c)));
      if (ep) rang.append(vignette(`img/scenes/${EPOQUES[ep[0]][0]}.webp`, 'À quelle époque ?', EPOQUES[ep[0]][1], () => frise(...ep)));
      if (P.length) rang.append(vignette('img/scenes/24.webp', 'Récits côte à côte', P.length > 1 ? `${P.length} récits` : P[0][0], () => recits(b, c)));
      if (M.length) rang.append(vignette('img/menu/parcoeur.webp', 'Mots à comprendre', M.length > 1 ? `${M.length} mots` : '1 mot', () => mots(b, c)));
      rang.append(vignette('img/scenes/05.webp', 'Deux versions côte à côte', 'Compare verset par verset', () => OUTILS.deuxVersions(b, c)));
      rang.append(vignette('img/scenes/64.webp', 'Pour ton groupe', 'Questions et notes à partager', () => SAVOIR.groupe(b, c)));
      if (VOIX_TEL && versionActuelle().lang === 'fr-FR') OUTILS.nomsDe(b, c).then(N => { if (N.length) rang.append(vignette('img/scenes/63.webp', 'Noms à prononcer', N.length > 1 ? `${N.length} noms` : '1 nom', () => OUTILS.prononcer(b, c, N))); }).catch(() => {});
    });
  }
  const large = (img, titre, sous, clic) => el('button', { class: 'et-large', type: 'button', onclick: clic }, el('img', { src: img, alt: '' }), el('span', {}, el('b', {}, titre), el('small', {}, sous)), svgIc('i-chevron'));
  const bande = (b, c) => large(`img/scenes/${String(b).padStart(2, '0')}.webp`, 'Comprendre ce chapitre', 'Carte, époque, récits, mots', () => comprendre(b, c));

  /* ================= Lire selon mon temps ================= */
  const MOTS_MINUTE = 190;
  function monTemps() {
    const { corps, ouverte } = pageCulte('J\'ai un petit moment');
    const depart = () => etat.pas || (etat.dernier ? [...etat.dernier, 1] : [41, 1, 1]);
    const accueil = () => {
      const [b, c, v] = depart();
      const choix = el('select', { class: 'r-champ', 'aria-label': 'Choisir un livre', onchange: e => { etat.pas = [+e.target.value, 1, 1]; sauver(); accueil(); } }, LIVRES.map(l => el('option', { value: l.n, ...(l.n === b ? { selected: '' } : {}) }, l.name)));
      corps.replaceChildren(affiche('img/menu/alarmes.webp', 'Combien de temps as-tu ?', 'Parolia te donne juste ce qu\'il faut à lire, et garde ta place.'),
        el('div', { class: 'et-temps' }, [3, 7, 15].map(m => el('button', { type: 'button', onclick: () => lire(m) }, el('b', {}, m), el('span', {}, 'minutes')))),
        el('p', { class: 'et-depart' }, 'Tu commenceras à ', el('b', { 'data-brut': '' }, `${livre(b).name} ${c}:${v}`)), el('label', { class: 'petit' }, 'Changer de livre', choix));
      corps.parentElement.scrollTop = 0;
    };
    const lire = async minutes => {
      let [b, c, v] = depart(), reste = minutes * MOTS_MINUTE; const morceaux = [], finis = [];
      corps.replaceChildren(el('p', { class: 'petit' }, 'Je prépare ta lecture…'));
      const debut = [b, c, v]; let dernier = null, suivant = null;
      while (!suivant) {
        let ch; try { ch = await chapitreLangue(b, c); } catch (e) { break; }
        if (!ouverte()) return;
        const p = el('p', { class: 'et-texte', 'data-brut': '', dir: 'auto' }); morceaux.push(el('h3', {}, `${livre(b).name} ${c}`), p);
        for (; v <= ch.length; v++) {
          const t = ch[v - 1]; if (!t) continue;
          p.append(el('sup', {}, String(v)), t + ' '); dernier = [b, c, v];
          const m = t.trim().split(/\s+/).length; reste -= m > 3 ? m : t.length / 2; // langues écrites sans espaces
          if (reste <= 0 && /[.!?»”"。！？।]\s*$/.test(t) && v < ch.length) { suivant = [b, c, v + 1]; break; }
        }
        if (suivant) break;
        finis.push([b, c]); v = 1;
        if (c < livre(b).chapters) c++; else if (b < 66) { b++; c = 1; } else { suivant = [1, 1, 1]; break; }
        if (reste <= MOTS_MINUTE / 3) suivant = [b, c, 1];
      }
      if (!dernier) { corps.replaceChildren(el('p', {}, 'Ce livre n\'est pas encore gardé sur ton appareil. Connecte-toi à internet une fois.'), el('button', { class: 'btn large', type: 'button', onclick: accueil }, 'Retour')); return; }
      if (!suivant) suivant = dernier;
      corps.replaceChildren(el('p', { class: 'et-depart' }, `Environ ${minutes} minutes`), ...morceaux,
        el('button', { class: 'btn principal large', type: 'button', onclick: () => {
          etat.pas = suivant; finis.forEach(([x, y]) => noterLecture(x, y)); sauver();
          corps.replaceChildren(affiche('img/scenes/29.webp', 'Ta place est gardée', 'Prends un instant pour dire à Dieu ce que tu as retenu.'),
            el('p', { class: 'et-depart' }, 'La prochaine fois : ', el('b', { 'data-brut': '' }, `${livre(suivant[0]).name} ${suivant[1]}:${suivant[2]}`)),
            el('button', { class: 'btn principal large', type: 'button', onclick: accueil }, 'Lire encore un peu'));
          corps.parentElement.scrollTop = 0;
        } }, 'J\'ai fini'), el('button', { class: 'btn large', type: 'button', onclick: () => allerRef(debut) }, 'Ouvrir dans la Bible'));
      corps.parentElement.scrollTop = 0;
    };
    accueil();
  }

  // Une seule porte dans l'onglet Bible
  const accueilBible = () => large('img/scenes/05.webp', 'Découvrir la Bible', '3, 7 ou 15 minutes, époques, récits, mots', () => pageCulte('Découvrir la Bible').corps.append(el('div', { class: 'et-rang' },
    vignette('img/menu/alarmes.webp', 'J\'ai un petit moment', '3, 7 ou 15 minutes', monTemps),
    vignette('img/scenes/18.webp', 'L\'histoire de la Bible', '12 époques', () => frise()),
    vignette('img/scenes/24.webp', 'Récits côte à côte', 'Compare les témoins', () => recits()),
    vignette('img/menu/parcoeur.webp', 'Mots à comprendre', 'Expliqués simplement', () => mots()),
    vignette('img/scenes/33.webp', 'Personnages et thèmes', 'Qui est relié à qui ?', () => SAVOIR.personnages()),
    vignette('img/scenes/60.webp', 'Vérifier un verset', 'Vu sur internet ? Vérifie', () => OUTILS.verifier()))));

  /* ================= Mode calme et lecture facile ================= */
  function appliquer() {
    document.documentElement.classList.toggle('mode-calme', !!etat.calme);
    document.documentElement.classList.toggle('lecture-facile', !!etat.facile);
  }
  function reglages() {
    const lier = (id, cle, oui, non) => { const c = $(id); if (!c) return; c.checked = !!etat[cle]; c.onchange = () => { etat[cle] = c.checked; sauver(); appliquer(); toast(c.checked ? oui : non); }; };
    lier('#pCalme', 'calme', 'Mode calme : plus de compteurs, plus de rappels de lecture', 'Compteurs et rappels de retour');
    lier('#pFacile', 'facile', 'Lecture facile activée', 'Écriture habituelle');
    const x = $('#pExporter'); if (x) x.onclick = exporter;
    const m = $('#lvMinuterie'); if (m) m.onclick = choisirMinuterie;
  }

  /* ================= Minuterie de l'écoute ================= */
  let finEcoute = 0, finChapitre = false, tic = null;
  const peindre = () => {
    const m = $('#lvMinuterie'); if (!m) return;
    const reste = Math.ceil((finEcoute - Date.now()) / 60000), on = finChapitre || finEcoute > 0;
    m.classList.toggle('on', on); m.querySelector('small').textContent = finEcoute > 0 ? `${Math.max(1, reste)} min` : '';
  };
  function regler(min) {
    clearInterval(tic); tic = null; finChapitre = min === 'fin'; finEcoute = min > 0 ? Date.now() + min * 60000 : 0;
    if (finEcoute) tic = setInterval(() => { if (!V.actif) regler(0); else if (Date.now() >= finEcoute) { regler(0); arreterVoix(); toast('Bonne nuit, que Dieu te garde'); } else peindre(); }, 1000);
    peindre();
  }
  function choisirMinuterie() {
    const f = el('div', { class: 'al-feuille' }), mettre = m => { regler(m); f.remove(); };
    f.append(el('div', { class: 'al-feuille-boite' }, el('h3', {}, 'Arrêter l\'écoute'), el('p', { class: 'petit' }, 'Pour t\'endormir avec la Parole.'),
      el('div', { class: 'et-temps petit4' }, [5, 10, 15, 30].map(m => el('button', { type: 'button', onclick: () => mettre(m) }, el('b', {}, m), el('span', {}, 'minutes')))),
      el('button', { class: 'btn large', type: 'button', onclick: () => mettre('fin') }, 'À la fin du chapitre'),
      finEcoute || finChapitre ? el('button', { class: 'btn large', type: 'button', onclick: () => mettre(0) }, 'Enlever la minuterie') : '',
      el('button', { class: 'al-stop', type: 'button', onclick: () => f.remove() }, 'Fermer')));
    f.addEventListener('click', e => { if (e.target === f) f.remove(); });
    document.body.append(f);
  }
  // Vrai quand il faut s'arrêter à la fin de ce chapitre
  const stopChapitre = () => { if (!finChapitre) return false; regler(0); return true; };

  /* ================= Exporter mes notes ================= */
  function rassembler() {
    const d = t => t ? new Date(t).toLocaleDateString(locale()) : '', T = traduire, S = [];
    const partie = (titre, L) => { if (L.length) S.push([T(titre), L]); };
    partie('Mes versets favoris', etat.favoris.map(f => [f.ref, f.text]));
    partie('Mes notes', Object.entries(etat.notesV || {}).map(([r, n]) => [r, typeof n === 'string' ? n : n.t || n.texte || '']));
    partie('Mes versets surlignés', Object.entries(etat.surl || {}).map(([r, c]) => [r, T(c)]));
    partie('Mes notes de culte', (etat.cultes || []).map(n => [[d(n.t), n.titre, n.qui].filter(Boolean).join(' · '), [n.texte, n.resume].filter(Boolean).join('\n\n')]));
    partie('Mon carnet de prière', (etat.prieres || []).map(p => [d(p.d) + (p.ex ? ' · ' + T('exaucée') : ''), p.t || T('(prière vocale)')]));
    partie('Mes mercis', (etat.merci || []).map(x => [d(x.d), `${x.t}\n${refTexte(x.v)}`]));
    partie('Mes versets appris', Object.values(etat.coeur || {}).map(x => [refTexte(x.v), '']));
    return S;
  }
  const enMarkdown = S => `# Parolia\n\n${new Date().toLocaleDateString(locale())}\n\n` + S.map(([t, L]) => `## ${t}\n\n` + L.map(([a, b]) => `### ${a}\n\n${b}`.trim()).join('\n\n')).join('\n\n') + '\n';
  const enTexte = S => `PAROLIA\n${new Date().toLocaleDateString(locale())}\n\n` + S.map(([t, L]) => `${t.toUpperCase()}\n\n` + L.map(([a, b]) => `• ${a}${b ? '\n  ' + b.replace(/\n/g, '\n  ') : ''}`).join('\n\n')).join('\n\n\n') + '\n';
  function imprimer(S) {
    document.querySelector('.et-impression')?.remove();
    const p = el('div', { class: 'et-impression', 'data-brut': '' }, el('h1', {}, 'Parolia'), S.map(([t, L]) => [el('h2', {}, t), ...L.map(([a, b]) => el('div', {}, el('h3', {}, a), el('p', {}, b)))]));
    document.body.append(p); addEventListener('afterprint', () => p.remove(), { once: true }); window.print();
  }
  function exporter() {
    const S = rassembler(); if (!S.length) { toast('Tu n\'as pas encore de notes à garder'); return; }
    const { corps } = pageCulte('Exporter mes notes'), nom = `parolia_mes_notes_${jourCle()}`, ok = 'Fichier enregistré';
    corps.append(affiche('img/menu/culte.webp', 'Tes notes sont à toi', 'Garde une copie, imprime-la ou ouvre-la dans une autre application.'),
      el('div', { class: 'et-compte' }, S.map(([t, L]) => el('p', {}, el('span', { 'data-brut': '' }, t), el('b', {}, L.length)))),
      el('button', { class: 'btn principal large', type: 'button', onclick: () => telecharger(new Blob([enTexte(S)], { type: 'text/plain;charset=utf-8' }), nom + '.txt', ok) }, 'Fichier texte'),
      el('button', { class: 'btn large', type: 'button', onclick: () => telecharger(new Blob([enMarkdown(S)], { type: 'text/markdown;charset=utf-8' }), nom + '.md', ok) }, 'Fichier Markdown'),
      EST_APPLI ? '' : el('button', { class: 'btn large', type: 'button', onclick: () => imprimer(S) }, 'Imprimer ou garder en PDF'));
  }

  /* ================= Clavier : ← et → changent de chapitre, espace met la voix en pause ================= */
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName) || !$('#v-lire').classList.contains('active') || document.querySelector('.eg-page,.al-feuille')) return;
    if (e.key === ' ' && V.actif) { e.preventDefault(); $('#lvPlay').click(); return; }
    const pas = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!pas || !document.querySelector('#lireContenu .texte-chapitre') || V.suite) return;
    const c = V.c + pas; if (c >= 1 && c <= livre(V.b).chapters) ouvrirChapitre(V.b, c);
  });

  appliquer(); reglages();
  return { charger, comprendre, bande, accueilBible, frise, carte, recits, mots, monTemps, exporter, stopChapitre, regler };
})();
