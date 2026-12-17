/* Open Library of Somali Community (OLSC) — offline service worker */
const VERSION = "olsc-v4";
const SHELL_CACHE = `olsc-shell-${VERSION}`;
const RUNTIME_CACHE = `olsc-runtime-${VERSION}`;
const API_CACHE = "olsc-api-v1";
const KEEP = new Set([SHELL_CACHE, RUNTIME_CACHE, API_CACHE]);

const CORE_ASSETS = [
  "/",
  "/index.html",
  "/favicon.svg",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/fonts/olsc-osma.woff2",
  "/fonts/noto-naskh-arabic-arabic.woff2",
  "/archive/featured-collection.webp",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("olsc-") && !KEEP.has(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

function isCacheableApi(pathname) {
  return (
    pathname === "/api/health" ||
    pathname.startsWith("/api/items") ||
    pathname.startsWith("/api/search") ||
    pathname.startsWith("/api/collections") ||
    pathname.startsWith("/api/vocab") ||
    pathname === "/api/export/catalogue.json" ||
    pathname === "/api/dumps/catalogue.json"
  );
}

async function networkFirst(request, cacheName, fallbackKey) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(cacheName === SHELL_CACHE ? fallbackKey || request : request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = (await cache.match(request)) || (fallbackKey ? await cache.match(fallbackKey) : undefined);
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(RUNTIME_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/api/")) {
    if (!isCacheableApi(url.pathname)) return;
    event.respondWith(
      networkFirst(request, API_CACHE).catch(
        () =>
          new Response(JSON.stringify({ error: "offline", offline: true }), {
            status: 503,
            headers: { "Content-Type": "application/json; charset=utf-8" },
          }),
      ),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      networkFirst(request, SHELL_CACHE, "/index.html").catch(async () => {
        const cached = (await caches.match("/index.html")) || (await caches.match("/"));
        return cached || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }),
    );
    return;
  }

  event.respondWith(cacheFirst(request).catch(() => caches.match(request).then((cached) => cached || Response.error())));
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "CACHE_URLS" && Array.isArray(data.urls)) {
    const urls = data.urls.filter((entry) => typeof entry === "string" && entry.startsWith("/api/"));
    event.waitUntil(
      caches.open(API_CACHE).then((cache) =>
        Promise.all(
          urls.map(async (url) => {
            try {
              const response = await fetch(url);
              if (response.ok) await cache.put(url, response);
            } catch {
              // Ignore individual failures; the bundled catalogue still works offline.
            }
          }),
        ),
      ),
    );
  }
  if (data.type === "SKIP_WAITING") self.skipWaiting();
});
