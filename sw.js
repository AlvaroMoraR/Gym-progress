// BEAST MODE service worker: HTML network-first (always the latest version), assets cache-first, offline fallback
const C = 'beast-mode-v15', F = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './logo-verde.png', './logo-rojo.png', './logo-rosa.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url), same = url.origin === location.origin;
  const isHTML = r.mode === 'navigate' || (same && (url.pathname.endsWith('/') || url.pathname.endsWith('.html')));
  if (isHTML) {
    e.respondWith(fetch(r, {cache: 'no-store'}).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put('./index.html', cp)); } return res; })
      .catch(() => caches.match('./index.html').then(m => m || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok && same) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })));
});
