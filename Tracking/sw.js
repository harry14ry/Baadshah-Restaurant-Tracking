const CACHE_NAME = 'chaudhary-restaurant-v16';
const INDEX_URL = new URL('./index.html', self.registration.scope).href;
const APP_FILES = [
  './',
  './index.html',
  './styles.css?v=18',
  './app.js?v=33',
  './manifest.webmanifest',
  './assets/images/chaudhary-logo.png',
  './assets/images/app-icon-180.png',
  './assets/images/app-icon-192.png',
  './assets/images/app-icon-512.png',
  './assets/images/paneer-tikka.png',
  './assets/images/chicken-tikka.png',
  './assets/images/butter-chicken.png',
  './assets/images/dal-makhani.png',
  './assets/images/biryani.png',
  './assets/images/gulab-jamun.png',
  './assets/images/masala-soda.png',
  './assets/images/naan.png',
  './assets/images/mineral-water.png',
  './assets/images/sparkling-water.png',
  './assets/images/red-bull.png',
  './assets/images/soft-drinks.png',
  './assets/images/fresh-juice.png',
  './assets/images/beer.png',
  './assets/images/red-wine.png',
  './assets/images/whisky.png',
  './assets/images/gin-tonic.png',
  './assets/images/table-layouts/round-table.png',
  './assets/images/table-layouts/square-table.png',
  './assets/images/table-layouts/booth-table.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(cacheNames => Promise.all(
        cacheNames
          .filter(cacheName => (cacheName.startsWith('baadshah-restaurant-') || cacheName.startsWith('chaudhary-restaurant-')) && cacheName !== CACHE_NAME)
          .map(cacheName => caches.delete(cacheName))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const apiPath = new URL('./api/', self.registration.scope).pathname;
  if (new URL(request.url).pathname.startsWith(apiPath)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(INDEX_URL, copy));
          }
          return response;
        })
        .catch(() => caches.match(INDEX_URL).then(response => response || Response.error()))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cachedResponse => {
      if (cachedResponse) return cachedResponse;
      return fetch(request);
    })
  );
});
