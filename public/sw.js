// Standalone service worker to satisfy PWA requirements
self.addEventListener("install", (e) => {
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (e) => {
  // Pass-through to live network
  e.respondWith(fetch(e.request));
});
