const STATIC_CACHE = "lince-static-v1";
const RUNTIME_CACHE = "lince-runtime-v1";

const PRECACHE_URLS = [
  "/",
  "/offline",
  "/calc",
  "/dashboard",
  "/detector",
  "/vault",
  "/settings",
  "/insights",
  "/reverse-search",
  "/reverse-search/history",
  "/lince-normal.svg",
  "/lince-roar.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(STATIC_CACHE);
        await cache.addAll(PRECACHE_URLS);
      } catch {
        // ignore
      }
      self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.map((k) => {
          if (k === STATIC_CACHE || k === RUNTIME_CACHE) return Promise.resolve();
          return caches.delete(k);
        }),
      );
      self.clients.claim();
    })(),
  );
});

async function cacheFirst(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  const cache = await caches.open(RUNTIME_CACHE);
  cache.put(req, res.clone());
  return res;
}

async function networkFirst(req) {
  try {
    const res = await fetch(req);
    const cache = await caches.open(RUNTIME_CACHE);
    cache.put(req, res.clone());
    return res;
  } catch {
    const cached = await caches.match(req);
    if (cached) return cached;
    return caches.match("/offline");
  }
}

async function staleWhileRevalidate(req) {
  const cached = await caches.match(req);
  const fetchPromise = fetch(req)
    .then(async (res) => {
      const cache = await caches.open(RUNTIME_CACHE);
      cache.put(req, res.clone());
      return res;
    })
    .catch(() => null);

  return cached || (await fetchPromise) || (await caches.match("/offline"));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isNextStatic = url.pathname.startsWith("/_next/static/");
  const isImage = req.destination === "image" || url.pathname.endsWith(".svg") || url.pathname.endsWith(".png");
  const isNavigate = req.mode === "navigate";

  if (isNextStatic || isImage) {
    event.respondWith(cacheFirst(req));
    return;
  }

  if (isNavigate) {
    event.respondWith(networkFirst(req));
    return;
  }

  event.respondWith(staleWhileRevalidate(req));
});
