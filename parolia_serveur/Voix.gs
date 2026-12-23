// Parolia : la Bible lue par une voix IA
var VOIX_DOSSIER = 'Parolia voix';
var VOIX_MAX_JOUR = 60;
var VOIX_MODELES = [
'gemini-3.8-flash-tts',
'gemini-3.8-flash-lite-tts',
'gemini-3.1-flash-tts-preview',
'gemini-2.5-flash-preview-tts'];
var VOIX_SITE = 'https://sawadogobarackgeorges-ux' +
'.github.io/Video_coolab/data/b';

function voixDossier() {
var it = DriveApp.getFoldersByName(VOIX_DOSSIER);
if (it.hasNext()) return it.next();
return DriveApp.createFolder(VOIX_DOSSIER);
}

function voixLien(f) {
return 'https://drive.google.com/uc?export=' +
'download&id=' + f.getId();
}

function voixChapitre(d) {
var b = Math.floor(Number(d.b));
var c = Math.floor(Number(d.c));
if (!(b >= 1 && b <= 66 && c >= 1 && c <= 150))
return { ok: false, erreur: 'ref' };
var nom = 'b' + b + '_c' + c + '.wav';
var dos = voixDossier();
var fs = dos.getFilesByName(nom);
if (fs.hasNext())
return { ok: true, url: voixLien(fs.next()) };
var cache = CacheService.getScriptCache();
var cle = 'voix_' + new Date().toDateString();
var n = Number(cache.get(cle) || 0);
if (n >= VOIX_MAX_JOUR)
return { ok: false, erreur: 'limite' };
var bb = b < 10 ? '0' + b : '' + b;
var rep = UrlFetchApp.fetch(VOIX_SITE + bb +
'.json', { muteHttpExceptions: true });
var livre = JSON.parse(rep.getContentText());
var vs = livre[c - 1];
if (!vs) return { ok: false, erreur: 'ref' };
var texte = vs.join(' ');
if (texte.length > 7000)
return { ok: false, erreur: 'long' };
var titre = String(d.titre || '').slice(0, 40);
var consigne = 'Lis ce chapitre de la Bible ' +
'en français comme un conteur humain, ' +
'chaleureux et vivant. Adapte ton ' +
'émotion à chaque moment : douceur, ' +
'joie, tristesse, peur, solennité, ' +
'victoire. Fais des pauses naturelles ' +
'entre les versets. Ne lis pas les ' +
'numéros ni cette consigne. Lis ' +
'exactement le texte.\n\n' +
titre + '.\n\n' + texte;
var pcm = null;
for (var i = 0; i < VOIX_MODELES.length; i++) {
if (CacheService.getScriptCache()
.get('ko_' + VOIX_MODELES[i])) continue;
pcm = voixGemini(VOIX_MODELES[i], consigne);
if (pcm) break;
}
if (!pcm) return { ok: false, erreur: 'quota' };
cache.put(cle, String(n + 1), 21600 * 4);
var wav = voixWav(pcm);
var f = dos.createFile(
Utilities.newBlob(wav, 'audio/wav', nom));
f.setSharing(DriveApp.Access.ANYONE_WITH_LINK,
DriveApp.Permission.VIEW);
return { ok: true, url: voixLien(f) };
}

function voixGemini(modele, texte) {
var url = 'https://generativelanguage.' +
'googleapis.com/v1beta/models/' + modele +
':generateContent';
var corps = {
contents: [{ parts: [{ text: texte }] }],
generationConfig: {
responseModalities: ['AUDIO'],
speechConfig: { voiceConfig: {
prebuiltVoiceConfig: {
voiceName: 'Algenib' } } } } };
var r = UrlFetchApp.fetch(url, {
method: 'post',
contentType: 'application/json',
headers: { 'x-goog-api-key': CLE_GEMINI },
payload: JSON.stringify(corps),
muteHttpExceptions: true });
if (r.getResponseCode() !== 200) {
CacheService.getScriptCache()
.put('ko_' + modele, '1', 3600);
return null;
}
var j = JSON.parse(r.getContentText());
try {
var p = j.candidates[0].content.parts[0];
return Utilities.base64Decode(
p.inlineData.data);
} catch (e) { return null; }
}

function voixWav(pcm) {
if (pcm[0] === 82 && pcm[1] === 73) return pcm;
var n = pcm.length, t = [];
function m(s) {
for (var i = 0; i < 4; i++)
t.push(s.charCodeAt(i));
}
function u32(v) {
t.push(v & 255, (v >> 8) & 255,
(v >> 16) & 255, (v >> 24) & 255);
}
function u16(v) { t.push(v & 255, (v >> 8) & 255); }
m('RIFF'); u32(36 + n); m('WAVE'); m('fmt ');
u32(16); u16(1); u16(1); u32(24000);
u32(48000); u16(2); u16(16);
m('data'); u32(n);
var h = t.map(function (x) {
return x > 127 ? x - 256 : x; });
return h.concat(pcm);
}
