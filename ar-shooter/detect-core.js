// 人の検出（MediaPipe）。画像は端末の中だけで処理する。
export async function createDetector() {
  const at = p => new URL('./vendor/vision/' + p, import.meta.url).href;
  const { ObjectDetector } = await import('./vendor/vision/vision_bundle.mjs');
  const det = await ObjectDetector.createFromOptions(
    { wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') },
    { baseOptions: { modelAssetPath: at('efficientdet_lite0.tflite'), delegate: 'CPU' }, runningMode: 'IMAGE', scoreThreshold: 0.4, maxResults: 4, categoryAllowlist: ['person'] });
  // 戻り値は画像の幅・高さを1とした枠 [左, 上, 幅, 高さ]
  return img => det.detect(img).detections.map(({ boundingBox: b }) => [b.originX / img.width, b.originY / img.height, b.width / img.width, b.height / img.height]);
}
