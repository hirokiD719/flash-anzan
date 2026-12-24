// ママとドローンのモデル。ダンジョンの敵と同じ、アニメのような絵柄。正面は +Z
import * as THREE from './vendor/three.module.min.js';
import { beastReady, makeBeast } from './beast.js';
import { figureReady, loadFigure } from './figure.js';
import { makeMamaFigure } from './mamafig.js';
import { kit, outline, NAVY, SPH, BOX, CYL, CONE, STAR, BOLT, EYE, torus, taper } from './toon.js';

const PI = Math.PI, STEEL = 0xc9d3de, WHITE = 0xf6f7fb, GOLD = 0xffd400, RED = 0xff2a3d;
const blur = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }), DISC = new THREE.CircleGeometry(1, 24);

// ---- ドローン ------------------------------------------------------
// 部品：プロペラのわく。羽は makeDrone でつける
function fan(k, g, u, x, y, z, r, tilt) {
  const f = k.group(g, x, y, z); f.rotation.set(0.25, 0, tilt);
  k.add(f, torus(0.16), u, 0, 0, 0, r, r, r * 1.3, PI / 2); k.add(f, DISC, blur, 0, 0, 0, r, r, r, -PI / 2);
  return f;
}
const DRONE = {
  // 偵察：レース用。後ろへ流れるヒレと、横長のバイザー
  scout(k, g, c, fans, glow) {
    const u = k.M(c), n = k.M(NAVY), w = k.M(WHITE);
    k.add(g, SPH, u, 0, 0.02, 0, 0.5, 0.42, 0.68); k.add(g, SPH, w, 0, -0.2, 0.18, 0.38, 0.2, 0.52); k.add(g, SPH, n, 0, 0.06, 0.3, 0.46, 0.22, 0.42); k.eyes(g, glow, 0.2, 0.07, 0.745, 0.18);
    k.add(g, CONE, w, 0, 0.5, -0.22, 0.08, 0.8, 0.32, -0.75); k.two(s => { k.add(g, CONE, u, 0.3 * s, 0.28, -0.42, 0.06, 0.55, 0.2, -1.1, 0, -0.4 * s); k.add(g, BOX, n, 0.6 * s, 0.05, -0.05, 0.5, 0.09, 0.2, 0, 0.25 * s, 0.12 * s); fans.push([0.98 * s, 0.1, -0.05, 0.42, 0.2 * s]); });
    return u;
  },
  // 射撃：モヒカンのヘルメットと2丁のインク砲
  gunner(k, g, c, fans, glow, hot) {
    const u = k.M(c), n = k.M(NAVY), w = k.M(WHITE), st = k.M(STEEL);
    k.add(g, SPH, u, 0, 0.08, 0, 0.62, 0.58, 0.6); k.add(g, SPH, n, 0, 0.08, 0.2, 0.56, 0.27, 0.47); k.eyes(g, glow, 0.23, 0.08, 0.69, 0.21);
    k.add(g, taper(0.3, 0.2, 6), w, 0, -0.32, 0.36, 1, 0.3, 0.8, 0.25); for (const y of [-0.27, -0.35]) k.add(g, BOX, n, 0, y, 0.6, 0.24, 0.035, 0.06);
    for (let i = 0; i < 4; i++) k.add(g, CONE, w, 0, 0.8 - i * i * 0.06, 0.26 - i * 0.26, 0.08, 0.62, 0.22, 0.35 - i * 0.38);
    k.two(s => { k.add(g, CYL, st, 0.55 * s, -0.3, 0.12, 0.15, 0.62, 0.15, PI / 2); k.add(g, torus(0.3), u, 0.55 * s, -0.3, 0.42, 0.14); k.add(g, CYL, hot, 0.55 * s, -0.3, 0.44, 0.1, 0.02, 0.1, PI / 2); k.add(g, BOX, n, 0.72 * s, 0.24, -0.1, 0.5, 0.1, 0.18, 0, 0, 0.3 * s); fans.push([1.02 * s, 0.36, -0.1, 0.4, 0.25 * s]); });
    return u;
  },
  // 大型：重装甲。キバのグリルと肩の大砲
  heavy(k, g, c, fans, glow, hot) {
    const u = k.M(c), n = k.M(NAVY), w = k.M(WHITE), st = k.M(STEEL);
    k.add(g, SPH, u, 0, 0, 0, 0.72, 0.62, 0.62); k.add(g, SPH, n, 0, 0.14, 0.24, 0.6, 0.24, 0.46); k.eyes(g, glow, 0.25, 0.14, 0.7, 0.22);
    k.add(g, SPH, n, 0, -0.27, 0.3, 0.48, 0.22, 0.4); for (let i = -2; i <= 2; i++) k.add(g, CONE, w, i * 0.15, -0.2, 0.66 - i * i * 0.025, 0.075, 0.2, 0.05, PI); for (let i = -1; i <= 1; i++) k.add(g, CONE, w, i * 0.17, -0.38, 0.65, 0.07, 0.17, 0.05);
    k.two(s => { k.add(g, SPH, u, 0.72 * s, 0.24, -0.05, 0.34, 0.3, 0.4); k.add(g, STAR, k.L(0xffffff), 0.76 * s, 0.26, 0.36, 0.13); k.add(g, CONE, w, 0.34 * s, 0.68, 0, 0.13, 0.5, 0.13, 0, 0, -0.45 * s);
      k.add(g, CYL, st, 0.68 * s, -0.3, 0.2, 0.2, 0.8, 0.2, PI / 2); k.add(g, torus(0.3), n, 0.68 * s, -0.3, 0.6, 0.19); k.add(g, CYL, hot, 0.68 * s, -0.3, 0.6, 0.13, 0.02, 0.13, PI / 2); fans.push([0.95 * s, 0.62, 0.15, 0.36, 0.25 * s], [0.8 * s, 0.6, -0.6, 0.36, 0.2 * s]); });
    return u;
  },
  // ポッド：ボスを守る1つ目の衛星
  pod(k, g, c, fans, glow) {
    const u = k.M(c), n = k.M(NAVY), w = k.M(WHITE);
    k.add(g, SPH, u, 0, 0, 0, 0.62); k.add(g, SPH, n, 0, 0, 0.24, 0.47, 0.44, 0.44); k.add(g, STAR, glow, 0, 0, 0.7, 0.27).material.side = THREE.DoubleSide; k.add(g, BOX, n, 0, 0.27, 0.58, 0.7, 0.13, 0.2, -0.3); for (const [x, r] of [[-0.3, 0.5], [0, 0], [0.3, -0.5]]) k.add(g, CONE, w, x, 0.7 - Math.abs(x) * 0.35, 0, 0.12, 0.42, 0.12, 0, 0, r);
    k.two(s => { k.add(g, BOX, n, 0.72 * s, 0, -0.05, 0.3, 0.12, 0.14); k.add(g, BOX, u, 1 * s, 0, -0.05, 0.34, 0.78, 0.08, 0, -0.3 * s, 0.12 * s); k.add(g, BOLT, w, 1 * s, 0, 0.03, 0.2, 0.24, 0.2, 0, -0.3 * s).material.side = THREE.DoubleSide; });
    return u;
  },
  // コア：鬼の面をつけたボス
  core(k, g, c, fans, glow, hot) {
    const u = k.M(c), n = k.M(NAVY), w = k.M(WHITE), gold = k.M(GOLD);
    k.add(g, SPH, u, 0, 0.05, -0.05, 0.66, 0.62, 0.6); k.add(g, SPH, n, 0, 0.08, 0.2, 0.56, 0.28, 0.45); k.eyes(g, glow, 0.23, 0.08, 0.65, 0.23);
    k.add(g, SPH, w, 0, -0.32, 0.22, 0.48, 0.27, 0.42); k.add(g, SPH, n, 0, -0.31, 0.38, 0.36, 0.13, 0.3); for (let i = -2; i <= 2; i++) k.add(g, CONE, w, i * 0.12, -0.25, 0.66 - i * i * 0.025, 0.055, 0.15, 0.04, PI); k.two(s => k.add(g, CONE, w, 0.2 * s, -0.36, 0.62, 0.06, 0.24, 0.05));
    k.two(s => { k.add(g, taper(0.1, 0.17), gold, 0.42 * s, 0.6, 0.05, 1, 0.36, 1, 0, 0, -0.75 * s); k.add(g, CONE, gold, 0.6 * s, 0.86, 0.05, 0.105, 0.5, 0.105, 0, 0, -0.12 * s); k.add(g, BOX, u, 0.24 * s, 0.33, 0.6, 0.42, 0.12, 0.14, 0, 0, 0.42 * s);
      k.add(g, SPH, u, 0.82 * s, -0.12, 0, 0.27, 0.36, 0.34); k.add(g, CONE, w, 1.05 * s, -0.05, 0, 0.12, 0.36, 0.12, 0, 0, -PI / 2 * s); k.add(g, CYL, n, 0.8 * s, -0.36, 0.22, 0.15, 0.5, 0.15, PI / 2); k.add(g, CYL, hot, 0.8 * s, -0.36, 0.48, 0.1, 0.02, 0.1, PI / 2); fans.push([1.08 * s, 0.46, -0.3, 0.32, 0.3 * s]); });
    k.add(g, BOLT, hot, 0, 0.5, 0.6, 0.17, 0.2, 0.17, -0.45).material.side = THREE.DoubleSide;
    return u;
  },
};
const calmEye = new THREE.Color(0x9dfcff), hotEye = new THREE.Color(RED), hotGun = new THREE.Color(GOLD);
// lookAt で正面（+Z）がプレイヤーを向く。size は当たり判定の半径
export const makeDrone = (kind, size, color) => beastReady(kind) ? makeBeast(kind, size, color) : makeOldDrone(kind, size, color);
// 読みこめるまでの簡単な形
function makeOldDrone(kind, size, color) {
  const root = new THREE.Group(), g = new THREE.Group(), body = new THREE.Group(), k = kit(), fans = [], spin = [], eye = k.L(calmEye), gun = k.L(calmEye);
  root.add(g); g.add(body); g.scale.setScalar(size * 1.15);
  const u = DRONE[kind](k, body, color, fans, eye, gun), dark = k.L(NAVY);
  for (const [x, y, z, r, tilt] of fans) { const f = fan(k, body, u, x, y, z, r, tilt); spin.push(k.add(f, BOX, dark, 0, 0, 0, r * 1.8, 0.03, 0.09)); k.add(f, CYL, dark, 0, 0, 0, 0.08, 0.14, 0.08); }
  outline(g); let t = Math.random() * 9, kick = 0, was = 0;
  return {
    root, color,
    tick(dt, flash, charge) {                        // charge: 発射が近いと、目と砲口の色が変わる
      t += dt; for (const b of spin) b.rotation.y += dt * 28;
      if (was > 0.8 && charge < 0.3) kick = 1; was = charge; kick = Math.max(0, kick - dt * 5);
      const hot = charge > 0.65;
      for (const m of k.mats) if (m.emissive) m.emissive.setScalar(flash * 0.6);
      eye.color.copy(hot ? hotEye : calmEye); gun.color.copy(hot ? hotGun : calmEye);
      body.position.set(0, Math.sin(t * 3) * 0.05, -kick * 0.25); body.rotation.x = (hot ? 0.12 : 0) - kick * 0.3;
    },
    dispose() { k.mats.forEach(m => m.dispose()); },
  };
}

// ---- ママ ----------------------------------------------------------
// 原点は床。ドアが開いて出てくる
export const loadMama = () => loadFigure('mama');
export const makeMama = () => { const m = makeOldMama(); if (figureReady('mama')) { m.root.add(m.mark); return makeMamaFigure(m); } return m; };
// 読みこめるまでの簡単な形
function makeOldMama() {
  const root = new THREE.Group(), k = kit(), { add, two, group } = k;
  const skin = k.M(0xf3bd95), hair = k.M(0x5a2438), coat = k.M(0xff4d6d), n = k.M(NAVY), w = k.M(WHITE), cream = k.M(0xfff3d6), gold = k.M(GOLD), st = k.M(STEEL), sole = k.M(0x1fd6c4), wood = k.M(0x7c5cff), panel = k.M(0x9a80ff), dark = k.L(0x07090f), ink = k.L(0x141826), eyeW = k.L(0xffffff), iris = k.L(0x12b5a6), red = k.L(RED), mouthM = k.L(0x7a1530);
  // ドア
  const frame = group(root); add(frame, BOX, dark, 0, 1.08, -0.5, 1.24, 2.16, 0.04); two(s => add(frame, BOX, w, 0.66 * s, 1.11, 0, 0.12, 2.22, 0.16)); add(frame, BOX, w, 0, 2.2, 0, 1.44, 0.14, 0.16);
  const door = group(frame, -0.6, 0, 0.02); add(door, BOX, wood, 0.6, 1.07, 0, 1.2, 2.12, 0.07); add(door, BOX, panel, 0.6, 1.6, 0, 0.86, 0.72, 0.09); add(door, BOX, panel, 0.6, 0.62, 0, 0.86, 0.86, 0.09); add(door, STAR, gold, 0.6, 1.6, 0.05, 0.22); add(door, SPH, gold, 1.08, 1.05, 0.08, 0.055);
  const mama = group(root), top = group(mama, 0, 0.86, 0);
  // 足：太めのパンツと厚底スニーカー
  two(s => {
    const l = group(mama, 0.13 * s, 0.84, 0); l.rotation.z = 0.13 * s; add(l, taper(0.13, 0.17), n, 0, -0.32, 0, 1, 0.66, 1); add(l, BOX, coat, 0.135 * s, -0.32, 0, 0.03, 0.6, 0.07, 0, 0, 0.06 * s); add(l, CYL, w, 0, -0.62, 0, 0.165, 0.06, 0.165);
    const f = group(mama, 0.235 * s, 0, 0.05); f.rotation.y = 0.3 * s; add(f, SPH, coat, 0, 0.13, 0, 0.115, 0.1, 0.2); add(f, SPH, w, 0, 0.1, 0.12, 0.1, 0.075, 0.1); add(f, BOX, w, 0, 0.045, 0.02, 0.21, 0.07, 0.4); add(f, BOX, sole, 0, 0.02, 0.02, 0.22, 0.03, 0.41); for (const z of [0.02, 0.08]) add(f, BOX, w, 0, 0.215 - z * 0.4, z + 0.03, 0.12, 0.02, 0.03);
  });
  // 体：短いジャケットとエプロン
  add(top, taper(0.17, 0.2), w, 0, 0.12, 0, 1, 0.3, 0.8); add(top, taper(0.27, 0.23), coat, 0, 0.33, -0.01, 1, 0.34, 0.78); add(top, torus(0.2), n, 0, 0.17, -0.01, 0.215, 0.17, 0.12, PI / 2); add(top, torus(0.3), n, 0, 0.5, -0.02, 0.13, 0.11, 0.13, PI / 2); add(top, CYL, skin, 0, 0.54, 0, 0.065, 0.14, 0.065);
  add(top, BOX, cream, 0, 0.32, 0.2, 0.27, 0.3, 0.035, -0.06); add(top, BOX, cream, 0, -0.02, 0.2, 0.4, 0.44, 0.035, -0.12); add(top, BOX, n, 0, 0.17, 0.215, 0.41, 0.045, 0.03); add(top, STAR, coat, 0, 0.34, 0.225, 0.085, 0.085, 0.085, -0.06); add(top, BOX, sole, 0, -0.06, 0.232, 0.22, 0.13, 0.02, -0.12); two(s => add(top, BOX, cream, 0.105 * s, 0.48, 0.13, 0.04, 0.1, 0.2, 0.7));
  // 頭
  const head = group(top, 0, 0.82, 0), eyes = [], brows = [];
  add(head, SPH, skin, 0, 0, 0, 0.27, 0.28, 0.265); add(head, SPH, skin, 0, -0.14, 0.06, 0.17, 0.14, 0.17); add(head, SPH, k.L(0xd9946f), 0, -0.05, 0.268, 0.013, 0.008, 0.012);
  add(head, SPH, hair, 0, 0.07, -0.06, 0.305, 0.3, 0.285); for (const [x, y, z, sx, sy, r] of [[-0.17, 0.17, 0.17, 0.1, 0.18, 0.85], [-0.03, 0.2, 0.2, 0.1, 0.19, 1.05], [0.13, 0.19, 0.18, 0.09, 0.17, -0.75], [0.22, 0.1, 0.12, 0.07, 0.17, -0.25], [-0.25, 0.06, 0.1, 0.07, 0.19, 0.2]]) add(head, SPH, hair, x, y, z, sx, sy, 0.09, -0.25, 0, r);
  two(s => { add(head, CONE, hair, 0.255 * s, -0.12, 0.06, 0.055, 0.32, 0.055, PI, 0, 0.12 * s); add(head, torus(0.16), gold, 0.29 * s, -0.17, 0.02, 0.06, 0.06, 0.05, 0, 0.6 * s); });
  add(head, STAR, gold, 0.17, 0.2, 0.275, 0.065, 0.065, 0.065, -0.3, 0.45);
  const tail = group(head, 0, 0.3, -0.14); add(tail, torus(0.35), gold, 0, 0.02, 0, 0.09, 0.09, 0.1, 1.1); for (const [y, z, r, h] of [[0.12, -0.08, 0.15, 0.15], [0.08, -0.26, 0.14, 0.18], [-0.12, -0.36, 0.11, 0.2]]) add(tail, SPH, hair, 0, y, z, r, h, r); add(tail, CONE, hair, 0, -0.38, -0.38, 0.09, 0.3, 0.09, PI + 0.15);
  two(s => {
    const e = group(head, 0.108 * s, 0.0, 0.257); e.rotation.y = 0.32 * s; add(e, EYE, eyeW, 0, 0, 0, -0.085 * s, 0.075, 0.08).material.side = THREE.DoubleSide;
    const p = group(e, 0, 0, 0.004); add(p, CYL, iris, 0, -0.004, 0, 0.036, 0.004, 0.044, PI / 2); add(p, CYL, ink, 0, -0.008, 0.003, 0.019, 0.004, 0.026, PI / 2); add(p, SPH, eyeW, -0.012, 0.014, 0.007, 0.01, 0.011, 0.004); eyes.push(p);
    add(e, BOX, ink, 0.004 * s, 0.033, 0.008, 0.185, 0.026, 0.012, 0, 0, 0.27 * s); const b = add(head, BOX, hair, 0.11 * s, 0.1, 0.278, 0.15, 0.032, 0.03, 0, 0.3 * s); b.userData.s = s; brows.push(b);
  });
  const smirk = add(head, torus(0.17, PI), ink, 0.02, -0.15, 0.232, 0.052, 0.03, 0.05), shout = group(head, 0, -0.165, 0.222); add(shout, SPH, mouthM, 0, 0, 0, 0.085, 0.075, 0.03); add(shout, BOX, eyeW, 0, 0.045, 0.02, 0.12, 0.026, 0.02); add(shout, SPH, k.L(0xff6a7f), 0, -0.04, 0.018, 0.045, 0.024, 0.02);
  // 怒りマーク
  const mark = group(head, -0.29, 0.38, 0.12); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; add(mark, torus(0.3, PI / 2), red, Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0, 0.06, 0.06, 0.05, 0, 0, a + PI * 0.75); }
  // うで：ひじで曲がる
  const arm = s => { const a = group(top, 0.27 * s, 0.43, 0), b = group(a, 0, -0.27, 0); add(a, SPH, coat, 0, -0.03, 0, 0.12); add(a, taper(0.1, 0.11), coat, 0, -0.15, 0, 1, 0.26, 1); add(b, SPH, coat, 0, 0, 0, 0.108); add(b, taper(0.105, 0.09), coat, 0, -0.1, 0, 1, 0.2, 1); add(b, CYL, n, 0, -0.2, 0, 0.085, 0.05, 0.085); add(b, SPH, skin, 0, -0.29, 0, 0.075, 0.085, 0.07); return [a, b]; };
  const [la, lb] = arm(-1), [ra, rb] = arm(1), finger = add(lb, SPH, skin, 0, -0.4, 0, 0.026, 0.075, 0.026), ladle = group(rb, 0, -0.29, 0.02);
  add(ladle, CYL, st, 0, -0.2, 0, 0.02, 0.56, 0.02); add(ladle, CYL, coat, 0, 0.02, 0, 0.032, 0.2, 0.032); add(ladle, SPH, st, 0, -0.54, 0.05, 0.13, 0.12, 0.1); add(ladle, SPH, n, 0, -0.54, 0.1, 0.1, 0.09, 0.07);
  outline(root);
  return {
    root, frame, door, mama, mark,
    // open: 0〜1 ドアと登場  angry: 0〜1  mood: 'look' | 'shout' | 'smile'
    pose(open, angry, mood, t) {
      const look = mood === 'look', mad = mood === 'shout', happy = mood === 'smile', sway = Math.sin(t * 2.6);
      door.rotation.y = -open * 1.9; mama.visible = open > 0.02;
      mama.position.set(0, mad ? Math.abs(Math.sin(t * 12)) * 0.05 : 0, -0.42 + open * 0.75);
      top.rotation.set(mad ? 0.16 : 0, look ? sway * 0.18 : 0, happy ? 0.05 : 0); head.rotation.set(mad ? -0.08 : 0.04, look ? sway * 0.45 : 0, happy ? -0.12 : 0);
      tail.rotation.set(mad ? Math.sin(t * 24) * 0.12 - 0.25 : 0, 0, look ? -sway * 0.25 : Math.sin(t * 3) * 0.12);
      for (const p of eyes) { p.position.x = look ? sway * 0.03 : 0; p.scale.setScalar(mad ? 0.72 : 1); } iris.color.set(mad ? RED : 0x12b5a6);
      for (const b of brows) { b.rotation.z = b.userData.s * (happy ? 0.05 : 0.3 + angry * 0.22); b.position.y = happy ? 0.125 : 0.105 - angry * 0.012; }
      shout.visible = mad; smirk.visible = !mad; smirk.rotation.z = happy ? PI + 0.12 : 0.08; smirk.position.y = happy ? -0.135 : -0.165;
      mark.visible = mad || angry > 0.8; mark.scale.setScalar(1 + Math.sin(t * 14) * 0.15); finger.visible = mad;
      // 左手：ふだんは腰、怒ると指をさす。右手：おたまを肩にかつぎ、怒ると振り回す
      if (mad) { la.rotation.set(-1.4, 0.15, 0); lb.rotation.set(-0.1, 0, 0); ra.rotation.set(-2.5 + Math.sin(t * 18) * 0.3, 0, 0.45); rb.rotation.set(-0.45, 0, 0); }
      else { la.rotation.set(0.1, 0, -0.85); lb.rotation.set(-0.25, 0, 1.75); ra.rotation.set(-0.1, 0, 0.7); rb.rotation.set(-2.3, 0, 0.85 + (happy ? Math.sin(t * 6) * 0.15 : 0)); }
    },
  };
}
