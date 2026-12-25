// ホーム画面のステージ。自分の衣装のキャラが、手をふったり、さわるととびはねたりする
import * as THREE from './vendor/three.module.min.js';
import { S, $, calm } from './state.js';
import { renderer, V } from './view.js';
import { makeCostume, standing } from './costume.js';
import { figureReady, loadFigure } from './figure.js';
import { act } from './emotes.js';
import { save } from './progress.js';

const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60), UP = new THREE.Vector3(0, 1, 0), NEAR = new THREE.Vector3(0, 0, 1), FOOT = 1.42, TALL = 2.45;
scene.add(new THREE.HemisphereLight(0xffffff, 0x9a90a8, 2.4)); { const d = new THREE.DirectionalLight(0xfff2dd, 2.4); d.position.set(-2, 4, 5); scene.add(d); }
// うしろのインクと、足もとの影
const blot = (() => {
  const s = new THREE.Shape(); for (let i = 0; i < 160; i++) { const a = i / 160 * Math.PI * 2, r = 1.12 + 0.14 * Math.sin(a * 3 + 1) + 0.13 * Math.sin(a * 7 + 2) + 0.07 * Math.sin(a * 12); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: '#ffffff' })); m.position.set(0, 1.25, -1.2); scene.add(m); return m;
})();
const shade = (() => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), new THREE.MeshBasicMaterial({ color: '#17211f', transparent: true, opacity: 0.28 })); m.scale.y = 0.2; m.position.set(0, 0, -0.5); scene.add(m); return m; })();
let me = null, key = '', t = 0, glad = 0, span = 0; const up = new THREE.Vector3();
function build(id, color) { if (me) { me.root.removeFromParent(); me.dispose(); } me = makeCostume(id, color); scene.add(me.root); }
export function wear(id, color) {
  if (key === id + color) return; key = id + color; build(id, color); glad = 1.8; span = glad;
  if (!figureReady(id)) loadFigure(id).then(() => { if (key === id + color && figureReady(id)) build(id, color); });
}
export const cheer = () => { glad = span = 3.6; };
export const on = () => S.mode === 'menu' && !$('menu').hidden && $('title').hidden;
const TILT = new THREE.Quaternion(), E = new THREE.Euler();
export function render(dt) {
  if (!me || !on()) return;
  t += dt; glad = Math.max(0, glad - dt); const p = standing(t); let tip = 0; up.copy(UP); blot.visible = shade.visible = true;
  if (glad > 0) act(save.emote, p, span - glad, 0, up);
  else { const w = t % 9; p[14].set(-0.4, -0.16, 0); p[16].set(-0.22, -0.42, 0.2); if (w > 5 && w < 7.4) { const s = calm ? 0 : Math.sin(w * 11); p[13].set(0.38, 0.12, 0.1); p[15].set(0.46 + s * 0.09, 0.46, 0.18); tip = 0.1; } }
  for (const v of p) if (v) v.y += FOOT;
  TILT.setFromEuler(E.set(-0.05, Math.sin(t * 0.5) * 0.16, tip)); me.pose(p, 1, up, NEAR, 0, { head: TILT, mood: glad > 0 || tip ? 'smile' : 'open' }); me.root.rotation.y = -0.18 + Math.sin(t * 0.4) * 0.08;
  if (!calm) blot.rotation.z = t * 0.05;
  // #hero のわくの中に立たせる
  const b = $('hero').getBoundingClientRect(), fit = Math.max(TALL * 1.06 / (b.height - 44), 1.9 / b.width) * V.H, foot = b.bottom - 44;
  cam.aspect = V.W / V.H; cam.position.set((V.W / 2 - b.left - b.width / 2) / V.H * fit, (foot - V.H / 2) / V.H * fit, fit / 2 / Math.tan(cam.fov * Math.PI / 360)); cam.updateProjectionMatrix();
  renderer.clear(); renderer.render(scene, cam);
}
// エモートの見本。mini.js の小さなわくに出す
export const show = (id, suit) => { let t = 0, c = null, fine = false; return (dt, w, h) => {
  if (suit && (!c || !fine && figureReady(suit))) { loadFigure(suit); fine = figureReady(suit); if (c) { c.root.removeFromParent(); c.dispose(); } c = makeCostume(suit, me?.color || '#ff7a1a'); }
  const old = me; if (!c && !me) return; if (c) { if (old) old.root.visible = false; scene.add(c.root); } const self = c || me; t += dt; const p = standing(t); up.copy(UP); act(id, p, t, 0, up); for (const v of p) if (v) v.y += FOOT;
  TILT.setFromEuler(E.set(-0.05, 0, 0)); self.pose(p, 1, up, NEAR, 0, { head: TILT, mood: 'smile' }); self.root.rotation.y = c ? t * 1.1 - 0.3 : -0.12; blot.visible = false; shade.visible = true;
  const fit = Math.max(2.95 / h, 1.7 / w) * h; cam.aspect = w / h; cam.position.set(0, 1.28, fit / 2 / Math.tan(cam.fov * Math.PI / 360)); cam.updateProjectionMatrix(); renderer.render(scene, cam); if (c) { c.root.removeFromParent(); if (old) old.root.visible = true; }
}; };
