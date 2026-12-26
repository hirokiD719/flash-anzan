// ストーリー 第3章「止まった遊園地」。歩く・話す・戦うしくみは story.js、場所は world/park.*（tools/park.py）
import * as THREE from './vendor/three.module.min.js';
import * as fx from './fx.js';
import * as W from './world.js';
import * as D from './dungeon.js';
import { L } from './script.js';
import { save } from './progress.js';
import { S, say, rand, clamp } from './state.js';
import { face, look } from './view.js';
import { makeDuck, makeMonster } from './monsters.js';
import { loadBeast, beastReady, makeThing } from './beast.js';
import { loadKing } from './king.js';
import { makePota } from './pota.js';
import { sfx } from './sound.js';
import { drawing } from './story2.js';
import { run, V3, far, until, wait, goal, talk, black, zone, fight, callMom, dropMom, sentBack, chest, gate, picker, sole, told, persist, walking, town, never, ok } from './story.js';

const f = () => save.story.f, G = () => S.G, { sin, cos, PI, hypot } = Math, PAL = ['#ff5a6a', '#ffc833', '#3fb0ff', '#8ad04a', '#ff6ab0', '#a77bff'];
const lit = (color, k = 0.4, o = {}) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.35, ...o }), SPH = new THREE.SphereGeometry(1, 18, 12), BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 18);
const part = (g, geo, m, x, y, z, a, b = a, c = a, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(a, b, c); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const act = (x, z, r, label, on, go) => run.acts.push({ x, z, r, label: () => label, on, run: go });
const mk = n => n === 'track' ? W.zone.marks.track : W.zone.marks[n].slice(0, 2), toward = (x, z) => Math.atan2(-(x - W.pos.x), -(z - W.pos.z));
const spin = a => { if (look.sensor) look.offset += a; else look.yaw += a; };       // 乗り物が曲がった分だけ、向きも変える
const push = fn => { run.things.push(fn); return fn; };

// ==== 街：アヒルボート ====
const BOAT = [3.6, -29.6];
export function quest(people) {
  const s = save.story, F0 = f(); if (s.done < 2) return; loadBeast('horse'); loadBeast('bear');
  const me = run, d = makeDuck(), b = d.root, boss = makeDuck(), p = V3(BOAT[0], 0.8, BOAT[1]); W.add(b); W.add(boss.root); boss.root.scale.setScalar(0.5); boss.root.position.set(BOAT[0] - 1.9, 0, BOAT[1] + 0.5); boss.root.position.y -= sole(boss.root); b.scale.setScalar(1.05); b.position.set(BOAT[0], 0, BOAT[1]); const y0 = -sole(b); W.extra.push([...BOAT, 0.9, 0.9, 0, 1.6, 0], [BOAT[0] - 1.9, BOAT[1] + 0.5, 0.3, 0.3, 0, 0.8, 0]);
  let air = F0.boat ? 1 : 0, k = air, t = 0, open = false; b.rotation.y = -0.6;
  push(dt => { t += dt; k += (air - k) * (1 - Math.exp(-dt * 9)); const w = 0.2 + 0.8 * k, z = 1 + sin(t * (k < 0.9 ? 9 : 2.2)) * (k < 0.9 ? 0.03 : 0.015); b.scale.set(1.05 * (1.3 - 0.3 * k), 1.05 * w * z, 1.05 * (1.25 - 0.25 * k)); b.position.y = y0 * w; b.rotation.z = (1 - k) * 0.12; boss.root.rotation.y = Math.atan2(W.pos.x - boss.root.position.x, W.pos.z - boss.root.position.z); });
  act(BOAT[0], BOAT[1], 2.7, 'アヒルボートに乗る', () => !!F0.boat, () => park());
  if (s.done > 2) return; const { flower } = people, near = () => far(...BOAT) < 4.6;
  const ship = async () => {
    if (F0.boat) return goal('アヒルボートに乗る', ...BOAT); if (open) return; open = true; goal('噴水のアヒルボートへ', ...BOAT); await until(near); if (!ok(me)) return never; await talk(L.p2); let n = 0; goal('ボートにインクを入れる', ...BOAT);
    run.spots.push({ p, r: 1.35, on: () => n < 12, ink: () => { n++; air = n / 12; sfx.combo(2 + (n >> 1)); if (n % 3 === 0) sfx.squeak?.(); } }); await until(() => n >= 12); goal(null); sfx.gift(); fx.confetti(40); W.wave(...BOAT, 6); F0.boat = 1; await wait(0.8); await talk(L.p3); persist(); goal('アヒルボートに乗る', ...BOAT);
  };
  const old = flower.say; flower.say = async () => { if (F0.boat) return old(); if (F0.tk) return talk(L.p1b); goal(null); await talk(L.p1); F0.tk = 1; persist(); ship(); };
  if (F0.tk || F0.boat) ship(); else goal('第3章：ハナと話す', flower.x, flower.z);
}

// ==== 遊園地 ====
const RIDES = ['mg', 'mi', 'co'], stamps = () => RIDES.filter(k => f()[k]).length;
const patrol = i => { const p = [[0, 2.7], [6.9, 1.9], [6.9, -11.9], [0, -12.4], [-6.9, -11.9], [-6.9, 1.9]]; callMom([...p.slice(i), ...p.slice(0, i)], 1.4, () => sentBack(L.ma5, 0, 12.4, 0)); };
export async function park(back) {
  const s = save.story, F0 = f(), free = s.done > 2, me = run; loadKing(); const got = Promise.all([loadBeast('horse'), loadBeast('bear')]); run.with = true; s.step = free ? 'free' : 'park';
  await zone('park', !back ? 'dock' : F0.bs ? [-8, -28] : F0.cs ? [0, -23.4] : F0.pf ? [0, 12.6] : F0.pk ? [0, 14.4] : 'dock', back); face(0); await got; if (!ok(me)) return never; const world = { carousel: carousel(), wheel: wheel(), cart: cart() }; if (free) { W.flood(1); world.wheel.on(); world.carousel.wake(); }
  { const d = makeDuck(); d.root.scale.setScalar(1.05); d.root.position.set(3.1, 0, 27.4); d.root.rotation.y = 2.6; W.add(d.root); let t = 0; push(dt => { t += dt; d.root.position.y = 0.42 + sin(t * 1.4) * 0.05; d.root.rotation.z = sin(t * 1.1) * 0.05; }); act(1.3, 27.2, 2.2, '街へもどる', () => true, () => town(true, true)); }
  { const d = makeDuck(); d.root.scale.setScalar(0.42); d.root.position.set(5.7, 0, 8.4); W.add(d.root); d.root.position.y = 1.08 - sole(d.root); d.root.rotation.y = -PI / 2; act(4.5, 8.4, 2, 'アヒル商店・遊園地店', () => true, () => D.shop()); }
  chest('pbox1', -21.8, 5.4, 20); chest('pbox2', -10.75, 0.2, 25); chest('pbox3', -22.6, -29.2, 30); lost();
  if (free) return stroll(world);
  persist('park'); const open = F0.cs ? null : gate(-21); let enter = F0.pk ? null : gate(17); if (back) await talk(L.back);
  if (!F0.pk) { if (!back) await talk(L.pk0); goal('きっぷ売り場へ', ...mk('booth')); await until(() => W.pos.z < 20.8); await talk(L.pk1); enter(); sfx.gift(); F0.pk = 1; persist(); goal('園内へ', 0, 13); await until(() => W.pos.z < 14.6); }
  if (!F0.pf) { await talk(L.pk2); await fight({ kinds: ['sneaker', 'clock', 'lamp', 'sneaker', 'ghost', 'clock', 'sneaker'], floor: 4, name: '忘れ物の大工さん', sub: '荷物を運ぶ、じゃまをするな！', at: [0, 10.4] }); F0.pf = 1; await talk(L.pk3); persist(); }
  if (!F0.cs) {
    act(0, 1.7, 2.6, 'メリーゴーランドを回す', () => !F0.mg && !me.busy, () => { me.ev = 'mg'; }); act(12.9, -6, 2.4, 'コースターに乗る', () => !F0.co && !me.busy, () => { me.ev = 'co'; }); act(0, -19, 2.4, '門を調べる', () => stamps() < 3, () => talk(L.gt0, { n: stamps() })); again(world);
    if (stamps()) patrol(0);
    let gt = 0; push(dt => { if (F0.cs || (gt -= dt) > 0 || !walking() || me.busy) return; gt = 0.8; const l = [['mg', 'メリーゴーランド', 0, 1.6], ['mi', 'ミラーハウス', -11.8, -6], ['co', 'コースター', 12.6, -6]].filter(q => !F0[q[0]]).sort((a, b) => far(a[2], a[3]) - far(b[2], b[3]))[0]; run.goal = l ? { text: `${l[1]} ${stamps()}/3`, x: l[2], z: l[3] } : { text: 'お城の門へ', x: 0, z: -18.6 }; });
    while (stamps() < 3) {
      me.ev = null; await until(() => !me.busy && walking() && (me.ev || (!F0.mi && W.pos.x < -10.9 && W.pos.z > -13 && W.pos.z < 1 && (me.ev = 'mi')))); if (!ok(me)) return never; const k = me.ev; me.busy = true; if (run.mom) run.mom.calm = 9; await ({ mg: () => merry(world.carousel), mi: mirrors, co: () => coaster(world.cart) })[k]();
      F0[k] = 1; sfx.gift(); fx.confetti(60); W.wave(W.pos.x, W.pos.z, 12); fx.banner('スタンプ！', `${stamps()} / 3`, 'clear', 1500); persist(); await wait(1.7); if (!run.mom && stamps() < 3) { await talk(L.mama4); patrol(W.pos.x < -3 ? 1 : 4); } me.busy = false;
    }
    await until(() => W.pos.z < -16.6 && Math.abs(W.pos.x) < 3 && !G().dive); me.busy = true; dropMom(); await talk(L.gt1); open(); fx.shake(6); W.wave(0, -21, 9); F0.cs = 1; persist(); me.busy = false;
  } else again(world);
  if (!F0.bs) {
    goal('お城へ', 0, -30); await until(() => W.pos.z < -23.2); G().life = G().max; const b = stand('bear', 0.95, 0, -33.5, 2.9), n = [-1, 0, 1].map(i => balloon(PAL[i + 1], i * 0.75, 5.4 - Math.abs(i) * 0.2, -33.5)); await until(() => W.pos.z < -25.6); await talk(L.b0); b.off(); n.forEach(W.drop);
    await fight({ boss: 'bear', floor: 7, name: 'くまの団長', sub: '風船を割って、落とそう', at: [0, -28] }); const c = stand('bear', 0.85, 2.2, -32.6); c.d.armor = false; await talk(L.b1); c.d.armor = true; F0.bs = 1; persist();
  } else stand('bear', 0.85, 2.2, -32.6);
  goal('観覧車に乗る', ...mk('wheel')); await new Promise(r => act(...mk('wheel'), 2.6, '観覧車に乗る', () => !me.up, () => { me.up = true; r(); })); goal(null); await talk(L.wh0); await top(world.wheel); await finish(world);
}
export function stand(kind, size, x, z, y = 0) {
  const m = makeMonster(kind, size, kind === 'king' ? '#e85aa8' : S.inks[1]), o = { m, on: true, d: { armor: true, st: 'roam', fuse: 9 } }; m.root.position.set(x, 0, z); W.add(m.root); if (!y) m.root.position.y -= sole(m.root); else m.root.position.y = y; const y0 = m.root.position.y; let t = 0; if (!y) W.extra.push([x, z, 0.6, 0.6, 0, 1.8, 0]);
  push(dt => { if (!o.on) return; t += dt; m.tick(dt, 0, 0, o.d); m.root.rotation.y = Math.atan2(W.pos.x - x, W.pos.z - z); if (y) m.root.position.y = y0 + sin(t * 1.4) * 0.1; }); o.off = () => { o.on = false; W.drop(m.root); m.dispose(); }; return o;
}
const SHINE = new THREE.MeshBasicMaterial({ color: 0xffffff }), KNOT = new THREE.ConeGeometry(1, 1, 10);
function balloon(col, x, y, z, s = 0.42) { const g = new THREE.Group(), m = lit(col, 0.28, { roughness: 0.15 }); part(g, SPH, m, 0, 0, 0, s, s * 1.18, s); part(g, KNOT, m, 0, -s * 1.22, 0, s * 0.2); part(g, SPH, SHINE, -s * 0.38, s * 0.5, s * 0.72, s * 0.13, s * 0.2, s * 0.08); part(g, CYL, SHINE, 0, -s * 2.2, 0, 0.01, s * 2, 0.01); g.position.set(x, y, z); return W.add(g); }

// ---- メリーゴーランド ----
function carousel() {
  const C = mk('horse'), cz = -5, all = beastReady('horse') ? Array.from({ length: 8 }, (_, i) => { const h = makeThing('horse', PAL[i % 6]); h.root.scale.setScalar(0.72); h.u.grey.value = f().mg ? 0 : 1; W.add(h.root); return { h, p: V3(), a: i / 8 * 2 * PI, on: !!f().mg, grey: f().mg ? 0 : 1 }; }) : [], o = { all, v: f().mg ? 0.45 : 0, to: f().mg ? 0.45 : 0, wake() { for (const q of all) q.on = true; o.to = 0.45; } }; let t = 0;
  push(dt => { t += dt; o.v += (o.to - o.v) * (1 - Math.exp(-dt * 1.5)); for (const [i, q] of all.entries()) { q.a += o.v * dt; const r = 3.05, k = Math.min(1, o.v * 3); q.p.set(sin(q.a) * r, 1.45 + sin(t * 2.6 + i * 1.9) * 0.2 * k, cz + cos(q.a) * r); q.grey += ((q.on ? 0 : 1) - q.grey) * (1 - Math.exp(-dt * 6)); const { root, by, u } = q.h; root.position.copy(q.p); root.rotation.y = q.a + PI / 2; root.visible = hypot(q.p.x - W.pos.x, q.p.z - W.pos.z) < 40; u.grey.value = q.grey; by.tail.rotation.x = sin(t * 3 + i) * 0.15 * k; by.body.rotation.x = sin(t * 2.6 + i * 1.9 + 1) * 0.07 * k; } });
  return o;
}
async function merry(c) {
  const me = run; await talk(L.mg0); const left = () => c.all.filter(q => !q.on).length; let time = 0, live = true;
  for (const q of c.all) run.spots.push({ p: q.p, r: 0.52, on: () => live && !q.on && W.sees(W.pos, q.p, 1.3), ink: () => { q.on = true; sfx.combo(2 + 8 - left()); D.coins(1); fx.confetti(8); } });
  push(dt => { if (!live || !walking()) return; time -= dt; c.to = 0.5 + (8 - left()) * 0.05; run.goal = { text: `木馬 ${8 - left()}/8　あと${Math.max(0, Math.ceil(time))}秒` }; });
  for (;;) { time = 50; await until(() => !left() || time <= 0); if (!ok(me)) return never; if (!left()) break; sfx.empty(); c.to = 0.2; await talk(L.mgNo); }
  live = false; goal(null); c.to = 0.45; sfx.clear(); await wait(0.9); await talk(L.mg1);
}

// ---- ミラーハウス：本物のポタは、だれ？ ----
async function mirrors() {
  const me = run; dropMom(); run.with = false; sfx.dive(); await talk(L.mi0); goal('ポタをさがす', ...mk('room')); await until(() => W.pos.x < -17.5); goal(null); run.slide = [-17.75, -6]; await until(() => !run.slide); face(PI / 2);
  let set = []; const clear = () => { for (const q of set) q.b.dispose(); set = []; }, puff = q => { q.out = 1; sfx.splat(); }, spot = (i, n) => -6 + (i - (n - 1) / 2) * (n > 3 ? 0.45 : 0.82), size = () => set.length > 3 ? 0.31 : 0.46, HX = -21.7;
  const fill = n => { clear(); const real = Math.floor(rand(0, n)); set = Array.from({ length: n }, (_, i) => { const b = makePota(); b.root.scale.setScalar(0.01); b.root.position.set(HX, 1.45, spot(i, n)); W.add(b.root); return { b, z: spot(i, n), at: i, p: V3().copy(b.root.position), o: {}, s: 0.01, out: 0, hop: 0 }; }); return real; };
  push(dt => { for (const q of set) { q.s += ((q.out ? 0 : size()) - q.s) * (1 - Math.exp(-dt * 9)); q.b.root.scale.setScalar(Math.max(0.001, q.s)); q.z += (spot(q.at, set.length) - q.z) * (1 - Math.exp(-dt * (q.v || 7))); const mv = spot(q.at, set.length) - q.z; q.hop = Math.max(0, q.hop - dt); q.p.set(HX + clamp(mv * (q.side || 0) * 0.7, -0.4, 0.5), 1.45 + sin(q.hop * 9) ** 2 * 0.35 * (q.hop > 0 ? 1 : 0), q.z); q.b.root.position.copy(q.p); q.b.root.rotation.y = Math.atan2(W.pos.x - q.p.x, W.pos.z - q.p.z); q.b.tick(dt, q.o); } });
  const choose = async (real, text) => {        // 本物を撃つまで。ちがうポタは、消える
    goal(text); let won = false; const tap = picker(set.map(q => q.p), i => i === real), mine = set; mine.forEach((q, i) => run.spots.push(q.spot = { p: q.p, r: mine.length > 3 ? 0.21 : 0.38, on: () => !won && set === mine && !q.out, ink: () => { if (!tap(i)) return; if (i === real) { won = true; q.o.happy = true; sfx.gift(); fx.confetti(30); } else { puff(q); say('ハズレ！', 'それは、かがみだった', 1100); } } }));
    me.pick = mine[real].spot; await until(() => won); if (!ok(me)) return never; me.pick = null; goal(null); mine.forEach((q, i) => { if (i !== real) q.out = 1; }); await wait(0.7);
  };
  let r = fill(3); await wait(0.7); await talk(L.mi1);
  { let t = 0.4, on = true; const q = set[r]; push(dt => { if (!on || !walking()) return; if ((t -= dt) <= 0) { t = 2.6; sfx.step(0.8); fx.shake(4); say('ドス……ドス……', 'ふるえたのは、だれ？', 1000); } q.o.scared = t > 1.1; }); await choose(r, 'ふるえるポタを撃つ'); on = false; q.o.scared = false; } await talk(L.mi1b);
  r = fill(5); set[r].o.happy = true; await talk(L.mi2); set[r].hop = 1.4; await wait(1.8); set[r].o.happy = false; goal('本物から、目をはなさない');
  for (let i = 0; i < 7; i++) { const a = i % 2 ? r : Math.floor(rand(0, 5)); let b = Math.floor(rand(0, 4)); if (b >= a) b++; const A = set[a], B = set[b];[A.at, B.at] = [B.at, A.at]; A.side = 1; B.side = -1; A.v = B.v = 5 + i * 0.5; sfx.tick(); await wait(0.78 - i * 0.03); if (!ok(me)) return never; } await choose(r, '本物のポタを撃つ'); await talk(L.mi2b);
  r = fill(3); await wait(0.5); await talk(L.mi3); { const no = [L.mi3a, L.mi3b].sort(() => Math.random() - 0.5); for (let i = 0; i < 3; i++) { set[i].o.talk = true; set[i].hop = 0.7; await talk([['f', i === r ? L.mi3c : no.pop()]]); set[i].o.talk = false; } } await choose(r, 'いつものポタを撃つ');
  run.at.copy(set[r].p); clear(); run.with = true; run.glad = true; await talk(L.mi4); run.glad = false; const [gx, gz] = mk('glass'); run.stay = V3(gx + 1.3, 1.45, gz + 0.75); await talk(L.mi5);
  const map = drawing(true); map.repeat.set(0.42, 0.58); map.offset.set(0.525, 0.255); const k = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 2.16), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.3, 1.5, 2.3), blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false })); k.position.set(gx + 0.12, 1.85, gz - 0.35); k.rotation.y = PI / 2; W.add(k); let z = 0.01, on = true; push(dt => { if (on) { z += (1 - z) * (1 - Math.exp(-dt * 2)); k.scale.setScalar(z); } });      // かがみの中の、クレヨンの大王
  S.story.cue = null; sfx.dive(); await wait(1.6); await talk(L.mi6.slice(0, 2)); on = false; W.drop(k); sfx.dive(); await talk(L.mi6.slice(2)); S.story.cue = undefined; run.stay = null;
  await black(true); W.pos.set(-7.6, 0, -6); face(-PI / 2); await black(false);
}

// ---- ジェットコースター ----
const EYE = 1.42;
function cart() {
  const g = new THREE.Group(), red = lit('#ff4a5a', 0.2), y = lit('#ffc833', 0.3), n = lit('#1b2442', 0.1), w = lit('#fff4dc', 0.3); part(g, SPH, red, 0, 0.3, -0.75, 0.62, 0.36, 0.55); part(g, BOX, red, 0, 0.34, 0, 1.2, 0.5, 1.3); part(g, BOX, y, 0, 0.62, -0.55, 1.24, 0.08, 0.1); for (const s of [-1, 1]) { part(g, BOX, y, 0.62 * s, 0.42, 0, 0.06, 0.12, 1.4); for (const z of [-0.6, 0.5]) part(g, CYL, n, 0.5 * s, 0.02, z, 0.16, 0.12, 0.16, 0, 0, PI / 2); part(g, SPH, w, 0.24 * s, 0.42, -1.16, 0.12, 0.14, 0.07); part(g, SPH, n, 0.24 * s, 0.42, -1.22, 0.06, 0.08, 0.04); }
  const c = new THREE.CatmullRomCurve3(mk('track').map(p => V3(...p)), true, 'catmullrom', 0.5); c.arcLengthDivisions = 600; const o = { g, c, len: c.getLength(), home: 0, put(u) { const p = c.getPointAt(u), d = c.getTangentAt(u); g.position.set(p.x, p.y + 0.12, p.z); g.rotation.set(0, 0, 0); g.rotation.order = 'YXZ'; g.rotation.y = Math.atan2(-d.x, -d.z); g.rotation.x = Math.asin(clamp(d.y, -1, 1)); return [p, d]; } }; W.add(g); o.home = 4 / o.len; o.put(o.home); return o;
}
async function lap(c, score) {                 // 1周。割った風船の数を返す
  const me = run, from = V3().copy(W.pos), list = []; let u = c.home, gone = 0, last = null, done = false, v = 0, n = 0;
  for (let i = 0; i < 24; i++) { const q = (0.075 + i * 0.0365) % 1, p = c.c.getPointAt(q), d = c.c.getTangentAt(q), s = i % 2 ? 1 : -1, w = 1.9 + (i * 7 % 5) * 0.32, m = balloon(PAL[i % 6], p.x - d.z * s * w, p.y + 1.5 + (i * 5 % 4) * 0.32, p.z + d.x * s * w, 0.46), o = { m, p: m.position, on: true }; list.push(o); run.spots.push({ p: o.p, r: 0.95, on: () => o.on && !done, ink: () => { o.on = false; W.drop(m); n++; sfx.combo(2 + n % 8); fx.confetti(6); D.coins(1); } }); }
  await black(true); c.put(u); const [, d0] = c.put(u); face(Math.atan2(-d0.x, -d0.z)); goal('風船を撃つ'); run.ride = dt => {
    const y = c.c.getPointAt(u).y; v += (Math.min(u < 0.27 ? 4.6 : 4.8 + (14.5 - y) * 0.42, gone > c.len - 9 ? 3 : 99) - v) * (1 - Math.exp(-dt * 1.4)); gone = Math.min(c.len, gone + v * dt); u = (c.home + gone / c.len) % 1; const [p, d] = c.put(u), a = Math.atan2(-d.x, -d.z); W.pos.set(p.x, 0, p.z); W.setEye(p.y + EYE + (v > 7 ? sin(gone * 2.2) * 0.02 : 0));
    if (last !== null) spin(Math.atan2(sin(a - last), cos(a - last))); last = a; if (run.goal) run.goal.text = `風船を撃つ ${n}/${score}`; if (run.mom) run.mom.calm = 9; G().ink = 1; me.rail = (me.rail || 0) + v * dt; if (me.rail > 2.6) { me.rail = 0; sfx.step(0.12); } if (gone >= c.len) done = true;
  };
  run.glad = true; await black(false); await until(() => done); if (!ok(me)) return never; run.glad = false; for (const o of list) if (o.on) W.drop(o.m); goal(null); await black(true); run.ride = null; W.pos.copy(from); W.setEye(1.5); c.put(c.home); face(toward(0, -5)); await black(false); f().cb = Math.max(f().cb || 0, n); told(); return n;
}
async function coaster(c) { await talk(L.co0); for (;;) { const n = await lap(c, 10); say(`風船 ${n}個`, n >= 24 ? 'ぜんぶ割った！' : n >= 10 ? 'すごい！' : '', 1700); if (n >= 10) break; await wait(0.8); await talk(L.coNo); } await wait(1); await talk(L.co1); }
const again = world => {                       // 1度遊んだ乗り物は、何度でも
  const me = run; act(12.9, -6, 2.4, 'もう1回、コースターに乗る', () => !!f().co && !me.busy, async () => { me.busy = true; const n = await lap(world.cart, 24); say(`風船 ${n}個`, n >= 24 ? 'ぜんぶ割った！' : `最高記録 ${f().cb}個`, 1900); persist(); me.busy = false; });
};

// ---- 観覧車 ----
const HUB = [-16, 10.4, -36], RAD = 8.3;
function wheel() {
  const g = new THREE.Group(), cars = [], grey = new THREE.Color(0x4a4a4a), mats = [], m = (c, k = 0.25) => { const x = lit(c, k, { side: 2 }); x.emissiveIntensity = 1; x.userData.c = new THREE.Color(c); x.userData.e = new THREE.Color(c).multiplyScalar(k); mats.push(x); return x; }, rim = m('#ff8ac6'), spoke = m('#fff4dc'), bulb = m('#ffe9a8', 1.6), white = m('#fff4dc'); g.position.set(...HUB); W.add(g); const turn = new THREE.Group(); g.add(turn);
  for (const z of [-1.2, 1.2]) { turn.add(new THREE.Mesh(new THREE.TorusGeometry(RAD, 0.1, 8, 60), rim)); turn.children.at(-1).position.z = z; const r = new THREE.Mesh(new THREE.TorusGeometry(RAD * 0.62, 0.06, 6, 48), rim); r.position.z = z; turn.add(r); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; part(turn, CYL, spoke, cos(a) * RAD / 2, sin(a) * RAD / 2, z, 0.05, RAD, 0.05, 0, 0, a - PI / 2); part(turn, SPH, bulb, cos(a + 0.31) * RAD, sin(a + 0.31) * RAD, z * 1.15, 0.13); part(turn, SPH, bulb, cos(a) * RAD * 0.62, sin(a) * RAD * 0.62, z * 1.15, 0.1); } }
  const bowl = new THREE.LatheGeometry([[0, -0.95], [0.7, -0.92], [0.98, -0.6], [1.02, -0.1], [0.96, -0.1], [0.9, -0.55], [0, -0.8]].map(p => new THREE.Vector2(...p)), 18), roof = new THREE.ConeGeometry(1.2, 0.6, 18, 1, true);
  for (let i = 0; i < 10; i++) { const c = new THREE.Group(), col = m(PAL[i % 6]); c.add(new THREE.Mesh(bowl, col)); part(c, roof, col, 0, 1.55, 0, 1); for (let k = 0; k < 4; k++) part(c, CYL, white, cos(k * PI / 2 + PI / 4) * 0.97, 0.6, sin(k * PI / 2 + PI / 4) * 0.97, 0.03, 1.4, 0.03); part(c, SPH, bulb, 0, 1.9, 0, 0.1); g.add(c); cars.push(c); }
  const o = { g, cars, a: -PI / 2, v: 0, k: 0, to: 0, on() { o.to = 1; o.v = 0.16; } }; let old = -1;
  push(dt => { o.a += o.v * dt; o.k += (o.to - o.k) * (1 - Math.exp(-dt * 1.6)); if (Math.abs(o.k - old) > 0.004) { old = o.k; for (const x of mats) { x.color.copy(x.userData.c).multiplyScalar(o.k); x.emissive.copy(grey).lerp(x.userData.e, o.k); } } turn.rotation.z = o.a; cars.forEach((c, i) => { const a = o.a + i / 10 * 2 * PI; c.position.set(cos(a) * (RAD + 0.05), sin(a) * (RAD + 0.05) + 0.05, 0); c.rotation.z = sin(o.a * 9 + i) * 0.03 * Math.min(1, o.v * 6); }); }); return o;
}
// ゴンドラ0番に乗る。a: 止まる角度
async function board(w) { await black(true); w.a = -PI / 2; w.v = 0; W.pos.set(HUB[0], 0, HUB[2]); run.ride = () => { const p = w.cars[0].position; W.pos.set(HUB[0] + p.x, 0, HUB[2]); W.setEye(HUB[1] + p.y + 0.62); if (run.mom) run.mom.calm = 9; }; face(-0.9); await black(false); }
async function leave(w, x = -13.4, z = -31.4, tx = 0, tz = -36) { await black(true); run.ride = null; W.setEye(1.5); W.pos.set(x, 0, z); face(toward(tx, tz)); w.v = 0.16; await black(false); }
async function top(w) {
  const me = run; S.story.cue = 'calm'; await board(w); w.to = 1; w.v = 0.21; goal('てっぺんへ'); await until(() => w.a > PI / 2 - 0.02); w.v = 0; goal(null); await wait(0.5); face(-2.62); await talk(L.wh1.slice(0, 5)); let lamp = 0, dim = 1; push(dt => { if (dim < 0) return; lamp = clamp(lamp + dt * 0.45 * dim, 0, 1); W.flood(lamp); }); sfx.gift(); await wait(1.6); await talk(L.wh1.slice(5));
  const m = new THREE.MeshBasicMaterial({ map: drawing(true), transparent: true, opacity: 0 }), pic = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.84), m), a = -2.62; pic.position.set(W.pos.x - sin(a) * 3.4, W.EYE + 0.8, W.pos.z - cos(a) * 3.4); pic.rotation.y = a; W.add(pic); let o = 0, to = 0.92; push(dt => { o += (to - o) * (1 - Math.exp(-dt * 1.3)); m.opacity = o; pic.position.y += sin(S.clock * 1.5) * dt * 0.04; }); await wait(1.4); await talk(L.wh2); to = 0; await wait(1.2); W.drop(pic); if (!ok(me)) return never;
  S.story.cue = 'king'; dim = -1; W.flood(0); sfx.siren(); fx.flash('#1b1030', true); fx.shake(14); const x = 0, z = -43.2, k = stand('king', 2.6, x, z, 16.6); let s = 0.01, big = 1; push(dt => { if (!k.on) return; s += (big - s) * (1 - Math.exp(-dt * 3.5)); k.m.root.scale.setScalar(Math.max(0.001, s)); }); face(toward(x, z)); k.d.cast = 1; await wait(1.4); await talk(L.k3); big = 0; sfx.special(); fx.flash('#1b1030', true); await wait(1.2); k.off(); S.story.cue = 'calm'; await talk(L.wh3); w.v = 0.3; goal('下へもどる'); await until(() => w.a > PI * 1.5 - 0.05); goal(null); await leave(w, -3.5, -24.6, -5.5, -42); S.story.cue = undefined;
}
async function finish(world) {
  const me = run, s = save.story; let q = 0; push(dt => { if (q < 1) { q = Math.min(1, q + dt / 2.8); W.flood(q); } }); world.carousel.wake(); sfx.gift(); let t = 0, n = 0; push(dt => { if (n < 40 && (t -= dt) <= 0) { t = rand(0.5, 1.1); n++; bang(); } }); await wait(2.6); if (!ok(me)) return never; run.glad = true; await talk(L.end3); for (let i = 0; i < 3; i++) bang();
  const first = s.done < 3; s.done = Math.max(3, s.done); if (first) save.bank = (save.bank || 0) + 100; persist('free'); fx.confetti(140); sfx.clear(); fx.banner('第3章 クリア！', first ? '貯金に100コインもらった' : '止まった遊園地', 'win', 3000); await wait(3.4); told(); await wait(1.5); run.glad = false; await town(true, true);
}
// 花火
const DOT = new THREE.BufferGeometry(); { const p = []; for (let i = 0; i < 90; i++) { const y = 1 - (i + 0.5) / 45, r = Math.sqrt(1 - y * y), a = i * 2.39996; p.push(cos(a) * r, y, sin(a) * r); } DOT.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
function bang() { const m = new THREE.PointsMaterial({ color: PAL[Math.floor(rand(0, 6))], size: 0.55, transparent: true, depthWrite: false }), o = new THREE.Points(DOT, m); o.position.set(rand(-14, 16), rand(13, 22), rand(-56, -47)); W.add(o); let t = 0; const r = rand(4, 7); push(dt => { if (t > 1.8) return; t += dt; o.scale.setScalar(r * (1 - Math.exp(-t * 3.2)) + 0.01); o.position.y -= dt * t * 0.8; m.opacity = clamp(1.9 - t * 1.05, 0, 1); if (t > 1.8) { W.drop(o); m.dispose(); } }); sfx.boom(false); }

// ---- 落とし物と、クリア後の散歩 ----
const LOST = [[-19.6, 13.6], [10.8, 12.7], [21.6, -5], [-16.1, -12.1], [11.6, -36.4]];
function lost() {
  const M = c => lit(c, 0.35), make = [g => { const m = M('#ff4a5a'); part(g, SPH, m, 0, 0.05, 0, 0.17, 0.2, 0.09); part(g, SPH, m, 0.17, -0.02, 0, 0.06, 0.12, 0.06, 0, 0, -0.6); part(g, CYL, M('#fff4dc'), 0, -0.17, 0, 0.12, 0.1, 0.08); }, g => { const m = M('#ffd21e'); part(g, SPH, m, 0, 0.02, 0, 0.2, 0.17, 0.2); part(g, CYL, m, 0, -0.02, 0.04, 0.32, 0.025, 0.34); part(g, CYL, M('#1b2442'), 0, 0.02, 0, 0.206, 0.04, 0.206); }, g => { const m = M('#ff7ab8'); part(g, KNOT, m, 0, 0.18, 0, 0.36, 0.26, 0.36); part(g, CYL, M('#fff4dc'), 0, -0.08, 0, 0.018, 0.5, 0.018); }, g => { part(g, BOX, M('#a8683a'), 0, -0.06, 0, 0.34, 0.2, 0.26); part(g, CYL, M('#ffc833'), 0, 0.08, 0, 0.08, 0.05, 0.08); part(g, SPH, M('#ff7ab8'), 0, 0.18, 0, 0.07, 0.1, 0.07); }, g => { part(g, BOX, M('#33406a'), 0, 0, 0, 0.36, 0.24, 0.14); part(g, CYL, M('#cfd8e6'), 0, 0, 0.1, 0.09, 0.1, 0.09, PI / 2); part(g, BOX, M('#ff4a5a'), 0.1, 0.14, 0, 0.09, 0.05, 0.08); }];
  LOST.forEach(([x, z], i) => { const key = 'lo' + i; if (f()[key]) return; const g = new THREE.Group(); make[i](g); part(g, new THREE.TorusGeometry(0.42, 0.018, 6, 28), SHINE, 0, -0.35, 0, 1, 1, 1, PI / 2); g.position.set(x, 0.75, z); W.add(g); let t = i; push(dt => { t += dt; g.position.y = 0.78 + sin(t * 2) * 0.07; g.children.forEach((c, k) => { if (k < g.children.length - 1) return; c.scale.setScalar(1 + sin(t * 3) * 0.12); }); g.rotation.y = t * 0.8; });
    act(x, z, 2, '落とし物をひろう', () => !f()[key], async () => { f()[key] = 1; f().los = (f().los || 0) + 1; W.drop(g); sfx.gift(); D.coins(5); await talk(L['l' + (i + 1)]); say('落とし物', `${f().los} / 5`, 1500); if (f().los === 5) { await wait(1); await talk(L.lall); D.coins(50); fx.confetti(90); } told(); persist(); }); });
}
async function stroll(world) {
  const me = run; again(world); stand('bear', 0.85, 2.2, -32.6); act(2.2, -32.6, 3, 'くまの団長と話す', () => true, () => talk(L.t9)); act(-3.1, 19.2, 2.2, '園内放送を聞く', () => true, () => talk(L.o9));
  act(...mk('wheel'), 2.6, '観覧車に乗る', () => !me.busy, async () => { me.busy = true; const w = world.wheel; await board(w); w.v = 0.21; const t0 = w.a; for (let i = 0; i < 5; i++) { await until(() => w.a > PI / 2 + i * 0.3 - 0.4); bang(); } await until(() => w.a - t0 > 2 * PI - 0.05); await leave(w); me.busy = false; });
  goal(null); await talk(L.back3); persist('free');
}
export { act, push, mk, toward, lit };
