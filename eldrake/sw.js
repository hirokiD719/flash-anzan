// エルドレイクのオフライン保存。ゲームの全ファイルを端末に置き、通信がなくても起動できるようにする。
// FILES（ファイル名 → 中身の SHA-256）は publish.sh が書きこむ。中身が変わったファイルだけを取り直す。
const FILES = {
 "_framework/System.Collections.Concurrent.dll": "d4829f5e2e92cbd7f595910e93ea5197bf94e934c2acaa7294b3a6967dfd59b7",
 "_framework/System.Collections.dll": "cb5dc4c68e2b9d3e035ccdd864250cdec9614669c1dd12ed73054685e25ca4ed",
 "_framework/System.Console.dll": "f817825dfcf11cc926b3aed75a541831f3a60f059fa2cc72d3481b78acdf0e3b",
 "_framework/System.Linq.dll": "41713da769cf05c00e751a08d7f2ef4ff00f88be5a54f4c800c2a36506abd2c6",
 "_framework/System.Memory.dll": "b12ba2881b2e4c252ed294bf76d26a6670331cc92600552d53190acfeb37a01e",
 "_framework/System.Private.CoreLib.dll": "b61efb34b217c0e1ffeec10eae59c6f95957ecef8a7c380f5f35f9082723e64d",
 "_framework/System.Private.Uri.dll": "79085db4cf88d639277dd7ee68397b971a5ccf9dea853120e8cc4e1dbbe6be02",
 "_framework/System.Runtime.InteropServices.JavaScript.dll": "655a0a18e9a9676806e9680de23a90d674da670e07e256fcae725cc735e18059",
 "_framework/System.Runtime.dll": "b039a9e68928ab7401e3cbf297a13ff2da9b0a77a7fa833a939b450ceafd0e6b",
 "_framework/System.Text.Encodings.Web.dll": "39b9bc2a1fd70197d008ba46ae16bfadab33f411427634589bb8705f04ac149e",
 "_framework/System.Text.Json.dll": "f79bae0a612a68f8f3b6e2340c05f55e547cb1b45475f1aa7cb44a7db0bb2271",
 "_framework/WebPreview.dll": "a3e83b64570bc42e694a01ebc96f4b8d9b9d1771db2d33ba964a7b92fe457fb2",
 "_framework/blazor.boot.json": "fac6e042c32cec726cbcf351ccb38b7f967a8474a265ddb19611a31148af0003",
 "_framework/dotnet.js": "63969fed0cf65aea6e9529dbaf4953efa60dfac49f8627bde03302dde0899a9d",
 "_framework/dotnet.native.8.0.34.cjfico3ys8.js": "8cce420d81abb52da9034a32b5402b2ab189f52e8ebe5c347fc779e8b31f45e8",
 "_framework/dotnet.native.wasm": "f35ef3a750181d684a2302b8603360ee885200985520dafcf8dddbda0b8fe7c7",
 "_framework/dotnet.runtime.8.0.34.8s0kggyei6.js": "c9f79917ee38b26e559a7b73c797095164d09eb7aa39ec35c0d24f208ec858fe",
 "chars/allen.bytes.gz": "22a01237b482c841ab08b7ef2931bf0c948dbf29e21930064a97f3a9c83c18d4",
 "chars/allen.png": "943d037be3f32842a4a9a372d32d246ca7697a7fa19c1a486f38ec3dd7d67427",
 "chars/celes.bytes.gz": "4e1e69bdb7954ca065464931ea355506891fed6048d923e4c6362e43b2eb50ff",
 "chars/celes.png": "d0f510746a3215e462629dacf411130f79b033257a1da69dba12f957f01aee08",
 "chars/fio.bytes.gz": "e7f7d339c7bdffd158111bb2b5c6c0bc09c5f4fbf04f194a96db2c25a1c26413",
 "chars/fio.png": "daac9c933d6948eb3525d41141a6e52e58ae7ba491e57abc581beec74dd49217",
 "chars/gald.bytes.gz": "702062e4a39b17d2c4e4de1a79c202c99417efd0f53f28b055356f393bae2503",
 "chars/gald.png": "7048133217ad9ac8d79a3652c34c9599d12d34ea19bcaa5fcf002cbda848d529",
 "chars/guardian.bytes.gz": "829ab96e0bf6fdedae8ad4a0d99ac21225a1d55270d049e35ebbca6089c2c039",
 "chars/guardian.png": "da0904f0af9086776dcfd4041079fbdd562985b98b137d4582a682f116f03f57",
 "chars/icedragon.bytes.gz": "755a1568013b769b19bdd80dfaa7822d83656fcb73ee91d9c8ec13e02cbff24d",
 "chars/icedragon.png": "af2444ab861d052f121bed6be84e30aa73ab26571d919e4daffe6678a964be23",
 "chars/igna.bytes.gz": "acb2d944c41663d619baadf0ec1e64a9e8146cc7b56988c9cdfd06ccaf154020",
 "chars/igna.png": "28f5ec4bd9e94f4e788fbeb73ea225e129c7768f16955ef9953ea2d39745d56d",
 "chars/luxia.bytes.gz": "6481a2ca8d4d502ee324be0fa3cf6ebaef6f42b56386b7dfabc25cfa280736bc",
 "chars/luxia.png": "a675525e976bed4ff35ab6b7332dce919f02f2f4cf7093eb575b71b7c99e2133",
 "chars/melvie.bytes.gz": "2307d75d50fdfc12666a222d98f528719ce8f572ab18a35b2061832eb155759b",
 "chars/melvie.png": "15487766586ff90b920869b3a72bcd5d483a1186a2a9e012525995a9aaf65b78",
 "chars/mirei.bytes.gz": "88c1a7f26906580f1209955183e4cbc54ee6c7c52d2709b36a06ea0692a5f5e3",
 "chars/mirei.png": "6f69d0ee8e63569891414a682fe90206415724cf71e14d42ad85e61d1f462023",
 "chars/nidra.bytes.gz": "d4d7e9cdbe694dc608c8d6cec3131d73e0f966cda692046614bd95f46f3992d9",
 "chars/nidra.png": "4a5f9f7d44c7a56bb095d347ad17c9d3e645fe61f89b12f2272bc7540ec838b8",
 "chars/nox.bytes.gz": "f3bae2b1d2fe151b226618812f2e57605b6b47fe4917c51031de28e3cc0c5b26",
 "chars/nox.png": "58b1b9bf7549f74c22a65b9afbfb2f9b6f6b7bfb6f60ae1c4a0a90e12e99e089",
 "chars/riese.bytes.gz": "aa6265d89f0d743b7a2bbcb122673ce6048ac3f95d363bd0bb97a073f29b4ded",
 "chars/riese.png": "76f124b794185878de65ab8170062f42c1bb307b9bf09497175999d0a4311bca",
 "chars/shion.bytes.gz": "1c5cb857642a2680f74702608159de14356e0b49b24418ffcc3432fd5f7a068e",
 "chars/shion.png": "58450b26fa40747b289c5ba726de4b0115aa4de6316d0bbabcb4109b09eea42b",
 "chars/solaris.bytes.gz": "ba04be643323ca280c7a300bdfbe046c8edea2bf1a14defb05b6bbd27e6d28ba",
 "chars/solaris.png": "ac1cdc05124fd5184b38f15077a002f8d0c51f62621827763762225bf69d2a5d",
 "chars/toto.bytes.gz": "0aac1069c0f1c21f1d7ae3f93675e4f00a094c94320a47deaa4e02dcd535f819",
 "chars/toto.png": "af204801489d215b48e9022e88b14118c7265825754528090584bc03f883c2e4",
 "chars/vald.bytes.gz": "9889d812286eaaada0bf2aa1e37d67db7f843d3403daa417b6813a299dc025ab",
 "chars/vald.png": "45ce8e3ec16668a42fdcc34542dd8fb9a861db7c1e987d69fc1f15c0f762bd6b",
 "chars/valerie.bytes.gz": "1ec148c030ce43674a3db0c5b9a77a848a169b1be88c08fa0917720ef2bc4cc9",
 "chars/valerie.png": "68e410a15f4f33aacbe64360c0525824b8c464d22ff3ed4683ad0f9526e879ce",
 "chars/valganos.bytes.gz": "620b4dac1ea570e7513a14d6403e9863c533179d98304c22b0f72642adba1c15",
 "chars/valganos.png": "9a97b3222e6daa40b86fcb7522d274954ba779c3cbf7d08c25157e9686e30488",
 "chars/vulka.bytes.gz": "736552e989327250af1a3a9697dafa11050e219feb015eed8624a9371825b860",
 "chars/vulka.png": "00dcd6a68de4abfe98b7ac7860186c7087450e5da52a7f4333f0297c335e83c1",
 "chars/zephyr.bytes.gz": "dad888a42dfaaf99af41bcd3bacfa86ce0b715e35a9289072e419aefa955de92",
 "chars/zephyr.png": "a886becacb7295124f2670aac91ec9891191668024b91c211533fb2c8584ae11",
 "font.woff2": "d5074587f5f2a4a41cec1d2c96178110c5fafd32d8fa3145df3b01cc5a7923bd",
 "icons/crest-180.png": "f33e7c7fca210ff622da560687669cf638231772fe2141d42db1ad05f72b0e1b",
 "icons/crest-192.png": "1b3122015bbc0eebce83db8263080258a3adcacc80a3f3ba3e7dd3e8ad44b261",
 "icons/crest-512.png": "4b7f3828f799b78e66366b1e2e96df11358cd459aebce6290c0028967b08ba36",
 "icons/crest-maskable-512.png": "fe563f2ec221d72517ad430edb747ce080631d8876e0a8a469d51d0afa3234a4",
 "illust/list.txt": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
 "index.html": "db7fd46644ced090566309e76a772f57faafafb162eed3659814d335edb6dc8d",
 "main.js": "edde29b862f1a6deb6384c95e0962ea5f0f53c4131ede01d90cd71e1c33445c4",
 "manifest.webmanifest": "b5db46966b72793a59fc01c8c5814973d9e1ad82c8d0878fc59005be551877de"
};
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

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), list = Object.keys(FILES);
  await Promise.all([0, 1, 2, 3].map(async () => { while (list.length) await save(cache, list.pop()); }));
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), keep = new Set(Object.keys(FILES).map(key));
  for (const r of await cache.keys()) if (!keep.has(r.url)) await cache.delete(r);
  await self.clients.claim();
})()));

// 新しい版は、ゲームの起動時にだけ切りかえる（遊んでいる途中では入れかえない）
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(ROOT)) return;
  const f = u.pathname.slice(new URL(ROOT).pathname.length) || 'index.html';
  if (Object.hasOwn(FILES, f)) e.respondWith(caches.match(key(f)).then(r => r || fetch(e.request)));
});
