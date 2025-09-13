self.addEventListener('install', event => {
  event.waitUntil(
    caches.open('static-v1').then(cache => {
      return cache.addAll([
        '/',
        '/manifest.webmanifest',
        '/favicon.ico',
        // ...otros recursos estáticos
      ]);
    })
  );
});

self.addEventListener('fetch', event => {
  if (event.request.url.includes('/time')) return;
  event.respondWith(
    caches.match(event.request).then(response => response || fetch(event.request))
  );
});
