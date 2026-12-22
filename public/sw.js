// DALIL service worker: serves anything the visitor chose to save offline.
// It never blocks the network: saved files are used only when they exist or when the network fails.
const CACHE = 'dalil-offline-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!/\/data\/|\/learn-audio\/|\/mushaf\//.test(url.pathname)) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      if (hit) return hit;
      try { return await fetch(req); } catch (err) { return Response.error(); }
    })
  );
});
