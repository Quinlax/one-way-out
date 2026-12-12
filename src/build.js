const fs = require('fs');
const dev = process.argv.includes('--dev');
let html = fs.readFileSync(__dirname + '/page.html', 'utf8');
const core = fs.readFileSync(__dirname + '/core.js', 'utf8').trim() + '\n' + fs.readFileSync(__dirname + '/solid.js', 'utf8').trim();
let game = fs.readFileSync(__dirname + '/game.js', 'utf8').trim();
const hook = `window.__game = { get s() { return { mode, level: current, runId, total, left, hearts, mistakes, moves, over, w: L && L.w, h: L && L.h, shape: L && L.shape,
  cam: { s: cam.s, x: cam.x, y: cam.y, fit: cam.fit, max: cam.max }, view, gates: gates.map(g => ({ open: g.open, key: g.key, cell: g.cell, x: g.x, y: g.y })), style: L && L.style, bridges: L ? L.bridges.length : 0, block: blockNo }; },
  S3: () => S3, GL3: () => !!GL3, tap3, pick3: (x, y) => pick3(x, y), open3, turn3, release3, spot3: i => spot3(i), hint: () => hint, ev: s => eval(s), viewTo3, blockNo: () => blockNo,
  bridgeList: () => L.bridges, occ: () => occ, mirrors: () => L.mirrors, go, openArrows, bestPull: () => bestPull, pulling: () => !!pull, turning: () => turning, stampInto,
  arrows: () => arrows, order: () => L.order, lane: (i, e) => laneOf(L.w, L.h, occ, arrows[i], e || 0), open: openLevel, save: () => save, tap: (i, e) => { const A = arrows[i], q = e ? A.pts[0] : A.pts[A.k]; tapArrow(i, q.x, q.y); }, pool: () => { let n = 0, px = 0; if (glP) for (const cv of glP.pool.values()) { n++; px += cv.width * cv.height; } return n + ' (' + (px * 4 / 1e6).toFixed(1) + ' MB)'; }, bench: n => { const t = performance.now(); for (let i = 0; i < n; i++) (S3 ? (GL3 ? drawGL3 : draw3) : draw)(performance.now()); return (performance.now() - t) / n; }, setSave: o => { Object.assign(save, o); persist(); } };`;
game = game.replace('/*__GOALS__*/', () => fs.readFileSync(__dirname + '/goals.js', 'utf8').trim());
game = game.replace('/*__BLOCK__*/', () => fs.readFileSync(__dirname + '/block.js', 'utf8').trim().replace('/*__GL3__*/', () => fs.readFileSync(__dirname + '/gl3.js', 'utf8').trim()));
game = game.replace('/*__DEBUG__*/', () => (dev ? hook : ''));
html = html.replace('/*__CORE__*/', () => core).replace('/*__GAME__*/', () => game);
// the two typefaces travel inside the page, so it looks the same everywhere and works with no network
const face = (family, style, file) => '@font-face{font-family:"' + family + '";font-style:' + style + ';font-weight:300 800;font-display:block;src:url(data:font/woff2;base64,' + fs.readFileSync(__dirname + '/fonts/' + file).toString('base64') + ') format("woff2")}';
const fonts = '<style>' + face('Fraunces', 'italic', 'fraunces-latin-opsz-italic.woff2') + face('DM Sans', 'normal', 'dm-sans-latin-wght-normal.woff2') + '</style>';
const linkRe = /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\s*<link href="https:\/\/fonts\.googleapis\.com[^>]*>/;
if (!linkRe.test(html)) throw new Error('font links not found');
html = html.replace(linkRe, () => fonts);
fs.writeFileSync(__dirname + (dev ? '/dev.html' : '/index.html'), html);
if (process.argv.includes('--pwa')) {                    // the same page, made installable: a manifest, icons, and a worker that keeps it for use offline
  const ver = require('crypto').createHash('sha1').update(html).digest('hex').slice(0, 10);
  const head = '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="favicon.png">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="One Way Out">\n<meta name="description" content="A puzzle of arrows, on paper. No ads.">\n';
  const reg = "<script>if ('serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });</scr" + "ipt>\n";
  let out = html.replace('<title>', () => head + '<title>').replace('</body>', () => reg + '</body>');
  out = out.replace('content="width=device-width, initial-scale=1"', 'content="width=device-width, initial-scale=1, viewport-fit=cover"');
  fs.mkdirSync(__dirname + '/pwa', { recursive: true });
  fs.writeFileSync(__dirname + '/pwa/index.html', out);
  fs.writeFileSync(__dirname + '/pwa/manifest.webmanifest', JSON.stringify({ name: 'One Way Out', short_name: 'One Way Out', description: 'A puzzle of arrows, on paper. No ads.', start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
    background_color: '#F3EFE6', theme_color: '#F3EFE6', categories: ['games', 'puzzle'],
    icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: 'icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' }, { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 1));
  fs.writeFileSync(__dirname + '/pwa/sw.js', `/* One Way Out: keeps the game on the device so it opens with no network. Online, the newest copy is fetched and kept. */
const CACHE = 'one-way-out-${ver}', SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'favicon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./'))));
});
`);
  fs.writeFileSync(__dirname + '/pwa/.nojekyll', '');
  console.log('pwa/ written, version', ver);
}
console.log(dev ? 'dev.html' : 'index.html', html.length, 'bytes', /__game/.test(html) ? '(debug hook in)' : '(debug hook out)');
