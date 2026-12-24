// Fresh copy when online, saved copy when offline. The build fills in the version and files.
const CACHE = 'next-meal-' + '__VERSION__';
const FILES = ['__FILES__'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('next-meal-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const { origin } = new URL(e.request.url), own = origin === location.origin;
  // Only our own files and the lettering. Sign-in and shared meals look after themselves.
  if (e.request.method !== 'GET' || !(own || origin.startsWith('https://fonts.'))) return;
  // Always check for a newer copy of our own files.
  e.respondWith(fetch(e.request, own ? { cache: 'no-cache' } : {}).then((r) => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error()));
});
