/* Parolia — service worker : hors ligne + rappels */
const VERSION = 'parolia-v2';
const COQUILLE = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/logo.svg', 'icons/badge.png', 'data/books.json', 'data/versets.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(COQUILLE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'lumi-config' && k !== 'parolia-bible').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (/\/data\/b\d\d\.json$/.test(url.pathname)) {
    // Livres de la Bible : gardés pour la lecture hors ligne
    e.respondWith(caches.open('parolia-bible').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  // Le reste : réseau d'abord (pour les mises à jour), sinon la copie hors ligne
  e.respondWith(fetch(e.request).then(r => { if (r.ok) caches.open(VERSION).then(c => c.put(e.request, r.clone())); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});

const jourCle = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const numJour = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

async function rappels() {
  const c = await caches.open('lumi-config'); const r = await c.match('config'); if (!r) return;
  const conf = await r.json();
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
  const titre = dejaLu ? '✨ Ton verset du jour' : (conf.prenom ? `${conf.prenom}, c'est l'heure de ta lecture 📖` : "C'est l'heure de ta lecture 📖");
  await self.registration.showNotification(titre, {
    body: `« ${v.t} » — ${v.r}`, icon: 'icons/icon-192.png', badge: 'icons/badge.png', tag: 'parolia', renotify: true,
    data: { url: './#lire-jour' }
  });
}
self.addEventListener('periodicsync', e => { if (e.tag === 'rappel-lumi') e.waitUntil(rappels()); });
self.addEventListener('message', e => { if (e.data === 'rappels') e.waitUntil(rappels()); });

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if ('focus' in w) return w.focus();
    return self.clients.openWindow(e.notification.data && e.notification.data.url || './');
  }));
});
