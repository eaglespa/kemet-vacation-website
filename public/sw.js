// KEMET VACATION service worker: RETIRED (audit wave 2, 2026-12-24).
// The old worker cached aggressively and carried a fake push offer; there
// is no push service behind this site. This kill-switch replaces it on
// returning visitors' browsers: it clears every cache, unregisters
// itself, and reloads open tabs once so they run clean, uncached code.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach((client) => client.navigate(client.url));
  })());
});
