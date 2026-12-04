const cachePrefix = 'cf-literature-';
const cacheName = cachePrefix + 'v4';
const shell = 'index.html';
const assets = ['index.html', 'reader.css', 'text-layer.css', 'boot.mjs', 'reader.mjs', 'core.mjs',
  'pdf.mjs', 'pdf-worker.mjs', 'pdf-compat.mjs', 'store.mjs', 'backup.mjs', '../data/knowledge.json', 'offline-assets.json'];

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
    const route = new URL(shell, self.registration.scope);
    if (event.request.mode === 'navigate' &&
      (url.pathname === route.pathname || url.pathname === new URL('./', route).pathname)) {
      return await cache.match(route) || fetch(event.request);
    }
    return await cache.match(event.request) || fetch(event.request);
  })());
});
