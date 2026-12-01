// Network first, so a new deploy shows up on the next open; the cache is only the offline fallback.
// Requests revalidate with the server ({cache: 'no-cache'}), so GitHub Pages' 10-minute
// browser cache never hands back an old file.
const CACHE = 'thermal-canvas-v6';
const SHELL = [
  './', 'index.html', 'test.html', 'manifest.webmanifest',
  'assets/styles.css', 'assets/fonts.css', 'assets/icon.svg', 'assets/icon-192.png',
  'js/app.js', 'js/render.js', 'js/printer.js', 'js/store.js',
  'assets/fonts/fira-sans-400-latin.woff2', 'assets/fonts/fira-sans-600-latin.woff2',
  'assets/fonts/fira-sans-800-latin.woff2', 'assets/fonts/noto-serif-latin.woff2',
  'assets/fonts/noto-serif-italic-latin.woff2',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL.map(url => new Request(url, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request, { cache: 'no-cache' });
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) || Response.error();
    }
  })());
});
