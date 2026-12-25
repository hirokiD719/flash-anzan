// ストーリー 第2章「夜の学校」。歩く・話す・戦うしくみは story.js、場所は world/school.*（tools/town.py の Z_school）
import * as THREE from './vendor/three.module.min.js';
import * as fx from './fx.js';
import * as W from './world.js';
import * as D from './dungeon.js';
import * as F from './fight.js';
import { L } from './script.js';
import { save } from './progress.js';
import { S, say, rand, clamp } from './state.js';
import { face } from './view.js';
import { makeDuck, makeMonster } from './monsters.js';
import { loadBeast } from './beast.js';
import { loadKing } from './king.js';
import { sfx } from './sound.js';
import { run, V3, far, until, wait, goal, talk, black, zone, fight, callMom, dropMom, sentBack, chest, gate, aimed, told, persist, walking, town, never, ok } from './story.js';

const f = () => save.story.f, G = () => S.G, lit = (color, k = 0.5) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.3 }), SPHERE = new THREE.SphereGeometry(1, 20, 14);
const ball = (m, r, x, y, z) => { const o = new THREE.Mesh(SPHERE, m); o.scale.setScalar(r); o.position.set(x, y, z); return W.add(o); };
const act = (x, z, r, label, on, go) => run.acts.push({ x, z, r, label: () => label, on, run: go });
const ground = root => { const b = new THREE.Box3().setFromObject(root); root.position.y -= b.min.y; };

// ==== 街：カギをくわえたアヒル ====
const WEST = [-11.4, -41.4];
export function quest(people) {              // 街を自由に歩けるときに呼ばれる
  const F0 = f(), s = save.story, { clock } = people; road();
  if (s.done !== 1) return;
  if (F0.key === 2) return goal('学校へ', ...WEST);
  const go = async () => { goal(null); await talk(F0.key ? L.key1b : L.key1); if (!F0.key) { F0.key = 1; persist(); chase(); } else if (!run.goal) goal('サングラスのアヒルを探す', ...PARK); };
  clock.say = () => F0.key === 2 ? talk(L.clock9) : go(); if (F0.key) chase(); else goal('第2章：チクと話す', clock.x, clock.z);
}
function road() {                            // 広場の西のはしの、道しるべ
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 160; x.fillStyle = '#2f6f9f'; x.roundRect(6, 6, 500, 148, 26); x.fill(); x.strokeStyle = '#fff4dc'; x.lineWidth = 9; x.stroke(); x.fillStyle = '#fff4dc'; x.font = '900 62px Head,Pop,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('← いろは小学校', 256, 84, 450);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 0.08), [0, 1, 2, 3, 4, 5].map(i => new THREE.MeshBasicMaterial(i > 3 ? { map: t } : { color: 0x1b2442 }))), p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 10), new THREE.MeshBasicMaterial({ color: 0x35405e })); b.position.y = 2; p.position.y = 1.1; g.add(b, p); g.position.set(WEST[0] + 0.2, 0, WEST[1] - 1.4); g.rotation.y = 0.5; W.add(g);
  act(...WEST, 2.8, '学校へ行く', () => f().key === 2 || save.story.done > 1, () => school());
}
const PARK = [-15.6, -1.6], RUNS = [[[-12.6, -1.5], [-6, -1.5], [0, -2.5], [0, -20], [2.5, -25]], [[0, -36], [-6, -36], [-9.4, -38.5]]];
async function chase() {
  const me = run, duck = makeDuck(), root = duck.root, key = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xffc22e, emissive: 0xaa7000, emissiveIntensity: 0.5, roughness: 0.25 }), p = V3(), at = V3(PARK[0], 0, PARK[1]); root.scale.setScalar(0.5); W.add(root); ground(root); const y0 = root.position.y;
  { const a = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 20), gold), b = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.07), gold), c = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.07), gold); a.position.x = -0.18; b.position.x = 0.14; c.position.set(0.28, -0.09, 0); key.add(a, b, c); W.add(key); }
  let t = 0, path = null, hits = 0, need = 0, stage = 0, dir = 0, gone = false, home = at.clone();
  run.things.push(dt => {
    if (gone) return; t += dt; let to = Math.atan2(W.pos.x - at.x, W.pos.z - at.z);
    if (path) { const [x, z] = path[0], l = Math.hypot(x - at.x, z - at.z), s = Math.min(l, 6 * dt); to = Math.atan2(x - at.x, z - at.z); if (l < 0.1) { path.shift(); if (!path.length) { path = null; home.copy(at); } } else { at.x += (x - at.x) / l * s; at.z += (z - at.z) / l * s; } }
    else if (stage === 2) { at.x = home.x + Math.sin(t * 2.1) * 1.1; at.z = home.z + Math.sin(t * 1.3) * 0.6; }
    dir += Math.atan2(Math.sin(to - dir), Math.cos(to - dir)) * (1 - Math.exp(-dt * 10)); root.position.set(at.x, y0 + Math.abs(Math.sin(t * (path ? 14 : 5))) * (path ? 0.22 : 0.05), at.z); root.rotation.set(0, dir, path ? Math.sin(t * 14) * 0.16 : 0);
    key.position.set(at.x + Math.sin(dir) * 0.5, root.position.y + 0.1, at.z + Math.cos(dir) * 0.5); key.rotation.y = dir; p.set(at.x, 0.5, at.z); if (run.goal && run.goal.duck) { run.goal.x = at.x; run.goal.z = at.z; }
  });
  run.spots.push({ p, r: 0.6, on: () => !gone && !path && need > 0, ink: () => { hits++; sfx.squeak?.(); fx.confetti(6); } });
  const aim = text => { goal(text, at.x, at.z); run.goal.duck = true; }, near = d => until(() => !path && far(at.x, at.z) < d);
  aim('サングラスのアヒルを探す'); await near(5); if (!ok(me)) return never; await talk(L.key2); path = RUNS[0].map(q => [...q]); stage = 1; aim('アヒルを追いかける');
  await near(9); need = 2; aim('アヒルにインクをかける'); await until(() => hits >= need); say('すばしっこい！', 'まだ、にげる気だ', 1400); sfx.gift(); need = 0; path = RUNS[1].map(q => [...q]); aim('アヒルを追いかける');
  await near(9); stage = 2; hits = 0; need = 4; aim('アヒルにインクをかける'); await until(() => hits >= need); need = 0; stage = 3; goal(null); sfx.gift(); fx.confetti(40); await wait(0.5); await talk(L.key4); f().key = 2; gone = true; W.drop(key); persist(); goal('学校へ', ...WEST);
}

// ==== 古い絵（クレヨンの絵を、その場でかく） ====
function drawing(colour) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), w = c.width = 640, h = c.height = 512; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - 0.5;
  const line = (pts, col, lw = 9, fill) => { x.lineCap = x.lineJoin = 'round'; for (let k = 0; k < 3; k++) { x.globalAlpha = 0.55; x.strokeStyle = col; x.lineWidth = lw * (0.6 + 0.3 * k); x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a + rnd() * 4, b + rnd() * 4)); x.stroke(); } x.globalAlpha = 1; if (fill) { x.save(); x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.closePath(); x.clip(); hatch(pts, fill); x.restore(); } };
  const hatch = (pts, col) => { const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), a = Math.min(...X), b = Math.max(...X), t = Math.min(...Y), u = Math.max(...Y); x.strokeStyle = col; x.lineWidth = 8; x.globalAlpha = 0.72; for (let y = t - (b - a) * 0.4; y < u; y += 7) { x.beginPath(); x.moveTo(a, y + (b - a) * 0.4 + rnd() * 5); x.lineTo(b, y + rnd() * 5); x.stroke(); } x.globalAlpha = 1; };
  const oval = (cx, cy, rx, ry, n = 26) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(i / n * 6.283) * rx, cy + Math.sin(i / n * 6.283) * ry]);
  x.fillStyle = '#f7ecd2'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(150,110,60,.13)'; for (const [a, b, r] of [[60, 470, 90], [600, 40, 70], [580, 480, 60]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  line(oval(88, 84, 42, 42), '#f0622e', 9, '#ff8a3c'); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; line([[88 + Math.cos(a) * 56, 84 + Math.sin(a) * 56], [88 + Math.cos(a) * 78, 84 + Math.sin(a) * 78]], '#f0622e', 7); }
  line([[20, 408], [160, 398], [330, 408], [500, 398], [624, 406]], '#3f9a4a', 12); for (let i = 0; i < 22; i++) line([[30 + i * 27, 424], [36 + i * 27 + rnd() * 8, 404]], '#58b352', 6);
  for (const [a, b, col] of [[64, 372, '#ff5a8a'], [588, 366, '#ffc428'], [548, 384, '#7a5cff']]) { line([[a, b], [a + 2, b + 34]], '#3f9a4a', 6); line(oval(a, b, 13, 13, 12), col, 7, col); }
  // 女の子
  line(oval(214, 206, 46, 48), '#5a3420', 7, '#ffe0c0'); line([[166, 206], [160, 160], [196, 140], [236, 140], [268, 164], [264, 206], [250, 176], [214, 170], [182, 178], [166, 206]], '#5a3420', 9, '#7a4a2c'); for (const s of [-1, 1]) line(oval(214 + s * 60, 178, 17, 24, 14), '#5a3420', 8, '#7a4a2c'); for (const s of [-1, 1]) line(oval(214 + s * 46, 164, 8, 8, 10), '#ff3d6a', 7, '#ff3d6a');
  line([[196, 200], [197, 209]], '#2a2230', 8); line([[232, 200], [231, 209]], '#2a2230', 8); line([[198, 224], [206, 233], [216, 235], [226, 232], [232, 223]], '#e23a4a', 6);
  line([[196, 256], [234, 256], [262, 348], [168, 348], [196, 256]], '#d8345a', 8, '#ff6a8a'); line([[198, 268], [160, 300], [142, 292]], '#c98a60', 8); for (const s of [-1, 1]) { line([[214 + s * 18, 350], [214 + s * 20, 396]], '#c98a60', 9); line([[214 + s * 20, 398], [214 + s * 36, 399]], '#5a3420', 11); }
  // 王冠をかぶった、だれか
  line(oval(424, 226, 74, 78), '#a02a7a', 8, '#e85aa8'); for (let i = 0; i < 5; i++) { const a = 368 + i * 28; line([[a, 292], [a - 8 + rnd() * 6, 330], [a + 6, 362], [a - 2, 392]], '#c23a90', 14); }
  line([[372, 166], [362, 104], [394, 134], [424, 92], [454, 134], [488, 104], [476, 166], [372, 166]], '#b8780a', 8, '#ffc428'); line(oval(424, 146, 8, 8, 10), '#e23a4a', 7, '#e23a4a');
  line([[388, 214], [396, 206], [406, 214]], '#2a2230', 8); line([[442, 214], [452, 206], [460, 214]], '#2a2230', 8); line([[392, 240], [408, 260], [426, 264], [444, 258], [458, 239]], '#2a2230', 8); for (const s of [-1, 1]) line(oval(424 + s * 52, 240, 9, 6, 10), '#ff9ac0', 6, '#ff9ac0');
  // つないだ手
  line([[232, 270], [272, 306], [308, 306]], '#c98a60', 9); line([[356, 270], [334, 300], [308, 306]], '#c23a90', 13); line([[494, 262], [530, 226], [546, 204]], '#c23a90', 13);
  for (const [a, b] of [[308, 180], [326, 150], [290, 146]]) line([[a, b + 12], [a - 11, b], [a - 6, b - 8], [a, b - 2], [a + 6, b - 8], [a + 11, b], [a, b + 12]], '#ff5a8a', 5, '#ff5a8a');
  // 名前。にじんで読めない
  x.fillStyle = '#4a3a50'; x.font = '900 34px Pop,Head,sans-serif'; x.fillText('だいおうと', 92, 478); x.fillText('わたし', 420, 478);
  for (const [a, b, r, o] of [[318, 464, 40, 0.9], [352, 472, 30, 0.85], [286, 474, 26, 0.85], [330, 492, 24, 0.7], [388, 458, 15, 0.6], [258, 456, 12, 0.6]]) { const g = x.createRadialGradient(a, b, r * 0.3, a, b, r); g.addColorStop(0, `rgba(28,32,78,${o})`); g.addColorStop(0.8, `rgba(40,46,110,${o * 0.8})`); g.addColorStop(1, 'rgba(60,70,150,0)'); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  if (!colour) { const d = x.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) a[i] = a[i + 1] = a[i + 2] = (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) * 0.62 + 40; x.putImageData(d, 0, 0); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function picture() {
  const g = new THREE.Group(), grey = new THREE.MeshBasicMaterial({ map: drawing(false) }), col = new THREE.MeshBasicMaterial({ map: drawing(true), transparent: true, opacity: 0 }), P = new THREE.PlaneGeometry(1.5, 1.2), wood = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.32, 0.06), new THREE.MeshBasicMaterial({ color: 0x5a3a22 })), a = new THREE.Mesh(P, grey), b = new THREE.Mesh(P, col); wood.position.z = -0.045; b.position.z = 0.006; g.add(wood, a, b); g.position.set(0, 1.5, -34.3); g.rotation.x = -0.07; W.add(g); return { g, col };
}

// ==== 学校 ====
const KEYS = ['red', 'blu', 'yel'], paints = () => KEYS.filter(k => f()[k]).length;
function wonder(i) {
  const F0 = f(); return talk(L['w' + i]).then(async () => { if (F0['w' + i]) return; F0['w' + i] = 1; F0.won = (F0.won || 0) + 1; sfx.gift(); D.coins(5); say('学校の七不思議', `${F0.won} / 7`, 1700); if (F0.won === 7) { await wait(1.2); await talk(L.wall); D.coins(50); fx.confetti(90); } told(); persist(); });
}
const patrol = side => callMom(side < 0 ? [[19, -4], [-19, -4]] : [[-19, -4], [19, -4]], 1.5, () => sentBack(L.ma3, 0, 2.2, 0));
export async function school(back) {
  const s = save.story, F0 = f(), free = s.done > 1, me = run; loadBeast('satchel'); loadKing(); run.with = true;
  if (!free) s.step = F0.mix ? 'art' : 'school';
  await zone('school', back && F0.mix && !free ? [0, -9] : back && F0.in ? 'entrance' : 'gate', back); face(0); const mk = W.zone.marks; if (free) W.flood(1);
  act(0, 25.2, 2, '街へもどる', () => true, () => town(true, true)); chest('sbox1', 14.4, 23.6, 20); chest('sbox2', 21, -7.2, 25); chest('sbox3', -1.9 - 0.6, -6.9, 15);
  { const d = makeDuck(); d.root.scale.setScalar(0.5); d.root.position.set(-3, 0, -14.8); d.root.rotation.y = -0.5; W.add(d.root); ground(d.root); W.extra.push([-3, -14.8, 0.3, 0.3, 0, 0.8, 0]); act(-3, -14.8, 2.2, 'アヒル商店・購買部', () => true, () => D.shop()); }
  act(7.2, 10, 2.4, '銅像を見る', () => true, () => wonder(1)); act(-19.3, -13.2, 2, 'ピアノを見る', () => !!F0.red, () => wonder(2)); act(-13.6, -15.6, 2.3, 'しょうぞう画と話す', () => !!F0.red, () => wonder(3)); act(10.2, -8, 2.2, 'ジンタと話す', () => !!F0.blu, () => wonder(4)); act(-6.3, -15.6, 2.4, '黒板を見る', () => true, () => wonder(5)); act(19.7, -9.4, 1.9, '本だなを見る', () => !!F0.yel, () => wonder(6));
  let met = false; run.things.push(() => { const m = run.mom; if (F0.w7 || !walking() || me.busy) return; if (!m) { return; } const d = far(m.x, m.z); if (d < 7 && W.sees(m, W.pos)) met = true; else if (met && d > 9) { met = false; wonder(7); } });
  if (free) { patrol(1); goal(null); await talk(L.back2); persist('free'); return; }
  const open = F0.mix ? null : gate(-6.1); persist(); if (back) await talk(L.back);
  if (!F0.yard) { await talk(L.school); goal('校舎へ', 0, 7.6); await until(() => W.pos.z < 20.5); await talk(L.yard); await fight({ kinds: ['sneaker', 'sneaker', 'slime', 'sneaker', 'clock', 'sneaker'], floor: 3, name: '上ばきの朝礼', sub: 'つっこんでくる前に、たおそう', at: [0, 17] }); F0.yard = 1; await talk(L.yardWin); persist(); }
  if (!F0.in) { goal('げんかんへ', 0, 4); await until(() => W.pos.z < 4.6); await talk(L.inside); goal('美術室へ', 0, -4.4); await until(() => W.pos.z < -2.7 && Math.abs(W.pos.x) < 3); await talk(L.door0); F0.in = 1; persist(); }
  if (!F0.mix) {
    if (paints()) patrol(W.pos.x);
    const room = () => { const x = W.pos.x, z = W.pos.z; return z > -7 || z < -16 ? 0 : x < -11 ? 'red' : x > 1.6 && x < 11 ? 'blu' : x > 11 ? 'yel' : 0; };
    let gt = 0; run.things.push(dt => { if (F0.mix || (gt -= dt) > 0 || !walking() || me.busy) return; gt = 0.8; const l = [['red', '音楽室へ', -16.5, -7.6], ['blu', '理科室へ', 6, -7.6], ['yel', '図書室へ', 16.5, -7.6]].filter(q => !F0[q[0]]).sort((a, b) => far(a[2], a[3]) - far(b[2], b[3]))[0]; run.goal = l ? { text: `${l[1]}　絵の具 ${paints()}/3`, x: l[2], z: l[3] } : { text: '美術室のまくへ', x: 0, z: -4.6 }; });
    while (paints() < 3) {
      const k = await new Promise(r => { me.waits.push([() => { const q = !me.busy && walking() && room(); if (q && !F0[q]) me.ev = q; return !!q && !F0[q]; }, () => r(me.ev)]); });
      me.busy = true; await ({ red: music, blu: lab, yel: library })[k](); F0[k] = 1; sfx.gift(); fx.confetti(40); W.wave(W.pos.x, W.pos.z, 9); say('絵の具', `${paints()} / 3`, 1500); persist(); await wait(0.8); if (!run.mom) { await talk(L.mama3); patrol(W.pos.x); } me.busy = false;
    }
    await until(() => W.pos.z < -2.8 && W.pos.z > -6 && Math.abs(W.pos.x) < 2.6 && !S.G.dive); me.busy = true; dropMom(); await talk(L.mix); open(); fx.shake(6); W.wave(0, -6, 8); F0.mix = 1; persist('art'); me.busy = false;
  }
  await art();
}
// 音楽室：だるまさんがころんだ
async function music() {
  const me = run, F0 = f(), eyes = lit(0x3a3a55, 0.1), balls = [0, 1, 2, 3].flatMap(i => [-1, 1].map(s => ball(eyes, 0.045, -15.9 + i * 1.55 + s * 0.09, 2.47, -15.72))), tube = new THREE.Group(), red = lit(0xff3d4a, 0.4); { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.46, 18), red), b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 14), lit(0xfff4dc, 0.2)); b.position.y = 0.29; tube.add(a, b); tube.position.set(-19.3, 1.45, -13); W.add(tube); }
  await talk(L.music); const [px, pz] = mk('piano'), last = V3().copy(W.pos); let st = 0, t = 2.2, on = true, hit = false, first = true; goal('目が赤いときは、止まる', px, pz);
  const look = (n, sec) => { st = n; t = sec; eyes.color.set([0x3a3a55, 0xffc428, 0xff2a3d][n]); eyes.emissive.copy(eyes.color); eyes.emissiveIntensity = [0.1, 1, 1.8][n]; if (n) sfx[n === 1 ? 'tick' : 'charged']?.(); };
  run.things.push(dt => {
    tube.rotation.y += dt * 1.6; if (!on) return; const mv = Math.hypot(W.pos.x - last.x, W.pos.z - last.z) / Math.max(dt, 0.001); last.copy(W.pos); if (!walking() || S.mode !== 'play' || hit) return;
    me.eyes = st; if ((t -= dt) <= 0) st === 0 ? look(1, 0.75) : st === 1 ? look(2, rand(1.3, 2)) : look(0, rand(2, 3.1)); if (st === 2 && t < 1.15 && mv > 0.7 && !G().dive && W.pos.z < -7.3) hit = true;
  });
  while (on) {
    await until(() => hit || far(px, pz) < 1.3); if (!hit) break; sfx.scold(); fx.flash('#ff2a3d', true); fx.shake(12); if (first) await talk(L.musicNo.slice(0, 1)); else say('ウゴイターッ！', '入口まで、もどされた', 1500); await black(true); W.pos.set(-16.5, 0, -7.4); look(0, 2.4); await black(false); if (first) await talk(L.musicNo.slice(1)); first = false; hit = false; goal('目が赤いときは、止まる', px, pz);
  }
  on = false; me.eyes = 0; eyes.color.set(0xffffff); eyes.emissive.set(0xffffff); eyes.emissiveIntensity = 0.5; goal(null); W.drop(tube); await talk(L.musicWin);
}
const mk = n => W.zone.marks[n];
// 理科室：色をまぜる
const COL = [0xff3d4a, 0x3a7bff, 0xffd21e], NEW = [['むらさき', [0, 1], 0x9a4dff], ['みどり', [1, 2], 0x3fc85a], ['オレンジ', [0, 2], 0xff8a2c]];
async function lab() {
  const me = run; await talk(L.lab); run.slide = [6.3, -10.7]; const drops = COL.map((c, i) => { const m = ball(lit(c, 0.35), 0.24, 5.4 + i * 0.9, 1.95, -14); m.userData.k = 0; return m; }), mix = ball(lit(0xf4f0ff, 0.3), 0.3, 6.3, 2.95, -14.2); let t = 0, got = null;
  run.things.push(dt => { t += dt; drops.forEach((m, i) => { m.userData.k = Math.max(0, m.userData.k - dt * 2.4); m.position.y = 1.95 + Math.sin(t * 2 + i * 2) * 0.06; m.scale.set(1, 1.12, 1).multiplyScalar(0.24 * (1 + m.userData.k * 0.35)); m.material.emissiveIntensity = 0.35 + m.userData.k; }); mix.scale.setScalar(0.3 * (1 + Math.sin(t * 3) * 0.04)); });
  let cool = -9; drops.forEach((m, i) => { run.spots.push({ p: m.position, r: 0.3, on: () => !!got, ink: () => { if (t - cool < 0.5 || !aimed(drops.map(q => q.position), m.position)) return; cool = t; m.userData.k = 1; sfx.combo(2 + i); got(i); } }); });
  const show = c => { mix.material.color.set(c); mix.material.emissive.set(c); }, pick = async not => { for (;;) { const i = await new Promise(r => { got = r; }); got = null; if (!ok(me)) return never; if (i !== not) return i; } };
  await until(() => !run.slide);
  for (const [name, need, c] of [...NEW].sort(() => Math.random() - 0.5)) for (;;) {
    me.need = need; show(0xf4f0ff); goal(`「${name}」を作る：2つ撃つ`, 6.3, -13.6); me.n = 0; const a = await pick(-1); me.n = 1; show(COL[a]); const b = await pick(a); me.n = 2; const r = NEW.find(q => q[1].includes(a) && q[1].includes(b)); show(r[2]); sfx.splat(); await wait(0.5); if (r[2] === c) { sfx.clear(); say(`${name}！`, 'ジンタ「せいかーい！」', 1200); fx.confetti(20); await wait(0.9); break; } sfx.empty(); say(`${r[0]}に、なっちゃった`, `作るのは「${name}」`, 1500); await wait(1);
  }
  goal(null); me.need = null; for (const m of [...drops, mix]) W.drop(m); await talk(L.labWin);
}
// 図書室：本のおばけと、古いノート
async function library() {
  await talk(L.lib); await fight({ kinds: ['ghost', 'dust', 'ghost', 'lamp', 'dust', 'ghost', 'lamp', 'ghost'], floor: 3, name: '読みかけの本たち', sub: 'すけていないときに、撃とう' }); await talk(L.libWin);
  const [x, z] = mk('desk'), book = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.44), lit(0xffd21e, 0.35)); book.position.set(13.4, 1.1, -7.75); W.add(book); goal('ノートを読む', x, z); await new Promise(r => { act(x, z + 0.5, 1.7, 'ノートを読む', () => book.visible, () => { book.visible = false; r(); }); }); goal(null); await talk(L.diary);
}
// 美術室：ランドセル番長と、古い絵
async function art() {
  await Promise.all([loadBeast('satchel'), loadKing()]); if (!run || W.zone?.id !== 'school') return never;
  const me = run, pic = picture(), stand = (kind, size, x, z, y = 0) => { const m = makeMonster(kind, size, S.inks[1]), o = { m, on: true, d: { armor: true, st: 'roam', fuse: 9 } }; m.root.position.set(x, 0, z); W.add(m.root); if (!y) ground(m.root); else m.root.position.y = y; const y0 = m.root.position.y; let t = 0; run.things.push(dt => { if (!o.on) return; t += dt; m.tick(dt, 0, 0, o.d); m.root.rotation.y = Math.atan2(W.pos.x - x, W.pos.z - z); if (y) m.root.position.y = y0 + Math.sin(t * 1.4) * 0.08; }); o.off = () => { o.on = false; W.drop(m.root); m.dispose(); }; return o; };
  goal('美術室へ', 0, -23.6); await until(() => W.pos.z < -15.5); G().life = G().max; persist('art'); await talk(L.rest2); const b0 = stand('satchel', 0.85, 0, -31.4); await until(() => W.pos.z < -22.4); await talk(L.boss2); b0.off(); pic.g.visible = false;
  await fight({ boss: 'satchel', floor: 6, name: 'ランドセル番長', sub: '体当たりは、もぐってかわせ', at: [0, -26.4] }); pic.g.visible = true; const b1 = stand('satchel', 0.8, 2.5, -33.2); b1.d.armor = false; await talk(L.bossWin2); b1.d.armor = true;
  let n = 0, k = 0; run.spots.push({ p: V3(0, 1.5, -34.3), r: 0.85, on: () => n < 5, ink: () => { n++; sfx.combo(1 + n); } }); goal('絵に色をもどす', 0, -33.2); run.things.push(() => { k += (n / 5 - k) * 0.08; pic.col.opacity = Math.min(1, k * 1.02); }); await until(() => n >= 5); goal(null); W.wave(0, -34, 15); fx.confetti(50); sfx.gift(); run.slide = [0, -31.7]; await wait(1.6); await talk(L.pic);
  S.story.cue = 'king'; sfx.siren(); fx.flash('#1b1030', true); fx.shake(16); const king = stand('king', 0.95, 0, -35.1, 2.35); king.m.root.scale.setScalar(0.01); let z = 0.01, to = 1; run.things.push(dt => { if (!king.on) return; z += (to - z) * (1 - Math.exp(-dt * 5)); king.m.root.scale.setScalar(z); }); king.d.cast = 1; await wait(1.1); await talk(L.king); to = 0; sfx.special(); fx.flash('#1b1030', true); fx.shake(14); run.things.push(dt => { if (pic.g.visible) pic.g.position.y += dt * 2.4; }); await wait(1.3); king.off(); pic.g.visible = false; S.story.cue = undefined; await talk(L.king2);
  if (!ok(me)) return never; let q = 0; run.things.push(dt => { if (q < 1) { q = Math.min(1, q + dt / 2.4); W.flood(q); } }); sfx.gift(); await wait(2.4); run.glad = true; await talk(L.end2);
  const s = save.story, first = s.done < 2; s.done = 2; if (first) save.bank = (save.bank || 0) + 100; persist('free'); fx.confetti(140); sfx.clear(); fx.banner('第2章 クリア！', first ? '貯金に100コインもらった' : '夜の学校', 'win', 3000); await wait(3.4); told(); await wait(1.5); run.glad = false; await town(true, true);
}
