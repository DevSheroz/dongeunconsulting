const CACHE_NAME = 'dongeun-crm-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
  '/IMG_2109.PNG',
  '/photo.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});
