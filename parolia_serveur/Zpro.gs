// Parolia Pro : 100 questions par jour
// À AJOUTER en dernier fichier,
// après Zplus.gs
const PRO_QUESTIONS = 100;
const PRO_URL = 'https://' +
'dbkxguibwothuporljqa.supabase.co' +
'/functions/v1/pro';

function proEmpreinte(jeton) {
return Utilities.base64EncodeWebSafe(
Utilities.computeDigest(
Utilities.DigestAlgorithm.SHA_256,
jeton)).slice(0, 32);
}

// Vrai si Google Play confirme
function proValable(jeton, id) {
const cache = CacheService.getScriptCache();
const vu = cache.get('pro_' + id);
if (vu) return vu === 'oui';
const r = UrlFetchApp.fetch(PRO_URL, {
method: 'post',
contentType: 'application/json',
muteHttpExceptions: true,
payload: JSON.stringify({ jeton: jeton }),
});
if (r.getResponseCode() !== 200) return false;
const oui = JSON.parse(
r.getContentText()).pro === true;
cache.put('pro_' + id,
oui ? 'oui' : 'non', oui ? 3600 : 300);
return oui;
}

function demanderPro(d) {
const jeton = String(d.jeton);
const id = proEmpreinte(jeton);
let oui = false;
try { oui = proValable(jeton, id); }
catch (e) { oui = false; }
if (!oui) return demanderIA(d);
const jour = Utilities.formatDate(
new Date(), 'GMT', 'yyyyMMdd');
const cache = CacheService.getScriptCache();
const cle = 'qp_' + jour + '_' + id;
const n = Number(cache.get(cle) || 0);
if (n >= PRO_QUESTIONS)
return { ok: false, erreur: 'limite' };
cache.put(cle, String(n + 1), 21600);
// demanderIA compte 40 par adresse :
// un compteur neuf toutes les 40 questions
const x = Object.assign({}, d);
x.email = 'pro_' + id + '_' +
Math.floor(n / QUESTIONS_PAR_JOUR);
return demanderIA(x);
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
return reponse(
d.jeton ? demanderPro(d) : demanderIA(d));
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
