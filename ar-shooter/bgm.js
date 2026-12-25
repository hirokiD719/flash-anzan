// 場面に合わせて曲を選び、なめらかに切りかえる。曲は tunes.js が端末の中で作る。
import { ac, music, setHidden } from './sound.js';
import { S, $ } from './state.js';
import { save, store } from './progress.js';
import { render } from './tunes.js';

const LEVELS = [['なし', 0], ['小さめ', 0.3], ['ふつう', 0.62]], KEEP = 4;       // KEEP: 覚えておく曲の数（1曲 約5MB）
const ready = new Map(), waiting = [], failed = new Set();
let master, busy = false, cur = null, game = null, places = {}, over = 0, vol = 1, cut = 20000;

export function prepare(id) {              // 先に作っておく
  if (!ac || !save.bgm || !id || ready.has(id) || failed.has(id) || waiting.includes(id)) return;
  waiting.push(id); work();
}
async function work() {
  if (busy) return; busy = true;
  while (waiting.length) {
    const id = waiting[0];
    try {
      const r = await render(id, 24000).catch(() => render(id, 44100));          // 低い周波数を使えない端末では、ふつうの音質で作る
      const b = ac.createBuffer(2, r.n, r.rate); r.chans.forEach((c, i) => b.copyToChannel(c, i)); ready.set(id, b);
      for (const k of ready.keys()) if (ready.size > KEEP && k !== id && k !== cur?.id) ready.delete(k);
    } catch { failed.add(id); }
    waiting.shift();
  }
  busy = false;
}
const modeTune = k => ({ boss: 'boss', clean: 'clean', duel: 'clash', coop: 'clash', zone: 'clash', cart: 'battle', dungeon: 'dungeon' })[k] || 'battle';
export const prepareMode = k => prepare(modeTune(k));
// いま流す曲。undefined はそのまま続ける、null は無音
function scene() {
  const G = S.G, m = S.mode === 'pause' ? S.back : S.mode;
  if (m === 'over') return performance.now() - over > (G?.shown ? 6000 : 9000) ? 'menu' : null;
  if (!G) return 'menu';
  if (m === 'judge') return null;
  if (m === 'pick') return 'calm';
  if (m === 'break') return cur?.id === 'menu' ? null : undefined;
  if (m !== 'play') return undefined;
  if (G.mama?.state === 'look') return 'mama';
  if (G.mama?.state === 'angry') return null;
  const Q = G.run;
  if (Q) {
    if (Q.phase === 'end') return null;
    if (Q.phase !== 'room') return 'calm';
    if (Q.bed) return null;                  // ママの寝室では、いびきを聞く
    if (Q.r.type === 'mid') return 'boss';
    if (Q.r.type === 'last') return 'king';
    return ['bath', 'shop', 'chest'].includes(Q.r.type) && !G.drones.length ? 'calm' : 'dungeon';
  }
  if (G.kind === 'coop' && G.drones.some(d => d.kind === 'core')) return 'boss';
  return modeTune(G.kind);
}
const place = () => { const t = ac.currentTime; cur.pos = (cur.pos + (t - cur.t) * cur.src.playbackRate.value) % cur.src.buffer.duration; cur.t = t; return cur.pos; };
function swap(id) {
  const t = ac.currentTime;
  if (cur) { places[cur.id] = place(); cur.g.gain.setTargetAtTime(0, t, 0.12); cur.src.stop(t + 0.8); cur = null; }
  if (!id) return;
  const src = ac.createBufferSource(), g = ac.createGain(), pos = places[id] || 0; src.buffer = ready.get(id); src.loop = true;
  g.gain.setValueAtTime(pos ? 0 : 1, t); if (pos) g.gain.setTargetAtTime(1, t, 0.15);
  src.connect(g); g.connect(master.f); src.onended = () => g.disconnect(); src.start(t, pos); cur = { id, src, g, pos, t };
}
export function followBgm() {                 // 毎フレーム呼ばれる
  if (!ac) return;
  if (!master) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = 0; f.connect(g); g.connect(music); master = { f, g }; vol = 0; }
  const G = S.G;
  if (G !== game) { game = G; places = {}; if (G?.visits) prepare('mama'); }
  if (S.mode !== 'over') over = performance.now();
  let id = save.bgm ? scene() : null; if (id === undefined) id = cur?.id || null;
  if (id && !ready.has(id)) { prepare(id); id = null; }
  if (id !== (cur?.id || null)) swap(id);
  // もぐる・一時停止・ママの足音で、こもった音にする
  const warn = G?.mama?.state === 'warn', paused = S.mode === 'pause', dive = !!G?.dive && S.mode === 'play';
  const c = dive ? 550 : paused ? 800 : warn ? 1100 : 11000, v = (LEVELS[save.bgm] || LEVELS[2])[1] * (paused ? 0.5 : warn ? 0.45 : 1), t = ac.currentTime;
  if (c !== cut) { cut = c; master.f.frequency.setTargetAtTime(c, t, 0.08); }
  if (v !== vol) { vol = v; master.g.gain.setTargetAtTime(v, t, 0.08); }
  const hurry = G && S.mode === 'play' && ['paint', 'race', 'clean', 'stage', 'zone', 'cart'].includes(G.kind) && G.time <= 10 && cur?.id !== 'mama';
  if (cur) { const r = hurry ? 1.12 : 1; if (cur.src.playbackRate.value !== r) { place(); cur.src.playbackRate.value = r; } }
}
export const bgmState = () => ({ id: cur?.id || null, rate: cur?.src.playbackRate.value, pos: cur && place(), vol, cut, ready: [...ready.keys()], failed: [...failed], state: ac?.state });
const label = () => { for (const b of [$('bgm'), $('bgmMe')]) b.textContent = `BGM：${(LEVELS[save.bgm] || LEVELS[2])[0]}`; };
for (const b of [$('bgm'), $('bgmMe')]) b.onclick = () => { save.bgm = ((save.bgm || 0) + 2) % 3; store(); label(); };
label();
document.addEventListener('visibilitychange', () => setHidden(document.hidden));      // 画面を閉じたら止める
