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
 "_framework/WebPreview.dll": "e68b208dc95a226ca9556e49738c4fe165f35168dc5d77819d4fab92b0201941",
 "_framework/blazor.boot.json": "68e300bbb3039b1b7e448088f87b370bb8854bafa8e691ecff4d50ccc8e54a23",
 "_framework/dotnet.js": "63969fed0cf65aea6e9529dbaf4953efa60dfac49f8627bde03302dde0899a9d",
 "_framework/dotnet.native.8.0.34.cjfico3ys8.js": "8cce420d81abb52da9034a32b5402b2ab189f52e8ebe5c347fc779e8b31f45e8",
 "_framework/dotnet.native.wasm": "f35ef3a750181d684a2302b8603360ee885200985520dafcf8dddbda0b8fe7c7",
 "_framework/dotnet.runtime.8.0.34.8s0kggyei6.js": "c9f79917ee38b26e559a7b73c797095164d09eb7aa39ec35c0d24f208ec858fe",
 "chars/allen.bytes.gz": "f22ec7a45cde3b382a362373fd57a1cd55d603411685c28558dd4eb8ece49073",
 "chars/allen.png": "22ee6e7866e94cc018ebaa2c5373f179d9cee470b6aa49fdcbffea49f48533f7",
 "chars/celes.bytes.gz": "b5af71f513627caa2efe6966d5bf4572deb8d0c422f5c75240092f1f9a90ced6",
 "chars/celes.png": "ddcdd40ae518d3dcd835edd672760afe3c3dfe23afa405f054498255a898d509",
 "chars/fio.bytes.gz": "8e788ae8ac4e914412fd1c43fa7aa1b0165678b26e4f77ead956aea4ff846c91",
 "chars/fio.png": "fb8a03345f46d9ef2ab4c9d8221416add647cbb095872d58221873ce45d145d4",
 "chars/gald.bytes.gz": "3798ec65185af96e6c0b4ec8653ce1f33facb60af9771215d1dd684f577412dd",
 "chars/gald.png": "ac37b1335b02b3a546a8a72bbbc1deddd8667251ffac29d1cf620d7b4d43f55f",
 "chars/guardian.bytes.gz": "829ab96e0bf6fdedae8ad4a0d99ac21225a1d55270d049e35ebbca6089c2c039",
 "chars/guardian.png": "da0904f0af9086776dcfd4041079fbdd562985b98b137d4582a682f116f03f57",
 "chars/icedragon.bytes.gz": "755a1568013b769b19bdd80dfaa7822d83656fcb73ee91d9c8ec13e02cbff24d",
 "chars/icedragon.png": "af2444ab861d052f121bed6be84e30aa73ab26571d919e4daffe6678a964be23",
 "chars/igna.bytes.gz": "a2bd72aad462e76d1501f37ca429a119137aa4ae3c5820d0137027e7b6ff82cc",
 "chars/igna.png": "7ef14c2fa6396d00d707fe3fb4c0f3c6eba4c89d0dd71c6ea490dbfc27a6ac6a",
 "chars/luxia.bytes.gz": "428587757cddd2ad7cb283af61ccb589d94461bd32d90a761884e08ca7b9fab9",
 "chars/luxia.png": "b85a815ab08c5759012128b39ff2afec839214d3c7700559e6dccf8f87342be4",
 "chars/melvie.bytes.gz": "2307d75d50fdfc12666a222d98f528719ce8f572ab18a35b2061832eb155759b",
 "chars/melvie.png": "15487766586ff90b920869b3a72bcd5d483a1186a2a9e012525995a9aaf65b78",
 "chars/mirei.bytes.gz": "3fb966976efc375a99e18f81239935ea6f39a05fb1117bc0a0a27183b0e31fc0",
 "chars/mirei.png": "dcb54db4b87424f57cb475930dc520a44da9ef18bca4a487ab9ad6f1579dc1ce",
 "chars/nidra.bytes.gz": "d4d7e9cdbe694dc608c8d6cec3131d73e0f966cda692046614bd95f46f3992d9",
 "chars/nidra.png": "4a5f9f7d44c7a56bb095d347ad17c9d3e645fe61f89b12f2272bc7540ec838b8",
 "chars/nox.bytes.gz": "d562bb6872f951d78fb48b58ed3996c411936a6da5fb990699182f8621c31e19",
 "chars/nox.png": "b486b12c4ddd505e0fcf36cfe07f6f256f758a645a604df15f9dc272c62d2b82",
 "chars/riese.bytes.gz": "959cc8555d48a9699c860b65a7c0ec02d6a1c4c804bcabaa2effbace3930268d",
 "chars/riese.png": "a0c313342f142def4e7a83d1735edbb0249fc82afdddb38e8e32e3345ec64fb4",
 "chars/shion.bytes.gz": "8c0f8ecfa12cd26ae1337b60439e9eace09a0d571727da6970823af2c70ce658",
 "chars/shion.png": "4ac1e03d6eee58f7d26f6a84f97c9e32e4062861b06fc9637eaa4872ff4fca40",
 "chars/solaris.bytes.gz": "ba04be643323ca280c7a300bdfbe046c8edea2bf1a14defb05b6bbd27e6d28ba",
 "chars/solaris.png": "ac1cdc05124fd5184b38f15077a002f8d0c51f62621827763762225bf69d2a5d",
 "chars/toto.bytes.gz": "683472601e510a7303fcae2293690d55fcdb81d1d82264aca88261021defe623",
 "chars/toto.png": "408e749c70cbf256b3842610817dd870b6564c90b93d23c6c234166bbf03a072",
 "chars/vald.bytes.gz": "9889d812286eaaada0bf2aa1e37d67db7f843d3403daa417b6813a299dc025ab",
 "chars/vald.png": "45ce8e3ec16668a42fdcc34542dd8fb9a861db7c1e987d69fc1f15c0f762bd6b",
 "chars/valerie.bytes.gz": "17ab642c7fabf7e15f44e6adfaa3f1eff2e1792c3dd5c6233f3ab2eb257e0c59",
 "chars/valerie.png": "502ff295ccf774096946d54c1429b4f9ad2b123e09af85ad43ec3167fe18d7b0",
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
