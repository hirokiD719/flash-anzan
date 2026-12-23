// 画面がカクつかないよう、検出を別スレッドで動かす
let run;
onmessage = async ({ data }) => {
  try {
    if (data === 'init') { run = await (await import('./detect-core.js')).createDetector(); postMessage({ ok: true }); return; }
    postMessage({ boxes: run(new ImageData(new Uint8ClampedArray(data.buf), data.w, data.h)) });
  } catch (e) { postMessage({ error: String(e) }); }
};
