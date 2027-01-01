"use strict";
const CACHE = "dukan3b-v18-fast";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./manifest-manar.json",
  "./manifest-raghama.json",
  "./manifest-sanabil.json",
  "./icon-main-192.png",
  "./icon-main-512.png",
  "./icon-main-maskable-512.png",
  "./icon-manar-192.png",
  "./icon-manar-512.png",
  "./icon-manar-maskable-512.png",
  "./icon-raghama-192.png",
  "./icon-raghama-512.png",
  "./icon-raghama-maskable-512.png",
  "./icon-sanabil-192.png",
  "./icon-sanabil-512.png",
  "./icon-sanabil-maskable-512.png",
  "./apple-touch-icon-main.png",
  "./apple-touch-icon-manar.png",
  "./apple-touch-icon-raghama.png",
  "./apple-touch-icon-sanabil.png",
  "./favicon-32.png",
  "./favicon-48.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Cache each shell file independently so one missing icon cannot
    // prevent the whole app from becoming available offline.
    await Promise.allSettled(SHELL.map((url) => cache.add(new Request(url, { cache: "reload" }))));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

async function staleWhileRevalidate(request, cacheKey) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(cacheKey, { ignoreSearch: true });
  const network = fetch(request)
    .then(async (response) => {
      if (response && response.ok) await cache.put(cacheKey, response.clone());
      return response;
    })
    .catch(() => null);

  if (cached) {
    // Open instantly from the phone, including with no connection,
    // while quietly refreshing the cached copy when online.
    network.catch(() => {});
    return cached;
  }
  const response = await network;
  if (response) return response;
  return cache.match("./index.html", { ignoreSearch: true });
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // translation/relay traffic bypasses the cache

  if (request.mode === "navigate") {
    // Branch links differ only by ?branch=..., so every navigation uses
    // the same cached app shell and the page reads the branch itself.
    event.respondWith(staleWhileRevalidate(request, "./index.html"));
    return;
  }

  event.respondWith(staleWhileRevalidate(request, request));
});
