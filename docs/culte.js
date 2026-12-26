/* Notes de culte : écrites ou dictées pendant la prédication, gardées sur l'appareil,
   avec les versets cités et un résumé fait par l'IA */
const CULTE_MAX = 19000; // l'IA reçoit au plus 10 messages de 1 900 caractères
const cultes = () => (etat.cultes = etat.cultes || []);
const dateCulte = t => new Date(t).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });

function pageCulte(titre, auDepart) {
  const fermer = () => { if (f.isConnected) { f.remove(); auDepart?.(); } };
  const corps = el('div', { class: 'eg-corps' });
  const f = el('div', { class: 'eg-page', role: 'dialog', 'aria-label': titre },
    el('header', { class: 'eg-haut' }, el('button', { class: 'eg-fermer', type: 'button', 'aria-label': 'Fermer', onclick: fermer }, '‹'), el('h2', {}, titre)), corps);
  document.body.append(f);
  return { corps, fermer, ouverte: () => f.isConnected };
}

function notesCulte() {
  const { corps } = pageCulte('Notes de culte');
  const dessiner = () => {
    const liste = [...cultes()].sort((a, b) => b.t - a.t);
    corps.replaceChildren(
      el('div', { class: 'ct-affiche' }, el('img', { src: 'img/menu/culte.webp', alt: '' }),
        el('div', {}, el('h3', {}, 'Garde la prédication'), el('p', {}, 'Écris ou dicte ce qui te touche. Parolia retrouve les versets et fait le résumé.'))),
      el('button', { class: 'btn principal large', type: 'button', onclick: () => {
        const n = { id: 'c' + Date.now(), t: Date.now(), titre: '', qui: '', texte: '', resume: '' };
        cultes().push(n); ouvrirCulte(n, dessiner);
      } }, 'Nouvelle note'),
      ...liste.map(n => el('button', { class: 'ct-carte', type: 'button', onclick: () => ouvrirCulte(n, dessiner) },
        el('small', {}, dateCulte(n.t)), el('b', { 'data-brut': '' }, n.titre || n.texte.slice(0, 60)),
        n.qui ? el('span', { 'data-brut': '' }, n.qui) : '', n.resume ? el('em', {}, 'Résumé prêt') : '')),
      liste.length ? '' : el('p', { class: 'ct-vide' }, 'Tes notes apparaîtront ici. Elles restent sur ton appareil.'));
  };
  dessiner();
}

// Les versets cités, dans l'ordre et sans répétition
function versetsCites(texte) {
  const R = trouverRefs(), vus = new Map();
  if (R) for (const [m, nom, c, v] of texte.matchAll(R.re)) {
    const b = R.carte[nom.toLowerCase()];
    if (b && +c >= 1 && +c <= (livre(b).chapters || 0) && !vus.has(m)) vus.set(m, { b, c: +c, v: +v || 0, ref: m });
  }
  return [...vus.values()].slice(0, 30);
}
async function voirVerset(x) {
  const boite = el('div', { class: 'al-feuille-boite' }, el('h3', { 'data-brut': '' }, x.ref));
  const f = el('div', { class: 'al-feuille', onclick: e => { if (e.target === f) f.remove(); } }, boite);
  document.body.append(f);
  let texte = '';
  try { const ch = (await chargerVersion(x.b))[x.c - 1] || []; texte = x.v ? ch[x.v - 1] : ch.slice(0, 5).join(' ') + '…'; } catch (e) {}
  boite.append(el('p', { class: 'ct-verset', 'data-brut': '' }, texte || '—'),
    el('button', { class: 'btn large', type: 'button', onclick: () => {
      f.remove(); document.querySelectorAll('.eg-page').forEach(p => p.querySelector('.eg-fermer').click());
      ouvrirRef({ dataset: { b: x.b, c: x.c, v: x.v } });
    } }, 'Ouvrir dans la Bible'),
    el('button', { class: 'al-stop', type: 'button', onclick: () => f.remove() }, 'Fermer'));
}

function ouvrirCulte(n, auDepart) {
  let attente = 0;
  const garder = () => { clearTimeout(attente); attente = 0; n.titre = titre.value.trim(); n.qui = qui.value.trim(); n.texte = texte.value; sauver(); };
  const { corps, fermer, ouverte } = pageCulte('Ma note', () => {
    dicteEnCours?.arreter(false); delete voixAttente.culteTexte;
    if (cultes().includes(n)) {
      garder();
      if (!n.titre && !n.texte.trim()) { etat.cultes = cultes().filter(x => x !== n); sauver(); } // note restée vide
    }
    document.removeEventListener('visibilitychange', cache); auDepart();
  });
  const cache = () => { if (document.hidden) garder(); };
  document.addEventListener('visibilitychange', cache);
  const titre = el('input', { class: 'vd-lien', maxlength: '90', placeholder: 'Titre du message', 'aria-label': 'Titre du message' }); titre.value = n.titre;
  const qui = el('input', { class: 'vd-lien', maxlength: '60', placeholder: 'Prédicateur ou église', 'aria-label': 'Prédicateur ou église' }); qui.value = n.qui;
  const texte = el('textarea', { id: 'culteTexte', class: 'zone-priere ct-texte', maxlength: String(CULTE_MAX), placeholder: 'Écris ici… Exemple : Jean 3:16, Dieu nous aime d\'abord.', 'aria-label': 'Ma note' }); texte.value = n.texte;
  const micro = el('button', { class: 'btn', type: 'button' }, '🎤 Dicter');
  const versets = el('div', { class: 'ct-versets' }), resume = el('div', { class: 'ct-resume' });
  let cites = '';
  const majVersets = () => {
    const l = versetsCites(texte.value), cle = l.map(x => x.ref).join('|');
    if (cle === cites) return;
    cites = cle;
    versets.replaceChildren(...l.map(x => el('button', { type: 'button', 'data-brut': '', onclick: () => voirVerset(x) }, x.ref)));
  };
  const noter = () => { clearTimeout(attente); attente = setTimeout(() => { garder(); majVersets(); }, 500); };
  [titre, qui, texte].forEach(c => c.addEventListener('input', noter));
  const majResume = () => {
    resume.replaceChildren();
    if (!n.resume) return;
    const r = el('div', { class: 'ct-riche', 'data-brut': '', html: texteRiche(n.resume) });
    r.addEventListener('click', e => { const a = e.target.closest('.ia-ref'); if (a) { e.preventDefault(); voirVerset({ b: +a.dataset.b, c: +a.dataset.c, v: +a.dataset.v, ref: a.textContent }); } });
    resume.append(el('h3', {}, 'Le résumé'), r);
  };
  const resumer = el('button', { class: 'btn principal large', type: 'button', onclick: async () => {
    garder();
    if (n.texte.trim().length < 40) { toast('Écris encore un peu avant de faire le résumé'); texte.focus(); return; }
    if (!iaRestant()) { toast('Tu as posé toutes tes questions du jour. Reviens demain.'); return; }
    dicteEnCours?.arreter(false);
    resumer.disabled = true; resumer.textContent = 'Parolia résume ta note…';
    const r = await Promise.race([serveur('ia', { email: etat.email, prenom: '', ...(estPro() ? { jeton: etat.pro.jeton } : {}), messages: messagesResume(n) }), new Promise(ok => setTimeout(() => ok({ ok: false, erreur: 'lent' }), 90000))]);
    resumer.disabled = false; resumer.textContent = 'Résumer avec l\'IA';
    if (r.ok && r.texte) {
      n.resume = r.texte; compterIA(); sauver();
      if (ouverte()) { majResume(); resume.scrollIntoView({ behavior: 'smooth', block: 'start' }); } else toast('Résumé prêt');
    } else toast(r.erreur === 'reseau' ? 'Pas de connexion internet. Ta note est gardée, fais le résumé plus tard.' : r.erreur === 'limite' ? 'Tu as posé toutes tes questions du jour. Reviens demain.' : 'Le résumé n\'a pas marché. Ta note est gardée, réessaie dans une minute 🙏');
  } }, 'Résumer avec l\'IA');
  corps.append(el('p', { class: 'ct-date' }, dateCulte(n.t)), titre, qui, texte,
    el('div', { class: 'ct-outils' }, micro, el('small', {}, 'Gardé tout seul')), versets, resumer, resume,
    el('div', { class: 'ct-outils' },
      el('button', { class: 'btn', type: 'button', onclick: () => {
        garder();
        partagerTexte([n.titre, n.qui, n.resume ? texteSimple(n.resume) : n.texte, LIEN_APP].filter(Boolean).join('\n\n'));
      } }, '📤 Partager'),
      el('button', { class: 'btn', type: 'button', onclick: () => {
        if (!confirm('Supprimer cette note ?')) return;
        etat.cultes = cultes().filter(x => x !== n); sauver(); fermer(); toast('Note supprimée');
      } }, '🗑️ Supprimer')));
  dicter(texte, micro);
  majVersets(); majResume();
}

// Le serveur coupe chaque message à 2 000 caractères : une longue note part en morceaux
function messagesResume(n) {
  const consigne = 'Voici mes notes prises pendant une prédication. Fais-en un résumé clair, seulement avec ce qui est dans mes notes, sans rien inventer. '
    + 'Corrige les fautes de dictée. Donne, avec ces titres en ### : L\'idée principale (2 phrases), Les points importants (3 à 5 points), Les versets (seulement ceux de mes notes), '
    + 'À vivre cette semaine (1 action simple), Prière (2 phrases).';
  const langue = typeof consigneLangue === 'function' ? consigneLangue() : '';
  const texte = [n.titre && `Titre : ${n.titre}`, n.qui && `Prédicateur ou église : ${n.qui}`, n.texte].filter(Boolean).join('\n');
  const parts = texte.match(/[\s\S]{1,1900}/g).slice(0, 11);
  return [{ role: 'moi', text: consigne + langue }, ...parts.map(p => ({ role: 'moi', text: p }))];
}
