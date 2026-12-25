// Parolia : Communauté, défis et lectures
// Nouveau fichier : ne remplace rien.
var PAROLIA_PLUS = (function () {
/* ---------- Communauté ---------- */
const MESSAGES_PAR_JOUR = 15;
const SIGNALEMENTS_MAX = 3;
const TYPES = [
'priere', 'temoignage',
'question', 'encouragement',
];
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
if (/https?:|www\.|\.(com|net|org|fr)\b/i
.test(t)) return 'lien';
if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(t))
return 'contact';
if (/(\d[\s.\-]?){8,}/.test(t))
return 'contact';
return '';
}
function cleOk() {
try {
return !!CLE_GEMINI &&
CLE_GEMINI !== 'COLLE_TA_CLE_ICI';
} catch (e) { return false; }
}
// 'ok', 'refuse' ou 'occupe'
function moderer(texte) {
if (!cleOk()) return 'occupe';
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
maxOutputTokens: 400,
thinkingConfig: { thinkingLevel: 'low' },
},
};
const modeles = [
'gemini-3.1-flash-lite',
'gemini-3.5-flash-lite',
'gemini-flash-latest',
];
for (const modele of modeles) {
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
if (r.getResponseCode() !== 200) continue;
const j = JSON.parse(r.getContentText());
const parts = ((((j.candidates || [])[0]
|| {}).content) || {}).parts || [];
const rep = parts
.filter((p) => !p.thought)
.map((p) => p.text || '')
.join('').toUpperCase();
if (rep.indexOf('REFUS') >= 0)
return 'refuse';
if (rep.indexOf('OK') >= 0) return 'ok';
}
return 'occupe';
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
const avis = moderer(texte);
if (avis !== 'ok')
return { ok: false, erreur: avis };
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
/* ---------- Défis entre joueurs ---------- */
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
return {
commu_lire: commuLire,
commu_poster: commuPoster,
commu_prier: commuPrier,
commu_signaler: commuSignaler,
commu_supprimer: commuSupprimer,
defi_joueurs: defiJoueurs,
defi_envoyer: defiEnvoyer,
defi_lire: defiLire,
defi_repondre: defiRepondre,
lec_proposer: lecProposer,
lec_lire: lecLire,
lec_repondre: lecRepondre,
lec_progres: lecProgres,
};
})();
function doGet() {
return reponse({
ok: true, app: 'Parolia',
communaute: true,
});
}
function doPost(e) {
try {
const d = JSON.parse(
e.postData.contents || '{}');
const a = String(d.action || '');
if (a === 'inscription')
return reponse(inscrire(d));
if (a === 'visite')
return reponse(visiter(d));
if (a === 'ia')
return reponse(demanderIA(d));
if (a === 'voix' &&
typeof voixChapitre === 'function')
return reponse(voixChapitre(d));
if (PAROLIA_PLUS.hasOwnProperty(a))
return reponse(PAROLIA_PLUS[a](d));
return reponse({
ok: false, erreur: 'action inconnue',
});
} catch (err) {
return reponse({
ok: false, erreur: String(err),
});
}
}
// FIN : tout est bien collé
