// Офлайн: сначала сеть (чтобы приходили обновления), без сети или при зависшей сети отдаём из кэша.
// Фото клиента сюда не попадают: кэшируются только файлы самого приложения.
const CACHE = 'armarito-1958fec';
const NETWORK_TIMEOUT_MS = 5000; // зависшая сеть на объекте не должна вешать приложение

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  // старые версии кэша удаляем: на каждой публикации имя кэша новое, без этого они копятся на телефоне
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()),
));

const fromCache = req => caches.match(req).then(r => r || caches.match('./index.html'));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => fromCache(req).then(r => (r ? resolve(r) : null)), NETWORK_TIMEOUT_MS);
      fetch(req).then(res => {
        clearTimeout(timer);
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); } // кэш полон: не страшно
        resolve(res);
      }, err => { clearTimeout(timer); reject(err); });
    }).catch(() => fromCache(req)),
  );
});
