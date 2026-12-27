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
 "_framework/WebPreview.dll": "82d465aecf7dacc1869811ae456b0beb948a7dc0d33d5543698a72d848fbd0ff",
 "_framework/blazor.boot.json": "ee9ccacef22b8655d26d5a1b17eab5916474dcaec6e76becea2c3712523863d4",
 "_framework/dotnet.js": "63969fed0cf65aea6e9529dbaf4953efa60dfac49f8627bde03302dde0899a9d",
 "_framework/dotnet.native.8.0.34.cjfico3ys8.js": "8cce420d81abb52da9034a32b5402b2ab189f52e8ebe5c347fc779e8b31f45e8",
 "_framework/dotnet.native.wasm": "f35ef3a750181d684a2302b8603360ee885200985520dafcf8dddbda0b8fe7c7",
 "_framework/dotnet.runtime.8.0.34.8s0kggyei6.js": "c9f79917ee38b26e559a7b73c797095164d09eb7aa39ec35c0d24f208ec858fe",
 "chars/allen.bytes.gz": "abeedbda7314b4a4b1ee207ac69facdff825bf07e1be38d5fcf951931957310c",
 "chars/allen.png": "7aa180d14fd899f328dc10aea2d74281ef5b5c1636cd6f92c9c34c1675c65451",
 "chars/celes.bytes.gz": "77d7fa769c992327b594f3c4159cb380e9fe0acbad38c070073f357415b157b0",
 "chars/celes.png": "5b6610e2a52cba2ed9b311c8c8f9d3011e330800ddfcf30799f3998f00b2e716",
 "chars/fio.bytes.gz": "87550600f8091f4608ec3d78f0d0f3a4861cf70c390bbe57e136981d100b7d66",
 "chars/fio.png": "41810fe91b3c6b23c424a2d9d33895e7528ba7b746ce3dcdf7cbc5fb904bcfee",
 "chars/gald.bytes.gz": "255f687131dfc7181a4cd832ab90ef0a127f0b2893b959417f71fbd5eba3d053",
 "chars/gald.png": "4fff71f55e163c32a53a005b0268a854178754cd6cc9bf45ad6998c070b03d3f",
 "chars/guardian.bytes.gz": "829ab96e0bf6fdedae8ad4a0d99ac21225a1d55270d049e35ebbca6089c2c039",
 "chars/guardian.png": "da0904f0af9086776dcfd4041079fbdd562985b98b137d4582a682f116f03f57",
 "chars/icedragon.bytes.gz": "755a1568013b769b19bdd80dfaa7822d83656fcb73ee91d9c8ec13e02cbff24d",
 "chars/icedragon.png": "af2444ab861d052f121bed6be84e30aa73ab26571d919e4daffe6678a964be23",
 "chars/igna.bytes.gz": "5603097bfc2fafd683cdad9ae80f88d859ce048afe746f7264d95ca3a17299a9",
 "chars/igna.png": "718ae3709227c7c8d0acf4c3083c31479d6976339ef23bb33b982f681a8a5ead",
 "chars/luxia.bytes.gz": "37118355f6add4bc93e2787e17c1e4b8a7c5f4b94a3cbb7242c68b4fbbd91bac",
 "chars/luxia.png": "5594a1a0ddff98376fd27bcfc09acaf926188ba3a1667f48bc552621e7b41dcb",
 "chars/melvie.bytes.gz": "2307d75d50fdfc12666a222d98f528719ce8f572ab18a35b2061832eb155759b",
 "chars/melvie.png": "15487766586ff90b920869b3a72bcd5d483a1186a2a9e012525995a9aaf65b78",
 "chars/mirei.bytes.gz": "a434160994ce6a979b1987c71fc2280a36fead97106b9cf4ef57c27a39360ba6",
 "chars/mirei.png": "3e82e8f3d068d27dca099ffcf4d0b43175012a710bcd8c79afefb7223bfdf82b",
 "chars/nidra.bytes.gz": "d4d7e9cdbe694dc608c8d6cec3131d73e0f966cda692046614bd95f46f3992d9",
 "chars/nidra.png": "4a5f9f7d44c7a56bb095d347ad17c9d3e645fe61f89b12f2272bc7540ec838b8",
 "chars/nox.bytes.gz": "387c19eac0207d7337124bec665311757356427706d7a0b7e58a407de460d764",
 "chars/nox.png": "bcfe229317feb7f364142714220e41caf8c5a8ff9cb459ef5480f9301259bf00",
 "chars/riese.bytes.gz": "73bcfa6a8bf8584b964460d620b4b2cc9094e10abc4ab5d3b506d0887db0410d",
 "chars/riese.png": "01daa7b4aa4afb160349b785421e1722da3a2f172ee15fd272f1a3c3de1d2748",
 "chars/shion.bytes.gz": "769377784e92be9b4e01076a872252df5d68d3c154dd04be0a91d2ea7388fd39",
 "chars/shion.png": "b3fffb46f2290ac2efb6693850df8fbd1b7c4c69d7f716a8d40bba4c0ba53926",
 "chars/solaris.bytes.gz": "ba04be643323ca280c7a300bdfbe046c8edea2bf1a14defb05b6bbd27e6d28ba",
 "chars/solaris.png": "ac1cdc05124fd5184b38f15077a002f8d0c51f62621827763762225bf69d2a5d",
 "chars/toto.bytes.gz": "dca6ef866c014f22dddd0c8cbb1f016a9b21d91adfd6e86acf303281b43190c7",
 "chars/toto.png": "12117aff73cdb1def95e100c5ed2bd7294dcb7e64db1c59c0a1e34e4b58e55e2",
 "chars/vald.bytes.gz": "9889d812286eaaada0bf2aa1e37d67db7f843d3403daa417b6813a299dc025ab",
 "chars/vald.png": "45ce8e3ec16668a42fdcc34542dd8fb9a861db7c1e987d69fc1f15c0f762bd6b",
 "chars/valerie.bytes.gz": "28c5811a45ea95e17ce2c385b7113f32a3c9716ad8d0e2800aac40e25cf9eb91",
 "chars/valerie.png": "c8d0961b4c7390f90927cd1cf54bf6fad084d2de745aae2de0778a11ed72f5d3",
 "chars/valganos.bytes.gz": "620b4dac1ea570e7513a14d6403e9863c533179d98304c22b0f72642adba1c15",
 "chars/valganos.png": "9a97b3222e6daa40b86fcb7522d274954ba779c3cbf7d08c25157e9686e30488",
 "chars/vulka.bytes.gz": "736552e989327250af1a3a9697dafa11050e219feb015eed8624a9371825b860",
 "chars/vulka.png": "00dcd6a68de4abfe98b7ac7860186c7087450e5da52a7f4333f0297c335e83c1",
 "chars/zephyr.bytes.gz": "dad888a42dfaaf99af41bcd3bacfa86ce0b715e35a9289072e419aefa955de92",
 "chars/zephyr.png": "a886becacb7295124f2670aac91ec9891191668024b91c211533fb2c8584ae11",
 "font.woff2": "d5074587f5f2a4a41cec1d2c96178110c5fafd32d8fa3145df3b01cc5a7923bd",
 "icons/apple-touch-icon.png": "f33e7c7fca210ff622da560687669cf638231772fe2141d42db1ad05f72b0e1b",
 "icons/icon-192.png": "1b3122015bbc0eebce83db8263080258a3adcacc80a3f3ba3e7dd3e8ad44b261",
 "icons/icon-512.png": "4b7f3828f799b78e66366b1e2e96df11358cd459aebce6290c0028967b08ba36",
 "icons/icon-maskable-512.png": "fe563f2ec221d72517ad430edb747ce080631d8876e0a8a469d51d0afa3234a4",
 "illust/list.txt": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
 "index.html": "bb584a0418fe82d786993dfc41d0211c6cd3552cbbb8ba9ccb17b1d18cae907e",
 "main.js": "1de2148c48af543a27b7becbf09ad97005936a1405dbb9a51b3a3c9ca92cfbb9",
 "manifest.webmanifest": "1c20526aa58be2c4dfd79c265d3d0382148fd1b1381b7840b1273be8e357b44c"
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
