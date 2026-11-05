// Service worker minimo: solo cachea el shell basico de la app (sin
// vite-plugin-pwa ni librerias de precaching, para mantenerlo ligero).
const CACHE_NAME = 'bh-shell-v1'
const SHELL_ASSETS = ['/', '/index.html', '/manifest.json', '/favicon.svg']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  )
})

self.addEventListener('fetch', (event) => {
  // Solo intercepta navegaciones GET; todo lo demas (API, POST, etc.) pasa de largo.
  if (event.request.method !== 'GET') return

  event.respondWith(
    caches.match(event.request).then((cached) => cached ?? fetch(event.request)),
  )
})
