/* NEXUS Sales Intelligence service worker.
   Change CACHE_VERSION whenever you publish new files, so installed apps pick them up. */
const CACHE_VERSION = "nexus-sales-v1";

const ASSETS = ["./", "./index.html", "./manifest.json", "./icons/icon192.png", "./icons/icon512.png", "./icons/iconmaskable512.png", "./icons/appletouchicon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    // one missing file must not stop the installation (cache.addAll would reject the whole list)
    await Promise.allSettled(ASSETS.map((url) => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === "navigate") {            // pages: network first (gets updates), cached page when offline
    event.respondWith(fetch(req).then((res) => {
      const copy = res.clone(); caches.open(CACHE_VERSION).then((c) => c.put(req, copy)); return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match("./index.html"))));
    return;
  }
  event.respondWith(caches.match(req).then((cached) => {   // files: cached copy at once, refreshed in the background
    const refresh = fetch(req).then((res) => { if (res && res.ok) caches.open(CACHE_VERSION).then((c) => c.put(req, res.clone())); return res; }).catch(() => cached);
    return cached || refresh;
  }));
});
