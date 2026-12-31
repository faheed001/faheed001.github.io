/**
 * Service Worker for The Ayaan Foundation PWA
 * Provides intelligent offline caching, fast 3D asset caching, and offline support.
 */

const CACHE_NAME = 'ayaan-cache-v10';
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/css/style.min.css?v=2.7.2',
  '/css/player.min.css?v=2.7.1',
  '/js/app.min.js?v=2.7.2',
  '/js/spatial-3d.js?v=2.7.1',
  '/js/spatial-card-engine.js?v=2.7.1',
  '/manifest.webmanifest'
];

const BYPASS_PREFIXES = ['/api/', '/uploads/', '/admin', '/student', '/instructor', '/dashboard', '/verify/'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch((err) => {
        console.warn('Pre-caching warning:', err);
      });
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Skip non-GET requests, cross-origin telemetry/CDN requests, authenticated portals, uploads, and API requests
  if (
    event.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    BYPASS_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))
  ) {
    return;
  }

  // Always use fresh network on localhost to avoid stale development caches
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
    return;
  }

  // Cache-First strategy for vendor assets
  if (url.pathname.startsWith('/js/vendor/')) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
        return fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // Network-First for HTML, CSS, JS
  event.respondWith(
    fetch(event.request).then((networkResponse) => {
      if (networkResponse && networkResponse.status === 200) {
        const copy = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      }
      return networkResponse;
    }).catch(() => caches.match(event.request))
  );
});
