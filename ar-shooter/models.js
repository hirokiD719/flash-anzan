// 3Dモデル。画像や外部データは使わず、すべてコードで組み立てる。
import * as THREE from './vendor/three.module.min.js';

const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
const std = (color, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (r1, r2, h, mat, x, y, z, seg = 20) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);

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

// ブキ5種類。銃口は -Z 方向
export function makeBlaster() {
  const root = new THREE.Group();
  const hot = std(0xff5a1f, 0.45), white = std(0xf6f8f3, 0.5), ink = std(0x2b3a37, 0.55), sun = std(0xffd400, 0.45), glove = std(0x1f6f6b, 0.9), sleeve = std(0x24443f, 1);
  const side = (pts, w, mat, bevel = 0.006) => {     // 横から見た輪郭を厚みのある形にする
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
    g.translate(0, 0, -w / 2 + bevel); g.rotateY(Math.PI / 2);
    return new THREE.Mesh(g, mat);
  };
  const tube = (r, len, mat, y, z, seg = 24) => { const c = cyl(r, r, len, mat, 0, y, z, seg); c.rotation.x = Math.PI / 2; return c; };
  const sets = {}, group = n => { const g = sets[n] = new THREE.Group(); root.add(g); return g; };
  const base = group('base');                        // 銃の形をした3種類に共通の後ろ半分
  base.add(
    side([[-0.2, -0.03], [-0.2, 0.045], [0.12, 0.05], [0.2, 0.03], [0.2, -0.02], [0.06, -0.045]], 0.075, white),
    side([[-0.12, -0.02], [-0.16, 0.012], [0.08, 0.018], [0.14, -0.01]], 0.086, hot),
    side([[-0.12, -0.03], [-0.17, -0.16], [-0.11, -0.17], [-0.06, -0.04]], 0.045, ink),
    side([[-0.42, 0.03], [-0.19, 0.035], [-0.19, -0.02], [-0.36, -0.05], [-0.42, -0.1]], 0.05, ink),
    box(0.03, 0.014, 0.3, ink, 0, 0.055, -0.02));
  for (let i = 0; i < 6; i++) base.add(box(0.038, 0.01, 0.014, ink, 0, 0.065, 0.08 - i * 0.045));
  const bl = group('blaster');
  bl.add(side([[0.18, -0.032], [0.18, 0.036], [0.4, 0.028], [0.42, 0.01], [0.38, -0.028]], 0.066, hot), tube(0.02, 0.16, ink, 0.004, -0.48), tube(0.03, 0.055, sun, 0.004, -0.555));
  for (let i = 0; i < 4; i++) bl.add(box(0.07, 0.03, 0.01, ink, 0, 0.004, -0.23 - i * 0.04));
  const lo = group('long');                          // 長い銃身とスコープ
  lo.add(side([[0.18, -0.032], [0.18, 0.034], [0.5, 0.02], [0.5, -0.02]], 0.05, hot), tube(0.014, 0.5, white, 0.004, -0.7), tube(0.024, 0.09, ink, 0.004, -0.94));
  for (const z of [-0.55, -0.68, -0.81]) lo.add(tube(0.02, 0.02, hot, 0.004, z));
  const scope = tube(0.036, 0.2, ink, 0.118, -0.1, 32); scope.geometry.dispose(); scope.geometry = new THREE.CylinderGeometry(0.036, 0.036, 0.2, 32, 1, true); scope.material = new THREE.MeshStandardMaterial({ color: 0x2b3a37, side: THREE.DoubleSide });
  lo.add(scope);
  const ga = group('gatling'), barrels = new THREE.Group();
  for (let i = 0; i < 6; i++) { const t = tube(0.0135, 0.34, i % 2 ? white : ink, 0, -0.4, 14), a = i * Math.PI / 3; t.position.x = Math.cos(a) * 0.036; t.position.y = Math.sin(a) * 0.036; barrels.add(t); }
  barrels.add(tube(0.056, 0.03, hot, 0, -0.3), tube(0.056, 0.03, hot, 0, -0.52)); barrels.position.y = 0.002;
  ga.add(barrels, tube(0.062, 0.09, ink, 0.002, -0.2), box(0.1, 0.09, 0.12, hot, 0.075, -0.01, -0.02));
  const sg = group('shotgun');                       // 太い2本の銃身
  sg.add(side([[0.18, -0.04], [0.18, 0.036], [0.34, 0.03], [0.34, -0.036]], 0.09, hot));
  for (const x of [-0.026, 0.026]) { const a = tube(0.025, 0.3, white, 0.004, -0.43), b = tube(0.032, 0.05, ink, 0.004, -0.57); a.position.x = b.position.x = x; sg.add(a, b); }
  const mo = group('mortar');                        // 大きな筒
  mo.add(tube(0.062, 0.3, white, 0, -0.36, 32), tube(0.07, 0.04, hot, 0, -0.24, 32), tube(0.074, 0.05, hot, 0, -0.51, 32), tube(0.054, 0.02, ink, 0, -0.53, 32), box(0.02, 0.05, 0.05, ink, 0, 0.085, -0.5));
  const ro = group('roller'), drum = new THREE.Group();
  const roll = cyl(0.085, 0.085, 0.4, hot, 0, 0, 0, 32); roll.rotation.z = Math.PI / 2; drum.add(roll);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; drum.add(box(0.4, 0.012, 0.02, hot, 0, Math.cos(a) * 0.086, Math.sin(a) * 0.086)); }
  for (const x of [-0.205, 0.205]) { const c = cyl(0.06, 0.06, 0.012, white, x, 0, 0, 24); c.rotation.z = Math.PI / 2; drum.add(c); }
  drum.position.set(0, 0.02, -0.62);
  ro.add(drum, box(0.02, 0.02, 0.2, ink, -0.222, 0.02, -0.53), box(0.02, 0.02, 0.2, ink, 0.222, 0.02, -0.53), box(0.46, 0.025, 0.025, ink, 0, 0.02, -0.43), tube(0.02, 0.62, white, 0, -0.12), tube(0.027, 0.16, ink, 0, 0.12), tube(0.027, 0.13, hot, 0, -0.3));
  const bu = group('bucket'), pail = new THREE.Group();
  const shell = cyl(0.15, 0.105, 0.23, new THREE.MeshStandardMaterial({ color: 0xf6f8f3, roughness: 0.4, side: THREE.DoubleSide }), 0, 0, 0, 36); shell.geometry.dispose(); shell.geometry = new THREE.CylinderGeometry(0.15, 0.105, 0.23, 36, 1, true);
  const rim = mesh(new THREE.TorusGeometry(0.15, 0.009, 10, 40), ink, 0, 0.115, 0); rim.rotation.x = Math.PI / 2;
  const grip = mesh(new THREE.TorusGeometry(0.15, 0.007, 8, 30, Math.PI), ink, 0, 0.1, 0); grip.rotation.x = 1.2;
  pail.add(shell, rim, grip, cyl(0.105, 0.105, 0.01, ink, 0, -0.112, 0, 36), cyl(0.137, 0.128, 0.05, hot, 0, 0.005, 0, 36));
  bu.add(pail); pail.position.set(-0.02, 0.02, -0.36); pail.rotation.x = 0.35;
  // 左側のインクタンク。中身の長さが残量になる
  const tank = tube(0.034, 0.2, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.1 }), 0.002, -0.02);
  const ink2 = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.25 }), fill = new THREE.Group(), core = tube(0.029, 0.19, ink2, 0, -0.095);
  fill.add(core); fill.position.set(-0.064, 0.002, 0.075); tank.position.x = -0.064;
  const cap1 = tube(0.037, 0.018, ink, 0.002, 0.085), cap2 = tube(0.037, 0.018, ink, 0.002, -0.125);
  cap1.position.x = cap2.position.x = -0.064;
  base.add(fill, tank, cap1, cap2);
  const soup = cyl(0.13, 0.13, 0.012, ink2, 0, 0, 0, 36); pail.add(soup);
  // 照準器：輪の中の赤い点が画面の中心に来る
  const sightY = 0.118;
  const ringM = mesh(new THREE.TorusGeometry(0.034, 0.0055, 12, 40), ink, 0, sightY, -0.06);
  const dot = mesh(new THREE.CircleGeometry(0.0022, 16), new THREE.MeshBasicMaterial({ color: 0xff2a10, depthTest: false }), 0, sightY, -0.06);
  const halo = mesh(new THREE.RingGeometry(0.013, 0.0145, 40), dot.material, 0, sightY, -0.06);
  base.add(dot, halo, box(0.03, 0.022, 0.05, ink, 0, 0.074, -0.06));
  bl.add(ringM); for (const x of [ga, sg, mo]) x.add(ringM.clone());
  // 手と腕
  const hands = group('hands');
  const cap = (r, l, mat, a, b) => { const m = mesh(new THREE.CapsuleGeometry(r, l, 6, 14), mat, ...a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...b).normalize()); return m; };
  hands.add(cap(0.034, 0.06, glove, [0, -0.052, -0.3], [0.5, 0.15, -0.6]), cap(0.043, 0.34, sleeve, [-0.1, -0.17, -0.13], [0.5, 0.55, -0.85]));
  for (let i = 0; i < 4; i++) hands.add(cap(0.0125, 0.045, glove, [0.036, -0.018, -0.27 - i * 0.026], [0, 1, 0]));
  hands.add(cap(0.034, 0.05, glove, [0.012, -0.1, 0.14], [0, 1, 0.25]), cap(0.045, 0.3, sleeve, [0.06, -0.21, 0.32], [-0.2, 0.45, -0.8]));
  const flash = new THREE.Group(), fm = new THREE.MeshBasicMaterial({ color: 0xffe36b, side: THREE.DoubleSide });
  const star = new THREE.Shape();
  for (let i = 0; i < 12; i++) { const r = i % 2 ? 0.022 : 0.075, a = i * Math.PI / 6; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  flash.add(new THREE.Mesh(new THREE.ShapeGeometry(star), fm));
  flash.position.set(0, 0.004, -0.6);
  root.add(flash);
  const tip = { blaster: -0.6, long: -1.02, gatling: -0.6, shotgun: -0.62, mortar: -0.56 };
  return {
    root, flash, sightY, hands, drum, barrels,
    use(id) {
      for (const n in sets) sets[n].visible = n === id || n === 'hands' || n === 'base' && id in tip;
      flash.position.z = tip[id] || 0;
    },
    level(k) {                                       // インクの残量を見せる
      fill.scale.z = Math.max(0.01, k);
      soup.position.y = -0.1 + 0.17 * k; soup.scale.setScalar(0.8 + 0.25 * k); soup.scale.y = 1;
    },
    paint(c) { hot.color.set(c); ink2.color.set(c); fm.color.set(c); },
  };
}

const inkM = lam(0x2b3533), rotorM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
const G = {
  body: new THREE.SphereGeometry(0.5, 24, 16), belt: new THREE.TorusGeometry(0.47, 0.06, 8, 32), socket: new THREE.SphereGeometry(0.25, 20, 14), eye: new THREE.SphereGeometry(0.15, 16, 12),
  arm: new THREE.BoxGeometry(0.62, 0.07, 0.1), hub: new THREE.CylinderGeometry(0.08, 0.1, 0.2, 12), disc: new THREE.CircleGeometry(0.33, 24), blade: new THREE.BoxGeometry(0.62, 0.015, 0.05), guard: new THREE.TorusGeometry(0.35, 0.025, 6, 28), gun: new THREE.CylinderGeometry(0.06, 0.08, 0.4, 12),
};
const spike = new THREE.ConeGeometry(0.09, 0.34, 10), browG = new THREE.BoxGeometry(0.34, 0.09, 0.1);
// lookAt で正面（+Z）がプレイヤーを向く。size は当たり判定の半径
export function makeDrone(kind, size, color) {
  const root = new THREE.Group(), g = new THREE.Group();
  root.add(g); g.scale.setScalar(size * 1.15);
  const bodyM = lam(color), eyeM = new THREE.MeshBasicMaterial({ color: 0x7ff3ff });
  const body = mesh(G.body, bodyM); body.scale.set(1, 0.72, 1);
  const belt = mesh(G.belt, inkM); belt.rotation.x = Math.PI / 2;
  g.add(body, belt, mesh(G.socket, inkM, 0, 0, 0.36), mesh(G.eye, eyeM, 0, 0, 0.52));
  const blades = [];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, x = Math.cos(a), z = Math.sin(a);
    const arm = mesh(G.arm, inkM, x * 0.6, 0.12, z * 0.6); arm.rotation.y = -a;
    const disc = mesh(G.disc, rotorM, x * 0.85, 0.27, z * 0.85); disc.rotation.x = -Math.PI / 2;
    const guard = mesh(G.guard, bodyM, x * 0.85, 0.25, z * 0.85); guard.rotation.x = Math.PI / 2;
    const bl = mesh(G.blade, inkM, x * 0.85, 0.28, z * 0.85);
    blades.push(bl);
    g.add(arm, disc, guard, bl, mesh(G.hub, inkM, x * 0.85, 0.17, z * 0.85));
  }
  if (kind !== 'scout') for (const x of kind === 'heavy' ? [-0.42, -0.2, 0.2, 0.42] : [-0.3, 0.3]) { const c = mesh(G.gun, inkM, x, -0.32, 0.25); c.rotation.x = Math.PI / 2; g.add(c); }
  if (kind === 'core') {                             // ボス：角と怒ったまゆ
    for (const [x, r] of [[-0.3, 0.5], [0, 0], [0.3, -0.5]]) { const s = mesh(spike, inkM, x, 0.42, 0.05); s.rotation.z = r; g.add(s); }
    for (const x of [-1, 1]) { const b = mesh(browG, inkM, x * 0.17, 0.2, 0.52); b.rotation.z = x * 0.5; g.add(b); }
  }
  const calmEye = new THREE.Color(0x7ff3ff), hotEye = new THREE.Color(0xff2a10);
  return {
    root, color,
    tick(dt, flash, charge) {                        // charge: 発射が近いと目が赤くなる
      for (const b of blades) b.rotation.y += dt * 28;
      bodyM.emissive.setScalar(flash * 0.8);
      eyeM.color.copy(calmEye).lerp(hotEye, charge > 0.65 ? 1 : 0);
    },
    dispose() { bodyM.dispose(); eyeM.dispose(); },
  };
}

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

// ママ。原点は床。ドアが開いて出てくる
export function makeMama() {
  const root = new THREE.Group(), skin = lam(0xf5c7a0), hair = lam(0x4a2a1c), dress = lam(0xd9486e), apron = lam(0xfbf7ee), wood = lam(0xa9683c), white = lam(0xf6f2e8), dark = new THREE.MeshBasicMaterial({ color: 0x2a1f1c }), eyeW = new THREE.MeshBasicMaterial({ color: 0xffffff }), black = new THREE.MeshBasicMaterial({ color: 0x17211f }), red = lam(0xc22f3a), cheek = new THREE.MeshBasicMaterial({ color: 0xf08a80 });
  root.add(box(1.24, 2.16, 0.04, dark, 0, 1.08, -0.5), box(0.12, 2.22, 0.16, white, -0.66, 1.11, 0), box(0.12, 2.22, 0.16, white, 0.66, 1.11, 0), box(1.44, 0.14, 0.16, white, 0, 2.2, 0));
  const door = new THREE.Group(); door.position.set(-0.6, 0, 0.02);
  door.add(box(1.2, 2.12, 0.07, wood, 0.6, 1.07, 0), box(0.86, 0.72, 0.09, lam(0xc07f4e), 0.6, 1.6, 0), box(0.86, 0.86, 0.09, lam(0xc07f4e), 0.6, 0.62, 0), mesh(new THREE.SphereGeometry(0.055, 14, 10), lam(0xffd400), 1.08, 1.05, 0.08));
  root.add(door);
  const mama = new THREE.Group(), head = new THREE.Group(), ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 24, 18), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
  mama.add(cyl(0.2, 0.44, 0.95, dress, 0, 0.62, 0, 28), ball(0.27, dress, 0, 1.12, 0, 1, 0.95, 0.8), box(0.42, 0.72, 0.05, apron, 0, 0.72, 0.31), box(0.34, 0.3, 0.05, apron, 0, 1.14, 0.2));
  mama.children[2].rotation.x = -0.22;
  for (const x of [-0.13, 0.13]) mama.add(cyl(0.06, 0.06, 0.2, skin, x, 0.1, 0), ball(0.1, red, x, 0.04, 0.05, 1, 0.6, 1.5));
  head.add(ball(0.3, skin, 0, 0, 0, 1, 1.02, 0.95), ball(0.325, hair, 0, 0.07, -0.06, 1, 1, 0.95), ball(0.17, hair, 0, 0.4, -0.05), ball(0.05, cheek, -0.18, -0.08, 0.215, 1, 0.7, 0.5), ball(0.05, cheek, 0.18, -0.08, 0.215, 1, 0.7, 0.5), ball(0.04, skin, 0, -0.03, 0.3));
  const eyes = [], brows = [];
  for (const x of [-0.11, 0.11]) {
    head.add(ball(0.075, eyeW, x, 0.045, 0.235, 1, 1.1, 0.6));
    const e = ball(0.036, black, x, 0.04, 0.275, 1, 1, 0.6); e.userData.x = x; eyes.push(e); head.add(e);
    const b = box(0.15, 0.036, 0.04, black, x, 0.16, 0.285); b.userData.s = Math.sign(x); brows.push(b); head.add(b);
  }
  const frown = mesh(new THREE.TorusGeometry(0.075, 0.017, 8, 20, Math.PI), black, 0, -0.18, 0.265);
  const shout = ball(0.09, lam(0x7a1520), 0, -0.155, 0.235, 1, 1.05, 0.5); shout.visible = false;
  head.add(frown, shout); head.position.y = 1.56; mama.add(head);
  const arm = x => { const a = new THREE.Group(); a.add(cyl(0.065, 0.055, 0.5, dress, 0, -0.24, 0, 14), ball(0.075, skin, 0, -0.53, 0)); a.position.set(x * 0.27, 1.26, 0.02); mama.add(a); return a; };
  const left = arm(-1), right = arm(1);
  const ladle = new THREE.Group(); ladle.add(cyl(0.016, 0.016, 0.42, lam(0xbfc7c9), 0, -0.7, 0.05, 10), ball(0.075, lam(0xbfc7c9), 0, -0.93, 0.05, 1, 0.7, 1)); right.add(ladle);
  root.add(mama);
  return {
    root,
    // open: 0〜1 ドアと登場  angry: 0〜1  mood: 'look' | 'shout' | 'smile'
    pose(open, angry, mood, t) {
      door.rotation.y = -open * 1.9;
      mama.position.set(0, 0, -0.42 + open * 0.75); mama.visible = open > 0.02;
      head.rotation.y = mood === 'look' ? Math.sin(t * 2.6) * 0.5 : 0;
      for (const e of eyes) e.position.x = e.userData.x + (mood === 'look' ? Math.sin(t * 2.6) * 0.03 : 0);
      for (const b of brows) { b.rotation.z = b.userData.s * (mood === 'smile' ? -0.25 : 0.15 + angry * 0.4); b.position.y = mood === 'smile' ? 0.19 : 0.17 - angry * 0.02; }
      shout.visible = mood === 'shout'; frown.visible = !shout.visible;
      frown.rotation.z = mood === 'smile' ? Math.PI : 0; frown.position.y = mood === 'smile' ? -0.13 : -0.18;
      left.rotation.z = mood === 'smile' ? -0.3 : -0.55; left.rotation.x = -0.2;
      right.rotation.x = mood === 'shout' ? -2.3 + Math.sin(t * 18) * 0.35 : -0.9; right.rotation.z = 0.25;
      if (mood === 'shout') mama.position.y = Math.abs(Math.sin(t * 12)) * 0.05;
    },
  };
}
