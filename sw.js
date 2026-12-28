// Eerst het net, zodat updates vanzelf aankomen. Zonder verbinding (of na 4 seconden) de bewaarde versie.
const CACHE = 'skiklaar-1', FILES = ['./', 'plan.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png']
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('skiklaar-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return
  const own = e.request.url.startsWith(self.registration.scope), font = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(e.request.url)
  if (!own && !font) return
  const saved = caches.match(e.request, { ignoreSearch: own })
  const net = fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))) }
    return r
  })
  net.catch(() => {})
  const slow = new Promise(ok => setTimeout(ok, 4000)).then(() => saved)
  e.respondWith(font ? saved.then(r => r || net) : Promise.race([net, slow.then(r => r || net)]).catch(() => saved.then(r => r || Response.error())))
})
