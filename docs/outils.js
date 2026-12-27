/* Outils rangés derrière des portes existantes : vérifier un verset, deux versions côte à côte,
   noms à prononcer, partage par QR code, journal de gratitude. */
const OUTILS = (() => {
  const titreRef = (b, c, v, f) => `${livre(b).name} ${c}:${v}${f > v ? '-' + f : ''}`;
  const aller = (b, c, v) => { document.querySelectorAll('.eg-page,.al-feuille').forEach(x => x.remove()); ouvrirRef({ dataset: { b, c, v } }); };
  const affiche = (img, titre, texte) => el('div', { class: 'ct-affiche' }, el('img', { src: img, alt: '' }), el('div', {}, el('h3', {}, titre), el('p', {}, texte)));
  const chargerDans = (id, n) => id ? lireBible(id, n) : chargerLivre(n);
  const mots = t => sansAccent(t).replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);

  /* ================= Vérifier un verset ================= */
  // Part commune de deux suites de mots, dans l'ordre (plus longue suite commune)
  function communs(A, B) {
    const T = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1));
    for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    const pris = new Set(); let i = 0, j = 0;
    while (i < A.length && j < B.length) if (A[i] === B[j]) { pris.add(i); i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++;
    return pris;
  }
  // Ressemblance : 1 = mêmes mots dans le même ordre. Une citation peut n'être qu'un morceau du verset.
  function ressemblance(A, B) {
    const places = [...communs(B, A)]; if (!places.length || !A.length) return 0;
    return 2 * places.length / (A.length + places[places.length - 1] - places[0] + 1);
  }
  // Une référence écrite avec le texte (« … » Jean 3:16) est mise de côté
  function couper(saisie) {
    const R = trouverRefs(); let dite = null, texte = saisie;
    if (R) for (const [m, nom, c, v] of saisie.matchAll(R.re)) { const b = R.carte[nom.toLowerCase()]; if (b && v) { dite = [b, +c, +v]; texte = texte.replace(m, ' '); } }
    return { dite, A: mots(texte).slice(0, 120) };
  }
  async function chercher(A, avancer, id = versionActuelle().id) {
    const freq = new Map(), V0 = [];
    for (const l of LIVRES) {
      let chap; try { chap = await chargerDans(id, l.n); } catch (e) { continue; }
      chap.forEach((vs, c) => vs.forEach((t, v) => {
        const M = new Set(mots(t || '')); V0.push([l.n, c + 1, v + 1, M]);
        for (const a of A) if (M.has(a)) freq.set(a, (freq.get(a) || 0) + 1);
      }));
      avancer(l.n / 66); if (l.n % 6 === 0) await new Promise(ok => setTimeout(ok));
    }
    if (!V0.length) return null;
    // Les mots rares comptent plus que « le », « de », « et »
    const U = [...new Set(A)], poids = new Map(U.map(a => [a, Math.log(V0.length / (1 + (freq.get(a) || 0)))])), total = U.reduce((s, a) => s + poids.get(a), 0) || 1;
    const note = V0.map(([, , , M]) => U.reduce((s, a) => s + (M.has(a) ? poids.get(a) : 0), 0) / total);
    const bons = note.map((n, i) => {
      // une citation peut couvrir deux ou trois versets
      let best = [n, i, i];
      for (let k = 1; k < 3 && V0[i + k] && V0[i + k][1] === V0[i][1] && V0[i + k][0] === V0[i][0]; k++) {
        const s = U.reduce((x, a) => x + (V0.slice(i, i + k + 1).some(v => v[3].has(a)) ? poids.get(a) : 0), 0) / total;
        if (s > best[0] + .12) best = [s, i, i + k];
      }
      return best;
    }).sort((x, y) => y[0] - x[0]).slice(0, 6);
    const connus = U.filter(a => freq.get(a)).length / U.length;
    return bons.map(([s, i, j]) => ({ s, connus, b: V0[i][0], c: V0[i][1], v: V0[i][2], f: V0[j][2] }));
  }
  async function juger(saisie, avancer) {
    const { dite, A } = couper(saisie);
    if (A.length < 4) return { court: true };
    let pistes = await chercher(A, avancer); if (!pistes) return { reseau: true };
    // Presque aucun mot connu : la citation est sans doute dans une autre langue
    for (const id of ['', 'kjv', 'rv1909', 'livre']) {
      if (pistes[0].s > .5 || pistes[0].connus > .6) break;
      if (VERSIONS.find(v => v.id === id).lang !== versionActuelle().lang) pistes = await chercher(A, avancer, id) || pistes;
    }
    if (dite) pistes.push({ b: dite[0], c: dite[1], v: dite[2], f: dite[2] });
    const versions = [versionActuelle(), ...versionsPrincipales()].filter((v, i, t) => t.findIndex(x => x.id === v.id) === i);
    let best = null;
    for (const p of pistes.slice(0, 7)) for (const ver of versions) {
      let ch; try { ch = (await chargerDans(ver.id, p.b))[p.c - 1]; } catch (e) { continue; }
      if (!ch) continue;
      for (let f = p.v; f <= Math.min(p.v + 3, ch.length); f++) {
        const texte = ch.slice(p.v - 1, f).filter(Boolean).join(' '), r = ressemblance(A, mots(texte));
        // à ressemblance égale, on garde le passage le plus court
        if (!best || r > best.r + .02 || (r > best.r - .02 && best.b === p.b && best.c === p.c && p.v >= best.v && f <= best.f && f - p.v < best.f - best.v)) best = { ...p, f, r, ver, texte, ch };
      }
    }
    return { ...best, dite, A };
  }
  // Une page de Bible papier : le téléphone lit la photo lui-même, elle n'est envoyée nulle part
  let lecteur = null;
  const lectureOk = () => lecteur = lecteur || (async () => {
    if (!window.Tesseract) await new Promise((ok, non) => { const s = document.createElement('script'); s.src = 'lib/ocr/tesseract.min.js?v=7'; s.onload = ok; s.onerror = () => { s.remove(); non(new Error('reseau')); }; document.head.append(s); });
    const base = new URL('lib/ocr/', location.href).href, faire = coeur => Tesseract.createWorker('fra', 1, { workerPath: base + 'worker.min.js', corePath: base + coeur, langPath: base.replace(/\/$/, ''), workerBlobURL: false, gzip: true });
    try { return await faire('tesseract-core-simd-lstm.wasm.js'); } catch (e) { return faire('tesseract-core-lstm.wasm.js'); }
  })().catch(e => { lecteur = null; throw e; });
  function photo(champ, bouton, ouverte) {
    let occupe = false;
    const texte = el('span', {}, 'Photographier une Bible papier');
    const lire = async f => {
      if (occupe) return; occupe = true; texte.textContent = 'Je lis la photo…';
      try {
        const lit = await lectureOk(), img = await createImageBitmap(f), k = Math.min(1, 2000 / Math.max(img.width, img.height)), t = el('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) });
        t.getContext('2d').drawImage(img, 0, 0, t.width, t.height);
        const { data } = await lit.recognize(t); if (!ouverte()) return;
        const lu = data.text.replace(/-\n/g, '').replace(/\s+/g, ' ').replace(/\b\d+\b/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, 900);
        if (mots(lu).length < 4) toast('Je n\'arrive pas à lire. Approche-toi d\'un seul verset, avec de la lumière.'); else { champ.value = lu; bouton.click(); }
      } catch (e) { toast(navigator.onLine === false ? 'Connecte-toi à internet une première fois' : 'La photo n\'a pas pu être lue'); }
      texte.textContent = 'Photographier une Bible papier'; occupe = false;
    };
    return el('div', { class: 'ou-photos' },
      el('button', { class: 'btn large ou-photo', type: 'button', onclick: () => prendreImage(lire, 'environment') }, svgIc('i-camera'), texte),
      el('button', { class: 'btn large ou-photo', type: 'button', onclick: () => prendreImage(lire) }, svgIc('i-image'), el('span', {}, 'Photo de ma galerie')));
  }
  function verifier(depart = '') {
    const { corps, ouverte } = pageCulte('Vérifier un verset');
    const champ = el('textarea', { class: 'at-champ', rows: 4, maxlength: 900, placeholder: 'Colle ici le verset vu sur internet ou entendu…' }); champ.value = depart;
    const sortie = el('div', { class: 'ou-sortie', 'aria-live': 'polite' }), bouton = el('button', { class: 'btn principal large', type: 'button' }, 'Vérifier');
    corps.append(affiche('img/scenes/60.webp', 'Est-ce vraiment dans la Bible ?', 'Parolia compare avec la vraie Bible, sans intelligence artificielle.'), champ, bouton, photo(champ, bouton, ouverte), sortie);
    bouton.onclick = async () => {
      if (bouton.disabled) return;
      bouton.disabled = true; const barre = el('i'); sortie.replaceChildren(el('div', { class: 'ou-barre' }, barre));
      const r = await juger(champ.value, p => barre.style.width = p * 100 + '%').catch(() => ({ reseau: true }));
      bouton.disabled = false; if (!ouverte()) return;
      if (r.court) { sortie.replaceChildren(el('p', {}, 'Écris au moins quatre mots du verset.')); return; }
      if (r.reseau) { sortie.replaceChildren(el('p', {}, 'Connecte-toi à internet une première fois')); return; }
      if (!r.texte || r.r < .5) {
        sortie.replaceChildren(el('div', { class: 'ou-avis non' }, el('b', {}, 'Je ne trouve pas ce verset'), el('p', {}, 'Il n\'est dans aucune des versions vérifiées. Attention : une Bible récente (Segond 21, Semeur, TOB) peut le dire avec d\'autres mots.')),
          r.texte && r.r > .3 ? el('div', { class: 'ou-carte' }, el('small', {}, 'Le verset le plus proche'), el('p', { 'data-brut': '', dir: 'auto' }, r.texte), el('button', { class: 'btn', type: 'button', onclick: () => aller(r.b, r.c, r.v) }, titreRef(r.b, r.c, r.v, r.f))) : '');
        return;
      }
      const exact = r.r > .97, bonneRef = !r.dite || (r.dite[0] === r.b && r.dite[1] === r.c && r.dite[2] >= r.v && r.dite[2] <= r.f);
      // Les mots du vrai verset qui manquent ou qui changent dans la citation
      const M = r.texte.split(/\s+/), plats = M.map(m => mots(m)), suite = plats.flat(), pris = communs(suite, r.A); let k = 0;
      const vrai = el('p', { class: 'et-texte', 'data-brut': '', dir: 'auto' }, M.flatMap((m, i) => { const n = plats[i].length, ok = !n || plats[i].every((_, x) => pris.has(k + x)); k += n; return [ok ? m : el('mark', {}, m), ' ']; }));
      const autour = (de, a) => el('p', { class: 'ou-autour', 'data-brut': '', dir: 'auto' }, r.ch.slice(de, a).flatMap((t, i) => t ? [el('sup', {}, String(de + i + 1)), t + ' '] : []));
      sortie.replaceChildren(
        el('div', { class: 'ou-avis ' + (exact ? 'oui' : 'presque') }, el('b', {}, exact ? 'Oui, c\'est exact' : 'Presque : des mots changent'), el('p', {}, exact ? 'Ces mots sont bien dans la Bible.' : 'Le verset existe. Les mots en couleur sont différents ou oubliés.')),
        bonneRef ? '' : el('div', { class: 'ou-avis presque' }, el('b', {}, 'La référence n\'est pas la bonne'), el('p', {}, `${titreRef(...r.dite)} → ${titreRef(r.b, r.c, r.v, r.f)}`)),
        el('div', { class: 'ou-carte' }, el('h3', {}, titreRef(r.b, r.c, r.v, r.f)), el('small', { 'data-brut': '' }, r.ver.nom),
          r.v > 1 ? autour(Math.max(0, r.v - 3), r.v - 1) : '', vrai, r.f < r.ch.length ? autour(r.f, r.f + 2) : '',
          el('button', { class: 'btn principal large', type: 'button', onclick: () => aller(r.b, r.c, r.v) }, 'Lire tout le chapitre')));
    };
    if (depart) bouton.click();
  }

  /* ================= Deux versions côte à côte ================= */
  async function deuxVersions(b, c) {
    const { corps, ouverte } = pageCulte(`${livre(b).name} ${c}`); corps.classList.add('large');
    const ici = versionActuelle(), choix = [ici, ...versionsPrincipales(), ...VERSIONS.filter(v => v.z)].filter((v, i, t) => t.indexOf(v) === i);
    const cote = [ici.id, etat.version2 ?? choix.find(v => v !== ici).id]; if (cote[1] === cote[0]) cote[1] = choix.find(v => v !== ici).id;
    const table = el('div', { class: 'ou-deux' });
    const liste = k => el('select', { class: 'r-champ', 'data-brut': '', 'aria-label': 'Version', onchange: e => { cote[k] = e.target.value; if (k) { etat.version2 = cote[1]; sauver(); } dessiner(); } }, choix.map(v => el('option', { value: v.id, ...(v.id === cote[k] ? { selected: '' } : {}) }, v.nom)));
    const dessiner = async () => {
      const T = await Promise.all(cote.map(async id => { try { return (await chargerDans(id, b))[c - 1] || []; } catch (e) { return null; } })); if (!ouverte()) return;
      const note = v => (etat.notesV || {})[titreRef(b, c, v)]?.t;
      const cel = (k, v) => { const ver = VERSIONS.find(x => x.id === cote[k]), t = T[k]?.[v - 1]; return el('p', { class: 'et-texte', 'data-brut': '', lang: ver.lang, dir: ver.rtl ? 'rtl' : 'ltr' }, el('sup', {}, String(v)), t || '…'); };
      const n = Math.max(...T.map(t => t?.length || 0));
      table.replaceChildren(liste(0), liste(1), ...(n ? [] : [el('p', { class: 'ou-note' }, 'Ce livre n\'est pas encore gardé sur ton appareil.')]),
        ...Array.from({ length: n }, (_, i) => [cel(0, i + 1), cel(1, i + 1), note(i + 1) ? el('p', { class: 'ou-note', 'data-brut': '' }, note(i + 1)) : '']).flat().filter(Boolean));
    };
    corps.append(table); dessiner();
  }

  /* ================= Noms à prononcer ================= */
  let noms = null;
  async function nomsDe(b, c) {
    if (!noms) noms = new Set((await ETUDE.charger('etude')).n);
    const vus = new Map();
    ((await chargerLivre(b))[c - 1] || []).forEach((t, i) => { for (const m of (t || '').matchAll(/[A-Za-zÀ-ÿœŒ]+(?:-[A-Za-zÀ-ÿœŒ]+)*/g)) if (noms.has(m[0]) && !vus.has(m[0])) vus.set(m[0], i + 1); });
    return [...vus];
  }
  function prononcer(b, c, L) {
    const { corps } = pageCulte('Noms à prononcer', taireVoix);
    const lire = (nom, lent, bouton) => { const v = V.vitesse; taireVoix(); V.vitesse = lent ? .55 : .9; dire(nom.replace(/-/g, ' '), () => bouton.classList.remove('on'), 'fr-FR'); V.vitesse = v; corps.querySelectorAll('.on').forEach(x => x.classList.remove('on')); bouton.classList.add('on'); };
    corps.append(affiche('img/scenes/63.webp', `${livre(b).name} ${c}`, 'Touche un nom pour l\'entendre. « Lentement » le dit plus doucement.'),
      el('div', { class: 'et-lieux' }, L.map(([nom, v]) => el('div', { class: 'et-lieu ou-nom' },
        el('button', { type: 'button', onclick: e => lire(nom, false, e.currentTarget) }, el('i', {}, svgIc('i-hp')), el('span', {}, el('b', { 'data-brut': '' }, nom), el('small', {}, `Verset ${v}`))),
        el('button', { class: 'et-verset', type: 'button', onclick: e => lire(nom, true, e.currentTarget) }, 'Lentement')))),
      el('p', { class: 'petit' }, 'La voix est celle de ton appareil : elle lit à la française.'));
  }

  /* ================= Partager par QR code ================= */
  async function qr(v) {
    const p = numRef(v.ref); if (!p) { toast('Ce verset ne peut pas être partagé en QR code'); return; }
    if (!window.qrcode) await new Promise(ok => { const s = document.createElement('script'); s.src = 'lib/qr/qrcode.js?v=2.0.4'; s.onload = s.onerror = ok; document.head.append(s); });
    if (!window.qrcode) { toast('Connecte-toi à internet une première fois'); return; }
    const { corps } = pageCulte('Partager par QR code'), toile = el('canvas', { class: 'ou-qr', width: 900, height: 900, role: 'img', 'aria-label': 'QR code' });
    let lien; const bible = el('select', { class: 'r-champ' }, el('option', { value: '-' }, 'Dans la langue de son téléphone'), VERSIONS.map(x => el('option', { value: x.id, 'data-brut': '' }, `${x.langue} · ${x.nom}`)));
    const tracer = () => {
      lien = `${LIEN_APP}#v=${p.join('.')}${bible.value === '-' ? '' : '.' + (bible.value || 'lsg')}`;
      const q = qrcode(0, 'M'); q.addData(lien); q.make();
      const n = q.getModuleCount(), x = toile.getContext('2d'), pas = Math.floor(780 / n), m = (900 - pas * n) / 2;
      x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 900); x.fillStyle = '#14245c';
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect(m + j * pas, m + i * pas, pas, pas);
    };
    bible.onchange = tracer; tracer();
    corps.append(el('div', { class: 'ou-billet' }, toile, el('h3', { 'data-brut': '' }, v.ref), el('p', { 'data-brut': '', dir: 'auto' }, v.text)), el('p', { class: 'petit' }, 'Ton ami ouvre l\'appareil photo, vise le carré, et le verset s\'ouvre chez lui.'),
      el('label', { class: 'petit' }, 'Quelle Bible verra-t-il ?', bible),
      el('button', { class: 'btn principal large', type: 'button', onclick: () => toile.toBlob(async i => { if (!(await partagerFichier(new File([i], 'parolia_qr.png', { type: 'image/png' }), `${v.ref} · ${lien}`))) telecharger(i, 'parolia_qr.png', 'Fichier enregistré'); }) }, 'Envoyer l\'image'));
  }
  // Le lien d'un QR code : #v=livre.chapitre.verset[.version]
  function ouvrirLien(h) {
    const m = /^#v=(\d+)\.(\d+)\.(\d+)(?:\.([\w-]+))?$/.exec(h), l = m && livre(+m[1]);
    if (!m || !l.name || +m[2] < 1 || +m[2] > l.chapters) return false;
    const id = m[4] === 'lsg' ? '' : m[4];
    if (id != null && VERSIONS.some(v => v.id === id) && id !== versionActuelle().id) { etat.version = id; sauver(); toast(`Version : ${versionActuelle().nom} 📖`); }
    ouvrirRef({ dataset: { b: +m[1], c: +m[2], v: +m[3] } }); return true;
  }

  /* ================= Journal de gratitude ================= */
  // Des mots de la personne vers un verset qui leur répond
  const THEMES = [
    [/famil|parent|papa|maman|pere|mere|frere|soeur|enfant|fils|fille|bebe|mari|femme/, [19, 127, 3]],
    [/sant|gueri|malad|soin|docteur|medecin|hopital|corps/, [19, 103, 3]],
    [/ami|copain|copine|voisin/, [20, 17, 17]],
    [/manger|repas|nourriture|pain|faim|cuisine/, [40, 6, 11]],
    [/travail|argent|salaire|metier|client|projet/, [50, 4, 19]],
    [/ecole|examen|note|apprendre|etude|classe|livre|idee/, [20, 2, 6]],
    [/paix|calme|dormi|sommeil|repos|nuit/, [50, 4, 7]],
    [/proteg|danger|voyage|route|accident|sauve/, [19, 121, 7]],
    [/nature|soleil|pluie|ciel|mer|arbre|fleur|beau/, [1, 1, 31]],
    [/pardon|peche|jesus|croix|salut|grace/, [49, 1, 7]],
    [/jour|matin|reveil|vie|vivant|anniversaire/, [19, 118, 24]]
  ];
  const AUTRES = [[19, 103, 2], [52, 5, 18], [59, 1, 17], [19, 107, 1]];
  function gratitude() {
    const { corps, ouverte } = pageCulte('Journal de gratitude');
    const merci = () => (etat.merci = etat.merci || []);
    const dessiner = () => {
      const champ = el('textarea', { class: 'at-champ', rows: 3, maxlength: 400, placeholder: 'Aujourd\'hui, je dis merci pour…' });
      const auj = merci().filter(x => jourCle(new Date(x.d)) === jourCle()).length;
      corps.replaceChildren(affiche('img/scenes/29.webp', 'Merci Seigneur', auj ? `Déjà ${auj} merci aujourd'hui.` : 'Écris une chose, même petite. Parolia te donne un verset qui lui répond.'), champ,
        el('button', { class: 'btn principal large', type: 'button', onclick: () => {
          const t = champ.value.trim(); if (!t) { champ.focus(); return; }
          const plat = sansAccent(t), th = langueChoisie() === 'fr' && THEMES.find(([re]) => re.test(plat));
          merci().push({ t, d: Date.now(), v: th ? th[1] : AUTRES[merci().length % AUTRES.length] }); sauver(); vibrer(15); dessiner();
        } }, 'Garder ce merci'),
        ...[...merci()].reverse().slice(0, 60).map(x => {
          const verset = el('p', { class: 'ou-autour', 'data-brut': '', dir: 'auto' }), [b, c, v] = x.v;
          chapitreLangue(b, c).then(ch => { if (ouverte()) verset.textContent = `« ${ch[v - 1]} »`; }).catch(() => {});
          return el('article', { class: 'ou-carte' }, el('small', {}, new Date(x.d).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' })), el('p', { class: 'ou-merci', 'data-brut': '', dir: 'auto' }, x.t), verset,
            el('div', { class: 'ou-bas' }, el('button', { class: 'et-verset', type: 'button', onclick: () => aller(b, c, v) }, titreRef(b, c, v)), el('button', { class: 'et-verset', type: 'button', 'aria-label': 'Effacer', onclick: () => { if (confirm('Effacer ce merci ?')) { etat.merci = merci().filter(y => y !== x); sauver(); dessiner(); } } }, '✕')));
        }));
      corps.parentElement.scrollTop = 0;
    };
    dessiner();
  }

  const b = $('#fQr'); if (b) b.onclick = () => { const v = versetFeuille; fermerFeuille(); qr(v); };
  return { verifier, juger, deuxVersions, nomsDe, prononcer, qr, ouvrirLien, gratitude };
})();
