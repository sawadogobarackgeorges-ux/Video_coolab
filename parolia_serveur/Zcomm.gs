// Parolia : commentaires sous les vidéos
// Nouveau fichier : ne remplace rien.
// À mettre après Zplus.gs
var PAROLIA_PLUS = PAROLIA_PLUS || {};
Object.assign(PAROLIA_PLUS, (function () {
// par personne et par jour
const PAR_JOUR = 20;
const SIGNALEMENTS = 3;
function feuilleCom() {
const ss = feuille().getParent();
let f = ss.getSheetByName('Commentaires');
if (!f) {
f = ss.insertSheet('Commentaires');
f.appendRow([
'Id', 'Date', 'Email', 'Prénom',
'Vidéo', 'Texte', 'Statut',
'Signalements',
]);
f.getRange('A1:H1')
.setFontWeight('bold')
.setBackground('#17803d')
.setFontColor('#ffffff');
f.setFrozenRows(1);
f.setColumnWidth(6, 420);
}
return f;
}
function lignes(f) {
const n = f.getLastRow();
if (n < 2) return [];
return f.getRange(2, 1, n - 1, 8)
.getValues();
}
function numero(f, id) {
const l = lignes(f);
for (let i = 0; i < l.length; i++)
if (String(l[i][0]) === String(id))
return i + 2;
return 0;
}
function mail(d) {
return String(d.email || '')
.trim().toLowerCase();
}
// Une formule de tableur devient du texte
function net(t, n) {
return String(t || '')
.replace(/^[=+\-@\s]+/, '').slice(0, n);
}
// Un code par personne, sans son email
function codeDe(email) {
const p = PropertiesService
.getScriptProperties();
let s = p.getProperty('SEL');
if (!s) {
s = Utilities.getUuid();
p.setProperty('SEL', s);
}
return Utilities.base64EncodeWebSafe(
Utilities.computeDigest(
Utilities.DigestAlgorithm.SHA_256,
s + 'media' + email)).slice(0, 12);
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
function compter() {
const n = {};
lignes(feuilleCom()).forEach((r) => {
if (r[6] !== 'ok') return;
const v = String(r[4]);
n[v] = (n[v] || 0) + 1;
});
return { ok: true, nombres: n };
}
function lire(d) {
const moi = mail(d);
return {
ok: true,
liste: lignes(feuilleCom())
.filter((r) => r[6] === 'ok' &&
String(r[4]) === String(d.video))
.slice(-100)
.map((r) => {
const e = String(r[2]).toLowerCase();
return {
id: String(r[0]),
t: new Date(r[1]).getTime(),
qui: codeDe(e),
prenom: String(r[3] || 'Anonyme'),
texte: String(r[5]),
moi: !!moi && e === moi,
};
}),
};
}
function poster(d) {
const email = mail(d);
if (!emailValide(email) ||
!trouverLigne(feuille(), email))
return { ok: false, erreur: 'compte' };
const video = String(d.video || '');
if (!/^[vm][\w-]{3,14}$/.test(video))
return { ok: false, erreur: 'video' };
const texte = net(d.texte, 300).trim();
if (texte.length < 2)
return { ok: false, erreur: 'vide' };
const non = texteInterdit(texte);
if (non) return { ok: false, erreur: non };
const f = feuilleCom();
const auj = new Date().toDateString();
if (lignes(f).filter((r) =>
String(r[2]).toLowerCase() === email &&
new Date(r[1]).toDateString() === auj,
).length >= PAR_JOUR)
return { ok: false, erreur: 'limite' };
const avis = moderer(texte);
if (avis !== 'ok')
return { ok: false, erreur: avis };
const lock = LockService.getScriptLock();
lock.waitLock(10000);
try {
const id = 'c' +
Utilities.getUuid().slice(0, 8);
f.appendRow([
id, new Date(), email,
net(d.prenom || 'Anonyme', 30),
video, texte, 'ok', 0,
]);
return { ok: true, id: id };
} finally {
lock.releaseLock();
}
}
function signaler(d) {
const f = feuilleCom();
const l = numero(f, d.id);
if (!l) return { ok: false };
const c = f.getRange(l, 8);
const n = (Number(c.getValue()) || 0) + 1;
c.setValue(n);
if (n >= SIGNALEMENTS)
f.getRange(l, 7).setValue('cache');
return { ok: true };
}
function retirer(d) {
const f = feuilleCom();
const l = numero(f, d.id);
if (!l) return { ok: false };
const auteur = String(
f.getRange(l, 3).getValue(),
).toLowerCase();
if (!mail(d) || auteur !== mail(d))
return { ok: false, erreur: 'pas-a-toi' };
f.getRange(l, 7).setValue('supprime');
return { ok: true };
}
return {
comm_compter: compter,
comm_lire: lire,
comm_poster: poster,
comm_signaler: signaler,
comm_retirer: retirer,
};
})());
// FIN : tout est bien collé
