/* Aller plus loin : hébreu et grec mot à mot (STEPBible, CC BY 4.0), personnages reliés,
   grands thèmes, fiche pour étudier en groupe. */
const SAVOIR = (() => {
  const deux = n => String(n).padStart(2, '0');
  const cache = {};
  const charger = u => cache[u] = cache[u] || fetch(`data/${u}.json?v=5.74`).then(r => { if (!r.ok) throw new Error('reseau'); return r.json(); }).catch(e => { delete cache[u]; throw e; });
  const titreRef = ([b, c, v]) => `${livre(b).name} ${c}${v ? ':' + v : ''}`;
  const aller = ([b, c, v]) => { document.querySelectorAll('.eg-page,.al-feuille').forEach(x => x.remove()); ouvrirRef({ dataset: { b, c, v } }); };
  const affiche = (img, titre, texte) => el('div', { class: 'ct-affiche' }, el('img', { src: img, alt: '' }), el('div', {}, el('h3', {}, titre), el('p', {}, texte)));

  /* ================= Hébreu et grec mot à mot ================= */
  const lireMots = brut => (brut || '').split(' ').filter(Boolean).map(x => { const [mot, son, n] = x.split('|'); return { mot, son, n: +n }; });
  const sensDe = l => langueChoisie() === 'fr' ? l[3] || l[4] : l[4];
  async function motAMot(b, c, v) {
    const grec = b > 39, { corps, ouverte } = pageCulte(`${grec ? 'Grec' : 'Hébreu'} : ${titreRef([b, c, v])}`);
    corps.append(el('p', { class: 'petit' }, 'Je cherche les mots…'));
    let M, L; try { [M, L] = await Promise.all([charger('mots/' + deux(b)), charger('mots/lexique')]); } catch (e) { corps.replaceChildren(el('p', {}, 'Connecte-toi à internet une première fois')); return; }
    const ch = (await chapitreLangue(b, c).catch(() => []))[v - 1]; if (!ouverte()) return;
    const mots = lireMots(M[c - 1]?.[v - 1]), detail = el('div', { class: 'sv-detail' });
    const ouvrir = (m, bouton) => {
      corps.querySelectorAll('.sv-mot.on').forEach(x => x.classList.remove('on')); bouton.classList.add('on');
      const l = L[m.n], lieux = el('div', { class: 'et-lignes' });
      const ligne = r => el('button', { class: 'et-ligne', type: 'button', onclick: () => aller(r) }, el('b', { 'data-brut': '' }, titreRef(r)), el('small', { 'data-brut': '' }, '…'));
      const montrer = async (R, total) => {
        lieux.replaceChildren(el('p', { class: 'petit' }, total > R.length ? `${total} versets, voici les ${R.length} premiers` : total > 1 ? `${total} versets` : '1 verset'), ...R.map(ligne));
        R.forEach(async (r, i) => { const t = (await chapitreLangue(r[0], r[1]).catch(() => []))[r[2] - 1]; if (t) lieux.children[i + 1]?.querySelector('small')?.replaceChildren(t); });
      };
      const dans = (livreB, X) => X.flatMap((ch2, i) => ch2.flatMap((x, j) => x.includes(`|${m.n} `) || x.endsWith(`|${m.n}`) ? [[livreB, i + 1, j + 1]] : []));
      const ici = dans(b, M); montrer(ici.slice(0, 12), ici.length);
      const partout = el('button', { class: 'btn large', type: 'button', onclick: async () => {
        partout.disabled = true; let R = [];
        for (let n = grec ? 40 : 1; n <= (grec ? 66 : 39) && ouverte() && lieux.isConnected; n++) { try { R.push(...dans(n, await charger('mots/' + deux(n)))); } catch (e) {} partout.textContent = livre(n).name + '…'; }
        partout.remove(); montrer(R.slice(0, 80), R.length);
      } }, grec ? 'Dans tout le Nouveau Testament' : 'Dans tout l\'Ancien Testament');
      detail.replaceChildren(el('div', { class: 'ou-carte' }, el('p', { class: 'sv-racine', 'data-brut': '', lang: grec ? 'el' : 'he' }, l[1]), el('p', { 'data-brut': '' }, el('b', {}, l[2])),
        el('p', { class: 'ou-merci', 'data-brut': '' }, sensDe(l)), el('small', {}, `Numéro Strong ${l[0].replace(/^([GH])0*(\d+).*/, '$1$2')}`)),
        el('h3', {}, 'Où ce mot revient dans ce livre'), lieux, partout);
      detail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    corps.replaceChildren(ch ? el('p', { class: 'et-texte', 'data-brut': '', dir: 'auto' }, ch) : '',
      mots.length ? el('div', { class: 'sv-mots', dir: grec ? 'ltr' : 'rtl' }, mots.map(m => el('button', { class: 'sv-mot', type: 'button', 'data-brut': '', onclick: e => ouvrir(m, e.currentTarget) },
        el('b', { lang: grec ? 'el' : 'he' }, m.mot), el('i', { dir: 'ltr' }, m.son), el('small', { dir: 'auto' }, sensDe(L[m.n]))))) : el('p', {}, 'Ce verset n\'a pas de mots dans le texte grec utilisé.'),
      mots.length ? el('p', { class: 'petit' }, grec ? 'Touche un mot pour son sens.' : 'L\'hébreu se lit de droite à gauche. Touche un mot pour son sens.') : '', detail,
      el('p', { class: 'petit' }, 'Mots : STEPBible.org, Tyndale House Cambridge (CC BY 4.0). Les sens en français sont traduits par une IA : ils donnent l\'idée générale, pas toutes les nuances.'));
  }

  /* ================= Personnages reliés et grands thèmes ================= */
  const chemin = R => el('div', { class: 'et-frise' }, R.map(r => {
    const t = el('small', { 'data-brut': '', dir: 'auto' }, '…');
    chapitreLangue(r[0], r[1]).then(ch => { const x = ch[(r[2] || 1) - 1] || ''; t.textContent = x.length > 130 ? x.slice(0, 128) + '…' : x; }).catch(() => {});
    return el('button', { class: 'et-ep', type: 'button', onclick: () => aller(r) }, el('img', { src: `img/scenes/${deux(r[0])}.webp`, alt: '', loading: 'lazy' }), el('span', {}, el('b', { 'data-brut': '' }, titreRef(r)), t));
  }));
  async function personnages(depart = 'David') {
    let D; try { D = await charger('gens'); } catch (e) { toast('Connecte-toi à internet une première fois'); return; }
    const { corps } = pageCulte('Personnages et thèmes');
    const onglets = el('div', { class: 'commu-onglets' }), zone = el('div', { class: 'sv-zone' }), nomDe = i => D.g[i][0];
    const liens = i => D.e.flatMap(([a, b, x, y]) => a === i ? [[b, x]] : b === i ? [[a, y]] : []);
    const personne = i => {
      const [nom, role, R] = D.g[i], T = liens(i), autour = T.slice(0, 9), N = autour.length;
      const pos = k => { const a = -Math.PI / 2 + 2 * Math.PI * k / N; return [50 + 37 * Math.cos(a), 50 + 38 * Math.sin(a)]; };
      const traits = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); traits.setAttribute('viewBox', '0 0 100 100'); traits.setAttribute('preserveAspectRatio', 'none');
      autour.forEach((_, k) => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'), [x, y] = pos(k); Object.entries({ x1: 50, y1: 50, x2: x, y2: y }).forEach(([a, v]) => l.setAttribute(a, v)); traits.append(l); });
      const rond = (j, texte, x, y, centre) => el('button', { class: 'sv-rond' + (centre ? ' centre' : ''), type: 'button', style: `left:${x}%;top:${y}%`, onclick: () => { if (!centre) personne(j); } }, el('i', { 'data-brut': '' }, traduire(nomDe(j))[0]), el('b', {}, nomDe(j)), centre ? '' : el('small', {}, texte));
      zone.replaceChildren(
        el('select', { class: 'r-champ', 'aria-label': 'Choisir un personnage', onchange: e => personne(+e.target.value) }, D.g.map((g, k) => el('option', { value: k, ...(k === i ? { selected: '' } : {}) }, g[0]))),
        el('div', { class: 'sv-graphe' }, traits, ...autour.map(([j, t], k) => rond(j, t, ...pos(k))), rond(i, '', 50, 50, true)),
        el('p', { class: 'et-depart' }, role),
        T.length > 9 ? el('div', { class: 'sv-autres' }, T.slice(9).map(([j, t]) => el('button', { type: 'button', onclick: () => personne(j) }, el('b', {}, nomDe(j)), el('small', {}, t)))) : '',
        el('h3', {}, 'Son histoire dans la Bible'), chemin(R));
      corps.parentElement.scrollTop = 0;
    };
    const themes = (i = null) => {
      zone.replaceChildren(...(i == null ? [el('div', { class: 'et-lignes' }, D.t.map(([n, d, R], k) => el('button', { class: 'et-ligne', type: 'button', onclick: () => themes(k) }, el('b', {}, n), el('small', {}, d))))]
        : [el('button', { class: 'btn', type: 'button', onclick: () => themes() }, '‹ Tous les thèmes'), el('h3', { class: 'et-titre' }, D.t[i][0]), el('p', { class: 'petit' }, D.t[i][1]), chemin(D.t[i][2])]));
      corps.parentElement.scrollTop = 0;
    };
    const vers = [['Personnages', () => personne(Math.max(0, D.g.findIndex(g => g[0] === depart)))], ['Thèmes', () => themes()]];
    vers.forEach(([t, f], k) => onglets.append(el('button', { type: 'button', class: k ? '' : 'on', onclick: e => { onglets.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === e.currentTarget)); f(); } }, t)));
    corps.append(onglets, zone); vers[0][1]();
  }

  /* ================= Fiche pour le groupe ================= */
  const QUESTIONS = ['Qui parle, et à qui ?', 'Quel mot ou quelle phrase t\'a touché ? Pourquoi ?', 'Qu\'est-ce que ce chapitre nous apprend sur Dieu ?', 'Qu\'est-ce qui est difficile à comprendre ?', 'Qu\'est-ce que je peux faire cette semaine ?', 'Pour quoi pouvons-nous prier ensemble ?'];
  function groupe(b, c) {
    const { corps, ouverte } = pageCulte('Pour ton groupe'), cle = `${b}:${c}`, fiche = () => (etat.fiches = etat.fiches || {})[cle] = etat.fiches[cle] || { n: '', ia: '' };
    const F = (etat.fiches || {})[cle] || { n: '', ia: '' };
    const notes = el('textarea', { class: 'at-champ', rows: 6, maxlength: 4000, placeholder: 'Ce que le groupe a dit, les réponses, les sujets de prière…', oninput: e => { fiche().n = e.target.value; sauver(); } }); notes.value = F.n;
    const riche = el('div', { class: 'ct-riche', 'data-brut': '', html: F.ia ? texteRiche(F.ia) : '' });
    riche.addEventListener('click', e => { const a = e.target.closest('.ia-ref'); if (a) { e.preventDefault(); document.querySelectorAll('.eg-page').forEach(x => x.remove()); ouvrirRef(a); } });
    const aide = el('button', { class: 'btn large', type: 'button', onclick: async () => {
      if (!iaRestant()) { toast('Tu as posé toutes tes questions du jour. Reviens demain.'); return; }
      aide.disabled = true; aide.textContent = 'Parolia prépare la fiche…';
      const consigne = `Prépare une fiche simple pour étudier ${livre(b).name} ${c} en petit groupe. Reste fidèle au texte biblique, n'invente rien. Avec ces titres en ### : Le résumé (4 phrases), Le contexte (2 phrases), Six questions ouvertes (de la plus simple à la plus profonde, avec le verset), Une action pour la semaine, Une prière (2 phrases).`;
      const r = await Promise.race([serveur('ia', { email: etat.email, prenom: '', ...(estPro() ? { jeton: etat.pro.jeton } : {}), messages: [{ role: 'moi', text: consigne + consigneLangue() }] }), new Promise(ok => setTimeout(() => ok({ ok: false }), 90000))]);
      aide.disabled = false; aide.textContent = 'Préparer avec Parolia IA';
      if (r.ok && r.texte) { fiche().ia = r.texte; compterIA(); sauver(); if (ouverte()) riche.innerHTML = texteRiche(r.texte); } else toast('La fiche n\'a pas marché. Réessaie dans une minute.');
    } }, 'Préparer avec Parolia IA');
    corps.append(affiche(`img/scenes/${deux(b)}.webp`, `${livre(b).name} ${c}`, 'Lisez le chapitre ensemble, puis parlez de ces questions.'),
      el('ol', { class: 'sv-questions' }, QUESTIONS.map(q => el('li', {}, q))), aide, riche, el('h3', {}, 'Nos notes'), notes,
      el('button', { class: 'btn principal large', type: 'button', onclick: () => partagerTexte([`${livre(b).name} ${c}`, F.ia || (etat.fiches || {})[cle]?.ia ? texteSimple(fiche().ia) : QUESTIONS.map((q, i) => `${i + 1}. ${traduire(q)}`).join('\n'), notes.value.trim(), `${LIEN_APP}#v=${b}.${c}.1`].filter(Boolean).join('\n\n')) }, 'Envoyer au groupe'));
  }

  const h = $('#fMots'); if (h) h.onclick = () => { const p = numRef(versetFeuille.ref); fermerFeuille(); if (p) motAMot(...p); };
  return { motAMot, personnages, groupe };
})();
