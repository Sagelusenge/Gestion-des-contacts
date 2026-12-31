self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open('cbca-annuaire-v2').then((cache) => cache.addAll(['/', '/manifest.webmanifest', '/cbca-logo.png']))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all([
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('cbca-annuaire-') && key !== 'cbca-annuaire-v2').map((key) => caches.delete(key)))),
    self.clients.claim()
  ]));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request).then((cached) => cached || caches.match('/')))
  );
});
