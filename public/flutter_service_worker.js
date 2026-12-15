// The previous Flutter site registered a service worker at this path. Browsers that still have it
// fetch this file to update it: this version unregisters itself and reloads its pages, so returning
// visitors get the Astro site instead of a cached copy of the old one. Nothing on the site loads it.

// The project type-checks against the DOM types, which lack the service worker ones.
/** @type {any} */
const worker = self;

worker.addEventListener('install', () => worker.skipWaiting());

worker.addEventListener('activate', (/** @type {any} */ event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
      await worker.registration.unregister();
      const pages = await worker.clients.matchAll({ type: 'window' });
      for (const page of pages) page.navigate(page.url);
    })(),
  );
});
