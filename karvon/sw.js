/* Karvon: keeps the game on the phone so it opens with no network.
   The game itself is stored for each version; the paintings are stored once and kept across versions. */
const VERSION = '1ad7ae3100';
// each copy of the game on the same site keeps its own game cache, named after its folder
const TAG = new URL(self.registration.scope).pathname.replace(/[^a-z0-9]+/gi, '-');
const SHELL_CACHE = 'karvon-shell' + TAG + VERSION, ART_CACHE = 'karvon-art-1';
const SHELL = ["./", "core.js", "ui.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-192.png", "icon-maskable-512.png", "apple-touch-icon.png", "favicon.png", "fonts/alegreya-latin-500-italic.woff2", "fonts/alegreya-sans-latin-400-normal.woff2", "fonts/alegreya-sans-latin-500-normal.woff2", "fonts/alegreya-sans-latin-700-normal.woff2", "fonts/alegreya-sans-latin-800-normal.woff2", "fonts/reem-kufi-latin-500-normal.woff2", "fonts/reem-kufi-latin-700-normal.woff2", "art/title.webp"];
const ART = ["art/city/aceh.webp", "art/city/aden.webp", "art/city/aleppo.webp", "art/city/ambon.webp", "art/city/ashgabat.webp", "art/city/ayutthaya.webp", "art/city/baghdad.webp", "art/city/basra.webp", "art/city/batavia.webp", "art/city/bombay.webp", "art/city/bukhara.webp", "art/city/calcutta.webp", "art/city/calicut.webp", "art/city/cambay.webp", "art/city/champa.webp", "art/city/changan.webp", "art/city/cochin.webp", "art/city/constantinople.webp", "art/city/dunhuang.webp", "art/city/ferghana.webp", "art/city/goa.webp", "art/city/guangzhou.webp", "art/city/hongkong.webp", "art/city/hormuz.webp", "art/city/isfahan.webp", "art/city/kabul.webp", "art/city/kalah.webp", "art/city/kashgar.webp", "art/city/khiva.webp", "art/city/khotan.webp", "art/city/kilwa.webp", "art/city/malacca.webp", "art/city/malindi.webp", "art/city/manila.webp", "art/city/merv.webp", "art/city/mocha.webp", "art/city/mogadishu.webp", "art/city/orenburg.webp", "art/city/palembang.webp", "art/city/pasai.webp", "art/city/peshawar.webp", "art/city/portsaid.webp", "art/city/pulicat.webp", "art/city/qanbalu.webp", "art/city/quilon.webp", "art/city/rasht.webp", "art/city/rayy.webp", "art/city/samarkand.webp", "art/city/sarandib.webp", "art/city/shanghai.webp", "art/city/singapore.webp", "art/city/siraf.webp", "art/city/sohar.webp", "art/city/suez.webp", "art/city/surat.webp", "art/city/tabriz.webp", "art/city/tashkent.webp", "art/city/turfan.webp", "art/city/uzunada.webp", "art/city/zanzibar.webp", "art/city/zeelandia.webp", "art/ev/bandits.webp", "art/ev/calm.webp", "art/ev/camp.webp", "art/ev/fleet.webp", "art/ev/patrol.webp", "art/ev/pirates.webp", "art/ev/seatrade.webp", "art/ev/snow.webp", "art/ev/squall.webp", "art/ev/storm.webp", "art/ev/trader.webp", "art/face/arab.webp", "art/face/bold.webp", "art/face/bukhara.webp", "art/face/friendly.webp", "art/face/sly.webp", "art/face/stern.webp", "art/face/wei.webp", "art/face/yahya.webp", "art/title.webp"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL_CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL_CACHE && (k.startsWith('karvon-shell' + TAG) || /^karvon-shell-[0-9a-f]+$/.test(k))).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (e.data === 'skip') self.skipWaiting();
  if (e.data === 'art') e.waitUntil(keepArt(e.source));
});
// fetch every painting not yet stored, one at a time, and tell the page how many are kept
async function keepArt(client) {
  const c = await caches.open(ART_CACHE);
  let kept = 0;
  for (const u of ART) {
    if (await c.match(u)) { kept++; continue; }
    try { const r = await fetch(u); if (r.ok) { await c.put(u, r); kept++; } } catch (_) { /* offline: try another day */ }
  }
  if (client) client.postMessage({ art: kept, of: ART.length });
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  const path = url.pathname.slice(self.registration.scope.length - location.origin.length);
  if (path.startsWith('art/')) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(ART_CACHE).then(c => c.put(req, copy)); } return r; })));
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./', { cacheName: SHELL_CACHE }).then(hit => hit || fetch(req)).catch(() => caches.match('./')));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});
