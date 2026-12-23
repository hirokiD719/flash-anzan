// 画面がカクつかないよう、検出を別スレッドで動かす
let ai;
onmessage = async ({ data }) => {
  try {
    if (data === 'init') { ai = await (await import('./detect-core.js')).createDetector(); postMessage({ ok: true, pose: ai.pose }); return; }
    postMessage({ out: ai[data.what](new ImageData(new Uint8ClampedArray(data.buf), data.w, data.h)) });
  } catch (e) { postMessage({ error: String(e) }); }
};
