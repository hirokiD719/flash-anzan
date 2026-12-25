// 勝利エモート。f(p, t, i) は立ち姿の点 p を動かし、{ y: 高さ, yaw, pitch, roll: 体ごとの回転 } を返す
// 点の番号：11/12 肩  13/14 ひじ  15/16 手  23/24 腰  25/26 ひざ  27/28 足（奇数が画面の右）
import * as THREE from './vendor/three.module.min.js';
import { calm } from './state.js';

const S2 = [1, -1], PI = Math.PI, sin = Math.sin, abs = Math.abs, cos = Math.cos;
const arm = (p, d, ex, ey, ez, hx, hy, hz) => { const i = d > 0 ? 0 : 1; p[13 + i].set(d * ex, ey, ez); p[15 + i].set(d * hx, hy, hz); };
const leg = (p, d, kx, ky, kz, fx, fy, fz) => { const i = d > 0 ? 0 : 1; p[25 + i].set(d * kx, ky, kz); p[27 + i].set(d * fx, fy, fz); };
const head = (p, x, y, z) => { for (const i of [0, 7, 8]) { p[i].x += x; p[i].y += y; p[i].z += z; } };
const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const crossed = (p, b = 0) => { arm(p, 1, 0.34, -0.26 + b, 0.14, -0.1, -0.2 + b, 0.3); arm(p, -1, 0.34, -0.26 + b, 0.14, -0.12, -0.14 + b, 0.34); };
function hop(p, t, i) {               // とびはねる → 片手をつき上げる → 腰をふる
  const part = Math.floor(t / 2.4 + i) % 3, b = t * 7.5, s = sin(b), h = abs(sin(b / 2));
  if (part === 0) { for (const d of S2) { arm(p, d, 0.36, 0.2, 0.06, 0.34 + s * 0.05, 0.5, 0.1); const k = d > 0 ? 25 : 26; p[k].x += d * 0.05; p[k].y += h * 0.12; p[k].z += h * 0.12; p[k + 2].x += d * 0.05; p[k + 2].y += h * 0.06; } return { y: h * 0.24 }; }
  if (part === 1) { arm(p, 1, 0.3, 0.18 + s * 0.06, 0.1, 0.26, 0.5 + s * 0.12, 0.14); arm(p, -1, 0.36, -0.2, 0, 0.16, -0.42, 0.14); return { y: Math.max(0, s) * 0.08 }; }
  const w = s * 0.09; for (const k of [23, 24, 25, 26]) p[k].x += w; for (const k of [0, 7, 8, 11, 12]) p[k].x -= w * 0.4;
  p[13].set(0.4, -0.06 + s * 0.12, 0.1); p[15].set(0.52, 0.22 + s * 0.16, 0.12); p[14].set(-0.4, -0.06 - s * 0.12, 0.1); p[16].set(-0.52, 0.22 - s * 0.16, 0.12); return { y: 0 };
}
// r: 1=★ 2=★★ 3=★★★（0 は最初から使える）
export const EMOTES = {
  hop: { name: 'ぴょんダンス', r: 0, f: hop },
  guts: { name: 'ガッツポーズ', r: 1, f(p, t) { const k = ease((t % 1.6) * 5) * (1 - ease((t % 1.6 - 1.1) * 3)); for (const d of S2) { arm(p, d, 0.36, 0.1 - k * 0.24, 0.16, 0.26, 0.44 - k * 0.42, 0.26); leg(p, d, 0.17 + k * 0.05, -0.93, 0.06 + k * 0.12, 0.2, -1.38, 0); } head(p, 0, -k * 0.05, k * 0.05); return { y: -k * 0.05 }; } },
  banzai: { name: 'バンザイ', r: 1, f(p, t) { const h = abs(sin(t * 5)); for (const d of S2) arm(p, d, 0.34 - h * 0.04, -0.12 + h * 0.4, 0.1, 0.36 - h * 0.1, -0.2 + h * 0.82, 0.14); return { y: h * 0.16 }; } },
  wave: { name: '大きく手ふり', r: 1, f(p, t) { const s = sin(t * 7); arm(p, 1, 0.34 + s * 0.05, 0.22, 0.08, 0.34 + s * 0.24, 0.54, 0.1); arm(p, -1, 0.36, -0.2, 0, 0.18, -0.42, 0.12); return { y: 0, roll: s * 0.06 }; } },
  march: { name: '元気に行進', r: 1, f(p, t) { const s = sin(t * 7); for (const d of S2) { const u = Math.max(0, s * d); leg(p, d, 0.13, -0.93 + u * 0.24, u * 0.36, 0.13, -1.38 + u * 0.34, u * 0.16); arm(p, d, 0.34, -0.24, -s * d * 0.18, 0.28, -0.3 + Math.max(0, -s * d) * 0.42, -s * d * 0.34 + 0.06); } return { y: abs(cos(t * 7)) * 0.05, yaw: sin(t * 1.75) * 0.3 }; } },
  robot: { name: 'ロボットダンス', r: 2, f(p, t) {
    const n = Math.floor(t * 2.6), k = ease((t * 2.6 % 1) * 3.2), A = [[1, -1, 0], [-1, 1, 0.5], [0, 1, 0], [1, 0, -0.5], [1, 1, 0], [-1, -1, 0.35]], a = A[n % 6], b = A[(n + 5) % 6], m = j => b[j] + (a[j] - b[j]) * k;
    S2.forEach((d, j) => { const v = m(j); arm(p, d, 0.42, -0.04 + (v === 0 ? 0 : 0), 0.04, 0.44, v * 0.32 - 0.02, 0.04 + (1 - abs(v)) * 0.32); }); for (const q of [23, 24]) p[q].x += m(2) * 0.08; return { y: 0, yaw: m(2) * 0.9 }; } },
  guitar: { name: 'エアギター', r: 2, f(p, t) { const s = sin(t * 16), h = Math.max(0, sin(t * 8)); arm(p, 1, 0.42, -0.14, 0.18, 0.56, 0.06, 0.3); arm(p, -1, 0.38, -0.26, 0.1, 0.06, -0.4 + s * 0.1, 0.3); for (const d of S2) leg(p, d, 0.24, -0.92, 0.1, 0.32, -1.36, 0); head(p, 0, -h * 0.1, h * 0.14); return { y: -0.04, yaw: -0.3 + sin(t * 2) * 0.2, roll: -0.08 }; } },
  spin: { name: 'くるくるスピン', r: 2, f(p, t) { const c = t % 2.4, k = ease(c / 1.5), g = ease((c - 1.5) * 5); for (const d of S2) arm(p, d, 0.38, 0.04 + (d > 0 ? g * 0.18 : 0), 0.04, 0.62 - g * 0.3, 0.08 + (d > 0 ? g * 0.44 : -g * 0.5), 0.06); leg(p, -1, 0.14, -0.9 + (1 - g) * 0.14, (1 - g) * 0.18, 0.06, -1.36 + (1 - g) * 0.34, -(1 - g) * 0.05); return { y: 0.02, yaw: k * PI * 6 }; } },
  kick: { name: 'コサックダンス', r: 2, f(p, t) { const s = sin(t * 9), h = abs(cos(t * 9)); crossed(p); for (const d of S2) { const u = ease(s * d * 1.6); leg(p, d, 0.2, -0.66 + u * 0.06, 0.34, 0.16 + u * 0.08, -1.0 + u * 0.24, 0.04 + u * 0.7); } return { y: -0.38 + h * 0.06 }; } },
  proud: { name: 'ドヤ仁王立ち', r: 2, f(p, t) { const b = sin(t * 2.4) * 0.02, n = Math.max(0, sin(t * 1.6)) ** 8; crossed(p, b); for (const d of S2) leg(p, d, 0.22, -0.94, 0.03, 0.3, -1.37, 0); head(p, 0, b - n * 0.07, -0.05 + n * 0.16); return { y: -0.02, pitch: -0.08 }; } },
  flip: { name: 'バク宙', r: 3, f(p, t) {
    const c = t % 1.9, down = ease(c / 0.3) * (1 - ease((c - 0.3) / 0.12)) + ease((c - 1.0) / 0.12) * (1 - ease((c - 1.15) / 0.3)), a = Math.max(0, Math.min(1, (c - 0.38) / 0.66)), tuck = sin(a * PI), g = ease((c - 1.35) * 4);
    for (const d of S2) { leg(p, d, 0.15, -0.93 + down * 0.12 + tuck * 0.34, down * 0.26 + tuck * 0.4, 0.15, -1.38 + down * 0.3 + tuck * 0.42, tuck * 0.12); arm(p, d, 0.36, 0.1 - down * 0.3 + g * 0.1, 0.06, 0.34 + g * 0.1, 0.42 - down * 0.8 - tuck * 0.5 + g * 0.08, 0.1 + tuck * 0.2); }
    return { y: sin(a * PI) * 0.95 - down * 0.3, pitch: -a * PI * 2 }; } },
  break: { name: 'ヘッドスピン', r: 3, f(p, t) { const s = sin(t * 5); for (const d of S2) { arm(p, d, 0.42, 0.3, 0.1, 0.34, 0.66, 0.2); leg(p, d, 0.42 + s * 0.06, -0.86, d * 0.18, 0.62 + s * 0.12, -1.12, d * 0.34); } return { y: 0.42, roll: PI, yaw: t * 7 }; } },
  float: { name: 'さとりの浮遊', r: 3, f(p, t) { for (const d of S2) { leg(p, d, 0.36, -0.68, 0.22, -0.1, -0.74, 0.34 + (d > 0 ? 0.08 : 0)); arm(p, d, 0.36, -0.28, 0.08, 0.36, -0.52, 0.28); } return { y: 0.02 + sin(t * 1.9) * 0.1, yaw: sin(t * 0.8) * 0.5 }; } },
};
const Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3();
// 立ち姿 p に、エモートをかける。up は、頭の向きのもとになる「上」
export function act(id, p, t, i, up) {
  const e = Object.hasOwn(EMOTES, id) ? EMOTES[id] : EMOTES.hop, r = e.f(p, calm ? t * 0.3 : t, i);
  up.set(0, 1, 0); let turned = false;
  if (r.yaw || r.pitch || r.roll) { turned = true; Q.setFromEuler(E.set(calm ? 0 : r.pitch || 0, calm ? 0 : r.yaw || 0, r.roll || 0, 'YXZ')); V.set(0, -0.6, 0); for (const v of p) if (v) v.sub(V).applyQuaternion(Q).add(V); up.applyQuaternion(Q); }
  for (const v of p) if (v) v.y += r.y; return turned ? Q : null;
}
