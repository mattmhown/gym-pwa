// Atomic, build-stamped precache. Bump BUILD_HASH whenever any shipped file
// changes; the new worker installs fully, then takes over on the next launch.
const BUILD_HASH = 'ironpulse-v1.1.1';
const CACHE = `ironpulse-${BUILD_HASH}`;

const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './workouts.js',
  './engine.js',
  './exercise-logic.js',
  './vendor/vue.esm-browser.prod.js',
  './icon.svg',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
      )
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first shell: instant launches on weak signal, no mixed-version graph.
  if (request.mode === 'navigate') {
    event.respondWith(caches.match('./index.html').then((cached) => cached || fetch(request)));
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((resp) => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
        }
        return resp;
      });
    })
  );
});
