/* UPSC Studio service worker v377: deployment and asset cache hardening. */
const CACHE_NAME = 'upsc-studio-shell-v377';
const APP_SHELL = [
  '/', '/index.html', '/manifest.webmanifest',
  '/icons/icon.svg', '/icons/icon-192.png',
  '/assets/js/study-plan-pdf.js?v=292', '/assets/css/study-plan-pdf.css?v=292',
  '/dashdark/upsc-design-tokens.css?v=193',
  '/dashdark/upsc-foundation.bundle.css?v=193',
  '/dashdark/upsc-dashboard.bundle.css?v=193',
  '/dashdark/upsc-v132-runtime-visibility.css?v=134',
  '/dashdark/upsc-approved-design.css?v=193',
  '/dashdark/upsc-v229-responsive-quality.css?v=231',
  '/dashdark/upsc-v236-render-recovery.css?v=236',
  '/dashdark/upsc-admin-command-centre-v235.css?v=238',
  '/dashdark/upsc-v239-feature-navigation.css?v=240',
  '/dashdark/upsc-v241-login-loader.css?v=241',
  '/dashdark/upsc-v243-brand-matched-login-loader.css?v=243',
  '/dashdark/upsc-v259-readable-text.css?v=259',
  '/dashdark/upsc-v260-login-contrast.css?v=260',
  '/dashdark/upsc-v374-css-conflict-resolution.css?v=374',
  '/dashdark/upsc-v376-text-visibility.css?v=376',
];
const STATIC_PREFIXES = ['/vendor/', '/dashdark/', '/icons/', '/assets/'];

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
  // Private APIs, authentication and Telegram Mini App are deliberately network-only.
  if (url.pathname.startsWith('/.netlify/') || url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/') || url.pathname === '/telegram-mini-app.html') return;

  if (request.mode === 'navigate') {
    const refresh = fetch(request, { cache: 'no-store' }).then(async (response) => {
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put('/index.html', response.clone());
      }
      return response;
    });
    event.waitUntil(refresh.then(() => undefined).catch(() => undefined));
    event.respondWith(refresh.catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match('/index.html')) || new Response(
        'You are offline. Connect to the internet to sign in and sync your study records.',
        { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
      );
    }));
    return;
  }

  if (STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix)) || url.pathname === '/manifest.webmanifest') {
    const refresh = fetch(request, { cache: 'no-store' }).then(async (response) => {
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    });
    event.waitUntil(refresh.then(() => undefined).catch(() => undefined));
    event.respondWith(refresh.catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(request)) || Response.error();
    }));
  }
});
