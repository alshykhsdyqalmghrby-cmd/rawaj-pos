// Minimal app-shell service worker for رواج (Rawaj POS).
//
// Its only job is to satisfy the browser's installability requirements (so
// Chrome/Edge on Android show a real "Install app" prompt, and the app keeps
// opening instantly even on a flaky connection) by caching the built static
// assets. It deliberately does NOT cache API responses (/api/*) - sale data,
// auth, settings, etc. must always come from the network, never a stale
// cached copy.
const CACHE_NAME = "rawaj-shell-v3";
// No "/index.html": hosts such as Cloudflare answer it with a redirect to "/", and Safari refuses
// to show a redirected answer that came from a service worker.
const APP_SHELL = ["/", "/manifest.json", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Never intercept API calls or cross-origin requests (e.g. the cloud
  // fallback backends) - always go straight to the network for those.
  if (url.pathname.startsWith("/api/") || url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        // Safari will not open a page from a redirected answer handed over by a service worker
        if (res.redirected && req.mode === "navigate") res = new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers });
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: req.mode === "navigate" })
          .then((cached) => cached || (req.mode === "navigate" ? caches.match("/") : undefined))
          .then((r) => r || Response.error())
      )
  );
});
