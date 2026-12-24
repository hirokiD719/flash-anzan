// ダンジョンの4つのエリア。部屋を丸ごと作り、ARのときは空中にただよう物だけを見せる
import * as THREE from './vendor/three.module.min.js';
import { kit, outline, NAVY, SPH, BOX, CYL, CONE, STAR, BOLT, torus, taper, toon } from './toon.js';
import { backScene, scene, room } from './view.js';
import { S, rand } from './state.js';
import { loadPano, pano, keepOnly } from './pano.js';

const F = -1.6, C = 3.2, R = 7.5, PI = Math.PI;
// to: この部屋数まで  sky/ground/k: 明かりの色と強さ  air: ただよう物
export const AREAS = [
  { id: 'kids', to: 3, name: '子ども部屋', sky: 0xb9b6ff, ground: 0x3a3270, k: 1.55, air: ['star', '#ffe27a'] },
  { id: 'kitchen', to: 5, name: '台所', sky: 0xaadcd4, ground: 0x2c4450, k: 1.5, air: ['steam', '#dffcff'] },
  { id: 'bath', to: 8, name: 'おふろ場', sky: 0xb4cdfc, ground: 0x24407c, k: 1.5, air: ['bubble', '#bfeaff'] },
  { id: 'attic', to: 10, name: '屋根裏', sky: 0xdcaef0, ground: 0x452c60, k: 1.4, air: ['dust', '#ff9ad8'] },
];
// 部屋の絵を先に読みこんでおく。k: 明るさ
export const warm = floor => S.ar || loadPano(areaOf(floor).id);
let level = 1; export const dim = k => { level = k; pano(now)?.shade(k); };
export const areaOf = floor => AREAS.find(a => floor <= a.to) || AREAS[3];

// かべと床の模様
function pattern(w, h, rx, ry, draw) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t;
}
const tiles = (a, b, line, n = 4) => (x, w, h) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < h / s; j++) { x.fillStyle = (i * 7 + j * 5) % 11 === 0 ? b : a; x.fillRect(i * s, j * s, s, s); x.strokeStyle = line; x.lineWidth = 3; x.strokeRect(i * s, j * s, s, s); x.fillStyle = 'rgb(255 255 255/.18)'; x.fillRect(i * s + 6, j * s + 6, s * 0.35, 4); } };
const checker = (a, b) => (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; x.fillRect(0, 0, w / 2, h / 2); x.fillRect(w / 2, h / 2, w / 2, h / 2); };
const planks = (list, line) => (x, w, h) => list.forEach((c, i) => { const s = h / list.length; x.fillStyle = c; x.fillRect(0, i * s, w, s); x.fillStyle = line; x.fillRect(0, i * s, w, 3); x.fillRect((i * 97) % w, i * s, 3, s); x.globalAlpha = 0.35; for (let k = 0; k < 3; k++) x.fillRect((i * 61 + k * 83) % w, i * s + s * (0.3 + k * 0.2), w * 0.22, 2); x.globalAlpha = 1; });
const star = (x, cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, q = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.fill(); };

// wall(向き) は、手前が +Z・壁が z=-R の作業台を返す。0=正面 1=左 2=後ろ 3=右
const BUILD = {
  kids(k, wall, add) {
    const wood = k.M(0xd99a5b), white = k.M(0xf4f0ff), red = k.M(0xff5a6a), yel = k.M(0xffcf33), blue = k.M(0x4d8dff), mint = k.M(0x3fd9b0), n = k.M(NAVY), sky = k.L(0x141a4a), moon = k.L(0xfff0a8), lamp = k.L(0xffe08a), pink = k.M(0xff8fc0);
    const block = (g, m, x, y, z, s, r = 0) => { add(g, BOX, m, x, F + y + s / 2, z, s, s, s, 0, r); add(g, STAR, white, x + Math.sin(r) * (s / 2 + 0.01), F + y + s / 2, z + Math.cos(r) * (s / 2 + 0.01), s * 0.3, s * 0.3, s * 0.3, 0, r); };
    let g = wall(0);                          // 月の見える窓と、おもちゃの棚
    add(g, BOX, white, -1.7, 1, -R + 0.1, 3.4, 2.5, 0.14); add(g, BOX, sky, -1.7, 1, -R + 0.14, 3.1, 2.2, 0.12); add(g, SPH, moon, -1, 1.45, -R + 0.2, 0.48, 0.48, 0.04); add(g, SPH, sky, -0.8, 1.56, -R + 0.23, 0.42, 0.42, 0.04); for (const [x, y, s] of [[-2.8, 1.7, 0.1], [-2.2, 0.8, 0.07], [-2.5, 0.35, 0.09], [-0.5, 0.4, 0.07]]) add(g, STAR, moon, x, y, -R + 0.24, s);
    add(g, BOX, white, -1.7, 1, -R + 0.2, 0.1, 2.3, 0.1); k.two(s => add(g, BOX, red, -1.7 + s * 2.05, 1, -R + 0.3, 0.7, 2.9, 0.2)); add(g, BOX, n, -1.7, 2.45, -R + 0.32, 5, 0.1, 0.1);
    add(g, BOX, wood, 3.4, F + 0.7, -R + 0.4, 3, 1.4, 0.6); for (let i = 0; i < 6; i++) add(g, BOX, [blue, yel, red, mint, pink, white][i], 2.45 + (i % 3) * 0.95, F + 0.4 + Math.floor(i / 3) * 0.62, -R + 0.72, 0.82, 0.5, 0.06);
    add(g, SPH, wood, 2.7, F + 1.85, -R + 0.45, 0.42, 0.45, 0.38); add(g, SPH, wood, 2.7, F + 2.42, -R + 0.45, 0.33); k.two(s => add(g, SPH, wood, 2.7 + s * 0.26, F + 2.7, -R + 0.45, 0.13)); add(g, SPH, white, 2.7, F + 2.36, -R + 0.73, 0.15, 0.11, 0.1); k.two(s => add(g, SPH, n, 2.7 + s * 0.12, F + 2.5, -R + 0.75, 0.04)); add(g, BOX, red, 2.7, F + 2.1, -R + 0.74, 0.3, 0.12, 0.08);
    add(g, taper(0.05, 0.34), red, 4.2, F + 2.55, -R + 0.45, 1, 0.5, 1); add(g, CYL, white, 4.2, F + 1.9, -R + 0.45, 0.3, 0.9, 0.3); add(g, SPH, blue, 4.2, F + 2.05, -R + 0.72, 0.13, 0.13, 0.05); k.two(s => add(g, BOX, red, 4.2 + s * 0.35, F + 1.6, -R + 0.45, 0.18, 0.42, 0.1));
    block(g, blue, -5.2, 0, -R + 1.2, 0.6, 0.3); block(g, yel, -4.5, 0, -R + 1, 0.6, -0.2); block(g, red, -4.85, 0.6, -R + 1.1, 0.6, 0.5); block(g, mint, 1, 0, -R + 1.1, 0.5, 0.4);
    g = wall(1);                              // 2段ベッド
    for (const y of [0.6, 2.2]) { add(g, BOX, wood, 0, F + y, -R + 1, 4.4, 0.24, 1.7); add(g, BOX, y > 1 ? pink : blue, 0.4, F + y + 0.24, -R + 1, 3.4, 0.3, 1.66); add(g, SPH, white, -1.7, F + y + 0.34, -R + 1, 0.42, 0.18, 0.5); } for (const x of [-2.2, 2.2]) for (const z of [0.2, 1.8]) add(g, BOX, wood, x, F + 1.6, -R + z, 0.16, 3.2, 0.16); for (let i = 0; i < 5; i++) add(g, BOX, yel, 2.9, F + 0.4 + i * 0.5, -R + 1.75, 0.7, 0.09, 0.09); k.two(s => add(g, BOX, yel, 2.9 + s * 0.35, F + 1.4, -R + 1.75, 0.09, 2.6, 0.09));
    block(g, red, -4, 0, -R + 1, 0.8, 0.5); add(g, SPH, yel, 5, F + 0.45, -R + 1, 0.45); add(g, torus(0.12), red, 5, F + 0.45, -R + 1, 0.42, 0.42, 0.42, 0.4, 0.5);
    g = wall(2);                              // ドアとポスター
    add(g, BOX, white, 0, F + 1.5, -R + 0.08, 1.7, 3.2, 0.12); add(g, BOX, blue, 0, F + 1.45, -R + 0.12, 1.4, 3, 0.12); add(g, SPH, yel, 0.5, F + 1.45, -R + 0.24, 0.09); add(g, STAR, yel, 0, F + 2.2, -R + 0.2, 0.35);
    for (const [x, m, q, r] of [[-3, red, BOLT, 0.1], [-4.8, mint, STAR, -0.08], [3.2, yel, BOLT, -0.1]]) { add(g, BOX, m, x, 0.9, -R + 0.1, 1.3, 1.7, 0.05, 0, 0, r); add(g, q, n, x, 0.95, -R + 0.15, 0.45, 0.45, 0.45, 0, 0, r); }
    add(g, taper(0.5, 0.4), mint, 5, F + 0.5, -R + 0.9, 1, 1, 1); k.two(s => add(g, SPH, s > 0 ? pink : yel, 5 + s * 0.2, F + 1.1, -R + 0.9, 0.28));
    g = wall(3);                              // 勉強机とドラム
    add(g, BOX, wood, -1.5, F + 1.3, -R + 0.8, 3, 0.14, 1.4); for (const x of [-2.9, -0.1]) add(g, BOX, wood, x, F + 0.65, -R + 0.8, 0.14, 1.3, 1.3); add(g, taper(0.15, 0.35), red, -2.4, F + 2, -R + 0.6, 1, 0.35, 1, 0.3); add(g, SPH, lamp, -2.4, F + 1.86, -R + 0.66, 0.2, 0.12, 0.2); add(g, CYL, n, -2.4, F + 1.65, -R + 0.5, 0.04, 0.6, 0.04); for (let i = 0; i < 5; i++) add(g, BOX, [red, blue, yel, mint, pink][i], -1.4 + i * 0.2, F + 1.72, -R + 0.4, 0.16, 0.66 + (i % 2) * 0.14, 0.45);
    add(g, CYL, red, 3, F + 0.7, -R + 1.2, 0.7, 0.8, 0.7, PI / 2); add(g, CYL, white, 3, F + 0.7, -R + 1.62, 0.64, 0.04, 0.64, PI / 2); add(g, BOLT, n, 3, F + 0.7, -R + 1.66, 0.35); k.two(s => { add(g, CYL, blue, 3 + s * 0.55, F + 1.6, -R + 1.1, 0.33, 0.36, 0.33, 0.25); add(g, CYL, yel, 3 + s * 1.3, F + 2.1, -R + 0.9, 0.5, 0.03, 0.5, 0.3, 0, s * 0.2); add(g, CYL, n, 3 + s * 1.3, F + 1.05, -R + 0.9, 0.03, 2.1, 0.03); });
    for (let w = 0; w < 4; w++) { g = wall(w); for (let i = 0; i < 9; i++) { const x = -6.4 + i * 1.6; add(g, CONE, [red, yel, mint, blue, pink][(i + w) % 5], x, C - 0.62 - Math.cos((i % 3 - 1) * 1.2) * 0.12, -R + 0.25, 0.32, 0.55, 0.03, PI); } add(g, BOX, n, 0, C - 0.36, -R + 0.24, 14.4, 0.04, 0.03); }
  },
  kitchen(k, wall, add) {
    const teal = k.M(0x1fa39a), top = k.M(0xf1ede2), steel = k.M(0xc3ced8), n = k.M(NAVY), fire = k.L(0x55c8ff), glow = k.L(0xffc861), red = k.M(0xff5a4a), yel = k.M(0xffcf33), wood = k.M(0xb87443), sky = k.L(0x12304a), moon = k.L(0xdffcff), green = k.M(0x4fc06a), white = k.M(0xf8faff);
    const unit = (g, x, w) => { add(g, BOX, teal, x, F + 0.62, -R + 0.75, w, 1.24, 1.4); add(g, BOX, n, x, F + 0.06, -R + 0.8, w, 0.14, 1.36); add(g, BOX, top, x, F + 1.3, -R + 0.78, w + 0.04, 0.14, 1.52); for (let i = 0; i < Math.round(w / 0.9); i++) { const q = x - w / 2 + 0.45 + i * 0.9; add(g, BOX, steel, q, F + 1, -R + 1.48, 0.42, 0.06, 0.06); } };
    const pan = (g, x, y, r, m) => { add(g, CYL, m, x, y, -R + 0.35, r, 0.1, r, PI / 2); add(g, CYL, n, x, y, -R + 0.41, r * 0.82, 0.03, r * 0.82, PI / 2); add(g, BOX, m, x, y + r + 0.22, -R + 0.33, 0.09, 0.5, 0.06); };
    let g = wall(0);                          // コンロと換気扇
    unit(g, 0, 9); k.two(s => { add(g, CYL, n, s * 0.75 - 0.2, F + 1.4, -R + 0.85, 0.5, 0.06, 0.5); add(g, torus(0.16), fire, s * 0.75 - 0.2, F + 1.47, -R + 0.85, 0.3, 0.3, 0.3, PI / 2); }); add(g, CYL, red, -0.95, F + 1.78, -R + 0.85, 0.5, 0.55, 0.5); add(g, CYL, steel, -0.95, F + 2.08, -R + 0.85, 0.53, 0.06, 0.53); add(g, SPH, n, -0.95, F + 2.18, -R + 0.85, 0.09); k.two(s => add(g, torus(0.3), n, -0.95 + s * 0.54, F + 1.85, -R + 0.85, 0.12));
    add(g, taper(0.7, 1.25, 4), steel, -0.2, 1.85, -R + 0.8, 1, 0.8, 0.75, 0, PI / 4); add(g, BOX, steel, -0.2, 2.75, -R + 0.6, 0.9, 1.1, 0.8); add(g, BOX, glow, -0.2, 1.42, -R + 0.9, 1.1, 0.05, 0.6);
    add(g, BOX, n, 3.2, 2.05, -R + 0.3, 2.9, 0.08, 0.1); pan(g, 2.2, 1.2, 0.42, n); pan(g, 3.2, 1.3, 0.34, red); pan(g, 4.1, 1.24, 0.38, steel);
    add(g, BOX, top, -3.3, 1.15, -R + 0.1, 2.5, 1.7, 0.12); add(g, BOX, sky, -3.3, 1.15, -R + 0.14, 2.24, 1.44, 0.12); add(g, SPH, moon, -2.7, 1.5, -R + 0.22, 0.26, 0.26, 0.03); add(g, BOX, top, -3.3, 1.15, -R + 0.2, 0.09, 1.5, 0.08);
    for (const [x, m] of [[3, green], [3.35, red], [3.7, yel]]) { add(g, CYL, m, x, F + 1.68, -R + 0.6, 0.12, 0.6, 0.12); add(g, CYL, n, x, F + 2.04, -R + 0.6, 0.07, 0.14, 0.07); }
    g = wall(1);                              // 冷蔵庫と食器棚
    add(g, BOX, white, -3, F + 1.75, -R + 0.8, 2, 3.5, 1.5); add(g, BOX, n, -3, F + 2.1, -R + 1.56, 1.96, 0.04, 0.02); k.two(s => add(g, BOX, steel, -3.7, F + 2.1 + s * 0.5, -R + 1.62, 0.09, 0.66, 0.1)); for (const [x, y, m] of [[-2.7, 3, red], [-2.3, 2.7, yel], [-2.6, 1.4, green]]) add(g, STAR, m, x, F + y, -R + 1.58, 0.14);
    add(g, BOX, wood, 2, F + 1.7, -R + 0.45, 4, 3.4, 0.8); for (let y = 0; y < 3; y++) { add(g, BOX, n, 2, F + 0.75 + y * 1.05, -R + 0.72, 3.7, 0.86, 0.3); for (let i = 0; i < 6; i++) add(g, CYL, [white, yel, teal][(i + y) % 3], 0.55 + i * 0.58, F + 0.72 + y * 1.05, -R + 0.88, 0.25, 0.05, 0.25, PI / 2 - 0.15); }
    g = wall(2); add(g, BOX, top, 0, F + 1.5, -R + 0.08, 1.7, 3.2, 0.12); add(g, BOX, red, 0, F + 1.45, -R + 0.12, 1.4, 3, 0.12); add(g, CYL, sky, 0, F + 2.2, -R + 0.2, 0.42, 0.04, 0.42, PI / 2); add(g, SPH, yel, 0.5, F + 1.3, -R + 0.24, 0.09); unit(g, -4.6, 3.6); unit(g, 4.6, 3.6);
    add(g, BOX, n, -4.4, F + 1.85, -R + 0.8, 1.5, 0.95, 1); add(g, BOX, glow, -4.6, F + 1.85, -R + 1.31, 0.9, 0.62, 0.03); add(g, BOX, steel, -3.86, F + 1.85, -R + 1.31, 0.3, 0.7, 0.03); k.two(s => add(g, SPH, s > 0 ? red : yel, 4.5 + s * 0.28, F + 1.62, -R + 0.9, 0.24)); add(g, taper(0.55, 0.35), wood, 4.5, F + 1.5, -R + 0.9, 1, 0.3, 1);
    g = wall(3);                              // 食卓とネオンの看板
    add(g, CYL, wood, 0, F + 1.25, -R + 1.7, 1.5, 0.12, 1.5); add(g, CYL, n, 0, F + 0.6, -R + 1.7, 0.12, 1.25, 0.12); k.two(s => { add(g, CYL, red, s * 2, F + 0.9, -R + 1.7, 0.42, 0.14, 0.42); add(g, CYL, steel, s * 2, F + 0.42, -R + 1.7, 0.06, 0.9, 0.06); }); add(g, CYL, white, 0.3, F + 1.36, -R + 1.8, 0.4, 0.05, 0.4); add(g, CONE, yel, 0.3, F + 1.5, -R + 1.8, 0.3, 0.26, 0.3);
    add(g, BOX, n, 0, 1.4, -R + 0.12, 3.4, 1.3, 0.1); add(g, torus(0.05), fire, -0.9, 1.4, -R + 0.22, 0.42); add(g, STAR, glow, -0.9, 1.4, -R + 0.2, 0.3); for (let i = 0; i < 3; i++) add(g, BOX, i % 2 ? glow : fire, 0.55, 1.72 - i * 0.32, -R + 0.2, 1.5 - i * 0.3, 0.09, 0.05);
  },
  bath(k, wall, add) {
    const white = k.M(0xf6fbff), teal = k.M(0x2fb8c8), n = k.M(NAVY), steel = k.M(0xc3d2de), water = k.M(0x55c8ff), foam = k.M(0xffffff), yel = k.M(0xffd21a), org = k.M(0xff8a2a), glass = k.M(0xa8e4ff), glow = k.L(0xe8fbff), pink = k.M(0xff8fc0), wood = k.M(0xc78a54);
    const duck = (g, x, y, z, s) => { add(g, SPH, yel, x, y, z, 0.3 * s, 0.22 * s, 0.36 * s); add(g, SPH, yel, x, y + 0.3 * s, z + 0.14 * s, 0.2 * s); add(g, SPH, org, x, y + 0.27 * s, z + 0.34 * s, 0.1 * s, 0.05 * s, 0.1 * s); add(g, BOX, n, x, y + 0.35 * s, z + 0.31 * s, 0.28 * s, 0.08 * s, 0.06 * s); };
    let g = wall(0);                          // 泡のたったバスタブ
    add(g, taper(1.35, 1.1, 24), white, -0.6, F + 0.75, -R + 1.7, 2, 1.25, 0.95); add(g, torus(0.06), white, -0.6, F + 1.38, -R + 1.7, 2.72, 1.3, 1.5, PI / 2); add(g, CYL, water, -0.6, F + 1.32, -R + 1.7, 2.55, 0.06, 1.18); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 0.3 + (i % 5) * 0.16; add(g, SPH, foam, -0.6 + Math.cos(a) * 2 * q, F + 1.45 + (i % 3) * 0.09, -R + 1.7 + Math.sin(a) * 0.85 * q, 0.28 + (i % 4) * 0.06); } duck(g, 0.7, F + 1.65, -R + 2, 1.25); k.two(s => add(g, SPH, steel, -0.6 + s * 1.7, F + 0.1, -R + 1.9, 0.2));
    add(g, CYL, steel, -3.6, F + 1.9, -R + 0.5, 0.06, 3.8, 0.06); add(g, CYL, steel, -3.1, 2.15, -R + 0.8, 0.05, 1.2, 0.05, 0.5, 0, PI / 2 - 0.2); add(g, taper(0.12, 0.42), steel, -2.6, 1.98, -R + 1.1, 1, 0.22, 1); for (let i = 0; i < 7; i++) add(g, CYL, glass, -2.85 + (i % 4) * 0.16, 1.45 - (i % 3) * 0.3, -R + 1 + (i % 2) * 0.2, 0.015, 0.5, 0.015);
    add(g, CYL, steel, 3.4, 0.9, -R + 0.12, 1.1, 0.08, 1.1, PI / 2); add(g, CYL, glow, 3.4, 0.9, -R + 0.17, 0.98, 0.04, 0.98, PI / 2); add(g, BOX, white, 3.4, F + 1.15, -R + 0.6, 2.2, 0.4, 1.1); add(g, SPH, teal, 3.4, F + 1.36, -R + 0.65, 0.6, 0.06, 0.38); add(g, BOX, steel, 3.4, F + 1.65, -R + 0.3, 0.1, 0.6, 0.1); add(g, BOX, steel, 3.4, F + 1.9, -R + 0.5, 0.1, 0.1, 0.5); add(g, CYL, white, 3.4, F + 0.5, -R + 0.5, 0.2, 1, 0.2); [pink, teal, yel].forEach((m, i) => add(g, CYL, m, 2.5 + i * 0.22, F + 1.6, -R + 0.5, 0.08, 0.45 + i * 0.08, 0.08));
    g = wall(1);                              // タオル棚
    for (let y = 0; y < 3; y++) { add(g, BOX, wood, 0, F + 0.6 + y * 0.95, -R + 0.5, 3.6, 0.1, 0.9); for (let i = 0; i < 5; i++) add(g, CYL, [pink, white, teal][(i + y) % 3], -1.35 + i * 0.68, F + 0.9 + y * 0.95, -R + 0.55, 0.27, 0.8, 0.27, PI / 2); } k.two(s => add(g, BOX, wood, s * 1.85, F + 1.5, -R + 0.5, 0.12, 3, 0.9)); add(g, taper(0.6, 0.48), wood, 4, F + 0.35, -R + 1.2, 1, 0.7, 1); add(g, CYL, water, 4, F + 0.68, -R + 1.2, 0.54, 0.04, 0.54); add(g, taper(0.6, 0.48), yel, -4, F + 0.3, -R + 1.1, 1, 0.6, 1, 0.15);
    g = wall(2); add(g, BOX, white, 0, F + 1.5, -R + 0.08, 2.2, 3.2, 0.12); add(g, BOX, glass, 0, F + 1.45, -R + 0.12, 1.9, 3, 0.12); add(g, BOX, white, 0, F + 1.45, -R + 0.2, 0.1, 3, 0.08); duck(g, -3.4, F + 1.1, -R + 1.3, 3); duck(g, 3.4, F + 0.6, -R + 1.2, 1.7); duck(g, 4.6, F + 0.45, -R + 1.4, 1.2);
    g = wall(3);                              // 富士山の絵
    add(g, BOX, teal, 0, 0.75, -R + 0.08, 6.4, 3, 0.1); add(g, SPH, k.L(0xffa04a), 1.9, 1.5, -R + 0.14, 0.42, 0.42, 0.03); add(g, CONE, k.M(0x3d62c8), -0.4, 0.55, -R + 0.17, 2.2, 2.5, 0.05); add(g, CONE, white, -0.4, 1.47, -R + 0.2, 0.62, 0.7, 0.05); for (let i = 0; i < 7; i++) add(g, SPH, white, -2.7 + i * 0.9, -0.62, -R + 0.18, 0.5, 0.26, 0.04); k.two(s => { add(g, CYL, steel, s * 1.8, F + 0.62, -R + 0.25, 0.1, 0.3, 0.1, PI / 2); add(g, taper(0.4, 0.3), yel, s * 1.8, F + 0.2, -R + 0.9, 1, 0.4, 1); });
    for (let w = 0; w < 4; w++) { g = wall(w); add(g, BOX, teal, 0, F + 0.12, -R + 0.08, 15, 0.24, 0.1); add(g, BOX, teal, 0, C - 0.5, -R + 0.08, 15, 0.14, 0.08); }
  },
  attic(k, wall, add) {
    const wood = k.M(0x9a6a44), dark = k.M(0x5a3a30), box = k.M(0xd0a06a), tape = k.M(0xf0d9a8), n = k.M(NAVY), gold = k.M(0xffc833), sky = k.L(0x241448), moon = k.L(0xffd8f4), ink = k.M(0xff4f9e), inkL = k.L(0xff8ac2), red = k.M(0xc8405a), white = k.M(0xf4ecff), teal = k.M(0x37b8b0);
    const carton = (g, x, y, z, s, r = 0) => { add(g, BOX, box, x, F + y + s * 0.4, z, s, s * 0.8, s, 0, r); add(g, BOX, tape, x, F + y + s * 0.4, z, s * 0.18, s * 0.82, s * 1.02, 0, r); };
    // 天じょうからたれるインク
    const drip = (g, x, w, l) => { for (let i = 0; i < 4; i++) add(g, SPH, ink, x + (i - 1.5) * w * 0.5, C - 0.1, -R + 0.5, w * 0.45, 0.35, 0.4); for (let i = 0; i < 3; i++) { const q = l * (0.5 + ((i * 3) % 4) * 0.16); add(g, SPH, ink, x + (i - 1) * w * 0.55, C - 0.2 - q / 2, -R + 0.45, w * 0.14, q / 2 + 0.2, 0.14); add(g, SPH, ink, x + (i - 1) * w * 0.55, C - 0.25 - q, -R + 0.45, w * 0.2); } };
    let g = wall(0);                          // 丸窓と大王の玉座
    add(g, torus(0.1), dark, 0, 1.35, -R + 0.15, 1.35, 1.35, 1); add(g, CYL, sky, 0, 1.35, -R + 0.1, 1.33, 0.06, 1.33, PI / 2); add(g, SPH, moon, 0.25, 1.5, -R + 0.18, 0.72, 0.72, 0.03); add(g, BOX, dark, 0, 1.35, -R + 0.2, 0.1, 2.6, 0.08); add(g, BOX, dark, 0, 1.35, -R + 0.2, 2.6, 0.1, 0.08);
    add(g, CYL, red, 0, F + 0.1, -R + 1.7, 1.9, 0.2, 1.5); add(g, BOX, gold, 0, F + 0.7, -R + 1, 1.5, 0.9, 1); add(g, BOX, red, 0, F + 1.2, -R + 1.05, 1.2, 0.14, 0.95); add(g, BOX, gold, 0, F + 1.9, -R + 0.6, 1.5, 1.8, 0.2); add(g, BOX, red, 0, F + 1.85, -R + 0.72, 1.15, 1.4, 0.1); k.two(s => { add(g, CONE, gold, s * 0.62, F + 3, -R + 0.6, 0.16, 0.5, 0.16); add(g, SPH, ink, s * 0.68, F + 1.35, -R + 1.2, 0.17); }); add(g, STAR, gold, 0, F + 2.2, -R + 0.8, 0.28);
    carton(g, -3.4, 0, -R + 1.2, 1.3, 0.2); carton(g, -4.9, 0, -R + 1.1, 1.5, -0.15); carton(g, -4.1, 1.1, -R + 1.1, 1, 0.4); carton(g, 3.6, 0, -R + 1.2, 1.4, -0.3); drip(g, -3, 1.4, 1.3); drip(g, 3.4, 1.7, 1.7);
    g = wall(1);                              // のっぽの古時計と、立てかけた鏡
    add(g, BOX, dark, -1.6, F + 1.7, -R + 0.5, 1.1, 3.4, 0.7); add(g, CYL, white, -1.6, F + 2.8, -R + 0.88, 0.4, 0.05, 0.4, PI / 2); add(g, BOX, n, -1.6, F + 2.92, -R + 0.93, 0.05, 0.26, 0.02); add(g, BOX, n, -1.5, F + 2.8, -R + 0.93, 0.2, 0.05, 0.02); add(g, BOX, n, -1.6, F + 1.4, -R + 0.86, 0.6, 1.6, 0.04); add(g, SPH, gold, -1.55, F + 0.95, -R + 0.92, 0.18, 0.18, 0.04); add(g, CONE, dark, -1.6, F + 3.6, -R + 0.5, 0.75, 0.5, 0.5);
    add(g, torus(0.12), gold, 1.8, F + 1.5, -R + 0.6, 0.85, 1.4, 0.8, -0.12); add(g, CYL, k.L(0x6a4a9a), 1.8, F + 1.5, -R + 0.58, 0.82, 0.03, 1.36, PI / 2 - 0.12); carton(g, 4.2, 0, -R + 1.2, 1.4, 0.3); drip(g, 0.6, 1.5, 1.2);
    g = wall(2); add(g, BOX, dark, 0, F + 1.4, -R + 0.1, 2, 2.9, 0.12); for (let i = 0; i < 4; i++) add(g, BOX, wood, -0.68 + i * 0.45, F + 1.4, -R + 0.16, 0.41, 2.7, 0.1); add(g, BOX, dark, 0, F + 1.4, -R + 0.24, 1.8, 0.2, 0.08, 0, 0, 0.5); carton(g, 3, 0, -R + 1.2, 1.5, 0.1); carton(g, 3.1, 1.2, -R + 1.2, 1.1, -0.3); carton(g, -3.4, 0, -R + 1.2, 1.3, -0.3); drip(g, -4.6, 1.4, 1.5);
    g = wall(3);                              // ギターとレコード、トランク
    add(g, SPH, red, -2.6, F + 0.75, -R + 0.8, 0.62, 0.7, 0.18); add(g, SPH, red, -2.6, F + 1.45, -R + 0.72, 0.46, 0.48, 0.17); add(g, CYL, n, -2.6, F + 1.15, -R + 0.95, 0.2, 0.05, 0.2, PI / 2); add(g, BOX, dark, -2.6, F + 2.5, -R + 0.55, 0.16, 1.9, 0.1, -0.12); add(g, BOX, n, -2.6, F + 3.5, -R + 0.42, 0.28, 0.4, 0.1);
    add(g, BOX, teal, 1, F + 0.55, -R + 1, 2.4, 1.1, 1.2); k.two(s => add(g, BOX, gold, 1 + s * 0.7, F + 0.55, -R + 1, 0.16, 1.14, 1.24)); add(g, CYL, n, 0.7, F + 1.7, -R + 1.1, 0.55, 0.03, 0.55, PI / 2 - 0.3); add(g, CYL, inkL, 0.7, F + 1.71, -R + 1.13, 0.18, 0.03, 0.18, PI / 2 - 0.3); carton(g, 4, 0, -R + 1.2, 1.5, -0.2); carton(g, 4.2, 1.2, -R + 1.1, 1, 0.3); drip(g, 2.6, 1.6, 1.5);
    for (let w = 0; w < 4; w++) { g = wall(w); for (const x of [-6.2, -2.2, 2.2, 6.2]) add(g, BOX, dark, x, (C + F) / 2, -R + 0.1, 0.28, C - F, 0.18); add(g, BOX, dark, 0, C - 0.12, -R + 0.2, 15, 0.26, 0.3); add(g, BOX, dark, 0, C - 0.15, -2.6, 15, 0.2, 0.24); }
  },
};
const SKIN = {          // かべ・床・天じょう
  kids: [pattern.bind(null, 256, 256, 5, 1.6, (x, w, h) => { x.fillStyle = '#6f78e0'; x.fillRect(0, 0, w, h); x.fillStyle = '#7f88ec'; x.fillRect(0, 0, w / 2, h); x.fillStyle = '#ffe08a'; star(x, 64, 70, 16); star(x, 196, 190, 11); x.fillStyle = '#a9b0ff'; star(x, 186, 60, 9); star(x, 58, 200, 8); }), pattern.bind(null, 256, 256, 4, 4, planks(['#e0a86c', '#d99a5b', '#e6b27a', '#d59458'], '#a86a3c')), 0x5058b8],
  kitchen: [pattern.bind(null, 256, 256, 6, 2, tiles('#e9f4ee', '#7fd8c8', '#a9c4c0')), pattern.bind(null, 256, 256, 7, 7, checker('#f2ead8', '#2f8f8a')), 0xbfd8d4],
  bath: [pattern.bind(null, 256, 256, 6, 2, tiles('#bfe6ff', '#ffffff', '#8cc0e8')), pattern.bind(null, 256, 256, 6, 6, tiles('#5fa8e0', '#8fd0f4', '#3f80c0', 5)), 0xd4ecff],
  attic: [pattern.bind(null, 256, 256, 4, 1.4, planks(['#8a5f7a', '#7c5470', '#946884', '#805876', '#8c6280'], '#553650')), pattern.bind(null, 256, 256, 3, 3, planks(['#9a6e52', '#8a6048', '#a4775a', '#906650'], '#5a3c30')), 0x5a3c58],
};
// 同じ色の部品を1つにまとめて、描く回数を減らす
function bake(root) {
  root.updateMatrixWorld(true); const by = new Map(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), out = new THREE.Group();
  root.traverse(o => { if (o.isMesh) by.set(o.material, [...(by.get(o.material) || []), o]); });
  for (const [mat, list] of by) {
    const pos = [], nor = [], idx = [];
    for (const o of list) {
      const p = o.geometry.attributes.position, q = o.geometry.attributes.normal, base = pos.length / 3; nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); }
      const ix = o.geometry.index; for (let i = 0; i < (ix ? ix.count : p.count); i++) idx.push(base + (ix ? ix.getX(i) : i));
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); out.add(new THREE.Mesh(g, mat));
  }
  outline(out); return out;
}
const made = {};
function build(id) {
  const k = kit(), raw = new THREE.Group(), walls = [0, 1, 2, 3].map(i => { const g = k.group(raw); g.rotation.y = i * PI / 2; return g; });
  BUILD[id](k, i => walls[i], k.add);
  const g = bake(raw), [w, f, top] = SKIN[id], wm = toon(0xffffff, { map: w() }), fm = toon(0xffffff, { map: f() }), wide = new THREE.PlaneGeometry(R * 2, C - F), flat = new THREE.PlaneGeometry(R * 2, R * 2);
  for (let i = 0; i < 4; i++) { const h = new THREE.Group(), m = new THREE.Mesh(wide, wm); h.rotation.y = i * PI / 2; m.position.set(0, (C + F) / 2, -R); h.add(m); g.add(h); }
  const fl = new THREE.Mesh(flat, fm), ce = new THREE.Mesh(flat, toon(top)); fl.rotation.x = -PI / 2; fl.position.y = F; ce.rotation.x = PI / 2; ce.position.y = C; g.add(fl, ce);
  return g;
}
// ---- ただよう物 ----
const N = 26, bitGeo = { star: STAR, dust: new THREE.CircleGeometry(1, 8), steam: new THREE.CircleGeometry(1, 16), bubble: new THREE.RingGeometry(0.8, 1, 20) }, bitMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
let bits = null, spots = [], now = null, kind = '', t = 0; const M4 = new THREE.Matrix4(), P = new THREE.Vector3(), Z = new THREE.Vector3(), Q = new THREE.Quaternion(), O = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), SC = new THREE.Vector3();
export function setArea(a) {
  if (now === (a?.id || null)) return;
  if (made[now]) made[now].visible = false; if (pano(now)) pano(now).root.visible = false;
  now = a?.id || null; bits?.removeFromParent(); bits?.dispose(); bits = null;
  if (!a) { room.visible = !S.ar; keepOnly('living'); return; }
  room.visible = false; const id = now, next = AREAS[AREAS.indexOf(a) + 1]?.id;
  if (!S.ar) {
    const ok = () => { const p = pano(id); if (!p || now !== id) return false; backScene.add(p.root); p.shade(level); p.root.visible = !S.ar; if (made[id]) made[id].visible = false; return true; };
    if (!ok()) { made[id] ||= backScene.add(build(id)).children.at(-1); made[id].visible = true; }       // 絵が読みこめるまでは簡単な形
    loadPano(id).then(() => { if (!ok()) return; keepOnly('living', id, next); setTimeout(() => { if (now === id && next) loadPano(next); }, 4000); });
  }
  kind = a.air[0]; bitMat.color.set(a.air[1]); bitMat.opacity = { steam: 0.13, dust: 0.5 }[kind] || 0.6;
  bits = new THREE.InstancedMesh(bitGeo[kind], bitMat, N); bits.frustumCulled = false; scene.add(bits);
  spots = Array.from({ length: N }, () => ({ y: rand(-PI, PI), h: rand(-1.4, 2.8), d: rand(5.6, 7), s: { steam: 0.3, dust: 0.025, bubble: 0.09 }[kind] || 0.07, k: rand(0.5, 1.3), p: rand(0, 9) })); drift(0);
}
export function drift(dt) {
  if (!bits) return; t += dt;
  spots.forEach((o, i) => { o.h += dt * o.k * (kind === 'star' ? 0.02 : kind === 'dust' ? -0.05 : 0.22); if (o.h > 3) o.h = -1.5; if (o.h < -1.5) o.h = 2.9; const a = o.y + Math.sin(t * 0.3 * o.k + o.p) * 0.06; P.set(-Math.sin(a) * o.d, o.h, -Math.cos(a) * o.d); Q.setFromRotationMatrix(M4.lookAt(O, P, UP)); const s = o.s * o.k * (kind === 'star' ? 0.7 + 0.4 * Math.sin(t * 2 + o.p) : 1); SC.setScalar(Math.max(0.005, s)); bits.setMatrixAt(i, M4.compose(P, Q, SC)); });
  bits.instanceMatrix.needsUpdate = true;
}
