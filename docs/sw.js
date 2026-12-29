/* Parolia — service worker : hors ligne + rappels */
// À chaque mise en ligne : augmenter VERSION, et ?v= ici ET dans index.html (sinon l'ancienne copie reste)
const VERSION = 'parolia-v132';
const DRAPEAUX = 'au bd bf bj br bw cd cn cz de dk es et fi fm fr gb gh gr gt hr ht hu id il in iq ir is it jp ke kr lt mg ml mm mw na ne ng nl no np pg ph pk pl ro rs ru rw sa se sn so tg th to tr tz ua ug us vn za zm zw'.split(' ').map(p => `img/drapeaux/${p}.webp`);
const COQUILLE = [...DRAPEAUX, 'img/menu/priere.webp', 'img/menu/culte.webp', 'img/menu/preche.webp', 'img/menu/enfants.webp', 'img/menu/ensemble.webp', 'img/menu/alarmes.webp', 'img/menu/calme.webp', 'img/menu/plans.webp', 'img/menu/quiz-2.webp', 'img/menu/histoires.webp', 'img/menu/mediter.webp', 'img/menu/eglises.webp', 'img/menu/favoris-2.webp', 'img/menu/badges.webp', 'img/menu/invite.webp', 'img/menu/don.webp', 'img/menu/pro.webp', './', 'index.html', 'style.css?v=5.88', 'app.js?v=5.88', 'videos.js?v=5.88', 'medias.js?v=5.88', 'pieces.js?v=5.88', 'culte.js?v=5.88', 'enfants.js?v=5.88', 'coeur.js?v=5.88', 'etude.js?v=5.88', 'outils.js?v=5.88', 'savoir.js?v=5.88', 'prieres.js?v=5.88', 'preche.js?v=5.88', 'agenda.js?v=5.88', 'messages.js?v=5.88', 'img/menu/agenda.webp', 'data/prieres.json?v=5.88', 'decouvrir.js?v=5.88', 'data/gens.json?v=5.88', 'lib/qr/qrcode.js?v=2.0.4', 'data/etude.json?v=5.88', 'data/lieux.json?v=5.88', 'img/menu/jeune.webp', 'img/menu/parcoeur.webp', 'img/menu/humeur.webp', 'img/menu/pierres.webp', 'img/scenes/04.webp', 'img/coeur/triste.webp', 'img/coeur/peur.webp', 'img/coeur/stress.webp', 'img/coeur/colere.webp', 'img/coeur/seul.webp', 'img/coeur/fatigue.webp', 'img/coeur/coupable.webp', 'img/coeur/malade.webp', 'img/coeur/perdu.webp', 'img/coeur/merci.webp', 'img/coeur/telephone.webp', 'img/coeur/bonbon.webp', 'img/coeur/assiette.webp', 'img/coeur/soleil.webp', 'img/coeur/raisin.webp', 'langues.js?v=5.88', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/app.webp', 'icons/favicon-48.png', 'img/ui/feu.webp', 'img/ui/eclair.webp', 'img/ui/coeur.webp', 'icons/logo.svg', 'fonts/Lora-italic.woff2', 'fonts/Lora-normal.woff2', 'fonts/PlusJakartaSans-normal.woff2', 'icons/badge-2.png', 'data/books.json', 'data/versets.json', 'data/quiz.json', 'audio/debut_h.mp3', 'audio/alarme.mp3', 'audio/notification.mp3', 'audio/arrivee.mp3', 'img/badges/graine.webp', 'audio/debut_l.mp3', 'icons/logo-512.webp', 'fonts/Cinzel-normal.woff2', 'fonts/PlayfairDisplay-italic.woff2', 'fonts/PlayfairDisplay-normal.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(COQUILLE.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'lumi-config' && k !== 'parolia-bible' && k !== 'parolia-medias' && k !== 'parolia-messages').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/video/')) return;
  if (/\/data\/((\w+\/)?b\d\d\.json|langues\/\w+\/b\d\d\.gz)$/.test(url.pathname)) {
    // Livres de la Bible : gardés pour la lecture hors ligne
    e.respondWith(caches.open('parolia-bible').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  // Images, polices, sons et fichiers numérotés (?v=) : la copie d'abord, l'ouverture est immédiate.
  // La copie est refaite quand VERSION change.
  if (/\/(img|icons|fonts|audio)\/|\/data\/(books|versets|quiz)\.json$/.test(url.pathname) || url.searchParams.has('v')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => {
      if (n.status === 200) { const c = n.clone(); caches.open(VERSION).then(x => x.put(e.request, c)).catch(() => {}); }
      return n;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(x => x || Response.error()))));
    return;
  }
  // Le reste : réseau d'abord (pour les mises à jour), sinon la copie hors ligne.
  // Réseau très lent : au bout de 2,5 s, on montre la copie si elle existe.
  const copie = () => caches.match(e.request, { ignoreSearch: true });
  // GitHub laisse Chrome garder la page 10 minutes : on redemande toujours la dernière.
  const reseau = (e.request.mode === 'navigate' ? fetch(url.href, { cache: 'no-cache' }).then(r => r.redirected ? fetch(e.request) : r) : fetch(e.request)).then(r => {
    if (r.status === 200) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)).catch(() => {}); }
    return r;
  });
  const lent = new Promise(ok => setTimeout(ok, 2500)).then(copie).then(r => r || reseau);
  e.respondWith(Promise.race([reseau, lent]).catch(() => copie().then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});

const jourCle = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const numJour = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

async function rappels() {
  const c = await caches.open('lumi-config'); const r = await c.match('config'); if (!r) return;
  const conf = await r.json();
  await alarmes(c, conf);
  if (!conf.notif || !conf.versets || !conf.versets.length) return;
  const auj = jourCle(), d = new Date();
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const aEnvoyer = conf.heures.filter(h => hm >= h && !conf.envoyes[`${auj} ${h}`]);
  if (!aEnvoyer.length) return;
  aEnvoyer.forEach(h => conf.envoyes[`${auj} ${h}`] = 1);
  for (const k of Object.keys(conf.envoyes)) if (!k.startsWith(auj)) delete conf.envoyes[k];
  await c.put('config', new Response(JSON.stringify(conf), { headers: { 'Content-Type': 'application/json' } }));
  const v = conf.versets[((numJour() * 7 + (conf.decalage || 0)) % conf.versets.length + conf.versets.length) % conf.versets.length];
  const dejaLu = (conf.lus || []).includes(auj);
  const mots = conf.mots || {};
  const suite = dejaLu ? mots.lu || 'Belle journée avec Dieu ✨' : mots.aLire || (conf.prenom ? conf.prenom + ', c' : 'C') + "'est l'heure de ta lecture 🙏";
  await self.registration.showNotification(`📖 ${v.r}`, {
    body: `« ${v.t} »\n\n${suite}`, icon: 'icons/icon-192.png', badge: 'icons/badge-2.png', tag: 'parolia-verset', renotify: true, silent: false,
    vibrate: [200, 100, 200, 100, 300], timestamp: Date.now(),
    actions: [{ action: 'lire', title: '📖 Lire' }, { action: 'partager', title: '📤 Partager' }],
    data: { url: './#lire-jour', ref: v.r, text: v.t }
  });
}
/* Alarmes de prière : notification qui reste et vibre fort */
async function alarmes(c, conf) {
  const d = new Date(), auj = jourCle(), maint = d.getHours() * 60 + d.getMinutes();
  conf.envoyes = conf.envoyes || {}; const faits = conf.alFaits || {};
  let envoye = false;
  for (const a of conf.alarmes || []) {
    if (a.on === false || (a.j && a.j.length && !a.j.includes(d.getDay()))) continue;
    const [h, m] = a.h.split(':').map(Number), ecart = maint - (h * 60 + m), cle = `${auj} ${a.id}`;
    if (ecart < 0 || ecart > 60 || faits[cle] || conf.envoyes['al ' + cle]) continue;
    conf.envoyes['al ' + cle] = 1; envoye = true;
    await self.registration.showNotification((conf.mots || {}).prier || '⏰ C\'est l\'heure de prier 🙏', {
      body: a.note || (conf.mots || {}).moment || 'Prends un moment avec Dieu.', icon: 'icons/icon-192.png', badge: 'icons/badge-2.png',
      tag: 'parolia-alarme', renotify: true, requireInteraction: true, silent: false,
      vibrate: [700, 300, 700, 300, 700, 300, 700], actions: [{ action: 'prier', title: '🙏 Prier' }], data: { alarme: a.id }
    });
  }
  if (envoye) await c.put('config', new Response(JSON.stringify(conf), { headers: { 'Content-Type': 'application/json' } }));
}
self.addEventListener('periodicsync', e => { if (e.tag === 'rappel-lumi') e.waitUntil(rappels()); });
self.addEventListener('message', e => { if (e.data === 'rappels') e.waitUntil(rappels()); });

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {};
  const type = d.alarme ? 'prier' : e.action === 'partager' ? 'partager' : 'lire';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if ('focus' in w) { w.postMessage({ type, ref: d.ref, text: d.text }); return w.focus(); }
    return self.clients.openWindow(type === 'prier' ? './#prier' : type === 'partager' ? './#partager' : './#lire-jour');
  }));
});
