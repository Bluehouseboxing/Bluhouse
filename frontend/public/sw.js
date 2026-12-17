// Service worker minimo. Estrategia:
//  - Navegaciones (HTML): network-first, con el shell en cache solo como respaldo offline.
//    Asi, tras un deploy, los coaches siempre reciben la version nueva (antes: cache-first
//    y veian la app vieja hasta limpiar cache).
//  - Assets con hash de Vite (/assets/*): cache-first (son inmutables).
//  - API y metodos distintos de GET: pasan de largo.
const CACHE_NAME = 'bh-shell-v4'
const SHELL_ASSETS = ['/', '/manifest.json', '/favicon.svg']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Solo se guarda el shell si la respuesta es un 200 real (no redirecciones ni errores).
          if (response.ok && !response.redirected) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy))
          }
          return response
        })
        .catch(() => caches.match('/')),
    )
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            // Un chunk viejo ya borrado puede responder con el index.html (rewrite del hosting, 200):
            // si es HTML no se cachea como JS, o la app quedaría rota hasta limpiar caché.
            const type = response.headers.get('content-type') || ''
            if (response.ok && !type.includes('text/html')) {
              const copy = response.clone()
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
            }
            return response
          }),
      ),
    )
  }
})
