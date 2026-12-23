// INKROOM のオフライン対応。
// ファイルを変えたら VERSION を上げる（上げないとスマホに新しい版が届かない）。
const VERSION = 'v2';
const CACHE = 'inkroom-' + VERSION;
const AI = 'inkroom-ai-1';          // 撃ち合い用AI（約14MB）。初めて使ったときに保存する。vendor/vision を変えたら番号を上げる
const FILES = [
  './', './manifest.webmanifest',
  './game.js', './config.js', './state.js', './view.js', './fight.js', './rules.js', './mama.js', './party.js', './menu.js', './progress.js',
  './models.js', './sound.js', './ink.js', './weapons.js', './net.js',
  './detector.js', './detect-core.js', './detect-worker.js',
  './vendor/three.module.min.js', './vendor/three.core.min.js', './vendor/peerjs.min.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('inkroom-') && k !== CACHE && k !== AI).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  if (req.mode === 'navigate') {    // 招待リンク（?room=…）も同じページで開く
    const home = url.pathname === new URL('./', self.registration.scope).pathname || url.pathname.endsWith('/index.html');
    if (home) e.respondWith(caches.open(CACHE).then(c => c.match('./')).then(hit => hit || fetch(req)));
    return;
  }
  const ai = url.pathname.includes('/vendor/vision/');
  e.respondWith(caches.open(ai ? AI : CACHE).then(async c => {
    const hit = await c.match(req.url);
    if (hit) return hit;
    const res = await fetch(req);
    if (ai && res.status === 200) e.waitUntil(c.put(req.url, res.clone()).catch(() => {}));   // 容量不足でも遊べるように
    return res;
  }));
});
