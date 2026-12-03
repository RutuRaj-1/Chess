// The Chess Atlas — Phase 5 Service Worker
// Separated cache namespaces for app shell/chunks vs opt-in/on-demand Stockfish 19 WASM engine.
// Never precaches private auth responses or the 1.87 MB Stockfish binary automatically.

const SHELL_CACHE = 'chess-atlas-shell-v1';
const CONTENT_CACHE = 'chess-atlas-content-v1';
const ENGINE_CACHE = 'chess-atlas-engine-v1';

const INITIAL_SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/atlas-icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(INITIAL_SHELL_ASSETS))
      .then(() => {
        // Activate immediately on initial install so first session is offline-capable;
        // subsequent updates wait gracefully for explicit SKIP_WAITING confirmation.
        if (!self.registration.active) {
          return self.skipWaiting();
        }
      })
      .catch(() => undefined)
  );
});

self.addEventListener('activate', (event) => {
  const allowed = new Set([SHELL_CACHE, CONTENT_CACHE, ENGINE_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => (!allowed.has(key) ? caches.delete(key) : Promise.resolve()))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function isAuthOrCloudApi(url) {
  return (
    url.hostname.includes('supabase') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/rest/v1/')
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || isAuthOrCloudApi(url)) {
    return;
  }

  // 1. Engine assets (/engine/*): Cache on demand ONLY (after explicit user visit/download)
  if (url.pathname.startsWith('/engine/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(ENGINE_CACHE);
        const hit =
          (await cache.match(request, { ignoreVary: true })) ||
          (await cache.match(url.pathname, { ignoreVary: true }));
        if (hit) return hit;
        try {
          const network = await fetch(request);
          if (network.ok) {
            cache.put(url.pathname, network.clone());
          }
          return network;
        } catch {
          return (await cache.match(url.pathname, { ignoreVary: true })) || Response.error();
        }
      })()
    );
    return;
  }

  // 2. HTML navigation requests: Network-first with cached index.html offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put('/index.html', copy));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match('/index.html');
          return cached || Response.error();
        })
    );
    return;
  }

  // 3. Static JS/CSS/content bundles: Cache-first across caches (normalized pathname fallback)
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/atlas-icon.svg' ||
    url.pathname === '/offline-assets.json'
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CONTENT_CACHE);
        const hit =
          (await cache.match(request, { ignoreVary: true })) ||
          (await caches.match(url.pathname, { ignoreVary: true }));
        if (hit) return hit;
        try {
          const network = await fetch(request);
          if (network.ok) {
            cache.put(url.pathname, network.clone());
          }
          return network;
        } catch {
          const fallback = await caches.match(url.pathname, { ignoreVary: true });
          return fallback || Response.error();
        }
      })()
    );
  }
});
