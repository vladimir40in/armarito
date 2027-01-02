// Офлайн: при установке приложение целиком (весь список FILES) кладётся в кэш, поэтому без сети
// работает уже после первого захода и сразу после обновления. Страница берётся из сети, чтобы
// приходили обновления; без сети или при зависшей сети из кэша. Файлы в assets/ не меняются
// (в имени их отпечаток), они берутся из кэша сразу.
// Фото и замеры сюда не попадают: кэшируются только файлы самого приложения.
const CACHE = 'armarito-e6316f5';
const FILES = ["./","./assets/Viewer3D-D9ijfJkZ.js","./assets/index-CGPkowr_.css","./assets/index-CPQH1Vlv.js","./assets/osifont-lgpl3fe-CNkniAl6.woff","./icon-180.png","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest"]; // полный список подставляет сборка (vite.config.ts)
const NETWORK_TIMEOUT_MS = 5000; // зависшая сеть на объекте не должна вешать приложение

// не скачалось хоть что-то: новая версия не ставится, работает прежняя, браузер попробует позже
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()),
));
self.addEventListener('activate', e => e.waitUntil(
  // прежняя версия остаётся: вкладка, открытая до обновления, ещё может попросить её файлы. Более старые удаляем
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('armarito') && k !== CACHE).slice(0, -1).map(k => caches.delete(k)))).then(() => self.clients.claim()),
));

const cached = req => caches.open(CACHE).then(c => c.match(req)).then(r => r || caches.match(req));
const page = req => cached(req).then(r => r || (req.mode === 'navigate' ? cached('./index.html') : undefined));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/assets/')) { e.respondWith(cached(req).then(r => r || fetch(req))); return; }
  e.respondWith(new Promise((resolve, reject) => {
    const timer = setTimeout(() => page(req).then(r => { if (r) resolve(r); }), NETWORK_TIMEOUT_MS);
    fetch(req).then(res => { clearTimeout(timer); resolve(res); }, err => { clearTimeout(timer); page(req).then(r => (r ? resolve(r) : reject(err)), reject); });
  }));
});
