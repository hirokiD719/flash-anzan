// Blenderで建てて写した部屋（rooms/*.webp、作り方は tools/rooms.py）。目の位置から見た6枚の絵を、目のまわりに箱の形に並べる
import * as THREE from './vendor/three.module.min.js';
import { renderer } from './view.js';

const { PI } = Math, D = 20, got = new Map(), wait = {}, tex = new THREE.TextureLoader();
// 0〜3: 前・左・後ろ・右  u: 上  d: 下
const SIDE = { 0: [0, 0], 1: [0, PI / 2], 2: [0, PI], 3: [0, -PI / 2], u: [PI / 2, 0], d: [-PI / 2, 0] };
export const panoReady = id => got.has(id);
export const loadPano = id => wait[id] ||= Promise.all(Object.keys(SIDE).map(k => tex.loadAsync(`./rooms/${id}-${k}.webp`))).then(list => {
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(D * 2, D * 2), mats = [];
  Object.values(SIDE).forEach(([rx, ry], i) => {
    const t = list[i]; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; renderer.initTexture(t);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, depthWrite: false })), h = new THREE.Group(); m.position.z = -D; m.renderOrder = -1; mats.push(m.material); h.rotation.set(rx, ry, 0); h.add(m); g.add(h);
  });
  got.set(id, { root: g, shade(k) { for (const m of mats) m.color.setScalar(k); }, dispose() { g.removeFromParent(); geo.dispose(); for (const m of mats) { m.map.dispose(); m.dispose(); } } }); return true;
}).catch(() => { delete wait[id]; return false; });
export const pano = id => got.get(id);
// 使わない部屋の絵を片づける（メモリーを空ける）
export function keepOnly(...ids) { for (const [id, p] of got) if (!ids.includes(id)) { p.dispose(); got.delete(id); delete wait[id]; } }
