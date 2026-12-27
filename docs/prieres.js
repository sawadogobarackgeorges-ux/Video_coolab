/* Prières écrites par thème et fiche de présentation de chaque livre de la Bible.
   Textes originaux de Parolia (data/prieres.json). Rien ne part sur internet. */
const PRIERES = (() => {
  let D;
  const charger = () => D ? Promise.resolve(D) : fetch('data/prieres.json?v=5.75').then(r => { if (!r.ok) throw new Error('reseau'); return r.json(); }).then(x => D = x);
  const gardees = () => etat.prGardees = etat.prGardees || [];
  const trouver = titre => { for (const t of D.t) for (const p of t[4]) if (p[0] === titre) return p; };
  const large = (img, titre, sous, clic) => el('button', { class: 'et-large', type: 'button', onclick: clic }, el('img', { src: img, alt: '' }), el('span', {}, el('b', {}, titre), el('small', {}, sous)), svgIc('i-chevron'));

  // Un verset simple, sans boutons
  const verset = ([b, c, v, f]) => {
    const t = el('p', { class: 'ct-verset', 'data-brut': '', dir: 'auto' }, '…');
    chapitreLangue(b, c).then(ch => { t.textContent = `« ${ch.slice(v - 1, f || v).filter(Boolean).join(' ')} »`; }).catch(() => { t.textContent = ''; });
    return el('article', { class: 'co-verset' }, t, el('b', { 'data-brut': '' }, COEUR.refDe([b, c, v, f])));
  };

  /* ================= Prières par thème ================= */
  async function page() {
    try { await charger(); } catch (e) { toast('Connecte-toi à internet une première fois'); return; }
    const { corps, ouverte } = pageCulte('Prières', taireVoix);
    const haut = () => { taireVoix(); corps.parentElement.scrollTop = 0; };
    const accueil = () => {
      haut();
      corps.replaceChildren(large('img/menu/priere.webp', 'Prière du jour', 'Une minute, avec la voix', () => priereDuJour()),
        gardees().length ? large('img/coeur/merci.webp', 'Mes prières gardées', gardees().length > 1 ? `${gardees().length} prières` : '1 prière', () => liste('Mes prières gardées', gardees().map(trouver).filter(Boolean))) : '',
        el('h3', { class: 'et-titre' }, 'Pour quoi veux-tu prier ?'),
        el('div', { class: 'et-rang' }, D.t.map(t => el('button', { class: 'et-carte' + (/img\/coeur/.test(t[3]) ? ' pr-icone' : ''), type: 'button', onclick: () => liste(t[1], t[4]) }, el('img', { src: t[3], alt: '', loading: 'lazy' }), el('span', {}, el('b', {}, t[1]), el('small', {}, t[2]))))));
    };
    const liste = (nom, P) => {
      haut();
      corps.replaceChildren(el('button', { class: 'btn', type: 'button', onclick: accueil }, '‹ Tous les thèmes'), el('h3', { class: 'et-titre' }, nom),
        P.length ? el('div', { class: 'et-lignes' }, P.map((p, i) => el('button', { class: 'et-ligne', type: 'button', onclick: () => prier(nom, P, i) }, el('b', {}, p[0]), el('small', { 'data-brut': '' }, COEUR.refDe(p[1]))))) : el('p', { class: 'ct-vide' }, 'Aucune prière gardée pour le moment.'));
    };
    const prier = (nom, P, i) => {
      haut();
      const [titre, ref, texte] = P[i], garde = () => gardees().includes(titre);
      const coeur = el('button', { class: 'btn', type: 'button', onclick: () => { if (garde()) etat.prGardees = gardees().filter(x => x !== titre); else gardees().push(titre); sauver(); vibrer(8); peindre(); } });
      const peindre = () => { coeur.textContent = garde() ? '❤️ Gardée' : '🤍 Garder'; coeur.setAttribute('aria-pressed', garde()); };
      peindre();
      const amen = el('button', { class: 'btn principal large', type: 'button', onclick: () => {
        taireVoix(); noterJour('priere'); faitEtape('prier'); fete(); vibrer([60, 40, 60]);
        amen.replaceWith(el('p', { class: 'et-note' }, 'Que la paix de Dieu garde ton cœur aujourd\'hui.'), P.length > 1 ? el('button', { class: 'btn large', type: 'button', onclick: () => prier(nom, P, (i + 1) % P.length) }, 'Une autre prière') : '');
      } }, '🙏 Amen');
      corps.replaceChildren(el('button', { class: 'btn', type: 'button', onclick: () => nom === 'Mes prières gardées' ? liste(nom, gardees().map(trouver).filter(Boolean)) : liste(nom, P) }, `‹ ${traduire(nom)}`), el('h3', { class: 'et-titre' }, titre),
        verset(ref),
        el('article', { class: 'co-priere' }, el('p', { class: 'pr-texte' }, texte), el('div', { class: 'co-outils' },
          VOIX_TEL ? el('button', { class: 'btn', type: 'button', onclick: () => { taireVoix(); dire(traduire(texte)); } }, '🔊 Écouter') : '', coeur,
          el('button', { class: 'btn', type: 'button', onclick: () => partagerTexte(`${traduire(titre)}\n\n${traduire(texte)}\n\n${LIEN_APP}`) }, '📤 Partager'))),
        amen, el('p', { class: 'petit' }, 'Tu peux changer les mots : Dieu écoute aussi les tiens.'));
    };
    if (ouverte()) accueil();
  }

  /* ================= Avant de lire un livre ================= */
  const lignes = n => {
    const [qui, quand, pour, sujet, ref] = D.l[n - 1], bloc = (t, x) => el('div', {}, el('dt', {}, t), el('dd', {}, x));
    return [el('p', { class: 'pr-sujet' }, sujet), el('dl', { class: 'pr-fiche' }, bloc('Qui a écrit ?', qui), bloc('Quand ?', quand), bloc('Pour qui ?', pour)),
      el('p', { class: 'et-depart' }, el('b', {}, 'Un verset à retenir')), verset(ref), el('p', { class: 'petit' }, 'Les dates et certains auteurs sont discutés : nous donnons les avis les plus courants.')];
  };
  // Carte à ouvrir, en haut de la liste des chapitres
  function carteLivre(n) {
    const zone = el('div', { class: 'pr-ouvert' }), d = el('details', { class: 'pr-livre' },
      el('summary', { class: 'et-large' }, el('img', { src: `img/scenes/${String(n).padStart(2, '0')}.webp`, alt: '' }), el('span', {}, el('b', {}, 'Avant de lire ce livre'), el('small', {}, 'Qui l\'a écrit, quand, et de quoi ça parle')), svgIc('i-chevron')), zone);
    d.addEventListener('toggle', async () => { if (!d.open || zone.childNodes.length) return; try { await charger(); zone.replaceChildren(...lignes(n)); } catch (e) { zone.replaceChildren(el('p', { class: 'petit' }, 'Connecte-toi à internet une première fois')); } });
    return d;
  }
  async function livreEn(n) {
    try { await charger(); } catch (e) { toast('Connecte-toi à internet une première fois'); return; }
    const { corps } = pageCulte('Avant de lire ce livre'); corps.append(el('div', { class: 'ct-affiche' }, el('img', { src: `img/scenes/${String(n).padStart(2, '0')}.webp`, alt: '' }), el('div', {}, el('h3', { 'data-brut': '' }, livre(n).name))), ...lignes(n));
  }
  return { page, carteLivre, livreEn };
})();
