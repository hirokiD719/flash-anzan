// ストーリー 最終章「おもちゃ箱の朝」。場所は world/attic.*・world/box.*（tools/box.py）
import * as THREE from './vendor/three.module.min.js';
import * as fx from './fx.js';
import * as W from './world.js';
import * as D from './dungeon.js';
import * as F from './fight.js';
import { L, CAST } from './script.js';
import { save } from './progress.js';
import { S, $, say, rand, clamp } from './state.js';
import { face, mood } from './view.js';
import { makeDuck } from './monsters.js';
import { loadBeast } from './beast.js';
import { loadKing } from './king.js';
import { makeMama, loadMama } from './crew.js';
import { makePota } from './pota.js';
import { sfx } from './sound.js';
import { drawing } from './story2.js';
import { stand, act, push, mk, toward, lit } from './story3.js';
import { run, V3, far, until, wait, goal, talk, black, zone, fight, gate, picker, sole, told, persist, walking, town, Npc, never, ok } from './story.js';

const f = () => save.story.f, { sin, cos, PI } = Math, G = () => S.G, RB = ['#ff5a6a', '#ff9a3c', '#ffd23a', '#6ad05a', '#3fb0ff', '#a77bff'], phase = () => G()?.run?.phase;
const TAU = PI * 2, morningLight = () => { W.dawn(1); mood(0xfff2dc, 0xa08c98, 1.7); };
async function look(x, z) { face(toward(x, z)); }

// 立っているママ。size で巨大にもなる
function mama(x, z, ry, size = 0.98) {
  const m = makeMama(), o = { m, face: 'look', y: 0, mad: 0, g: m.root }; m.frame.visible = false; m.root.scale.setScalar(size); m.root.position.set(x, 0, z); m.root.rotation.y = ry; W.add(m.root); let t = 0; push(dt => { t += dt; m.root.position.y = o.y; m.pose(1, o.mad, o.face, t); }); if (size < 2) W.extra.push([x, z, 0.35, 0.35, 0, 1.7, 0]); return o;
}

// ==== 街：家へ帰る ====
const DOOR = [0, 24.4];
export function quest() {
  const s = save.story, F0 = f(); if (s.done < 3) return; loadKing(); loadMama(); let on = false;
  act(...DOOR, 2.3, s.done > 3 ? '屋根裏へ行く' : '家に入る', () => !on, async () => { on = true; if (s.done < 4 && !F0.go) { goal(null); await talk(L.q0); F0.go = 1; persist(); } attic(); });
  if (s.done === 3) goal('最終章：家へ帰る', ...DOOR);
}
export const final = step => step === 'attic' ? attic(true) : step === 'box' ? box(true) : morning();

// ==== 屋根裏 ====
function lid() {
  const g = new THREE.Group(), red = lit('#d8574a', 0.12), gold = lit('#ffc22e', 0.25), B = new THREE.BoxGeometry(1, 1, 1), p = (m, x, y, z, a, b, c) => { const o = new THREE.Mesh(B, m); o.position.set(x, y, z); o.scale.set(a, b, c); g.add(o); }; p(red, 0, 0.08, 0.64, 2.3, 0.16, 1.36); for (const s of [-1, 1]) p(gold, s * 1.08, 0.08, 0.64, 0.16, 0.2, 1.42); p(gold, 0, 0.02, 1.34, 0.3, 0.3, 0.06);
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 80; x.fillStyle = '#fff4dc'; x.fillRect(0, 0, 256, 80); x.fillStyle = '#6a4a86'; x.font = '38px Head, Pop, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('だいおうのおうち', 128, 42, 240); const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); tag.material.map.colorSpace = THREE.SRGBColorSpace; tag.position.set(0, 0.75, -1.9); W.add(tag);
  g.position.set(0, 1.0, -3.24); W.add(g); const o = { to: 0, k: 0 }; push(dt => { o.k += (o.to - o.k) * (1 - Math.exp(-dt * 3)); g.rotation.x = -o.k * 1.75; }); return o;
}
async function attic(back) {
  const s = save.story, F0 = f(), free = s.done > 3, me = run; run.with = true; s.step = free ? 'free' : 'attic'; await zone('attic', 'start', back); face(0); const top = lid(); act(...mk('hatch'), 1.3, '下へおりる', () => true, () => town(true, true));
  if (free) return hut(top); persist('attic'); if (back) await talk(L.back);
  if (!F0.at) { F0.at = 1; await talk(L.a0); }
  const mem = [['album', 'アルバムを見る', L.m1], ['tall', '柱のきずを見る', L.m2], ['tube', '絵の具のチューブを見る', L.m3]], left = () => mem.filter(q => !F0['a_' + q[0]]);
  for (const [k, label, t] of mem) act(...mk(k), 1.5, label, () => !F0['a_' + k] && !me.busy, async () => { me.busy = true; goal(null); await talk(t); F0['a_' + k] = 1; const [x, z] = mk(k); W.wave(x, z, 3.2); sfx.gift(); persist(); me.busy = false; next(); });
  const next = () => { const l = left().sort((a, b) => far(...mk(a[0])) - far(...mk(b[0])))[0]; if (l) goal(`思い出をさがす ${3 - left().length}/3`, ...mk(l[0])); }; next(); await until(() => !left().length && !me.busy);
  if (!F0.lid) { await talk(L.a1); goal('おもちゃ箱の名ふだをぬる', 0, -1.9); let n = 0; run.spots.push({ p: V3(0, 0.75, -1.9), r: 0.6, on: () => n < 5, ink: () => { n++; sfx.combo(1 + n); } }); await until(() => n >= 5); goal(null); F0.lid = 1; W.wave(0, -2.6, 6); sfx.boom(true); fx.shake(8); }
  top.to = 1; await wait(1); await talk(L.a2); persist(); goal('おもちゃ箱に入る', 0, -1.6); act(0, -1.7, 1.7, 'おもちゃ箱に入る', () => true, () => { sfx.dive(); box(); });
}
// クリア後の屋根裏。大王が住んでいる
function hut(top) {
  top.to = 1; W.flood(1); morningLight(); const k = stand('king', 0.42, 1.9, -1.2); W.extra.pop(); let i = 0; act(1.9, -1.2, 1.7, 'インク大王と話す', () => true, () => talk([L.k7, L.k8, L.k9][i++ % 3]));
  act(0, -1.7, 1.4, 'もう一度、大王と勝負', () => true, async () => { const me = run; await talk(L.re0); run.with = true; await zone('box', 'throne'); W.flood(1); face(0); await fight({ boss: 'king', floor: 9, ease: 0.6, name: 'インク大王', sub: '手かげんは、せぬぞ', at: [0, -64.6], gift: false }); if (!ok(me)) return never; D.coins(20); await talk(L.re1); attic(); }); goal(null); say('屋根裏', '大王のおうち', 1500);
}

// ==== おもちゃ箱の国 ====
const kana = (t, col) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 160; x.fillStyle = col; x.fillRect(0, 0, 160, 160); x.fillStyle = '#fff4dc'; x.fillRect(18, 18, 124, 124); x.fillStyle = col; x.font = '96px Head, Pop, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 80, 86); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; return m; };
async function box(back) {
  const s = save.story, F0 = f(), me = run; s.step = 'box'; loadKing(); loadMama(); for (const k of ['bear', 'satchel']) loadBeast(k); run.with = true;
  await zone('box', F0.pk4 ? 'hall' : F0.ar ? 'peek0' : F0.br ? [0, -19] : 'start', back); face(0); persist('box'); await (back ? talk(L.back) : talk(L.x0)); const g1 = F0.ar ? null : gate(-33), g2 = F0.pk4 ? null : gate(-56);
  if (!F0.br) { await bridge(); F0.br = 1; persist(); } else if (!F0.ar) blocks(true);
  if (!F0.ar) {
    goal('お人形の街へ', 0, -24); await until(() => W.pos.z < -21.6); await talk(L.x1); await fight({ kinds: ['sneaker', 'lamp', 'clock', 'ghost', 'sneaker'], floor: 5, ease: 0.8, name: '城のみはり番', sub: '大王を守る、忘れ物たち', at: [0, -23], gift: false }); await friends(); g1(); F0.ar = 1; W.wave(0, -26, 14); persist();
  }
  if (!F0.pk4) { goal('おもちゃの道へ', 0, -34); await until(() => W.pos.z < -34.2); await peek(); g2(); F0.pk4 = 1; persist(); }
  await throne();
}
// つみ木の橋。「だいおう」の順に撃つと、橋になる
function blocks(done) {
  const word = [...'だいおう'], all = [...word, ...'まぽねた'].map((t, i) => ({ t, i })).sort(() => Math.random() - 0.5), out = [];
  all.forEach((q, n) => { if (done && q.i > 3) return; const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ map: kana(q.t, RB[q.i % 6]) })); q.m = W.add(m); q.p = m.position; q.at = V3(n < 6 ? (n % 3 - 1) * 0.74 : (n - 6.5) * 0.74, 0.82 + (n / 3 | 0) * 0.74, -13.4); q.p.copy(q.at); q.k = 0; q.on = false; m.scale.setScalar(0.58); if (done) q.on = true; out.push(q); });
  let t = 0; push(dt => { t += dt; for (const q of out) { if (q.off) { q.p.y += (-3 - q.p.y) * dt * 2; continue; } if (!q.on) { q.p.y = q.at.y + sin(t * 1.8 + q.at.x * 2) * 0.05; q.m.rotation.y = sin(t * 1.3 + q.i) * 0.1; continue; } q.k += (1 - q.k) * (1 - Math.exp(-dt * 5)); q.p.lerpVectors(q.at, V3(0, -0.76, -12.33 - q.i * 1.46), q.k); q.p.y += sin(q.k * PI) * 1.2; q.m.scale.setScalar(0.58 + 0.9 * q.k); q.m.rotation.set(-PI / 2 * q.k, 0, 0); } }); return out;
}
async function bridge() {
  const wall = [0, -14.5, 1.5, 2.9, 0, 0.2, 0]; W.extra.push(wall); goal('インクの川へ', 0, -9); await until(() => W.pos.z < -7.6); run.slide = [0, -9.4]; await until(() => !run.slide); face(0); await talk(L.x2); run.stay = V3(-0.5, 0.3, -11); const all = blocks(), word = 'だいおう'; let n = 0; const tap = picker(all.map(q => q.p), i => all[i].i === n);
  all.forEach((q, i) => run.spots.push({ p: q.p, r: 0.4, on: () => !q.on && n < 4, ink: () => { if (!tap(i)) return; if (q.i === n) { q.on = true; n++; tap.reset(); sfx.combo(1 + n * 2); fx.confetti(10); } else { sfx.empty(); say('ちがうみたい', 'この箱の、持ち主の名前は？', 1100); } } }));
  let shown = -1; push(() => { me4.want = n < 4 ? all.find(q => q.i === n) : null; if (n !== shown && n < 4 && walking()) { shown = n; run.goal = { text: `名前を撃つ「${word.slice(0, n)}${'○'.repeat(4 - n)}」` }; } }); await until(() => n >= 4); goal(null); for (const q of all) if (q.i > 3) q.off = true; run.stay = null; await wait(1.1); W.extra.splice(W.extra.indexOf(wall), 1); W.wave(0, -14.5, 9); sfx.gift(); await talk(L.x3);
}
export const me4 = { want: null };          // 自動テスト用：次に撃つ物

// 仲間が助けに来る
const HELP = [['くまの団長', 'おむかえに、来たとも！'], ['ランドセル番長', 'オレの後輩に、さわるなァ！'], ['アヒル店長', '……出前だ。'], ['スライムDJ', 'アンコール、行くぜェ！！']];
async function friends() {
  await talk(L.x4); sfx.siren(); fx.flash('#fff4dc', true); fx.shake(10); W.wave(0, -24, 16); const bear = stand('bear', 0.72, -1.7, -30.4), bag = stand('satchel', 0.72, 1.6, -30.2), dj = stand('dj', 0.85, 0, -31.6), d = makeDuck(); d.root.scale.setScalar(0.62); d.root.position.set(-0.4, 0, -28.6); W.add(d.root); d.root.position.y -= sole(d.root); const y0 = d.root.position.y; let t = 0, n = 0, all = true;
  for (const q of [bear, bag, dj]) q.d.armor = false; push(dt => { d.root.rotation.y = Math.atan2(W.pos.x + 0.4, W.pos.z + 28.6); d.root.position.y = y0 + Math.abs(sin(S.clock * 5)) * 0.12; if (phase() !== 'room' || S.mode !== 'play' || !all || (t += dt) < 4.5) return; t = 0; const [who, text] = HELP[n++ % 4]; say(who, text, 1500); sfx.special(); fx.shake(7); for (const x of [...G().drones]) if (G().drones.includes(x)) { fx.ring?.(x.p, '#ffd400', x.size * 3, 0.4); F.damage(x, 8, 0, true); } });
  await talk(L.x5); await fight({ kinds: ['sneaker', 'ghost', 'lamp', 'clock', 'sneaker', 'ghost', 'lamp', 'sneaker', 'clock'], floor: 5, ease: 0.8, name: 'みんなで、大そうどう！', sub: '仲間が、いっしょに戦ってくれる', at: [0, -23] }); all = false; run.glad = true; await talk(L.x6); run.glad = false;
}

// 巨大なママの「だるまさんがころんだ」。見ているあいだは、もぐる
async function peek() {
  const me = run, big = mama(0, -92, 0, 20), spot = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), new THREE.MeshBasicMaterial({ color: 0xfff0a8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); spot.rotation.x = -PI / 2; W.add(spot); big.y = -46; S.story.cue = 'mama'; sfx.step(1); fx.shake(12); await wait(0.6); let y = -17; push(dt => { big.y += (y - big.y) * (1 - Math.exp(-dt * 5)); });
  await talk(L.y0); let st = 'away', t = 3.2, tick = 0, seen = 0, safe = -35, out = false, caught = false; y = -46; goal('お城の門へ', 0, -53.8);
  push(dt => {
    if (out) { spot.material.opacity = 0; return; } if (!walking() || S.mode !== 'play') return; t -= dt; if (W.pos.z < -45.2 && !G().dive && st === 'away') safe = -45.6; run.tip = st === 'look' ? G().dive ? ['かくれている', false] : ['見つかる！ もぐって！', true] : st === 'warn' ? ['来る！ もぐって！', true] : ['今のうちに進もう', false];
    if (st === 'warn' && (tick -= dt) <= 0) { tick = 0.45; sfx.step(1); fx.shake(6); }
    spot.material.opacity += ((st === 'look' ? 0.38 : 0) - spot.material.opacity) * Math.min(1, dt * 8); spot.position.set(W.pos.x + sin(S.clock * 2.4) * 1.3, 0.05, W.pos.z - 0.6 + cos(S.clock * 1.7) * 0.8);
    if (st === 'look') { big.face = 'look'; if (!G().dive && t < 1.9) { if ((seen += dt) > 0.3) { seen = 0; caught = true; big.face = 'shout'; } } else seen = 0; }
    if (t > 0) return; if (st === 'away') { st = 'warn'; t = 1.6; tick = 0; } else if (st === 'warn') { st = 'look'; t = 2.3; y = -17; sfx.scold?.(); } else { st = 'away'; t = rand(3.6, 5.4); y = -46; }
  });
  for (;;) { await until(() => caught || W.pos.z < -53.4); if (!caught) break; sfx.scold(); fx.shake(18); fx.flash('#ff2a3d', true); await talk(L.y1); await black(true); W.pos.set(0, 0, safe); face(0); st = 'away'; t = 3.4; y = -46; caught = false; await black(false); }
  out = true; run.tip = null; goal(null); y = -50; S.story.cue = undefined; await talk(L.y2); W.drop(spot); W.drop(big.g);
}

// 玉座の間
const MEM = [['日曜日の、メリーゴーランド', 'horse'], ['ポケットの中の、ぬくもり', 'heart'], ['雨の日の、ピンクのかさ', 'umb'], ['オルゴールの、あの曲', 'note'], ['半分こした、あんパン', 'pan'], ['てっぺんで見た、街の灯', 'star'], ['はじめて、かいてくれた絵', 'sun'], ['「だいおう、たのしいね」', 'crown']];
function card(kind, col) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 160; x.fillStyle = '#fff4dc'; x.beginPath(); x.roundRect(4, 4, 152, 152, 26); x.fill(); x.lineWidth = 9; x.strokeStyle = col; x.stroke(); x.fillStyle = x.strokeStyle = col; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 10; const P = (...a) => { x.beginPath(); a.forEach(([p, q], i) => x[i ? 'lineTo' : 'moveTo'](p, q)); }, O = (a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, 7); };
  ({ horse() { P([48, 124], [54, 84], [104, 84], [112, 124]); x.stroke(); x.beginPath(); x.ellipse(80, 82, 32, 17, 0, 0, 7); x.fill(); P([104, 76], [116, 44]); x.lineWidth = 18; x.stroke(); x.beginPath(); x.ellipse(122, 46, 17, 10, 0.4, 0, 7); x.fill(); }, heart() { x.beginPath(); x.moveTo(80, 126); x.bezierCurveTo(10, 80, 40, 26, 80, 60); x.bezierCurveTo(120, 26, 150, 80, 80, 126); x.fill(); }, umb() { x.beginPath(); x.arc(80, 82, 48, PI, 0); x.fill(); P([80, 82], [80, 122], [96, 122]); x.stroke(); }, note() { O(58, 112, 16); x.fill(); O(110, 102, 16); x.fill(); P([70, 112], [70, 46], [122, 36], [122, 102]); x.stroke(); }, pan() { x.beginPath(); x.ellipse(80, 86, 48, 36, 0, 0, 7); x.fill(); x.fillStyle = '#fff4dc'; O(80, 78, 9); x.fill(); }, star() { P(...Array.from({ length: 10 }, (_, i) => { const a = i * PI / 5 - PI / 2, r = i % 2 ? 22 : 50; return [80 + cos(a) * r, 84 + sin(a) * r]; })); x.fill(); }, sun() { O(80, 80, 26); x.fill(); for (let i = 0; i < 8; i++) { const a = i * PI / 4; P([80 + cos(a) * 38, 80 + sin(a) * 38], [80 + cos(a) * 52, 80 + sin(a) * 52]); x.stroke(); } }, crown() { P([34, 116], [34, 52], [58, 82], [80, 40], [102, 82], [126, 52], [126, 116]); x.closePath(); x.fill(); } })[kind]();
  const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: m, transparent: true, side: 2 }));
}
async function throne() {
  const me = run, F0 = f(); goal('玉座へ', 0, -65); await until(() => W.pos.z < -61.6); goal(null); G().life = G().max;
  if (!F0.kg) {
    S.story.cue = 'calm'; const k = stand('king', 1.1, 0, -73.4, 2.6); run.slide = [0, -64.4]; await until(() => !run.slide); face(0); await talk(L.z0); k.off(); S.story.cue = 'king'; await fight({ boss: 'king', floor: 8, ease: 0.4, name: 'インク大王', sub: 'これが、最後の戦いだ', at: [0, -64.6], gift: false }); F0.kg = 1; persist();
  }
  // 決着：撃つのは、思い出
  S.story.cue = 'calm'; run.slide = [0, -64.6]; await until(() => !run.slide); face(0); const k = stand('king', 1.15, 0, -72.4, 2.6); let size = 1, big = 1, shiver = 0; push(dt => { if (!k.on) return; size += (big - size) * (1 - Math.exp(-dt * 2)); k.m.root.scale.setScalar(size); k.m.root.position.x = sin(S.clock * 40) * shiver; }); await talk(L.z1);
  big = 1.45; shiver = 0.03; W.drain(); W.flood(0); sfx.special(); fx.shake(18); fx.flash('#1b1030', true); await wait(1.2); await talk(L.z2); run.glad = true; await talk(L.z3); run.glad = false;
  const from = V3().copy(run.at), glow = makePota(); run.with = false; glow.root.scale.setScalar(0.25); W.add(glow.root); let gt = 0; push(dt => { if (gt > 1) return; gt += dt * 0.9; glow.root.position.lerpVectors(from, V3(W.pos.x, W.EYE - 0.55, W.pos.z), Math.min(1, gt)); glow.root.scale.setScalar(Math.max(0.001, 0.25 * (1 - gt))); if (gt > 1) glow.dispose(); }); sfx.gift(); await wait(1.4); fx.flash('#ffd400', true); S.story.cue = 'dawn';
  const cards = MEM.map(([text, kind], i) => { const m = W.add(card(kind, RB[i % 6])); return { m, text, i, p: m.position, on: true, k: 0 }; }), from1 = V3(); let n = 0, gap = 0, turn = 0;
  push(dt => { gap -= dt; turn += dt; for (const q of cards) { if (q.gone) continue; if (q.on) { const a = q.i / 8 * TAU + turn * 0.42; q.p.set(cos(a) * 0.98, 1.75 + sin(a) * 1.15, -68.6); q.m.rotation.z = sin(S.clock * 2 + q.i) * 0.12; } else { q.k += dt * 1.7; q.p.lerpVectors(q.from, V3(0, 2.4, -71.6), Math.min(1, q.k)); q.m.scale.setScalar(Math.max(0.01, 1 - q.k)); if (q.k >= 1) { q.gone = true; W.drop(q.m); } } } });
  me4.want = null; push(() => { if (n < 8) me4.want = cards.find(q => q.on); if (walking()) G().ink = 1; if (run.goal && n < 8) run.goal.text = `楽しかった気持ち ${n}/8`; });
  for (const q of cards) run.spots.push({ p: q.p, r: 0.42, on: () => q.on && !q.lock && gap <= 0, ink: () => { gap = 0.45; q.on = false; q.from = V3().copy(q.p); n++; big = 1.45 - n * 0.07; shiver = 0.03 * (1 - n / 8); sfx.combo(1 + n); fx.confetti(18); say(q.text, '', 1500); W.wave(0, -70, 3 + n * 2.4, 1.2); } }); goal('楽しかった気持ちを返す'); await until(() => n >= 8); goal(null); await wait(1.4); if (!ok(me)) return never;
  await talk(L.z4); let fl = 0; push(dt => { if (fl < 1) { fl = Math.min(1, fl + dt / 3); W.flood(fl); } }); sfx.clear(); fx.confetti(120); big = 0.8; await wait(2.2); run.at.set(0.75, 1.5, -68.6); run.stay = V3(0.95, 1.45, -68.4); run.with = true; run.glad = true; await talk(L.z5); run.glad = false; run.stay = null;
  S.story.cue = null; const m = mama(0, -92, 0, 20); m.y = -46; for (let i = 0; i < 3; i++) { sfx.step(1); fx.shake(8 + i * 3); await wait(0.6); } let y = -17; push(dt => { m.y += (y - m.y) * (1 - Math.exp(-dt * 3)); }); await wait(1); await talk(L.z6); m.face = 'smile'; await talk(L.z7); fx.flash('#fff4dc'); f().won = 1; persist('morning'); morning();
}

// ==== 朝 ====
async function morning() {
  const s = save.story, me = run; loadKing(); loadMama(); s.step = 'morning'; run.with = true; await zone('attic', 'start'); W.flood(1); morningLight(); S.story.cue = 'dawn'; const top = lid(); top.to = top.k = 1; W.pos.set(0, 0, 2.3); face(0); run.stay = V3(-0.95, 0.75, 0.3); const m = mama(-0.5, -0.9, 0.2); m.face = 'smile'; const k = stand('king', 0.42, 0.52, -0.8); await talk(L.v0); await credits(); if (!ok(me)) return never; await epilogue();
}
const STAFF = ['INKROOM', '〜ママに怒られる〜', '', 'ストーリーモード', '「色のない夜」', '', '― 出演 ―', '{me}', 'ポタ', '', 'コムギ　ビニ　ハナ', 'チク　ピコ　マル', '', 'スライムDJ', 'アヒル店長', 'しょうぞう画', '人体模型のジンタ', 'ランドセル番長', '園内放送', 'くまの団長', '', 'インク大王', '（だいおう）', '', 'ママ', '（小さな女の子）', '', '', '― 作った人 ―', 'きみの部屋を', 'ぬりたかった人たち', '', '', '忘れ物は', 'ありませんか？', '', 'たまには', 'おもちゃ箱を', '開けてあげてください。', '', '', 'おしまい'];
async function credits() {
  const me = run; await zone('town', [0, 21]); W.flood(1); morningLight(); run.with = false; S.story.cue = 'dawn'; const spots = [['bread', -2.2, 13, PI / 2], ['disc', 2.2, 8, -PI / 2], ['flower', -2.2, 2, PI / 2], ['clock', 2.2, -4, -PI / 2], ['game', -2.2, -9, PI / 2], ['fruit', 2.2, -13, -PI / 2]];
  for (const [k, x, z, ry] of spots) { const n = new Npc(k, x, z, ry, true); n.glad = true; run.npcs.push(n); } run.acts.length = 0; await Promise.all(['bear', 'satchel'].map(loadBeast)); if (!ok(me)) return never; for (const [k, x, z] of [['bear', -2.6, -28.5], ['satchel', 2.6, -28.5], ['dj', 1.5, -36.6]]) { const q = stand(k, 0.8, x, z); q.d.armor = false; }
  const e = document.createElement('div'); e.id = 'staff'; const roll = document.createElement('div'), b = document.createElement('button'); for (const t of STAFF) { const p = document.createElement('p'); p.textContent = t.replace('{me}', save.name || 'キミ') || '\u3000'; if (/^―|^INK|^おし/.test(t)) p.className = 'h'; roll.append(p); } b.type = 'button'; b.textContent = 'とばす'; e.append(roll, b); document.body.append(e); document.body.classList.add('roll'); let skip = false, t = 0; b.onclick = () => { skip = true; }; const T = 46, end = () => { e.remove(); document.body.classList.remove('roll'); };
  const path = new THREE.CatmullRomCurve3([V3(0, 1.6, 21), V3(0, 1.7, 8), V3(0, 1.9, -6), V3(0, 2.6, -18), V3(0.2, 5.5, -22), V3(0, 9, -16), V3(0, 12, -2), V3(0, 14, 10)]), a = V3(); face(0); run.ride = dt => { t += dt; const q = clamp(t / T, 0, 1); path.getPointAt(q, a); W.pos.set(a.x, 0, a.z); W.setEye(a.y); roll.style.transform = `translateY(${-(roll.offsetHeight + 40) * clamp(t / (T - 3), 0, 1)}px)`; if (Math.random() < dt * 0.5) fx.confetti(4); };
  await new Promise(r => { const w = () => me !== run || skip || t >= T; const h = setInterval(() => { if (w()) { clearInterval(h); r(); } }, 200); }); end(); if (!ok(me)) return never; run.ride = null;
}
async function epilogue() {
  const s = save.story, me = run, first = s.done < 4; await zone('house', 'bed'); W.flood(1); morningLight(); S.story.cue = undefined; run.with = false; face(0.06); const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), new THREE.MeshBasicMaterial({ map: drawing(true) })); pic.position.set(-1.2, 1.6, -2.87); W.add(pic); const m = mama(-0.02, -1.75, -0.2); m.face = 'smile'; await talk(L.u0); m.face = 'shout'; m.mad = 1; sfx.scold(); fx.shake(18); fx.flash('#ff2a3d', true); await talk(L.u1); m.face = 'smile'; m.mad = 0; await talk(L.u2); if (!ok(me)) return never;
  sfx.splat(); fx.confetti(120); await wait(0.8); s.done = 4; if (first) save.bank = (save.bank || 0) + 200; persist('free'); sfx.clear(); fx.banner('おしまい', first ? '貯金に200コインもらった' : '遊んでくれて、ありがとう', 'win', 3600); await wait(4); told(); await wait(1.6); await town(false, true);
}
