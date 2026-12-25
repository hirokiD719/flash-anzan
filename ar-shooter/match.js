// チーム戦「エリアバトル」と「おやつワゴン」。1人ならCPUのドローン、友だちとなら2チームに分かれて戦う。
// 数えるのは部屋を作った人の端末（1人用は自分）。side はチームの番号(0/1)で、全員同じ。team は画面上の番号で、自分側がいつも0。
// ワゴンは、だれの画面でも「自分のゴールが右」になるよう、相手チームとは左右を逆にする。
import * as fx from './fx.js';
import * as THREE from './vendor/three.module.min.js';
import { MODES } from './config.js';
import { S, $, num, clamp, rand, tell, say, calm } from './state.js';
import { scene, field, polar, burst, ring, yawTo, elOf } from './view.js';
import { kit, outline, BOX, CYL, SPH, torus, isShared } from './toon.js';
import { makeDrone } from './crew.js';
import { beastReady, makeThing } from './beast.js';
import { studio } from './king.js';
import { makeDuck, makeTag } from './monsters.js';
import { record, save } from './progress.js';
import { endPlay, result, reward } from './rules.js';
import { clearThings } from './fight.js';
import { sfx } from './sound.js';

export const ZONE = { w: 0.5, low: -0.36, high: 0.4, take: 0.7, stop: 0.5, rate: 1.6, penalty: 0.4 };   // 広さ・取る割合・止める割合・1秒に進むカウント・取られたときの上のせ
export const CART = { w: 0.95, el: -0.2, dist: 5, speed: 0.034, fade: 0.16, push: 0.05, gates: [0.36, 0.7], gate: 3 };   // push: 威力1で染まる量  gate: 関門で止まる秒数
const EXTRA = 30;                                        // 延長は長くても30秒
export const on = () => S.G?.kind === 'zone' || S.G?.kind === 'cart';
const chief = () => !S.G.net || S.vs?.me === 0;
const teamOfSide = s => s === S.G.mt.side ? 0 : 1;
export const sideTeam = pid => { const m = S.G.mt; return m.sides.get(pid) === m.side ? 0 : 1; };
export const ally = f => on() && sideTeam(f.pid) === 0;
export const flip = pid => S.G?.kind === 'cart' && sideTeam(pid) ? -1 : 1;      // 相手チームから届いた向きは左右を逆にする
const dir = () => S.G.mt.side ? -1 : 1;                  // 自分のチームが進む向き（全員共通の数字で）

// ---- 始まり --------------------------------------------------------
export function begin(ids) {                             // ids があれば友だちと。順番に2チームへ分ける
  const G = S.G, m = G.mt = { sides: new Map(), side: 0, own: -1, c: [100, 100], pen: [0, 0], held: 0, share: [0, 0], p: 0, q: 0, open: [0, 0], wait: [0, 0], best: [0, 0], idle: 0, extra: 0, tick: 0, hitN: 0, objs: [], x: 0, look: {} };
  if (ids) { ids.forEach((id, i) => m.sides.set(id, i % 2)); m.side = m.sides.get(S.vs.me); }
  else { const lv = save.best[G.kind] + 1; G.level = lv; G.rule = { goal: Infinity, max: Math.min(7, 3 + Math.floor(lv / 2)), spread: 0.6, gunners: Math.min(0.5, 0.15 + lv * 0.05), heavies: lv > 2 ? 1 : 0 }; }
  even(); G.kind === 'zone' ? buildZone() : buildCart();
  for (const f of G.foes.values()) {
    const t = sideTeam(f.pid); f.ally = !t; f.ink = S.inks[t]; f.model = makeDrone(f.ally ? 'scout' : 'gunner', f.size, f.ink);
    f.tag = makeTag(f.ally ? `味方 ${f.name}` : f.name, f.ink); f.tag.root.scale.multiplyScalar(0.8); f.tag.root.position.y = 0.72; f.model.root.add(f.tag.root);
    polar(f.p, f.yaw, 0, 5); f.model.root.position.copy(f.p); scene.add(f.model.root);
  }
  const mates = [...G.foes.values()].filter(f => f.ally).map(f => f.name);
  say(ids ? mates.length ? `${mates.join('と')}と同じチーム！` : 'よーい…' : `${MODES[G.kind].name} Lv.${G.level}`, (G.boost > 1 ? '1人なので、インクの力がアップ。' : '') + (G.kind === 'zone' ? 'わくの中を自分の色で70%ぬって、守りぬけ' : 'ワゴンを撃って染めて、右のゴールへ進めろ'), 3300);
}
export function even() {                                 // 人数が少ないチームは、1人の力を上げる
  const G = S.G; if (!on()) return; if (!G.net) { G.boost = 1; return; }
  const n = [1, 0]; for (const f of G.foes.values()) n[sideTeam(f.pid)]++;
  G.boost = n[1] > n[0] ? 1.35 : 1;
  if (S.mode !== 'over' && chief() && !n[1]) finish(G.mt.side, true);
  if (S.mode !== 'over' && chief() && !n[0]) finish(1 - G.mt.side, true);
}
export function left() { if (on() && S.mode !== 'over') even(); }

// ---- 見た目 --------------------------------------------------------
const put = o => { scene.add(o.root); S.G.mt.objs.push(o); return o; };
const drop = root => { root.traverse(o => { if (o.geometry && !isShared(o.geometry) && !o.geometry.keep) o.geometry.dispose(); }); };
export function dropMatch() { const m = S.G?.mt; if (!m) return; for (const o of m.objs) { scene.remove(o.root); o.dispose(); } m.objs.length = 0; }
function buildZone() {
  const { w, low, high } = ZONE, m = S.G.mt, mid = (low + high) / 2, h = (high - low) / 2, R = 6, N = 96, v = [], idx = [], fill = [], fi = [];
  const at = (a, k) => { const c = Math.cos(a), s = Math.sin(a), p = 0.24, f = x => Math.sign(x) * Math.abs(x) ** p; return [f(c) * (w + k), mid + f(s) * (h + k)]; };
  const push = (l, [y, e]) => { const p = polar(new THREE.Vector3(), y, e, R); l.push(p.x, p.y, p.z); };
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; push(v, at(a, -0.012)); push(v, at(a, 0.014)); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  push(fill, [0, mid]); for (let i = 0; i <= N; i++) { push(fill, at(i / N * Math.PI * 2, 0)); if (i < N) fi.push(0, i + 1, i + 2); }
  const make = (pts, ix, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(ix); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false })); };
  const root = new THREE.Group(), line = make(v, idx, 0.95), pane = make(fill, fi, 0.1); root.add(pane, line);
  const posts = []; for (const a of [0.785, 2.356, 3.927, 5.498]) { const b = make(...(() => { const [y, e] = at(a, 0.03), c = polar(new THREE.Vector3(), y, e, 5.95), g = new THREE.SphereGeometry(0.13, 16, 12); const arr = [...g.attributes.position.array], ix = [...g.index.array]; g.dispose(); for (let i = 0; i < arr.length; i += 3) { arr[i] += c.x; arr[i + 1] += c.y; arr[i + 2] += c.z; } return [arr, ix]; })(), 1); posts.push(b); root.add(b); }
  // 数える点（インクのマス目と同じ細かさ）
  m.dots = []; for (let e = low + 0.03; e < high; e += 0.0524) for (let y = -w + 0.03; y < w; y += 0.0524) m.dots.push([y, e]);
  m.zone = put({ root, dispose() { drop(root); for (const o of [line, pane, ...posts]) o.material.dispose(); }, tick(dt) {
    const c = m.own < 0 ? '#ffffff' : S.inks[teamOfSide(m.own)], k = m.own < 0 ? 0.6 : 0.8 + (calm ? 0 : Math.sin(S.clock * 5) * 0.2);
    for (const o of [pane, ...posts]) o.material.color.set(c); line.material.opacity = k; pane.material.opacity = m.own < 0 ? 0.08 : 0.04; } });
}
// お菓子を積んだワゴン。グラサンのアヒルが運転する
export function makeWagon(inks) {
  if (beastReady('wagon')) {
    const r = new THREE.Group(), b = new THREE.Group(), m = makeThing('wagon'), duck = makeDuck(), tint = new THREE.Color(), white = new THREE.Color('#ffffff'); r.add(b); b.add(m.root, duck.root);
    duck.root.scale.setScalar(0.33); duck.root.position.set(0.35, 0.42, 0.05); duck.root.rotation.y = 0.5;
    return { root: r, body: b,
      ink(q) { tint.set(inks[q >= 0 ? 0 : 1]); m.u.ink.value.copy(white).lerp(tint, clamp(Math.abs(q) * 1.6, 0, 1)); },
      roll(d) { for (let i = 0; i < 4; i++) m.by[`w${i}`].rotation.z -= d * 34; duck.root.position.y = 0.42 + (calm ? 0 : Math.abs(Math.sin(S.clock * 6)) * 0.03); },
      dispose() { duck.dispose(); m.dispose(); r.removeFromParent(); } };
  }
  const r = new THREE.Group(), b = new THREE.Group(), w = kit(), A = w.M('#ffffff'), B = w.M('#fff4dc'), gold = w.M('#ffc428'), pink = w.M('#ff7ac2'), choco = w.M('#6b3a22'), mint = w.M('#7ff0c8'), navy = w.M('#1b2033'), wheel = []; r.add(b);
  w.add(b, BOX, A, 0, 0, 0, 1.15, 0.36, 0.66); w.add(b, BOX, gold, 0, 0.2, 0, 1.24, 0.07, 0.74); w.add(b, BOX, navy, 0, -0.2, 0, 1.0, 0.08, 0.56);
  for (const x of [-0.38, 0.38]) for (const z of [-0.36, 0.36]) { const g = w.group(b, x, -0.26, z); w.add(g, CYL, navy, 0, 0, 0, 0.17, 0.08, 0.17, Math.PI / 2); w.add(g, CYL, gold, 0, 0, z > 0 ? 0.03 : -0.03, 0.08, 0.07, 0.08, Math.PI / 2); w.add(g, BOX, B, 0, 0, z > 0 ? 0.05 : -0.05, 0.26, 0.035, 0.03); wheel.push(g); }
  w.two(x => w.add(b, CYL, gold, 0.54 * x, 0.6, -0.26, 0.03, 0.8, 0.03)); w.two(x => w.add(b, CYL, gold, 0.54 * x, 0.6, 0.26, 0.03, 0.8, 0.03));
  for (let i = 0; i < 6; i++) { w.add(b, BOX, i % 2 ? B : A, -0.52 + i * 0.208, 1.02, 0, 0.208, 0.1, 0.82); w.add(b, SPH, i % 2 ? B : A, -0.52 + i * 0.208, 0.96, 0.41, 0.104, 0.09, 0.05); }
  w.add(b, CYL, B, -0.27, 0.36, 0.02, 0.21, 0.24, 0.21); w.add(b, CYL, pink, -0.27, 0.49, 0.02, 0.22, 0.06, 0.22); w.add(b, SPH, w.M('#ff3b4e'), -0.27, 0.57, 0.02, 0.07);      // ケーキ
  w.add(b, torus(0.45), choco, 0.03, 0.4, 0.2, 0.13, 0.13, 0.13, 0.2); w.add(b, CYL, B, 0.02, 0.4, -0.12, 0.02, 0.4, 0.02); w.add(b, SPH, mint, 0.02, 0.62, -0.12, 0.13, 0.13, 0.05);       // ドーナツとキャンディ
  const duck = makeDuck(); duck.root.scale.setScalar(0.33); duck.root.position.set(0.32, 0.44, 0.05); duck.root.rotation.y = 0.5; b.add(duck.root);
  outline(r); const tint = new THREE.Color(), white = new THREE.Color('#ffffff');
  return { root: r, body: b,
    ink(q) { tint.set(inks[q >= 0 ? 0 : 1]); A.color.copy(white).lerp(tint, clamp(Math.abs(q) * 1.6, 0, 1)); },
    roll(d) { for (const g of wheel) g.rotation.z -= d * 28; duck.root.position.y = 0.44 + (calm ? 0 : Math.abs(Math.sin(S.clock * 6)) * 0.03); },
    dispose() { duck.dispose(); drop(r); w.mats.forEach(x => x.dispose()); } };
}
const spot = (x, el = CART.el, d = CART.dist) => polar(new THREE.Vector3(), -x * CART.w, el, d);      // x: 画面での位置。右のゴールが1
function buildCart() {
  const m = S.G.mt, k = kit(), fine = beastReady('goal') && beastReady('gate'), things = [], shiny = (c, metalness, roughness) => { const x = new THREE.MeshStandardMaterial({ color: c, metalness, roughness, envMap: studio(), envMapIntensity: 0.8 }); k.mats.push(x); return x; };
  const rail = new THREE.Group(), cream = k.M('#fff4dc'), wood = fine ? shiny('#8a5a34', 0, 0.45) : k.M('#8a5a34'), dark = k.M('#1b2033');
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => spot((i - 10) / 10 * 1.08, CART.el - 0.085, CART.dist)));
  const bar = fine ? shiny('#ffd27a', 1, 0.25) : k.L('#e9eef8');
  for (const o of [-0.13, 0.13]) { const t = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.03, fine ? 10 : 6), bar); t.scale.set(1 + o / CART.dist, 1, 1 + o / CART.dist); rail.add(t); }
  for (let i = -13; i <= 13; i++) { const b = k.add(rail, BOX, wood, 0, 0, 0, 0.1, 0.05, 0.5); b.position.copy(spot(i / 13 * 1.05, CART.el - 0.093)); b.lookAt(0, b.position.y, 0); }
  m.arch = [];
  for (const s of [1, -1]) {                             // ゴール（右が自分、左が相手）
    const g = new THREE.Group(), c = k.M(S.inks[s > 0 ? 0 : 1]), l = k.L(S.inks[s > 0 ? 0 : 1]); g.position.copy(spot(s * 1.04, CART.el + 0.02, CART.dist + 0.25)); g.lookAt(0, g.position.y, 0);
    if (fine) { const t = makeThing('goal', S.inks[s > 0 ? 0 : 1]); things.push(t); g.add(t.root); rail.add(g); } else {
    k.two(x => k.add(g, CYL, c, 0.62 * x, 0.1, 0, 0.07, 1.5, 0.07)); k.add(g, BOX, c, 0, 0.95, 0, 1.5, 0.3, 0.16); for (let i = 0; i < 5; i++) k.add(g, BOX, i % 2 ? cream : dark, -0.5 + i * 0.25, 0.95, 0.09, 0.2, 0.2, 0.04); k.add(g, SPH, l, 0, 1.24, 0, 0.15); rail.add(g); }
    CART.gates.forEach((x, i) => { const q = new THREE.Group(); q.position.copy(spot(s * x, CART.el - 0.02)); q.lookAt(0, q.position.y, 0); if (fine) { const t = makeThing('gate', S.inks[s > 0 ? 0 : 1]); things.push(t); q.add(t.root); } else k.two(z => { k.add(q, CYL, c, 0, 0.12, 0.36 * z, 0.05, 0.62, 0.05); k.add(q, SPH, l, 0, 0.5, 0.36 * z, 0.09); }); rail.add(q); m.arch.push({ q, s, i }); });
  }
  outline(rail); put({ root: rail, dispose() { things.forEach(t => t.dispose()); drop(rail); k.mats.forEach(x => x.dispose()); } });
  const w = put(makeWagon(S.inks)), r = w.root, b = w.body;
  m.cart = { wagon: true, p: r.position, size: 0.62, flash: 0 };
  w.tick = dt => {
    const c = m.cart, x = m.p * dir(), old = m.x; m.x += (x - m.x) * (1 - Math.exp(-dt * 8)); const v = (m.x - old) / Math.max(dt, 0.001);
    r.position.copy(spot(m.x)); r.lookAt(0, r.position.y, 0); c.flash = Math.max(0, c.flash - dt * 6);
    w.roll(m.x - old); w.ink(m.q * dir());
    b.rotation.z = -clamp(v * 1.4, -0.09, 0.09) + (calm ? 0 : Math.sin(S.clock * 9) * 0.012 * Math.min(1, Math.abs(v) * 40)); b.scale.setScalar(1 + c.flash * 0.05);
    for (const a of m.arch) a.q.visible = m.open[a.s * dir() > 0 ? 0 : 1] <= a.i;
  };
}
export const targets = () => S.G.kind === 'cart' && S.G.mt.cart ? [S.G.mt.cart] : [];
export const point = () => S.G.kind === 'cart' ? S.G.mt.cart?.p : polar(new THREE.Vector3(), 0, 0, 5);

// ---- ワゴンを撃つ ---------------------------------------------------
export function hitCart(dmg) {
  const m = S.G.mt, n = Math.min(12, dmg) * CART.push * (S.G.wid === 'blaster' ? 1.4 : 1) * (S.G.boost > 1 ? 1.6 : 1); m.cart.flash = 1;
  if (chief()) push(m.side, n); else m.hitN += n;
}
function push(side, n) { const m = S.G.mt; m.q = clamp(m.q + (side ? -n : n), -1, 1); m.idle = 0; }

// ---- CPU（1人用） ----------------------------------------------------
export function spawnAt() { const m = S.G.mt, y = S.G.kind === 'cart' ? -m.x * CART.w : 0; return { yaw: y + rand(-0.55, 0.55), el: rand(0.02, 0.42) }; }
export function cpuSpray(d) {                            // CPUのドローンがぬる場所。ドローン自身もエリアやワゴンのそばへ寄る
  const G = S.G, m = G.mt, big = d.kind === 'heavy' ? 1.6 : 1, home = G.kind === 'cart' ? -m.x * CART.w : 0; d.yaw += clamp(home - d.yaw, -0.5, 0.5) * 0.35;
  d.spray = rand(1, 1.6) / (1 + Math.min(12, G.level) * 0.1);
  if (G.kind === 'zone') return [clamp(yawTo(d.p) + rand(-0.25, 0.25), -ZONE.w, ZONE.w), rand(ZONE.low, ZONE.high), Math.min(0.3, 0.2 + G.level * 0.01) * big];
  if (Math.random() < 0.75) { push(1, (0.06 + Math.min(12, G.level) * 0.003) * big); m.cart.flash = 1; burst(m.cart.p, S.inks[1], 6, 2); }
  return [home + rand(-0.2, 0.2), CART.el + rand(-0.08, 0.2), 0.2 * big];
}

// ---- 進み方（部屋の主か1人用だけ） ------------------------------------
const show = m => ({ own: m.own, open: m.open + '', lead: m.c[0] === m.c[1] ? -1 : m.c[0] < m.c[1] ? 0 : 1, extra: m.extra > 0, stuck: m.stuck });
export const animate = dt => { for (const o of S.G.mt.objs) o.tick?.(dt); };
export function step(dt) {
  const G = S.G, m = G.mt;
  if (!chief()) { if ((m.tick -= dt) <= 0 && m.hitN) { m.tick = 0.12; tell({ t: 'wg', n: +m.hitN.toFixed(2) }, 0); m.hitN = 0; } return; }
  G.kind === 'zone' ? zoneStep(dt) : cartStep(dt);
  if (S.mode !== 'play') return;
  news();
  if (G.net && (m.tick -= dt) <= 0) { m.tick = 0.12; tell({ t: 'mt', o: m.own, c: m.c.map(x => +x.toFixed(1)), n: m.pen.map(x => +x.toFixed(1)), s: m.share.map(x => +x.toFixed(2)), p: +m.p.toFixed(3), q: +m.q.toFixed(2), g: m.open, k: m.stuck ? 1 : 0, x: +m.extra.toFixed(1) }); }
  const done = m.c.findIndex(c => c <= 0); if (done >= 0) return finish(done, true);
  if (G.time > 0) return;
  // 時間切れ。負けているチームが取っている間は延長
  const lead = m.c[0] === m.c[1] ? -1 : m.c[0] < m.c[1] ? 0 : 1, act = G.kind === 'zone' ? m.own : Math.abs(m.q) > 0.2 ? m.q > 0 ? 0 : 1 : -1;
  if (act >= 0 && act !== lead && m.extra < EXTRA) { m.extra += dt; return; }
  finish(lead, false);
}
function zoneStep(dt) {
  const G = S.G, m = G.mt; if (!G.net && G.level > 2 && !m.head) { m.head = true; flood(1); }      // Lv.3からは、CPUが先に取っている
  m.count = (m.count || 0) - dt;
  if (m.count <= 0) {
    m.count = 0.15; const n = [0, 0]; for (const [y, e] of m.dots) { const t = field.teamAt(y, e); if (t === 0 || t === 1) n[t]++; }
    m.share = [0, 1].map(s => n[teamOfSide(s)] / m.dots.length);
    const o = m.own, a = [0, 1].find(s => s !== o && m.share[s] >= ZONE.take);
    if (a !== undefined) { lose(o); m.own = a; } else if (o >= 0 && m.share[1 - o] >= ZONE.stop) { lose(o); m.own = -1; }
  }
  if (m.own < 0) return;
  const k = ZONE.rate * dt; m.held += k;
  if (m.pen[m.own] > 0) m.pen[m.own] = Math.max(0, m.pen[m.own] - k); else m.c[m.own] = Math.max(0, m.c[m.own] - k);
}
function lose(s) { const m = S.G.mt; if (s >= 0) m.pen[s] = Math.min(m.c[s] < 100 ? 30 : 0, m.pen[s] + m.held * ZONE.penalty); m.held = 0; }
function cartStep(dt) {
  const G = S.G, m = G.mt; m.idle += dt; m.stuck = false;
  const s = m.q > 0 ? 0 : 1, sg = s ? -1 : 1, on = Math.abs(m.q) > 0.2;
  m.q -= Math.sign(m.q) * Math.min(Math.abs(m.q), CART.fade * dt);
  if (!on) { if (m.idle > 4) m.p -= Math.sign(m.p) * Math.min(Math.abs(m.p), 0.015 * dt); return; }
  const t = field.teamAt(-m.p * dir() * CART.w, CART.el - 0.06), k = t < 0 ? 1 : t === teamOfSide(s) ? 1.3 : 0.75, next = CART.gates[m.open[s]];
  let a = m.p * sg + CART.speed * (0.4 + 0.6 * Math.abs(m.q)) * k * dt;
  if (next && a >= next) { a = next; m.stuck = true; if ((m.wait[s] += dt) >= CART.gate) { m.open[s]++; m.stuck = false; } }
  m.p = clamp(a * sg, -1, 1); if (a > m.best[s]) { m.best[s] = a; m.c[s] = Math.max(0, 100 * (1 - a)); if (a >= 0.999) m.c[s] = 0; }
}

// ---- 知らせ（全員の画面で） -------------------------------------------
function flood(t) { for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) field.splat(-ZONE.w + 0.1 + i * 0.2 * (ZONE.w - 0.1) / 0.4, ZONE.low + 0.09 + j * 0.193, 0.2, t); }
function news() {
  const G = S.G, m = G.mt, was = m.look, now = m.look = show(m); if (was.own === undefined) return;
  if (G.kind === 'zone' && now.own !== was.own) {
    if (now.own < 0) { say('カウントストップ', was.own === m.side ? 'エリアを取り返せ！' : '今のうちに70%ぬれ！', 1300); was.own === m.side ? sfx.crack() : sfx.ready(); }
    else { const t = teamOfSide(now.own); flood(t); fx.shake(9); if (!t) fx.confetti(40, 'sides'); const p = polar(new THREE.Vector3(), 0, 0, 5); burst(p, S.inks[t], 40, 6); ring(p, S.inks[t], 5, 0.6); t ? sfx.crack() : sfx.gift(); say(t ? 'エリアを取られた！' : 'エリアを取った！', t ? 'ぬり返して止めろ' : 'このまま守りぬけ', 1400); }
  }
  if (now.open !== was.open) { const s = now.open[0] !== was.open[0] ? 0 : 1, t = teamOfSide(s); burst(m.cart.p, S.inks[t], 30, 5); ring(m.cart.p, S.inks[t], 3, 0.5); fx.shake(9); if (!t) fx.confetti(40, 'sides'); t ? sfx.crack() : sfx.clear(); say(t ? '関門をやぶられた！' : '関門をとっぱ！', '', 1200); }
  else if (now.stuck && !was.stuck) sfx.ready();
  if (now.extra && !was.extra) { say('延長！', G.kind === 'zone' ? 'エリアが動くまで続く' : 'ワゴンが止まるまで続く', 1600); sfx.charged(); }
  else if (now.lead !== was.lead && now.lead >= 0 && now.own === was.own && m.c[0] + m.c[1] < 196) { const t = teamOfSide(now.lead); say(t ? 'リードされた！' : 'カウントリード！', '', 1100); t ? sfx.hurt() : sfx.charged(); }
}
export function onNet(msg, from) {
  const G = S.G, m = G.mt, boss = from === 0 && !chief(); if (S.mode === 'over') return;
  if (msg.t === 'wg' && chief() && S.mode === 'play' && G.kind === 'cart') push(m.sides.get(from) || 0, num(msg.n, 0, 1.2));
  if (msg.t === 'mt' && boss) {
    const two = (a, lo, hi) => [num(a?.[0], lo, hi), num(a?.[1], lo, hi)];
    Object.assign(m, { own: Math.round(num(msg.o, -1, 1)), c: two(msg.c, 0, 100), pen: two(msg.n, 0, 100), share: two(msg.s, 0, 1), p: num(msg.p, -1, 1), q: num(msg.q, -1, 1), open: two(msg.g, 0, 2).map(Math.floor), stuck: !!msg.k, extra: num(msg.x, 0, 60) }); news();
  }
  if (msg.t === 'mf' && boss) { m.c = [num(msg.c?.[0], 0, 100), num(msg.c?.[1], 0, 100)]; finish(Math.round(num(msg.w, -1, 1)), !!msg.k); }
}

// ---- 画面と結果 ------------------------------------------------------
const count = s => Math.ceil(S.G.mt.c[s] - 0.001);
export function meters() {
  const m = S.G.mt, time = m.extra > 0 || S.G.time <= 0 ? '延長' : String(Math.ceil(S.G.time)), a = m.own < 0 ? -1 : teamOfSide(m.own);
  const now = S.G.kind === 'zone' ? ['確保中！', '取られている', 'どちらでもない'][a < 0 ? 2 : a] : m.stuck ? '関門' : Math.abs(m.q) <= 0.2 ? '止まっている' : m.q * dir() > 0 ? '前進中！' : '押されている';
  return ['たおした数', String(S.G.kills), time, now];
}
const put2 = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
export function hud() {
  const G = S.G, box = $('duo'), show = on(); box.hidden = !show; if (!show) return;
  const m = G.mt, me = m.side, he = 1 - me, cart = G.kind === 'cart'; box.classList.toggle('cart', cart);
  put2('cMe', String(count(me))); put2('cFoe', String(count(he))); put2('pMe', m.pen[me] >= 1 ? `+${Math.ceil(m.pen[me])}` : ''); put2('pFoe', m.pen[he] >= 1 ? `+${Math.ceil(m.pen[he])}` : '');
  const go = cart ? Math.abs(m.q) > 0.2 ? m.q * dir() > 0 ? 0 : 1 : -1 : m.own < 0 ? -1 : teamOfSide(m.own);
  $('cMe').parentNode.classList.toggle('act', go === 0); $('cFoe').parentNode.classList.toggle('act', go === 1);
  if (cart) { $('tDot').style.left = `${(m.x + 1) * 50}%`; $('tMe').style.width = `${(100 - m.c[me]) / 2}%`; $('tFoe').style.width = `${(100 - m.c[he]) / 2}%`; }
  else { $('tMe').style.width = m.share[me] * 100 + '%'; $('tFoe').style.width = m.share[he] * 100 + '%'; }
}
function finish(w, ko) {
  const G = S.G, m = G.mt; if (S.mode === 'over' || !on()) return;
  if (G.net && chief()) tell({ t: 'mf', w, k: ko ? 1 : 0, c: m.c });
  const me = m.side, win = w === me, a = count(me), b = count(1 - me), lv = G.level;
  endPlay(); fx.outro(ko ? 'ノックアウト！' : 'しゅうりょう！', w >= 0 && !win && ko ? 'lose' : 'end', 2300); fx.after(() => { if (S.G === G) { clearThings(); dropMatch(); } }); $('over').classList.add('see');
  if (!G.net && win) record(G.kind, lv);
  const box = $('ranks'), name = s => G.net ? [...m.sides].filter(x => x[1] === s).map(([id]) => id === S.vs?.me ? 'あなた' : G.foes.get(id)?.name).filter(Boolean).join('・') || '（抜けました）' : s === me ? 'あなた' : 'CPUチーム'; box.hidden = false;
  box.replaceChildren(...[me, 1 - me].sort((x, y) => (y === w) - (x === w)).map(s => { const d = document.createElement('div'), i = document.createElement('i'), n = document.createElement('span'), x = document.createElement('b'); i.style.background = S.inks[teamOfSide(s)]; n.textContent = name(s); x.textContent = `あと${count(s)}`; d.append(i, n, x); d.classList.toggle('me', s === me); return d; }));
  G.tie = w < 0; result(w < 0 ? '引き分け' : win ? ko && !a ? 'ノックアウト勝ち！' : '勝ち！' : ko && !b ? 'ノックアウト負け' : '負け…', `${100 - a} - ${100 - b}`, G.net ? `たおした数 ${G.kills}` : `Lv.${lv}　${win ? `次はLv.${lv + 1}` : 'もう一度、同じ強さに挑戦できる'}`, win);
  reward({ win });
}
