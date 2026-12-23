// BGMの譜面と、それを音にする小さなシンセ。曲はすべてオリジナル。
// 端末の中で1曲ずつ波形に組み立て、あとはくり返し流すだけなので、遊んでいる間の負担は小さい。
//
// 書きかた: chords は1小節に1つ。lead は「音の名前.長さ」で、1小節の合計が16（「-」は休み）。
// kick / snare / hat などは16マス。bass は 0=根音 3 5 7 8=オクターブ上 1=次の音の半音下、「-」はのばす、「.」は休み。
const ROCK = { kick: 'x...x...x...x...', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.' };
export const TUNES = {
  menu: { bpm: 104, swing: 0.16, lead: 'whistle', vol: 0.8, parts: [
    { kick: 'x..x..x...x.....', snare: '....x.......x...', hat: 'x.xxx.x.x.xxx.xo', bass: '0--0..5.8-7.5.1.', stab: '..x...x...x..x..', clap: true,
      chords: 'Dm9 G9 Cmaj7 Am7 Dm9 G9 Em7 A7',
      lead: 'a4.3 c5.1 d5.2 -.2 f5.2 e5.2 d5.2 c5.2|d5.4 -.2 b4.2 a4.2 b4.2 -.4|g4.3 b4.1 c5.2 -.2 e5.2 d5.2 c5.2 b4.2|c5.6 -.2 a4.2 g4.2 a4.4|a4.3 c5.1 d5.2 -.2 f5.2 g5.2 f5.2 e5.2|d5.2 b4.2 -.2 g4.2 a4.2 b4.2 d5.4|e5.3 d5.1 b4.2 -.2 g4.2 b4.2 d5.4|c#5.6 -.2 e5.2 c#5.2 a4.2 -.2' },
    { kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xo', bass: '0-----5-8---5-1-', stab: 'X-----..x.......', voice: 'bell',
      chords: 'Fmaj7 Em7 Dm7 Cmaj7 Bbmaj7 Am7 Gm7 A7',
      lead: 'c5.2 a4.2 f4.2 a4.2 c5.4 e5.4|d5.2 b4.2 g4.2 b4.2 d5.6 -.2|a4.2 f4.2 d4.2 f4.2 a4.4 c5.4|b4.2 g4.2 e4.2 g4.2 c5.6 -.2|d5.3 c5.1 a4.2 -.2 f4.2 a4.2 d5.4|c5.3 a4.1 g4.2 -.2 e4.2 g4.2 c5.4|bb4.3 a4.1 g4.2 -.2 bb4.2 d5.2 f5.4|e5.4 c#5.4 g4.2 a4.2 -.4' }] },
  battle: { bpm: 148, lead: 'synth', vol: 1, parts: [
    { ...ROCK, bass: '0.0.8.0.0.7.8.1.', stab: '..x...x...x...x.', hey: '............x...',
      chords: 'Em Em G A Em Em C D',
      lead: 'e5.2 e5.1 -.1 d5.2 e5.2 g5.2 e5.2 d5.2 b4.2|-.2 a4.2 b4.2 d5.2 b4.4 -.4|d5.2 d5.1 -.1 b4.2 d5.2 g5.2 d5.2 b4.2 g4.2|a4.2 c#5.2 e5.2 g5.2 a5.4 -.4|e5.2 e5.1 -.1 d5.2 e5.2 g5.2 a5.2 b5.2 g5.2|a5.3 g5.3 e5.2 d5.2 e5.2 -.4|g5.3 e5.3 c5.2 e5.2 g5.2 c6.4|a5.3 f#5.3 d5.2 f#5.2 a5.2 d6.4' },
    { kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'xxx.xxx.xxx.xxxo', bass: '0-0.0-0.8-8.5-1.', stab: 'X--...X--...x.x.', voice: 'brass', clap: true,
      chords: 'Am C G B7 Am C D B7',
      lead: 'c5.6 b4.2 a4.4 e5.4|g5.6 e5.2 c5.4 e5.4|d5.6 b4.2 g4.4 b4.4|d#5.4 f#5.4 a5.4 -.4|c5.3 c5.3 c5.2 e5.3 e5.3 c5.2|g5.3 g5.3 e5.2 c6.3 b5.3 g5.2|a5.3 a5.3 f#5.2 d5.3 f#5.3 a5.2|b5.6 a5.2 f#5.2 d#5.2 b4.4' }] },
  clash: { bpm: 160, lead: 'brass', vol: 1, parts: [
    { kick: 'x...x...x...x...', snare: '..x...x...x...x.', hat: 'x.xxx.xxx.xxx.xx', bass: '0-0-5-0-8-0-5-1-', stab: '..x...x...x...x.',
      chords: 'Am F G Em Am F G E7',
      lead: 'a4.2 c5.2 e5.2 a5.4 g5.2 e5.4|f5.4 e5.2 c5.4 a4.2 c5.4|d5.4 b4.2 g4.4 b4.2 d5.4|e5.6 g5.2 b4.4 -.4|a4.2 c5.2 e5.2 a5.4 b5.2 c6.4|a5.4 f5.2 c5.4 f5.2 a5.4|b5.4 g5.2 d5.4 g5.2 b5.4|g#5.4 e5.4 b4.4 g#4.4' },
    { ...ROCK, bass: '0.00..0.8.00..1.', stab: 'x.x.......x.x...', voice: 'synth', hey: 'x.......x.......', clap: true,
      chords: 'Dm Am Dm E7 F G Am E7',
      lead: 'd5.1 -.1 d5.1 -.1 f5.2 a5.2 -.2 a5.2 f5.2 d5.2|e5.1 -.1 e5.1 -.1 a5.2 c6.2 -.2 c6.2 a5.2 e5.2|d5.1 -.1 d5.1 -.1 f5.2 a5.2 -.2 a5.2 f5.2 d5.2|b4.2 d5.2 e5.2 g#5.2 b5.6 -.2|a5.6 g5.2 f5.4 c5.4|b5.6 a5.2 g5.4 d5.4|c6.6 b5.2 a5.4 e5.4|g#5.4 b5.4 e5.2 d5.2 b4.2 g#4.2' }] },
  boss: { bpm: 152, lead: 'brass', vol: 1, parts: [
    { kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: '0-0.0-0.0-0.3-1.', stab: 'X--.......X--...',
      chords: 'Cm Cm Ab G7 Cm Cm Fm G7',
      lead: 'c4.2 c4.1 -.1 eb4.2 c4.2 f#4.2 f4.2 eb4.2 c4.2|-.4 g4.2 f#4.2 f4.2 eb4.2 c4.4|ab4.4 c5.2 eb5.6 d5.2 c5.2|b4.6 d5.2 f5.2 d5.2 b4.4|c4.2 c4.1 -.1 eb4.2 c4.2 f#4.2 f4.2 eb4.2 c4.2|-.4 c5.2 b4.2 bb4.2 ab4.2 g4.4|f4.2 ab4.2 c5.2 f5.6 eb5.4|d5.4 b4.4 g4.4 b4.4' },
    { ...ROCK, hat: 'xxxxxxxxxxxxxxxo', bass: '0.0.0.0.8.8.5.1.', stab: '..x...x...x...x.', voice: 'synth',
      chords: 'Ab Bb Cm Cm Ab Bb G7 G7',
      lead: 'c5.6 eb5.6 ab5.4|bb4.6 d5.6 f5.4|g5.6 eb5.2 c5.8|-.4 c5.2 d5.2 eb5.2 f5.2 g5.4|ab5.6 g5.2 eb5.4 c5.4|f5.6 d5.2 bb4.4 d5.4|g5.3 f5.3 d5.2 b4.3 d5.3 f5.2|g5.2 g5.2 g5.2 g5.2 ab5.4 g5.4' }] },
  king: { bpm: 170, lead: 'organ', vol: 1, parts: [
    { kick: 'x...x...x...x...', snare: '....x..x....x.xx', hat: 'x.xxx.xxx.xxx.xx', bass: '0.000.000.008.1.', stab: 'X-----..X-----..',
      chords: 'Dm Bb Gm A7 Dm Bb C A7',
      lead: 'd5.4 a4.2 d5.2 f5.4 e5.2 d5.2|bb5.6 a5.2 f5.4 d5.4|g5.4 d5.2 g5.2 bb5.4 a5.2 g5.2|a5.8 e5.4 c#5.4|d5.4 a4.2 d5.2 f5.4 g5.2 a5.2|bb5.6 c6.2 d6.4 bb5.4|c6.6 bb5.2 g5.4 e5.4|a5.4 g5.2 e5.2 c#5.4 a4.4' },
    { ...ROCK, bass: '0-0-8-0-5-0-8-1-', stab: '..x...x...x...x.', voice: 'brass', clap: true, hey: '........x.......',
      chords: 'F C Bb A7 Gm Dm Edim A7',
      lead: 'a5.6 c6.2 f5.8|g5.6 c6.2 e5.8|f5.6 bb5.2 d5.4 f5.4|e5.4 g5.4 a5.8|bb5.2 a5.2 g5.2 d5.2 g5.2 a5.2 bb5.4|a5.2 g5.2 f5.2 d5.2 f5.2 g5.2 a5.4|g5.2 f5.2 e5.2 bb4.2 e5.2 f5.2 g5.4|a5.2 b5.2 c#6.2 a5.2 e6.4 c#6.4' }] },
  dungeon: { bpm: 120, swing: 0.2, lead: 'pluck', vol: 0.9, parts: [
    { kick: 'x.....x..x......', snare: '....x.......x...', hat: 'x..xx..xx..xx..x', bass: '0...8..0..5.7.1.', stab: '......x.......x.',
      chords: 'Bm7 Bm7 G F#7 Bm7 Bm7 Em7 F#7',
      lead: 'b4.1 -.1 d5.1 -.1 f#5.1 -.3 e5.1 -.1 d5.1 -.1 b4.2 -.2|-.4 a#4.1 -.1 b4.1 -.1 d5.1 -.1 c#5.1 -.1 b4.2 -.2|g4.1 -.1 b4.1 -.1 d5.1 -.3 g5.2 f#5.2 d5.2 b4.2|c#5.2 -.2 a#4.2 -.2 f#4.2 e4.2 -.4|b4.1 -.1 d5.1 -.1 f#5.1 -.3 g5.2 f#5.2 e5.2 d5.2|c#5.2 d5.2 -.2 b4.2 f#4.4 -.4|e5.3 g5.1 b5.2 -.2 a5.2 g5.2 e5.4|f#5.2 e5.2 c#5.2 a#4.2 f#4.4 -.4' },
    { kick: 'x...x...x...x...', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.xo', bass: '0..08..00..08.1.', stab: 'x..x......x..x..', voice: 'whistle', clap: true,
      chords: 'Em7 Bm7 F#7 Bm7 G A F#7 F#7',
      lead: 'g5.8 f#5.4 e5.4|f#5.8 d5.8|e5.6 c#5.2 a#4.8|d5.4 c#5.4 b4.8|b4.6 d5.2 g5.8|a5.6 g5.2 e5.8|f#5.4 g5.2 f#5.2 e5.4 c#5.4|a#4.4 c#5.4 f#5.8' }] },
  calm: { bpm: 88, swing: 0.1, lead: 'bell', vol: 0.62, parts: [
    { kick: 'x.....x.x.....x.', snare: '', rim: '...x..x...x..x..', hat: 'x.x.x.x.x.x.x.x.', bass: '0-----5-8-----5-', stab: '..x..x....x..x..',
      chords: 'Fmaj7 Dm7 Gm7 C7 Am7 Dm7 Gm7 C7',
      lead: 'c5.4 a4.2 c5.2 e5.6 -.2|d5.4 c5.2 a4.2 f4.6 -.2|bb4.4 a4.2 g4.2 d5.6 -.2|c5.4 bb4.2 g4.2 e4.6 -.2|e5.4 c5.2 e5.2 g5.6 -.2|f5.4 e5.2 d5.2 a4.6 -.2|bb4.2 d5.2 f5.4 d5.4 bb4.4|c5.6 e5.2 g5.4 -.4' }] },
  clean: { bpm: 160, lead: 'whistle', vol: 0.9, parts: [
    { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: '0...5...0...5.1.', stab: '....x.......x...',
      chords: 'C C F G7 C Am D7 G7',
      lead: 'g4.2 c5.2 e5.2 c5.2 g5.2 e5.2 c5.4|e5.2 d5.2 c5.2 d5.2 e5.4 g4.4|a4.2 c5.2 f5.2 c5.2 a5.2 f5.2 c5.4|b4.2 d5.2 g5.2 f5.2 d5.4 b4.4|g4.2 c5.2 e5.2 c5.2 g5.2 e5.2 c5.4|a5.2 g5.2 e5.2 c5.2 a4.4 c5.4|f#5.4 d5.2 f#5.2 a5.4 c5.4|b4.2 d5.2 f5.2 d5.2 g5.4 -.4' },
    { ...ROCK, bass: '0...5...8...5.1.', stab: '..x...x...x...x.', voice: 'brass', clap: true,
      chords: 'F C G7 C F C D7 G7',
      lead: 'f5.3 a5.1 c6.4 a5.4 f5.4|e5.3 g5.1 c6.4 g5.4 e5.4|d5.3 f5.1 b5.4 g5.4 d5.4|e5.4 c5.4 g5.8|f5.3 a5.1 c6.4 a5.2 g5.2 f5.4|e5.3 g5.1 c6.4 g5.2 f5.2 e5.4|d5.2 f#5.2 a5.2 c6.2 a5.4 f#5.4|g5.2 g5.2 a5.2 b5.2 g5.4 -.4' }] },
  mama: { bpm: 96, lead: 'pluck', vol: 0.75, parts: [
    { kick: 'x.x.....x.x.....', snare: '', rim: '....x.......x...', hat: '', bass: '0---------------', stab: '',  drone: true, steady: true,
      chords: 'Cdim Cdim Bdim Bdim',
      lead: 'c5.1 -.3 eb5.1 -.3 f#5.1 -.3 eb5.1 -.3|c5.1 -.3 eb5.1 -.3 a5.1 -.3 f#5.1 -.3|b4.1 -.3 d5.1 -.3 f5.1 -.3 d5.1 -.3|b4.1 -.3 d5.1 -.3 g#5.1 -.3 f5.1 -.3' }] },
};

const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, ACC = { '#': 1, b: -1 };
const KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 9: [0, 4, 10, 14], m9: [0, 3, 10, 14], dim: [0, 3, 6, 9] };
export const chord = s => { const [, n, a, k] = /^([A-G])([#b]?)(.*)$/.exec(s); return { root: NOTE[n.toLowerCase()] + (ACC[a] || 0), tones: KIND[k] }; };
export const melody = s => s.split('|').map(bar => { let at = 0; return bar.trim().split(/\s+/).flatMap(w => { const [n, l] = w.split('.'), t = at; at += +l; if (n === '-') return []; const [, k, a, o] = /^([a-g])([#b]?)(\d)$/.exec(n); return [{ at: t, len: +l, midi: 12 * (+o + 1) + NOTE[k] + (ACC[a] || 0) }]; }); });
export const seconds = t => t.parts.reduce((n, p) => n + p.chords.split(' ').length, 0) * 240 / t.bpm;
const hz = m => 440 * 2 ** ((m - 69) / 12);

function synth(ac, dest) {
  const len = ac.sampleRate, buf = ac.createBuffer(1, len, len), d = buf.getChannelData(0); let seed = 7;
  for (let i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1; }
  const pan = x => { if (!ac.createStereoPanner) return dest; const p = ac.createStereoPanner(); p.pan.value = x; p.connect(dest); return p; };
  const L = pan(-0.35), R = pan(0.35), hatOut = pan(0.22);
  // 主旋律だけ、付点8分のこだまをつける
  const echoIn = ac.createGain();
  const env = (t, vol, len, a = 0.004, out = dest, hold = 0) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); if (hold) g.gain.setValueAtTime(vol, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0008, t + a + hold + len); g.connect(out); return g; };
  const osc = (type, f, t, end, out, det = 0) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(out); o.start(t); o.stop(end); return o; };
  const filt = (type, f, q, out) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(out); return b; };
  const hiss = (t, end, out) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(out); s.start(t, (t * 7.3) % 0.9); s.stop(end); };
  const I = {
    kick(t) { const o = osc('sine', 165, t, t + 0.3, env(t, 0.62, 0.2, 0.002)); o.frequency.exponentialRampToValueAtTime(46, t + 0.09); hiss(t, t + 0.02, filt('lowpass', 3000, 0.5, env(t, 0.4, 0.015, 0.001))); },
    snare(t, v = 1) { hiss(t, t + 0.2, filt('highpass', 1300, 0.6, env(t, 0.5 * v, 0.14, 0.001))); osc('triangle', 215, t, t + 0.12, env(t, 0.4 * v, 0.08, 0.001)).frequency.exponentialRampToValueAtTime(140, t + 0.08); },
    clap(t) { for (const o of [0, 0.011, 0.023]) hiss(t + o, t + o + 0.12, filt('bandpass', 1500, 1.1, env(t + o, 0.24, o ? 0.09 : 0.015, 0.001, R))); },
    rim(t) { osc('triangle', 1700, t, t + 0.05, env(t, 0.13, 0.03, 0.001, L)); hiss(t, t + 0.03, filt('bandpass', 2600, 3, env(t, 0.2, 0.02, 0.001, L))); },
    hat(t, open, v) { hiss(t, t + (open ? 0.22 : 0.06), filt('highpass', 7200, 0.7, env(t, 0.26 * v, open ? 0.17 : 0.032, 0.001, hatOut))); },
    hey(t) { for (const [f, q, v] of [[620, 7, 0.55], [1750, 9, 0.3]]) { const o = filt('bandpass', f, q, env(t, v, 0.09, 0.012, L, 0.06)); for (const det of [-14, 0, 13]) osc('sawtooth', 262, t, t + 0.2, o, det).frequency.exponentialRampToValueAtTime(205, t + 0.18); } },
    bass(t, m, l) { const f = hz(m), g = env(t, 0.34, 0.05, 0.005, dest, Math.max(0.03, l - 0.05)), b = filt('lowpass', 900, 4, g); b.frequency.setValueAtTime(2200, t); b.frequency.exponentialRampToValueAtTime(520, t + 0.16); osc('sawtooth', f, t, t + l + 0.08, b); osc('square', f, t, t + l + 0.08, b, 5); osc('sine', f, t, t + l + 0.08, env(t, 0.1, 0.05, 0.005, dest, Math.max(0.03, l - 0.05))); },
    stab(t, ms, l, v) { ms.forEach((m, i) => { const b = filt('bandpass', 1500, 0.7, env(t, 0.24 * v, 0.07, 0.003, i % 2 ? L : R, l)); b.frequency.setValueAtTime(2600, t); b.frequency.exponentialRampToValueAtTime(900, t + 0.12); osc('sawtooth', hz(m), t, t + l + 0.1, b, i * 4 - 6); }); },
    drone(t, ms, l) { const g = env(t, 0.1, 0.1, 0.05, dest, l - 0.1), trem = ac.createGain(), k = ac.createGain(); trem.gain.value = 0.6; k.gain.value = 0.4; osc('sine', 9, t, t + l + 0.1, k); k.connect(trem.gain); trem.connect(g); const b = filt('lowpass', 1100, 1, trem); for (const m of ms) osc('sawtooth', hz(m), t, t + l + 0.1, b, 6); },
    synth(t, m, l, o) { const g = env(t, 0.27, 0.09, 0.006, o, l * 0.75), b = filt('lowpass', 4600, 2, g), a = osc('square', hz(m), t, t + l + 0.1, b), c = osc('sawtooth', hz(m), t, t + l + 0.1, b, 9); if (l > 0.3) vib([a, c], t, l, 14); },
    brass(t, m, l, o) { const g = env(t, 0.24, 0.08, 0.014, o, l * 0.75), b = filt('lowpass', 900, 1.5, g); b.frequency.setValueAtTime(800, t); b.frequency.linearRampToValueAtTime(3800, t + 0.05); b.frequency.exponentialRampToValueAtTime(1700, t + 0.05 + l); const os = [-9, 0, 8].map(d => osc('sawtooth', hz(m), t, t + l + 0.12, b, d)); osc('sawtooth', hz(m - 12), t, t + l + 0.12, b); if (l > 0.3) vib(os, t, l, 10); },
    organ(t, m, l, o) { const g = env(t, 0.2, 0.07, 0.006, o, l * 0.85); [[1, 1], [2, 0.6], [3, 0.4], [4, 0.25], [0.5, 0.7]].forEach(([k, v]) => { const x = ac.createGain(); x.gain.value = v; x.connect(g); osc('sine', hz(m) * k, t, t + l + 0.1, x); }); osc('sawtooth', hz(m), t, t + l + 0.1, filt('lowpass', 2600, 1, g), 7); },
    pluck(t, m, l, o) { const g = env(t, 0.62, 0.2, 0.002, o), b = filt('lowpass', 3000, 3, g); b.frequency.setValueAtTime(3600, t); b.frequency.exponentialRampToValueAtTime(500, t + 0.16); osc('triangle', hz(m), t, t + 0.26, b); osc('square', hz(m), t, t + 0.26, b, 6); },
    bell(t, m, l, o) { osc('sine', hz(m), t, t + 0.9, env(t, 0.36, 0.8, 0.003, o)); osc('sine', hz(m) * 2, t, t + 0.6, env(t, 0.18, 0.5, 0.002, o)); osc('sine', hz(m) * 4.02, t, t + 0.2, env(t, 0.12, 0.12, 0.001, o)); },
    whistle(t, m, l, o) { const g = env(t, 0.36, 0.08, 0.02, o, l * 0.8), a = osc('triangle', hz(m), t, t + l + 0.12, g); a.frequency.setValueAtTime(hz(m) * 0.96, t); a.frequency.exponentialRampToValueAtTime(hz(m), t + 0.04); const c = osc('sine', hz(m) * 2, t, t + l + 0.12, env(t, 0.11, 0.08, 0.02, o, l * 0.8)); if (l > 0.25) vib([a, c], t, l, 22); },
  };
  function vib(os, t, l, cents) { const k = ac.createGain(); k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(cents, t + Math.min(0.35, l)); osc('sine', 5.6, t, t + l + 0.1, k); for (const o of os) k.connect(o.detune); }
  return { I, echoIn, filt };
}
const breathe = () => new Promise(r => setTimeout(r));          // 画面が止まらないように、こまめに譲る
const TAIL = 1.6, SPAN = 2;                                      // 響きの長さと、一度に作る小節数（短く区切るほうがずっと速い）
// 1曲を波形にする。区切りや曲の終わりからはみ出した響きは次や頭に重ねるので、つなぎ目が聞こえない
export async function render(id, rate = 24000) {
  const tune = TUNES[id], step = 15 / tune.bpm, n = Math.round(seconds(tune) * rate), bars = tune.parts.flatMap(p => { const cs = p.chords.split(' ').map(chord), mel = melody(p.lead); return cs.map((c, b) => ({ p, c, next: cs[(b + 1) % cs.length], notes: mel[b], b, last: b === cs.length - 1 })); });
  const chans = [new Float32Array(n), new Float32Array(n)];
  for (let from = 0; from < bars.length; from += SPAN) {
    const raw = await piece(tune, bars.slice(from, from + SPAN), step, rate), at = Math.round(from * 16 * step * rate);
    for (const k of [0, 1]) { const a = raw.getChannelData(k), o = chans[k]; for (let i = 0, j = at; i < a.length; i++, j++) { if (j >= n) j -= n; o[j] += a[i]; } }
    await breathe();
  }
  let sum = 0; for (const c of chans) for (let i = 0; i < n; i++) sum += c[i] * c[i];
  const gain = 0.2 * tune.vol / Math.sqrt(sum / (n * 2));                     // どの曲も同じくらいの大きさにそろえ、飛び出た音は丸める
  for (const c of chans) for (let i = 0; i < n; i++) c[i] = Math.tanh(c[i] * gain * 1.1);
  return { chans, n, rate };
}
function piece(tune, bars, step, rate) {
  const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, ac = new Off(2, Math.ceil((bars.length * 16 * step + TAIL) * rate), rate), dest = ac.createGain(); dest.connect(ac.destination);
  const { I, echoIn, filt } = synth(ac, dest), lead = ac.createGain(); lead.connect(dest); lead.connect(echoIn);
  const dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(); dl.delayTime.value = step * 3; fb.gain.value = 0.3; wet.gain.value = 0.26; echoIn.connect(dl); dl.connect(filt('lowpass', 2200, 0.5, fb)); fb.connect(dl); dl.connect(wet); wet.connect(dest);
  const swing = i => (i % 2 ? (tune.swing || 0) * step : 0), hold = (s, i) => { let k = 1; while (s[i + k] === '-') k++; return k; }, low = r => 36 + r - (r > 7 ? 12 : 0);
  bars.forEach(({ p, c, next, notes, b, last }, bar) => {
    const at = i => 0.001 + (bar * 16 + i) * step + swing(i), voice = p.voice || tune.lead, fill = last && !p.steady && p.snare;
    for (let i = 0; i < 16; i++) {
      if (p.kick[i] === 'x') I.kick(at(i));
      if (fill && i >= 8) { if ('x..x..xx'[i - 8] === 'x' || tune.bpm < 130 && i % 2 === 0) I.snare(at(i), 0.55 + (i - 8) * 0.06); }
      else if (p.snare[i] === 'x') { I.snare(at(i)); if (p.clap) I.clap(at(i)); }
      if (p.rim?.[i] === 'x') I.rim(at(i));
      const h = p.hat[i]; if (h === 'x' || h === 'o') I.hat(at(i), h === 'o', i % 4 === 0 ? 1 : i % 2 ? 0.55 : 0.8);
      if (p.hey?.[i] === 'x' && b % 2) I.hey(at(i));
      const q = p.bass[i]; if (q !== '.' && q !== '-') { const m = low(c.root); I.bass(at(i), q === '1' ? low(next.root) - 1 : m + { 0: 0, 3: c.tones[1], 5: c.tones[2] === 6 ? 6 : 7, 7: 10, 8: 12 }[q], hold(p.bass, i) * step * 0.86); }
      const s = p.stab[i]; if (s === 'x' || s === 'X') I.stab(at(i), c.tones.map(x => { const m = 60 + (c.root + x) % 12; return m < 63 ? m + 12 : m; }), hold(p.stab, i) * step * (s === 'X' ? 0.9 : 0.35), s === 'X' ? 1.15 : 1);
    }
    if (p.drone) I.drone(at(0), c.tones.map(x => 48 + c.root % 12 + x), step * 16);
    for (const o of notes) I[voice](at(o.at), o.midi, o.len * step * 0.92, lead);
  });
  return new Promise((ok, no) => { ac.oncomplete = e => ok(e.renderedBuffer); ac.startRendering()?.then?.(ok, no); });
}
