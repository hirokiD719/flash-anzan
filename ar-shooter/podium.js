// 結果のステージ。遊んだ人の衣装のキャラが、勝てば踊り、負けたらしょんぼりする。対戦では表彰台に全員が並ぶ
import * as THREE from './vendor/three.module.min.js';
import { S, $, calm } from './state.js';
import { renderer, backScene, camera, V, field } from './view.js';
import { makeCostume, standing, COSTUMES, PLAIN } from './costume.js';
import { figureReady, loadFigure } from './figure.js';

const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60), UP = new THREE.Vector3(0, 1, 0), NEAR = new THREE.Vector3(0, 0, 1);
scene.add(new THREE.HemisphereLight(0xffffff, 0x9a90a8, 2.4)); { const d = new THREE.DirectionalLight(0xfff2dd, 2.4); d.position.set(-2, 4, 5); scene.add(d); }
let cast = [], blocks = [], t = 0, on = false, room = false;
const FOOT = 1.42;                      // 肩から足の裏まで
export const active = () => on;

export function drop() { for (const a of cast) { a.gone = true; a.suit.root.removeFromParent(); a.suit.dispose(); } for (const b of blocks) { b.removeFromParent(); b.geometry.dispose(); b.material.map?.dispose(); b.material.dispose(); } cast = []; blocks = []; on = false; $('rays').className = ''; document.body.classList.remove('stage'); }
function label(n, color) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = 128; c.fillStyle = color; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, 0, 128, 14); c.lineWidth = 8; c.strokeStyle = '#17211f'; c.strokeRect(0, 0, 128, 128);
  c.font = '900 84px Head,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 16; c.lineJoin = 'round'; c.strokeStyle = '#17211f'; c.strokeText(n, 64, 72); c.fillStyle = '#fff'; c.fillText(n, 64, 72);
  const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; return x;
}
// list: [{ suit, color, happy, place }]（place: 順位。なければ台を出さない）  see: うしろに、ぬった部屋を見せる
export function open(list, { win, see }) {
  drop(); on = true; t = 0; room = see; const n = list.length, ranked = n > 1 && list.every(x => x.place);
  const at = ranked ? [0, -1.05, 1.05, 2.05] : list.map((_, i) => (i - (n - 1) / 2) * 1.05), mid = ranked && n === 4 ? 0.5 : ranked && n === 2 ? -0.52 : 0;
  [...list].sort((a, b) => (a.place || 0) - (b.place || 0)).forEach((p, i) => {
    const id = Object.hasOwn(COSTUMES, p.suit) ? p.suit : PLAIN, high = ranked ? [0.62, 0.4, 0.24, 0.1][p.place - 1] ?? 0.1 : 0, a = { ...p, x: at[i] - mid, high, i, suit: makeCostume(id, p.color) }; scene.add(a.suit.root); cast.push(a);
    if (!figureReady(id)) loadFigure(id).then(() => { if (a.gone || !figureReady(id)) return; a.suit.root.removeFromParent(); a.suit.dispose(); a.suit = makeCostume(id, p.color); scene.add(a.suit.root); });
    if (ranked) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.96, high, 0.8), new THREE.MeshLambertMaterial({ map: label(p.place, p.color) })); b.position.set(a.x, high / 2, 0); scene.add(b); blocks.push(b); }
  });
  document.body.classList.add('stage'); const r = $('rays'); r.style.setProperty('--c', win ? S.inks[0] : '#4a587c'); r.className = (win ? 'on' : 'on sad') + (see || S.ar ? ' thin' : '');
}
const put = (p, i, x, y, z) => p[i].set(x, y, z);
export function dance(p, t, i) {               // うれしいとき：とびはねる → 片手をつき上げる → 腰をふる
  const part = Math.floor(t / 2.4 + i) % 3, b = t * (calm ? 2 : 7.5), s = Math.sin(b), hop = calm ? 0 : Math.abs(Math.sin(b / 2)); let y = 0;
  if (part === 0) { y = hop * 0.24; for (const [e, h, d] of [[13, 15, 1], [14, 16, -1]]) { put(p, e, d * 0.36, 0.2, 0.06); put(p, h, d * (0.34 + s * 0.05), 0.5, 0.1); } for (const [k, f, d] of [[25, 27, 1], [26, 28, -1]]) { p[k].x += d * 0.05; p[k].y += hop * 0.12; p[k].z += hop * 0.12; p[f].x += d * 0.05; p[f].y += hop * 0.06; } }
  else if (part === 1) { y = Math.max(0, s) * 0.08; put(p, 13, 0.3, 0.18 + s * 0.06, 0.1); put(p, 15, 0.26, 0.5 + s * 0.12, 0.14); put(p, 14, -0.36, -0.2, 0.0); put(p, 16, -0.16, -0.42, 0.14); }
  else { const w = s * 0.09; for (const k of [23, 24, 25, 26]) p[k].x += w; for (const k of [0, 7, 8, 11, 12]) p[k].x -= w * 0.4; put(p, 13, 0.4, -0.06 + s * 0.12, 0.1); put(p, 15, 0.52, 0.22 + s * 0.16, 0.12); put(p, 14, -0.4, -0.06 - s * 0.12, 0.1); put(p, 16, -0.52, 0.22 - s * 0.16, 0.12); }
  return y;
}
function sulk(p, t) {                   // くやしいとき：うなだれる
  const b = Math.sin(t * 1.6) * 0.012; for (const k of [0, 7, 8]) { p[k].y -= 0.13 - b; p[k].z += 0.2; } p[0].y -= 0.1; for (const k of [11, 12]) { p[k].y -= 0.06 - b; p[k].z += 0.1; }
  put(p, 13, 0.24, -0.34 + b, 0.16); put(p, 15, 0.2, -0.62 + b, 0.24); put(p, 14, -0.24, -0.34 + b, 0.16); put(p, 16, -0.2, -0.62 + b, 0.24); for (const k of [25, 26]) p[k].z += 0.07; return -0.02;
}
const TILT = new THREE.Quaternion();
export function update(dt) {
  if (!on) return; t += dt;
  for (const a of cast) {
    const p = standing(t), y = a.happy ? dance(p, t, a.i) : sulk(p, t), drop = Math.max(0, 1 - (t - 0.1 - a.i * 0.12) * 2.6), fall = calm ? 0 : drop * drop * 4;       // 上から飛びおりて登場
    for (const v of p) if (v) { v.x += a.x; v.y += FOOT + a.high + y + fall; }
    TILT.setFromAxisAngle(new THREE.Vector3(1, 0, 0), a.happy ? -0.06 : 0.42); a.suit.pose(p, 1, UP, NEAR, 0, { head: TILT, mood: a.happy ? 'smile' : 'shut' });
  }
}
// 縦長の画面では上に、横長では左に立たせる
export function render() {
  const wide = V.W > V.H, w = Math.max(1.7, cast.length * 1.12), h = 2.75, box = wide ? [V.W * 0.46, V.H * 0.94] : [V.W, V.H * (V.H < 601 ? 0.34 : V.H < 681 ? 0.37 : 0.42)];
  cam.aspect = V.W / V.H; const fit = Math.max(h / box[1], w / box[0]) * V.H, z = fit / 2 / Math.tan(cam.fov * Math.PI / 360);       // fit: 画面の高さぶんに入る長さ
  const cx = wide ? V.W * 0.25 : V.W / 2, foot = wide ? V.H * 0.93 : V.H * (V.H < 601 ? 0.335 : V.H < 681 ? 0.365 : 0.415); cam.position.set((V.W / 2 - cx) / V.H * fit, (foot - V.H / 2) / V.H * fit, z); cam.rotation.set(0, 0, 0); cam.updateProjectionMatrix();
  renderer.clear(); if (room) { field.flush(); field.mesh.visible = true; renderer.render(backScene, camera); renderer.clearDepth(); } renderer.render(scene, cam);
}
