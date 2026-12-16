// Parolia : serveur gratuit (IA + comptes)
// Colle ta cle Gemini ci-dessous.
const CLE_GEMINI = 'COLLE_TA_CLE_ICI';

// Modeles gratuits, dans l'ordre
const MODELES = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-flash-latest',
  'gemini-3.1-flash-lite',
];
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
  for (const modele of MODELES) {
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
  for (const modele of MODELES) {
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
