/* UPSC Studio service worker: fast shell startup with safe cache refresh. */
const CACHE_NAME = 'upsc-studio-shell-v57';
const APP_SHELL = [
  '/', '/index.html', '/manifest.webmanifest',
  '/icons/icon.svg', '/icons/icon-192.png'
];
const STATIC_PREFIXES = ['/vendor/', '/dashdark/', '/icons/'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((key) => key.startsWith('upsc-studio-shell-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Authentication, APIs, private records and Telegram Mini App are network-only.
  if (
    url.pathname.startsWith('/.netlify/') ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname === '/telegram-mini-app.html'
  ) return;

  if (request.mode === 'navigate') {
    const cachePromise = caches.open(CACHE_NAME);
    // Start the refresh while the FetchEvent is still being dispatched.
    // waitUntil is deliberately called synchronously, never inside a later callback.
    const networkPromise = cachePromise.then((cache) =>
      fetch(request, { cache: 'reload' }).then(async (response) => {
        if (response && response.ok) await cache.put('/index.html', response.clone());
        return response;
      })
    );
    event.waitUntil(networkPromise.then(() => undefined).catch(() => undefined));

    event.respondWith(cachePromise.then(async (cache) => {
      const cached = await cache.match('/index.html');
      if (cached) return cached;
      try {
        return await networkPromise;
      } catch (_) {
        return new Response(
          'You are offline. Connect to the internet to sign in and sync your study records.',
          { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
        );
      }
    }));
    return;
  }

  if (
    STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix)) ||
    url.pathname === '/manifest.webmanifest'
  ) {
    const cachePromise = caches.open(CACHE_NAME);
    // reload bypasses the browser HTTP cache so SW revalidation can see deployments.
    const refreshPromise = cachePromise.then((cache) =>
      fetch(request, { cache: 'reload' }).then(async (response) => {
        if (response && response.ok) await cache.put(request, response.clone());
        return response;
      })
    );
    event.waitUntil(refreshPromise.then(() => undefined).catch(() => undefined));

    event.respondWith(cachePromise.then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      return refreshPromise;
    }));
  }
});
