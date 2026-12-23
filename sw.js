// Offline-Cache für den Raumplaner (neue Version). Alles kommt zuerst aus dem Netz, damit Updates
// sofort ankommen; ohne Netz aus dem Cache. Die alte Version unter alt/ läuft ohne eigenen Cache mit.
const CACHE = 'raumplaner-v9';
const SHELL = ['./', './index.html', './css/app.css', './js/geo.js', './js/model.js', './js/checks.js', './js/plan.js', './js/elev.js', './js/arrange.js', './js/floor.js', './js/pairs.js', './js/three3d.js', './js/ui.js', './fonts/figtree-latin.woff2', './fonts/figtree-latin-ext.woff2', './manifest.webmanifest', './icon.svg', './icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.hostname === 'api.github.com') return;
  e.respondWith(fetch(req).then(r => { if (r.ok && (url.origin === location.origin || r.type === 'cors')) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)) } return r })
    .catch(() => caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
