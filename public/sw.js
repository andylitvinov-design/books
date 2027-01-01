// A single shared push + notificationclick implementation; no second listener.
importScripts('/course-notifications-sw.js')
const CACHE_NAME = 'psialchemy-public-v1'
const OFFLINE_CACHE_NAME = 'hh-public-offline-v1'
// Install only EN/RU offline documents. The Spanish document is obtained only
// after an explicit successful visit to an /es route, never on first load.
const OFFLINE_PATHS = ['/holistic-house-offline-en.html', '/holistic-house-offline-ru.html']
const SPANISH_OFFLINE_PATH = '/holistic-house-offline-es.html'
const PRIVATE_PREFIXES = ['/en/client', '/ru/client', '/es/client', '/en/app', '/ru/app', '/es/app', '/en/report/', '/ru/report/', '/es/report/', '/api/app', '/api/client', '/ru/prescriptions/', '/en/prescriptions/', '/api/prescriptions/', '/api/prescription-access', '/api/admin/', '/admin', '/document-preview/']
function policy(url) {
  let pathname = url.pathname
  try { pathname = decodeURIComponent(pathname).replace(/\/+/g, '/') } catch { return 'network-only' }
  if (PRIVATE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return 'network-only'
  if (pathname.startsWith('/media/') || pathname.startsWith('/icons/') || pathname.startsWith('/_next/static/')) return 'public-asset'
  if (/^\/(ru|en)\/homeopathy(?:\/remedies(?:\/[-a-z0-9]+)?)?$/.test(pathname)) return 'public-route'
  return 'network-first'
}
// Never persist a navigation/error document under a hashed build asset URL.
function validAssetResponse(request, response) {
  const pathname = new URL(request.url).pathname
  if (!pathname.startsWith('/_next/static/')) return true
  const type = (response.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase()
  if (request.destination === 'style' || pathname.endsWith('.css')) return type === 'text/css'
  if (request.destination === 'script' || /\.(?:js|mjs)$/.test(pathname)) {
    return ['text/javascript', 'application/javascript', 'application/x-javascript'].includes(type)
  }
  return true
}
function mayCache(response) { return response.ok && !/private|no-store/i.test(response.headers.get('Cache-Control') || '') && !/cookie/i.test(response.headers.get('Vary') || '') }
self.addEventListener('install', (event) => {
  // Cache only anonymous standalone fallback documents; no private HTML.
  event.waitUntil(caches.open(OFFLINE_CACHE_NAME)
    .then((cache) => cache.addAll(OFFLINE_PATHS))
    .then(() => self.skipWaiting()))
})
self.addEventListener('activate', (event) => event.waitUntil(Promise.all([
  self.clients.claim(),
  caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key.startsWith('hh-public-offline-') && key !== OFFLINE_CACHE_NAME)
    .map((key) => caches.delete(key)))),
])))
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'CACHE_PUBLIC_REMEDY' || typeof event.data.url !== 'string') return
  const url = new URL(event.data.url, self.location.origin)
  if (url.origin !== self.location.origin || policy(url) !== 'public-route') return
  event.waitUntil(caches.open(CACHE_NAME).then(async (cache) => {
    const response = await fetch(url, { cache: 'no-store' })
    if (mayCache(response)) await cache.put(url, response.clone())
  }))
})
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  const requestPolicy = policy(url)
  // Do not interpose in authenticated traffic. Native networking retains the
  // caller's abort/cookie behavior; private server headers already forbid cache.
  if (requestPolicy === 'network-only') return
  // Only public Holistic House page navigation receives a generic offline
  // fallback. Private responses are NEVER cached, and PsiAlchemy is separate.
  if (request.mode === 'navigate' && requestPolicy === 'network-first' &&
      (url.pathname === '/' || /^\/(?:ru|en|es)(?:\/|$)/.test(url.pathname))) {
    const locale = url.pathname.match(/^\/(ru|en|es)(?:\/|$)/)?.[1] || 'en'
    const networkResponse = fetch(request)
    // Keep Spanish entirely opt-in: no /es page or Spanish offline document
    // is fetched on EN/RU visits. After someone chooses Spanish, preserve
    // its localized offline experience for subsequent navigations.
    if (locale === 'es') {
      event.waitUntil(networkResponse.then(async (response) => {
        if (!response.ok) return
        const cache = await caches.open(OFFLINE_CACHE_NAME)
        if (!await cache.match(SPANISH_OFFLINE_PATH)) {
          await cache.add(SPANISH_OFFLINE_PATH)
        }
      }).catch(() => undefined))
    }
    event.respondWith(networkResponse.catch(async () => {
      const cache = await caches.open(OFFLINE_CACHE_NAME)
      return await cache.match('/holistic-house-offline-' + locale + '.html')
        || await cache.match('/holistic-house-offline-en.html')
        || Response.error()
    }))
    return
  }
  if (requestPolicy === 'public-asset') {
    event.respondWith(caches.open(CACHE_NAME).then(async (cache) => {
      const saved = await cache.match(request)
      if (saved && validAssetResponse(request, saved)) return saved
      if (saved) { try { await cache.delete(request) } catch {} }
      const response = await fetch(request)
      if (mayCache(response) && validAssetResponse(request, response)) {
        try { await cache.put(request, response.clone()) } catch {}
      }
      return response
    }))
  }
})
