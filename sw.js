const CACHE_VERSION = 'ironpulse-v1.0.0';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const VENDOR_CACHE = `${CACHE_VERSION}-vendor`;

const CORE_ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './workouts.js',
  './engine.js',
  './icon.svg',
  './manifest.json'
];

const VENDOR_ASSETS = [
  'https://cdn.jsdelivr.net/npm/vue@3.5.13/dist/vue.esm-browser.prod.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(STATIC_CACHE).then((cache) => cache.addAll(CORE_ASSETS)),
      caches.open(VENDOR_CACHE).then(async (cache) => {
        for (const url of VENDOR_ASSETS) {
          try {
            const resp = await fetch(url, { cache: 'no-cache' });
            if (resp && resp.ok) {
              await cache.put(url, resp);
            }
          } catch (_) {
            // If offline during first install, it will be cached on next successful online load
          }
        }
      })
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== VENDOR_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Navigation requests: serve cached index.html fallback when offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResp) => {
          if (networkResp && networkResp.ok) {
            const copy = networkResp.clone();
            caches.open(STATIC_CACHE).then((c) => c.put('./index.html', copy));
          }
          return networkResp;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Same-origin core assets: stale-while-revalidate
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((resp) => {
            if (resp && resp.ok) {
              const copy = resp.clone();
              caches.open(STATIC_CACHE).then((c) => c.put(request, copy));
            }
            return resp;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
    return;
  }

  // Pinned Vue 3 ESM runtime: cache-first with network fallback
  if (VENDOR_ASSETS.includes(request.url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((resp) => {
            if (resp && resp.ok) {
              const copy = resp.clone();
              caches.open(VENDOR_CACHE).then((c) => c.put(request, copy));
            }
            return resp;
          })
      )
    );
  }
});
