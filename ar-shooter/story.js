// ストーリーモード「色のない夜」。歩く・話す・ぬる・戦う、の流れをまとめる。
// 場所は world.js、セリフは script.js、戦いは dungeon.js のしくみをそのまま使う（S.story から呼びもどされる）
import * as THREE from './vendor/three.module.min.js';
import * as fx from './fx.js';
import * as W from './world.js';
import * as D from './dungeon.js';
import * as F from './fight.js';
import { L, CAST, SPARE } from './script.js';
import { makePota } from './pota.js';
import { fresh, soloInks } from './rules.js';
import { save, store, check } from './progress.js';
import { S, $, say, hush, show, clamp, turn, rand, live } from './state.js';
import { camera, field, room, keys, look3, aim, yawOf, face, mood } from './view.js';
import { makeCostume, standing } from './costume.js';
import { figureReady, loadFigure } from './figure.js';
import { makeMama, loadMama } from './crew.js';
import { makeChest, makeDuck } from './monsters.js';
import { sfx } from './sound.js';
import { quest, school } from './story2.js';
import { quest as quest3, park } from './story3.js';
import { quest as quest4, final } from './story4.js';
export { run, V3, far, until, wait, goal, talk, black, zone, fight, callMom, dropMom, sentBack, chest, gate, picker, sole, told, persist, walking, town, Npc, never, ok };      // 第2章からあとで使う

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), NEAR = V3(0, 0, 1), far = (x, z) => Math.hypot(W.pos.x - x, W.pos.z - z);
const NAMES = { p: 'ポタ', m: 'ママ', d: 'スライムDJ', a: 'アヒル店長', b: 'しょうぞう画', s: 'ジンタ', r: 'ランドセル番長', k: 'インク大王', o: '園内放送', t: 'くまの団長', f: 'ポタ？' }, TINT = { p: '#ff7a1a', m: '#ff5a8a', d: '#c4f52a', a: '#ffd21a', b: '#c9a06a', s: '#7ad8ff', r: '#ff4a4a', k: '#c86bff', o: '#7ad8ff', t: '#ffb04a', f: '#ff7a1a' };
const HOME = [0, 23.5], WALK = 2.7, DIVE = 4.1, LOW = 0.55, TALL = 1.5;
export const progress = () => save.story?.step ? save.story : null;
export const chapter = () => { const s = progress(); return !s ? 'はじめから' : s.step === 'free' && s.done ? s.done > 3 ? 'クリア！ 朝の街を散歩' : s.done > 2 ? '最終章 おもちゃ箱の朝へ' : s.done > 1 ? '第3章 止まった遊園地へ' : '第2章 夜の学校へ' : ({ attic: '最終章 屋根裏', box: '最終章 おもちゃ箱の国', morning: '最終章 朝', park: '第3章 止まった遊園地', school: '第2章 夜の学校', art: '第2章 美術室', home: '序章', town: '第1章 商店街', drops: '第1章 商店街', water1: '第1章 地下水路', water2: '第1章 地下水路', rest: '第1章 地下ライブ' })[s.step] || 'つづき'; };

// ---- 進行中のあれこれ ----------------------------------------------------
let run = null;                       // 1回のプレイ。やめると alive=false になり、待っている続きはもう動かない
const never = new Promise(() => {});
const ok = me => me === run && me.alive;
const until = f => new Promise(r => run.waits.push([f, r]));
const wait = sec => new Promise(r => run.timers.push([sec, r]));
const goal = (text, x, z) => { run.goal = text ? { text, x, z } : null; if (text) sfx.ready(); };
const R = () => S.G.run, f = () => save.story.f;
async function ready(p) { const me = run; const v = await p; return ok(me) ? v : never; }

function persist(step) {
  const s = save.story; if (step) s.step = step; const r = R().r; s.coins = r.coins; s.perks = { ...r.perks }; s.max = r.max; s.weapon = r.weapon;
  if (W.zone) { s.zone = W.zone.id; s.x = +W.pos.x.toFixed(1); s.z = +W.pos.z.toFixed(1); s.yaw = +yawOf(camera.quaternion).toFixed(2); s.mask = pack(); } store();
}
// 色のもどった所を、64×32のますに分けて覚えておく
function pack() { const m = W.maskOf(), out = []; let n = 0, b = 0; for (let j = 0; j < 64; j++) for (let i = 0; i < 32; i++) { if (m[(j * 4 + 2) * W.N + i * 8 + 4] > 110) n |= 1 << b; if (++b === 24) { out.push(n); n = b = 0; } } out.push(n); return out; }
function unpack(a) { if (!Array.isArray(a)) return; const m = W.maskOf(); let k = 0; for (let j = 0; j < 64; j++) for (let i = 0; i < 32; i++, k++) if (a[k / 24 | 0] >> k % 24 & 1) for (let y = 0; y < 4; y++) m.fill(255, (j * 4 + y) * W.N + i * 8, (j * 4 + y) * W.N + i * 8 + 8); W.touch(); }
function share(x0, x1, z0, z1) { const b = W.zone.box, m = W.maskOf(); let n = 0, k = 0; for (let x = x0; x < x1; x += 0.5) for (let z = z0; z < z1; z += 0.5) { n++; const i = (x - b[0]) / b[2] * W.N | 0, j = (z - b[1]) / b[3] * W.N | 0; if (m[clamp(j, 0, W.N - 1) * W.N + clamp(i, 0, W.N - 1)] > 110) k++; } return k / n; }

// ---- 会話 --------------------------------------------------------------
let line = null;
function talk(lines, o = {}) {
  F.setFiring(false); F.setAds(false); F.setDive(false); S.G.dive = false; hush(); S.mode = 'talk'; drop();
  return new Promise(r => { line = { list: lines, i: -1, n: 0, o, done: r }; next(); });
}
function next() {
  if (++line.i >= line.list.length) { const { done } = line; line = null; $('talk').hidden = true; S.mode = 'play'; return done(); }
  const [who, text] = line.list[line.i]; line.who = who; line.n = 0; line.text = text.replaceAll('{me}', save.name || 'キミ').replaceAll('{n}', line.o.n ?? '');
  const c = CAST[who]; $('talk').hidden = false; $('talk').className = who ? '' : 'nar'; $('talkN').textContent = NAMES[who] || c?.name || ''; $('talkN').style.background = TINT[who] || c?.color || ''; $('talkT').textContent = ''; sfx.tap();
}
// セリフを n 文字目まで見せる。残りも透明で置いておき、折り返しの位置が途中で変わらないようにする
function type(n) {
  let at = 0;
  $('talkT').replaceChildren(...line.text.split('\n').map(s => {
    const row = document.createElement('span'), rest = document.createElement('i'), k = Math.max(0, Math.min(s.length, n - at));
    rest.textContent = s.slice(k); row.append(s.slice(0, k), rest); at += s.length + 1; return row;
  }));
}
function tap() { if (!line) return; if (line.n < line.text.length) { line.n = line.text.length; type(line.n); } else next(); }
$('talk').onclick = e => { if (e.target.id !== 'talkS') tap(); };
$('talkS').onclick = () => { if (line) { line.i = line.list.length; next(); } };
addEventListener('keydown', e => { if (S.mode === 'talk' && !e.repeat && ['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); tap(); } });
const black = (on, now) => { const e = $('black'); e.style.transition = now ? 'none' : ''; e.classList.toggle('on', on); return now ? Promise.resolve() : wait(0.55); };

// ---- 左のスティックと「話す」ボタン ------------------------------------------
const stick = { id: null, x: 0, y: 0 };
function drop() { stick.id = null; stick.x = stick.y = 0; $('stick').firstElementChild.style.transform = ''; }
function push(e) { const b = $('stick').getBoundingClientRect(), k = b.width / 2, x = (e.clientX - b.left - k) / k, y = (e.clientY - b.top - k) / k, l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; $('stick').firstElementChild.style.transform = `translate(${stick.x * k * 0.6}px,${stick.y * k * 0.6}px)`; }
$('stick').addEventListener('pointerdown', e => { e.preventDefault(); $('stick').setPointerCapture(e.pointerId); stick.id = e.pointerId; push(e); });
$('stick').addEventListener('pointermove', e => { if (e.pointerId === stick.id) push(e); });
for (const n of ['pointerup', 'pointercancel']) $('stick').addEventListener(n, e => { if (e.pointerId === stick.id) drop(); });
const act = () => { if (walking() && run.near && S.mode === 'play') { sfx.tap(); run.near.run(); } };
$('act').addEventListener('click', act);

// ---- 街の人 ------------------------------------------------------------
class Npc {
  constructor(key, x, z, ry, on) {
    Object.assign(this, { key, x, z, ry, home: ry, grey: on ? 0 : 1, hit: 0, t: rand(0, 9), g: new THREE.Group() }); const c = CAST[key], suit = c.suit === save.suit ? SPARE.find(s => s !== save.suit) : c.suit, me = run;
    this.box = [x, z, 0.22, 0.22, 0, 1.6, 0]; W.extra.push(this.box); W.add(this.g); this.g.position.set(x, 0, z);
    loadFigure(suit).then(() => { if (!ok(me) || this.gone || !figureReady(suit)) return; this.fig = makeCostume(suit, c.color); this.g.add(this.fig.root); });
    this.spot = { p: V3(x, 1.1, z), r: 0.75, on: () => this.grey === 1, ink: () => this.paint() }; run.spots.push(this.spot);
    run.acts.push({ x, z, r: 2, label: () => `${c.name}と話す`, on: () => this.grey < 0.5 && this.say, run: () => this.say() });
  }
  paint() { if (++this.hit < 3 || this.grey < 1) return; this.grey = 0.99; sfx.gift(); W.wave(this.x, this.z, 3.4, 1); fx.confetti(24); charge(0.15); this.woke?.(); }
  tick(dt) {
    if (this.grey < 1 && this.grey > 0) this.grey = Math.max(0, this.grey - dt * 1.4); if (!this.fig) return;
    this.t += dt * (1 - this.grey); const p = standing(this.t), d = far(this.x, this.z), talks = line?.who === this.key, to = d < 3.5 && this.grey < 0.5 ? Math.atan2(W.pos.x - this.x, W.pos.z - this.z) : this.home; this.ry += turn(to - this.ry) * (1 - Math.exp(-dt * 5));
    if (talks) { const s = Math.sin(this.t * 7); p[13].set(0.36, -0.12, 0.12); p[15].set(0.42 + s * 0.04, 0.12 + s * 0.06, 0.24); }
    for (const v of p) if (v) v.y += 1.42; this.fig.pose(p, 1, UP, NEAR, 0, { mood: talks || this.glad ? 'smile' : 'open' }); if (this.fig.u?.grey) this.fig.u.grey.value = this.grey;
    this.g.rotation.y = this.ry; if (this.glad) this.g.position.y = Math.abs(Math.sin(this.t * 5)) * 0.18;
  }
  dispose() { this.gone = true; this.fig?.dispose(); }
}
const charge = x => { if (S.G) F.charge(x); };

// ---- 見回りのママ --------------------------------------------------------
let mama = null;
const walker = () => { const m = makeMama(); W.add(m.root); m.frame.visible = false; m.root.scale.setScalar(0.98); return m; };      // ドアから出てこない、歩くママ
function callMom(path, speed, caught) {
  loadMama(); mama?.root.removeFromParent(); mama = walker();
  run.mom = { path, i: 0, x: path[0][0], z: path[0][1], ry: 0, speed, caught, t: 0, step: 0, calm: 3, fine: figureReady('mama') };
}
const dropMom = () => { mama?.root.removeFromParent(); mama = null; if (run) run.mom = null; };
function momStep(dt) {
  const m = run.mom; if (!m) return; m.t += dt; m.calm -= dt; if (!m.fine && figureReady('mama')) { m.fine = true; mama.root.removeFromParent(); mama = walker(); }
  const [tx, tz] = m.path[m.i], dx = tx - m.x, dz = tz - m.z, l = Math.hypot(dx, dz), d = far(m.x, m.z);
  if (l < 0.15) { m.hold = (m.hold || 0) + dt; if (m.hold > 1.1) { m.hold = 0; m.i = (m.i + 1) % m.path.length; } } else { const s = Math.min(l, m.speed * dt); m.x += dx / l * s; m.z += dz / l * s; m.ry += turn(Math.atan2(dx, dz) - m.ry) * (1 - Math.exp(-dt * 4)); }
  if ((m.step -= dt) <= 0) { m.step = 0.62; if (d < 13) { sfx.step(clamp(1 - d / 14, 0.15, 1)); if (d < 5) fx.shake(3); } }
  const g = Math.sin(m.t * 5); mama.root.position.set(m.x, Math.abs(g) * 0.05, m.z); mama.root.rotation.set(0, m.ry, g * 0.05); mama.pose(1, m.mad ? 1 : 0.15, m.mad ? 'shout' : 'look', m.t);
  const a = Math.atan2(W.pos.x - m.x, W.pos.z - m.z); m.sees = !S.G.dive && d < 9 && (Math.abs(turn(a - m.ry)) < 0.62 || d < 1.3) && W.sees(m, W.pos);
  if (m.calm < 0 && m.sees && walking()) { m.look = (m.look || 0) + dt; if (m.look > 0.35) { m.look = 0; m.calm = 4; m.ry = a; sfx.scold(); fx.shake(16); fx.flash('#ff2a3d', true); m.caught(); } } else m.look = 0;
}
async function sentBack(lines, x, z, yaw) {
  const lost = Math.min(5, R().r.coins); R().r.coins -= lost; await talk(lines.slice(0, 1)); await black(true); W.pos.set(x, 0, z); face(yaw); if (run.mom) { run.mom.x = run.mom.path[0][0]; run.mom.z = run.mom.path[0][1]; run.mom.i = 1; run.mom.calm = 4; } await black(false); await talk(lines.slice(1));
}

// ---- 戦い --------------------------------------------------------------
async function fight({ kinds = [], floor = 1, boss = null, name, sub, at, gift = true, ease = 1 }) {
  goal(null); const G = S.G, q = R(); q.ease = ease;      // ease: 敵の体力。負けるたびに少し下がる
  for (;;) {
    F.setDive(false); G.dive = false; F.clearThings(); field.clear(); W.battle(true); $('ink').replaceChildren(); if (at) run.slide = at; drop();
    q.base = yawOf(camera.quaternion); Object.assign(q, { phase: 'room', queue: [...kinds], boss: null, next: 0.4, danger: false, jobs: [], t: 0 }); q.r.type = boss ? 'mid' : 'fight'; q.r.floor = floor; G.stage = 1 + floor * 0.3; G.ink = 1; G.life = Math.max(G.life, G.max * 0.6);
    if (boss) q.boss = boss; for (let i = 0; i < 2; i++) F.randomCover(i, 1.1);
    S.mode = 'break'; G.wait = 1.9; say(name, sub, 2200); sfx.boom(true); fx.rush(S.inks[1], 0.7);
    const won = await new Promise(r => { run.end = r; }); run.end = null; F.clearThings(); W.battle(false); field.clear(); $('ink').replaceChildren(); q.jobs = [];
    if (won) { W.wave(W.pos.x, W.pos.z, boss ? 14 : 9); q.phase = 'clear'; if (gift) await new Promise(r => { run.after = r; D.reward(!!boss); }); q.phase = 'walk'; S.mode = 'play'; persist(); return; }
    q.phase = 'walk'; q.ease *= 0.85; await black(true); G.life = G.max; await black(false); await talk(L.lost);
  }
}

// ---- 場所を変える ----------------------------------------------------------
async function zone(id, mark, keep) {
  const me = run; me.waits.length = me.timers.length = 0; me.busy = false; me.slide = me.ride = me.stay = me.tip = null; S.story.cue = undefined; S.mode = 'talk'; F.setFiring(false); F.setDive(false); S.G.dive = false; goal(null);      // 前の場所の「待っている続き」は、もう動かさない
  await black(true, !W.zone); $('talk').hidden = true; dropMom();
  for (const n of run.npcs) n.dispose(); run.npcs = []; run.spots = []; run.acts = []; run.things = []; W.extra.length = 0; run.pota?.root.removeFromParent();
  for (;;) { try { await ready(W.enter(id)); break; } catch { say('読みこめませんでした', '電波のよい所で、もう一度ためします', 2500); await wait(3); } }
  if (!ok(me)) return never; W.setInk(S.inks[0]); field.uni.fx.value = 0; const m = Array.isArray(mark) ? mark : W.zone.marks[mark]; W.pos.set(m[0], 0, m[1]); mood(id === 'water' ? 0xb0a0ff : 0xc8b8ff, 0x5a4a78, 1.25); room.visible = false; W.setEye(TALL);
  if (keep && save.story.zone === id) unpack(save.story.mask); if (run.pota) W.add(run.pota.root); beacon(); drawMap(); run.at.copy(W.pos); await black(false); S.mode = 'play';
}
function beacon() {
  run.mark = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: 0xffd400 }), a = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 4), m), p = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 7, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.14, side: 2, depthWrite: false }));
  a.rotation.x = Math.PI; a.position.y = 2.35; p.position.y = 3.5; run.mark.add(a, p); run.mark.userData.a = a; run.mark.visible = false; W.add(run.mark);
}

// ---- 小さい地図 ----------------------------------------------------------
let plan = null;
function drawMap() {
  const b = W.zone.box, k = 6; plan = document.createElement('canvas'); plan.width = b[2] * k; plan.height = b[3] * k; const x = plan.getContext('2d'); x.fillStyle = '#5b5480'; x.fillRect(0, 0, plan.width, plan.height); x.fillStyle = '#17211f';
  for (const s of W.zone.solids) { x.save(); x.translate((s[0] - b[0]) * k, (s[1] - b[1]) * k); x.rotate(-s[4]); x.fillRect(-s[2] * k, -s[3] * k, s[2] * 2 * k, s[3] * 2 * k); x.restore(); }
}
function mapStep() {
  const c = $('map'), x = c.getContext('2d'), n = c.width, k = 6, z = 1.35, b = W.zone.box, y = yawOf(camera.quaternion); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#17211f'; x.fillRect(0, 0, n, n);
  x.translate(n / 2, n / 2); x.rotate(y); x.scale(z, z); x.drawImage(plan, -(W.pos.x - b[0]) * k, -(W.pos.z - b[1]) * k);
  const dot = (px, pz, col, r = 6) => { let u = (px - W.pos.x) * k, v = (pz - W.pos.z) * k; const l = Math.hypot(u, v), lim = n / 2 / z - 9; if (l > lim) { u *= lim / l; v *= lim / l; } x.fillStyle = col; x.beginPath(); x.arc(u, v, r, 0, 7); x.fill(); };
  for (const a of run.npcs) if (a.grey < 0.5) dot(a.x, a.z, '#ffffff', 4); if (run.mom) dot(run.mom.x, run.mom.z, '#ff3d5a', 7); if (run.goal?.x !== undefined) dot(run.goal.x, run.goal.z, '#ffd400', 7);
  x.setTransform(1, 0, 0, 1, n / 2, n / 2); x.fillStyle = S.inks[0]; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -12); x.lineTo(9, 9); x.lineTo(0, 4); x.lineTo(-9, 9); x.closePath(); x.stroke(); x.fill();
}

// ---- 毎フレーム ------------------------------------------------------------
const walking = () => R()?.phase === 'walk' && !run.slide;
const under = () => [...W.zone.solids, ...W.extra].some(s => s[6] > 0.6 && s[6] <= 1.7 && Math.abs(W.pos.x - s[0]) < s[2] + 0.36 && Math.abs(W.pos.z - s[1]) < s[3] + 0.36);
const inkAt = new THREE.Vector3();
function hits(d) { let t = W.ray(d), s = null; for (const q of run.spots) { if (!q.on()) continue; const p = q.p, x = p.x - W.pos.x, y = p.y - W.EYE, z = p.z - W.pos.z, a = x * d.x + y * d.y + z * d.z, b = Math.sqrt(Math.max(0, x * x + y * y + z * z - a * a)); if (a > 0.2 && a < t + q.r && b < q.r) { t = Math.max(0.4, a - q.r * 0.4); s = q; } } return [t, s]; }
function frame(dt) {
  if (!run || !W.zone) { jobs(dt); return; } const G = S.G, q = R(), on = walking() && S.mode === 'play', me = run;
  if (line) { const old = line.n | 0; line.n = Math.min(line.text.length, line.n + dt * 34); if ((line.n | 0) !== old || !$('talkT').textContent) type(Math.ceil(line.n)); $('talk').classList.toggle('end', line.n >= line.text.length); }
  if (run.slide) { const [x, z] = run.slide, k = 1 - Math.exp(-dt * 4); W.pos.x += (x - W.pos.x) * k; W.pos.z += (z - W.pos.z) * k; if (far(x, z) < 0.05 || !live()) run.slide = null; }
  if (run.ride) { if (S.mode === 'play') run.ride(dt); } else { const low = under(), eye = W.EYE + ((G.dive && on || low ? LOW : TALL) - W.EYE) * (1 - Math.exp(-dt * 11)); W.setEye(low ? Math.min(eye, 0.95) : eye); }
  if (on && !run.ride) {
    let x = stick.x, y = stick.y; if (keys.KeyW) y -= 1; if (keys.KeyS) y += 1; if (keys.KeyA) x -= 1; if (keys.KeyD) x += 1; const l = Math.hypot(x, y);
    if (l > 0.12) { const k = Math.min(1, l) / l * (G.dive ? DIVE : WALK) * dt, a = yawOf(camera.quaternion), c = Math.cos(a), s = Math.sin(a); W.walk(W.pos, (x * c + y * s) * k, (-x * s + y * c) * k); run.foot = (run.foot || 0) + dt * Math.min(1, l); if (run.foot > 0.42) { run.foot = 0; if (!G.dive) sfx.step(0.05); } }
    G.life = Math.min(G.max, G.life + dt * 5);
    let best = null, bd = 9; const ax = -Math.sin(yawOf(camera.quaternion)), az = -Math.cos(yawOf(camera.quaternion)); for (const a of run.acts) { const d = far(a.x, a.z); if (d < a.r && d < bd && a.on() && (d < 0.8 || ((a.x - W.pos.x) * ax + (a.z - W.pos.z) * az) / d > 0.35)) { best = a; bd = d; } }
    run.near = best;
  }
  if (run.ride) run.near = null; $('diveB').hidden = !!run.ride;
  const b = on && run.near; $('act').hidden = !b; if (b) { const t = run.near.label(); if ($('act').textContent !== t) $('act').textContent = t; } document.body.classList.toggle('walk', R().phase === 'walk'); document.body.classList.toggle('talks', S.mode === 'talk'); $('stick').hidden = $('map').hidden = R().phase !== 'walk' || !!run.ride;
  for (const n of run.npcs) n.tick(dt); for (const o of run.things) o(dt); if (S.mode === 'play' || run.show) momStep(dt); if (!ok(me)) return;
  const g = run.goal; run.mark.visible = !!g && g.x !== undefined && S.mode === 'play' && walking() && far(g.x, g.z) > 2.4; if (run.mark.visible) { run.mark.position.set(g.x, 0, g.z); run.mark.userData.a.position.y = 2.35 + Math.sin(S.clock * 4) * 0.12; run.mark.userData.a.rotation.y = S.clock * 2; }
  potaStep(dt); W.frame(dt); if (walking() && (run.mapT = (run.mapT || 0) - dt) <= 0) { run.mapT = 0.08; mapStep(); }
  jobs(dt);
}
function jobs(dt) {
  const me = run; if (!me) return;
  for (const t of [...me.timers]) if ((t[0] -= dt) <= 0) { me.timers.splice(me.timers.indexOf(t), 1); t[1](); }
  if (S.mode === 'play' && R()?.phase === 'walk') for (const w of [...me.waits]) if (w[0]()) { me.waits.splice(me.waits.indexOf(w), 1); w[1](); }
}
function potaStep(dt) {
  const p = run.pota; if (!p) return; p.root.visible = !!run.with; const y = yawOf(camera.quaternion), t = line?.who === 'p', wide = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect), a = y + (t ? 0.04 : Math.min(0.5, wide * 0.66)), d = Math.min(t ? 1.4 : 2.1, Math.max(0.7, W.ray({ x: -Math.sin(a), y: 0, z: -Math.cos(a) }) - 0.3));
  if (run.stay) run.at.lerp(run.stay, 1 - Math.exp(-dt * 6)); else run.at.lerp(inkAt.set(W.pos.x - Math.sin(a) * d, W.EYE - (t ? 0.04 : 0.24) + Math.sin(S.clock * 2.2) * 0.05, W.pos.z - Math.cos(a) * d), 1 - Math.exp(-dt * (t ? 8 : 5)));
  p.root.position.copy(run.at); p.root.rotation.y = Math.atan2(W.pos.x - run.at.x, W.pos.z - run.at.z); p.root.visible &&= !(R().phase === 'room' && !t); p.tick(dt, { talk: t && line.n < line.text.length, scared: !!run.mom && far(run.mom.x, run.mom.z) < 8, happy: run.glad });
}
const hooks = {
  walking, frame,
  paint(d, r) { if (run.ride) return void run.shots++; const [t, s] = hits(d), p = inkAt.set(W.pos.x + d.x * t, Math.max(0.02, W.EYE + d.y * t), W.pos.z + d.z * t); W.splat(p, clamp(r * t * 1.15, 0.45, 1.5)); run.shots++; charge(0.004); s?.ink(); },
  reach: d => { if (!walking()) return 6.5; const [t, s] = hits(d); if (run.ride) s?.ink(); return t; },      // 乗り物の上では、撃ったしゅんかんに当たりを決める
  own: () => !run.ride && (W.coloured(W.pos.x, W.pos.z) || under()),
  tune: () => R().phase === 'room' && R().r.type === 'mid' ? 'boss' : R().phase === 'room' ? 'dungeon' : run.mom?.sees ? 'mama' : W.zone?.id === 'water' ? 'funk' : W.zone?.id === 'school' ? 'school' : W.zone?.id === 'park' ? 'park' : W.dawning() ? 'dawn' : W.zone?.id === 'box' ? 'box' : 'calm',
  key(e) { if (e.repeat || !walking()) return false; if (e.code === 'KeyE') { act(); return true; } if (e.code === 'KeyC') { F.setDive(!S.diving); return true; } return false; },
  points: () => { const g = run.goal; return !walking() || g?.x === undefined ? [] : [[V3(g.x - W.pos.x, 0, g.z - W.pos.z), '#ffd400']]; },
  next() { const r = run.after; run.after = null; if (r) r(); else S.mode = 'play'; },
  won() { run.end?.(true); },
  lost() { const r = run.end; if (!r) return; F.setFiring(false); S.mode = 'talk'; fx.shake(18); sfx.down(); r(false); },
  meters() { const q = R(), g = run.goal, b = q.boss && typeof q.boss === 'object' ? q.boss : null; if (R().phase !== 'walk') return ['コイン', String(q.r.coins), b ? 'BOSS' : `のこり${D.left()}`, b ? fx.bossName(b.kind) : '色をとりもどせ', b ? b.hp / b.max : null];
    return ['コイン', String(q.r.coins), g ? g.x === undefined ? '！' : `${Math.max(1, Math.round(far(g.x, g.z)))}m` : '♪', g ? g.text : '自由に歩こう']; },
  tip() { const m = run.mom; if (run.tip) return run.tip; return S.G.dive ? ['かくれている', false] : m?.sees ? ['見つかる！ もぐって！', true] : m && far(m.x, m.z) < 9 ? ['ママが近い！', true] : ['', false]; },
  stop,
};
export function stop() {
  if (!run) return; const me = run; me.alive = false; run = null; line = null; S.story = null; for (const n of me.npcs) n.dispose(); me.pota?.dispose(); mama?.root.removeFromParent(); mama = null; W.extra.length = 0; W.battle(false); W.leave(); drop();
  $('staff')?.remove(); document.body.classList.remove('walk', 'talks', 'roll'); for (const id of ['talk', 'act', 'stick', 'map']) $(id).hidden = true; $('black').classList.remove('on'); room.visible = !S.ar;
}

// ---- 始める ------------------------------------------------------------
// ブキはシューターに決めてある。まとめてぬるブキだと、1つずつ撃つしかけが解けないため
export function startStory(cont) {
  if (!cont || !progress()) { const { f: old = {}, done } = save.story || {}; save.story = { step: 'home', f: { best: old.best || 0 }, ...(done ? { done } : {}) }; }
  const s = save.story; s.f ||= {}; soloInks(); const G = fresh('dungeon', 'blaster'); const max = clamp(s.max || 100 + D.up('heart') * 15, 100, 400);
  D.setRun({ floor: 1, type: 'fight', at: 'room', life: max, max, coins: clamp(s.coins || 0, 0, 9999), perks: s.perks && typeof s.perks === 'object' ? { ...s.perks } : {}, weapon: G.wid, kills: 0, doors: null, night: 1, dice: D.up('reroll') });
  run = { alive: true, waits: [], timers: [], npcs: [], spots: [], acts: [], things: [], at: V3(), shots: 0 }; R().phase = 'walk'; S.story = hooks; G.wait = 0; S.mode = 'talk'; $('diveB').hidden = false; room.visible = false; black(true, true);
  run.pota = makePota(); run.pota.root.scale.setScalar(0.25); run.with = s.step !== 'home'; const me = run; play(s.step).catch(e => { if (ok(me)) console.error(e); });
}
async function play(step) {
  const from = step; if (step === 'home') { await house(); step = 'town'; }
  const back = from === step && step !== 'home';
  if (step === 'town' || step === 'drops') { await town(back); step = 'water1'; }
  if (step.startsWith('water') || step === 'rest') { await water(back ? step : 'water1'); step = 'free'; await ending(); return; }
  if (step === 'attic' || step === 'box' || step === 'morning') return final(step);
  if (step === 'park') return park(true);
  if (step === 'school' || step === 'art') return school(true);
  await town(true, true);
}

// ==== 序章：家 ====
async function house() {
  run.with = false; await zone('house', 'bed'); face(0); await talk(L.open); persist('home'); await talk(L.wake);
  const [bx, bz] = W.zone.marks.box; run.stay = V3(bx, 0.35, bz); goal('おもちゃ箱を見る', bx, bz); await until(() => far(bx, bz) < 1.9); run.with = true; run.at.copy(run.stay); goal(null); sfx.gift();
  await talk(L.meet); run.stay = null; await talk(L.shoot); run.shots = 0; goal('床やかべに撃つ'); await until(() => run.shots >= 5); await wait(0.6); goal(null); await talk(L.shot);
  const [ex, ez] = W.zone.marks.exit, [mx, mz] = W.zone.marks.mama; goal('ろうかへ出る', mx, mz + 0.6); await until(() => W.pos.z < -3.4); await talk(L.hall); goal('足もとの床をぬる'); await until(() => W.coloured(W.pos.x, W.pos.z));
  for (;;) {
    await talk(L.mama1); goal('もぐってかくれる'); run.show = true; callMom([[mx, mz], [clamp(W.pos.x + 0.9, 2, 8), W.pos.z], [mx, mz]], 1.0, () => { run.got = true; }); run.mom.calm = 3.6; run.got = false; await until(() => run.got || run.mom.i === 2 && far(run.mom.x, run.mom.z) > 0.6 && Math.hypot(run.mom.x - mx, run.mom.z - mz) < 0.5);
    run.show = false; if (!run.got) break; await talk(L.caught1.slice(0, 1)); await black(true); dropMom(); W.pos.set(0, 0, 0.8); await black(false); await talk(L.caught1.slice(1)); goal('ろうかへ出る', mx, mz + 0.6); await until(() => W.pos.z < -3.4 && W.coloured(W.pos.x, W.pos.z));
  }
  F.setDive(false); dropMom(); await talk(L.hid); goal('げんかんへ', ex, ez); await until(() => far(ex, ez) < 1.2); await talk(L.leave); W.wave(ex, ez, 14); await wait(1);
}

// ==== 第1章：街 ====
const DUCKS = [[-3.62, 1.98, 6.85], [3.62, 0.55, 20], [5, 0.75, -23], [0, 2.2, -34], [-14.6, 0.02, -6.3]], BOX = [[-13.6, 2.6], [10, -10.3], [10.2, -39]];
// 足もとの高さ。場所ごと目の高さだけ下げてあるので、いったん外して測る
const sole = root => { const p = root.parent; root.removeFromParent(); root.updateMatrixWorld(true); const y = new THREE.Box3().setFromObject(root).min.y; p?.add(root); return y; };
const PARK = [-19, -12.6, -7, 4], drops = () => ['blue', 'pink', 'yellow'].filter(k => f()[k]).length;
function chest(key, x, z, n) {
  const c = makeChest(); c.root.scale.setScalar(0.9); c.root.position.set(x, 0, z); W.add(c.root); c.root.position.y -= sole(c.root); let t = 0;
  run.things.push(dt => { c.root.visible = !f()[key]; }); W.extra.push([x, z, 0.3, 0.25, 0, 0.7, 0]);
  run.acts.push({ x, z, r: 1.8, label: () => 'あける', on: () => !f()[key], run: () => { f()[key] = 1; D.coins(n); sfx.gift(); fx.confetti(30); say('宝箱だ！', `コインを${n}枚みつけた`, 1500); W.extra.splice(W.extra.findIndex(q => q[0] === x && q[1] === z), 1); persist(); } });
}
function duck(i) {
  if (f()['duck' + i]) return; const [x, y, z] = DUCKS[i], m = makeDuck(); m.root.scale.setScalar(0.42); m.root.position.set(x, 0, z); W.add(m.root); const y0 = y - sole(m.root); let t = rand(0, 9), out = 0;
  run.things.push(dt => { if (!m.root.parent) return; t += dt; m.root.position.y = y0 + Math.abs(Math.sin(t * 2.4)) * 0.05 + out * 3; m.root.rotation.y = Math.atan2(W.pos.x - x, W.pos.z - z); if (out && (out += dt * 1.6) > 1.6) W.drop(m.root); });
  run.spots.push({ p: V3(x, y + 0.25, z), r: 0.5, on: () => !out, ink: () => { out = 0.01; f()['duck' + i] = 1; f().ducks = (f().ducks || 0) + 1; sfx.gift(); D.coins(6); say('アヒルをつかまえた！', `${f().ducks} / 5羽`, 1400); told(); persist(); } });
}
function told() { for (const t of check()) say('称号ゲット！', t.replace(/^称号|を手に入れた！$/g, ''), 2200); }
function star(i, done) {
  const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + Math.PI / 2, r = k % 2 ? 0.17 : 0.38; s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelSize: 0.04, bevelThickness: 0.04 }), new THREE.MeshStandardMaterial({ color: 0xffc42a, emissive: 0xffa000, emissiveIntensity: 0.55, roughness: 0.35 })), p = V3(); W.add(m); let t = i * 2.1, on = true;
  run.things.push(dt => { if (!on) return; t += dt * 0.5; p.set(Math.cos(t) * 5, 3.3 + i * 0.5 + Math.sin(t * 3) * 0.4, -33 + Math.sin(t) * 5); m.position.copy(p); m.rotation.y += dt * 3; });
  run.spots.push({ p, r: 0.65, on: () => on, ink: () => { on = false; W.drop(m); sfx.combo(2 + i); fx.confetti(20); D.coins(3); done(); } });
}
async function town(back, free) {
  const s = save.story, F0 = f(), at = back && s.zone === 'town' && Number.isFinite(s.x) ? [s.x, s.z] : HOME; await zone('town', at, back); face(back && s.zone === 'town' ? s.yaw || 0 : 0); run.with = true;
  const mk = W.zone.marks, people = {}, put = (k, id, side) => { const [x, z, ry] = mk[id], n = new Npc(k, x + Math.sin(ry) * 0.75, z + Math.cos(ry) * 0.75 + side, ry, F0[k] || free); run.npcs.push(n); return people[k] = n; };
  put('bread', 'd_bread', -1); put('disc', 'd_disc', -1); put('flower', 'd_flower', -1); put('game', 'd_game', -1); put('fruit', 'e_23', -1); put('clock', 'e_10', -1); [0, 1, 2, 3, 4].forEach(duck); BOX.forEach(([x, z], i) => chest('box' + i, x, z, 15 + i * 5));
  const { bread, disc, flower, clock, game, fruit } = people, line1 = (n, first, later) => { n.woke = async () => { F0[n.key] = 1; await wait(0.5); await talk(first); persist(); }; n.say = () => talk(later(), { n: 5 - (F0.ducks || 0) }); };
  line1(bread, L.baker1, () => F0.done ? L.bread9 : L.bread); line1(disc, L.disc1, () => F0.blue ? L.disc9 : L.disc2); line1(flower, L.flower1, () => F0.pink ? L.flower9 : L.flower2); line1(clock, L.clock1, () => F0.yellow ? L.clock9 : L.clock2); line1(game, L.game1, () => (F0.ducks || 0) >= 5 ? L.game9 : L.game2); line1(fruit, L.fruit1, () => L.fruit2);
  const [sx, sz, sr] = mk.d_duck; run.acts.push({ x: sx + Math.sin(sr) * 0.4, z: sz, r: 1.8, label: () => 'アヒル商店に入る', on: () => !!F0.bread, run: () => D.shop() });
  const [lx, lz] = mk.water; run.acts.push({ x: lx + 1, z: lz, r: 3, label: () => 'フタを調べる', on: () => true, run: () => { if (free) return dive2(); drops() < 3 ? talk(L.lid0, { n: drops() }) : run.open?.(); } });
  let pct = 0; run.things.push(dt => { if ((pct -= dt) > 0) return; pct = 1.5; const n = Math.round(share(-3, 3, -20, 25) * 100); if (n > (F0.best || 0)) { const was = F0.best || 0; F0.best = n; if (was < 60 && n >= 60) told(); } });
  if (free) return walkAround(people);
  if (!F0.bread) { const n = bread; if (!back) await talk(L.town); goal('動かない人のところへ', n.x, n.z); await until(() => far(n.x, n.z) < 3.4 || F0.bread); if (!F0.bread) { await talk(L.baker0); goal('インクをかける', n.x, n.z); } await until(() => F0.bread); await wait(1.2); } else await talk(L.back);
  persist('drops'); const me = run, momOn = () => callMom([[0.6, -19], [-0.8, 0], [0.8, 17], [-0.6, 0]], 1.5, () => sentBack(L.ma, ...HOME, 0)); if (F0.yellow) momOn();
  // 3つのしずく。どこから始めてもいい
  const busy = async fn => { me.busy = true; await fn(); me.busy = false; };
  const near = () => {                 // いちばん近い用事
    const l = []; for (const n of [disc, flower, clock]) if (!F0[n.key]) l.push([`${CAST[n.key].name}を助ける`, n.x, n.z]);
    if (F0.disc && !F0.blue) l.push(['広場のスニーカーと戦う', 0, -27]); if (F0.flower && !F0.pink) l.push([`公園をぬる ${Math.min(99, Math.round(share(...PARK) / 0.6 * 100))}%`, -15.6, -1.6]); if (F0.clock && !F0.yellow) l.push(['広場の星を撃つ', 0, -33]);
    return l.length ? l.sort((a, b) => far(a[1], a[2]) - far(b[1], b[2]))[0] : ['水路のフタへ', lx, lz];
  };
  let gt = 0, stars = 0; run.things.push(dt => { if ((gt -= dt) > 0 || !walking() || me.busy) return; gt = 1; const [t, x, z] = near(); run.goal = { text: t, x, z }; });
  if (!F0.yellow) for (let i = 0; i < 3; i++) star(i, () => { stars++; if (stars < 3) say('ねじまきの星！', `あと${3 - stars}つ`, 1200); });
  while (drops() < 3) {
    const ev = await new Promise(r => { me.waits.push([() => { if (me.busy || !walking()) return false; const e = F0.disc && !F0.blue && W.pos.z < -24 ? 'blue' : F0.flower && !F0.pink && W.pos.x < -10 && share(...PARK) > 0.6 ? 'pink' : F0.clock && !F0.yellow && stars >= 3 ? 'yellow' : null; if (e) me.ev = e; return !!e; }, () => r(me.ev)]); });
    await busy(async () => {
      if (ev === 'blue') { await fight({ kinds: ['sneaker', 'sneaker', 'slime', 'sneaker', 'sneaker'], floor: 1, name: '古いスニーカー', sub: '向きを変えて、よくねらおう', at: [0, -27.5] }); F0.blue = 1; await talk(L.discWin); }
      if (ev === 'pink') { await talk(L.flowerAmb); await fight({ kinds: ['ghost', 'ghost', 'slime', 'ghost', 'ghost'], floor: 2, name: '公園のおばけ', sub: '見えるときに撃とう', at: [-15.4, -1.4] }); F0.pink = 1; W.wave(-16, -2, 9); await wait(1.2); await talk(L.flowerWin); }
      if (ev === 'yellow') { F0.yellow = 1; sfx.boom(true); fx.shake(8); W.wave(0, -40, 14); await talk(L.clockWin); momOn(); }
      sfx.gift(); say('色のしずく', `${drops()} / 3`, 1500); persist();
    });
  }
  await new Promise(r => { me.open = r; }); me.open = null; dropMom(); await talk(L.lid1); persist('water1');
}
function walkAround(people) {
  W.flood(1); for (const n of run.npcs) n.glad = true; goal(null); if (save.story.done > 1) for (const k in people) { const old = people[k].say; let i = 0; people[k].say = () => i++ % 2 ? old() : talk(L[k + (save.story.done > 3 ? '12' : save.story.done > 2 ? '11' : '10')]); }
  persist('free'); quest(people); quest3(people); quest4(); if (save.story.done > 3) { W.dawn(1); mood(0xfff2dc, 0xa08c98, 1.7); } talk(save.story.done > 3 ? L.free4 : save.story.done === 2 && !f().tk && !f().boat ? L.free3 : save.story.done === 1 && f().key !== 2 ? L.free2 : L.free);
}
async function dive2() { await zone('water', 'start'); W.flood(1); S.mode = 'play'; run.acts.push({ x: 0, z: 2.1, r: 1.7, label: () => '街へもどる', on: () => true, run: () => town(true, true) }, { x: 0, z: -62.5, r: 4, label: () => 'スライムDJと話す', on: () => true, run: () => talk(L.dj9) }); chest('secret', -10.4, -21, 30); goal('地下ライブへ', 0, -62.5); vent(); }

// ==== 第1章：地下水路 ====
const vent = () => W.extra.push([-6.2, -21, 0.35, 0.72, 0, 4, 1]);
// ならんだ的のうち、ねらいにいちばん近い1つだけが反応する（スリーウェイなどで、となりまで当たらないように）
const aimed = (list, p) => { const d = look3(), k = q => { const x = q.x - W.pos.x, y = q.y - W.EYE, z = q.z - W.pos.z; return (x * d.x + y * d.y + z * d.z) / Math.hypot(x, y, z); }; return list.every(q => q === p || k(q) < k(p)); };
// 順番に撃つ的。押しっぱなしで次へ動かしても、さっき当てた的と、通りすぎただけの的は数えない。
// 正しい的 want() はすぐ、ちがう的は、1発ずつ撃ったときか、ねらい続けたときだけ数える
function picker(list, want) {
  let last = -1, cand = -1, since = 0, hit = -9, clock = 0, shots = 0, idle = 9, rest = 9;
  run.things.push(dt => { clock += dt; if (run.shots !== shots) { shots = run.shots; rest = idle; idle = 0; } else idle += dt; });
  const tap = i => {
    if (!aimed(list, list[i]) || i === last) return false;
    const first = run.shots !== shots ? idle : rest;          // この弾の前に、どれだけ撃っていなかったか
    if (i !== cand || clock - hit > 0.3) { cand = i; since = clock; } hit = clock;
    if (!want(i) && first < 0.3 && clock - since < 0.4) return false;
    last = i; cand = -1; return true;
  };
  tap.reset = () => { last = cand = -1; }; return tap;
}
function gate(z) {                      // インクのまく。撃ってもこわれない
  const g = new THREE.PlaneGeometry(2.8, 3, 14, 10), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: S.inks[1], roughness: 0.2, side: 2, transparent: true, opacity: 0.9 })), box = [0, z, 1.4, 0.15, 0, 3, 0], a = g.attributes.position; let t = 0, out = 0; m.position.set(0, 1.5, z); W.add(m); W.extra.push(box);
  run.things.push(dt => { if (!m.parent) return; t += dt; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 4 + t * 2) * 0.05 + Math.sin(a.getY(i) * 3 - t * 3) * 0.05); a.needsUpdate = true; g.computeVertexNormals(); if (out && (out += dt) > 0) { m.scale.y = Math.max(0.01, 1 - out * 1.2); m.position.y = 1.5 * m.scale.y; if (out > 0.85) W.drop(m); } });
  return () => { if (out) return; out = 0.01; sfx.splat(); W.extra.splice(W.extra.indexOf(box), 1); };
}
async function simon() {
  const cols = [0xff5a5a, 0xffd21a, 0x3fe08a, 0x4db4ff], lamps = [-1.35, -0.45, 0.45, 1.35].map((x, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 14), new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: 0.12, roughness: 0.3 })); m.position.set(x, 3.75, -49.6); W.add(m); return { m, k: 0 }; });
  const me = run, lit = i => { lamps[i].k = 1; sfx.combo(2 + i); }; let got = null; run.things.push(dt => { for (const l of lamps) { l.k = Math.max(0, l.k - dt * 1.8); l.m.material.emissiveIntensity = 0.12 + l.k * 1.6; l.m.scale.setScalar(1 + l.k * 0.25); } });
  let next = -1; const tap = picker(lamps.map(l => l.m.position), i => i === next); lamps.forEach((l, i) => { run.spots.push({ p: l.m.position, r: 0.44, on: () => !!got, ink: () => { if (tap(i)) { lit(i); got(i); } } }); });
  for (const n of [3, 4]) for (;;) {
    const seq = []; while (seq.length < n) { const v = Math.floor(rand(0, 4)); if (v !== seq.at(-1)) seq.push(v); } me.seq = seq; goal('光る順番をおぼえる'); await wait(0.9); for (const i of seq) { lit(i); await wait(0.72); }
    goal(`光った順に撃つ（${n}つ）`); let good = true; tap.reset(); for (let k = 0; k < n && good; k++) { next = seq[k]; const i = await new Promise(r => { got = r; }); got = null; if (!ok(me)) return never; good = i === seq[k]; } if (good) { sfx.clear(); break; } sfx.empty(); await talk(L.simonNo);
  }
}
async function water(from) {
  const F0 = f(), start = { water1: 'start', water2: [0, -30], rest: 'rest' }[from]; await zone('water', start, from === save.story.step && save.story.zone === 'water'); face(0); vent(); chest('secret', -10.4, -21, 30); run.acts.push({ x: 0, z: 2.1, r: 1.6, label: () => 'はしごをのぼる', on: () => true, run: () => talk([['p', 'もどるのは、曲の正体を見つけてからにしよう。']]) });
  if (from === 'water1') {
    persist('water1'); const open = gate(-27.2); await talk(L.water); goal('水路の奥へ', 0, -20); await until(() => W.pos.z < -17.2); await talk(L.gate1); await fight({ kinds: ['slime', 'sneaker', 'slime', 'ghost', 'slime', 'sneaker'], floor: 2, name: '色のない物たち', sub: '全部たおして、元にもどそう', at: [0, -20.5] });
    open(); persist('water2'); await talk(L.after1); from = 'water2';
  } else if (from !== 'rest') await talk(L.back);
  let sec = false; run.things.push(() => { if (!sec && !F0.sec && W.pos.x < -7 && walking()) { sec = true; F0.sec = 1; talk(L.secret); } });
  if (from === 'water2') {
    const open = gate(-50.2); goal('ろうかを進む', 0, -40.6); await until(() => W.pos.z < -28.4); await talk(L.mama2); callMom([[0, -37.6], [0, -29.4]], 1.15, () => sentBack(L.ma2, 0, -25.5, 0)); await until(() => W.pos.z < -39.6); dropMom(); goal('ランプを調べる', 0, -44); await until(() => W.pos.z < -42);
    await talk(L.simon); await simon(); await talk(L.simonOk); await fight({ kinds: ['ghost', 'slime', 'sneaker', 'ghost', 'slime', 'sneaker', 'ghost'], floor: 3, name: '曲につられた物たち', sub: 'リズムにのって、たおそう', at: [0, -44] }); open(); await talk(L.after2); goal('とびらの先へ', 0, -52.4); await until(() => W.pos.z < -51.6); S.G.life = S.G.max; persist('rest'); await talk(L.rest);
  } else if (from === 'rest') await talk(L.back);
  run.acts.push({ x: 1.6, z: -53, r: 2.4, label: () => 'アヒル商店', on: () => W.pos.z < -50.6, run: () => D.shop() }); { const m = makeDuck(); m.root.scale.setScalar(0.5); m.root.position.set(1.5, 0, -53); W.add(m.root); m.root.position.y -= sole(m.root); m.root.rotation.y = -1.2; }
  goal('曲の聞こえる部屋へ', 0, -60); await until(() => W.pos.z < -58.2); persist(); await talk(L.boss); await fight({ boss: 'dj', floor: 5, name: '巨大スライムDJ', sub: '音の波は、もぐってかわせ', at: [0, -63] }); await talk(L.bossWin);
}
async function ending() {
  const s = save.story, first = !s.done; s.done = Math.max(1, s.done || 0); f().done = 1; await zone('town', [0, -21]); face(Math.PI); W.flood(0); const mk = W.zone.marks;
  [['bread', -1.6, -17], ['disc', 1.5, -16.6], ['flower', -2.5, -15.4], ['clock', 2.4, -15], ['game', -0.6, -15.3], ['fruit', 0.6, -14.8]].forEach(([k, x, z]) => { const n = new Npc(k, x, z, Math.PI, true); n.glad = true; run.npcs.push(n); });
  let k = 0; run.things.push(dt => { if (k < 1) { k = Math.min(1, k + dt / 2.4); W.flood(k); } }); sfx.gift(); await wait(2.6); run.glad = true; await talk(L.end); if (first) { save.bank = (save.bank || 0) + 100; } persist('free'); fx.confetti(140); sfx.clear(); fx.banner('第1章 クリア！', first ? '貯金に100コインもらった' : '眠らない商店街', 'win', 3000); goal(null); await wait(3.4); told(); await wait(1.5); run.glad = false; await town(true, true);
}
// 試験用
export const debug = { get run() { return run; }, tap, skip: () => $('talkS').click(), get line() { return line; }, stick };
