// Service worker: offline cache en klikken op meldingen.
const CACHE = 'df-v16';
const FILES = ['./', 'index.html', 'app.js', 'calc.js', 'demo.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Netwerk eerst (altijd de nieuwste versie), cache als je offline bent.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request)));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = './' + ((e.notification.data && e.notification.data.url) || '');
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].navigate(url).then(c => c && c.focus()) : self.clients.openWindow(url)));
});
// Klaar voor echte pushmeldingen later (vereist een server met VAPID-sleutels).
self.addEventListener('push', e => {
  const d = e.data ? e.data.json() : { titel: 'Nieuwe deal', tekst: '' };
  e.waitUntil(self.registration.showNotification(d.titel, { body: d.tekst, icon: 'icon-192.png', data: { url: d.url || '' } }));
});
