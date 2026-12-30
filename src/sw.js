// Keeps a copy of the whole site on the device so it opens without internet.
const CACHE = 'hisaab-/*VERSION*/';
const FILES = /*FILES*/[];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FILES.map(async f => {
      const res = await fetch(f, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`Could not save ${f}`);
      // Some hosts redirect story/index.html to /story/. A redirected copy cannot be used to open a page, so make a clean one.
      await cache.put(f, res.redirected ? new Response(await res.blob(), { headers: res.headers }) : res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    // Keep the version before this one: a page that is still open may need its files.
    const older = (await caches.keys()).filter(k => k.startsWith('hisaab-') && k !== CACHE);
    await Promise.all(older.slice(0, -1).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    let hit = await cache.match(e.request, { ignoreSearch: true });
    if (!hit && e.request.mode === 'navigate') {
      const path = url.pathname.slice(new URL(self.registration.scope).pathname.length);
      hit = await cache.match(`${path && path.replace(/\/?$/, '/')}index.html`);
    }
    hit ||= await caches.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok && url.pathname.endsWith('.jpg')) cache.put(e.request, res.clone());
    return res;
  })());
});
