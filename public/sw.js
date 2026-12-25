// Two jobs: keep the crisis page working with no connection, and show notifications.
// Nothing private is ever cached. Pod chats, check-ins and API answers always come from the network.
const CACHE = 'podlink-v2';
const OFFLINE_PAGE = '/crisis';

async function saveOfflinePage() {
  const cache = await caches.open(CACHE);
  const response = await fetch(OFFLINE_PAGE, { cache: 'no-store', credentials: 'omit' });
  if (!response.ok) return;
  const html = await response.clone().text();
  await cache.put(OFFLINE_PAGE, response);
  const assets = new Set(html.match(/\/_next\/static\/[^"'\\\s)]+\.(?:css|js|woff2)/g));
  await Promise.allSettled([...assets].map((url) => cache.add(url)));
}

self.addEventListener('install', (event) => {
  event.waitUntil(saveOfflinePage().catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(
        (response) => {
          if (url.pathname === OFFLINE_PAGE && response.ok) event.waitUntil(saveOfflinePage().catch(() => {}));
          return response;
        },
        async () => (await caches.match(OFFLINE_PAGE)) ?? Response.error(),
      ),
    );
  } else if (url.pathname.startsWith('/_next/static/')) {
    // These files never change once published, so a saved copy is always right
    event.respondWith(caches.match(request).then((saved) => saved ?? fetch(request)));
  }
});

self.addEventListener('push', (event) => {
  if (!event.data) return;
  const { title, body, path, tag } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, { body, tag, icon: '/icons/icon-192.png', badge: '/icons/badge.png', data: { path } }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.path ?? '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      return open ? open.focus().then((w) => w.navigate(url)) : self.clients.openWindow(url);
    }),
  );
});
