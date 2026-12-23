// 着ぐるみ。カメラに映った人の体の動きに合わせて、3Dのキャラを上に重ねる
import * as THREE from './vendor/three.module.min.js';
import { S } from './state.js';
import { scene, camera } from './view.js';

export const COSTUMES = {
  ghost: { name: 'インクおばけ', level: 1 }, frog: { name: 'かえる', level: 1 }, robot: { name: 'ロボット', level: 2 }, cat: { name: 'ねこ', level: 3 },
  kaiju: { name: '段ボール怪獣', level: 4 }, snow: { name: '雪だるま', level: 5 }, shrimp: { name: 'エビフライ', level: 6 }, mama: { name: 'ママ', level: 7 },
};
const FAR = 3.6;                        // 重ねる距離(m)。遮蔽物より奥に置いて、かくれている間は見えないようにする
const WIDE = 1.14;                       // 服がはみ出さないよう、手足を少し太くする
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---- 形 ------------------------------------------------------------
// 大きさは身長170cmくらいの人が基準。頭と胴の原点は頭の中心と胸の下、正面は +Z
const SPH = new THREE.SphereGeometry(1, 24, 18), BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 18), CONE = new THREE.ConeGeometry(1, 1, 18), LIMB = new THREE.CylinderGeometry(1, 1, 1, 14, 1);
export function makeCostume(id, color) {
  const root = new THREE.Group(), head = new THREE.Group(), body = new THREE.Group(), mats = [];
  const M = (c, o = {}) => { const m = new THREE.MeshLambertMaterial({ color: c, ...o }); mats.push(m); return m; };
  const add = (g, geo, mat, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  const hot = M(color), dark = M(0x26332f), white = M(0xf8f8f4), pink = M(0xf58a8a);
  const eyes = (x, y, z, r, w = white) => { for (const s of [-1, 1]) { add(head, SPH, w, x * s, y, z, r, r * 1.1, r * 0.6); add(head, SPH, dark, x * s * 0.92, y, z + r * 0.42, r * 0.5, r * 0.55, r * 0.35); add(head, SPH, white, x * s * 0.92 + r * 0.16, y + r * 0.2, z + r * 0.72, r * 0.14); } };
  // 手足: [太もも・腕の太さと色, 手, 足]
  let arm = [0.1, hot], fore = [0.09, hot], thigh = [0.14, hot], shin = [0.115, hot], hand = [SPH, hot, 0.115, 0.115, 0.115], foot = [SPH, dark, 0.13, 0.1, 0.2], skirt = null;
  const D = {
    ghost() {
      add(head, SPH, hot, 0, 0.04, 0, 0.27, 0.32, 0.25); add(head, CONE, hot, 0.05, 0.37, -0.02, 0.1, 0.2, 0.1, 0, 0, -0.5);
      eyes(0.1, 0.06, 0.2, 0.085); add(head, SPH, dark, 0, -0.1, 0.235, 0.05, 0.07, 0.03); add(head, SPH, pink, 0, -0.13, 0.25, 0.03, 0.035, 0.025);
      add(body, SPH, hot, 0, 0.06, 0, 0.33, 0.44, 0.27); add(body, SPH, white, -0.13, 0.22, 0.2, 0.05, 0.08, 0.03, 0, 0, 0.4);
      skirt = [hot, 0.34, 0.42, 9]; arm = fore = [0.09, hot]; thigh = shin = [0.1, hot]; foot = [SPH, hot, 0.13, 0.09, 0.17];
    },
    frog() {
      const g = M(0x55b948), b = M(0xe9f5c0); add(head, SPH, g, 0, 0, 0, 0.29, 0.24, 0.26);
      for (const s of [-1, 1]) { add(head, SPH, g, 0.15 * s, 0.2, 0.04, 0.105); add(head, SPH, white, 0.155 * s, 0.215, 0.1, 0.078, 0.082, 0.06); add(head, SPH, dark, 0.15 * s, 0.215, 0.15, 0.036, 0.05, 0.02); add(head, SPH, pink, 0.2 * s, -0.05, 0.17, 0.04, 0.03, 0.03); }
      add(head, new THREE.TorusGeometry(1, 0.07, 8, 24, Math.PI), dark, 0, -0.05, 0.25, 0.11, 0.065, 0.25, 0.12, 0, Math.PI);
      add(body, SPH, g, 0, 0, 0, 0.3, 0.42, 0.26); add(body, SPH, b, 0, -0.03, 0.09, 0.23, 0.34, 0.2); add(body, BOX, hot, 0, 0.27, 0.23, 0.2, 0.09, 0.05); add(body, SPH, dark, 0, 0.27, 0.26, 0.03);
      arm = [0.09, g]; fore = [0.085, g]; thigh = [0.14, g]; shin = [0.1, g]; hand = [SPH, b, 0.13, 0.12, 0.1]; foot = [SPH, b, 0.16, 0.08, 0.24];
    },
    robot() {
      const m = M(0xc9d3d6), k = M(0x5a6b70), glow = new THREE.MeshBasicMaterial({ color: 0x7ff3ff }); mats.push(glow);
      add(head, BOX, m, 0, 0.02, 0, 0.46, 0.4, 0.38); add(head, BOX, dark, 0, 0.05, 0.18, 0.38, 0.17, 0.04); for (const s of [-1, 1]) { add(head, SPH, glow, 0.09 * s, 0.05, 0.2, 0.05, 0.05, 0.03); add(head, CYL, hot, 0.25 * s, 0.03, 0, 0.09, 0.07, 0.09, 0, 0, Math.PI / 2); }
      for (let i = -2; i <= 2; i++) add(head, BOX, k, i * 0.05, -0.1, 0.19, 0.03, 0.07, 0.02); add(head, CYL, k, 0, 0.29, 0, 0.018, 0.16, 0.018); add(head, SPH, hot, 0, 0.39, 0, 0.055);
      add(body, BOX, m, 0, 0.02, 0, 0.6, 0.62, 0.42); add(body, BOX, dark, 0, 0.1, 0.21, 0.4, 0.26, 0.03); add(body, BOX, hot, -0.1, 0.1, 0.23, 0.12, 0.16, 0.03); add(body, BOX, glow, 0.08, 0.14, 0.23, 0.14, 0.05, 0.03); add(body, BOX, white, 0.08, 0.05, 0.23, 0.14, 0.04, 0.03); add(body, BOX, hot, 0, -0.22, 0.02, 0.56, 0.08, 0.42);
      arm = [0.08, k]; fore = [0.11, m]; thigh = [0.1, k]; shin = [0.14, m]; hand = [BOX, hot, 0.2, 0.18, 0.18]; foot = [BOX, hot, 0.25, 0.15, 0.4];
    },
    cat() {
      const o = M(0xf0a24a), s2 = M(0xc97528), c = M(0xfdf0d8); add(head, SPH, o, 0, 0, 0, 0.28, 0.25, 0.24);
      for (const s of [-1, 1]) { add(head, CONE, o, 0.17 * s, 0.24, 0, 0.1, 0.2, 0.06, 0, 0, -0.35 * s); add(head, CONE, pink, 0.17 * s, 0.23, 0.035, 0.06, 0.13, 0.04, 0, 0, -0.35 * s); add(head, SPH, c, 0.055 * s, -0.08, 0.2, 0.075, 0.06, 0.06); for (const e of [-0.02, 0.05]) add(head, BOX, dark, 0.21 * s, -0.07 + e, 0.21, 0.16, 0.008, 0.008, 0, 0, e * 4 * s); }
      eyes(0.115, 0.05, 0.19, 0.065, M(0xd8f06a)); add(head, SPH, pink, 0, -0.03, 0.255, 0.03, 0.022, 0.02); for (const x of [-0.06, 0, 0.06]) add(head, BOX, s2, x, 0.19, 0.17, 0.025, 0.09, 0.03, -0.7);
      add(body, SPH, o, 0, 0, 0, 0.29, 0.42, 0.25); add(body, SPH, c, 0, -0.02, 0.08, 0.2, 0.33, 0.2); add(body, new THREE.TorusGeometry(1, 0.16, 10, 28), hot, 0, 0.32, 0, 0.17, 0.17, 0.22, Math.PI / 2); add(body, SPH, M(0xffd400), 0, 0.25, 0.22, 0.055);
      add(body, CYL, o, 0.2, -0.22, -0.26, 0.05, 0.5, 0.05, 0.3, 0, -0.7); add(body, SPH, c, 0.38, -0.02, -0.2, 0.06);
      arm = [0.09, o]; fore = [0.085, o]; thigh = [0.13, o]; shin = [0.105, o]; hand = [SPH, c, 0.12, 0.11, 0.11]; foot = [SPH, c, 0.13, 0.09, 0.2];
    },
    kaiju() {
      const a = M(0xc99a5f), b = M(0xa9783f), t = M(0xf0dcae); add(head, BOX, a, 0, 0.08, -0.02, 0.44, 0.3, 0.4); add(head, BOX, a, 0, -0.03, 0.2, 0.36, 0.16, 0.26); add(head, BOX, b, 0, -0.19, 0.14, 0.34, 0.08, 0.34, 0.16);
      for (let i = -2; i <= 2; i++) add(head, CONE, white, i * 0.07, -0.13, 0.31, 0.03, 0.07, 0.03, Math.PI); eyes(0.13, 0.13, 0.17, 0.07); for (const s of [-1, 1]) add(head, BOX, dark, 0.13 * s, 0.225, 0.2, 0.15, 0.035, 0.04, 0, 0, 0.35 * s);
      for (let i = 0; i < 3; i++) add(head, CONE, hot, 0, 0.3 - i * 0.02, 0.1 - i * 0.14, 0.05, 0.15, 0.09);
      add(body, BOX, a, 0, 0, 0, 0.58, 0.64, 0.42); add(body, BOX, t, 0, 0, 0.005, 0.1, 0.65, 0.42); for (let i = 0; i < 3; i++) { add(body, BOX, b, 0, 0.12 - i * 0.16, 0.212, 0.36, 0.025, 0.02); add(body, CONE, hot, 0, 0.26 - i * 0.24, -0.27, 0.07, 0.2, 0.11, -Math.PI / 2); }
      add(body, BOX, b, 0.1, -0.35, -0.42, 0.18, 0.16, 0.55, -0.35, -0.3); arm = [0.095, b]; fore = [0.115, a]; thigh = [0.15, a]; shin = [0.13, b]; hand = [BOX, a, 0.2, 0.19, 0.2]; foot = [BOX, a, 0.26, 0.15, 0.4];
    },
    snow() {
      const w = M(0xf2f8fb), st = M(0x7a5230); add(head, SPH, w, 0, 0, 0, 0.28); for (const s of [-1, 1]) add(head, SPH, dark, 0.09 * s, 0.05, 0.25, 0.034); add(head, CONE, M(0xff8a2a), 0, -0.03, 0.36, 0.04, 0.22, 0.04, Math.PI / 2); for (let i = -2; i <= 2; i++) add(head, SPH, dark, i * 0.05, -0.12 - Math.abs(i) * -0.018, 0.24, 0.018);
      add(head, CYL, hot, 0, 0.2, 0, 0.215, 0.05, 0.215); add(head, SPH, hot, 0, 0.23, 0, 0.2, 0.2, 0.2); add(head, SPH, white, 0, 0.44, 0, 0.07);
      add(body, SPH, w, 0, 0, 0, 0.36, 0.42, 0.31); add(body, new THREE.TorusGeometry(1, 0.3, 10, 28), hot, 0, 0.34, 0, 0.18, 0.18, 0.17, Math.PI / 2); add(body, BOX, hot, 0.14, 0.14, 0.27, 0.1, 0.3, 0.05, -0.25, 0, 0.15); for (let i = 0; i < 3; i++) add(body, SPH, dark, 0, 0.16 - i * 0.16, 0.3 - Math.abs(i - 1) * 0.02, 0.03);
      arm = [0.06, st]; fore = [0.055, st]; thigh = [0.15, w]; shin = [0.13, w]; hand = [SPH, hot, 0.13, 0.13, 0.12]; foot = [SPH, w, 0.17, 0.12, 0.22];
    },
    shrimp() {
      const f = M(0xe0a03c), f2 = M(0xc47f22), r = M(0xff6a3c); for (const s of [-1, 1]) { add(head, SPH, r, 0.17 * s, 0.39, -0.02, 0.125, 0.23, 0.045, 0, 0, -0.8 * s); add(head, SPH, white, 0.225 * s, 0.44, 0.018, 0.02, 0.11, 0.015, 0, 0, -0.8 * s); add(head, CONE, r, 0, 0.32, -0.02, 0.07, 0.2, 0.06); }
      add(head, SPH, f, 0, 0, 0, 0.27, 0.29, 0.25); add(body, SPH, f, 0, 0, 0, 0.32, 0.46, 0.28); eyes(0.1, 0.03, 0.2, 0.075); add(head, new THREE.TorusGeometry(1, 0.16, 8, 20, Math.PI), dark, 0, -0.07, 0.245, 0.05, 0.04, 0.06, 0.1, 0, Math.PI); for (const s of [-1, 1]) add(head, SPH, pink, 0.19 * s, -0.06, 0.18, 0.04, 0.03, 0.03);
      let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 130; i++) { const g = i % 3 ? body : head, u = rnd() * 6.28, h = rnd() * 1.7 - 0.85, w = Math.sqrt(1 - h * h), [x, y, z] = g === body ? [0.32, 0.46, 0.28] : [0.27, 0.29, 0.25], fx = Math.sin(u) * w, fz = Math.cos(u) * w; if (fz > (g === head ? 0.3 : 0.8)) continue; add(g, BOX, i % 2 ? f2 : f, fx * x, h * y, fz * z, 0.05, 0.05, 0.05, u, h * 3, u * 2); }
      add(body, SPH, hot, 0, 0.3, 0.12, 0.24, 0.11, 0.2); add(body, SPH, hot, 0.1, 0.17, 0.24, 0.05, 0.12, 0.04); add(body, SPH, hot, -0.07, 0.2, 0.25, 0.04, 0.09, 0.04);
      arm = [0.09, f]; fore = [0.085, f]; thigh = [0.13, f]; shin = [0.11, f]; hand = [SPH, r, 0.12, 0.11, 0.1]; foot = [SPH, r, 0.14, 0.09, 0.22];
    },
    mama() {
      const sk = M(0xf5c7a0), h = M(0x4a2a1c), dr = M(0xd9486e), ap = M(0xfbf7ee); add(head, SPH, h, 0, 0.05, -0.05, 0.29, 0.28, 0.26); add(head, SPH, sk, 0, -0.01, 0.02, 0.255, 0.26, 0.24); add(head, SPH, h, 0, 0.33, -0.05, 0.14); add(head, SPH, h, 0, 0.16, 0.12, 0.22, 0.1, 0.13);
      eyes(0.1, 0.0, 0.215, 0.062); for (const s of [-1, 1]) { add(head, BOX, dark, 0.1 * s, 0.095, 0.25, 0.13, 0.032, 0.03, 0, 0, 0.4 * s); add(head, SPH, pink, 0.17 * s, -0.09, 0.19, 0.045, 0.03, 0.03); } add(head, SPH, M(0x7a1520), 0, -0.135, 0.225, 0.07, 0.065, 0.03);
      add(body, SPH, dr, 0, 0.04, 0, 0.3, 0.4, 0.25); add(body, SPH, ap, 0, 0.05, 0.06, 0.21, 0.27, 0.215); add(body, new THREE.CylinderGeometry(0.312, 0.432, 0.44, 20, 1, true, -0.75, 1.5), ap, 0, -0.38, 0, 1); add(body, SPH, hot, 0, 0.3, 0.2, 0.05); add(body, BOX, hot, 0, -0.42, 0.385, 0.2, 0.13, 0.03, -0.22); skirt = [dr, 0.3, 0.42, 20];
      arm = [0.095, dr]; fore = [0.075, sk]; thigh = [0.12, dr]; shin = [0.09, sk]; hand = [SPH, hot, 0.12, 0.13, 0.11]; foot = [SPH, dark, 0.12, 0.09, 0.2];
    },
  };
  D[id]();
  const seg = ([r, m], a, b) => { const o = new THREE.Mesh(LIMB, m); o.userData = { r, a, b }; root.add(o); return o; };
  const bulb = ([r, m], a) => { const o = new THREE.Mesh(SPH, m); o.userData = { r, a }; root.add(o); return o; };
  const limbs = [], bulbs = [], ends = [];
  for (const s of [0, 1]) {                         // 体の点の番号: 肩11 ひじ13 手首15 腰23 ひざ25 足首27（右は+1）
    limbs.push(seg(arm, 11 + s, 13 + s), seg(fore, 13 + s, 15 + s), seg(thigh, 23 + s, 25 + s), seg(shin, 25 + s, 27 + s));
    bulbs.push(bulb([arm[0] * 1.15, arm[1]], 11 + s), bulb([Math.max(arm[0], fore[0]) * 1.03, fore[1]], 13 + s), bulb([Math.max(thigh[0], shin[0]) * 1.02, shin[1]], 25 + s));
    for (const [[g, m, x, y, z], a, from] of [[hand, 15 + s, 13 + s], [foot, 27 + s, 0]]) { const o = new THREE.Mesh(g, m); o.userData = { a, from, s: [x, y, z] }; root.add(o); ends.push(o); }
  }
  let sk = null; if (skirt) { sk = new THREE.Mesh(new THREE.CylinderGeometry(skirt[1], skirt[2], 0.52, skirt[3], 1), skirt[0]); sk.position.y = -0.42; body.add(sk); }
  root.add(head, body);

  // ---- 体に合わせる ----
  const X = V3(), Y = V3(), Z = V3(), basis = new THREE.Matrix4(), t = V3(), q = new THREE.Quaternion(), UP = V3(0, 1, 0), blobs = [], chest = V3();
  const face = (g, right, up) => { X.copy(right).normalize(); Z.crossVectors(X, up).normalize(); Y.crossVectors(Z, X); g.quaternion.setFromRotationMatrix(basis.makeBasis(X, Y, Z)); };
  return {
    id, color, root,
    // p: 33か所の位置（ワールド座標） k: 大きさ up: 画面の上向き flat: 0〜1 つぶれ具合
    pose(p, k, up, near, flat = 0) {
      const c = t.addVectors(p[23], p[24]).multiplyScalar(0.5).clone(), n = V3().addVectors(p[11], p[12]).multiplyScalar(0.5);
      const spine = V3().subVectors(n, c), sh = V3().subVectors(p[11], p[12]);
      chest.copy(c).lerp(n, 0.5); body.position.copy(chest); body.scale.set(k * 1.08, Math.max(k * 0.75, spine.length() / 0.52), k * 1.05); face(body, sh, spine);
      const ear = V3().subVectors(p[7], p[8]); head.position.addVectors(p[7], p[8]).multiplyScalar(0.5).addScaledVector(up, 0.03 * k); head.scale.setScalar(k); face(head, ear, up);
      for (const o of limbs) { const { r, a, b } = o.userData, d = t.subVectors(p[b], p[a]), l = d.length() || 0.01; o.position.copy(p[a]).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(UP, d.divideScalar(l)); o.scale.set(r * k * WIDE, l, r * k * WIDE); }
      for (const o of bulbs) { o.position.copy(p[o.userData.a]); o.scale.setScalar(o.userData.r * k * WIDE); }
      for (const o of ends) { const { a, from, s } = o.userData; o.position.copy(p[a]); if (from) { o.position.addScaledVector(t.subVectors(p[a], p[from]).normalize(), 0.06 * k); o.quaternion.setFromUnitVectors(UP, t); } else { o.quaternion.copy(body.quaternion); o.position.addScaledVector(up, -0.05 * k).addScaledVector(near, 0.06 * k); } o.scale.set(s[0] * k, s[1] * k, s[2] * k); }
      if (flat) { const low = Math.min(...[27, 28].map(i => p[i].dot(up))); for (const o of root.children) { const h = o.position.dot(up) - low; o.position.addScaledVector(up, -h * flat * 0.86); o.scale.y *= 1 - flat * 0.7; } }
    },
    flash(v) { for (const m of mats) if (m.emissive) m.emissive.setScalar(v * 0.45); },
    // 当たった所にインクを付ける
    stain(c, onHead) {
      if (blobs.length > 16) { const o = blobs.shift(); o.removeFromParent(); o.material.dispose(); }
      const g = onHead ? head : body, a = (Math.random() - 0.5) * 1.8, h = (Math.random() - 0.5) * 1.1, [x, y, z] = onHead ? [0.27, 0.25, 0.25] : [0.3, 0.38, 0.26], w = Math.sqrt(1 - h * h * 0.7);
      for (let i = 0; i < 3; i++) { const r = (i ? 0.03 : 0.075) * (0.8 + Math.random() * 0.5), m = new THREE.Mesh(SPH, new THREE.MeshLambertMaterial({ color: c })); m.position.set(Math.sin(a) * x * w + (i ? (Math.random() - 0.5) * 0.18 : 0), h * y + (i ? (Math.random() - 0.5) * 0.18 : 0), Math.cos(a) * z * w); m.scale.set(r, r, r * 0.55); m.rotation.y = a; g.add(m); blobs.push(m); }
    },
    clean() { for (const o of blobs.splice(0)) { o.removeFromParent(); o.material.dispose(); } },
    dispose() { this.clean(); mats.forEach(m => m.dispose()); root.traverse(o => { if (o.isMesh && ![SPH, BOX, CYL, CONE, LIMB].includes(o.geometry)) o.geometry.dispose(); }); },
  };
}

// ---- 体の位置 --------------------------------------------------------
// 何もわからないときの立ち姿（x: 右がプラス, y: 上がプラス, 肩の高さが0）
const STAND = { 0: [0, 0.27, 0.12], 7: [0.08, 0.27, 0], 8: [-0.08, 0.27, 0], 11: [0.19, 0, 0], 12: [-0.19, 0, 0], 13: [0.27, -0.27, 0.03], 14: [-0.27, -0.27, 0.03], 15: [0.24, -0.5, 0.12], 16: [-0.24, -0.5, 0.12], 23: [0.1, -0.52, 0], 24: [-0.1, -0.52, 0], 25: [0.12, -0.95, 0.03], 26: [-0.12, -0.95, 0.03], 27: [0.13, -1.36, 0], 28: [-0.13, -1.36, 0] };
export const JOINTS = Object.keys(STAND).map(Number);
const PARENT = { 7: 0, 8: 0, 13: 11, 14: 12, 15: 13, 16: 14, 23: 11, 24: 12, 25: 23, 26: 24, 27: 25, 28: 26 };
export const standing = (sway = 0) => { const p = []; for (const i of JOINTS) p[i] = V3(...STAND[i]); for (const i of [15, 16]) p[i].y += Math.sin(sway * 3 + i) * 0.03; return p; };
// 読み取った点を、カメラの前 FAR m の面に置き直す。見えない点は立ち姿で補う
function fromBody(l, cap) {
  const ty = Math.tan(cap.fov * Math.PI / 360) * FAR, tx = ty * cap.aspect, p = [], ok = [];
  for (const i of JOINTS) { const a = l[i]; const z = Math.max(-0.5, Math.min(0.5, -a[2] * tx * 0.7)), d = 1 - z / FAR; p[i] = V3((a[0] * 2 - 1) * tx * d, (1 - a[1] * 2) * ty * d, z); ok[i] = a[3] > 0.35; }
  if (!ok[11] && !ok[12]) return null;
  const n = V3().addVectors(p[11], p[12]).multiplyScalar(0.5), c = V3().addVectors(p[23], p[24]).multiplyScalar(0.5), hips = ok[23] || ok[24];
  const k = Math.max(hips ? n.distanceTo(c) / 0.52 : 0, p[11].distanceTo(p[12]) / 0.42, 0.25), side = p[11].x < p[12].x ? -1 : 1;
  for (const i of JOINTS) if (!ok[i]) {
    const a = PARENT[i], s = STAND[i], b = a === undefined ? null : STAND[a];
    if (b) p[i].copy(p[a]).add(V3((s[0] - b[0]) * k * side, (s[1] - b[1]) * k, (s[2] - b[2]) * k)); else p[i].copy(n).add(V3(s[0] * k * side, s[1] * k, s[2] * k));
  }
  return { p, k };
}
function fromBox([x, y, w, h], cap, time) {           // 枠しかわからないとき
  const ty = Math.tan(cap.fov * Math.PI / 360) * FAR, tx = ty * cap.aspect, W = w * 2 * tx, H = h * 2 * ty;
  const k = H > W * 1.9 ? H / 1.78 : Math.max(W / 0.62, H / 1.78), p = standing(time), top = (1 - y * 2) * ty;
  for (const i of JOINTS) { p[i].multiplyScalar(k); p[i].x += ((x + w / 2) * 2 - 1) * tx; p[i].y += top - 0.42 * k; }
  return { p, k };
}

// 1人分の着ぐるみを動かす。finder が見つけた人に重ねる
export class Wearer {
  constructor(id, color) { this.suit = makeCostume(id, color); this.p = null; this.k = 1; this.glow = 0; this.flat = 0; this.up = V3(0, 1, 0); this.near = V3(0, 0, 1); this.suit.root.visible = false; scene.add(this.suit.root); }
  hit(color, onHead) { this.glow = 1; this.suit.stain(color, onHead); }
  update(dt, finder, down) {
    const root = this.suit.root, body = finder.body, now = performance.now();
    let got = null, cap = null;
    if (body && now - body.at < 700) { cap = body.cap; got = fromBody(body.l, cap); }
    if (!got) { const b = finder.fresh().reduce((a, x) => !a || x[2] * x[3] > a[2] * a[3] ? x : a, null); if (b) { cap = finder.boxCap; got = fromBox(b, cap, S.clock); } }
    this.lost = got ? 0 : (this.lost || 0) + dt;
    if (!got) { if (this.lost > 0.35) { root.visible = false; this.p = null; } return; }
    for (const i of JOINTS) { got.p[i].z -= FAR; got.p[i].applyQuaternion(cap.q); }
    const s = 1 - Math.exp(-dt * 16);
    if (!this.p || this.p[11].distanceTo(got.p[11]) > 1.4) { this.p = got.p; this.k = got.k; } else { for (const i of JOINTS) this.p[i].lerp(got.p[i], s); this.k += (got.k - this.k) * s * 0.5; }
    this.up.set(0, 1, 0).applyQuaternion(cap.q); this.near.set(0, 0, 1).applyQuaternion(cap.q);
    this.flat += ((down ? 1 : 0) - this.flat) * (1 - Math.exp(-dt * 9)); this.glow = Math.max(0, this.glow - dt * 6);
    this.suit.pose(this.p, this.k, this.up, this.near, this.flat < 0.02 ? 0 : this.flat); this.suit.flash(this.glow); root.visible = true;
  }
  drop() { scene.remove(this.suit.root); this.suit.dispose(); }
}
// 今の向きと画角を覚えておく（検出には時間がかかるので、結果は撮ったときの向きに置く）
export const snapView = () => ({ q: camera.quaternion.clone(), fov: camera.fov, aspect: camera.aspect });
