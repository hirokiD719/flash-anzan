// ダンジョンの敵とボス、ドア・宝箱などのモデル。正面は +Z、大きさは半径1くらい
import { kingReady, makeKing, studio } from './king.js';
import { beastReady, makeBeast, makeThing } from './beast.js';
import { figureReady } from './figure.js';
import { makeSleeper } from './mamafig.js';
import * as THREE from './vendor/three.module.min.js';
import { kit, outline, NAVY, SPH, BOX, CYL, CONE, STAR, BOLT, torus, taper, toon, glow } from './toon.js';

const PI = Math.PI, STEEL = 0xc9d3de, PIC = new THREE.PlaneGeometry(0.98, 1.715);
const MAKE = {
  // 風船：くまの団長をつっている
  balloon(k, g, c) {
    const u = k.M(c), w = k.L(0xffffff), n = k.M(NAVY); k.add(g, SPH, u, 0, 0.1, 0, 0.9, 1.05, 0.9); k.add(g, CONE, u, 0, -1.0, 0, 0.18, 0.22, 0.18); k.add(g, CYL, n, 0, -1.7, 0, 0.018, 1.3, 0.018); k.add(g, SPH, w, -0.34, 0.55, 0.66, 0.16, 0.24, 0.08, 0, -0.4, 0.4); k.add(g, STAR, w, 0, 0.05, 0.92, 0.3);
    return t => { g.rotation.z = Math.sin(t * 1.7) * 0.12; g.position.y = Math.sin(t * 2.3) * 0.08; };
  },
  // 暴走スニーカー：ためてから突っこんでくる
  sneaker(k, g, c) {
    const u = k.M(c), w = k.M(0xf6f7fb), n = k.M(NAVY), neon = k.L(0xffffff), fire = k.L(0xffd400);
    k.add(g, SPH, w, 0, -0.42, 0.05, 0.46, 0.2, 0.98); k.add(g, SPH, u, 0, -0.1, 0.12, 0.42, 0.38, 0.82); k.add(g, taper(0.36, 0.4), u, 0, 0.3, -0.42, 1, 0.8, 1, -0.12); k.add(g, torus(0.2), n, 0, 0.7, -0.47, 0.34, 0.34, 0.3, PI / 2);
    k.add(g, SPH, w, 0, -0.28, 0.82, 0.32, 0.2, 0.24); for (let i = 0; i < 3; i++) k.add(g, BOX, w, 0, 0.27 - i * 0.045, 0.05 + i * 0.2, 0.46, 0.07, 0.08, 0.3);
    k.two(s => { k.add(g, BOLT, w, 0.42 * s, 0.02, -0.12, 0.26, 0.26, 0.26, 0, s * PI / 2).material.side = THREE.DoubleSide; k.add(g, CYL, n, 0.3 * s, -0.6, 0.55, 0.15, 0.14, 0.15, 0, 0, PI / 2); k.add(g, CYL, n, 0.3 * s, -0.6, -0.5, 0.15, 0.14, 0.15, 0, 0, PI / 2); });
    k.add(g, SPH, n, 0, 0.02, 0.62, 0.34, 0.2, 0.32); k.eyes(g, neon, 0.15, 0.05, 0.96, 0.13);
    const f = [-1, 1].map(s => k.add(g, CONE, fire, 0.16 * s, -0.3, -1.25, 0.14, 0.7, 0.14, -PI / 2));
    return (t, d) => { const dash = d?.st === 'dash', wind = d?.st === 'wind'; for (const x of f) { x.visible = dash || wind; x.scale.y = (dash ? 1.1 : 0.5) + Math.sin(t * 50) * 0.15; } neon.color.set(wind || dash ? 0xff2a3d : 0xffffff); g.rotation.x = dash ? -0.18 : wind ? 0.3 : Math.sin(t * 5) * 0.08; g.position.x = wind ? Math.sin(t * 70) * 0.06 : 0; };
  },
  // スライムDJ：たおすと2つに分かれる
  slime(k, g, c) {
    const u = k.M(c), n = k.M(NAVY), w = k.L(0xffffff), pad = k.M(0xffd400), b = k.group(g);
    k.add(b, SPH, u, 0, -0.1, 0, 0.92, 0.78, 0.88); for (const [x, z, r] of [[-0.6, 0.45, 0.3], [0.62, 0.4, 0.34], [0, 0.72, 0.28], [-0.5, -0.5, 0.36], [0.5, -0.5, 0.32]]) k.add(b, SPH, u, x, -0.6, z, r, r * 0.6, r);
    k.add(b, torus(0.09, PI), n, 0, 0.12, -0.02, 0.86, 0.72, 0.9); k.two(s => { k.add(b, CYL, n, 0.9 * s, 0.05, 0, 0.32, 0.2, 0.32, 0, 0, PI / 2); k.add(b, CYL, pad, 1 * s, 0.05, 0, 0.2, 0.08, 0.2, 0, 0, PI / 2); });
    k.add(b, SPH, n, 0, 0.08, 0.52, 0.66, 0.26, 0.42); k.eyes(b, w, 0.27, 0.09, 0.95, 0.2); k.add(b, SPH, w, -0.4, 0.45, 0.52, 0.12, 0.07, 0.05, 0, -0.4, 0.4);
    return (t, d) => { const h = Math.abs(Math.sin(t * 4)); b.scale.set(1.08 - h * 0.16, 0.86 + h * 0.28, 1.08 - h * 0.16); b.position.y = h * 0.25 - 0.1; };
  },
  // ナベナイト：フタの盾で防ぐ。盾を下げたときが狙いどき
  nabe(k, g, c) {
    const u = k.M(c), n = k.M(NAVY), s1 = k.M(STEEL), w = k.L(0xffffff), gold = k.M(0xffd400);
    k.add(g, taper(0.68, 0.56), n, 0, -0.12, 0, 1, 0.95, 1); k.add(g, torus(0.1), s1, 0, 0.36, 0, 0.7, 0.7, 0.8, PI / 2); k.add(g, CYL, u, 0, 0.36, 0, 0.6, 0.1, 0.6); k.add(g, SPH, u, 0.2, 0.42, 0.1, 0.22); k.add(g, SPH, u, -0.2, 0.44, -0.1, 0.3);
    k.eyes(g, w, 0.24, 0.02, 0.68, 0.2); k.two(s => { k.add(g, torus(0.3), s1, 0.78 * s, 0.1, 0, 0.18, 0.18, 0.2); k.add(g, SPH, u, 0.8 * s, -0.35, 0.35, 0.19); k.add(g, SPH, n, 0.3 * s, -0.75, 0.1, 0.22, 0.16, 0.3); });
    const lid = k.group(g); k.add(lid, CYL, s1, 0, 0, 0, 0.84, 0.1, 0.84, PI / 2); k.add(lid, SPH, s1, 0, 0, 0.02, 0.74, 0.74, 0.18); k.add(lid, STAR, gold, 0, 0, 0.21, 0.36); k.add(lid, torus(0.08), n, 0, 0, 0.07, 0.82);
    let o = 0; return (t, d, dt) => { o += ((d?.armor === false ? 1 : 0) - o) * (1 - Math.exp(-dt * 12)); lid.position.set(o * 1.05, -0.1 - o * 0.3, 0.92 - o * 0.55); lid.rotation.y = o * 1.1; g.position.y = Math.abs(Math.sin(t * 5)) * 0.08; };
  },
  // フードゴースト：姿を消し、撃つときだけ現れる
  ghost(k, g, c) {
    const u = k.M(c), n = k.M(NAVY), w = k.L(0x9dfcff), s1 = k.M(0xf6f7fb);
    k.add(g, SPH, u, 0, 0.35, -0.06, 0.62, 0.64, 0.6); k.add(g, SPH, n, 0, 0.3, 0.14, 0.48, 0.48, 0.44); k.add(g, torus(0.14), u, 0, 0.32, 0.3, 0.48, 0.5, 0.6); k.eyes(g, w, 0.19, 0.32, 0.6, 0.19, 0.1);
    k.add(g, taper(0.5, 0.72), u, 0, -0.32, 0, 1, 0.8, 0.8); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; k.add(g, CONE, u, Math.sin(a) * 0.56, -0.85, Math.cos(a) * 0.44, 0.17, 0.42, 0.17, PI); }
    k.two(s => { k.add(g, LIMB0, u, 0.72 * s, -0.18, 0.2, 0.17, 0.6, 0.17, -0.5, 0, 0.8 * s); k.add(g, BOX, s1, 0.13 * s, -0.12, 0.44, 0.035, 0.32, 0.035); }); k.add(g, BOLT, k.L(0xffd400), 0, -0.42, 0.6, 0.18);
    return t => { g.position.y = Math.sin(t * 2.4) * 0.12; g.rotation.z = Math.sin(t * 1.7) * 0.12; };
  },
  // ばくおん時計：時間がくると大ばくはつ。早くたおすと、まわりの敵を巻きこむ
  clock(k, g, c) {
    const u = k.M(c), n = k.M(NAVY), w = k.M(0xf6f7fb), gold = k.M(0xffd400), red = k.L(0xff2a3d);
    k.add(g, CYL, u, 0, 0, 0, 0.76, 0.5, 0.76, PI / 2); k.add(g, CYL, w, 0, 0, 0.23, 0.62, 0.08, 0.62, PI / 2); k.add(g, torus(0.12), n, 0, 0, 0.27, 0.66); k.eyes(g, red, 0.24, 0.12, 0.3, 0.2);
    const h = k.group(g, 0, -0.12, 0.31); k.add(h, BOX, n, 0, 0.16, 0, 0.07, 0.36, 0.03); k.add(h, BOX, n, 0.1, 0, 0, 0.22, 0.07, 0.03);
    const bells = [-1, 1].map(s => k.add(g, SPH, gold, 0.42 * s, 0.76, 0, 0.32, 0.26, 0.32, 0, 0, -0.5 * s)); k.add(g, BOX, n, 0, 0.94, 0, 0.1, 0.3, 0.1); k.two(s => k.add(g, SPH, n, 0.42 * s, -0.78, 0.08, 0.2, 0.15, 0.32));
    return (t, d) => { const hot = d ? Math.max(0, 1 - d.fuse / 9) : 0; h.rotation.z = -t * (1 + hot * 14); g.rotation.z = Math.sin(t * 40) * 0.12 * hot; g.scale.setScalar(1 + (hot > 0.6 ? Math.abs(Math.sin(t * 12)) * 0.12 : 0)); red.color.set(hot > 0.6 && Math.sin(t * 24) > 0 ? 0xffd400 : 0xff2a3d); for (const b of bells) b.position.y = 0.76 + Math.abs(Math.sin(t * 34)) * 0.1 * hot; };
  },
  // ライブランプ：ほかの敵を回復する。先にねらおう
  lamp(k, g, c) {
    const u = k.M(c), n = k.M(NAVY), beam = k.L(0xfff3a0), w = k.L(0x17211f);
    k.add(g, CYL, n, 0, -0.85, 0, 0.5, 0.14, 0.5); k.add(g, LIMB0, n, 0, -0.45, -0.1, 0.07, 0.75, 0.07, 0.2); const h = k.group(g, 0, 0.15, 0);
    k.add(h, taper(0.42, 0.8), u, 0, 0.05, 0, 1, 0.8, 1, -1.25); k.add(h, SPH, beam, 0, -0.06, 0.34, 0.58, 0.58, 0.26); k.eyes(h, w, 0.22, 0, 0.6, 0.18); k.two(s => k.add(h, CONE, n, 0.42 * s, 0.6, -0.1, 0.14, 0.4, 0.14, 0, 0, -0.4 * s));
    return t => { h.rotation.y = Math.sin(t * 2) * 0.35; h.position.y = 0.15 + Math.abs(Math.sin(t * 3)) * 0.12; beam.color.setHSL(0.14, 1, 0.75 + Math.sin(t * 6) * 0.12); };
  },
  // ニセ宝箱
  mimic(k, g, c) {
    const lid = chestBody(k, g), w = k.M(0xffffff), red = k.L(0xff2a3d); k.add(g, SPH, k.M(NAVY), 0, 0.1, 0.05, 0.72, 0.3, 0.5); for (let i = -2; i <= 2; i++) { k.add(g, CONE, w, i * 0.26, 0.24, 0.5, 0.11, 0.3, 0.08); k.add(lid, CONE, w, i * 0.26, -0.02, 1, 0.11, 0.3, 0.08, PI); }
    k.eyes(lid, red, 0.32, 0.38, 1.02, 0.22); k.add(g, SPH, k.M(c), 0, 0.12, 0.62, 0.24, 0.07, 0.5, 0.5);
    return t => { lid.rotation.x = -0.55 - Math.abs(Math.sin(t * 9)) * 0.4; g.position.y = Math.abs(Math.sin(t * 6)) * 0.25; };
  },
  dust(k, g) {
    const n = k.M(0x454b63), w = k.L(0xffffff); k.add(g, SPH, n, 0, 0, 0, 0.72); for (let i = 0; i < 18; i++) { const a = i * 2.4, y = 1 - (i + 0.5) / 9, r = Math.sqrt(1 - y * y), q = k.add(g, CONE, n, Math.cos(a) * r * 0.78, y * 0.78, Math.sin(a) * r * 0.78, 0.13, 0.36, 0.13); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.position.clone().normalize()); }
    k.eyes(g, w, 0.25, 0.05, 0.86, 0.2); return t => { g.rotation.z = Math.sin(t * 2) * 0.3; };
  },
  // 中ボス：ぐるぐるウォッシャー
  washer(k, g, c) {
    const w = k.M(0xeef2f8), u = k.M(c), n = k.M(NAVY), s1 = k.M(STEEL), y = k.L(0xffd400), core = k.L(0xffffff);
    k.add(g, BOX, w, 0, 0, 0, 1.5, 1.8, 1.2); k.add(g, BOX, n, 0, 0.72, 0.02, 1.52, 0.36, 1.22); k.eyes(g, y, 0.34, 0.72, 0.64, 0.2); k.add(g, BOX, u, 0, -0.82, 0.02, 1.54, 0.2, 1.24); k.two(s => { k.add(g, BOX, n, 0.55 * s, -1, 0, 0.3, 0.2, 0.9); k.add(g, taper(0.12, 0.2), s1, 0.5 * s, 1.1, -0.2, 1, 0.5, 1, 0, 0, -0.3 * s); k.add(g, SPH, u, 0.58 * s, 1.36, -0.2, 0.16); });
    k.add(g, BOLT, u, -0.5, 0.36, 0.61, 0.2); k.add(g, STAR, u, 0.54, 0.38, 0.61, 0.14); k.add(g, torus(0.12), s1, 0, -0.14, 0.6, 0.56); k.add(g, CYL, n, 0, -0.14, 0.56, 0.52, 0.1, 0.52, PI / 2); const heart = k.add(g, SPH, core, 0, -0.14, 0.5, 0.3);
    const drum = k.group(g, 0, -0.14, 0.66); for (let i = 0; i < 3; i++) k.add(drum, torus(0.16, 1.5), i % 2 ? y : u, 0, 0, 0, 0.16 + i * 0.13, 0.16 + i * 0.13, 0.2, 0, 0, i * 2);
    const door = k.group(g, -0.56, -0.14, 0.66), glass = k.M(0x5ab4ff, { transparent: true, opacity: 0.45 }); k.add(door, torus(0.16), u, 0.56, 0, 0.04, 0.54); k.add(door, SPH, glass, 0.56, 0, 0, 0.5, 0.5, 0.16); k.add(door, BOX, n, 1.12, 0, 0.08, 0.1, 0.3, 0.1);
    let o = 0; return (t, d, dt) => { const open = d?.armor === false; o += ((open ? 1 : 0) - o) * (1 - Math.exp(-dt * 9)); door.rotation.y = -o * 2.1; drum.rotation.z -= dt * (open ? 3 : 14); drum.visible = o < 0.8; heart.visible = o > 0.2; heart.scale.setScalar(0.3 + Math.sin(t * 12) * 0.05); core.color.set(Math.sin(t * 16) > 0 ? 0xffffff : 0xffd400); const s = open ? 0.01 : 0.03; g.position.set(Math.sin(t * 47) * s, Math.sin(t * 61) * s, 0); };
  },
  // リモコンスナイパー：赤い光でねらってから撃つ
  remote(k, g, c) {
    const u = k.M(c), n = k.M(NAVY), w = k.M(0xf6f7fb), neon = k.L(0xffffff), red = k.L(0xff2a3d), gold = k.M(0xffd400);
    k.add(g, BOX, n, 0, 0, 0, 0.78, 1.5, 0.42); k.add(g, BOX, u, 0, 0, -0.03, 0.88, 1.6, 0.36); k.add(g, SPH, red, 0, 0.8, 0.02, 0.2, 0.16, 0.2); k.eyes(g, neon, 0.18, 0.4, 0.23, 0.19); k.add(g, BOX, w, 0, 0.12, 0.22, 0.3, 0.05, 0.03, 0, 0, 0.12);
    for (let i = 0; i < 6; i++) k.add(g, SPH, i % 3 === 1 ? gold : w, (i % 3 - 1) * 0.2, -0.16 - Math.floor(i / 3) * 0.24, 0.22, 0.075, 0.075, 0.05); k.add(g, SPH, red, 0, -0.62, 0.22, 0.12, 0.06, 0.05);
    k.two(s => { k.add(g, CYL, n, 0.36 * s, 1.02, -0.05, 0.03, 0.55, 0.03, 0, 0, -0.4 * s); k.add(g, SPH, u, 0.47 * s, 1.28, -0.05, 0.08); k.add(g, SPH, n, 0.55 * s, -0.05, 0.15, 0.14); k.add(g, SPH, w, 0.24 * s, -0.95, 0.1, 0.2, 0.13, 0.3); });
    const beam = k.add(g, taper(0.012, 0.04), red, 0, 0.42, 3.4, 1, 6.6, 1, PI / 2 + 0.2), lock = k.add(g, torus(0.05), red, 0, 0, 0.35, 1.5);
    return (t, d) => { const on = d?.st === 'aim'; beam.visible = on && Math.sin(t * (d.wait < 0.5 ? 60 : 22)) > -0.4; lock.visible = on; if (on) lock.scale.setScalar(0.75 + d.wait * 0.9); neon.color.set(on ? 0xff2a3d : 0xffffff); g.rotation.z = on ? Math.sin(t * 50) * 0.02 : Math.sin(t * 2.2) * 0.14; g.position.y = on ? 0 : Math.abs(Math.sin(t * 4)) * 0.12; };
  },
  // ウーファー：重低音で、まわりの色とインクをうばう
  woofer(k, g, c) {
    const u = k.M(c), n = k.M(NAVY), s1 = k.M(STEEL), y = k.L(0xffd400), w = k.M(0xf6f7fb);
    k.add(g, BOX, n, 0, 0, 0, 1.3, 1.6, 0.9); k.add(g, BOX, u, 0, 0, -0.04, 1.42, 1.72, 0.76); k.eyes(g, y, 0.3, 0.52, 0.47, 0.22); const cone = k.group(g, 0, -0.22, 0.45); k.add(cone, torus(0.14), s1, 0, 0, 0, 0.44); k.add(cone, SPH, n, 0, 0, -0.02, 0.4, 0.4, 0.12); k.add(cone, SPH, u, 0, 0, 0.08, 0.2, 0.2, 0.1);
    k.two(s => { k.add(g, CYL, s1, 0.78 * s, 0.2, 0, 0.2, 0.14, 0.2, 0, 0, PI / 2); k.add(g, SPH, w, 0.36 * s, -0.95, 0.15, 0.24, 0.15, 0.36); k.add(g, CONE, u, 0.5 * s, 1.02, 0, 0.16, 0.4, 0.16, 0, 0, -0.3 * s); });
    return (t, d) => { const on = d?.st === 'wind', b = Math.abs(Math.sin(t * (on ? 20 : 5))); cone.scale.setScalar(1 + b * (on ? 0.35 : 0.12)); g.scale.set(1 + b * 0.05, 1 - b * 0.06, 1); y.color.set(on ? 0xff2a3d : 0xffd400); };
  },
  // 中ボス：ふぶき冷蔵庫
  fridge(k, g, c) {
    const w = k.M(0xdff0fb), u = k.M(c), n = k.M(NAVY), s1 = k.M(STEEL), ice = k.M(0x8fe4ff), neon = k.L(0x9df6ff), cold = k.L(0xbdf4ff);
    k.add(g, BOX, w, 0, 0.05, 0, 1.35, 2.1, 1.05); k.add(g, BOX, n, 0, 0.32, 0.02, 1.37, 0.05, 1.06); k.add(g, SPH, n, 0, 0.72, 0.4, 0.62, 0.22, 0.22); k.eyes(g, neon, 0.27, 0.72, 0.64, 0.2); k.add(g, torus(0.32), u, 0, 0.3, 0, 0.78, 0.66, 0.5, PI / 2); k.add(g, SPH, u, 0.55, 0.1, 0.62, 0.15, 0.36, 0.1, 0, 0, 0.25);
    for (let i = 0; i < 5; i++) k.add(g, CONE, ice, (i - 2) * 0.24, 1.32 - Math.abs(i - 2) * 0.06, -0.05, 0.15, 0.62 - Math.abs(i - 2) * 0.1, 0.15, 0, 0, (2 - i) * 0.17); k.two(s => { k.add(g, SPH, u, 0.78 * s, -0.05, 0.3, 0.2); k.add(g, SPH, n, 0.4 * s, -1.05, 0.12, 0.27, 0.16, 0.42); k.add(g, CONE, ice, 0.62 * s, 0.98, 0.2, 0.09, 0.32, 0.09, PI); });
    k.add(g, SPH, cold, 0, -0.42, 0.42, 0.5, 0.5, 0.16); const door = k.group(g, -0.62, -0.4, 0.54); k.add(door, BOX, w, 0.62, 0, 0.03, 1.24, 1.05, 0.1); k.add(door, BOX, s1, 1.1, 0.12, 0.12, 0.08, 0.5, 0.08); k.add(door, STAR, u, 0.5, 0, 0.1, 0.26);
    let o = 0; return (t, d, dt) => { const st = d?.st, open = st === 'blow' || st === 'tired'; o += ((open ? 1 : 0) - o) * (1 - Math.exp(-dt * 10)); door.rotation.y = -o * 2; const s = st === 'wind' ? 0.05 : st === 'blow' ? 0.025 : 0; g.position.set(Math.sin(t * 60) * s, st === 'tired' ? -0.12 + Math.sin(t * 5) * 0.04 : Math.abs(Math.sin(t * 3)) * 0.06, 0); g.rotation.x = st === 'tired' ? 0.2 : st === 'wind' ? -0.12 : 0; neon.color.set(st === 'wind' || st === 'blow' ? 0xff4a6a : st === 'tired' ? 0xffd400 : 0x9df6ff); cold.color.setHSL(0.53, 1, 0.8 + Math.sin(t * 18) * 0.1); };
  },
  // 大ボス：インク大王
  king(k, g, c) {
    const u = k.M(c), n = k.M(NAVY), gold = k.M(0xffd400), w = k.M(0xffffff), neon = k.L(0xffffff), red = k.M(0xff2a5d);
    k.add(g, SPH, u, 0, 0, 0, 0.9, 0.86, 0.8); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, l = 0.26 + (i * 7 % 5) * 0.06; k.add(g, SPH, u, Math.sin(a) * 0.68, -0.62 - l * 0.4, Math.cos(a) * 0.58, 0.2, l, 0.2); }
    k.add(g, SPH, n, 0, 0.14, 0.42, 0.78, 0.25, 0.48); k.eyes(g, neon, 0.32, 0.15, 0.91, 0.24, 0.06); k.add(g, SPH, n, 0, -0.32, 0.62, 0.42, 0.18, 0.2); for (let i = -2; i <= 2; i++) k.add(g, CONE, w, i * 0.14, -0.24, 0.8, 0.075, 0.16, 0.05, PI);
    const crown = k.group(g, 0, 0.82, 0); crown.rotation.z = -0.16; k.add(crown, taper(0.52, 0.46), gold, 0, 0, 0, 1, 0.24, 1); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.add(crown, CONE, gold, Math.sin(a) * 0.45, 0.28, Math.cos(a) * 0.45, 0.14, 0.42, 0.1); k.add(crown, SPH, i % 2 ? red : w, Math.sin(a) * 0.47, 0.52, Math.cos(a) * 0.47, 0.075); }
    k.add(g, taper(0.55, 1), n, 0, -0.22, -0.55, 1, 1.4, 0.4, 0.25); const hand = [-1, 1].map(s => { const h = k.group(g); k.add(h, SPH, w, 0, 0, 0, 0.24); for (let i = -1; i < 2; i++) k.add(h, SPH, w, i * 0.13, 0.05, 0.18, 0.09, 0.09, 0.14); k.add(h, torus(0.35), gold, 0, 0, -0.18, 0.17); h.userData.s = s; return h; });
    return (t, d) => { for (const h of hand) { const s = h.userData.s; h.position.set(s * 1.28, -0.1 + Math.sin(t * 2.6 + s) * 0.16, 0.35); if (d?.cast > 0) h.position.y += 0.6; } crown.position.y = 0.82 + Math.abs(Math.sin(t * 3)) * 0.06; g.rotation.z = Math.sin(t * 1.5) * 0.07; neon.color.set(d?.rage ? 0xff2a3d : d?.wink ? 0xffd400 : 0xffffff); crown.rotation.y = d?.wink ? Math.sin(t * 30) * 0.3 : 0; };
  },
};
MAKE.fake = MAKE.king;
const LIMB0 = CYL;
function chestBody(k, g) {
  const a = k.M(0x7a3f1d), gold = k.M(0xffc21a); k.add(g, BOX, a, 0, -0.2, 0, 1.5, 0.75, 1); for (const x of [-0.6, 0.6]) k.add(g, BOX, gold, x, -0.2, 0, 0.18, 0.79, 1.05);
  const lid = k.group(g, 0, 0.2, -0.5); const top = k.add(lid, CYL, a, 0, 0, 0.5, 0.5, 1.5, 0.5, 0, 0, PI / 2); top.scale.set(0.42, 1.5, 0.5); for (const x of [-0.6, 0.6]) k.add(lid, CYL, gold, x, 0, 0.5, 0.45, 0.18, 0.53, 0, 0, PI / 2); k.add(lid, BOX, gold, 0, -0.05, 1.02, 0.3, 0.34, 0.12);
  return lid;
}
// 強敵の目じるし。モデルに乗せる（材料は使い回す）
let gold;
export function addCrown(root, y) { gold ||= new THREE.MeshStandardMaterial({ color: 0xffc22e, metalness: 1, roughness: 0.22, envMap: studio() }); const g = new THREE.Group(); g.position.y = y; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, m = new THREE.Mesh(CONE, gold); m.position.set(Math.sin(a) * 0.3, 0.2, Math.cos(a) * 0.3); m.scale.set(0.13, 0.42, 0.13); g.add(m); } const b = new THREE.Mesh(torus(0.2), gold); b.rotation.x = PI / 2; b.scale.setScalar(0.32); g.add(b); root.children[0].add(g); }
// 敵1体。makeDrone と同じ使い方
export function makeMonster(kind, size, color) {
  if (kind === 'dj') kind = 'slime';                // 巨大なスライムDJ
  if ((kind === 'king' || kind === 'fake') && kingReady()) return makeKing(size, color);
  if (beastReady(kind)) return makeBeast(kind, size, color);
  if (kind === 'bear') kind = 'nabe';
  if (!MAKE[kind]) kind = 'washer';
  const root = new THREE.Group(), g = new THREE.Group(), body = new THREE.Group(), k = kit(); root.add(g); g.add(body); g.scale.setScalar(size * 1.15);
  const move = MAKE[kind](k, body, color), lines = outline(g); let t = Math.random() * 9, seen = 1;
  return {
    root, color, body,
    tick(dt, flash, charge, d) {
      t += dt; move(t, d, dt);
      for (const m of k.mats) if (m.emissive) { m.emissive.setScalar(flash * 0.6); if (d?.slow > 0 && !flash) m.emissive.setRGB(0, 0.12, 0.3); }
      if (d?.fade !== undefined && Math.abs(d.fade - seen) > 0.01) { seen = d.fade; for (const m of k.mats) { m.transparent = seen < 0.98; m.opacity = seen; m.depthWrite = seen > 0.5; } for (const l of lines) l.visible = seen > 0.8; }
    },
    dispose() { k.mats.forEach(m => m.dispose()); },
  };
}

// ---- 部屋の物 ------------------------------------------------------
function free(root, mats, tex) { return () => { root.removeFromParent(); mats.forEach(m => m.dispose()); tex?.dispose(); }; }
// 行き先の書かれたドア
export function makeDoor(room, note = '') {
  const fine = beastReady('door'), root = new THREE.Group(), k = kit(), n = k.M(NAVY), gold = k.M(0xffd400), dark = k.L(0x07090f), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 320; c.height = 560;
  if (!fine) { x.fillStyle = room.color; x.fillRect(0, 0, 320, 560); } x.fillStyle = 'rgb(255 255 255/.22)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(210, 0); x.lineTo(0, 330); if (!fine) x.fill(); x.fillStyle = '#141a2a'; x.beginPath(); x.roundRect(22, 296, 276, note ? 134 : 96, 22); x.fill();
  x.save(); x.translate(64, 62); x.scale(8, 8); x.lineWidth = 2.4; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#141a2a'; x.stroke(new Path2D(room.icon)); x.restore();
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = `900 ${room.name.length > 4 ? 50 : 62}px Head,Pop,sans-serif`; x.fillText(room.name, 160, 364); if (note) { x.font = '800 30px Head,Pop,sans-serif'; x.fillStyle = '#ffd400'; x.fillText(note, 160, 412); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const face = new THREE.MeshBasicMaterial({ map: tex, transparent: fine }); k.mats.push(face);
  if (fine) {
    const m = makeThing('door', room.color), pic = new THREE.Mesh(PIC, face); pic.position.set(0.53, -0.055, 0.052); m.by.leaf.add(pic); root.add(m.root); const end = free(root, k.mats, tex);
    return { root, open(v) { m.by.leaf.rotation.y = -v * 1.9; }, dispose() { m.dispose(); end(); } };
  }
  k.add(root, BOX, dark, 0, 0, -0.1, 1.06, 1.9, 0.04); k.two(s => k.add(root, BOX, n, 0.6 * s, 0, 0, 0.14, 2.1, 0.2)); k.add(root, BOX, n, 0, 1.02, 0, 1.34, 0.16, 0.24); k.add(root, STAR, gold, 0, 1.04, 0.13, 0.13);
  const hinge = k.group(root, -0.53, 0, 0); k.add(hinge, BOX, face, 0.53, 0, 0, 1.06, 1.88, 0.08); k.add(hinge, SPH, gold, 0.96, -0.12, 0.09, 0.06); outline(root);
  return { root, open(v) { hinge.rotation.y = -v * 1.9; }, dispose: free(root, k.mats, tex) };
}
export function makeChest() {
  if (beastReady('chest')) { const m = makeThing('chest'); m.root.children[0].scale.setScalar(0.42); return { root: m.root, open(v) { m.by.lid.rotation.x = -v * 1.9; }, dispose: m.dispose }; }
  const root = new THREE.Group(), k = kit(), g = k.group(root), lid = chestBody(k, g), shine = k.add(g, SPH, k.L(0xfff3a0), 0, 0.15, 0, 0.6, 0.2, 0.38); g.scale.setScalar(0.42); shine.visible = false; outline(root);
  return { root, open(v) { lid.rotation.x = -v * 1.9; shine.visible = v > 0.1; }, dispose: free(root, k.mats) };
}
// 寝ているママ
export function makeBed() {
  if (beastReady('bed') && figureReady('mama')) return makeSleeper(makeThing('bed', '#7a5be0'));
  const root = new THREE.Group(), k = kit(), wood = k.M(0x7a4a2b), sheet = k.M(0xf6f2ff), quilt = k.M(0x7a5be0), skin = k.M(0xf5c7a0), hair = k.M(0x4a2a1c), n = k.L(NAVY);
  k.add(root, BOX, wood, 0, 0.35, -1.1, 1.9, 1.3, 0.14); k.add(root, BOX, wood, 0, -0.25, 0, 1.8, 0.3, 2.2); k.add(root, BOX, sheet, 0, -0.02, 0, 1.7, 0.25, 2.1); k.add(root, SPH, sheet, 0, 0.18, -0.72, 0.6, 0.18, 0.32);
  const tum = k.add(root, SPH, quilt, 0, 0.12, 0.35, 0.86, 0.42, 0.95), h = k.group(root, 0, 0.42, -0.6); h.rotation.x = -0.35; k.add(h, SPH, hair, 0, 0.05, -0.08, 0.36, 0.35, 0.32); k.add(h, SPH, skin, 0, 0, 0, 0.32); k.add(h, SPH, hair, 0, 0.4, -0.08, 0.16);
  const lids = [-1, 1].map(s => k.add(h, torus(0.2, PI), n, 0.12 * s, 0.04, 0.29, 0.07, 0.05, 0.1, 0, 0, PI)), open = [-1, 1].map(s => k.add(h, SPH, k.L(0xffffff), 0.12 * s, 0.05, 0.27, 0.07, 0.08, 0.05)), pup = [-1, 1].map(s => k.add(h, SPH, n, 0.12 * s, 0.05, 0.32, 0.03)), mouth = k.add(h, SPH, k.L(0x7a1520), 0, -0.15, 0.27, 0.06, 0.04, 0.04); outline(root);
  return { root, pose(t, snore, awake) { tum.scale.y = 0.42 + (snore ? Math.sin(t * 3) * 0.08 : 0.02); mouth.scale.y = snore ? 0.05 + Math.sin(t * 3) * 0.035 : 0.015; for (const o of lids) o.visible = !awake; for (const o of [...open, ...pup]) o.visible = awake; h.rotation.x = awake ? 0.05 : -0.35; }, dispose: free(root, k.mats) };
}
// 味方：グラサンのアヒルと、インクの分身
export function makeDuck() {
  if (beastReady('duck')) return makeThing('duck');
  const root = new THREE.Group(), k = kit(), y = k.M(0xffd21a), o = k.M(0xff7a1a), n = k.M(NAVY); k.add(root, SPH, y, 0, -0.1, 0, 0.6, 0.45, 0.72); k.add(root, CONE, y, 0, 0.12, -0.72, 0.2, 0.42, 0.2, -1); k.add(root, SPH, y, 0, 0.5, 0.28, 0.4); k.add(root, SPH, o, 0, 0.42, 0.7, 0.2, 0.09, 0.2); k.two(s => { k.add(root, SPH, y, 0.55 * s, -0.05, -0.05, 0.14, 0.26, 0.42); k.add(root, SPH, n, 0.17 * s, 0.58, 0.58, 0.17, 0.12, 0.1); }); k.add(root, BOX, n, 0, 0.61, 0.62, 0.3, 0.05, 0.05); outline(root);
  return { root, dispose: free(root, k.mats) };
}
// 名前の札（いつも正面を向く）と、たおれた仲間が入るバブル
export function makeTag(text, color = '#ffffff') {
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = '900 44px Head,Pop,sans-serif'; x.font = font; c.width = Math.ceil(x.measureText(text).width) + 48; c.height = 68;
  x.fillStyle = 'rgb(20 26 42/.85)'; x.beginPath(); x.roundRect(0, 0, c.width, 68, 22); x.fill(); x.font = font; x.fillStyle = color; x.textAlign = 'center'; x.fillText(text, c.width / 2, 50);
  const map = new THREE.CanvasTexture(c), mat = new THREE.SpriteMaterial({ map, depthWrite: false }), root = new THREE.Sprite(mat); map.colorSpace = THREE.SRGBColorSpace; root.scale.set(c.width / 68 * 0.24, 0.24, 1);
  return { root, dispose: free(root, [mat], map) };
}
export function makeBubble(color) {
  const root = new THREE.Group(), a = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.32, depthWrite: false }), b = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.BackSide, depthWrite: false }), w = new THREE.MeshBasicMaterial({ color: 0xffffff }), add = (m, x, y, z, s, sy = s) => { const o = new THREE.Mesh(SPH, m); o.position.set(x, y, z); o.scale.set(s, sy, s); root.add(o); };
  add(b, 0, 0.1, -0.1, 1.07); add(a, 0, 0.1, 0, 1); add(w, -0.42, 0.62, 0.62, 0.13, 0.08); return { root, dispose: free(root, [a, b, w]) };
}
export function makeBuddy(color) {
  if (beastReady('buddy')) return makeThing('buddy', color);
  const root = new THREE.Group(), k = kit(), u = k.M(color), n = k.M(NAVY), w = k.L(0xffffff); k.add(root, SPH, u, 0, 0.35, 0, 0.42); k.add(root, taper(0.26, 0.42), u, 0, -0.25, 0, 1, 0.8, 0.8); for (let i = 0; i < 6; i++) k.add(root, CONE, u, (i - 2.5) * 0.14, 0.8 - Math.abs(i - 2.5) * 0.07, -0.1, 0.14, 0.42, 0.14, -0.3, 0, (2.5 - i) * 0.26); k.add(root, SPH, n, 0, 0.36, 0.2, 0.38, 0.15, 0.24); k.eyes(root, w, 0.15, 0.36, 0.45, 0.12); outline(root);
  return { root, dispose: free(root, k.mats) };
}
