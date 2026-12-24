// 協力ダンジョンの通信。敵・部屋の進み方は、部屋を作った人（番号0）の端末が決めて全員に配る。
// ライフ・力・コインは1人ずつ別。向きは、部屋に入ったときの正面(R.base)からの角度でやりとりする。
import { S, $, num, clamp, rand, pick, turn, tell, say } from './state.js';
import { KINDS, KIND_IDS, COVERS } from './config.js';
import { ROOMS, PERKS } from './perks.js';
import { scene, camera, aim, look3, yawTo, elOf, yawOf, polar, burst, ring, field } from './view.js';
import * as F from './fight.js';
import * as D from './dungeon.js';
import { finishDungeon } from './rules.js';
import { makeBuddy, makeTag, makeBubble } from './monsters.js';
import { sfx } from './sound.js';

export const online = () => !!(S.G?.run && S.G.net);
export const chief = () => !online() || S.vs?.me === 0;
export const heads = () => online() ? 1 + S.G.foes.size : 1;
export const base = () => online() ? S.G.run.base : yawOf(camera.quaternion);
const out = y => +turn(y - S.G.run.base).toFixed(3), safe = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').slice(0, n);
const IDS = [...KIND_IDS, 'sneaker', 'slime', 'nabe', 'ghost', 'clock', 'lamp', 'mimic', 'dust', 'remote', 'woofer', 'fridge', 'washer', 'king', 'fake'], ST = ['', 'roam', 'wind', 'dash', 'back', 'show', 'aim', 'blow', 'tired'], CT = Object.keys(COVERS);
const NEED = () => 10 + S.G.run.r.floor;                 // 仲間のバブルを割るのに必要なダメージ
const nameOf = pid => pid === S.vs?.me ? 'あなた' : S.G.foes.get(pid)?.name || '仲間';

// ---- 部屋の主から全員へ：知らせと演出 ------------------------------------
export function shout(b, s = '', ms = 1600, snd = '') { say(b, s, ms); if (online()) tell({ t: 'sy', b, s, m: ms, n: snd }); }
export function fx(p, c, z, snd = '') { if (online()) tell({ t: 'fx', y: out(yawTo(p)), e: +elOf(p).toFixed(2), d: +p.length().toFixed(2), c, z, n: snd }); }

// ---- 進み方をそろえる ---------------------------------------------------
export function openRoom(o) { if (online() && chief()) tell({ t: 'rm', o: o.floor, k: o.type, b: o.boss || '', r: S.G.run.real }); }
export function done() {                                 // えらび終わった。全員がそろったら次へ
  const R = S.G.run; R.phase = 'wait'; hold();
  if (chief()) R.done.add(0); else tell({ t: 'dn' }, 0);
}
const hold = () => { if (S.G.foes.size) say('みんなを待っています…', '', 1500); };
export function vote(i) { const R = S.G.run; if (R.mine === i) return; R.mine = i; sfx.tap(); if (chief()) voted(0, i); else tell({ t: 'vt', i }, 0); }
function voted(pid, i) { const R = S.G.run; if (R.phase !== 'doors' || !R.objs[i]) return; if (!R.votes.size) R.voteT = 0; R.votes.set(pid, i); tell({ t: 'vs', l: [...R.votes] }); drawVotes(); }
function drawVotes() {
  const R = S.G.run;
  R.objs.forEach((o, i) => {
    const t = [...R.votes].filter(v => v[1] === i).map(v => nameOf(v[0])).join('・'); if (o.said === t) return; o.said = t;
    o.tag?.dispose(); o.tag = null; if (!t) return;
    o.tag = makeTag(t, '#ffd400'); o.tag.root.position.set(0, 1.42, 0.15); o.m.root.add(o.tag.root);
  });
}
function decide() {
  const R = S.G.run, n = R.objs.map((_, i) => [...R.votes.values()].filter(v => v === i).length), top = Math.max(...n), i = pick(n.map((v, k) => v === top ? k : -1).filter(k => k >= 0));
  tell({ t: 'go', i }); D.goDoor(R.objs[i]);
}

// ---- 仲間の姿と、たおれたときのバブル ------------------------------------
const spot = (f, pid) => polar(f, S.G.run.base + [-0.2, 0.2, -0.52, 0.52][pid % 4], 0.36, 4.4);
function pals(dt) {
  const G = S.G, k = 1 - Math.exp(-dt * 9), t = G.run.t; let i = 0;
  for (const f of G.foes.values()) {
    if (!f.pal) { const c = [S.inks[2], S.inks[3], '#f6f7fb'][i % 3]; f.ink = c; f.pal = makeBuddy(c); f.tag = makeTag(f.name, c); f.tag.root.scale.multiplyScalar(2.8); f.tag.root.position.y = 1.6; f.pal.root.add(f.tag.root); scene.add(f.pal.root); }
    i++; const r = f.pal.root;
    f.yaw += turn(f.ty - f.yaw) * k; f.el += (f.te - f.el) * k;
    if (f.down && !f.bub) { const m = makeBubble(f.ink); r.add(m.root); f.bub = { res: true, pid: f.pid, p: r.position, size: 0.42, m }; }
    if (!f.down && f.bub) { f.bub.m.dispose(); f.bub = null; burst(r.position, f.ink, 24, 4); ring(r.position, '#ffffff', 2, 0.4); sfx.rise(); }
    if (f.down) { spot(r.position, f.pid); r.position.y += Math.sin(t * 2 + i) * 0.06; f.bub.m.root.scale.setScalar(1.25 + (f.res || 0) * 0.35 + Math.sin(t * 5) * 0.03); r.scale.setScalar(0.32); }
    else { polar(r.position, f.yaw + [0.15, -0.15, 0.27][i % 3], f.el - 0.2 + Math.sin(t * 3 + i) * 0.015, 4.6); r.scale.setScalar(0.17); }
    r.lookAt(0, 0, 0); r.visible = f.down || G.run.phase === 'room' && !f.dive;
  }
}
export function dropPal(f) { f.bub?.m.dispose(); f.bub = null; f.tag?.dispose(); f.tag = null; f.pal?.dispose(); f.pal = null; }
export const bubbles = () => online() ? [...S.G.foes.values()].filter(f => f.bub).map(f => f.bub) : [];
export function rescue(x, n) { burst(x.p, '#ffffff', 5, 2); sfx.hit(); tell({ t: 'rv', n: +n.toFixed(1) }, x.pid); }
export function fallen() {                               // たおれた。仲間がバブルを割るか、部屋をクリアすると復活
  const G = S.G; G.power = 0; G.roll = null; G.special = null; G.downs++; G.down = Infinity; G.res = 0; F.setFiring(false); F.setAds(false); F.setDive(false);
  sfx.boom(true); F.dirtyScreen(4); say('たおれた！', G.foes.size ? '仲間がバブルを割ると、復活できる' : '', 2600); status();
}
export function rise(k, by) {
  const G = S.G; if (!(G.down > 0)) return;
  G.down = 0; G.res = 0; G.life = Math.max(1, Math.round(G.max * k)); G.ink = 1; G.run.bub = Math.max(1, G.run.bub); sfx.gift(); burst(look3().clone().multiplyScalar(2), S.inks[0], 30, 4);
  say('復活！', by === undefined ? '' : `${nameOf(by)}が助けてくれた`, 1500); status(); if (by !== undefined) tell({ t: 'up2', by });
}
const status = () => { const G = S.G; look3(); tell({ t: 'st', y: out(yawTo(aim)), e: +elOf(aim).toFixed(3), l: Math.round(G.life / G.max * 100), d: G.down > 0 ? 1 : 0, r: +((G.res || 0) / NEED()).toFixed(2) }); };
let shownMates = '';
export function drawMates() {                             // 左上に、仲間の名前とライフ
  const box = $('mates'), on = online(); box.hidden = !on; if (!on) return;
  const l = [...S.G.foes.values()], key = l.map(f => `${f.pid}${f.name}${Math.round(f.life / 4)}${f.down}${f.ink}`).join('|'); if (key === shownMates && box.childElementCount === l.length) return; shownMates = key;
  box.replaceChildren(...l.map(f => { const d = document.createElement('div'), n = document.createElement('span'), i = document.createElement('i'), b = document.createElement('b'); n.textContent = f.name + (f.down ? '　助けて！' : ''); b.style.width = (f.down ? 0 : f.life) + '%'; b.style.background = f.ink || '#fff'; i.append(b); d.append(n, i); d.classList.toggle('sos', !!f.down); return d; }));
}
export const helpTip = () => S.G.down > 0 ? [`仲間を待とう　復活 ${Math.round((S.G.res || 0) / NEED() * 100)}%`, true] : [...S.G.foes.values()].some(f => f.down) ? ['バブルを撃って、仲間を助けよう', true] : null;

// ---- 毎フレーム ---------------------------------------------------------
export function netStep(dt) {
  const G = S.G, R = G.run; pals(dt);
  const move = l => l.map(([y, e, r]) => [out(y), e, r]);
  if (G.wiped.length) tell({ t: 'wipe', l: move(G.wiped.splice(0, 40)) });
  if (G.out.length) tell({ t: 'ink', l: move(G.out.splice(0, 80)) });
  if ((R.stT = (R.stT || 0) - dt) <= 0) { R.stT = 0.16; status(); }
  if (!chief()) return;
  if (R.phase === 'wait') { if ([0, ...G.foes.keys()].every(id => R.done.has(id))) { R.done.clear(); return R.begun ? D.doorsUp() : D.enterRoom(); } }
  if (R.phase === 'doors' && R.votes.size) { R.voteT += dt; if (R.voteT > 12 || R.voteT > 0.8 && [0, ...G.foes.keys()].every(id => R.votes.has(id))) return decide(); }
  if (R.phase !== 'room') return;
  if (G.down > 0 && [...G.foes.values()].every(f => f.down)) { if ((R.lostT = (R.lostT || 0) + dt) > 1) { tell({ t: 'end', win: false }); return finishDungeon(false); } } else R.lostT = 0;
  if ((G.tick -= dt) > 0) return; G.tick = 0.1;
  tell({ t: 'ds', n: D.left(), m: move(G.mess.splice(0, 40)), c: G.covers.map(c => [c.id, CT.indexOf(c.type), out(c.yaw), +c.dist.toFixed(2), c.hp]), b: R.bed ? [R.snore.on ? 1 : 0, +R.wake.toFixed(2)] : 0,
    l: G.drones.map(d => [d.id, IDS.indexOf(d.kind), out(yawTo(d.p)), +elOf(d.p).toFixed(3), +d.p.length().toFixed(2), Math.ceil(d.hp / d.max * 100), (d.armor ? 1 : 0) | (d.elite ? 2 : 0) | (d.rage ? 8 : 0) | (d.wink ? 16 : 0) | (d.cast > 0 ? 32 : 0) | (d.slow > 0 ? 64 : 0) | (d.fakes ? 128 : 0), Math.max(0, ST.indexOf(d.st || '')), +((d.kind === 'clock' ? d.fuse : d.shoot ? d.cool : d.wait) || 0).toFixed(2), +(d.fade ?? 1).toFixed(2), +(d.size / KINDS[d.kind].size).toFixed(2)]) });
}
function sync(m) {                                       // 部屋の主から届いた敵のようすに合わせる
  const G = S.G, R = G.run, ids = new Set(); if (!Array.isArray(m.l) || R.phase !== 'room') return;
  for (const a of m.l.slice(0, 40)) {
    if (!Array.isArray(a)) continue;
    const [id, k, y, e, r, hp, fl, st, x, fade, z] = a.map(Number), kind = IDS[k]; if (!kind || ![id, y, e, r, z].every(Number.isFinite)) continue; ids.add(id);
    const at = { ty: R.base + y, te: clamp(e, -1.5, 1.5), td: clamp(r, 0.4, 12) };
    let d = G.drones.find(o => o.id === id); if (!d) d = D.guestSpawn(kind, { id, yaw: at.ty, el: at.te, dist: at.td, near: at.td, elite: !!(fl & 2), ...at }, clamp(z, 0.3, 2));
    const p = num(hp, 0, 100); if (p < d.hp) d.flash = Math.max(d.flash, 0.6);
    Object.assign(d, at, { hp: p, max: 100, armor: !!(fl & 1), rage: !!(fl & 8), wink: !!(fl & 16), cast: fl & 32 ? 0.3 : 0, slow: fl & 64 ? 1 : 0, fakes: !!(fl & 128), st: ST[st] || '', wait: num(x, 0, 20), fuse: num(x, 0, 20), cool: num(x, 0, 20) }); if (kind === 'ghost') d.fade = num(fade, 0, 1);
    if (KINDS[kind].mon && ['washer', 'fridge', 'king'].includes(kind)) R.boss = d;
  }
  for (const d of [...G.drones]) if (!ids.has(d.id)) F.removeDrone(d);
  R.left = num(m.n, 0, 99); if (Array.isArray(m.b) && R.bed) { const on = !!m.b[0]; if (on && !R.snore.on) sfx.snore(); R.snore.on = on; R.wake = num(m.b[1], 0, 1); }
  if (Array.isArray(m.c)) F.syncCovers(m.c.slice(0, 9).map(c => [num(c[0], 0, 9), CT[c[1]] || CT[0], R.base + num(c[2], -4, 4), num(c[3], 1, 5), num(c[4], 0, 99)]));
  if (Array.isArray(m.m)) for (const s of m.m.slice(0, 40)) if (Array.isArray(s)) field.splat(R.base + num(s[0], -99, 99), num(s[1], -1.5, 1.5), num(s[2], 0.02, 0.7), 1);
}
export function onNet(m, from) {
  const G = S.G, R = G.run, f = G.foes.get(from), host = chief(), boss = from === 0 && !host; if (S.mode === 'over') return;
  switch (m.t) {
    case 'st': if (f) { const d = !!m.d; if (d && !f.down) { say(`${f.name}がたおれた！`, 'バブルを撃って助けよう', 1700); sfx.boom(false); } Object.assign(f, { ty: R.base + num(m.y, -4, 4), te: num(m.e, -1.5, 1.5), life: num(m.l, 0, 100), down: d, res: num(m.r, 0, 1) }); } break;
    case 'rv': if (G.down > 0) { G.res = (G.res || 0) + num(m.n, 0, 40); if (G.res >= NEED()) rise(0.4, from); } break;
    case 'up2': if (f) { f.down = false; say(`${f.name}が復活！`, '', 1000); if (m.by === S.vs.me) { G.saved = (G.saved || 0) + 1; D.coins(5); } } break;
    case 'dn': if (host) R.done.add(from); break;
    case 'vt': if (host) voted(from, Math.floor(num(m.i, 0, 3))); break;
    case 'oc': if (host) D.pickChest(Math.floor(num(m.i, 0, 2))); break;
    case 'ld': if (host) R.loud = Math.max(R.loud, m.b ? 0.6 : 0.16); break;
    case 'ch': if (host) { const c = G.covers.find(x => x.id === m.i); if (c) F.hurtCover(c, num(m.n, 0, 40)); } break;
    // ここから下は、部屋の主からだけ
    case 'ds': if (boss && (S.mode === 'play' || S.mode === 'break')) sync(m); break;
    case 'rm': if (boss && Object.hasOwn(ROOMS, m.k)) { Object.assign(R.r, { floor: Math.floor(num(m.o, 1, 10)), type: m.k, boss: safe(m.b, 10) }); R.real = Math.floor(num(m.r, 0, 2)); D.enterRoom(); $('fade').classList.remove('on'); } break;
    case 'clr': if (boss) D.roomDone(!!m.b); break;
    case 'dr': if (boss && Array.isArray(m.l) && m.l.length && m.l.every(x => Object.hasOwn(ROOMS, x))) D.doorsUp(m.l.slice(0, 3)); break;
    case 'vs': if (boss && Array.isArray(m.l) && R.phase === 'doors') { R.votes = new Map(m.l.slice(0, 4).map(v => [num(v?.[0], 0, 3), num(v?.[1], 0, 3)])); drawVotes(); } break;
    case 'go': { const o = R.objs[Math.floor(num(m.i, 0, 3))]; if (boss && o && R.phase === 'doors') D.goDoor(o); break; }
    case 'op': { const o = R.objs.find(x => x.box && x.i === m.i); if (boss && o) D.openChest(o); break; }
    case 'tc': if (boss && S.mode === 'play') D.take(G.drones.find(d => d.id === m.i), num(m.n, 0, 40), num(m.k, 0, 1)); break;
    case 'wk': if (boss && R.bed) D.scold(); break;
    case 'sy': if (boss) { say(safe(m.b, 24), safe(m.s, 40), num(m.m, 300, 4000)); if (Object.hasOwn(sfx, m.n)) sfx[m.n](true); } break;
    case 'fx': if (boss && /^#[0-9a-f]{6}$/i.test(m.c)) { const p = polar(look3().clone(), R.base + num(m.y, -4, 4), num(m.e, -1.5, 1.5), num(m.d, 0.5, 9)); ring(p, m.c, num(m.z, 0.2, 6), 0.45); burst(p, m.c, 14, 4); if (Object.hasOwn(sfx, m.n)) sfx[m.n](true); } break;
    case 'end': if (boss) finishDungeon(!!m.win); break;
  }
}
