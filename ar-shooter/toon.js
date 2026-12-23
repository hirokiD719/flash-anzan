// 絵柄。3段階の影とふちどりで、アニメのように見せる（衣装・ダンジョンの敵で使う）
import * as THREE from './vendor/three.module.min.js';

const grad = new THREE.DataTexture(new Uint8Array([105, 190, 255]), 3, 1, THREE.RedFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
export const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o });
export const glow = color => new THREE.MeshBasicMaterial({ color });
export const NAVY = 0x1b2033;

// ふちどり：裏返した同じ形を、少しだけふくらませて後ろに描く
const hull = new THREE.MeshBasicMaterial({ color: 0x0d1119, side: THREE.BackSide });
hull.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  mvPosition.xyz += normalize(normalMatrix * normal) * (.004 - mvPosition.z * .0021); gl_Position = projectionMatrix * mvPosition;`); };
export function outline(root) {
  const list = []; root.traverse(o => { if (o.isMesh && o.material.isMeshToonMaterial) list.push(o); });
  return list.map(m => { const h = new THREE.Mesh(m.geometry, hull); m.add(h); return h; });
}

// ---- 使い回す形。捨てないこと ----
export const SPH = new THREE.SphereGeometry(1, 22, 16), BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 20), CONE = new THREE.ConeGeometry(1, 1, 16), LIMB = new THREE.CylinderGeometry(1, 1, 1, 14, 1);
const kept = {};
export const torus = (r, arc = Math.PI * 2) => kept[`t${r}_${arc}`] ||= new THREE.TorusGeometry(1, r, 10, 30, arc);
export const taper = (a, b, seg = 18) => kept[`c${a}_${b}_${seg}`] ||= new THREE.CylinderGeometry(a, b, 1, seg);
const shape = (id, pts) => kept[id] ||= new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))));
export const EYE = shape('eye', [[-1, 0.62], [1, 0.1], [0.85, -0.5], [0.1, -0.72], [-0.75, -0.35]]);        // つり上がった目（左目。右は裏返す）
export const STAR = shape('star', Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }));
export const BOLT = shape('bolt', [[0.25, 1], [-0.6, -0.1], [-0.05, -0.1], [-0.3, -1], [0.6, 0.2], [0.05, 0.2]]);
for (const g of [EYE, STAR, BOLT]) g.keep = true;
export const isShared = g => [SPH, BOX, CYL, CONE, LIMB].includes(g) || Object.values(kept).includes(g);
// 部品を組み立てる道具
export function kit() {
  const mats = [];
  const M = (c, o) => { const m = toon(c, o); mats.push(m); return m; }, L = c => { const m = glow(c); mats.push(m); return m; };
  const add = (g, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  const two = f => { f(-1); f(1); };
  const eyes = (g, mat, x, y, z, s, tilt = 0) => two(k => { const e = add(g, EYE, mat, x * k, y, z, s * -k, s, s, 0, 0, tilt * k); mat.side = THREE.DoubleSide; e.userData.eye = true; });
  return { mats, M, L, add, two, eyes, group: (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; } };
}
