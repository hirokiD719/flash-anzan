// 友だちとの部屋（ロビー）と、対戦中のやりとり
import * as fx from './fx.js';
import { drawSong } from './bgm.js';
import { drawQR, inviteURL } from './qr.js';
import { MODES, PALETTES, DUEL, COVERS, MAX_HIT, ITEMS, SPECIALS } from './config.js';
import { Link } from './net.js';
import { save, levelOf, titleText } from './progress.js';
import { S, $, num, tell, say, show, live } from './state.js';
import { field, enterAR, burst, ring } from './view.js';
import * as F from './fight.js';
import * as R from './rules.js';
import * as Q from './squad.js';
import * as M from './match.js';
import { openNight } from './dungeon.js';
import { EMOTES } from './emotes.js';
import { COSTUMES, PLAIN } from './costume.js';
import { callMama } from './mama.js';
import { goMenu } from './menu.js';
import { sfx, unlockAudio } from './sound.js';

const text = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').slice(0, n);
const mine = () => ({ name: save.name || 'ななし', title: titleText(), lv: levelOf().lv, suit: save.suit, emote: save.emote });
const emoteOf = s => typeof s === 'string' && Object.hasOwn(EMOTES, s) ? s : 'hop';
const suitOf = s => typeof s === 'string' && Object.hasOwn(COSTUMES, s) ? s : PLAIN;
export function lobby(note = '', bad = false) {
  const vs = S.vs;
  $('lRoom').hidden = !vs?.kind; if (!vs?.kind) $('lTitle').textContent = 'みんなで';
  $('lnote').textContent = note; $('lnote').classList.toggle('bad', bad);
  if ($('lobby').hidden) show('lobby');
}
export function endVs() { F.finder.stop(); tell({ t: 'bye' }); S.vs?.link.close(); S.vs = null; }
export function openRoom(kind, code) {     // kind があれば部屋を作る側
  endVs();
  const vs = S.vs = { kind, me: kind ? 0 : -1, players: new Map(), load: false };
  const own = fn => (...a) => { if (S.vs === vs) fn(...a); };
  vs.night = kind === 'dungeon' ? Math.min(save.deep || 1, openNight()) : 1;
  vs.link = new Link(code, !!kind, MODES[kind]?.max || 4, {
    open: own(id => {
      if (!kind) return;
      vs.players.set(id, { name: '…', title: '', lv: 1, ready: false });
      tell({ t: 'hello', id, k: kind }, id); spread(); sfx.gift();
    }),
    message: own(onMsg), lost: own(lost),
    error: own(t => { S.vs = null; goMenu(true); lobby(t, true); }),
  });
  if (kind) { vs.players.set(0, { ...mine(), ready: false }); drawRoom(); lobby('友だちが入るのを待っています…'); }
  else lobby(`へや ${code} につないでいます…`);
  vs.link.start();
}
function spread() {                        // 部屋の主が、全員のようすを配る
  tell({ t: 'room', n: S.vs.night, l: [...S.vs.players].map(([id, p]) => [id, p.name, p.title, p.lv, p.ready ? 1 : 0, p.suit, p.emote]) });
  drawRoom();
}
function drawRoom() {
  const vs = S.vs, m = MODES[vs.kind], host = vs.link.host, all = [...vs.players], ready = vs.players.get(vs.me)?.ready;
  $('lTitle').textContent = m.party || m.name; $('rText').textContent = (vs.night > 1 ? `${vs.night}周目：` : '') + (m.team || m.about) + (m.camera ? `。先に${DUEL.wins}回たおした方の勝ち。まわりに人がいない広い場所で、走らずに遊んでください（映った人はだれでも相手と判定されます）。始まるときは、4歩ほどはなれて向かい合ってください。` : '');
  $('code').textContent = vs.link.code; $('share').hidden = $('invite').hidden = all.length >= m.max; drawQR($('qr'), vs.link.code).catch(() => { $('invite').hidden = true; });
  $('who').replaceChildren(...Array.from({ length: m.max }, (_, i) => {
    const li = document.createElement('li'), e = all[i];
    if (!e) { li.textContent = '募集中'; li.className = 'none'; return li; }
    const [id, p] = e, a = document.createElement('b'), b = document.createElement('small'), c = document.createElement('span');
    a.textContent = p.name + (id === vs.me ? '（あなた）' : ''); b.textContent = p.title; b.style.setProperty('--n', Math.max(8, p.title.length + 0.5)); c.textContent = `Lv.${p.lv}　${p.ready ? '準備OK' : '準備中'}`;
    li.classList.toggle('ok', p.ready); li.append(a, c, b); return li;
  }));
  $('rdyAR').hidden = ready; $('rdyAR').disabled = vs.load;
  $('startB').hidden = !host || !ready;
  $('startB').disabled = all.length < 2 || all.some(([, p]) => !p.ready);
  $('startB').textContent = all.length < 2 ? '友だちを待っています' : `はじめる（${all.length}人）`;
  if (ready && !host && !$('lobby').hidden) lobby('部屋を作った人が始めるのを待っています…');
}
export async function ready(cam) {
  const vs = S.vs;
  if (!vs?.kind) return;
  unlockAudio();
  vs.load = true; drawRoom(); lobby('準備しています…');
  let err = cam ? await enterAR() : '';
  if (!err && vs.kind === 'duel') {
    if (S.vs === vs) lobby('人を見つけるAIを読みこんでいます…（はじめは約20MB）');
    try { await F.finder.load(); } catch { err = 'AIを読みこめませんでした。電波のよい所でもう一度ためしてください。'; }
  }
  if (S.vs !== vs) { if (cam && !S.vs && S.mode === 'menu') { const n = $('lnote').textContent, open = !$('lobby').hidden; goMenu(); if (open) lobby(n, true); } return; }
  vs.load = false;
  if (err) { drawRoom(); return lobby(err, true); }
  setReady();
  lobby(vs.link.host ? '全員がそろったら「はじめる」を押してください' : '部屋を作った人が始めるのを待っています…');
}
export function setReady() {
  const vs = S.vs;
  if (vs.link.host) { vs.players.get(0).ready = true; spread(); if (S.mode === 'over') begin(); } else tell({ t: 'ready' }, 0);
}
export function begin() {                  // 部屋の主が始める
  const vs = S.vs, ids = [...vs.players.keys()];
  if (ids.length > 2) for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }      // チーム戦の組み分けは、くじ引き
  if (!vs.link.host || ids.length < 2 || [...vs.players.values()].some(p => !p.ready)) return;
  vs.link.locked = true;
  const c = Math.floor(Math.random() * PALETTES.length);
  const song = drawSong();
  tell({ t: 'start', c, l: ids, n: vs.night, s: song }); go(c, ids, vs.night, song);
}
function go(c, ids, night, song) { for (const p of S.vs.players.values()) p.ready = false; R.startParty(c, ids, night, song); }

function onMsg(m, from) {
  const vs = S.vs, G = S.G?.net ? S.G : null, f = G?.foes.get(from), host = vs.link.host, chief = from === 0;
  switch (m.t) {
    // 部屋
    case 'hello':
      if (host || !chief || !MODES[m.k]?.max) break;
      vs.kind = m.k; vs.me = num(m.id, 1, 3); tell({ t: 'me', ...mine() }, 0); lobby('つながりました！'); break;
    case 'full': S.vs = null; vs.link.close(); lobby('このへやには入れません。満員か、もう始まっています。', true); break;
    case 'me': if (host && vs.players.has(from)) { Object.assign(vs.players.get(from), { name: text(m.name, 8) || 'ななし', title: text(m.title, 20), lv: Math.floor(num(m.lv, 1, 999)), suit: suitOf(m.suit), emote: emoteOf(m.emote) }); spread(); lobby('友だちが入りました！'); } break;
    case 'room':
      if (host || !chief || !Array.isArray(m.l)) break;
      vs.players = new Map(m.l.slice(0, 4).map(a => [num(a[0], 0, 3), { name: text(a[1], 8), title: text(a[2], 20), lv: Math.floor(num(a[3], 1, 999)), ready: !!a[4], suit: suitOf(a[5]), emote: emoteOf(a[6]) }]));
      vs.night = Math.floor(num(m.n, 1, 5)); drawRoom(); if (S.mode === 'over' && vs.players.get(0)?.ready) $('gain').textContent = '部屋の主がもう一度やりたがっています'; break;
    case 'ready': if (host && vs.players.has(from)) { vs.players.get(from).ready = true; spread(); if (S.mode === 'over') { $('gain').textContent = `${vs.players.get(from).name}がもう一度やりたがっています`; begin(); } } break;
    case 'start': if (!host && chief && Array.isArray(m.l) && vs.kind) go(Math.floor(num(m.c, 0, PALETTES.length - 1)), m.l.slice(0, 4).map(x => num(x, 0, 3)), Math.floor(num(m.n, 1, 5)), String(m.s)); break;
    case 'bye': if (host) vs.link.drop(from); else if (chief) { vs.link.close(); lost(0, '部屋の主がやめました。'); } break;
    case 'left': if (!host && chief) gone(num(m.i, 0, 3)); break;
    // ぬる
    case 'ink': if (G && !G.result && Array.isArray(m.l)) for (const s of m.l.slice(0, 80)) if (Array.isArray(s)) field.splat((G.run?.base || 0) + M.flip(from) * num(s[0], -99, 99), num(s[1], -1.5, 1.5), num(s[2], 0.02, 0.7), G.kind === 'coop' || G.run ? 0 : R.teamOf(from)); break;
    case 'wipe': if (G && !G.result && Array.isArray(m.l)) for (const s of m.l.slice(0, 40)) if (Array.isArray(s)) field.erase((G.run?.base || 0) + M.flip(from) * num(s[0], -99, 99), num(s[1], -1.5, 1.5), num(s[2], 0.02, 0.5)); break;
    case 'aim': if (f) { f.ty = M.flip(from) * num(m.y, -4, 4); f.te = num(m.e, -1.5, 1.5); } break;
    case 'area': if (G?.kind === 'paint' && !host && chief && Array.isArray(m.l)) { G.result = m.l.slice(0, 4).map(a => [num(a[0], 0, 3), num(a[1], 0, 100)]); if (S.mode === 'over') R.showParty(); } break;
    // 点・ライフ
    case 'score': if (f) f.score = num(m.v, 0, 1e6); break;
    case 'final': if (f) { f.final = num(m.v, 0, 1e6); if (S.mode === 'over') R.showParty(); } break;
    case 'hit':
      if (!G || S.mode !== 'play' || G.down > 0) break;
      G.lastHit = from; F.takeHit(num(m.n, 1, MAX_HIT), from); tell({ t: 'life', v: G.life }); break;
    case 'life': if (f && !f.down) f.life = num(m.v, 0, 100); break;
    case 'down': if (f) foeDown(G, f, m); break;
    case 'up': if (f) { f.down = f.dive = false; f.life = 100; f.wear?.suit.clean(); } break;
    case 'seen': if (G) G.seen = num(m.v, 0, 2); break;
    // 遮蔽物・アイテム・ママ
    case 'cov': if (G?.kind === 'duel' && chief && Object.hasOwn(COVERS, m.k)) { const old = G.covers.find(c => c.id === m.i); if (!old) F.addCover(num(m.i, 0, 9), m.k, num(m.x, -5, 5), num(m.z, -6, -0.8)); } break;
    case 'cd': { const c = G?.covers.find(x => x.id === m.i); if (c) F.hurtCover(c, num(m.n, 0, 20)); break; }
    case 'item': if (G && Object.hasOwn(ITEMS, m.k)) F.gotItem(m.k); break;
    case 'dive': if (f) f.dive = !!m.v; break;
    case 'sp': if (f && S.mode === 'play' && Object.hasOwn(SPECIALS, m.k)) { say(`${f.name}の必殺技！`, SPECIALS[m.k].name, 1200); sfx.special(); } break;
    case 'mama': if (G && chief) callMama(); break;
    // 協力プレイ
    case 'sim': if (G?.kind === 'coop' && chief && live()) R.onSim(m); break;
    case 'orb': { const d = G?.drones.find(x => x.id === m.i); if (d && chief && S.mode === 'play') G.run ? F.shootOrb(d, num(m.o, -1, 1)) : F.volley(d); break; }
    case 'dh': { const d = G?.drones.find(x => x.id === m.i); if (d && host && S.mode === 'play') { if (m.c) d.slow = 2; F.rawHit(d, num(m.n, 0, G.run ? 400 : 20), from, !!m.s); } break; }
    case 'dk': { const d = G?.drones.find(x => x.id === m.i); if (d && chief) F.kill(d, m.by); break; }
    case 'wave': if (G?.kind === 'coop' && chief) R.setWave(num(m.n, 1, 9)); break;
    case 'end': if (G?.kind === 'coop' && chief) R.endCoop(!!m.win); else if (G?.run) Q.onNet(m, from); break;
    default: if (G?.run) Q.onNet(m, from); else if (G?.mt) M.onNet(m, from);
  }
}
function foeDown(G, f, m) {
  f.down = true; f.life = 0; f.downs = num(m.n, 0, 99);
  if (G.kind === 'duel') {
    if (S.mode === 'over') return R.showParty();
    if (f.downs >= DUEL.wins) return R.finishParty();
    G.kills++; fx.banner(`${f.downs}本！`, `あと${DUEL.wins - f.downs}本で勝ち`, 'ko', 1300); fx.shake(12); fx.confetti(40, 'sides'); fx.rush(S.inks[0], 0.7); sfx.impact(); return sfx.boom(true);
  }
  if (G.kind !== 'paint' && !M.on() || S.mode !== 'play') return;
  burst(f.p, S.inks[f.ally ? 1 : 0], 30, 4); sfx.boom(true, f.p);
  if (f.ally) return say(`${f.name}がやられた！`, '4秒で復活', 1100);
  if (m.by !== S.vs.me) return;
  G.kills++; ring(f.p, S.inks[0], 2, 0.4);
  F.myPaint(f.yaw, Math.max(-1.2, Math.min(1.2, f.el)), 0.5);
  fx.kill(f.p, 0); fx.shake(9);
  say(`${f.name}をたおした！`, `${M.on() ? 4 : 3}秒ぬれない`, 1300);
}
function gone(id) {                        // だれかが抜けた。まだ2人以上いれば続ける
  const vs = S.vs, name = vs.players.get(id)?.name || '友だち', G = S.G?.net ? S.G : null;
  vs.players.delete(id);
  const f = G?.foes.get(id);
  if (f) { R.dropFoe(f); if (S.mode !== 'over') G.foes.delete(id); else f.final ??= f.score; }
  if (S.mode === 'over') R.showParty(); else M.left();
  if (vs.players.size >= 2) { if (live()) say(`${name}が抜けました`, '', 1500); return drawRoom(); }
  if (G?.run && vs.link.host && S.mode !== 'over') return say(`${name}が抜けました`, 'ここからは1人で進もう', 2000);
  if (G || !vs.link.host) return lost(0, '友だちがいなくなりました。');
  drawRoom(); lobby(`${name}が抜けました。ほかの友だちを待っています…`, true);
}
function lost(id, why = '友だちとの接続が切れました。') {
  const vs = S.vs;
  if (id !== 0) { tell({ t: 'left', i: id }); return gone(id); }   // 部屋の主から見て、だれかが切れた
  vs.link.close(); S.vs = null; F.finder.stop(); $('arms').hidden = true;
  if (S.G?.net && S.G.run && S.mode !== 'over') { R.finishDungeon(false); $('why').textContent = '冒険終了'; const d = document.createElement('div'); d.textContent = why; $('gain').prepend(d); $('again').disabled = true; $('again').textContent = 'もう一度あそぶ'; return; }
  if (live()) { R.endPlay(); $('final').textContent = '--'; $('why').textContent = '対戦終了'; $('stat').textContent = ''; }
  if (S.mode === 'over') {
    if ($('final').textContent === '--') $('why').textContent = '対戦終了';
    $('gain').textContent = why; $('again').disabled = true; $('again').textContent = 'もう一度あそぶ';
    return show('over');
  }
  goMenu(true); lobby(why, true);
}
export async function share() {
  const vs = S.vs, m = MODES[vs.kind], url = inviteURL(vs.link.code);
  try {
    if (navigator.share) await navigator.share({ title: 'INKROOM 〜ママに怒られる〜', text: `INKROOMで${m.party || m.name}しよう！`, url });
    else { await navigator.clipboard.writeText(url); $('lnote').textContent = 'リンクをコピーしました。友だちに送ってください。'; }
  } catch (e) { if (e.name !== 'AbortError') $('lnote').textContent = '送れませんでした。上のコードを友だちに伝えてください。'; }
}
