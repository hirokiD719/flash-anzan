// ママが来る！ 足音 → のぞきこむ → 見つかると怒られてインクをふき取られる
import * as fx from './fx.js';
import { makeMama, loadMama } from './crew.js';
import { figureReady } from './figure.js';
import { S, rand, say, tell, calm } from './state.js';
import { scene, camera, yawOf, field, burst, polar, dirOf } from './view.js';
import { sfx } from './sound.js';
import { save } from './progress.js';
import { charge } from './fight.js';
import { makeNoise } from './dungeon.js';

let model, fine = false;
const STEPS = 2.6, LOOK = 2.8, ANGRY = 2.3, WIPE = 0.35;       // 秒数と、ふき取られる割合
export function callMama(sent) {
  const G = S.G;
  if (!G || G.mama || S.mode !== 'play') return;
  enter('warn');
  say(sent ? 'ママを送りこまれた！' : 'ドスドスドス…', save.auto === 1 ? 'ママが来る！ 自動で止まるよ。ボムは投げないで！' : save.auto === 2 ? 'ママが来る！ もぐって止めて！' : 'ママが来る！ 撃つのをやめて！', 2500);
}
function enter(state, side = rand(0.12, 0.3) * (Math.random() < 0.5 ? -1 : 1)) {
  const G = S.G;
  if (!G.mama) {
    if (!model || (!fine && figureReady('mama'))) { fine = figureReady('mama'); model = makeMama(); } loadMama();
    const y = yawOf(camera.quaternion) + side, d = 4.6;
    model.root.position.set(-Math.sin(y) * d, -1.6, -Math.cos(y) * d);
    model.root.rotation.y = y; model.root.scale.setScalar(0.01);
    scene.add(model.root);
    G.mama = { yaw: y };
  }
  Object.assign(G.mama, { state, t: 0, step: 0 });
}
export function noise(big) {          // 撃つ・ぬるたびに呼ばれる
  if (S.G?.run) return makeNoise(big);
  const G = S.G, m = G?.mama;
  if (m?.state !== 'look' || m.t < 0.35 || G.kind === 'clean') return;
  enter('angry');
  G.caught++; G.bomb = 0; G.special = null; G.power = 0; G.roll = null; G.stun = ANGRY;
  say('コラーッ！！', '見つかった！ インクをふき取られた', 2200);
  sfx.scold(); navigator.vibrate?.([200, 80, 200]); fx.shake(20); fx.rush('#ff2a3d', 1.1); fx.flash('#ff2a3d', true);
  if (G.kind === 'race') { G.score = Math.max(0, G.score - 500); return; }
  const l = field.wipeOff(0, field.sum[0] / field.total * WIPE);
  for (const [y, e] of l) burst(polar(dirOf(0, 0), y, e, 5), '#ffffff', 2, 1.5);
  if (G.net) tell({ t: 'wipe', l });
}
export function updateMama(dt) {
  const G = S.G, m = G.mama;
  G.stun = Math.max(0, G.stun - dt);
  if (!m) return;
  m.t += dt;
  if (m.state === 'warn') {
    model.root.scale.setScalar(Math.min(1, m.t * 2.5)); model.pose(0, 0, 'look', 0);
    if (m.t > m.step * 0.4) { sfx.step(m.t / STEPS); fx.shake(2 + m.t * 2.5); navigator.vibrate?.(30); m.step++; }
    if (m.t > STEPS) { enter('look'); sfx.door(); fx.shake(6); }
  } else if (m.state === 'look') {
    model.pose(Math.min(1, m.t * 5), 0.4, 'look', calm ? 0 : m.t);
    if (m.t > LOOK) { const hid = G.dive; enter('leave'); G.safe++; fx.sparks(0.5, 0.42, '#ffd400', hid ? 44 : 22); charge(hid ? 0.7 : 0.35); sfx.safe(); if (hid) { G.hid++; say('あれ？ いない…', 'かくれきった！ ゲージがたくさんたまった', 1600); } else say('セーフ！', 'ママは行ってしまった', 1200); }
  } else if (m.state === 'angry') {
    model.pose(1, 1, 'shout', m.t);
    if (m.t > ANGRY) enter('leave');
  } else if (m.state === 'leave') {
    model.pose(Math.max(0, 1 - m.t * 3), 0.2, 'look', 0);
    model.root.scale.setScalar(Math.max(0.01, 1 - Math.max(0, m.t - 0.4) * 3));
    if (m.t > 0.75) dropMama();
  } else model.pose(Math.min(1, m.t * 4), m.face === 'shout' ? 1 : 0.2, m.face, m.t);      // judge
}
export function judge(face) {         // おかたづけの最後に部屋を見に来る
  dropMama(); enter('judge', 0); S.G.mama.face = face; model.root.scale.setScalar(1);
  sfx.door(); if (face === 'shout') sfx.scold(); else sfx.clear();
}
export function dropMama() { if (S.G?.mama) { scene.remove(model.root); S.G.mama = null; } }
export const mamaDir = () => S.G?.mama && S.G.mama.state !== 'leave' ? model.root.position : null;
