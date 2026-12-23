// 人の検出と、体の動きの読み取り（MediaPipe）。画像は端末の中だけで処理する。
export async function createDetector() {
  const at = p => new URL('./vendor/vision/' + p, import.meta.url).href;
  const { ObjectDetector, PoseLandmarker } = await import('./vendor/vision/vision_bundle.mjs');
  const files = { wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') };
  const det = await ObjectDetector.createFromOptions(files,
    { baseOptions: { modelAssetPath: at('efficientdet_lite0.tflite'), delegate: 'CPU' }, runningMode: 'IMAGE', scoreThreshold: 0.4, maxResults: 4, categoryAllowlist: ['person'] });
  let pose = null, last = 0;            // 読みこめなくても、人の検出だけで遊べる
  try { pose = await PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: at('pose_landmarker_lite.task'), delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5 }); } catch {}
  return {
    pose: !!pose,
    // どちらも画像の幅・高さを1とした値で返す
    box: img => det.detect(img).detections.map(({ boundingBox: b }) => [b.originX / img.width, b.originY / img.height, b.width / img.width, b.height / img.height]),
    // 体の33か所の [x, y, 奥行き, 見えている度合い]。いなければ null
    body(img) {
      last = Math.max(last + 1, performance.now());
      const l = pose.detectForVideo(img, last).landmarks[0];
      return l ? l.map(p => [p.x, p.y, p.z, p.visibility]) : null;
    },
  };
}
