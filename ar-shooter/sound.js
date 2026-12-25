// 効果音。tools/sounds.py で作った音（sounds/*.mp3）を、向き・高さ・大きさを少しずつ変えて鳴らす。
import { SHORT, BIG } from './soundmap.js';
export let ac, out, music;                          // music: BGM の通り道。大きな音のときは、少し下がる
let bus, muted = false, where = () => 0;
const sheets = {}, last = {}, live = new Map(), turn = {}, MAX = 26, VOL = 0.9;

// 起動してすぐ読みこみ、最初のタップまでに鳴らせるようにしておく
async function load(id, map) {
  try {
    const raw = await (await fetch(`./sounds/${id}.mp3`)).arrayBuffer(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext, b = await new O(1, 1, 44100).decodeAudioData(raw), d = b.getChannelData(0);
    let at = 0; for (let i = 1, n = b.sampleRate * 0.4; i < n; i++) if (Math.abs(d[i]) > Math.abs(d[at])) at = i;      // 目印。mp3 は端末によって頭が少しずれる
    for (const k in map) sheets[k] = { b, at: at / b.sampleRate, list: map[k] };
  } catch (e) { console.warn('sound', id, e); }
}
export const loaded = Promise.all([load('short', SHORT), load('big', BIG)]);

export function unlockAudio() {                      // タップの中で呼ぶこと（iPhoneの制限）
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain(); out.gain.value = muted ? 0 : VOL; out.connect(ac.destination);
      music = ac.createGain(); music.gain.value = 0.55; music.connect(out);
      const c = ac.createDynamicsCompressor(); c.threshold.value = -12; c.knee.value = 8; c.ratio.value = 8; c.attack.value = 0.002; c.release.value = 0.16;      // 音が重なっても割れないようにする
      bus = ac.createGain(); bus.gain.value = 0.8; bus.connect(c); c.connect(out);
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  } catch {}
}
for (const ev of ['click', 'touchend']) addEventListener(ev, unlockAudio, true);      // 電話などで止まっても、次のタップで戻る
export function setHidden(h) { if (ac) (h ? ac.suspend() : ac.resume()).catch(() => {}); }
export function setMuted(m) { muted = m; if (out) out.gain.value = m ? 0 : VOL; }
export const setEar = f => { where = f; };           // 場所 → 左右（-1〜1）と近さ

// v: 大きさ  rate: 高さ  vary: 高さのばらつき  p: 音のする場所  n: 何番目の音か  gap: 同じ音を重ねない秒数  duck: BGM を下げる秒数
function play(id, { v = 1, rate = 1, vary = 0.05, p, n, gap = 0.03, at = 0, duck = 0 } = {}) {
  const s = sheets[id]; if (!ac || muted || !s || ac.state !== 'running') return;
  const t = ac.currentTime + at; if (Math.abs(t - (last[id] ?? -9)) < gap) return; last[id] = t;
  if (live.size >= MAX) { const [x] = live.keys(); try { x.stop(); } catch {} live.delete(x); }
  const l = s.list; if (n === undefined) n = turn[id] = ((turn[id] ?? -1) + (l.length > 2 ? 1 + Math.floor(Math.random() * (l.length - 1)) : 1)) % l.length;      // 同じ音を続けない
  const [from, len] = l[n], src = ac.createBufferSource(), g = ac.createGain(); src.buffer = s.b; src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary);
  const e = p ? where(p) : null; g.gain.value = v * (e ? e.near : 1) * (vary ? 0.88 + Math.random() * 0.12 : 1); src.connect(g);
  if (e && ac.createStereoPanner) { const q = ac.createStereoPanner(); q.pan.value = e.pan; g.connect(q); q.connect(bus); g.end = q; } else { g.connect(bus); g.end = g; }
  live.set(src, 1); src.onended = () => { live.delete(src); g.disconnect(); if (g.end !== g) g.end.disconnect(); }; src.start(t, s.at + from, len);
  if (duck) { const m = music.gain; m.cancelScheduledValues(t); m.setTargetAtTime(0.14, t, 0.03); m.setTargetAtTime(0.55, t + duck, 0.35); }
}
const VOICE = { slime: 0.8, sneaker: 1.15, ghost: 0.95, dust: 1.6, clock: 1.4, scout: 1.35, gunner: 1.05, nabe: 0.75, lamp: 1.25, remote: 1.2, woofer: 0.6, mimic: 0.65, heavy: 0.6, fake: 1 };
export const sfx = {
  // ブキ（fire は fight.js から、ブキの名前で呼ばれる）
  fire(id, k = 0.5) {
    if (id === 'gatling') play('spray', { v: 0.85, vary: 0.07 }); else if (id === 'shotgun') play('pump'); else if (id === 'umbrella') play('pop'); else if (id === 'mortar') play('thunk'); else if (id === 'bucket') play('slosh');
    else if (id === 'vacuum') play('vshot', { rate: 1.2 - k * 0.3, v: 0.7 + k * 0.3 }); else if (id === 'long') sfx.snipe(k); else play('shot', { v: 0.9 });
  },
  shot() { play('shot', { v: 0.9 }); }, spray() { play('spray', { v: 0.85, vary: 0.07 }); }, slosh() { play('slosh'); }, toss() { play('toss'); },
  snipe(k = 0.5) { play('snipe', { n: k < 0.4 ? 0 : k < 0.85 ? 1 : 2, vary: 0.03 }); },
  roll() { play('roll'); }, suck() { play('suck'); }, empty() { play('empty', { gap: 0.12 }); },
  // 当たる・はじける
  splat(p) { play('splat', { p, v: 0.8, vary: 0.14, gap: 0.045 }); }, hit() { play('hit', { vary: 0.08 }); }, clank(p) { play('clank', { p, gap: 0.06 }); }, guard() { play('guard'); }, crack(p) { play('crack', { p, gap: 0.08 }); },
  boom(big, p) { big ? play('bang', { p, vary: 0.08, gap: 0.09, duck: 0.35 }) : play('boom', { p, vary: 0.1, gap: 0.05 }); },
  squeal(kind, p) { play('squeal', { p, rate: VOICE[kind] || 1, vary: 0.08, gap: 0.05, at: 0.02 }); },
  spawn(p) { play('spawn', { p, vary: 0.1, gap: 0.1 }); }, orb(p) { play('orb', { p, vary: 0.08 }); }, beam() { play('beam', { gap: 0.05 }); }, hurt() { play('hurt', { duck: 0.15 }); },
  dive() { play('dive'); }, rise() { play('rise'); },
  // 道具・ボタン
  coin() { play('coin', { gap: 0.05, vary: 0.02 }); }, ready() { play('ready', { vary: 0 }); }, tap() { play('tap', { vary: 0.02 }); }, tick() { play('tick', { vary: 0 }); }, gift() { play('gift', { vary: 0, duck: 0.6 }); }, charged() { play('charged', { vary: 0, duck: 0.3 }); }, safe() { play('safe', { vary: 0 }); },
  // ママ
  step(k = 0.5) { play('step', { v: 0.45 + k * 0.75, rate: 1.05 - k * 0.15 }); }, door() { play('door', { vary: 0, duck: 0.8 }); }, scold() { play('scold', { vary: 0, duck: 1.7, gap: 0.5 }); }, snore() { play('snore', { vary: 0.04, gap: 1 }); },
  // 大きな演出
  special() { play('special', { vary: 0, duck: 1 }); }, spready() { play('spready', { vary: 0, duck: 0.5 }); }, clear() { play('clear', { vary: 0, duck: 1 }); },
  count() { play('count', { vary: 0 }); }, go() { play('go', { vary: 0, duck: 0.5 }); }, whistle() { play('whistle', { vary: 0, duck: 1 }); }, impact() { play('impact', { vary: 0, duck: 0.8 }); }, blast() { play('blast', { vary: 0, duck: 2 }); }, siren() { play('siren', { vary: 0, duck: 1.4 }); },
  combo(n) { play('combo', { rate: 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][Math.min(7, n - 2)] / 12), vary: 0 }); },      // 続くほど、ドレミで上がる
  down() { play('down', { vary: 0, duck: 1.2 }); }, drum() { play('drum', { vary: 0 }); }, win() { play('win', { vary: 0, duck: 4 }); }, lose() { play('lose', { vary: 0, duck: 2.5 }); }, level() { play('level', { vary: 0, duck: 1.8 }); },
  over() { play('lose', { vary: 0, duck: 2.5 }); },
};
