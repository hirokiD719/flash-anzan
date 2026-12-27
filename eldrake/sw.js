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
 "_framework/WebPreview.dll": "11b23e1ba168a1165bf17201c6f544593bacb9316d3593da270b38a6a956b513",
 "_framework/blazor.boot.json": "4ef9bf894c5f9220eab167e92a44af8f725f3c657bbe437f26f7663a9473bfec",
 "_framework/dotnet.js": "63969fed0cf65aea6e9529dbaf4953efa60dfac49f8627bde03302dde0899a9d",
 "_framework/dotnet.native.8.0.34.cjfico3ys8.js": "8cce420d81abb52da9034a32b5402b2ab189f52e8ebe5c347fc779e8b31f45e8",
 "_framework/dotnet.native.wasm": "f35ef3a750181d684a2302b8603360ee885200985520dafcf8dddbda0b8fe7c7",
 "_framework/dotnet.runtime.8.0.34.8s0kggyei6.js": "c9f79917ee38b26e559a7b73c797095164d09eb7aa39ec35c0d24f208ec858fe",
 "chars/allen.bytes.gz": "3517bd6e6529da34799f319e3cf5319e22f0da247b3b65e5e1c56f2ddf614dba",
 "chars/allen.png": "a4a7e6e7e88dc7b0f9c73c472d514e769e32d88afaf5b3f1bcea30b199979f0c",
 "chars/celes.bytes.gz": "005d7d19250e017eb545d51a17e2c68909746d4e84e96c3fe7d43cf88ab9e511",
 "chars/celes.png": "c13a4460830d60d2b54b08ae4bfbd86d6c29eb4ffaa7d97c25e449e671aaddf7",
 "chars/fio.bytes.gz": "7f37e8b9abdb5058c8d8f61d465e46263eb8c0887fd87deef58d31bb29437105",
 "chars/fio.png": "43e3571c336c0fc66d00b616ff6146c0d3cd806bfd220a5236dbce439e903fa1",
 "chars/gald.bytes.gz": "8eb87f0ef84d40fbb38b1d2b28af3583a18fabdce624feff75589aa80432f95f",
 "chars/gald.png": "ba0ea248b56585932fe08f3d6db0631510931fe93fec702094a3dd6bdf52c04e",
 "chars/guardian.bytes.gz": "829ab96e0bf6fdedae8ad4a0d99ac21225a1d55270d049e35ebbca6089c2c039",
 "chars/guardian.png": "da0904f0af9086776dcfd4041079fbdd562985b98b137d4582a682f116f03f57",
 "chars/icedragon.bytes.gz": "755a1568013b769b19bdd80dfaa7822d83656fcb73ee91d9c8ec13e02cbff24d",
 "chars/icedragon.png": "af2444ab861d052f121bed6be84e30aa73ab26571d919e4daffe6678a964be23",
 "chars/igna.bytes.gz": "07e4404f641d708aae7b98501403ba9170ffb5d7fa2bc1f99f1fc69e73435611",
 "chars/igna.png": "8f6f3973851d6c8efc2de784c67df86c7e56f59a7a1d3a6ce02888548c2a63c1",
 "chars/luxia.bytes.gz": "4cdd9930c1c3faeb7d79e4c143807449aa109a9bb17a7e478cfbc94e88da2a11",
 "chars/luxia.png": "949ad58fc21ed1320949f8d5eb54a3a27f48ca76151f42fa7ba1e41565805448",
 "chars/melvie.bytes.gz": "2307d75d50fdfc12666a222d98f528719ce8f572ab18a35b2061832eb155759b",
 "chars/melvie.png": "15487766586ff90b920869b3a72bcd5d483a1186a2a9e012525995a9aaf65b78",
 "chars/mirei.bytes.gz": "996102b79cc58303d3f9481875431186de61a04c1c2f5d46aba4f8c8039f4379",
 "chars/mirei.png": "fce80484ab0859f2e2ef2638dfdc19d521c2dcc2235f628134c94abc600ac71e",
 "chars/nidra.bytes.gz": "d4d7e9cdbe694dc608c8d6cec3131d73e0f966cda692046614bd95f46f3992d9",
 "chars/nidra.png": "4a5f9f7d44c7a56bb095d347ad17c9d3e645fe61f89b12f2272bc7540ec838b8",
 "chars/nox.bytes.gz": "e392a6b77be8d02bf50010e3d68b7791fe22d5572e6db5bf3a7abfd99f3552b2",
 "chars/nox.png": "e25697a70bc34c8cc73ff16759dc7ff91be56f2afb88c10286cc20803a893e26",
 "chars/riese.bytes.gz": "cf5b09931529a8921582c6e83c05a98196c8ff1ba1276cd0c202d05611f8b9b7",
 "chars/riese.png": "755cdc6bcc755b3957d0d30f9ce12b5d02d5a008c01f5426975092c8a1e030cf",
 "chars/shion.bytes.gz": "7324715cbe16d63ae5618b5998c5bff6e7300b62f0aa98f7f9e64396742b7947",
 "chars/shion.png": "4dc92d2c876e7e0289321e80da67e267ab60261b70499450449a9108f19d1d1b",
 "chars/solaris.bytes.gz": "ba04be643323ca280c7a300bdfbe046c8edea2bf1a14defb05b6bbd27e6d28ba",
 "chars/solaris.png": "ac1cdc05124fd5184b38f15077a002f8d0c51f62621827763762225bf69d2a5d",
 "chars/toto.bytes.gz": "a2eab2b31b2744b1e9909741a39050ec0cb4b3a93c7c616a522007b8a8c4b1a6",
 "chars/toto.png": "7edb13d713943f4ff575fcbdf371510f514f1a0d4109db7f9258b2272a133dc6",
 "chars/vald.bytes.gz": "9889d812286eaaada0bf2aa1e37d67db7f843d3403daa417b6813a299dc025ab",
 "chars/vald.png": "45ce8e3ec16668a42fdcc34542dd8fb9a861db7c1e987d69fc1f15c0f762bd6b",
 "chars/valerie.bytes.gz": "3f379f03311c2780b7c404d4bfbb3dd2c8a880ad86cf317eeb7026adb30be7f9",
 "chars/valerie.png": "6bb413b477a6e3d1b81e623d8d8b2c6e8ed8362633d13ff16df588f218f00d37",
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
 "index.html": "64afcea7a264bc94066f3c5a442d8afab55b927dd85673b2bcda07ca5355f0fa",
 "main.js": "6eec1b31080085bd85f95d8b803729be068b62f4c0e6cbd9c3ed5b247992c784",
 "manifest.webmanifest": "b5db46966b72793a59fc01c8c5814973d9e1ad82c8d0878fc59005be551877de",
 "music/battle.mp3": "f2b9c467790b4df3fdf88c3e21c7f152e6e4dbfc4ff265b7baa2cdcb6661b4e5",
 "music/battle2.mp3": "758626386d9d71b262320f76ad7956b861a03fd6a2b212e874c6fb2b9699d0d9",
 "music/boss.mp3": "b5025c8c4e8195a811766b0d47727871cbe7750e69379ce95ee3ff9a49ec205e",
 "music/defeat.mp3": "c376e39fbe153a5b4e3b21f6673185aa3cd86c4f7c692f2e40283d6758f77b1b",
 "music/home.mp3": "f1890e68c6de0576dea5d442ba8814937f4cbeed59b0c281fe4b81f3230b8245",
 "music/last.mp3": "8d1c9c66d80f29ad8c61a1320585e735c7cda527f34017b36d3b7816120f0633",
 "music/loops.json": "49535486a4827c6f082c75709712b465b851768a502715271d1f23564245f0f0",
 "music/result.mp3": "ab7e6c3a2fb17e404d02e7e612ba452ab2613d67ebe2c025ca889213bc3f2d69",
 "music/story.mp3": "cafffbdb6d40623e2b32c25dbb99d7bfb2407bb8b8c4f49df27c9c44dedbd781",
 "music/title.mp3": "36adf8c0bc59d391992460f83346ff32c8c1981cb3f2edabdaf177ad3eeaf3fd",
 "music/victory.mp3": "efff0189b8564ee97266452475bbc54101bb243e57cee25e71ddc506d1b99f8e"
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
self.addEventListener('message', e => { if (e.data === 'update') e.waitUntil(self.skipWaiting()); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(ROOT)) return;
  const f = u.pathname.slice(new URL(ROOT).pathname.length) || 'index.html';
  // 中身をまとめて渡す（少しずつ渡すと、読み終わりを待って新しい版への切りかえが止まることがある）
  if (Object.hasOwn(FILES, f)) e.respondWith(caches.match(key(f)).then(async r => r ? new Response(await r.arrayBuffer(), { headers: r.headers }) : fetch(e.request)));
});
