// Parolia Pro : demande à Google Play si un abonnement est vraiment payé.
// Fonction Supabase « pro » (vérification JWT désactivée : le jeton d'achat, impossible à deviner, suffit).
// Secret à créer : GOOGLE_PLAY_COMPTE = le fichier JSON du compte de service relié à la Play Console.
const PAQUET = 'com.parolia.bible', PRODUIT = 'parolia_pro';
const VALABLES = ['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD', 'SUBSCRIPTION_STATE_CANCELED'];

const b64 = (x: ArrayBuffer | string) => {
  const o = typeof x === 'string' ? new TextEncoder().encode(x) : new Uint8Array(x);
  return btoa(String.fromCharCode(...o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

let acces = { jeton: '', fin: 0 };
async function jetonGoogle(): Promise<string> {
  if (acces.fin > Date.now()) return acces.jeton;
  const compte = JSON.parse(Deno.env.get('GOOGLE_PLAY_COMPTE') || '{}');
  if (!compte.private_key) throw new Error('GOOGLE_PLAY_COMPTE manquant');
  const pem = compte.private_key.replace(/-----[^-]+-----|\s/g, '');
  const cle = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), c => c.charCodeAt(0)),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const iat = Math.floor(Date.now() / 1000);
  const corps = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({
    iss: compte.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600,
  }));
  const signe = b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cle, new TextEncoder().encode(corps)));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${corps}.${signe}` }),
  });
  if (!r.ok) throw new Error(`Google refuse le compte de service (${r.status})`);
  const j = await r.json();
  acces = { jeton: j.access_token, fin: Date.now() + (j.expires_in - 120) * 1000 };
  return acces.jeton;
}

const rep = (corps: unknown, status = 200) => Response.json(corps, { status });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return rep({ erreur: 'POST seulement' }, 405);
  const { jeton } = await req.json().catch(() => ({}));
  if (typeof jeton !== 'string' || !/^[\w.-]{20,1000}$/.test(jeton)) return rep({ pro: false });
  try {
    const r = await fetch(`https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PAQUET}/purchases/subscriptionsv2/tokens/${jeton}`,
      { headers: { Authorization: `Bearer ${await jetonGoogle()}` } });
    if (r.status === 400 || r.status === 404 || r.status === 410) return rep({ pro: false });
    if (!r.ok) throw new Error(`Google Play répond ${r.status}`);
    const a = await r.json();
    const ligne = (a.lineItems || []).find((l: { productId: string }) => l.productId === PRODUIT);
    const fin = ligne ? Date.parse(ligne.expiryTime) : 0;
    // Un abonnement arrêté reste valable jusqu'à la fin de la période déjà payée.
    return rep({ pro: VALABLES.includes(a.subscriptionState) && fin > Date.now(), fin });
  } catch (e) {
    console.error(String(e));
    return rep({ erreur: 'verification' }, 503);
  }
});
