// カメラ映像の「いま画面に見えている範囲」から人をさがし続ける
const SIDE = 384;
export class PersonFinder {
  constructor(video) { this.video = video; this.boxes = []; this.at = 0; this.body = null; this.boxCap = null; this.mirror = false; this.on = false; this.cv = document.createElement('canvas'); this.cx = this.cv.getContext('2d', { willReadFrequently: true }); }
  load() { return this.loading ||= this.init().catch(e => { this.loading = null; throw e; }); }
  async init() {
    try { this.run = await this.viaWorker(); }
    catch { const ai = await (await import('./detect-core.js')).createDetector(); this.pose = ai.pose; this.run = (img, what) => ai[what](img); }   // 別スレッドが使えない端末用
  }
  viaWorker() {
    return new Promise((ok, ng) => {
      const w = new Worker(new URL('./detect-worker.js', import.meta.url));
      let wait;
      const bad = e => { w.terminate(); wait ? wait.ng(e) : ng(e); };
      w.onerror = bad;
      w.onmessage = ({ data }) => {
        if (data.error) return bad(new Error(data.error));
        if (data.ok) this.pose = data.pose;
        if (data.ok) return ok((img, what) => new Promise((ok, ng) => { wait = { ok, ng }; w.postMessage({ what, buf: img.data.buffer, w: img.width, h: img.height }, [img.data.buffer]); }));
        wait.ok(data.out);
      };
      w.postMessage('init');
    });
  }
  // view() は { W, H, zoom, cap } を返す。cap は撮ったときの向き。枠と体の動きを交互に調べる
  async start(view) {
    if (this.on) return;
    this.on = true; let turn = 0;
    const me = this.token = {};
    while (this.on && this.token === me) {
      const t = performance.now(), v = this.video, { W, H, zoom, cap } = view(), body = this.pose && turn++ % 2 === 0;
      if (v.videoWidth && !document.hidden) {
        const s = Math.max(W / v.videoWidth, H / v.videoHeight) * zoom, sw = W / s, sh = H / s, k = SIDE / Math.max(sw, sh);
        const w = this.cv.width = Math.round(sw * k), h = this.cv.height = Math.round(sh * k);
        this.cx.setTransform(this.mirror ? -1 : 1, 0, 0, 1, this.mirror ? w : 0, 0);
        this.cx.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, w, h);
        try {
          const out = await this.run(this.cx.getImageData(0, 0, w, h), body ? 'body' : 'box'), at = performance.now();
          if (!this.on || this.token !== me) return;
          if (body) { if (out) this.body = { l: out, cap, at }; } else { this.boxes = out; this.at = at; this.boxCap = cap; }
        }
        catch { this.boxes = []; this.body = null; this.loading = null; await this.load().catch(() => {}); }
      }
      await new Promise(r => setTimeout(r, Math.max(8, 45 - (performance.now() - t))));
    }
  }
  stop() { this.on = false; this.boxes = []; this.body = null; this.token = null; }
  fresh() { return performance.now() - this.at < 700 ? this.boxes : []; }
  // 画面の中心に人がいるか。'head' | 'body' | null
  aimed() {
    let hit = null;
    for (const [x, y, w, h] of this.fresh()) {
      const px = w * 0.06, py = h * 0.03;
      if (0.5 < x - px || 0.5 > x + w + px || 0.5 < y - py || 0.5 > y + h + py) continue;
      if (h > w * 1.3 && 0.5 < y + h * 0.17) return 'head';
      hit = 'body';
    }
    return hit;
  }
}
