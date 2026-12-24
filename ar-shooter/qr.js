// 招待のQRコード：へやの画面に出す・カメラで読み取る。映像は端末の中だけで調べ、送らない
import { cleanCode } from './net.js';
import { $ } from './state.js';

export const inviteURL = code => `${location.origin}${location.pathname}?room=${code}`;
export async function drawQR(el, code) {
  if (el.dataset.code === code) return;
  el.dataset.code = code; el.replaceChildren();
  const { default: qrcode } = await import('./vendor/qrcode.min.js'), q = qrcode(0, 'M'); q.addData(inviteURL(code)); q.make();
  if (el.dataset.code !== code) return;
  const n = q.getModuleCount(), px = 8, edge = 4, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = (n + edge * 2) * px; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + edge) * px, (r + edge) * px, px, px);
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'へやに入るためのQRコード'); el.append(c);
}
// 読み取った文から、へやのコードを取り出す。ほかのQRコードなら空
export function codeFrom(text) {
  const m = /[?&]room=([A-Za-z0-9]{6})(?![A-Za-z0-9])/.exec(text) || /^\s*([A-Za-z0-9]{6})\s*$/.exec(text);
  return m ? cleanCode(m[1]) : '';
}

// ---- 読み取り ---- 端末に読み取り機能があればそれを使い、なければ（iPhoneなど）jsQR で調べる
let reader, live = null;
export const warmUp = () => reader ||= (async () => {
  try { if ((await window.BarcodeDetector?.getSupportedFormats())?.includes('qr_code')) { const d = new BarcodeDetector({ formats: ['qr_code'] }); return { name: 'native', read: async v => (await d.detect(v)).map(r => r.rawValue) }; } } catch { /* 下の方法で読む */ }
  const { default: jsQR } = await import('./vendor/jsqr.min.js'), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let turn = 0;
  // 真ん中の正方形を小さくして調べる。遠くの小さなコードも読めるよう、1回おきに中央を拡大する
  return { name: 'jsqr', read: async v => {
    const side = Math.min(v.videoWidth, v.videoHeight), s = side * (turn++ % 2 ? 0.55 : 1), n = Math.min(480, Math.round(s)); if (!s) return [];
    if (c.width !== n) c.width = c.height = n;
    x.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, n, n);
    const r = jsQR(x.getImageData(0, 0, n, n).data, n, n, { inversionAttempts: 'dontInvert' }); return r ? [r.data] : [];
  } };
})().catch(e => { reader = null; throw e; });
const wait = v => new Promise(r => { const t = setTimeout(r, 250); const go = () => { clearTimeout(t); r(); }; v.requestVideoFrameCallback ? v.requestVideoFrameCallback(go) : requestAnimationFrame(go); });
export function stopScan() { if (!live) return; live.on = false; live.stream?.getTracks().forEach(t => t.stop()); live = null; $('qCam').srcObject = null; }
// 見つかったら found(コード) を1回だけ呼ぶ。うまくいかないときは、理由の文を返す
export async function startScan(found, note) {
  stopScan(); const me = live = { on: true }, v = $('qCam'), ready = warmUp(); ready.catch(() => {});
  try {
    if (!navigator.mediaDevices?.getUserMedia) return 'この環境ではカメラが使えません。';
    const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
    if (!me.on) { stream.getTracks().forEach(t => t.stop()); return ''; }
    me.stream = stream; v.srcObject = stream; stream.getVideoTracks()[0].applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}); await v.play().catch(() => {});
  } catch (e) { return !me.on ? '' : e.name === 'NotAllowedError' ? 'カメラを使えませんでした。ブラウザの設定でこのサイトのカメラを許可してください。' : 'この環境ではカメラが使えません。'; }
  let r; try { r = await ready; } catch { if (me.on) stopScan(); return '読み取りの準備ができませんでした。電波のよい所でもう一度ためしてください。'; }
  (async () => {
    let bad = 0;
    while (me.on) {
      await wait(v); if (!me.on) return;
      let list = []; try { list = await r.read(v); } catch { if (r.name === 'native' && ++bad > 5) { window.BarcodeDetector = undefined; reader = null; try { r = await warmUp(); } catch { return; } } }
      if (!me.on) return;
      const code = list.map(codeFrom).find(Boolean); if (code) { stopScan(); found(code); return; }
      if (list.length) note('INKROOMの招待QRコードではないようです');
    }
  })();
  return '';
}
document.addEventListener('visibilitychange', () => { if (document.hidden && live) { stopScan(); $('qBack').click(); } });
