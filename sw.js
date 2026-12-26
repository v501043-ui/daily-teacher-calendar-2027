const CACHE_PREFIX = 'daily-teacher-calendar-2027-';
const CACHE = CACHE_PREFIX + 'pwa-v2';
const SCOPE = new URL(self.registration.scope);
const HOME = new URL('./', SCOPE).href;
const ASSETS = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'].map(path => new URL(path, SCOPE).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([HOME, ...ASSETS].map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  if (request.mode === 'navigate' && (url.pathname===SCOPE.pathname || url.pathname===new URL('index.html', SCOPE).pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if(response.ok) await cache.put(HOME,response.clone());
        return response;
      } catch {
        return await cache.match(HOME) || await cache.match(ASSETS[0]) || Response.error();
      }
    })());
  } else if (ASSETS.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response=await fetch(request);
        if(response.ok) await cache.put(request,response.clone());
        return response;
      } catch { return await cache.match(request) || Response.error(); }
    })());
  }
});
