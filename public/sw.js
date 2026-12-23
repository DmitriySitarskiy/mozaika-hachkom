// Офлайн-режим. VERSION зміни після кожної правки файлів сайту, щоб пристрої взяли нову версію
const VERSION = 'mozaika-b6a58f3b7e';
const FILES = [
  "./",
  "css/style.css",
  "fonts/montserrat.woff",
  "icons/apple-touch-icon.png",
  "icons/favicon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "index.html",
  "js/app.js",
  "js/learn.js",
  "js/patterns.js",
  "manifest.webmanifest"
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('mozaika-') && k !== VERSION).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  // спершу мережа, щоб оновлення приходили одразу; без інтернету беремо збережене
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) {
          const copy = r.clone();
          e.waitUntil(caches.open(VERSION).then((c) => c.put(e.request, copy)));
        }
        return r;
      })
      .catch(async () => {
        const hit = await caches.match(e.request, { ignoreSearch: true });
        return hit || (e.request.mode === 'navigate' ? caches.match('./') : Response.error());
      }),
  );
});
