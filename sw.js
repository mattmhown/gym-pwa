// Offline-first, atomic app shell.
// BUMP CACHE_VERSION ON EVERY DEPLOY: the new worker downloads the complete file
// set into a fresh cache, takes over, and the next launch runs only the new files.
const CACHE_VERSION = 'ironpulse-2026-12-08.1';

const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './logic.js',
  './engine.js',
  './workouts.js',
  './vendor/vue.esm-browser.prod.js',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      // cache: 'reload' bypasses the HTTP cache so a deploy never precaches stale files.
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;

  // Cache-first: instant launch on weak gym signal, and never a mix of old and new files.
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then((cached) => cached || fetch(request))
    );
    return;
  }

  event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
});
