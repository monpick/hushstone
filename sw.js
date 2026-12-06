/* ============================================================
   HUSHSTONE — sw.js
   The quiet offline layer.

   Strategy, chosen so a future deploy can never leave an old
   script or stylesheet stuck on someone's phone:

   · document  → network first, cache only when offline
   · js / css / manifest → network first, cache as fallback
   · images / fonts → cache first, refreshed quietly behind
   · Supabase  → network first, last answer only when offline

   Every version gets a new CACHE name; activate deletes the old
   ones, and skipWaiting + clients.claim put the new worker in
   charge at once.
   ============================================================ */
const CACHE = 'hushstone-v4-2026-12-06';
const CORE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'assets/css/app.css',
  'config/monetization.js',
  'assets/js/i18n.js',
  'assets/js/api.js',
  'assets/js/data.js',
  'assets/js/native.js',
  'assets/js/billing.js',
  'assets/js/admob.js',
  'assets/js/stillness.js',
  'assets/js/shop.js',
  'assets/js/app.js',
  'privacy.html',
  'assets/favicon.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png',
  'assets/fonts/Marcellus-400-latin.woff2',
  'assets/fonts/CormorantGaramond-300i-latin.woff2',
  'assets/fonts/CormorantGaramond-400i-latin.woff2',
  'assets/fonts/Inter-400-latin.woff2',
  'assets/fonts/Inter-500-latin.woff2',
  'assets/bg/mountain.jpg',
  'assets/bg/wish.jpg',
  'assets/bg/coastal.jpg',
  'assets/bg/forest.jpg',
  'assets/stones/pebble.png',
  'assets/stones/basalt.png',
  'assets/stones/jade.png',
  'assets/stones/geode.png',
  'assets/stones/obsidian.png',
  'assets/stones/celadon.png',
  'assets/stones/gilded.png',
  'assets/stones/moss.png',
  'assets/stones/amethyst.png',
  'assets/stones/chert.png',
  'assets/stones/slate.png',
  'assets/stones/sandstone.png'
];

/* code that must never be stale: always ask the network first */
const FRESH = /\.(?:js|css|webmanifest|html)$/i;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(CORE.map(url =>
      cache.add(new Request(url, { cache: 'reload' })).catch(() => {})
    ));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    } catch (e) { /* keep going */ }
    try { await self.clients.claim(); } catch (e) { /* keep going */ }
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'skip-waiting') {
    try { self.skipWaiting(); } catch (e) { /* keep going */ }
  }
});

function isApi(url) {
  return url.hostname === 'ddpvsunnxglrcgkbhmla.supabase.co' || url.hostname.endsWith('.supabase.co');
}

async function put(cache, key, res) {
  try {
    if (res && res.ok && res.type !== 'opaque') await cache.put(key, res.clone());
  } catch (e) { /* a full or private cache is not fatal */ }
}

/* ask the network; the cached copy is the safety net */
async function networkFirst(request, cache, key) {
  try {
    const res = await fetch(request);
    if (res && res.ok) put(cache, key, res);
    return res;
  } catch (e) {
    const hit = await cache.match(key, { ignoreSearch: true });
    if (hit) return hit;
    throw e;
  }
}

/* answer at once, refresh quietly behind the scene */
async function staleWhileRevalidate(event, request, cache, key) {
  const hit = await cache.match(key, { ignoreSearch: true });
  const net = fetch(request).then(res => {
    if (res && res.ok) put(cache, key, res);
    return res;
  }).catch(() => null);
  if (hit) {
    event.waitUntil(net);
    return hit;
  }
  const res = await net;
  return res || new Response('', { status: 504 });
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;                 // writes always go straight through

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  /* Supabase: live first, the last answer only when offline */
  if (isApi(url)) {
    event.respondWith((async () => {
      try {
        return await fetch(req);
      } catch (e) {
        try {
          const cache = await caches.open(CACHE);
          const hit = await cache.match(req, { ignoreSearch: true });
          if (hit) return hit;
        } catch (err) { /* fall through */ }
        return new Response(JSON.stringify({ message: 'offline' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
        });
      }
    })());
    return;
  }

  if (url.origin !== self.location.origin) return;

  const key = url.origin + url.pathname;

  /* the document: fresh online so a new deploy shows up, cached when offline */
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (res && res.ok) put(cache, 'index.html', res);
        return res;
      } catch (e) {
        return (await cache.match('index.html', { ignoreSearch: true })) ||
          (await cache.match('./')) ||
          new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (FRESH.test(url.pathname)) {
      try {
        return await networkFirst(req, cache, key);
      } catch (e) {
        return new Response('', { status: 503 });
      }
    }
    return staleWhileRevalidate(event, req, cache, key);
  })());
});
