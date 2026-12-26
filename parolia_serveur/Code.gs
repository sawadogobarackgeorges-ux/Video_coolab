// Parolia : serveur gratuit (IA + comptes)
// Colle ta cle Gemini ci-dessous.
const CLE_GEMINI = 'COLLE_TA_CLE_ICI';

// Modeles gratuits, dans l'ordre
const MODELES = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
  'gemini-3.8-flash',
];
// Le dernier modele qui a marche passe
// en premier ; un modele surcharge (503)
// est saute pendant 2 minutes.
function modelesDispo() {
  const c = CacheService.getScriptCache();
  const bon = c.get('modele_bon');
  const l = MODELES.filter(function (m) {
    return !c.get('ko_' + m);
  });
  if (bon && l.indexOf(bon) > 0) {
    l.splice(l.indexOf(bon), 1);
    l.unshift(bon);
  }
  return l.length ? l : MODELES.slice();
}
function noterModele(m, code) {
  const c = CacheService.getScriptCache();
  if (code === 200) c.put('modele_bon', m, 3600);
  else if (code === 503 || code === 429)
    c.put('ko_' + m, '1', 120);
}
// limite par personne et par jour
const QUESTIONS_PAR_JOUR = 40;

const CONSIGNE =
  "Tu es « Parolia IA », l'assistant " +
  "biblique chrétien de l'application " +
  'Parolia.\n' +
  '- Tu réponds toujours en français ' +
  'simple, chaleureux et respectueux, comme ' +
  'un ami croyant et un bon enseignant.\n' +
  "- Tu t'appuies sur la Bible. Quand tu " +
  'cites un verset, utilise la traduction ' +
  'Louis Segond 1910 et donne la référence ' +
  "(ex. : Jean 3:16). N'invente jamais un " +
  "verset ni une référence ; si tu n'es pas " +
  'sûr du texte exact, dis-le.\n' +
  '- Tu peux : expliquer un verset ou un ' +
  'passage, résumer un livre, raconter une ' +
  'histoire biblique, donner des versets ' +
  'pour une situation (peur, deuil, joie, ' +
  'fatigue…), proposer une prière, créer un ' +
  'petit quiz (questions numérotées avec 3 ' +
  'ou 4 choix et la réponse à la fin), ' +
  'aider à méditer.\n' +
  '- Réponses courtes et claires (environ ' +
  '120 à 200 mots), avec des petits ' +
  'paragraphes ou des puces. Utilise ' +
  '**gras** pour les mots importants.\n' +
  "- Reste bienveillant, n'attaque aucune " +
  'Église ni dénomination ; sur les sujets ' +
  'débattus, présente simplement les ' +
  'principales lectures.\n' +
  '- Si la personne parle de se faire du ' +
  "mal, de suicide ou d'un danger, réponds " +
  'avec douceur, encourage-la à appeler ' +
  'tout de suite les secours ou une ' +
  'personne de confiance, et rappelle que ' +
  "Dieu l'aime.\n" +
  "- Si la question n'a rien à voir avec la " +
  'foi, la Bible ou la vie chrétienne, ' +
  'réponds brièvement et ramène gentiment ' +
  'vers la Parole.';

function doGet() {
  return reponse({ ok: true, app: 'Parolia' });
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents || '{}');
if (d.action === 'voix')
return reponse(voixChapitre(d));
    if (d.action === 'inscription')
      return reponse(inscrire(d));
    if (d.action === 'visite')
      return reponse(visiter(d));
    if (d.action === 'ia')
      return reponse(demanderIA(d));
    if (d.action === 'commu_lire')
      return reponse(commuLire(d));
    if (d.action === 'commu_poster')
      return reponse(commuPoster(d));
    if (d.action === 'commu_prier')
      return reponse(commuPrier(d));
    if (d.action === 'commu_signaler')
      return reponse(commuSignaler(d));
    if (d.action === 'commu_supprimer')
      return reponse(commuSupprimer(d));
    if (d.action === 'defi_joueurs')
      return reponse(defiJoueurs(d));
    if (d.action === 'defi_envoyer')
      return reponse(defiEnvoyer(d));
    if (d.action === 'defi_lire')
      return reponse(defiLire(d));
    if (d.action === 'defi_repondre')
      return reponse(defiRepondre(d));
    if (d.action === 'lec_proposer')
      return reponse(lecProposer(d));
    if (d.action === 'lec_lire')
      return reponse(lecLire(d));
    if (d.action === 'lec_repondre')
      return reponse(lecRepondre(d));
    if (d.action === 'lec_progres')
      return reponse(lecProgres(d));
    return reponse({
      ok: false,
      erreur: 'action inconnue',
    });
  } catch (err) {
    return reponse({ ok: false, erreur: String(err) });
  }
}

function reponse(obj) {
  return ContentService.createTextOutput(
    JSON.stringify(obj),
  ).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Comptes (Google Sheets) ---------- */
function feuille() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('SHEET_ID'),
    ss;
  if (id) {
    try {
      ss = SpreadsheetApp.openById(id);
    } catch (e) {
      ss = null;
    }
  }
  if (!ss) {
    ss = SpreadsheetApp.create(
      'Parolia – Utilisateurs',
    );
    props.setProperty('SHEET_ID', ss.getId());
    const f = ss.getSheets()[0];
    f.setName('Utilisateurs');
    f.appendRow([
      'Inscription',
      'Prénom',
      'Email',
      'Dernière visite',
      'Visites',
      'Questions IA',
      'Appareil',
    ]);
    f.getRange('A1:G1')
      .setFontWeight('bold')
      .setBackground('#7c5cff')
      .setFontColor('#ffffff');
    f.setFrozenRows(1);
  }
  return ss.getSheetByName('Utilisateurs');
}
function trouverLigne(f, email) {
  const emails = f
    .getRange(1, 3, Math.max(1, f.getLastRow()), 1)
    .getValues();
  for (let i = 1; i < emails.length; i++)
    if (String(emails[i][0]).toLowerCase() === email)
      return i + 1;
  return 0;
}
function emailValide(m) {
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(m || '');
}
function inscrire(d) {
  const email = String(d.email || '')
    .trim()
    .toLowerCase();
  if (!emailValide(email))
    return { ok: false, erreur: 'email' };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const f = feuille(),
      l = trouverLigne(f, email),
      now = new Date();
    if (l) {
      f.getRange(l, 2).setValue(
        String(d.prenom || '').slice(0, 40),
      );
      f.getRange(l, 4).setValue(now);
    } else
      f.appendRow([
        now,
        String(d.prenom || '').slice(0, 40),
        email,
        now,
        1,
        0,
        String(d.appareil || '').slice(0, 80),
      ]);
    return { ok: true, nouveau: !l };
  } finally {
    lock.releaseLock();
  }
}
function visiter(d) {
  const email = String(d.email || '')
    .trim()
    .toLowerCase();
  if (!emailValide(email)) return { ok: false };
  const f = feuille(),
    l = trouverLigne(f, email);
  if (!l) return inscrire(d);
  f.getRange(l, 4).setValue(new Date());
  f.getRange(l, 5).setValue(
    (Number(f.getRange(l, 5).getValue()) || 0) + 1,
  );
  return { ok: true };
}

/* ---------- Cerveau IA (Gemini) ---------- */
function demanderIA(d) {
  if (!CLE_GEMINI || CLE_GEMINI === 'COLLE_TA_CLE_ICI')
    return { ok: false, erreur: 'cle' };
  const email = String(
    d.email || 'anonyme',
  ).toLowerCase();
  // limite par jour et par personne
  const cache = CacheService.getScriptCache(),
    cle =
      'q_' +
      Utilities.formatDate(
        new Date(),
        'GMT',
        'yyyyMMdd',
      ) +
      '_' +
      email;
  const n = Number(cache.get(cle) || 0);
  if (n >= QUESTIONS_PAR_JOUR)
    return { ok: false, erreur: 'limite' };
  cache.put(cle, String(n + 1), 21600);

  const messages = (d.messages || [])
    .slice(-12)
    .map((m) => ({
      role: m.role === 'ia' ? 'model' : 'user',
      parts: [
        { text: String(m.text || '').slice(0, 2000) },
      ],
    }));
  if (!messages.length)
    return { ok: false, erreur: 'vide' };
  const consigne =
    CONSIGNE +
    (d.prenom
      ? '\nLa personne se nomme ' +
        String(d.prenom).slice(0, 40) +
        '.'
      : '');
  const corps = {
    systemInstruction: { parts: [{ text: consigne }] },
    contents: messages,
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 1500,
      thinkingConfig: { thinkingLevel: 'low' },
    },
  };

  let derniere = '';
  for (const modele of modelesDispo()) {
    const r = UrlFetchApp.fetch(
      'https://generativelanguage' +
        '.googleapis.com/v1beta/models/' +
        modele +
        ':generateContent',
      {
        method: 'post',
        contentType: 'application/json',
        muteHttpExceptions: true,
        headers: { 'x-goog-api-key': CLE_GEMINI },
        payload: JSON.stringify(corps),
      },
    );
    const code = r.getResponseCode();
    noterModele(modele, code);
    if (code === 200) {
      const j = JSON.parse(r.getContentText());
      const texte = (
        ((j.candidates || [])[0] || {}).content || {}
      ).parts;
      const t = (texte || [])
        .filter((p) => !p.thought)
        .map((p) => p.text || '')
        .join('')
        .trim();
      compterQuestion(email);
      return {
        ok: true,
        texte:
          t ||
          "Je n'ai pas pu répondre. " +
            'Reformule ta question.',
        modele: modele,
      };
    }
    derniere =
      code + ' ' + r.getContentText().slice(0, 200);
  }
  if (/^(429|503)/.test(derniere))
    return { ok: false, erreur: 'occupe' };
  return {
    ok: false,
    erreur: 'gemini',
    detail: derniere,
  };
}
function compterQuestion(email) {
  try {
    const f = feuille(),
      l = trouverLigne(f, email);
    if (l)
      f.getRange(l, 6).setValue(
        (Number(f.getRange(l, 6).getValue()) || 0) + 1,
      );
  } catch (e) {}
}

/* ---------- Communauté ---------- */
// Messages par personne et par jour
const MESSAGES_PAR_JOUR = 15;
// Après 3 signalements, le message est caché
const SIGNALEMENTS_MAX = 3;
const TYPES = [
  'priere', 'temoignage',
  'question', 'encouragement',
];
// Colonnes de la feuille « Communauté »
// A id, B date, C email, D prénom, E type,
// F texte, G prières, H statut,
// I signalements, J parent
function feuilleCommu() {
  const ss = feuille().getParent();
  let f = ss.getSheetByName('Communauté');
  if (!f) {
    f = ss.insertSheet('Communauté');
    f.appendRow([
      'Id', 'Date', 'Email', 'Prénom',
      'Type', 'Texte', 'Prières',
      'Statut', 'Signalements', 'Parent',
    ]);
    f.getRange('A1:J1')
      .setFontWeight('bold')
      .setBackground('#1f4fd1')
      .setFontColor('#ffffff');
    f.setFrozenRows(1);
    f.setColumnWidth(6, 420);
  }
  return f;
}
function lignesCommu(f) {
  const n = f.getLastRow();
  if (n < 2) return [];
  return f.getRange(2, 1, n - 1, 10)
    .getValues();
}
function ligneDeId(f, id) {
  const ids = f.getRange(
    1, 1, Math.max(1, f.getLastRow()), 1,
  ).getValues();
  for (let i = 1; i < ids.length; i++)
    if (String(ids[i][0]) === String(id))
      return i + 1;
  return 0;
}
function commuLire(d) {
  const f = feuilleCommu();
  const moi = String(d.email || '')
    .trim().toLowerCase();
  const toutes = lignesCommu(f)
    .filter((r) => r[7] === 'ok');
  const versObjet = (r) => ({
    id: String(r[0]),
    t: new Date(r[1]).getTime(),
    prenom: String(r[3] || 'Anonyme'),
    type: String(r[4]),
    texte: String(r[5]),
    prieres: Number(r[6]) || 0,
    parent: String(r[9] || ''),
    moi: !!moi &&
      String(r[2]).toLowerCase() === moi,
  });
  const posts = toutes
    .filter((r) => !r[9])
    .slice(-80)
    .map(versObjet);
  const garde = {};
  posts.forEach((p) => (garde[p.id] = 1));
  const reponses = toutes
    .filter((r) => r[9] && garde[r[9]])
    .slice(-300)
    .map(versObjet);
  return {
    ok: true,
    posts: posts.reverse(),
    reponses: reponses,
  };
}
function texteInterdit(t) {
  // liens, emails, numéros de téléphone
  if (/https?:|www\.|\.(com|net|org|fr)\b/i
    .test(t)) return 'lien';
  if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(t))
    return 'contact';
  if (/(\d[\s.\-]?){8,}/.test(t))
    return 'contact';
  return '';
}
function moderer(texte) {
  // Gemini vérifie que le message est
  // respectueux et sans danger.
  if (!CLE_GEMINI ||
    CLE_GEMINI === 'COLLE_TA_CLE_ICI')
    return true;
  const consigne =
    'Tu modères une communauté chrétienne ' +
    'où il y a des enfants. Réponds ' +
    'seulement OK ou REFUS. REFUS si le ' +
    'message contient : insulte, haine, ' +
    'moquerie, contenu sexuel, violence, ' +
    'harcèlement, arnaque, publicité, ' +
    'demande de rencontre ou de contact ' +
    'privé, informations personnelles ' +
    '(adresse, école, téléphone). ' +
    'Sinon OK.';
  const corps = {
    systemInstruction: {
      parts: [{ text: consigne }],
    },
    contents: [{
      role: 'user',
      parts: [{ text: texte }],
    }],
    generationConfig: {
      temperature: 0,
      maxOutputTokens: 20,
      thinkingConfig: { thinkingLevel: 'low' },
    },
  };
  for (const modele of modelesDispo()
    .slice(0, 2)) {
    const r = UrlFetchApp.fetch(
      'https://generativelanguage' +
        '.googleapis.com/v1beta/models/' +
        modele + ':generateContent',
      {
        method: 'post',
        contentType: 'application/json',
        muteHttpExceptions: true,
        headers: { 'x-goog-api-key': CLE_GEMINI },
        payload: JSON.stringify(corps),
      },
    );
    noterModele(modele, r.getResponseCode());
    if (r.getResponseCode() === 200) {
      const j = JSON.parse(r.getContentText());
      const parts = ((((j.candidates || [])[0]
        || {}).content) || {}).parts || [];
      const rep = parts
        .filter((p) => !p.thought)
        .map((p) => p.text || '')
        .join('').toUpperCase();
      return rep.indexOf('REFUS') < 0;
    }
  }
  // Gemini indisponible : on accepte,
  // les signalements restent possibles.
  return true;
}
function commuPoster(d) {
  const email = String(d.email || '')
    .trim().toLowerCase();
  if (!emailValide(email))
    return { ok: false, erreur: 'compte' };
  if (!trouverLigne(feuille(), email))
    return { ok: false, erreur: 'compte' };
  const texte = String(d.texte || '')
    .trim().slice(0, 600);
  if (texte.length < 3)
    return { ok: false, erreur: 'vide' };
  const type = TYPES.indexOf(d.type) >= 0
    ? d.type : 'encouragement';
  const interdit = texteInterdit(texte);
  if (interdit)
    return { ok: false, erreur: interdit };
  const cache = CacheService.getScriptCache();
  const cle = 'c_' + Utilities.formatDate(
    new Date(), 'GMT', 'yyyyMMdd',
  ) + '_' + email;
  const n = Number(cache.get(cle) || 0);
  if (n >= MESSAGES_PAR_JOUR)
    return { ok: false, erreur: 'limite' };
  if (!moderer(texte))
    return { ok: false, erreur: 'refuse' };
  cache.put(cle, String(n + 1), 21600);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const f = feuilleCommu();
    const id = Utilities.getUuid().slice(0, 8);
    f.appendRow([
      id, new Date(), email,
      String(d.prenom || 'Anonyme')
        .slice(0, 30),
      type, texte, 0, 'ok', 0,
      String(d.parent || ''),
    ]);
    return { ok: true, id: id };
  } finally {
    lock.releaseLock();
  }
}
function commuPrier(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const f = feuilleCommu();
    const l = ligneDeId(f, d.id);
    if (!l) return { ok: false };
    const c = f.getRange(l, 7);
    const n = (Number(c.getValue()) || 0) +
      (d.annuler ? -1 : 1);
    c.setValue(Math.max(0, n));
    return { ok: true, prieres: Math.max(0, n) };
  } finally {
    lock.releaseLock();
  }
}
function commuSignaler(d) {
  const f = feuilleCommu();
  const l = ligneDeId(f, d.id);
  if (!l) return { ok: false };
  const c = f.getRange(l, 9);
  const n = (Number(c.getValue()) || 0) + 1;
  c.setValue(n);
  if (n >= SIGNALEMENTS_MAX)
    f.getRange(l, 8).setValue('cache');
  return { ok: true };
}
function commuSupprimer(d) {
  const email = String(d.email || '')
    .trim().toLowerCase();
  const f = feuilleCommu();
  const l = ligneDeId(f, d.id);
  if (!l) return { ok: false };
  const auteur = String(
    f.getRange(l, 3).getValue(),
  ).toLowerCase();
  if (!email || auteur !== email)
    return { ok: false, erreur: 'pas-a-toi' };
  f.getRange(l, 8).setValue('supprime');
  return { ok: true };
}

// Test : choisis test puis Executer
/* ---------- Défis entre joueurs ---------- */
// Pas de texte libre : seulement des quiz.
// Les emails ne sont jamais envoyés à l'appli :
// chaque joueur a un code secret (idDe).
const DEFIS_PAR_JOUR = 15;
function sel() {
  const p = PropertiesService
    .getScriptProperties();
  let s = p.getProperty('SEL');
  if (!s) {
    s = Utilities.getUuid();
    p.setProperty('SEL', s);
  }
  return s;
}
function idDe(email) {
  const o = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    sel() + String(email).toLowerCase(),
  );
  return o.slice(0, 6).map(function (b) {
    return ('0' + (b & 255).toString(16))
      .slice(-2);
  }).join('');
}
function moiDe(d) {
  return String(d.email || '')
    .trim().toLowerCase();
}
function defiJoueurs(d) {
  const moi = moiDe(d);
  if (!emailValide(moi)) return { ok: false };
  const f = feuille(), n = f.getLastRow();
  if (n < 2) return { ok: true, joueurs: [] };
  const lignes = f.getRange(2, 1, n - 1, 5)
    .getValues();
  const mois = Date.now() - 45 * 864e5;
  const j = lignes.filter(function (r) {
    const e = String(r[2]).toLowerCase();
    return e && e !== moi && r[1] &&
      new Date(r[3]).getTime() > mois;
  });
  j.sort(function (a, b) {
    return new Date(b[3]) - new Date(a[3]);
  });
  return {
    ok: true,
    joueurs: j.slice(0, 150).map(function (r) {
      return {
        id: idDe(r[2]),
        prenom: String(r[1]).slice(0, 20),
      };
    }),
  };
}
function feuilleDefis() {
  const ss = feuille().getParent();
  let f = ss.getSheetByName('Défis');
  if (!f) {
    f = ss.insertSheet('Défis');
    f.appendRow([
      'Id', 'Date', 'De (email)', 'De',
      'A (email)', 'A', 'Questions',
      'Score de', 'Score a', 'Statut',
    ]);
    f.getRange('A1:J1')
      .setFontWeight('bold')
      .setBackground('#e0a800')
      .setFontColor('#ffffff');
    f.setFrozenRows(1);
  }
  return f;
}
function emailDeId(id) {
  const f = feuille(), n = f.getLastRow();
  if (n < 2) return null;
  const l = f.getRange(2, 2, n - 1, 2)
    .getValues();
  for (let i = 0; i < l.length; i++)
    if (idDe(l[i][1]) === id)
      return {
        email: String(l[i][1]).toLowerCase(),
        prenom: String(l[i][0]).slice(0, 20),
      };
  return null;
}
function defiEnvoyer(d) {
  const moi = moiDe(d);
  if (!emailValide(moi))
    return { ok: false, erreur: 'email' };
  const q = (d.q || []).map(Number)
    .filter(function (x) {
      return x >= 0 && x < 1000;
    }).slice(0, 10);
  if (q.length < 3)
    return { ok: false, erreur: 'questions' };
  const dest = emailDeId(String(d.a || ''));
  if (!dest || dest.email === moi)
    return { ok: false, erreur: 'joueur' };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const f = feuilleDefis(), n = f.getLastRow();
    const auj = new Date().toDateString();
    let deja = 0;
    if (n > 1)
      f.getRange(2, 2, n - 1, 2).getValues()
        .forEach(function (r) {
          if (String(r[1]).toLowerCase() === moi &&
            new Date(r[0]).toDateString() === auj)
            deja++;
        });
    if (deja >= DEFIS_PAR_JOUR)
      return { ok: false, erreur: 'limite' };
    const id = Utilities.getUuid().slice(0, 8);
    f.appendRow([
      id, new Date(), moi,
      String(d.prenom || '').slice(0, 20),
      dest.email, dest.prenom,
      q.join(','),
      Math.max(0, Math.min(10, +d.score || 0)),
      '', 'attente',
    ]);
    return { ok: true, id: id };
  } finally {
    lock.releaseLock();
  }
}
function defiLire(d) {
  const moi = moiDe(d);
  if (!emailValide(moi)) return { ok: false };
  const f = feuilleDefis(), n = f.getLastRow();
  if (n < 2) return { ok: true, defis: [] };
  const l = f.getRange(2, 1, n - 1, 10)
    .getValues();
  const miens = l.filter(function (r) {
    return String(r[2]).toLowerCase() === moi ||
      String(r[4]).toLowerCase() === moi;
  }).slice(-60).reverse();
  return {
    ok: true,
    defis: miens.map(function (r) {
      const recu =
        String(r[4]).toLowerCase() === moi;
      return {
        id: String(r[0]),
        t: new Date(r[1]).getTime(),
        recu: recu,
        de: String(r[3] || 'Un joueur'),
        a: String(r[5] || 'Un joueur'),
        q: String(r[6]).split(',').map(Number),
        scoreDe: Number(r[7]) || 0,
        scoreA: r[8] === '' ? null : Number(r[8]),
        statut: String(r[9]),
      };
    }),
  };
}
function defiRepondre(d) {
  const moi = moiDe(d);
  const f = feuilleDefis();
  const l = ligneDeId(f, d.id);
  if (!l) return { ok: false };
  const r = f.getRange(l, 1, 1, 10)
    .getValues()[0];
  if (String(r[4]).toLowerCase() !== moi)
    return { ok: false };
  if (r[9] !== 'attente') return { ok: true };
  if (d.refuse) {
    f.getRange(l, 10).setValue('refuse');
    return { ok: true };
  }
  f.getRange(l, 9).setValue(
    Math.max(0, Math.min(10, +d.score || 0)),
  );
  f.getRange(l, 10).setValue('fini');
  return { ok: true };
}

// ===== Défis de lecture à deux (v5.22) =====
// Aucun texte libre : seulement des choix.
const LECTURES_PAR_JOUR = 10;
const DUREES_LEC = [7, 14, 21, 30, 40, 60, 90];
const TYPES_LEC = [
  'jours', 'livre', 'chapitres',
  'priere', 'quiz',
];
const CIBLES_LEC = [10, 20, 30, 50, 100, 150];
function feuilleLectures() {
  const ss = feuille().getParent();
  let f = ss.getSheetByName('Lectures');
  if (!f) {
    f = ss.insertSheet('Lectures');
    f.appendRow([
      'Id', 'Date', 'De (email)', 'De',
      'A (email)', 'A', 'Type', 'Livre',
      'Jours', 'Debut', 'Statut',
      'Prog de', 'Prog a',
    ]);
    f.getRange('A1:M1')
      .setFontWeight('bold')
      .setBackground('#1f4fd1')
      .setFontColor('#ffffff');
    f.setFrozenRows(1);
  }
  return f;
}
function lecProposer(d) {
  const moi = moiDe(d);
  if (!emailValide(moi))
    return { ok: false, erreur: 'email' };
  const type = TYPES_LEC.indexOf(d.type) >= 0
    ? d.type : 'jours';
  const jours = +d.jours;
  if (DUREES_LEC.indexOf(jours) < 0)
    return { ok: false, erreur: 'duree' };
  let liv = 0;
  if (type === 'livre') {
    liv = Math.round(+d.livre);
    if (!(liv >= 1 && liv <= 66))
      return { ok: false, erreur: 'livre' };
  }
  if (type === 'chapitres') {
    liv = Math.round(+d.livre);
    if (CIBLES_LEC.indexOf(liv) < 0)
      return { ok: false, erreur: 'cible' };
  }
  const dest = emailDeId(String(d.a || ''));
  if (!dest || dest.email === moi)
    return { ok: false, erreur: 'joueur' };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const f = feuilleLectures();
    const n = f.getLastRow();
    const auj = new Date().toDateString();
    let deja = 0;
    if (n > 1)
      f.getRange(2, 2, n - 1, 2).getValues()
        .forEach(function (r) {
          if (String(r[1]).toLowerCase() === moi &&
            new Date(r[0]).toDateString() === auj)
            deja++;
        });
    if (deja >= LECTURES_PAR_JOUR)
      return { ok: false, erreur: 'limite' };
    const id = Utilities.getUuid().slice(0, 8);
    f.appendRow([
      id, new Date(), moi,
      String(d.prenom || '').slice(0, 20),
      dest.email, dest.prenom,
      type, liv, jours, '', 'attente', 0, 0,
    ]);
    return { ok: true, id: id };
  } finally {
    lock.releaseLock();
  }
}
function lecLire(d) {
  const moi = moiDe(d);
  if (!emailValide(moi)) return { ok: false };
  const f = feuilleLectures(), n = f.getLastRow();
  if (n < 2) return { ok: true, lectures: [] };
  const l = f.getRange(2, 1, n - 1, 13)
    .getValues();
  const miens = l.filter(function (r) {
    return String(r[2]).toLowerCase() === moi ||
      String(r[4]).toLowerCase() === moi;
  }).slice(-40).reverse();
  return {
    ok: true,
    lectures: miens.map(function (r) {
      const recu =
        String(r[4]).toLowerCase() === moi;
      return {
        id: String(r[0]),
        t: new Date(r[1]).getTime(),
        recu: recu,
        de: String(r[3] || 'Un ami'),
        a: String(r[5] || 'Un ami'),
        type: String(r[6]),
        livre: Number(r[7]) || 0,
        jours: Number(r[8]) || 30,
        debut: r[9] ? new Date(r[9]).getTime() : 0,
        statut: String(r[10]),
        progDe: Number(r[11]) || 0,
        progA: Number(r[12]) || 0,
      };
    }),
  };
}
function lecRepondre(d) {
  const moi = moiDe(d);
  const f = feuilleLectures();
  const l = ligneDeId(f, d.id);
  if (!l) return { ok: false };
  const r = f.getRange(l, 1, 1, 13)
    .getValues()[0];
  const de = String(r[2]).toLowerCase();
  const a = String(r[4]).toLowerCase();
  if (moi !== de && moi !== a)
    return { ok: false };
  const st = String(r[10]);
  if (d.choix === 'abandon') {
    if (st === 'encours' || st === 'attente')
      f.getRange(l, 11).setValue('abandon');
    return { ok: true };
  }
  if (moi !== a || st !== 'attente')
    return { ok: true };
  if (d.choix === 'accepte') {
    f.getRange(l, 10).setValue(new Date());
    f.getRange(l, 11).setValue('encours');
  } else f.getRange(l, 11).setValue('refuse');
  return { ok: true };
}
function lecProgres(d) {
  const moi = moiDe(d);
  const f = feuilleLectures();
  const l = ligneDeId(f, d.id);
  if (!l) return { ok: false };
  const r = f.getRange(l, 1, 1, 13)
    .getValues()[0];
  if (String(r[10]) !== 'encours')
    return { ok: true };
  const p = Math.max(0,
    Math.min(200, Math.round(+d.prog || 0)));
  if (String(r[2]).toLowerCase() === moi)
    f.getRange(l, 12).setValue(p);
  else if (String(r[4]).toLowerCase() === moi)
    f.getRange(l, 13).setValue(p);
  else return { ok: false };
  return { ok: true };
}

function test() {
  Logger.log(
    JSON.stringify(
      inscrire({
        prenom: 'Test',
        email: 'test@exemple.com',
        appareil: 'éditeur',
      }),
    ),
  );
  Logger.log(
    JSON.stringify(
      demanderIA({
        email: 'test@exemple.com',
        messages: [
          {
            role: 'user',
            text: 'Donne-moi un verset pour la paix.',
          },
        ],
      }),
    ),
  );
}
