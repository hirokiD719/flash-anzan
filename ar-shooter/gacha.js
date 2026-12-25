// インクガチャ。貯めたコインで、称号のことばと勝利エモートが出る。同じ物は2度出ない
import * as THREE from './vendor/three.module.min.js';
import * as fx from './fx.js';
import * as mini from './mini.js';
import * as home from './home.js';
import { loadFigure } from './figure.js';
import { $, calm } from './state.js';
import { save, store, check, owns, wearPart, titleText } from './progress.js';
import { POOL, PARTS, nameOf } from './titles.js';
import { kit, outline, SPH, CYL, STAR, torus } from './toon.js';
import { sfx, unlockAudio } from './sound.js';

export const COST = 50, RATE = { 3: 7, 2: 28, 1: 65 };
const rest = () => POOL.filter(([k, id]) => !owns(k, id));
// 今の本当の確率。出つくした★のぶんは、残りの★で分け合う
export function odds(list = rest()) { const has = [1, 2, 3].filter(r => list.some(x => x[2] === r)), sum = has.reduce((a, r) => a + RATE[r], 0); return has.map(r => [r, RATE[r] / sum]); }
function draw(min = 1) {
  let list = rest(); const up = list.filter(x => x[2] >= min); if (up.length) list = up; let x = Math.random(); const o = odds(list); let r = o.at(-1)[0];
  for (const [k, p] of o) if ((x -= p) < 0) { r = k; break; }
  const c = list.filter(i => i[2] === r); return c[Math.floor(Math.random() * c.length)];
}
// 引いた物は、演出の前に保存する（途中で閉じても、なくならない）
export function pull(n) {
  n = Math.min(n, rest().length); if (!n || save.bank < COST * n) return null;
  save.bank -= COST * n; const got = [];
  for (let i = 0; i < n; i++) { const x = draw(n >= 5 && i === n - 1 && !got.some(g => g[2] > 1) ? 2 : 1); got.push(x); save.parts.push(`${x[0]}.${x[1]}`); }
  for (const [k, id] of got) if (k === 'c') loadFigure(id);
  save.n.gacha += n; store(); return got;
}

// ---- 機械 ------------------------------------------------------------
const INK = { 1: '#4d8dff', 2: '#ff5fa8', 3: '#ffc414' }, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
scene.add(new THREE.HemisphereLight(0xffffff, 0xa0a0c0, 2.2)); { const d = new THREE.DirectionalLight(0xfff2dd, 2.6); d.position.set(-2, 4, 5); scene.add(d); }
let box = null, act = null, clock = 0;      // act: { t, r, done } 回している間
function capsule(k, color, s) {
  const g = new THREE.Group(), half = up => { const h = new THREE.Group(); k.add(h, HALF, k.M(up ? '#f7f7f0' : color), 0, 0, 0, s, s, s, up ? 0 : Math.PI); g.add(h); return h; };
  const top = half(true), low = half(false); if (s > 0.2) k.add(low, GLOW, k.L('#fff6c0'), 0, s * 0.1, 0, s * 0.9, s * 0.9, 1, -Math.PI / 2); k.add(low, torus(0.09), k.M(0x1b2033), 0, 0, 0, s * 0.97, s * 0.97, s * 0.97, Math.PI / 2); return { root: g, top, low };
}
const GLOW = new THREE.CircleGeometry(1, 28), HALF = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
function slab(w, h, d, r, v = 0.05) { const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: v, bevelThickness: v, bevelSegments: 4, curveSegments: 12 }); g.translate(0, 0, -d / 2); return g; }
function build() {
  const k = kit(), root = new THREE.Group(), body = k.group(root), { M, L, add } = k; scene.add(root);
  add(body, slab(1.5, 1.05, 1, 0.22), M('#19c8ff'), 0, -0.62, 0); add(body, slab(1.66, 0.16, 1.16, 0.08), M('#ffd400'), 0, -1.2, 0); add(body, slab(1.6, 0.14, 1.1, 0.07), M('#ffd400'), 0, -0.06, 0);
  add(body, slab(0.6, 0.6, 0.06, 0.14), M('#ffffff'), -0.32, -0.56, 0.56);
  const knob = k.group(body, -0.32, -0.56, 0.66); add(knob, CYL, M('#ff5f3d'), 0, 0, 0, 0.27, 0.1, 0.27, Math.PI / 2); add(knob, slab(0.42, 0.1, 0.1, 0.045, 0.02), M('#fff3c4'), 0, 0, 0.1);
  add(body, slab(0.5, 0.42, 0.06, 0.1), M(0x1b2033), 0.38, -0.78, 0.56); add(body, slab(0.5, 0.09, 0.2, 0.04), M('#ffd400'), 0.38, -1.0, 0.6);
  add(body, STAR, L('#ffd400'), 0.38, -0.36, 0.565, 0.13);
  // インクのしずくが、台のふちからたれている
  [[-0.62, 0.2], [-0.44, 0.1], [0.02, 0.15], [0.62, 0.26], [0.46, 0.1]].forEach(([x, l]) => { add(body, CYL, M('#ff5fa8'), x, -0.13 - l / 2, 0.555, 0.06, l, 0.04); add(body, SPH, M('#ff5fa8'), x, -0.13 - l, 0.555, 0.075, 0.09, 0.05); });
  const cols = ['#ff7a1a', '#4d8dff', '#ff5fa8', '#c4f52a', '#ffc414', '#a77bff'], balls = [];
  [[0.12, 0.42, 7], [0.36, 0.56, 9], [0.2, 0.1, 1], [0.6, 0.38, 6], [0.62, 0, 1], [0.82, 0.16, 3]].forEach(([y, r, n], j) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + j * 0.7, c = capsule(k, cols[(i * 5 + j) % 6], 0.17); c.root.position.set(Math.cos(a) * r, y + 0.03, Math.sin(a) * r); c.root.rotation.set(i * 1.3 + j, i * 2.1, j); body.add(c.root); balls.push({ m: c.root, p: c.root.position.clone(), a: i * 1.7 + j }); } });
  outline(root);
  const glass = new THREE.Mesh(SPH, new THREE.MeshPhongMaterial({ color: '#cfefff', transparent: true, opacity: 0.2, shininess: 120, specular: '#ffffff', depthWrite: false })); glass.scale.setScalar(0.79); glass.position.y = 0.58; body.add(glass);
  const rim = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0x0d1119, side: THREE.BackSide })); rim.scale.setScalar(0.812); rim.position.y = 0.58; rim.renderOrder = -2; body.add(rim);
  const back = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: '#c9ecff', side: THREE.BackSide })); back.scale.setScalar(0.785); back.position.y = 0.58; body.add(back);
  { const m = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 8, 20, 0.9), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.85 })); m.position.set(0, 0.6, 0.5); m.rotation.z = 2.1; m.scale.z = 0.3; body.add(m); }
  const top = k.group(body, 0, 1.38, 0); add(top, CYL, M('#ffd400'), 0, 0, 0, 0.3, 0.1, 0.3); add(top, SPH, M('#ff5f3d'), 0, 0.13, 0, 0.12); outline(top);
  const drops = {}; for (const r of [1, 2, 3]) { const c = capsule(k, INK[r], 0.3); outline(c.root); c.root.visible = false; scene.add(c.root); drops[r] = c; }
  box = { root, body, knob, balls, drops };
}
const out = x => 1 - (1 - x) ** 3, part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
export function frame(dt, w, h) {
  if (!box) build(); clock += dt; const { body, knob, balls, drops } = box; if (act) act.t += dt * (calm ? 1.6 : 1);
  const t = act?.t ?? -1, turn = part(t, 0.1, 1.0), shake = act && t < 1.1 && !calm ? Math.sin(t * 44) * 0.03 * (1 - part(t, 0.9, 1.1)) : 0;
  knob.rotation.z = -Math.PI * 3 * out(turn); body.rotation.z = shake; body.position.y = calm ? 0 : Math.sin(clock * 1.8) * 0.012; body.scale.set(1 - shake, 1 + shake, 1); box.root.rotation.y = calm ? 0 : Math.sin(clock * 0.6) * 0.12;
  for (const b of balls) { const j = act && t < 1.2 && !calm ? 0.07 * Math.sin(Math.PI * part(t, 0.1, 1.2)) : 0; b.m.position.set(b.p.x + Math.sin(t * 23 + b.a) * j, b.p.y + Math.abs(Math.sin(t * 19 + b.a)) * j * 1.6, b.p.z + Math.cos(t * 21 + b.a) * j); }
  for (const r of [1, 2, 3]) { const c = drops[r]; c.root.visible = !!act && act.r === r && t > 1.05; if (!c.root.visible) continue;
    const fall = part(t, 1.05, 1.5), up = out(part(t, 1.55, 2.05)), y = -0.78 - 0.5 * fall * fall + (fall >= 1 ? Math.abs(Math.sin((t - 1.5) * 9)) * 0.1 * (1 - up) : 0), wob = t > 2.05 && t < 2.6 && !calm ? Math.sin(t * 50) * 0.16 * part(t, 2.05, 2.5) : 0, o = part(t, 2.6, 2.85);
    c.root.position.set(0.38 * (1 - up), y + (0.1 - y) * up, 0.8 + up * 1.5); c.root.scale.setScalar(0.5 + up * 1.15); c.root.rotation.set(0.35 * up, 0, (1 - fall) * 2 + wob); c.top.position.y = o * 0.42; c.top.rotation.z = o * 0.5; c.low.position.y = -o * 0.42; }
  if (act) { const cue = (n, at, f) => { if (t >= at && act.n < n) { act.n = n; f(); } }; cue(1, 0.1, () => sfx.drum()); cue(2, 1.5, () => sfx.gift()); cue(3, 2.05, () => act.r > 1 ? sfx.charged() : sfx.tick()); cue(4, 2.62, () => { sfx.splat(); fx.flash(INK[act.r], act.r < 3); }); if (t > 2.9) { const f = act.done; act = null; f(); return; } }
  const fit = Math.max(3.1 / h, 2.1 / w) * h; cam.aspect = w / h; cam.position.set(0, 0.35, fit / 2 / Math.tan(cam.fov * Math.PI / 360)); cam.lookAt(0, 0.12, 0); cam.updateProjectionMatrix(); mini.paint(scene, cam);
}

// ---- 画面 ------------------------------------------------------------
const KIND = { f: '称号のことば（前）', b: '称号のことば（後ろ）', e: '勝利エモート', c: '衣装' }, star = r => '★'.repeat(r), el = (t, s = '', c = '') => { const e = document.createElement(t); if (s) e.textContent = s; if (c) e.className = c; return e; };
let queue = [], got = [], now = null, back = () => {};
export const onClose = f => { back = f; };
function drawG() {
  const left = rest(), n = left.length, m = Math.min(5, n);
  $('gBank').textContent = `${save.bank}枚`; $('gLeft').textContent = n ? `あと${n}種類。同じ物は2度出ません` : '全部そろいました！';
  $('gOdds').replaceChildren(...(n ? odds(left) : []).slice().reverse().map(([r, p]) => { const e = el('span', '', 'r' + r); e.append(el('b', star(r)), ` ${Math.round(p * 100)}%`); return e; }));
  $('g1').disabled = !n || save.bank < COST || !!act; $('g5').hidden = m < 2; $('g5').disabled = save.bank < COST * m || !!act;
  $('g5n').textContent = `${m}回`; $('g5c').textContent = `${COST * m}枚`; $('g5t').hidden = m < 5 || !left.some(x => x[2] > 1);
  $('gNote').textContent = n && save.bank < COST ? `あと${COST - save.bank}枚。コインは、どのモードでも遊ぶともらえます` : '';
}
function spin(n) {
  if (act) return; unlockAudio(); const r = pull(n); if (!r) return sfx.empty(); sfx.coin(); got = r; queue = [...r].sort((a, b) => a[2] - b[2]);
  act = { t: 0, n: 0, r: Math.max(...r.map(x => x[2])), done: next }; drawG();
}
function next() {
  now = queue.shift(); if (!now) return got.length > 1 && $('gList').hidden ? list() : close();
  const [k, id, r] = now, e = k === 'e' || k === 'c'; $('gCard').hidden = false; $('gCard').className = 'r' + r; $('gList').hidden = true; $('gOne').hidden = false; void $('gOne').offsetWidth; $('gOne').classList.remove('in'); void $('gOne').offsetWidth; $('gOne').classList.add('in');
  $('gStar').textContent = star(r); $('gKind').textContent = KIND[k]; $('gName').textContent = nameOf(k, id); $('gE').hidden = !e; $('gName').classList.toggle('word', !e);
  $('gAs').textContent = e ? '' : `「${titleText(k === 'f' ? id : save.tf, k === 'b' ? id : save.tb)}」`; $('gUse').hidden = false; $('gUse').textContent = 'つける'; $('gUse').disabled = false; $('gNext').textContent = queue.length ? `つぎへ（あと${queue.length}）` : got.length > 1 ? 'まとめを見る' : 'とじる';
  if (e) mini.set($('gE'), k === 'c' ? home.show('hop', id) : home.show(id)); else mini.set($('gV'), frame);
  if (r === 3) { sfx.level(); fx.confetti(130, 'sides'); } else r === 2 ? (sfx.clear(), fx.confetti(50)) : sfx.ready();
}
function list() {
  $('gOne').hidden = true; $('gList').hidden = false; $('gUse').hidden = true; $('gCard').className = 'r' + Math.max(...got.map(x => x[2])); $('gNext').textContent = 'とじる'; mini.set($('gV'), frame);
  $('gList').replaceChildren(...got.map(([k, id, r]) => { const li = el('li', '', 'r' + r); li.append(el('b', star(r)), el('strong', nameOf(k, id)), el('small', KIND[k])); return li; }));
}
function close() {
  $('gCard').hidden = true; mini.set($('gV'), frame); const more = check(); if (more.length) { $('gNote').textContent = ''; } drawG(); if (more.length) { $('gNote').textContent = more.join('　'); sfx.gift(); }
}
$('g1').onclick = () => spin(1); $('g5').onclick = () => spin(5);
$('gNext').onclick = () => { sfx.tap(); next(); };
$('gUse').onclick = () => { const [k, id] = now; if (k === 'e') save.emote = id; else if (k === 'c') save.suit = id; else wearPart(k, id); store(); sfx.ready(); $('gUse').textContent = 'つけました'; $('gUse').disabled = true; };
$('gV').onclick = () => { if (act && act.t > 0.3 && act.t < 2.55) act.t = 2.55, act.n = 3; };        // さわると早送り
$('gachaB').onclick = () => { unlockAudio(); sfx.tap(); $('gCard').hidden = true; $('gacha').hidden = false; $('gNote').textContent = ''; mini.set($('gV'), frame); drawG(); };
$('gBack').onclick = () => { if (act) return; sfx.tap(); $('gacha').hidden = true; mini.set(null); back(); };

