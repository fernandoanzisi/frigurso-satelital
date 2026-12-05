const CACHE = 'satelital-v8';
const PRECACHE = ['./', './index.html', './ruta.js', './datos/argentina.json', './manifest.json'];
// tipografía y librería del mapa: cambian de URL si cambian, se pueden guardar
const FIJOS = ['unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(PRECACHE.map(url => c.add(url).catch(() => {}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('satelital-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const guardar = (req, res) => {
  if (res.ok || res.type === 'opaque') { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
  return res;
};

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin === location.origin) {
    // la app: primero la red (así llegan las actualizaciones), sin señal la copia guardada
    e.respondWith(fetch(e.request).then(r => guardar(e.request, r)).catch(() => caches.match(e.request)));
  } else if (FIJOS.includes(u.hostname)) {
    e.respondWith(caches.match(e.request).then(c => c || fetch(e.request).then(r => guardar(e.request, r))));
  }
  // clima, aire, rutas, tráfico y mapas van siempre a la red: un dato viejo no sirve
});
