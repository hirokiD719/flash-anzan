// INKROOM のオフライン対応。
// ファイルを変えたら VERSION を上げる（上げないとスマホに新しい版が届かない）。
const VERSION = 'v36';
const CACHE = 'inkroom-' + VERSION;
const AI = 'inkroom-ai-1';          // 撃ち合い用AI（約20MB）。初めて使ったときに保存する。vendor/vision を変えたら番号を上げる
const SUIT = 'inkroom-suit-1';      // ふえた衣装の形（約8MB）。初めて出たときに保存する。models/ の、FILES にない物。同じ名前のまま形を変えたら番号を上げる
const BGM = 'inkroom-bgm-1';        // 曲（約12MB）。流すときや、メニューにいる間に保存する。music/ を変えたら番号を上げる
const FILES = [
  './', './guide.html', './guide/areas.webp', './guide/boss.webp', './guide/clean.webp', './guide/coop.webp', './guide/zone.webp', './guide/cart.webp', './guide/duel.webp', './guide/dungeon.webp', './guide/paint.webp', './guide/play.webp', './guide/race.webp', './guide/s-beat.webp', './guide/s-cap.webp', './guide/s-cyber.webp', './guide/s-ninja.webp', './guide/s-phantom.webp', './guide/s-frog.webp', './guide/s-chef.webp', './guide/s-hoops.webp', './guide/s-west.webp', './guide/s-cat.webp', './guide/s-paint.webp', './guide/s-diver.webp', './guide/s-tele.webp', './guide/s-witch.webp', './guide/s-knight.webp', './guide/s-shark.webp', './guide/s-rabbit.webp', './guide/s-pirate.webp', './guide/s-angel.webp', './guide/s-devil.webp', './guide/s-dino.webp', './guide/s-oni.webp', './guide/s-astro.webp', './guide/s-disco.webp', './guide/s-royal.webp', './guide/s-punk.webp', './guide/s-rider.webp', './guide/s-spark.webp', './guide/stage.webp', './guide/w-blaster.webp', './guide/w-bucket.webp', './guide/w-gatling.webp', './guide/w-long.webp', './guide/w-mortar.webp', './guide/w-roller.webp', './guide/w-shotgun.webp', './guide/w-umbrella.webp', './guide/w-vacuum.webp',
  './manifest.webmanifest',
  './game.js', './config.js', './state.js', './view.js', './fight.js', './rules.js', './mama.js', './party.js', './menu.js', './progress.js', './daily.js', './share.js', './suits.js',
  './models.js', './tools.js', './special.js', './costume.js', './toon.js', './crew.js', './monsters.js', './perks.js', './dungeon.js', './areas.js', './base.js', './qr.js', './squad.js', './match.js', './king.js', './figure.js', './face.js', './mamafig.js', './beast.js', './arms.js', './goods.js', './pano.js', './pad.js', './auto.js', './home.js', './emotes.js', './titles.js', './mini.js', './story.js', './story2.js', './story3.js', './story4.js', './world.js', './pota.js', './script.js', './world/house.bin', './world/house.webp', './world/town.bin', './world/town.webp', './world/water.bin', './world/water.webp', './world/school.bin', './world/school.webp', './world/park.bin', './world/park.webp', './world/attic.bin', './world/attic.webp', './world/box.bin', './world/box.webp', './gacha.js', './art/gacha.webp', './fonts/fonts.css', './fonts/pop.woff2', './fonts/head.woff2', './art/key.webp', './art/crew.webp', './transfer.js', './fx.js', './podium.js', './soundmap.js', './sounds/short.mp3', './sounds/big.mp3', './models/king.bin', './models/spark.bin', './models/beat.bin', './models/cap.bin', './models/cyber.bin', './models/punk.bin', './models/ninja.bin', './models/rider.bin', './models/phantom.bin', './models/mama.bin', './models/scout.bin', './models/gunner.bin', './models/heavy.bin', './models/pod.bin', './models/core.bin', './models/slime.bin', './models/sneaker.bin', './models/ghost.bin', './models/nabe.bin', './models/clock.bin', './models/lamp.bin', './models/mimic.bin', './models/dust.bin', './models/chest.bin', './models/washer.bin', './models/remote.bin', './models/woofer.bin', './models/fridge.bin', './models/satchel.bin', './models/bear.bin', './models/horse.bin', './models/duck.bin', './models/buddy.bin', './models/bed.bin', './models/c_box.bin', './models/c_shelf.bin', './models/c_drum.bin', './models/gift.bin', './models/door.bin', './models/wagon.bin', './models/goal.bin', './models/gate.bin',
  './rooms/living-0.webp', './rooms/living-1.webp', './rooms/living-2.webp', './rooms/living-3.webp', './rooms/living-u.webp', './rooms/living-d.webp', './rooms/kids-0.webp', './rooms/kids-1.webp', './rooms/kids-2.webp', './rooms/kids-3.webp', './rooms/kids-u.webp', './rooms/kids-d.webp', './rooms/kitchen-0.webp', './rooms/kitchen-1.webp', './rooms/kitchen-2.webp', './rooms/kitchen-3.webp', './rooms/kitchen-u.webp', './rooms/kitchen-d.webp', './rooms/bath-0.webp', './rooms/bath-1.webp', './rooms/bath-2.webp', './rooms/bath-3.webp', './rooms/bath-u.webp', './rooms/bath-d.webp', './rooms/attic-0.webp', './rooms/attic-1.webp', './rooms/attic-2.webp', './rooms/attic-3.webp', './rooms/attic-u.webp', './rooms/attic-d.webp', './models/w_blaster.bin', './models/w_roller.bin', './models/w_bucket.bin', './models/w_long.bin', './models/w_gatling.bin', './models/w_umbrella.bin', './models/w_shotgun.bin', './models/w_vacuum.bin', './models/w_mortar.bin', './models/w_mop.bin', './models/w_hands.bin', './sound.js', './bgm.js', './songs.js', './ink.js', './weapons.js', './net.js',
  './detector.js', './detect-core.js', './detect-worker.js',
  './vendor/three.module.min.js', './vendor/three.core.min.js', './vendor/peerjs.min.js', './vendor/jsqr.min.js', './vendor/qrcode.min.js',
  './icons/mama-192.png', './icons/mama-512.png', './icons/mama-180.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('inkroom-') && k !== CACHE && k !== AI && k !== BGM && k !== SUIT).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  if (req.mode === 'navigate') {    // 招待リンク（?room=…）も同じページで開く
    const home = url.pathname === new URL('./', self.registration.scope).pathname || url.pathname.endsWith('/index.html');
    if (url.pathname.endsWith('/guide.html')) e.respondWith(caches.open(CACHE).then(c => c.match('./guide.html')).then(hit => hit || fetch(req)));
    if (home) e.respondWith(caches.open(CACHE).then(c => c.match('./')).then(hit => hit || fetch(req)));
    return;
  }
  const own = url.pathname.includes('/vendor/vision/') ? AI : url.pathname.includes('/music/') ? BGM : url.pathname.includes('/models/') && !FILES.some(f => url.pathname.endsWith(f.slice(1))) ? SUIT : '';
  e.respondWith(caches.open(own || CACHE).then(async c => {
    const hit = await c.match(req.url);
    if (hit) return hit;
    const res = await fetch(req);
    if (own && res.status === 200) e.waitUntil(c.put(req.url, res.clone()).catch(() => {}));   // 容量不足でも遊べるように
    return res;
  }));
});
