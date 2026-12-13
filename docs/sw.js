const SHELL_CACHE = "anong-ulam-shell-v0112-insights";
const IMAGE_CACHE = "anong-ulam-images-v1";

const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./app.css?v=8",
  "./markets.js",
  "./icon.png",
  "./app-icon.png",
  "./updater.js?v=3",
  "./enhancements.js?v=2",
  "./delivery.js?v=1",
  "./grocery-pdf.js",
  "./app.js?v=11",
  "./insights.js",
  "./manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("anong-ulam-shell-") && k !== SHELL_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Never intercept GitHub API or cross-origin release downloads
  if (!url.href.startsWith(self.registration.scope) || url.pathname.endsWith("/version.json")) return;

  // Dish images: cache-first with background refresh
  if (url.pathname.includes("/food/")) {
    event.respondWith(
      caches.open(IMAGE_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((res) => {
            if (res && res.ok) return cache.put(request, res.clone()).then(()=>res);
            return res;
          })
          .catch(() => cached);
        return cached || (await fetchPromise) || Response.error();
      })
    );
    return;
  }

  // App shell: network-first with offline cache fallback
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(request, clone));
        }
        return res;
      })
      .catch(() => caches.match(request).then((hit) => hit || (request.mode === "navigate" ? caches.match("./index.html") : Response.error())))
  );
});
