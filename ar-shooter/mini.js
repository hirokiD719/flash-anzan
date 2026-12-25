// 画面の中の小さなわくに、動く3Dを出す（エモートの見本・ガチャの機械）。大きい画面に描いてから写す
import { renderer, V } from './view.js';
let cur = null;
export const set = (cv, draw) => { cur = cv ? { cv, draw } : null; };
export const drop = cv => { if (cur?.cv === cv) cur = null; };
export const on = () => !!cur && cur.cv.isConnected && cur.cv.getClientRects().length > 0;
export const paint = (scene, cam) => renderer.render(scene, cam);
export const render = dt => shot(cur.cv, cur.draw, dt);
export const still = (cv, draw) => shot(cv, draw, 0);
function shot(cv, draw, dt) {
  const gl = renderer.domElement, r = renderer.getPixelRatio(), w = Math.min(cv.clientWidth, V.W), h = Math.min(cv.clientHeight, V.H); if (w < 8 || h < 8) return;
  const W = Math.round(w * r), H = Math.round(h * r); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  renderer.setViewport(0, 0, w, h); renderer.clear(); draw(dt, w, h); renderer.setViewport(0, 0, V.W, V.H);
  const c = cv.getContext('2d'); c.clearRect(0, 0, W, H); c.drawImage(gl, 0, gl.height - H, W, H, 0, 0, W, H);
}
