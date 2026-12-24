// 3Dモデル。画像や外部データは使わず、すべてコードで組み立てる。
import * as THREE from './vendor/three.module.min.js';

const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
export const std = (color, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });
export const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
export const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
export const cyl = (r1, r2, h, mat, x, y, z, seg = 20) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);

// カメラなしモードの部屋（目の高さが y=0）
export function makeRoom() {
  const g = new THREE.Group(), F = -1.6, C = 3.2, R = 7.5;
  const wall = lam(0xe9c9a0), wood = lam(0x9a5f38), dark = lam(0x5b3a28), white = lam(0xf6f2e8), teal = lam(0x1f6f6b), cushion = lam(0xe8a21c);
  g.add(box(R * 2, 0.1, R * 2, lam(0xb97b4b), 0, F - 0.05, 0), box(R * 2, 0.1, R * 2, white, 0, C, 0));
  for (let i = -7; i < 8; i++) g.add(box(0.025, 0.01, R * 2, wood, i, F + 0.005, 0));
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Group();
    s.add(box(R * 2, C - F, 0.1, i % 2 ? lam(0xdfba8d) : wall, 0, (C + F) / 2, -R), box(R * 2, 0.18, 0.14, white, 0, F + 0.09, -R + 0.05));
    s.rotation.y = i * Math.PI / 2;
    g.add(s);
    if (i === 0) {                                   // 正面：窓とソファ
      s.add(box(3.6, 2.3, 0.08, white, -1.6, 0.95, -R + 0.08));
      const sky = new THREE.MeshBasicMaterial({ color: 0x8fd3f0 });
      for (const x of [-2.42, -0.78]) s.add(box(1.5, 2, 0.1, sky, x, 0.95, -R + 0.1));
      const cloud = new THREE.MeshBasicMaterial({ color: 0xffffff });
      g.userData.sky = sky; g.userData.cloud = cloud;
      for (const [x, y, w] of [[-2.6, 1.3, 0.8], [-2.4, 1.42, 0.45], [-0.8, 0.8, 0.9], [-0.95, 0.92, 0.4]]) s.add(box(w, 0.14, 0.11, cloud, x, y, -R + 0.11));
      for (const x of [-4, 0.8]) for (let k = 0; k < 5; k++) s.add(cyl(0.12, 0.14, 3.2, teal, x + (k - 2) * 0.2, 0.55, -R + 0.25, 10));
      s.add(box(6, 0.07, 0.07, dark, -1.6, 2.2, -R + 0.25));
      s.add(box(3.6, 0.5, 1.2, teal, -1.4, F + 0.45, -R + 1.1), box(3.6, 0.8, 0.35, teal, -1.4, F + 0.95, -R + 0.65));
      for (const x of [-3.3, 0.5]) s.add(box(0.35, 0.8, 1.25, teal, x, F + 0.55, -R + 1.1));
      const cu = box(0.6, 0.55, 0.2, cushion, -2.6, F + 0.98, -R + 1); cu.rotation.set(-0.2, 0.2, 0.1); s.add(cu);
      s.add(cyl(0.3, 0.35, 0.05, dark, 2.2, F + 0.03, -R + 0.9), cyl(0.03, 0.03, 2.3, dark, 2.2, F + 1.15, -R + 0.9), cyl(0.22, 0.42, 0.5, new THREE.MeshBasicMaterial({ color: 0xffe7a3 }), 2.2, F + 2.4, -R + 0.9));
      for (const [x, c] of [[4, 0xd9482b], [5.2, 0x1f6f6b]]) s.add(box(0.95, 1.2, 0.06, dark, x, 1, -R + 0.08), box(0.8, 1.05, 0.07, lam(c), x, 1, -R + 0.09), mesh(new THREE.CircleGeometry(0.22, 24), cushion, x, 1.1, -R + 0.14));
    }
    if (i === 1 || i === 3) {                        // 左右：本棚
      const cols = [0xd9482b, 0x1f6f6b, 0xe8a21c, 0xf6f2e8, 0x5b3a28];
      for (let y = 0; y < 4; y++) {
        s.add(box(3.2, 0.08, 0.5, wood, 0.5, F + 0.1 + y * 0.75, -R + 0.35));
        if (y < 3) for (let b = 0; b < 13; b++) if ((b * 7 + y * 5 + i) % 6) { const h = 0.4 + ((b * 5 + y * 3) % 4) * 0.05; s.add(box(0.15, h, 0.3, lam(cols[(b * 3 + y + i) % 5]), -0.85 + b * 0.22, F + 0.14 + y * 0.75 + h / 2, -R + 0.35)); }
      }
      for (const x of [-1.1, 2.1]) s.add(box(0.08, 2.4, 0.5, wood, x, F + 1.2, -R + 0.35));
      s.add(cyl(0.3, 0.22, 0.5, white, -3, F + 0.25, -R + 0.8));
      for (let k = 0; k < 9; k++) { const l = mesh(new THREE.SphereGeometry(0.3, 10, 8), lam(0x3f7d3a), -3 + Math.cos(k * 2.4) * 0.3, F + 0.85 + k * 0.11, -R + 0.8 + Math.sin(k * 2.4) * 0.25); l.scale.set(0.5, 1, 0.5); l.rotation.z = Math.cos(k * 2.4) * -0.8; s.add(l); }
    }
    if (i === 2) s.add(box(1.5, 3, 0.1, white, 0, F + 1.5, -R + 0.07), box(1.25, 2.85, 0.1, wood, 0, F + 1.43, -R + 0.1), mesh(new THREE.SphereGeometry(0.07), cushion, 0.45, F + 1.4, -R + 0.2)); // 後ろ：ドア
  }
  g.add(cyl(2.4, 2.4, 0.02, lam(0xd9482b), 0, F + 0.02, -3.4, 48), cyl(1.9, 1.9, 0.03, lam(0xf0d9b5), 0, F + 0.02, -3.4, 48));
  return g;
}

const inkM = lam(0x2b3533);

// 遮蔽物。原点は上の面の高さ。大きさは config.js の COVERS と合わせる
export function makeCover(type, w, h) {
  const g = new THREE.Group(), mats = [], m = c => { const x = lam(c); mats.push(x); return x; };
  if (type === 'box') {                              // つみ重ねた段ボール
    const a = m(0xc99a5f), b = m(0xb98849), tape = m(0xf0dcae), hh = h / 2;
    for (let i = 0; i < 2; i++) {
      const s = new THREE.Group(), d = 0.6;
      s.add(box(w * (i ? 1 : 0.94), hh * 0.97, d, i ? b : a, 0, 0, 0), box(w * 0.14, hh * 0.98, d + 0.01, tape, 0, 0, 0), box(w * 0.22, 0.09, d + 0.02, inkM, w * 0.27, -hh * 0.25, 0));
      s.position.y = -hh * (i + 0.5); s.rotation.y = i ? -0.06 : 0.1; g.add(s);
    }
  } else if (type === 'shelf') {                     // 本だな
    const wd = m(0x9a5f38), back = m(0x7c4a2b), cols = [0xd9482b, 0x1f6f6b, 0xe8a21c, 0xf6f2e8].map(m), n = 4;
    g.add(box(w, h, 0.08, back, 0, -h / 2, -0.16));
    for (const x of [-1, 1]) g.add(box(0.06, h, 0.4, wd, x * (w / 2 - 0.03), -h / 2, 0));
    for (let i = 0; i <= n; i++) g.add(box(w, 0.06, 0.4, wd, 0, -h * i / n - (i ? 0 : 0.03), 0));
    for (let i = 0; i < n; i++) for (let b = 0; b < 7; b++) if ((b * 3 + i * 5) % 7) { const bh = h / n * (0.6 + (b * 5 + i) % 3 * 0.1); g.add(box(0.1, bh, 0.26, cols[(b + i * 2) % 4], (b - 3) * 0.125 * w, -h * (i + 1) / n + 0.03 + bh / 2, 0)); }
  } else {                                           // ドラム缶
    const a = m(0x1f8f8a), b = m(0xf6f2e8);
    g.add(cyl(w / 2, w / 2, h, a, 0, -h / 2, 0, 28), cyl(w / 2 + 0.005, w / 2 + 0.005, h * 0.2, b, 0, -h * 0.5, 0, 28));
    for (const y of [0.01, 0.33, 0.67, 0.99]) { const r = mesh(new THREE.TorusGeometry(w / 2, 0.022, 8, 32), inkM, 0, -h * y, 0); r.rotation.x = Math.PI / 2; g.add(r); }
  }
  return { root: g, tick(f) { for (const x of mats) x.emissive.setScalar(f * 0.45); }, dispose() { g.traverse(o => { if (o.isMesh && o.geometry.parameters) o.geometry.dispose(); }); mats.forEach(x => x.dispose()); } };
}

// アイテムの箱
export function makeItem() {
  const g = new THREE.Group(), a = lam(0xffd400), b = lam(0xff5fa8);
  g.add(box(0.44, 0.44, 0.44, a), box(0.46, 0.46, 0.1, b), box(0.1, 0.46, 0.46, b));
  for (const x of [-1, 1]) { const t = mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 18), b, x * 0.1, 0.3, 0); t.rotation.z = x * 0.5; g.add(t); }
  return g;
}
