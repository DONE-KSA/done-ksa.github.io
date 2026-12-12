/* DONE | ط·ع¾ط¸â€¦ط¸â€ک أ¢â‚¬â€‌ service worker: makes the site installable and usable offline */
const CACHE = 'done-v56';
const ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './assets/css/style.css', './assets/js/data.js', './assets/js/api.js', './assets/js/app.js',
  './assets/img/hero/kitchen-l.jpg', './assets/img/hero/kitchen-s.jpg', './assets/js/kitchen-plan.js', './assets/js/glass-plan.js', './assets/js/pricing.js', './assets/js/calculators.js', './assets/js/chat.js',
  './assets/img/icon.svg', './assets/img/logo.svg', './assets/img/logo-light.svg', './assets/img/calacatta.svg',
  ...['measure', 'design', 'porcelain', 'sink', 'kitchen', 'table', 'parquet', 'mosaic', 'aluminium'].map((s) => `./assets/img/services/${s}.svg`),
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Network first, fall back to cache (keeps content fresh, works offline)
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // same-site files: ask the server every time (GitHub Pages lets the browser keep them 10 minutes,
  // so an update wouldn't show right away); "no-cache" still uses the copy when it hasn't changed
  const same = new URL(e.request.url).origin === location.origin;
  e.respondWith(
    (same ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request))
      .then((res) => {
        if (res.ok && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  );
});
