/* One Way Out: keeps the game on the device so it opens with no network. Online, the newest copy is fetched and kept.
   Only One Way Out's own storage is touched, because Karvon shares this site from the karvon/ folder. */
const CACHE = 'one-way-out-bc121dbdb1', SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'favicon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('one-way-out-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // Karvon lives in its own folder with its own offline copy: leave its requests and its storage alone
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/karvon/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./'))));
});
