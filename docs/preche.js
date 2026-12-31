/* Préparer une prédication : un passage ou un thème, un plan proposé par Parolia IA,
   que l'on modifie, garde sur l'appareil, partage et lit en grand devant les gens. */
const PRECHE = (() => {
  const tous = () => etat.preches = etat.preches || [];
  const PUBLICS = ['Toute l\'église', 'Des jeunes', 'Des enfants', 'Un petit groupe', 'Des personnes qui découvrent la foi'];
  const DUREES = [5, 10, 20, 30];
  const choix = (L, val, nom, texte = x => x) => el('select', { class: 'r-champ', 'aria-label': nom }, L.map(x => el('option', { value: x, ...(String(x) === String(val) ? { selected: '' } : {}) }, texte(x))));

  function page() {
    const { corps } = pageCulte('Préparer une prédication');
    const dessiner = () => {
      const liste = [...tous()].sort((a, b) => b.t - a.t);
      corps.replaceChildren(
        el('div', { class: 'ct-affiche' }, el('img', { src: 'img/menu/preche.webp', alt: '' }), el('div', {}, el('h3', {}, 'De la Parole à ton message'), el('p', {}, 'Donne un passage. Parolia propose un plan, et tu le changes avec tes mots.'))),
        formulaire(dessiner),
        liste.length ? el('h3', { class: 'et-titre' }, 'Mes prédications') : '',
        ...liste.map(n => el('button', { class: 'ct-carte', type: 'button', onclick: () => ouvrir(n, dessiner) }, el('small', {}, dateCulte(n.t)), el('b', { 'data-brut': '' }, n.sujet), el('span', {}, n.pour))));
    };
    dessiner();
  }

  function formulaire(apres) {
    const sujet = el('input', { class: 'vd-lien', maxlength: '90', placeholder: 'Jean 3:16-21, ou un thème : le pardon', 'aria-label': 'Passage ou thème' });
    const pour = choix(PUBLICS, PUBLICS[0], 'Pour qui ?'), duree = choix(DUREES, 20, 'Combien de temps ?', x => `${x} minutes`);
    const idee = el('textarea', { id: 'precheIdee', class: 'zone-priere', rows: '3', maxlength: '900', placeholder: 'Si tu veux : ce que tu as sur le cœur, une histoire vécue…', 'aria-label': 'Ce que tu veux dire' });
    const creer = () => ({ id: 's' + Date.now(), t: Date.now(), sujet: sujet.value.trim().replace(/^(\d\s*)?\p{Ll}/u, l => l.toUpperCase()), pour: pour.value, duree: +duree.value, idee: idee.value.trim(), texte: '' });
    const valide = () => { if (sujet.value.trim().length > 2) return true; toast('Écris un passage ou un thème'); sujet.focus(); return false; };
    const ia = el('button', { class: 'btn principal large', type: 'button', onclick: async () => {
      if (!valide()) return;
      if (!iaRestant()) { toast('Tu as posé toutes tes questions du jour. Reviens demain.'); return; }
      const n = creer(); ia.disabled = true; ia.textContent = 'Parolia prépare ton plan…';
      const r = await demander(n);
      ia.disabled = false; ia.textContent = 'Proposer un plan';
      if (!r.ok || !r.texte) { toast(r.erreur === 'reseau' ? 'Pas de connexion internet.' : r.erreur === 'limite' ? 'Tu as posé toutes tes questions du jour. Reviens demain.' : 'Le plan n\'a pas marché. Réessaie dans une minute 🙏'); return; }
      n.texte = r.texte.trim(); compterIA(); tous().push(n); sauver();
      if (ia.isConnected) { apres(); ouvrir(n, apres); } else toast('Ton plan est prêt');
    } }, 'Proposer un plan');
    const seul = el('button', { class: 'btn large', type: 'button', onclick: () => {
      if (!valide()) return;
      const n = creer(); n.texte = MODELE.map(t => `### ${traduire(t)}\n`).join('\n') + (n.idee ? `\n${n.idee}` : ''); tous().push(n); sauver(); apres(); ouvrir(n, apres, true);
    } }, 'Écrire sans l\'IA');
    return el('div', { class: 'pc-form' }, el('label', {}, 'Passage ou thème', sujet), el('div', { class: 'pc-deux' }, el('label', {}, 'Pour qui ?', pour), el('label', {}, 'Combien de temps ?', duree)), el('label', {}, 'Ce que tu veux dire', idee), ia, seul);
  }
  const MODELE = ['L\'idée principale', 'Le contexte', 'Le plan', 'Une image pour comprendre', 'Des questions', 'À vivre cette semaine', 'Prière'];

  // Le texte exact du passage part avec la demande : l'IA n'a pas à le citer de mémoire
  async function passage(sujet) {
    const x = versetsCites(sujet.replace(/(^|\s)\p{Ll}/gu, l => l.toUpperCase()))[0] || versetsCites(sujet)[0]; if (!x) return '';
    const fin = +(x.ref.match(/[-–]\s?(\d+)$/) || [])[1] || x.v;
    try { const ch = await chapitreLangue(x.b, x.c), a = x.v || 1, z = x.v ? Math.max(a, fin) : ch.length; return ch.slice(a - 1, z).map((t, i) => `${a + i}. ${t}`).join(' ').slice(0, 1850); } catch (e) { return ''; }
  }
  async function demander(n) {
    const texte = await passage(n.sujet);
    const consigne = `Aide-moi à préparer une prédication sur : ${n.sujet}. Pour : ${n.pour}. Durée : ${n.duree} minutes. `
      + 'Écris en 550 mots au maximum, en mots simples, sans introduction ni salutation. Utilise exactement ces titres en ### : L\'idée principale (1 phrase), Le contexte (3 phrases sur l\'époque et le passage), '
      + `Le plan (${n.duree < 10 ? 2 : 3} points numérotés : un titre court, l'explication, la référence du verset), Une image pour comprendre (une comparaison de la vie de tous les jours, présentée comme une image et jamais comme une histoire vraie), `
      + 'Des questions (3), À vivre cette semaine (1 action), Prière (3 phrases). Donne seulement des références bibliques dont tu es sûr. Si les chrétiens comprennent ce passage de plusieurs façons, dis-le en une phrase. Reste fidèle au texte.';
    const M = [{ role: 'moi', text: consigne + (typeof consigneLangue === 'function' ? consigneLangue() : '') }];
    if (texte) M.push({ role: 'moi', text: 'Le passage : ' + texte });
    if (n.idee) M.push({ role: 'moi', text: 'Ce que je veux dire : ' + n.idee });
    return Promise.race([serveur('ia', { email: etat.email, prenom: '', ...(estPro() ? { jeton: etat.pro.jeton } : {}), messages: M }), new Promise(ok => setTimeout(() => ok({ ok: false, erreur: 'lent' }), 90000))]);
  }

  const riche = n => {
    const r = el('div', { class: 'ct-riche', 'data-brut': '', dir: 'auto', html: texteRiche(n.texte) });
    r.addEventListener('click', e => { const a = e.target.closest('.ia-ref'); if (a) { e.preventDefault(); voirVerset({ b: +a.dataset.b, c: +a.dataset.c, v: +a.dataset.v, ref: a.textContent }); } });
    return r;
  };
  function ouvrir(n, auDepart, ecrire = false) {
    let zone = null;
    const garder = () => { if (zone) { n.texte = zone.value; sauver(); } };
    const cache = () => { if (document.hidden) garder(); };
    document.addEventListener('visibilitychange', cache);
    const { corps, fermer } = pageCulte('Ma prédication', () => { document.removeEventListener('visibilitychange', cache); garder(); auDepart(); });
    const lire = () => {
      garder(); zone = null;
      corps.replaceChildren(el('h3', { class: 'et-titre', 'data-brut': '' }, n.sujet), el('p', { class: 'petit' }, `${traduire(n.pour)} · ${n.duree} min`),
        el('div', { class: 'co-outils' }, el('button', { class: 'btn principal', type: 'button', onclick: () => pupitre(n) }, 'Lire en grand'), el('button', { class: 'btn', type: 'button', onclick: modifier }, '✏️ Modifier')),
        riche(n), el('p', { class: 'et-note' }, 'C\'est une aide, pas un message tout fait. Prie, vérifie chaque verset en le touchant, et ajoute ton histoire.'),
        el('div', { class: 'ct-outils' }, el('button', { class: 'btn', type: 'button', onclick: () => partagerTexte([n.sujet, texteSimple(n.texte), LIEN_APP].join('\n\n')) }, '📤 Partager'),
          el('button', { class: 'btn', type: 'button', onclick: () => { if (!confirm('Supprimer cette prédication ?')) return; etat.preches = tous().filter(x => x !== n); sauver(); fermer(); toast('Prédication supprimée'); } }, '🗑️ Supprimer')));
      corps.parentElement.scrollTop = 0;
    };
    const modifier = () => {
      zone = el('textarea', { id: 'precheTexte', class: 'zone-priere pc-texte', maxlength: '20000', 'aria-label': 'Ma prédication', dir: 'auto' }); zone.value = n.texte;
      let attente = 0; zone.addEventListener('input', () => { clearTimeout(attente); attente = setTimeout(garder, 500); });
      corps.replaceChildren(el('h3', { class: 'et-titre', 'data-brut': '' }, n.sujet), el('p', { class: 'petit' }, 'Une ligne qui commence par ### devient un titre. Gardé tout seul.'), zone, el('button', { class: 'btn principal large', type: 'button', onclick: lire }, 'Terminé'));
    };
    ecrire ? modifier() : lire();
  }

  // Devant les gens : grand texte, temps qui passe, écran qui reste allumé
  function pupitre(n) {
    let verrou = null, taille = etat.pupitre || 26; const debut = Date.now();
    const veille = () => { if (!document.hidden) navigator.wakeLock?.request('screen').then(v => { if (ouverte()) verrou = v; else v.release(); }).catch(() => {}); };
    const { corps, ouverte } = pageCulte('Lire en grand', () => { clearInterval(tic); verrou?.release().catch(() => {}); document.removeEventListener('visibilitychange', veille); });
    corps.parentElement.classList.add('pc-pupitre'); corps.classList.add('large');
    const temps = el('b', { class: 'pc-temps', 'data-brut': '' }), t = riche(n);
    const dire2 = () => { const s = Math.floor((Date.now() - debut) / 1000); temps.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} / ${n.duree} min`; temps.classList.toggle('fini', s >= n.duree * 60); };
    const tic = setInterval(dire2, 1000); dire2();
    const regler = d => { taille = Math.max(18, Math.min(48, taille + d)); etat.pupitre = taille; sauver(); t.style.fontSize = taille + 'px'; }; regler(0);
    corps.parentElement.querySelector('.eg-haut').append(temps, el('button', { class: 'eg-fermer', type: 'button', 'aria-label': 'Texte plus petit', onclick: () => regler(-3) }, 'A−'), el('button', { class: 'eg-fermer', type: 'button', 'aria-label': 'Texte plus grand', onclick: () => regler(3) }, 'A+'));
    corps.append(t); veille(); document.addEventListener('visibilitychange', veille);
  }
  return { page };
})();
