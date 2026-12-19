// Service Worker: macht Staatschef installierbar und offline spielbar.
// Bei jeder Änderung am Spiel VERSION erhöhen, damit Geräte die neuen Dateien laden.
const VERSION = 'staatschef-v2';
const CORE = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/mapdata.js', './js/countries.js', './js/sim.js', './js/diplo.js', './js/events.js',
  './js/war.js', './js/content.js', './js/policy.js', './js/map.js', './js/ui-extra.js', './js/ui.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/icon.svg'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Spieldateien: erst Netz (immer aktuell), sonst Cache (offline)
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
    return;
  }
  // Flaggen & Schriften: aus dem Cache, im Hintergrund auffrischen
  if (/flagcdn\.com|fonts\.(googleapis|gstatic)\.com/.test(url.host)) {
    e.respondWith(caches.open(VERSION + '-ext').then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
