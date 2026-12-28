// ===== Rinde sin internet =====
// Guarda una copia de los archivos de la app en el celular.
// Siempre intenta traer la versión nueva primero; si no hay internet, usa la copia guardada.
const CACHE = 'rinde-12.3';
const ARCHIVOS = ['./', 'index.html', 'estilos.css', 'datos.js', 'iconos.js', 'vistas.js', 'calendario.js', 'ajustes.js', 'app.js', 'extras.js', 'historias.js', 'inicio.js', 'manifest.json', 'icono-180.png', 'icono-192.png', 'icono-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok || r.type === 'opaque') { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
