// エルドレイクのオフライン保存。ゲームの全ファイルを端末に置き、通信がなくても起動できるようにする。
// FILES（ファイル名 → 中身の SHA-256）は publish.sh が書きこむ。中身が変わったファイルだけを取り直す。
const FILES = {/*FILES*/};
const CACHE = 'eldrake-files', ROOT = new URL('./', self.location).href;
const key = f => ROOT + f + '?h=' + FILES[f].slice(0, 16);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

async function save(cache, f) {
  if (await cache.match(key(f))) return;
  const res = await fetch(ROOT + f, { cache: 'no-cache' });
  if (!res.ok) throw Error(f + ' ' + res.status);
  // 公開の途中で古い版と混ざらないよう、中身を確かめてから保存する
  const body = await res.clone().arrayBuffer();
  if (hex(await crypto.subtle.digest('SHA-256', body)) !== FILES[f]) throw Error(f + ' が一覧と違います');
  await cache.put(key(f), new Response(body, { headers: { 'content-type': res.headers.get('content-type') || 'application/octet-stream' } }));
}

// 1つ取りこぼすと全部がやり直しになるので、少し待って3回まで取り直す
async function keep(cache, f) {
  for (let i = 0; ; i++) try { return await save(cache, f); } catch (e) { if (i === 3) throw e; await new Promise(r => setTimeout(r, 2000 * (i + 1))); }
}

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), list = Object.keys(FILES);
  await Promise.all([0, 1, 2, 3].map(async () => { while (list.length) await keep(cache, list.pop()); }));
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), keep = new Set(Object.keys(FILES).map(key));
  for (const r of await cache.keys()) if (!keep.has(r.url)) await cache.delete(r);
  await self.clients.claim();
})()));

// 新しい版は、ゲームの起動時にだけ切りかえる（遊んでいる途中では入れかえない）
self.addEventListener('message', e => { if (e.data === 'update') e.waitUntil(self.skipWaiting()); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(ROOT)) return;
  const f = u.pathname.slice(new URL(ROOT).pathname.length) || 'index.html';
  // 中身をまとめて渡す（少しずつ渡すと、読み終わりを待って新しい版への切りかえが止まることがある）
  if (Object.hasOwn(FILES, f)) e.respondWith(caches.match(key(f)).then(async r => r ? new Response(await r.arrayBuffer(), { headers: r.headers }) : fetch(e.request)));
});
