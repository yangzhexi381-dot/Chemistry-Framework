const cachePrefix = 'cf-literature-';
const cacheName = cachePrefix + 'v6';
const assets = ['index.html', 'read.html', 'open-reader.js', 'reader.css?v=6', 'text-layer.css',
  'boot.mjs?v=6', 'reader.mjs?v=6', 'translation-panel.mjs', 'translation.mjs', 'core.mjs?v=5', 'pdf.mjs', 'pdf-worker.mjs', 'pdf-compat.mjs',
  'store.mjs', 'backup.mjs', '../data/knowledge.json', 'offline-assets.json'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch('offline-assets.json', { cache: 'reload' });
    if (!response.ok) throw new Error('Offline manifest unavailable.');
    const vendor = await response.json();
    const cache = await caches.open(cacheName);
    const files = [...assets, ...vendor];
    for (let i = 0; i < files.length; i += 20) {
      await cache.addAll(files.slice(i, i + 20).map(path => new Request(path, { cache: 'reload' })));
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(cachePrefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const path = url.href.slice(self.registration.scope.length).split(/[?#]/, 1)[0];
    if (event.request.mode === 'navigate' && url.href.startsWith(self.registration.scope) &&
      ['', 'index.html', 'read.html'].includes(path)) {
      try {
        const response = await fetch(event.request, { cache: 'reload' });
        if (response.ok) return response;
      } catch {
        // The installed version remains readable offline.
      }
      return (await cache.match(new URL(path || 'index.html', self.registration.scope))) || Response.error();
    }
    return await cache.match(event.request) || fetch(event.request);
  })());
});
