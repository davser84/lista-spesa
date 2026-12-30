// Service worker: keeps the app files on the phone, so the app opens at once and without a network.
// It works like the one in Lift Happens. The list itself is not kept here: Firestore does that.
//
// Bump VERSION whenever any file of the app changes: the phones then download all the files again
// into a new cache, in one go, and the open page reloads once (see index.html).
const PREFIX = 'lista-spesa-v'; // other apps on the same address have their own caches: never touch those
const VERSION = PREFIX + '0.5.0';
const FILES = [
  './',
  './styles.css',
  './manifest.webmanifest',
  './js/app.js',
  './js/logic.js',
  './js/departments.js',
  './js/emoji.js',
  './js/store.js',
  './js/firebase-config.js',
  './js/vendor/firebase.js',
  './js/vendor/preact-htm.js',
  './fonts/atkinson-next.woff2',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  // ?v=VERSION is an address nobody has asked for yet, so neither GitHub nor the phone can answer with
  // an old copy. If one download fails the update is dropped, and tried again at the next launch.
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    try {
      await Promise.all(FILES.map(async (file) => {
        const url = new URL(file, self.location);
        const res = await fetch(`${url.href}?v=${VERSION}`, { cache: 'reload' });
        if (!res.ok) throw new Error(`${file}: ${res.status}`);
        await cache.put(url.href, res);
      }));
    } catch (err) {
      await caches.delete(VERSION);
      throw err;
    }
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Firebase's own calls go straight to the network.
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const page = event.request.mode === 'navigate';
    const saved = await cache.match(page ? new URL('./', self.location).href : url.origin + url.pathname);
    return saved || fetch(event.request);
  })());
});
