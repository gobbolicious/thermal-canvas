// Offline shell: serve cached files first, refresh the cache in the background.
const CACHE = 'thermal-canvas-v3';
const SHELL = [
  './', 'index.html', 'test.html', 'manifest.webmanifest',
  'assets/styles.css', 'assets/fonts.css', 'assets/icon.svg', 'assets/icon-192.png',
  'js/app.js', 'js/render.js', 'js/printer.js', 'js/store.js',
  'assets/fonts/fira-sans-400-latin.woff2', 'assets/fonts/fira-sans-600-latin.woff2',
  'assets/fonts/fira-sans-800-latin.woff2', 'assets/fonts/noto-serif-latin.woff2',
  'assets/fonts/noto-serif-italic-latin.woff2',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const network = fetch(e.request).then(res => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    }).catch(() => cached);
    return cached || network;
  }));
});
