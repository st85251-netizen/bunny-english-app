/* Offline cache: network first (always newest when online), cache when offline. */
const VERSION = 'bunny-1795834143077';
const FILES = ['./', './index.html', './css/style.css', './js/curriculum.js', './js/clipkey.js', './js/audio.js', './js/teacher.js', './js/activities.js', './js/app.js', './icon.svg', './manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== 'bunny-audio-2').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // recorded clips never change (file name = content id): cache first
  if (/\/audio\/[^/]+\.mp3$/.test(e.request.url)) {
    e.respondWith(caches.open('bunny-audio-2').then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    }));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async (c) => {
    try {
      const r = await fetch(e.request, { cache: 'no-cache' });
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch (err) {
      return (await c.match(e.request)) || (await c.match('./index.html'));
    }
  }));
});
