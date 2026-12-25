// 効果音。音声ファイルは使わず、その場で合成する。
export let ac, out;
let noise, muted = false;
export function unlockAudio() {                      // タップの中で呼ぶこと（iPhoneの制限）
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain(); out.gain.value = muted ? 0 : 0.5; out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  } catch {}
}
for (const ev of ['click', 'touchend']) addEventListener(ev, unlockAudio, true);      // 電話などで止まっても、次のタップで戻る
export function setHidden(h) { if (ac) (h ? ac.suspend() : ac.resume()).catch(() => {}); }
export function setMuted(m) { muted = m; if (out) out.gain.value = m ? 0 : 0.5; }
function env(vol, len, at) {
  const g = ac.createGain(), t = ac.currentTime + at;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  g.connect(out);
  return [g, t];
}
function tone(type, f1, f2, len, vol, at = 0) {
  if (!ac || muted) return;
  const [g, t] = env(vol, len, at), o = ac.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + len);
  o.connect(g); o.start(t); o.stop(t + len);
}
function hiss(freq, len, vol, at = 0) {
  if (!ac || muted) return;
  const [g, t] = env(vol, len, at), s = ac.createBufferSource(), f = ac.createBiquadFilter();
  s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(80, t + len);
  s.connect(f); f.connect(g); s.start(t, Math.random()); s.stop(t + len);
}
export const sfx = {
  shot() { hiss(1800, 0.09, 0.4); tone('sine', 880, 190, 0.1, 0.3); },
  spray() { hiss(2600, 0.05, 0.3); tone('sine', 700, 260, 0.05, 0.2); },
  slosh() { hiss(1100, 0.28, 0.7); tone('sine', 260, 70, 0.25, 0.5); },
  snipe(k) { hiss(4200, 0.2 + k * 0.2, 0.7); tone('sawtooth', 1300, 90, 0.16 + k * 0.12, 0.3); },
  roll() { hiss(600, 0.09, 0.3); },
  ready() { tone('triangle', 1400, 1400, 0.07, 0.25); },
  step(k) { tone('sine', 95, 38, 0.2, 0.4 + k * 0.6); hiss(260, 0.12, 0.3 + k * 0.4); },
  door() { tone('sawtooth', 150, 260, 0.35, 0.12); hiss(900, 0.1, 0.3, 0.3); },
  scold() { for (let i = 0; i < 5; i++) { tone('sawtooth', 520 - i * 30, 300, 0.15, 0.4, i * 0.17); tone('square', 780 - i * 40, 420, 0.13, 0.15, i * 0.17); } },
  safe() { [660, 880].forEach((f, i) => tone('triangle', f, f, 0.16, 0.35, i * 0.12)); },
  clank() { tone('square', 2100, 1500, 0.05, 0.12); },
  crack() { hiss(1500, 0.3, 0.7); tone('square', 160, 60, 0.18, 0.25); },
  gift() { [784, 988, 1319, 1568].forEach((f, i) => tone('triangle', f, f, 0.12, 0.3, i * 0.06)); },
  tap() { tone('triangle', 620, 760, 0.05, 0.25); },
  dive() { hiss(700, 0.3, 0.6); tone('sine', 420, 90, 0.28, 0.4); },
  rise() { hiss(1600, 0.16, 0.4); tone('sine', 160, 520, 0.15, 0.35); },
  coin() { tone('square', 988, 988, 0.06, 0.12); tone('square', 1319, 1319, 0.16, 0.12, 0.06); },
  tick() { tone('square', 1900, 1700, 0.03, 0.1); },
  snore() { tone('sawtooth', 70, 110, 0.55, 0.22); hiss(500, 0.6, 0.35); hiss(900, 0.4, 0.15, 0.6); },
  suck() { hiss(3200, 0.14, 0.22); tone('sawtooth', 190, 240, 0.13, 0.07); },
  beam() { tone('sawtooth', 900, 500, 0.16, 0.16); hiss(5000, 0.15, 0.25); },
  guard() { hiss(1200, 0.12, 0.5); tone('triangle', 520, 300, 0.1, 0.35); },
  special() { [392, 523, 659, 1047].forEach((f, i) => tone('square', f, f * 1.02, 0.16, 0.16, i * 0.06)); hiss(2400, 0.5, 0.4, 0.2); },
  splat() { hiss(900, 0.12, 0.35); tone('sine', 320, 90, 0.09, 0.22); },
  empty() { tone('square', 180, 120, 0.06, 0.12); },
  charged() { [880, 1175, 1568].forEach((f, i) => tone('triangle', f, f, 0.14, 0.3, i * 0.07)); },
  hit() { tone('triangle', 1500, 900, 0.06, 0.35); },
  boom(big) { hiss(big ? 1400 : 2200, big ? 0.9 : 0.4, 0.9); tone('sine', 170, 38, big ? 0.8 : 0.35, 0.8); },
  spawn() { tone('sine', 280, 760, 0.18, 0.12); },
  orb() { tone('sawtooth', 760, 170, 0.28, 0.14); },
  hurt() { tone('sawtooth', 190, 55, 0.35, 0.5); hiss(700, 0.25, 0.5); },
  clear() { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.28, 0.4, i * 0.1)); },
  // 大きな演出の音
  count() { tone('square', 660, 660, 0.12, 0.14); tone('sine', 330, 330, 0.16, 0.3); },
  go() { tone('square', 1047, 1319, 0.4, 0.16); [523, 784, 1047].forEach(f => tone('triangle', f, f, 0.45, 0.25)); hiss(3200, 0.35, 0.4); },
  whistle() { for (const at of [0, 0.22]) for (let i = 0; i < 6; i++) tone('sine', 2300 + (i % 2) * 180, 2250, 0.06 + at * 0.3, 0.2, at + i * (0.03 + at * 0.16)); },
  impact() { tone('sine', 130, 28, 0.9, 0.95); hiss(900, 0.5, 0.8); tone('square', 90, 40, 0.3, 0.25); },
  blast() { hiss(3800, 1.5, 1); hiss(500, 1.8, 0.9, 0.05); tone('sine', 220, 24, 1.4, 1); [1568, 2093, 2637, 3136].forEach((f, i) => tone('triangle', f, f, 0.5, 0.12, 0.35 + i * 0.09)); },
  siren() { for (let i = 0; i < 3; i++) { tone('sawtooth', 330, 620, 0.32, 0.15, i * 0.42); tone('square', 165, 310, 0.32, 0.12, i * 0.42); } },
  combo(n) { const f = 660 * 2 ** (Math.min(14, n) / 12); tone('triangle', f, f * 1.5, 0.12, 0.28); tone('sine', f * 2, f * 2, 0.1, 0.12, 0.05); },
  down() { tone('sawtooth', 330, 60, 0.9, 0.3); hiss(500, 0.6, 0.5); tone('sine', 150, 30, 0.9, 0.7, 0.15); },
  drum() { for (let i = 0; i < 22; i++) hiss(700, 0.07, 0.12 + i * 0.016, i * 0.05); },
  win() {
    const n = [[523, 0, .13], [523, .15, .1], [523, .27, .1], [698, .4, .3], [784, .72, .16], [880, .9, .16], [1047, 1.08, .7]];
    for (const [f, at, l] of n) { tone('square', f, f, l + 0.12, 0.13, at); tone('triangle', f * 1.5, f * 1.5, l + 0.1, 0.16, at); tone('triangle', f / 2, f / 2, l + 0.14, 0.32, at); }
    for (const f of [1047, 1319, 1568]) tone('triangle', f, f, 1.1, 0.16, 1.08); hiss(6000, 0.9, 0.3, 1.08); hiss(500, 0.3, 0.7, 0.4); hiss(500, 0.3, 0.8, 1.08);
  },
  lose() { [[392, 0], [370, .32], [349, .64], [311, .96]].forEach(([f, at], i) => { tone('sawtooth', f, f * (i > 2 ? 0.8 : 0.985), i > 2 ? 1.1 : 0.3, 0.13, at); tone('triangle', f / 2, f / 2 * (i > 2 ? 0.8 : 1), i > 2 ? 1.2 : 0.32, 0.34, at); }); },
  level() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone('square', f, f, 0.2, 0.1, i * 0.07); tone('triangle', f, f, 0.5, 0.24, i * 0.07); }); hiss(7000, 0.8, 0.22, 0.4); },
  over() { [440, 349, 262].forEach((f, i) => tone('triangle', f, f * 0.97, 0.4, 0.4, i * 0.2)); },
};
