// 場面に合わせて曲を選び、なめらかに切りかえる。曲は tools/music.py で作った music/*.mp3。
import { ac, music, setHidden } from './sound.js';
import { S, $ } from './state.js';
import { save, store } from './progress.js';
import { SONGS } from './songs.js';

const LEVELS = [['なし', 0], ['小さめ', 0.3], ['ふつう', 0.62]], KEEP = 3;       // KEEP: 覚えておく曲の数（1曲 約15MB）
const VERSUS = Object.keys(SONGS).filter(k => SONGS[k][1]);                      // 名前のある曲は対戦用
const ready = new Map(), waiting = [], failed = new Map();
let master, busy = false, cur = null, game = null, places = {}, over = 0, vol = 1, cut = 20000, lastSong = '';

export function prepare(id) {              // 先に読んでおく。電波が悪くて読めなかった曲は、少したってからやり直す
  if (!ac || !save.bgm || !id || ready.has(id) || waiting.includes(id) || performance.now() < (failed.get(id) || 0)) return;
  waiting.push(id); work();
}
async function decode(raw) {               // 低めの音質にして、メモリを節約する。使えない端末では、ふつうの音質で
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  try { return await new O(2, 1, 32000).decodeAudioData(raw.slice(0)); } catch { return new O(2, 1, 44100).decodeAudioData(raw); }
}
async function work() {
  if (busy) return; busy = true;
  while (waiting.length) {
    const id = waiting[0];
    try {
      const r = await fetch(`./music/${id}.mp3`); if (!r.ok) throw 0;
      const b = await decode(await r.arrayBuffer()), d = b.getChannelData(0); let at = 0;
      for (let i = 1, n = b.sampleRate * 0.4; i < n; i++) if (Math.abs(d[i]) > Math.abs(d[at])) at = i;      // 頭の目印。ここから0.5秒後が曲の始まり
      ready.set(id, { b, from: at / b.sampleRate + 0.5, len: SONGS[id][0] });
      for (const k of ready.keys()) if (ready.size > KEEP && k !== id && k !== cur?.id && k !== 'mama') ready.delete(k);
    } catch { failed.set(id, performance.now() + 15000); }
    waiting.shift();
  }
  busy = false;
}
// 対戦の曲。部屋の主がえらんで全員に伝えるので、みんな同じ曲になる。同じ曲は続かない
export const drawSong = () => { const l = VERSUS.filter(k => k !== lastSong); return l[Math.floor(Math.random() * l.length)]; };
export function setSong(G, id) { G.song = lastSong = VERSUS.includes(id) ? id : drawSong(); prepare(G.song); }
// 一度読んだ曲は端末に残る。メニューにいる間に少しずつ読んでおくと、電波がなくても流れる
export async function keepAll() {
  if (!navigator.serviceWorker?.controller || navigator.connection?.saveData) return;
  for (const id of Object.keys(SONGS)) { while (S.mode !== 'menu') await new Promise(r => setTimeout(r, 5000)); if (save.bgm) await fetch(`./music/${id}.mp3`).then(r => r.arrayBuffer()).catch(() => {}); }
}
setTimeout(keepAll, 9000);
const modeTune = k => ({ boss: 'boss', clean: 'clean', dungeon: 'dungeon', coop: 'battle' })[k] || 'battle', duelish = k => k === 'zone' || k === 'cart';
export const prepareMode = k => duelish(k) || prepare(modeTune(k));
// いま流す曲。undefined はそのまま続ける、null は無音
function scene() {
  const G = S.G, m = S.mode === 'pause' ? S.back : S.mode;
  if (m === 'over') return performance.now() - over > (G?.shown ? 6000 : 9000) ? 'menu' : null;
  if (!G) return 'menu';
  if (m === 'judge') return null;
  if (m === 'pick') return 'calm';
  if (m === 'break') return cur?.id === 'menu' ? null : undefined;
  if (S.story?.cue !== undefined && (m === 'talk' || m === 'play')) return S.story.cue;
  if (m !== 'play') return undefined;
  if (G.mama?.state === 'look') return 'mama';
  if (G.mama?.state === 'angry') return null;
  if (S.story) return S.story.tune();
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
  return G.song || modeTune(G.kind);
}
const place = () => { const t = ac.currentTime; cur.pos = (cur.pos + (t - cur.t) * cur.src.playbackRate.value) % cur.len; cur.t = t; return cur.pos; };
function swap(id) {
  const t = ac.currentTime;
  if (cur) { places[cur.id] = place(); cur.g.gain.setTargetAtTime(0, t, 0.12); cur.src.stop(t + 0.8); cur = null; }
  if (!id) return;
  const src = ac.createBufferSource(), g = ac.createGain(), { b, from, len } = ready.get(id), first = !(id in places), pos = game?.net && id === game.song ? Math.max(0, performance.now() - game.startAt) / 1000 % len : places[id] || 0;       // 友だちとは、試合の時計に合わせて同じ所を流す
  src.buffer = b; src.loop = true; src.loopStart = from; src.loopEnd = from + len;
  g.gain.setValueAtTime(first ? 1 : 0, t); if (!first) g.gain.setTargetAtTime(1, t, 0.15);
  src.connect(g); g.connect(master.f); src.onended = () => g.disconnect(); src.start(t, from + pos); cur = { id, src, g, pos, t, len };
  if (game?.song === id && first) { const e = $('song'); e.textContent = '♪ ' + SONGS[id][1]; e.className = ''; void e.offsetWidth; e.className = 'on'; }
}
export function followBgm() {                 // 毎フレーム呼ばれる
  if (!ac) return;
  if (!master) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = 0; f.connect(g); g.connect(music); master = { f, g }; vol = 0; }
  const G = S.G;
  if (G !== game) { game = G; places = {}; if (G?.visits) prepare('mama'); if (G && !G.song && duelish(G.kind)) setSong(G); }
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
export const bgmState = () => ({ id: cur?.id || null, rate: cur?.src.playbackRate.value, pos: cur && place(), vol, cut, ready: [...ready.keys()], failed: [...failed.keys()], state: ac?.state });
const label = () => { for (const b of [$('bgm'), $('bgmMe')]) b.textContent = `BGM：${(LEVELS[save.bgm] || LEVELS[2])[0]}`; };
for (const b of [$('bgm'), $('bgmMe')]) b.onclick = () => { save.bgm = ((save.bgm || 0) + 2) % 3; store(); label(); };
label();
document.addEventListener('visibilitychange', () => setHidden(document.hidden));      // 画面を閉じたら止める
