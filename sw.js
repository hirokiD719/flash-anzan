// フラッシュ暗算 service worker: keeps every file on the phone so the game works offline.
// When you change any file, bump VERSION so phones pick up the new files.
const VERSION = 'v3';
const CACHE = 'flash-anzan-' + VERSION;
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './fonts/mplus-rounded-500.woff2',
  './fonts/mplus-rounded-800.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('flash-anzan-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // The AR shooter and Eldrake are separate games: leave them to the network so they never replace the saved page.
  if (['./ar-shooter/', './eldrake/'].some(d => new URL(req.url).pathname.startsWith(new URL(d, self.registration.scope).pathname))) return;
  if (req.mode === 'navigate') {
    // Page: try the network for the latest version, fall back to the saved copy offline.
    e.respondWith(
      fetch(req)
        .then(res => { if (!res.ok) return res; const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  // Fonts, icons, manifest: saved copy first.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
