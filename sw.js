const CACHE_NAME = "rocket-sim-v6";
const ASSETS = [
  "/",
  "/index.html",
  "/style.css",
  "/main.js",
  "/ambient.js",
  "/physics/simulation.js",
  "/ui/briefing.js",
  "/ui/builder.js",
  "/ui/prelaunch.js",
  "/ui/launch.js",
  "/ui/debrief.js",
  "/ui/compare.js",
  "/ui/library.js",
  "/utils/export.js",
  "/workers/montecarlo.worker.js"
];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
  
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (url.origin === "https://cdn.jsdelivr.net") {
    e.respondWith(caches.open(CACHE_NAME).then(cache => fetch(e.request).then(res => { cache.put(e.request, res.clone()); return res; }).catch(() => cache.match(e.request))));
    return;
  }
  e.respondWith(caches.match(e.request).then(res => res || fetch(e.request)));
});
