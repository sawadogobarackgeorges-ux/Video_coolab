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
