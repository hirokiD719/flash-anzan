// 着ぐるみ。カメラに映った人の体の動きに合わせて、3Dのキャラを上に重ねる
import * as THREE from './vendor/three.module.min.js';
import { kit, outline, NAVY, SPH, BOX, CYL, CONE, LIMB, STAR, BOLT, torus, taper } from './toon.js';
import { S } from './state.js';
import { figureReady, loadFigure, makeFigure } from './figure.js';
import { scene, camera } from './view.js';

export { COSTUMES, PLAIN } from './suits.js';
const FAR = 3.6;                        // 重ねる距離(m)。遮蔽物より奥に置いて、かくれている間は見えないようにする
const WIDE = 1.14;                       // 服がはみ出さないよう、手足を少し太くする
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---- 顔の絵 ----------------------------------------------------------
const faceGeo = new THREE.SphereGeometry(1, 24, 18, Math.PI / 2 - 0.85, 1.7, Math.PI / 2 - 0.72, 1.44);
function faceTex({ iris, mouth = 'smirk', mark = '', brow = '#1b2033', cute = false, eyes = true }) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 256;
  const path = (f, fill, stroke, w) => { x.beginPath(); f(); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.stroke(); } };
  if (mark === 'stripe') { x.save(); x.globalAlpha = 0.95; for (const s of [-1, 1]) path(() => { x.moveTo(128 + s * 98, 150); x.lineTo(128 + s * 52, 168); x.moveTo(128 + s * 98, 170); x.lineTo(128 + s * 60, 184); }, null, iris, 9); x.restore(); }
  if (eyes) for (const s of [-1, 1]) {
    x.save(); x.translate(128 + s * 50, 122); x.scale(s, 1);      // 外側が右
    const lid = () => { x.moveTo(-31, 6); x.quadraticCurveTo(-8, -30, 36, -20); x.quadraticCurveTo(36, 14, 14, 25); x.quadraticCurveTo(-16, 30, -31, 6); };
    path(lid, '#fff'); x.save(); x.beginPath(); lid(); x.clip();
    path(() => x.ellipse(3, 2, 18, 25, 0, 0, 7), iris); path(() => x.ellipse(3, 2, 18, 25, 0, Math.PI, 0), 'rgb(10 14 30/.35)'); path(() => x.ellipse(3, 4, 8, 14, 0, 0, 7), '#0d1119'); path(() => x.arc(11 * s, -8, 6, 0, 7), '#fff'); path(() => x.arc(-5 * s, 13, 3, 0, 7), '#fff'); x.restore();
    path(() => { x.moveTo(-34, 8); x.quadraticCurveTo(-8, -33, 38, -23); }, null, '#0d1119', cute ? 9 : 11); path(() => { x.moveTo(34, -24); x.lineTo(47, -34); }, null, '#0d1119', 8); if (cute) path(() => { x.moveTo(37, -14); x.lineTo(50, -18); }, null, '#0d1119', 6);
    path(() => { x.moveTo(-26, cute ? -40 : -31); x.lineTo(33, cute ? -52 : -50); }, null, brow, cute ? 8 : 12); x.restore();
  }
  const m = { smirk: () => path(() => { x.moveTo(104, 192); x.quadraticCurveTo(134, 206, 158, 184); }, null, '#0d1119', 8), grin: () => { path(() => { x.moveTo(98, 182); x.quadraticCurveTo(130, 192, 162, 176); x.quadraticCurveTo(154, 214, 124, 212); x.quadraticCurveTo(104, 208, 98, 182); }, '#6b1022', '#0d1119', 6); path(() => { x.moveTo(104, 187); x.quadraticCurveTo(130, 194, 156, 183); x.lineTo(150, 194); x.quadraticCurveTo(128, 202, 109, 196); }, '#fff'); }, cool: () => path(() => { x.moveTo(110, 194); x.lineTo(148, 190); }, null, '#0d1119', 8), none() {} }; m[mouth]();
  if (mark === 'tape') { x.save(); x.translate(184, 172); x.rotate(-0.35); x.fillStyle = '#f6f7fb'; x.fillRect(-23, -8, 46, 16); x.fillStyle = iris; x.fillRect(-7, -8, 14, 16); x.restore(); }
  if (mark === 'star') path(() => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 9 : 21; x.lineTo(72 + Math.cos(a) * r, 176 + Math.sin(a) * r); } x.closePath(); }, iris);
  if (mark === 'led') { x.shadowColor = iris; x.shadowBlur = 16; for (const s of [-1, 1]) path(() => { x.moveTo(128 + s * 24, 128); x.lineTo(128 + s * 82, 96); x.lineTo(128 + s * 74, 134); x.closePath(); }, iris); path(() => { x.moveTo(66, 180); for (let i = 0; i < 9; i++) x.lineTo(66 + i * 15.5, 180 + (i % 2 ? 16 : 0)); }, null, iris, 9); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// ---- 形 ------------------------------------------------------------
// 大きさは身長170cmくらいの人が基準。頭と胴の原点は頭の中心と胸の下、正面は +Z
export const makeCostume = (id, color) => figureReady(id) ? makeFigure(id, color) : makeOldCostume(id, color);
// 読みこめるまでの簡単な形。あとから増えた衣装は、近い形で代用する
const figs = { frog: 'phantom', shark: 'phantom', rabbit: 'phantom', dino: 'phantom', astro: 'rider', knight: 'rider', tele: 'rider', cat: 'beat', angel: 'beat', witch: 'beat', paint: 'beat', west: 'cap', hoops: 'cap', disco: 'cap', devil: 'punk', oni: 'ninja', pirate: 'spark', chef: 'spark', diver: 'spark', royal: 'spark' };
function makeOldCostume(id, color) {
  const root = new THREE.Group(), head = new THREE.Group(), body = new THREE.Group(), K = kit(), { M, L, add, two, mats, group } = K; let tex = null;
  const hot = M(color), navy = M(NAVY), white = M(0xf6f7fb), steel = M(0xb9c4d2), gold = M(0xffcf33), neon = L(0x72f5ff), ink = '#' + new THREE.Color(color).getHexString();
  const face = (skin, o) => { const s = M(skin); add(head, SPH, s, 0, 0, 0, 0.255, 0.265, 0.245); add(head, SPH, s, 0, -0.21, -0.02, 0.1, 0.12, 0.1); two(k => add(head, SPH, s, 0.25 * k, -0.02, -0.01, 0.045, 0.06, 0.035)); tex = faceTex({ iris: ink, ...o }); const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }); mats.push(m); add(head, faceGeo, m, 0, 0, 0, 0.262, 0.272, 0.252).renderOrder = 2; return s; };
  const lock = (m, x, y, z, w, h, rz = 0, rx = 0) => add(head, SPH, m, x, y, z, w, h, w * 0.72, rx, 0, rz);        // 髪の房
  const spikeHair = (m, x, y, z, w, h, rz = 0, rx = 0) => add(head, CONE, m, x, y, z, w, h, w * 0.7, rx, 0, rz);
  // 上着: 前を開けて着る。inner は中のシャツ
  const jacket = (m, inner, trim) => { add(body, taper(0.285, 0.25), m, 0, 0.0, 0, 1, 0.64, 0.8); add(body, SPH, m, 0, 0.27, 0, 0.27, 0.13, 0.19); if (inner) { add(body, BOX, inner, 0, 0.02, 0.192, 0.17, 0.6, 0.06, 0.04); two(k => add(body, BOX, trim, 0.095 * k, 0.02, 0.206, 0.022, 0.6, 0.05, 0.04)); } add(body, torus(0.14), trim, 0, -0.29, 0, 0.255, 0.205, 0.32, Math.PI / 2); };
  const hoodDown = m => { add(body, torus(0.34), m, 0, 0.34, -0.03, 0.18, 0.16, 0.19, Math.PI / 2 - 0.3); add(body, SPH, m, 0, 0.27, -0.2, 0.19, 0.14, 0.11); };
  const sneaker = (a, b, c) => { const g = new THREE.Group(); add(g, SPH, b, 0, -0.045, 0.045, 0.115, 0.05, 0.21); add(g, SPH, a, 0, 0.0, 0.04, 0.105, 0.085, 0.18); add(g, CYL, a, 0, 0.075, -0.045, 0.098, 0.12, 0.105); add(g, torus(0.2), c, 0, 0.13, -0.045, 0.092, 0.095, 0.1, Math.PI / 2); add(g, SPH, b, 0, -0.02, 0.2, 0.08, 0.045, 0.06); for (let i = 0; i < 2; i++) add(g, BOX, b, 0, 0.075 - i * 0.022, 0.07 + i * 0.05, 0.11, 0.018, 0.025, 0.4); two(k => add(g, BOLT, c, 0.107 * k, 0.01, 0.0, 0.055, 0.055, 0.055, 0, k * Math.PI / 2).material.side = THREE.DoubleSide); return g; };
  const glove = (a, b) => { const g = new THREE.Group(); add(g, SPH, a, 0, 0.015, 0, 0.085, 0.1, 0.075); add(g, CYL, b, 0, -0.075, 0, 0.085, 0.05, 0.085); add(g, SPH, a, 0.06, 0.03, 0.045, 0.035, 0.06, 0.035); return g; };
  const phones = (m, pad) => { add(head, torus(0.1, Math.PI), m, 0, 0.0, 0, 0.3, 0.345, 0.38); two(k => { add(head, CYL, m, 0.3 * k, -0.01, 0, 0.115, 0.09, 0.115, 0, 0, Math.PI / 2); add(head, CYL, pad, 0.35 * k, -0.01, 0, 0.075, 0.03, 0.075, 0, 0, Math.PI / 2); }); };
  let arm = [0.095, navy], fore = [0.09, navy], thigh = [0.125, navy], shin = [0.105, navy], hands = () => glove(white, hot), feet = () => sneaker(white, white, hot), cuff = hot;
  ({
    // 逆立つインクの髪とゴーグル
    spark() {
      face(0xf7c9a4, { mark: 'tape', mouth: 'grin' }); add(head, SPH, hot, 0, 0.075, -0.045, 0.285, 0.255, 0.265);
      for (const [x, y, z, w, h, rz, rx] of [[0, 0.36, 0.02, 0.12, 0.34, -0.1, 0.12], [-0.13, 0.32, 0.03, 0.11, 0.3, 0.45, 0.1], [0.14, 0.32, 0.02, 0.11, 0.32, -0.5, 0.1], [-0.25, 0.19, -0.03, 0.1, 0.28, 0.95, 0], [0.26, 0.19, -0.03, 0.1, 0.28, -0.95, 0], [0, 0.32, -0.17, 0.14, 0.34, 0, -0.6], [-0.18, 0.2, -0.2, 0.12, 0.3, 0.7, -0.8], [0.18, 0.2, -0.2, 0.12, 0.3, -0.7, -0.8]]) spikeHair(hot, x, y, z, w, h, rz, rx);
      for (const [x, r] of [[-0.14, 0.35], [0.04, -0.2], [0.17, -0.5]]) spikeHair(hot, x, 0.155, 0.21, 0.07, 0.17, Math.PI + r, 0.25);
      add(head, torus(0.1), navy, 0, 0.15, -0.02, 0.27, 0.27, 0.3, Math.PI / 2 - 0.12); two(k => { add(head, CYL, navy, 0.1 * k, 0.215, 0.235, 0.09, 0.08, 0.075, Math.PI / 2 - 0.35, 0, 0); add(head, CYL, neon, 0.1 * k, 0.228, 0.272, 0.068, 0.02, 0.055, Math.PI / 2 - 0.35); });
      jacket(navy, white, hot); hoodDown(hot); add(body, BOLT, hot, 0, 0.06, 0.245, 0.07); shin = [0.1, navy];
    },
    // 大きなヘッドホンとボブの髪
    beat() {
      face(0xffd9bd, { cute: true, mouth: 'smirk', mark: 'star' }); add(head, SPH, hot, 0, 0.06, -0.05, 0.29, 0.27, 0.26); two(k => { lock(hot, 0.235 * k, -0.08, 0.05, 0.075, 0.21, 0.1 * k); lock(hot, 0.2 * k, -0.12, -0.1, 0.11, 0.2); }); lock(hot, 0, -0.1, -0.17, 0.2, 0.2);
      for (const [x, r] of [[-0.15, 0.5], [-0.05, 0.25], [0.07, -0.1], [0.17, -0.5]]) lock(hot, x, 0.165, 0.2, 0.065, 0.095, r); add(head, SPH, white, -0.1, 0.27, 0.12, 0.06, 0.02, 0.03, 0.6, 0, 0.3); phones(white, neon);
      const h = M(0xf6f7fb); jacket(h, null, hot); hoodDown(hot); add(body, BOLT, hot, 0, 0.05, 0.232, 0.13); add(body, BOX, h, 0, -0.16, 0.21, 0.3, 0.16, 0.08); two(k => add(body, CYL, navy, 0.06 * k, 0.17, 0.225, 0.009, 0.16, 0.009)); arm = [0.11, h]; fore = [0.11, h]; shin = [0.085, navy]; thigh = [0.105, navy]; hands = () => glove(navy, hot); feet = () => sneaker(hot, white, navy);
    },
    // うしろ向きのキャップとサングラス
    cap() {
      face(0xa9704a, { eyes: false, mouth: 'grin' }); const h = M(0x23201f); add(head, SPH, h, 0, 0.02, -0.05, 0.27, 0.22, 0.24); add(head, SPH, hot, 0, 0.1, -0.01, 0.285, 0.225, 0.275); add(head, torus(0.12), navy, 0, 0.1, -0.01, 0.275, 0.27, 0.35, Math.PI / 2); add(head, SPH, hot, 0, 0.07, -0.3, 0.19, 0.03, 0.17, 0.25); add(head, SPH, navy, 0, 0.325, -0.01, 0.03); add(head, STAR, white, 0, 0.2, 0.243, 0.06, 0.06, 0.06, -0.55);
      two(k => { add(head, SPH, navy, 0.105 * k, 0.015, 0.2, 0.1, 0.068, 0.07, 0, 0.35 * k); add(head, SPH, neon, 0.12 * k, 0.035, 0.255, 0.035, 0.012, 0.02, 0, 0.3 * k, 0.4); add(head, BOX, navy, 0.225 * k, 0.03, 0.1, 0.02, 0.025, 0.2); }); add(head, BOX, navy, 0, 0.03, 0.26, 0.08, 0.02, 0.02);
      jacket(hot, navy, white); add(body, torus(0.12), gold, 0, 0.2, 0.17, 0.11, 0.13, 0.14, 0.25); add(body, STAR, gold, 0, 0.05, 0.26, 0.06); arm = [0.1, white]; fore = [0.098, white]; const p = M(0x3c4668); thigh = [0.14, p]; shin = [0.13, p]; hands = () => glove(navy, gold); feet = () => sneaker(navy, white, hot);
    },
    // 光るバイザーとツインテール
    cyber() {
      face(0xffe0c9, { cute: true, eyes: false, mouth: 'smirk' }); add(head, SPH, hot, 0, 0.06, -0.045, 0.288, 0.268, 0.262); for (const [x, r] of [[-0.17, 0.6], [-0.06, 0.2], [0.06, -0.2], [0.17, -0.6]]) lock(hot, x, 0.165, 0.2, 0.06, 0.085, r);
      two(k => { add(head, torus(0.35), neon, 0.27 * k, 0.17, -0.08, 0.06, 0.06, 0.1, 0, 0.9 * k); lock(hot, 0.36 * k, 0.13, -0.1, 0.1, 0.14, 0.7 * k); lock(hot, 0.42 * k, -0.06, -0.1, 0.1, 0.21, 0.12 * k); lock(hot, 0.42 * k, -0.27, -0.09, 0.07, 0.18, -0.16 * k); lock(hot, 0.2 * k, -0.06, 0.08, 0.045, 0.16); });
      add(head, SPH, navy, 0, 0.012, 0.07, 0.262, 0.088, 0.225); add(head, SPH, neon, 0, 0.014, 0.09, 0.225, 0.045, 0.215);
      const j = M(0x2b3350); jacket(j, white, neon); add(body, torus(0.3), j, 0, 0.33, 0, 0.16, 0.14, 0.2, Math.PI / 2); two(k => add(body, BOX, neon, 0.17 * k, 0.05, 0.205, 0.02, 0.3, 0.02, 0, 0.35 * k, 0.12 * k)); arm = [0.095, white]; fore = [0.105, j]; thigh = [0.1, navy]; shin = [0.115, white]; cuff = neon; hands = () => glove(navy, neon); feet = () => sneaker(navy, neon, hot);
    },
    // インクのモヒカンと革ジャン
    punk() {
      face(0xf0bd98, { mouth: 'grin', mark: 'stripe' }); const h = M(0x2a2433); add(head, SPH, h, 0, 0.045, -0.035, 0.265, 0.24, 0.25); for (let i = 0; i < 6; i++) { const a = 0.75 - i * 0.46; spikeHair(hot, 0, 0.05 + Math.cos(a) * 0.34, Math.sin(a) * 0.32, 0.1, 0.3, 0, a).scale.x = 0.055; }
      two(k => { add(head, torus(0.3), gold, 0.275 * k, -0.07, 0.0, 0.026, 0.032, 0.03, 0, Math.PI / 2); add(head, BOX, h, 0.225 * k, -0.02, 0.07, 0.05, 0.16, 0.05); }); add(body, torus(0.2), navy, 0, 0.36, 0, 0.115, 0.115, 0.15, Math.PI / 2); for (let i = 0; i < 7; i++) { const a = -1.3 + i * 0.43; add(body, CONE, steel, Math.sin(a) * 0.135, 0.36, Math.cos(a) * 0.135, 0.02, 0.05, 0.02, Math.PI / 2, 0, -a); }
      const l = M(0x20222e); jacket(l, hot, steel); two(k => { add(body, BOX, l, 0.13 * k, 0.24, 0.2, 0.13, 0.13, 0.05, 0, 0, 0.6 * k); for (let i = 0; i < 3; i++) add(body, CONE, steel, (0.17 + i * 0.045) * k, 0.37 - i * 0.03, 0, 0.022, 0.06, 0.022, 0, 0, -0.5 * k); }); add(body, STAR, white, -0.17, 0.08, 0.215, 0.05, 0.05, 0.05, 0, -0.4); arm = [0.1, l]; fore = [0.092, l]; const p = M(0x7b2f4f); thigh = [0.118, p]; shin = [0.1, p]; cuff = steel; hands = () => glove(l, steel); feet = () => sneaker(l, hot, white);
    },
    // フードと口あて、長いマフラー
    ninja() {
      face(0xf3c6a2, { mouth: 'none' }); const h = M(0x2a3150); add(head, SPH, h, 0, 0.045, -0.05, 0.295, 0.29, 0.268); add(head, torus(0.2), h, 0, 0.035, 0.1, 0.232, 0.235, 0.3, 0.05); add(head, SPH, h, 0, -0.125, 0.05, 0.235, 0.135, 0.215); add(head, BOLT, hot, 0.15, 0.2, 0.215, 0.06, 0.06, 0.06, -0.5, 0.5); spikeHair(hot, -0.07, 0.115, 0.24, 0.045, 0.13, Math.PI + 0.5, 0.2); spikeHair(hot, 0.06, 0.12, 0.24, 0.05, 0.15, Math.PI - 0.4, 0.2);
      jacket(h, navy, hot); add(body, torus(0.45), hot, 0, 0.345, 0, 0.17, 0.155, 0.2, Math.PI / 2); const s1 = group(body, 0.12, 0.34, -0.17); for (let i = 0; i < 5; i++) add(s1, SPH, hot, 0.1 + i * 0.12, 0.02 + Math.sin(i * 1.3) * 0.05, -0.05 - i * 0.05, 0.1, 0.075 - i * 0.004, 0.03, 0, 0.3, Math.sin(i * 1.3 + 1) * 0.3); two(k => add(body, BOX, hot, 0, 0.0, 0.235, 0.045, 0.66, 0.03, 0, 0, 0.62 * k)); add(body, CYL, steel, 0.02, 0.1, -0.27, 0.075, 0.52, 0.075, 0, 0, 0.6);
      arm = [0.092, h]; fore = [0.1, navy]; thigh = [0.135, h]; shin = [0.1, navy]; hands = () => glove(navy, steel); feet = () => sneaker(navy, navy, hot);
    },
    // フルフェイスのヘルメット
    rider() {
      add(head, SPH, white, 0, 0.02, -0.02, 0.3, 0.305, 0.3); add(head, SPH, white, 0, -0.14, 0.06, 0.235, 0.15, 0.225); add(head, SPH, hot, 0, -0.17, 0.13, 0.13, 0.07, 0.17); add(head, SPH, navy, 0, 0.035, 0.05, 0.27, 0.13, 0.262); add(head, SPH, neon, -0.02, 0.05, 0.075, 0.225, 0.045, 0.25); add(head, SPH, navy, 0, 0.0, 0.082, 0.24, 0.075, 0.245);
      for (const [x, w] of [[0, 0.5], [-0.1, 0.2], [0.1, 0.2]]) add(head, torus(0.1, Math.PI), hot, x, 0.03, -0.02, 0.295 - Math.abs(x) * 0.12, 0.292 - Math.abs(x) * 0.12, w, 0, Math.PI / 2); two(k => { add(head, CONE, hot, 0.17 * k, 0.29, -0.12, 0.05, 0.22, 0.09, -0.6, 0, -0.35 * k); add(head, CYL, hot, 0.29 * k, 0.03, -0.01, 0.06, 0.05, 0.06, 0, 0, Math.PI / 2); add(head, BOX, navy, 0.15 * k, -0.15, 0.225, 0.07, 0.03, 0.05, 0, 0.6 * k, 0.4 * k); });
      jacket(hot, white, navy); add(body, torus(0.35), navy, 0, 0.34, 0, 0.135, 0.13, 0.17, Math.PI / 2); add(body, BOLT, navy, 0, 0.1, 0.245, 0.09); two(k => { add(body, SPH, white, 0.245 * k, 0.27, 0, 0.11, 0.075, 0.12); add(body, BOX, white, 0.19 * k, 0.0, 0.18, 0.035, 0.5, 0.05, 0, 0.5 * k); }); arm = [0.1, hot]; fore = [0.1, white]; thigh = [0.128, navy]; shin = [0.122, hot]; cuff = navy; hands = () => glove(navy, white); feet = () => sneaker(hot, navy, white);
    },
    // 深いフードと光るマスク
    phantom() {
      const d = M(0x23263a); add(head, SPH, d, 0, 0.045, -0.05, 0.31, 0.315, 0.28); add(head, torus(0.2), hot, 0, 0.0, 0.1, 0.24, 0.27, 0.3, 0.04); add(head, SPH, L(0x07090f), 0, -0.01, 0.03, 0.235, 0.255, 0.215); tex = faceTex({ iris: ink, eyes: false, mouth: 'none', mark: 'led' }); const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }); mats.push(m); add(head, faceGeo, m, 0, -0.01, 0.035, 0.25, 0.265, 0.23).renderOrder = 2; two(k => { add(head, CONE, d, 0.17 * k, 0.33, -0.05, 0.095, 0.24, 0.08, 0, 0, -0.35 * k); add(head, CONE, hot, 0.17 * k, 0.32, -0.005, 0.055, 0.16, 0.04, 0, 0, -0.35 * k); });
      jacket(d, navy, hot); add(body, torus(0.4), d, 0, 0.33, 0, 0.18, 0.15, 0.2, Math.PI / 2); two(k => { add(body, SPH, steel, 0.26 * k, 0.25, 0, 0.1, 0.08, 0.13, 0, 0, -0.3 * k); add(body, BOX, neon, 0.17 * k, -0.02, 0.21, 0.018, 0.36, 0.02, 0, 0.35 * k); }); add(body, taper(0.3, 0.37), d, 0, -0.43, -0.03, 1, 0.3, 0.78); add(body, torus(0.05), hot, 0, -0.57, -0.03, 0.37, 0.285, 0.4, Math.PI / 2); add(body, BOLT, neon, 0, 0.1, 0.245, 0.08); arm = [0.1, d]; fore = [0.105, d]; thigh = [0.115, navy]; shin = [0.112, navy]; hands = () => glove(navy, neon); feet = () => sneaker(navy, hot, neon);
    },
  })[figs[id] || id]();
  const seg = ([r, m], a, b) => { const o = new THREE.Mesh(LIMB, m); o.userData = { r, a, b }; root.add(o); return o; };
  const bulb = ([r, m], a) => { const o = new THREE.Mesh(SPH, m); o.userData = { r, a }; root.add(o); return o; };
  const limbs = [], bulbs = [], ends = [];
  for (const s of [0, 1]) {                         // 体の点の番号: 肩11 ひじ13 手首15 腰23 ひざ25 足首27（右は+1）
    limbs.push(seg(arm, 11 + s, 13 + s), seg(fore, 13 + s, 15 + s), seg(thigh, 23 + s, 25 + s), seg(shin, 25 + s, 27 + s));
    bulbs.push(bulb([arm[0] * 1.1, arm[1]], 11 + s), bulb([Math.max(arm[0], fore[0]) * 1.02, fore[1]], 13 + s), bulb([Math.max(thigh[0], shin[0]) * 1.01, shin[1]], 25 + s), bulb([fore[0] * 1.06, cuff], 15 + s));
    for (const [f, a, from] of [[hands, 15 + s, 13 + s], [feet, 27 + s, 0]]) { const o = f(); o.userData = { a, from }; root.add(o); ends.push(o); }
  }
  root.add(head, body); outline(root);

  // ---- 体に合わせる ----
  const X = V3(), Y = V3(), Z = V3(), basis = new THREE.Matrix4(), t = V3(), q = new THREE.Quaternion(), UP = V3(0, 1, 0), blobs = [], chest = V3();
  const orient = (g, right, up) => { X.copy(right).normalize(); Z.crossVectors(X, up).normalize(); Y.crossVectors(Z, X); g.quaternion.setFromRotationMatrix(basis.makeBasis(X, Y, Z)); };
  return {
    id, color, root,
    // p: 33か所の位置（ワールド座標） k: 大きさ up: 画面の上向き flat: 0〜1 つぶれ具合
    pose(p, k, up, near, flat = 0) {
      const c = t.addVectors(p[23], p[24]).multiplyScalar(0.5).clone(), n = V3().addVectors(p[11], p[12]).multiplyScalar(0.5);
      const spine = V3().subVectors(n, c), sh = V3().subVectors(p[11], p[12]);
      chest.copy(c).lerp(n, 0.5); body.position.copy(chest); body.scale.set(k * 1.08, Math.max(k * 0.75, spine.length() / 0.52), k * 1.05); orient(body, sh, spine);
      const ear = V3().subVectors(p[7], p[8]); head.position.addVectors(p[7], p[8]).multiplyScalar(0.5).addScaledVector(up, 0.03 * k); head.scale.setScalar(k); orient(head, ear, up);
      for (const o of limbs) { const { r, a, b } = o.userData, d = t.subVectors(p[b], p[a]), l = d.length() || 0.01; o.position.copy(p[a]).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(UP, d.divideScalar(l)); o.scale.set(r * k * WIDE, l, r * k * WIDE); }
      for (const o of bulbs) { o.position.copy(p[o.userData.a]); o.scale.setScalar(o.userData.r * k * WIDE); }
      for (const o of ends) { const { a, from } = o.userData; o.position.copy(p[a]); if (from) { o.position.addScaledVector(t.subVectors(p[a], p[from]).normalize(), 0.075 * k); o.quaternion.setFromUnitVectors(UP, t); } else { o.quaternion.copy(body.quaternion); o.position.addScaledVector(up, -0.05 * k).addScaledVector(near, 0.06 * k); } o.scale.setScalar(k * WIDE); }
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
    dispose() { this.clean(); mats.forEach(m => m.dispose()); tex?.dispose(); },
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
  constructor(id, color) { this.suit = makeCostume(id, color); if (!figureReady(id)) loadFigure(id).then(() => { if (this.gone || !figureReady(id)) return; const v = this.suit.root.visible; scene.remove(this.suit.root); this.suit.dispose(); this.suit = makeCostume(id, color); this.suit.root.visible = v; scene.add(this.suit.root); }); this.p = null; this.k = 1; this.glow = 0; this.flat = 0; this.up = V3(0, 1, 0); this.near = V3(0, 0, 1); this.suit.root.visible = false; scene.add(this.suit.root); }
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
  drop() { this.gone = true; scene.remove(this.suit.root); this.suit.dispose(); }
}
// 今の向きと画角を覚えておく（検出には時間がかかるので、結果は撮ったときの向きに置く）
export const snapView = () => ({ q: camera.quaternion.clone(), fov: camera.fov, aspect: camera.aspect });
