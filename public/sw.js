/* UPSC Preparation Studio service worker.
   Only the static application shell is cached. API, authentication,
   user records, and Netlify functions are always network-only. */
const CACHE_NAME = 'upsc-studio-shell-v41';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/vendor/adminator/style.3af23b44.css',
  '/vendor/adminator/auth-forms.3d7da6fa.css',
  '/vendor/hummingbird/main-CsgFyUFh.css',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/dashdark/upsc-dashdark.css',
  '/dashdark/upsc-light-theme.css',
  '/dashdark/upsc-login-theme.css',
  '/dashdark/logo.svg',
  '/dashdark/world-dots.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('upsc-studio-shell-') && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/.netlify/') || url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/')) return;
  // Telegram Mini App must always load the live page and must never replace the
  // offline dashboard's cached index.html navigation fallback.
  if (url.pathname === '/telegram-mini-app.html') {
    event.respondWith(fetch(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put('/index.html', response.clone());
        }
        return response;
      } catch (error) {
        const cached = await caches.match('/index.html') || await caches.match('/');
        if (cached) return cached;
        return new Response('You are offline. Connect to the internet to sign in and sync your study records.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  // Analytics charts are cached on first use, not downloaded during initial shell install.
  if (url.pathname === '/dashdark/upsc-analytics.js') {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response && response.ok) (await caches.open(CACHE_NAME)).put(request, response.clone());
      return response;
    })());
    return;
  }

  if (APP_SHELL.includes(url.pathname)) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response && response.ok) (await caches.open(CACHE_NAME)).put(request, response.clone());
      return response;
    })());
  }
});
