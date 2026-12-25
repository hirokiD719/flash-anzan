// ダンジョン「まよなかの大そうじ」。部屋 → ごほうび → ドアをえらぶ、をくり返して10部屋目の大ボスをめざす
import * as fx from './fx.js';
import * as THREE from './vendor/three.module.min.js';
import { WEAPONS } from './weapons.js';
import { PERKS, ROOMS, LAST, MID, PRICE, COIN, UPS, DEX, NIGHTS, MAX_NIGHT, starAt, elite, banked, lineup, crowd, tough, hits } from './perks.js';
import { save, store } from './progress.js';
import { S, $, rand, pick, clamp, turn, tell, say, show, hush } from './state.js';
import { scene, camera, field, aim, look3, elOf, yawTo, yawOf, polar, dirOf, burst, ring, mood } from './view.js';
import * as F from './fight.js';
import { fresh, soloInks, finishDungeon } from './rules.js';
import { makeDoor, makeChest, makeBed, makeDuck, makeBuddy, addCrown } from './monsters.js';
import { setArea, areaOf, drift as drifting, dim } from './areas.js';
import { dropProp } from './special.js';
import * as Q from './squad.js';
import { sfx } from './sound.js';

const SVG = 'http://www.w3.org/2000/svg';
const lvl = id => S.G?.run?.r.perks[id] || 0;
export const up = id => clamp(Math.floor(save.up[id]) || 0, 0, UPS[id].price.length);      // 買ってある強化の段階
export const openNight = () => clamp(Math.max(save.n.night || 0, save.n.dungeon ? 1 : 0) + 1, 1, MAX_NIGHT);      // 遊べるいちばん先の周
export const starred = k => (save.dex[k] || 0) >= starAt(k);
const harm = () => hits(S.G.run.r.floor, S.G.run.r.night);
export const on = () => !!S.G?.run;
const el = (tag, text = '', cls = '') => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
export function icon(d) { const s = document.createElementNS(SVG, 'svg'), p = document.createElementNS(SVG, 'path'); s.setAttribute('viewBox', '0 0 24 24'); p.setAttribute('d', d); s.append(p); return s; }

// ---- 始まり・続き ----------------------------------------------------
export const saved = () => save.run?.floor > 0 && WEAPONS[save.run.weapon] && ROOMS[save.run.type] ? save.run : null;
export function startDungeon(cont) {
  const old = cont && saved();
  const r = old ? JSON.parse(JSON.stringify(old)) : newRun(clamp(save.deep || 1, 1, openNight()));
  r.night ||= 1; r.dice ||= 0;
  soloInks();
  const G = fresh('dungeon', r.weapon); setRun(r);
  if (r.at === 'doors' && Array.isArray(r.doors) && r.doors.every(d => ROOMS[d])) { atmosphere(); G.wait = 0.3; say('つづきから', 'ドアを撃って、次の部屋へ', 1800); doorsUp(r.doors); }
  else if (!old && up('start')) { atmosphere(); ready(up('start')); }
  else enterRoom();
}
// 旅じたく：出発の前に力をえらぶ
const newRun = night => ({ floor: 1, type: 'fight', at: 'room', life: 100 + up('heart') * 15, max: 100 + up('heart') * 15, coins: up('wallet') * 10, perks: {}, weapon: save.weapon, kills: 0, doors: null, night, dice: up('reroll') });
export function setRun(r) {
  const G = S.G; G.run = { r, phase: '', objs: [], queue: [], next: 0, t: 0, allies: [], buddyT: 0, bub: 0, proc: 0, loud: 0, wake: 0, base: yawOf(camera.quaternion), done: new Set(), votes: new Map(), real: 0, left: 0 };
  $('diveB').hidden = false; G.kills = r.kills || 0; tune(); G.life = r.life; allies();
}
// 協力ダンジョン。最初の部屋は、全員の準備がそろってから
export function startNet(night) {
  setRun(newRun(night)); atmosphere(); S.G.startAt = performance.now() + 2600; say('協力ダンジョン', `${night > 1 ? night + '周目。' : ''}たおれた仲間は、バブルを撃って助けよう`, 2500);
  if (up('start')) later(0.1, () => ready(up('start'))); else Q.done();
}
// 途中でやめても、ここまでのコインは持ち帰る
export function cashOut() { if (!Q.online() || S.mode === 'over') return; const { r } = S.G.run; save.bank += banked(r.coins, r.floor, false, r.night); store(); }
function ready(n) { const ids = draws(3, false); ask({ title: '力をえらんで出発', sub: n > 1 ? `あと${n}つ` : '', cards: () => ids.map(id => perkCard(id)), then: () => n > 1 ? ready(n - 1) : Q.online() ? Q.done() : enterRoom() }); }
function keep() { if (Q.online() || S.story) return; const G = S.G, { r } = G.run; r.life = Math.round(G.life); r.kills = G.kills; save.run = JSON.parse(JSON.stringify(r)); store(); }
export function forget() { save.run = {}; store(); }
// 力に合わせてブキの数字を作り直す
function tune() {
  const G = S.G, { r } = G.run, w = WEAPONS[r.weapon], q = 0.83 ** lvl('rapid'), b = 1 + 0.25 * lvl('big');
  G.w = { ...w, cost: w.cost * 0.75 ** lvl('tank'), gap: w.gap * q, size: Math.min(0.42, w.size * b) };
  if (w.full) G.w.full = w.full * q;
  if (w.spin) G.w.spin = w.spin * q;
  if (w.kind === 'roller') G.w.dmg = w.dmg / Math.sqrt(q);
  G.max = r.max;
}
function gain(id) {
  const G = S.G, { r } = G.run;
  r.perks[id] = lvl(id) + 1;
  if (id === 'heart') { r.max += 25; G.life += 25; }
  tune(); allies(); G.life = Math.min(G.max, G.life);
}
function allies() {
  const R = S.G.run, n = lvl('duck');
  while (R.allies.length < n) { const m = makeDuck(); m.root.scale.setScalar(0.17); scene.add(m.root); R.allies.push({ m, cool: rand(0, 1), at: [[0.42, 0.42], [-0.42, 0.5], [0, 0.66]][R.allies.length] }); }
}
export function dropDungeon() {
  const R = S.G?.run; mood(null); setArea(null); $('fade').classList.remove('on');
  S.story?.stop(); if (!R) return;
  R.dead = true; clearObjs(); R.allies.forEach(a => a.m.dispose()); R.allies.length = 0; R.buddy?.dispose(); R.buddy = null;
}
const clearObjs = () => { const R = S.G.run; R.objs.forEach(o => o.m.dispose()); R.objs.length = 0; R.bed?.dispose(); R.bed = null; };
const area = () => areaOf(S.G.run.r.floor);
function atmosphere() { const a = area(), t = S.G.run.r.type; setArea(a); mood(a.sky, a.ground, t === 'mid' || t === 'last' ? a.k * 0.85 : a.k); dim(t === 'mid' || t === 'last' ? 0.8 : 1); }

// ---- 部屋 ----------------------------------------------------------
const later = (sec, f) => { const R = S.G.run; R.jobs ||= []; R.jobs.push([sec, f]); };       // 時間がたったら実行（一時停止中は止まる）
export function enterRoom() {
  const G = S.G, R = G.run, { r } = R, t = ROOMS[r.type], main = Q.chief(), net = Q.online();
  if (net) { R.jobs = []; Q.rise(0.3); G.startAt = performance.now() + 1900; G.out.length = G.mess.length = G.wiped.length = 0; }
  R.base = yawOf(camera.quaternion); R.begun = true; R.lostT = 0; if (main) R.real = Math.floor(Math.random() * 3);
  F.clearThings(); clearObjs(); field.clear(); $('ink').replaceChildren(); G.special = null; dropProp(); F.setFiring(false);
  Object.assign(R, { phase: 'room', queue: [], boss: null, next: 0.4, loud: 0, wake: 0, t: 0, danger: r.type === 'danger' });
  r.at = 'room'; r.doors = null; keep(); atmosphere();
  G.stage = 1 + r.floor * 0.3; G.ink = 1;
  S.mode = 'break'; G.wait = 1.9; show(null);
  say(`${r.night > 1 ? r.night + '周目　' : ''}${r.floor}部屋目　${t.name}`, r.floor === 1 ? `${area().name}：敵を全部たおそう。ライフは、もぐっても回復しない` : `${area().name}：${r.type === 'mid' ? BOSS[r.boss = midBoss(r)][1] : t.about}`, 2300);
  Q.openRoom(r);
  if (main && (r.type === 'fight' || r.type === 'danger')) { R.queue = lineup(r.floor, R.danger, r.night); for (let i = Q.heads(); i > 1; i--) R.queue.push(...lineup(r.floor, R.danger, r.night).slice(0, 3 + r.floor / 3)); covers(2); }
  if (main && r.type === 'mid') { covers(2); R.boss = r.boss; keep(); }
  if (main && r.type === 'last') { covers(3); R.boss = 'king'; }
  if (r.type === 'chest') chests();
  if (r.type === 'bath') { stage('duck'); later(0.5, bath); }
  if (r.type === 'shop') { stage('duck'); later(0.5, shop); }
  if (r.type === 'bed') bedroom();
}
const BOSS = { bear: ['くまの団長', '風船を3つとも割ろう', '落ちてきたら大チャンス'], satchel: ['ランドセル番長', '体当たりを、もぐってかわせ', 'フタが開いたら大チャンス'], dj: ['巨大スライムDJ', 'ビートにのまれるな', '音の波が来たら、もぐってかわせ'], washer: ['ぐるぐるウォッシャー', 'フタが開いたら撃て', 'フタが閉じている間は、攻撃が効かない'], fridge: ['ふぶき冷蔵庫', 'ふぶきが来たら、もぐってかわせ', 'ふぶきのあと、バテたときが大チャンス'], king: ['インク大王', '', ''] };
const midBoss = r => BOSS[r.boss] ? r.boss : r.night > 1 && !save.dex.fridge ? 'fridge' : openNight() > 1 && Math.random() < 0.5 ? 'fridge' : 'washer';
const covers = n => { for (let i = 0; i < n; i++) F.randomCover(i, 1.1); };
function stage() { const R = S.G.run, m = makeDuck(), y = Q.base(); m.root.scale.setScalar(1.15); polar(m.root.position, y, -0.08, 4.4); m.root.lookAt(0, m.root.position.y, 0); scene.add(m.root); R.objs.push({ m, prop: true, base: m.root.position.y }); }

export function update(dt) {
  const G = S.G, R = G.run;
  R.t += dt; R.proc -= dt;
  if (R.jobs) for (const j of [...R.jobs]) if ((j[0] -= dt) <= 0) { R.jobs.splice(R.jobs.indexOf(j), 1); j[1](); if (S.G !== G || S.mode !== 'play') return; }
  if (lvl('bubble') && R.bub < lvl('bubble') && (R.bubT = (R.bubT || 0) + dt) > 12) { R.bub++; R.bubT = 0; sfx.ready(); }
  props(dt); helpers(dt); drifting(dt);
  if (Q.online()) Q.netStep(dt);
  if (S.G !== G || S.mode !== 'play' || R.phase !== 'room') return;
  const t = R.r.type;
  if (lvl('melt') && !(G.down > 0) && (R.meltT = (R.meltT || 0) - dt) <= 0) {
    R.meltT = 0.25;
    for (const d of [...G.drones]) if (!d.armor && field.teamAt(yawTo(d.p), elOf(d.p)) === 0) { burst(d.p, S.inks[0], 1, 1); F.damage(d, 0.4 * lvl('melt'), 0, true); if (S.mode !== 'play' || R.phase !== 'room') return; }
  }
  if (t === 'bed') return bedStep(dt);
  if (!Q.chief()) return;
  if (R.boss && typeof R.boss === 'string') { R.boss = spawn(R.boss, { yaw: Q.base(), el: 0.14, dist: 7, near: { king: 5.4, bear: 6 }[R.boss] || 5 }); R.boss.home = R.boss.yaw; sfx.boom(true); Q.shout(BOSS[R.boss.kind][1], BOSS[R.boss.kind][2], 2600, 'boom'); return; }
  if (R.queue.length && (R.next -= dt) <= 0 && G.drones.length < Math.min(8, crowd(R.r.floor) + Q.heads() - 1)) { spawn(R.queue.shift(), { elite: Math.random() < elite(R.r.night) }); R.next = rand(0.5, 1.2); }
  if ((t === 'fight' || t === 'danger') && !R.queue.length && !G.drones.length) endRoom();
}
export function spawn(kind, o = {}) {
  const G = S.G, R = G.run, boss = !!BOSS[kind], d = F.addDrone(kind, { yaw: Q.base() + rand(-0.95, 0.95), ...o }, R.danger && !boss ? '#ffd400' : S.inks[1]);
  d.hp = d.max = d.hp * (boss ? 1 + 0.25 * (R.r.night - 1) : tough(R.r.floor, R.r.night) * (R.danger ? 1.5 : 1) * (d.elite ? 1.8 : 1)) * (o.hpk || 1) * (R.ease || 1) * (kind === 'dust' || kind === 'fake' ? 1 : 1 + (boss ? 0.7 : 0.35) * (Q.heads() - 1));
  if (d.elite) { d.size *= 1.2; d.model.root.children[0].scale.multiplyScalar(1.2); addCrown(d.model.root, d.mon ? 0.85 : 0.35); }
  d.slow = 0; if (d.mon) Object.assign(d, { st: 'roam', wait: rand(1.5, 3), fuse: 9 }, kind === 'nabe' || kind === 'washer' || kind === 'satchel' || kind === 'bear' ? { armor: true } : {}, kind === 'ghost' ? { fade: 1 } : {});
  return d;
}
// 協力ダンジョン：部屋の主から届いた敵を、こちらの画面にも出す
export function guestSpawn(kind, o, z) {
  const R = S.G.run, d = F.addDrone(kind, o, R.danger && !BOSS[kind] ? '#ffd400' : S.inks[1]);
  d.size *= z; d.model.root.children[0].scale.multiplyScalar(z); if (o.elite) addCrown(d.model.root, d.mon ? 0.85 : 0.35); if (kind === 'ghost') d.fade = 1; return d;
}
export const left = () => { const R = S.G.run; return !Q.chief() ? R.left : R.queue.length + S.G.drones.length; };
const endRoom = bed => { if (Q.online()) tell({ t: 'clr', b: bed ? 1 : 0 }); roomDone(bed); };
export function roomDone(bed) {
  const G = S.G, R = G.run, { r } = R;
  if (R.phase !== 'room') return;
  if (Q.online()) { for (const d of [...G.drones]) F.removeDrone(d); show(null); Q.rise(0.3); }
  if (bed) { R.phase = 'clear'; F.setFiring(false); coins(10); sfx.safe(); say('そーっと…', 'ぬけ出し成功！', 1300); return later(1.3, () => reward(true)); }
  R.phase = 'clear'; F.setFiring(false); F.setAds(false); G.special = null; dropProp();
  for (const o of [...G.orbs]) { burst(o.p, S.inks[0], 4, 2); F.removeOrb(o); }
  coins(r.type === 'mid' ? COIN.mid : COIN.clear + (R.danger ? 8 : 0));
  if (up('heal')) G.life = Math.min(G.max, G.life + 3 * up('heal'));
  sfx.clear(); hush(); fx.banner(S.story ? 'やったね！' : '部屋クリア！', '', 'clear', 1150); fx.confetti(46, 'sides');
  later(1.3, () => S.story ? S.story.won() : reward(R.danger || r.type === 'mid'));
}
export function coins(n, p) { const { r } = S.G.run; fx.coin(n, p); r.coins += Math.round(n * (1 + 0.5 * lvl('coin'))); }

// ---- えらぶ画面 ------------------------------------------------------
// cards: { icon, name, about, tag, price, off, pick }  pick が true を返したら画面を開いたままにする
// foot: 下のボタンの文  act: それを押したとき（なければ閉じる）  then: 閉じたあと（なければドアへ）
function ask({ title, sub, cards, foot, act, then }) {
  const G = S.G; S.mode = 'pick'; F.setFiring(false); F.setAds(false); F.setDive(false); G.dive = false; hush();
  const draw = () => {
    $('kTitle').textContent = title; $('kSub').textContent = typeof sub === 'function' ? sub() : sub || ''; $('kSub').hidden = !$('kSub').textContent;
    $('kCards').replaceChildren(...cards().map(c => {
      const b = el('button', '', 'card' + (c.rare ? ' rare' : '')), i = el('i'), t = el('span'); b.type = 'button'; b.disabled = !!c.off; i.append(icon(c.icon));
      t.append(el('strong', c.name), el('small', c.about)); b.append(i, t); if (c.tag) b.append(el('em', c.tag));
      b.onclick = () => { if (performance.now() - opened < 350) return; if (c.pick()) draw(); else done(); };
      return b;
    }));
    $('kFoot').hidden = !foot; $('kFoot').textContent = foot || '';
  };
  const opened = performance.now(), done = () => { if (S.G !== G || S.mode !== 'pick') return; show(null); S.mode = 'play'; sfx.tap(); (then || next)(); };
  $('kFoot').onclick = act || done; draw(); show('pick'); $('pick').scrollTop = 0; sfx.charged();
}
const next = () => S.story ? S.story.next() : Q.online() ? Q.done() : doorsUp();
const perkCard = (id, o = {}) => { const p = PERKS[id], n = lvl(id); return { icon: p.icon, name: p.name, about: p.about, rare: p.rare, tag: n ? `Lv.${n + 1}` : 'NEW', pick() { gain(id); sfx.gift(); }, ...o }; };
function draws(n, rare) {               // ごほうびの候補。同じものは出ない
  const ids = Object.keys(PERKS).filter(id => lvl(id) < PERKS[id].max), out = [];
  while (out.length < n && ids.length) {
    const want = Math.random() < (rare ? 0.75 : 0.24) + 0.08 * up('luck'), l = ids.filter(id => !!PERKS[id].rare === want), id = pick(l.length ? l : ids);
    out.push(id); ids.splice(ids.indexOf(id), 1);
  }
  return out;
}
export function reward(rare) {
  const { r } = S.G.run, ids = draws(up('four') ? 4 : 3, rare);
  if (!ids.length) return next();
  ask({ title: 'ごほうびをえらぼう', sub: rare ? 'レアが出やすい！' : '', cards: () => ids.map(id => perkCard(id)), foot: r.dice > 0 ? `引き直す（あと${r.dice}回）` : '', act: r.dice > 0 ? () => { r.dice--; reward(rare); } : null });
}
function bath() {
  const G = S.G, { r } = G.run;
  ask({ title: 'いい湯だな', sub: () => `ライフ ${Math.ceil(G.life)} / ${G.max}`, cards: () => [
    { icon: PERKS.vamp.icon, name: 'ゆっくりつかる', about: 'ライフを60回復する', pick() { G.life = Math.min(G.max, G.life + 60); sfx.dive(); } },
    { icon: PERKS.heart.icon, name: '100まで数える', about: '最大ライフ+15。ライフも15回復する', pick() { r.max += 15; tune(); G.life += 15; sfx.dive(); } },
    { icon: PERKS.coin.icon, name: '湯ぶねの底をさらう', about: 'コインを35枚ひろう', pick() { r.coins += 35; sfx.coin(); } },
  ] });
}
export function shop() {
  const G = S.G, { r } = G.run, ids = draws(4, false), sold = new Set(); let pots = 0;
  const buy = (price, f) => () => { if (r.coins < price) { sfx.empty(); return true; } r.coins -= price; f(); sfx.coin(); return true; };
  ask({ title: 'アヒル商店', sub: () => `コイン ${r.coins}枚`, foot: '店を出る', cards: () => [
    ...ids.map(id => { const price = PERKS[id].rare ? PRICE.rare : PRICE.perk, s = sold.has(id); return perkCard(id, { tag: s ? '売り切れ' : `${price}枚`, off: s || r.coins < price, pick: buy(price, () => { sold.add(id); gain(id); }) }); }),
    { icon: PERKS.vamp.icon, name: '回復ドリンク', about: `ライフを30回復（今 ${Math.ceil(G.life)} / ${G.max}）`, tag: pots > 2 ? '売り切れ' : `${PRICE.heal}枚`, off: pots > 2 || r.coins < PRICE.heal || G.life >= G.max, pick: buy(PRICE.heal, () => { pots++; G.life = Math.min(G.max, G.life + 30); }) },
  ] });
}

// ---- ドアと宝箱（撃ってえらぶ） ----------------------------------------
function rollDoors() {
  const { r } = S.G.run, n = r.floor + 1;
  if (n === MID) return ['mid'];
  if (n === LAST) return ['last'];
  const out = ['fight'], pool = ['danger', 'danger', 'chest', 'chest', 'bed'];
  const calm = ['bath', 'shop', 'chest', 'bed'].includes(r.type);      // 戦わない部屋が続きすぎないように
  if (!calm && r.coins >= PRICE.heal * 2) pool.push('shop', 'shop');
  if (!calm && n > 2) pool.push('bath');
  if (!calm && (n === LAST - 1 || n === MID - 1)) out.push('bath');
  const extra = pool.filter(t => t !== r.type && !out.includes(t));
  while (out.length < (r.night >= 5 ? 2 : 3) && extra.length) { const t = pick(extra); if (!out.includes(t)) out.push(t); extra.splice(extra.indexOf(t), 1); }
  return out.sort(() => Math.random() - 0.5);
}
export function doorsUp(list) {
  const G = S.G, R = G.run, { r } = R;
  F.clearThings(); clearObjs(); G.special = null; F.setFiring(false);
  R.phase = 'doors'; list ||= rollDoors(); R.votes = new Map(); R.mine = -1; if (Q.online()) { if (Q.chief()) tell({ t: 'dr', l: list }); show(null); } r.at = 'doors'; r.doors = list; keep();
  const y = yawOf(camera.quaternion), gap = 0.235;
  list.forEach((id, i) => {
    const m = makeDoor(ROOMS[id], id === 'mid' || id === 'last' ? '' : `${r.floor + 1}部屋目`), a = y - (i - (list.length - 1) / 2) * gap;
    polar(m.root.position, a, 0, 6.4); m.root.position.y = -0.3; m.root.lookAt(0, -0.3, 0); m.root.scale.setScalar(0.01); scene.add(m.root);
    R.objs.push({ choice: true, id, m, p: m.root.position, size: 0.75, t: -i * 0.12, act() { Q.online() ? Q.vote(i) : goDoor(this); } });
  });
  if (S.mode === 'play') say('つぎはどこへ？', Q.online() ? 'ドアを撃って投票しよう' : 'ドアを撃ってえらぼう', 1800);
}
// 暗い幕が、インクのように流れ落ちて次の部屋が見える
export function lift() { const f = $('fade'); f.style.transition = 'none'; f.classList.remove('on'); void f.offsetWidth; f.style.transition = ''; fx.curtain('#070a12', 0.95); }
export function goDoor(o) {
  const R = S.G.run, { id } = o;
  R.phase = 'go'; o.opening = 0.01; sfx.door(); ring(o.p, ROOMS[id].color, 2.5, 0.5); hush();
  later(0.45, () => $('fade').classList.add('on'));
  if (Q.chief()) later(0.85, () => { R.r.floor++; R.r.type = id; enterRoom(); lift(); });
}
function chests() {
  const R = S.G.run, y = Q.base(), { real } = R;
  for (let i = 0; i < 3; i++) {
    const m = makeChest(), o = { choice: true, m, p: m.root.position, size: 0.42, t: -i * 0.15, i, real: i === real, twitch: rand(1, 2.4), box: true };
    polar(m.root.position, y - (i - 1) * 0.2, -0.14, 6); m.root.lookAt(0, m.root.position.y, 0); m.root.scale.setScalar(0.01); scene.add(m.root);
    o.act = () => Q.chief() ? pickChest(i) : tell({ t: 'oc', i }, 0); R.objs.push(o);
  }
}
export function pickChest(i) { const o = S.G.run.objs.find(x => x.box && x.i === i && x.choice); if (!o || S.G.run.phase !== 'room') return; if (Q.online()) tell({ t: 'op', i }); openChest(o); }
export function openChest(o) {
  const R = S.G.run, yaw = yawTo(o.p), e = elOf(o.p);
  F.setFiring(false);
  if (o.real) {
    o.opening = 0.01; o.choice = false; R.phase = 'clear'; for (const x of R.objs) x.choice = false;
    burst(o.p, '#ffd400', 40, 5); ring(o.p, '#ffd400', 3, 0.6); sfx.gift(); fx.rush('#ffd400', 1); fx.flash('#ffd400', true); fx.shake(8); fx.confetti(60, 'sides'); coins(15, o.p); say('本物だ！', 'コインも入っていた', 1300);
    for (const d of [...S.G.drones]) F.removeDrone(d); if (Q.online()) Q.rise(0.3);
    return later(1.3, () => reward(true));
  }
  R.objs.splice(R.objs.indexOf(o), 1); o.m.dispose(); sfx.crack(); say('ニセモノだ！', 'かみつかれる前にたおせ', 1200);
  if (Q.chief()) spawn('mimic', { yaw, el: e, dist: 4.3, near: 4 }).wait = 0.8;
}
// 撃ったものの中に、えらべる物があれば決める
export function choose(list) {
  const R = S.G.run, l = list.filter(x => x.choice && x.t > 0.5 && !x.opening); if (!l.length) return;
  const a = look3().clone(); l.sort((x, y) => x.p.angleTo(a) - y.p.angleTo(a));
  if (R.phase === 'doors' || R.phase === 'room') { S.G.mark = 0.12; sfx.hit(); burst(l[0].p.clone().multiplyScalar(0.92), S.inks[0], 10, 3); l[0].act(); }
}
export const choices = () => S.G.run.objs.filter(o => o.choice);
function props(dt) {
  const R = S.G.run;
  for (const o of R.objs) {
    if (o.prop) { o.m.root.position.y = o.base + Math.sin(R.t * 2.4) * 0.06; o.m.root.rotation.z = Math.sin(R.t * 1.8) * 0.06; continue; }
    o.t += dt; const k = clamp(o.t * 3.2, 0.01, 1), s = 1 + Math.sin(k * Math.PI) * 0.18; o.m.root.scale.setScalar(k * s);
    if (o.opening) { o.opening = Math.min(1, o.opening + dt * 3); o.m.open(o.opening); }
    if (o.box && !o.real && o.choice) { o.twitch -= dt; o.m.root.rotation.z = o.twitch < 0.22 ? Math.sin(o.twitch * 55) * 0.05 : 0; if (o.twitch < 0) o.twitch = rand(1.3, 2.8); }      // ニセモノは時々動く
  }
}

// ---- ママの寝室 ------------------------------------------------------
function bedroom() {
  const R = S.G.run, m = R.bed = makeBed(), y = Q.base();
  polar(m.root.position, y, 0, 5); m.root.position.y = -1.05; m.root.rotation.y = y + 0.5; scene.add(m.root); m.pose(0, false, false);
  R.snore = { on: false, t: 1.6 }; R.angry = 0;
  if (Q.chief()) for (let i = 0; i < 6; i++) spawn('dust', { yaw: y + (i - 2.5) * 0.24, el: rand(0.08, 0.42), dist: 5, near: 4.6 });
}
export function makeNoise(big) { const R = S.G.run; if (!R.bed) return; if (Q.chief()) R.loud = Math.max(R.loud, big ? 0.6 : 0.16); else if (big || R.t - (R.told || 0) > 0.12) { R.told = R.t; tell({ t: 'ld', b: big ? 1 : 0 }, 0); } }
function bedStep(dt) {
  const G = S.G, R = G.run, z = R.snore;
  R.angry = Math.max(0, R.angry - dt);
  if (!Q.chief()) return R.bed.pose(R.t, z.on && !R.angry, R.angry > 0);
  if ((z.t -= dt) <= 0) { z.on = !z.on; z.t = z.on ? rand(2.4, 3.4) : rand(1.5, 2.4); if (z.on) sfx.snore(); }
  if (z.on && z.t % 1.1 < dt) sfx.snore();
  R.loud = Math.max(0, R.loud - dt);
  if (!R.angry) R.wake = clamp(R.wake + (R.loud > 0 ? z.on ? 0.03 : 1.05 : G.dive ? -0.8 : -0.22) * dt, 0, 1);
  R.bed.pose(R.t, z.on && !R.angry, R.angry > 0);
  if (R.wake >= 1) {
    R.wake = 0; R.loud = 0; z.on = false; z.t = 2.4; if (Q.online()) tell({ t: 'wk' }); scold();
    if (S.mode !== 'play') return;
  }
  if (!G.drones.length && !R.angry) endRoom(true);
}
export function scold() {
  const G = S.G, R = G.run; R.angry = 2.2; G.stun = 1.6; F.setFiring(false); G.power = 0; G.roll = null;
  sfx.scold(); navigator.vibrate?.([200, 80, 200]); fx.shake(20); fx.rush('#ff2a3d', 1); say('うるさーい！！', 'ママが起きてしまった', 1700); F.hurt(Math.round(16 * harm()));
}

// ---- 味方 ----------------------------------------------------------
const foes = () => S.G.drones.filter(d => !d.armor && d.age > 0.4 && d.fade !== 0.12);
function helpers(dt) {
  const G = S.G, R = G.run, fight = R.phase === 'room' && !R.bed;
  const place = (m, x, y, z, dir) => { m.position.set(x, y, z).applyQuaternion(camera.quaternion); m.quaternion.copy(camera.quaternion); m.rotateY(Math.PI + dir); };
  R.allies.forEach((a, i) => {
    place(a.m.root, a.at[0] * Math.min(1, camera.aspect * 1.9), a.at[1] + Math.sin(R.t * 3 + i) * 0.03, -2.1, a.at[0] * 0.4);
    if (!fight || (a.cool -= dt) > 0) return;
    const t = foes().sort((x, y) => x.p.angleTo(aim) - y.p.angleTo(aim))[0]; if (!t) return;
    a.cool = 1.1; shootAt(t, 1.8, 0.1);
  });
  if (lvl('clone')) {
    if (G.dive) R.buddyT = 3 + 2 * lvl('clone');
    R.buddyT = Math.max(0, R.buddyT - dt);
    if (R.buddyT > 0 && !R.buddy) { R.buddy = makeBuddy(S.inks[0]); scene.add(R.buddy.root); R.buddyC = 0; sfx.rise(); }
    if (R.buddy) {
      const k = Math.min(1, R.buddyT * 2); R.buddy.root.scale.setScalar(0.28 * k); place(R.buddy.root, -0.44 * Math.min(1, camera.aspect * 1.9), -0.3 + Math.sin(R.t * 5) * 0.03, -2, 0);
      if (R.buddyT <= 0) { R.buddy.dispose(); R.buddy = null; }
      else if (fight && (R.buddyC -= dt) <= 0) { const t = foes()[0]; if (t) { R.buddyC = 0.28; shootAt(t, 0.9 * lvl('clone'), 0.13); } }
    }
  }
}
function shootAt(t, dmg, r) { const d = t.p.clone().normalize(); F.throwInk(d, r); F.damage(t, dmg, 0, true); }

// ---- 力の働き（fight.js から呼ばれる） ----------------------------------
export function onFire(w, k) {                // 左右にも飛ばす
  const n = lvl('triple'); if (!n || w.kind === 'roller' || S.G.run.bed) return;
  const y = yawTo(aim), e = elOf(aim), size = Math.min(w.size, 0.2) * 0.8;
  for (let i = 1; i <= n; i++) for (const s of [-1, 1]) { const d = dirOf(y + s * i * 0.19 / Math.max(0.4, Math.cos(e)), e); F.throwInk(d, size); const t = F.inSight(d, w.reach || 0.02).filter(x => !x.choice).slice(0, 1); if (t.length) F.strike(t, w.dmg * 0.55 * k, 0, true); }
}
export function power(n, d) {
  const G = S.G; n *= (1 + 0.25 * lvl('power')) * (1 + 0.06 * up('power')) * (starred(d.kind) ? 1.1 : 1) * (d.st === 'tired' ? 2 : 1);
  if (lvl('ice')) d.slow = 2;
  if (lvl('crit') && Math.random() < 0.15 * lvl('crit')) { n *= 3; ring(d.p, '#ffd400', d.size * 3, 0.3); burst(d.p, '#ffd400', 6, 3); sfx.charged(); }
  return n;
}
export function onHit(list) {
  const R = S.G.run, n = lvl('burst'), t = list.find(x => x.kind); if (!n || !t || R.proc > 0 || Math.random() > 0.3 + 0.12 * n) return;
  R.proc = 0.45; const p = t.p.clone(), dir = p.clone().normalize();
  burst(p, S.inks[0], 18, 4); ring(p, S.inks[0], 1.8, 0.35); sfx.boom(false); F.myPaint(yawTo(p), elOf(p), 0.3);
  for (const d of [...S.G.drones]) if (S.G.drones.includes(d) && d.p.angleTo(dir) < 0.34) F.damage(d, 1.5 + 1.5 * n, 0, true);
}
export function onKill(d, by) {
  const G = S.G, R = G.run, { r } = R, main = Q.chief(), my = by === (S.vs?.me ?? 0);
  if (d.kind === 'fake') return;
  if (DEX[d.kind]) { const n = save.dex[d.kind] = (save.dex[d.kind] || 0) + 1; if (n === 1) toast(`図鑑：${DEX[d.kind][0]}`); else if (n === starAt(d.kind)) toast(`弱点がわかった！　${DEX[d.kind][0]}`); }
  if (d.kind !== 'dust' && d.kind !== 'balloon') coins((R.danger ? COIN.danger : COIN.kill) * (d.elite ? 3 : 1), d.p); sfx.coin(); burst(d.p, '#ffd400', 5, 2.4);
  if (my && lvl('vamp') && !(G.down > 0)) G.life = Math.min(G.max, G.life + 3 * lvl('vamp'));
  if (main && d.kind === 'slime' && !d.small) for (const s of [-1, 1]) { const c = spawn('slime', { yaw: yawTo(d.p) + s * 0.16, el: d.el, dist: d.dist, near: 4, small: true, hpk: 0.4 }); c.size *= 0.62; c.model.root.children[0].scale.multiplyScalar(0.62); c.age = 0.3; }
  if (d.kind === 'clock') blast(d.p, 0.42, 7);
  if (my && lvl('chain') && !R.chaining) {
    R.chaining = true;
    const l = G.drones.filter(x => !x.armor).sort((a, b) => a.p.distanceTo(d.p) - b.p.distanceTo(d.p)).slice(0, 2);
    for (const x of l) { for (let i = 1; i < 6; i++) burst(d.p.clone().lerp(x.p, i / 6), '#ffd400', 2, 0.8); ring(x.p, '#ffd400', x.size * 2.5, 0.25); F.damage(x, 3 * lvl('chain'), 0, true); }
    if (l.length) sfx.beam(); R.chaining = false;
  }
  if (d === R.boss) {
    for (const x of [...G.drones]) { burst(x.p, S.inks[0], 10, 3); F.removeDrone(x); }
    ring(d.p, '#ffffff', 6, 0.8); burst(d.p, '#ffd400', 50, 6); R.boss = null; F.myPaint(yawTo(d.p), elOf(d.p), 0.7);
    if (r.type === 'last') { R.phase = 'end'; for (const o of [...G.orbs]) F.removeOrb(o); hush(); fx.soon(1550, () => S.G?.run && fx.banner('大王 撃破！', 'ママが起きる前に、部屋にもどろう', 'ko', 2000)); Q.rise(0.3); later(3.6, () => finishDungeon(true)); } else if (main) endRoom();
  }
}
let toastT; function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200); }
function blast(p, r, dmg) { const dir = p.clone().normalize(); burst(p, '#ff7a1a', 26, 5); ring(p, '#ffd400', 2.6, 0.4); sfx.boom(true); if (Q.chief()) for (const x of [...S.G.drones]) if (S.G.drones.includes(x) && x.p.angleTo(dir) < r) F.damage(x, dmg, 0, true); }
// ダメージを受けるとき。防いだら true
export function absorb() {
  const G = S.G, R = G.run;
  if (R.phase !== 'room') return true;
  if (R.bub > 0 && !R.angry) { R.bub--; R.bubT = 0; sfx.guard(); ring(look3().clone().multiplyScalar(1.4), '#9dfcff', 1, 0.35); say('バリア！', '', 500); return true; }
  if (lvl('thorns') && !R.angry) { ring(look3().clone().multiplyScalar(2), S.inks[0], 2, 0.4); for (const d of [...G.drones]) if (G.drones.includes(d) && d.p.length() < 5.5) F.damage(d, 3 * lvl('thorns'), 0, true); }
  return false;
}
export function lifeOut() {
  const G = S.G, R = G.run;
  if (lvl('revive')) { delete R.r.perks.revive; G.life = Math.round(G.max / 2); R.bub++; burst(look3().clone().multiplyScalar(2), '#ffd400', 30, 4); sfx.gift(); return say('おまもりが光った！', 'ライフ半分で復活', 1700); }
  S.story ? S.story.lost() : Q.online() ? Q.fallen() : finishDungeon(false);
}
// 体当たりなど。協力ダンジョンでは全員がねらわれ、よけられたかは1人ずつ決まる。drain: うばわれるインク
const touch = (d, n, drain = 0) => { if (!S.G.drones.includes(d)) return; if (Q.online()) tell({ t: 'tc', i: d.id, n, k: drain }); take(d, n, drain); };
export function take(d, n, drain) {
  const G = S.G; if (G.dive || G.down > 0) return;
  if (d && F.guarding(d.p)) return F.guardHit(18);
  F.hurt(Math.round(n * harm())); if (drain) G.ink = Math.max(0, G.ink - drain);
}

// ---- 敵の動き --------------------------------------------------------
const gone = d => S.mode !== 'play' || !S.G.drones.includes(d);
const approach = (d, to, sp, dt) => { d.dist += clamp(to - d.dist, -sp * dt, sp * dt); };
const drift = (d, dt, k = 1) => { d.yaw += d.dir * d.speed * 0.28 * k * dt; if (Math.random() < dt * 0.2 || Math.abs(turn(d.yaw - d.home)) > 1.3) d.dir = turn(d.home - d.yaw) > 0 ? 1 : -1; };
const blocked = d => { const c = F.coverAt(d.p); return c && d.dist > c.dist && d.dist < c.dist + 0.35 ? c : null; };       // 遮蔽物にぶつかる所か
const THINK = {
  sneaker(d, dt) {
    if (d.st === 'roam') { drift(d, dt, 1.6); approach(d, d.near, 1.4, dt); if (d.age > 1 && (d.wait -= dt) <= 0) { d.st = 'wind'; d.wait = 0.8; sfx.ready(); } }
    else if (d.st === 'wind') { if ((d.wait -= dt) <= 0) { d.st = 'dash'; sfx.snipe(0.2); } }
    else if (d.st === 'dash') {
      d.dist -= 9 * dt; d.el += (-0.04 - d.el) * dt * 6; const c = blocked(d);
      if (c) { d.st = 'back'; d.wait = 1.3; F.hurtCover(c, 5); sfx.boom(false); ring(d.p, '#ffffff', 1.2, 0.3); }
      else if (d.dist < 0.7) { d.st = 'back'; d.wait = 0.4; touch(d, 13); }
    } else { approach(d, 5, 4.5, dt); d.el += (0.05 - d.el) * dt * 2; if (d.dist > 4.8 && (d.wait -= dt) <= 0) { d.st = 'roam'; d.wait = rand(2, 3.6); } }
  },
  slime(d, dt) {
    drift(d, dt); d.bob = Math.abs(Math.sin(d.t * 4)) * 0.1;
    if (d.st === 'back') { approach(d, 4.6, 5, dt); if (d.dist > 4.4) d.st = 'roam'; return; }
    if (!blocked(d)) d.dist -= (d.kind === 'mimic' ? 1.7 : d.small ? 0.95 : 0.68) * dt; else if ((d.gnaw = (d.gnaw || 0) - dt) <= 0) { d.gnaw = 0.8; F.hurtCover(F.coverAt(d.p), 2); }
    d.el += (-0.05 - d.el) * dt * 0.5;
    if (d.dist < 1) { d.st = 'back'; touch(d, d.kind === 'mimic' ? 14 : d.small ? 5 : 9); }
  },
  nabe(d, dt) {
    drift(d, dt, 0.7); approach(d, d.near, 0.8, dt); d.el += (-0.06 - d.el) * dt; if ((d.wait -= dt) > 0) return;
    d.armor = !d.armor; d.wait = d.armor ? 2.6 : 2; if (!d.armor) d.shot = 0.7;
  },
  ghost(d, dt) {
    drift(d, dt, 1.4); approach(d, d.near, 1, dt); d.wait -= dt;
    if (d.st === 'roam' && d.wait <= 0) { d.st = 'show'; d.wait = 0.9; d.shot = 0.6; } else if (d.st === 'show' && d.wait <= 0 && !(d.seen > 0)) { d.st = 'roam'; d.wait = rand(1.8, 3); d.yaw += rand(-0.5, 0.5); }
    if (d.flash > 0.9) d.seen = 1.3; d.seen = Math.max(0, (d.seen || 0) - dt);
    d.fade += ((d.st === 'show' || d.seen > 0 || d.age < 1.2 ? 1 : 0.12) - d.fade) * (1 - Math.exp(-dt * 8)); if (Math.abs(d.fade - 0.12) < 0.02) d.fade = 0.12;
  },
  clock(d, dt) {
    drift(d, dt, 0.8); const c = blocked(d); if (!c) approach(d, 1.5, 0.55, dt); d.fuse -= dt;
    if ((d.tick = (d.tick || 0) - dt) <= 0) { d.tick = Math.max(0.12, d.fuse * 0.1); sfx.tick(); }
    if (d.fuse > 0) return;
    const p = d.p.clone(); Q.fx(p, '#ff2a3d', 4, 'boom'); ring(p, '#ff2a3d', 4, 0.4); burst(p, '#ff7a1a', 30, 5); sfx.boom(true); if (c) F.hurtCover(c, 12); else touch(d, 18); if (!gone(d)) F.removeDrone(d);
  },
  lamp(d, dt) {
    drift(d, dt); approach(d, 6.4, 1, dt); if ((d.wait -= dt) > 0) return; d.wait = 2.6;
    const l = S.G.drones.filter(x => x !== d && x.hp < x.max && x.kind !== 'lamp'); if (!l.length) return;
    ring(d.p, '#fff3a0', 1.6, 0.5); Q.fx(d.p, '#fff3a0', 1.6, 'safe'); sfx.safe(); for (const x of l) { x.hp = Math.min(x.max, x.hp + 2 + S.G.run.r.floor * 0.3); ring(x.p, '#fff3a0', x.size * 2.4, 0.5); }
  },
  dust(d, dt) { drift(d, dt, 1); approach(d, d.near, 1, dt); },
  remote(d, dt) {
    if (d.st === 'roam') { drift(d, dt, 1.5); approach(d, 5.6, 1.2, dt); if (d.age > 1 && (d.wait -= dt) <= 0) { d.st = 'aim'; d.wait = 1.7; d.held = d.hp; sfx.charged(); Q.fx(d.p, '#ff2a3d', 0.8, 'charged'); } return; }
    if (d.held - d.hp > d.max * 0.3) { d.st = 'roam'; d.wait = rand(2.4, 3.6); ring(d.p, '#ffffff', 1.2, 0.3); return sfx.clank(); }       // 撃たれると、ねらいが外れる
    if ((d.wait -= dt) > 0) return;
    d.st = 'roam'; d.wait = rand(2.4, 4); sfx.snipe(0.6); Q.fx(d.p, '#ff2a3d', 1.2, 'crack'); const c = F.coverAt(d.p); for (let i = 1; i < 8; i++) burst(d.p.clone().multiplyScalar(1 - i / 9), '#ff2a3d', 1, 0.5);
    if (c && c.dist < d.dist) F.hurtCover(c, 7); else touch(d, 16);
  },
  woofer(d, dt) {
    drift(d, dt, 0.7); approach(d, 4.8, 0.9, dt); if (d.age < 1 || (d.wait -= dt) > 0) return;
    if (d.st === 'roam') { d.st = 'wind'; d.wait = 1.1; return sfx.ready(); }
    d.st = 'roam'; d.wait = rand(3.6, 5); sfx.boom(true); Q.fx(d.p, S.inks[1], 4, 'boom'); for (const k of [1, 2, 3]) ring(d.p, S.inks[1], k * 1.7, 0.3 + k * 0.12); field.splat(yawTo(d.p), elOf(d.p), 0.5, 1);
    touch(d, 5, 0.3); if (Q.online()) S.G.mess.push([yawTo(d.p), elOf(d.p), 0.5]);
  },
  fridge(d, dt) {
    approach(d, d.near, 1.6, dt); d.yaw = d.home + Math.sin(d.age * 0.5) * 0.22; if (d.age < 1.8) return;
    const mad = S.G.run.r.night >= 4; d.cool -= dt; d.next = (d.next ?? 5) - dt;
    if (d.st === 'roam') { if (d.cool <= 0) { d.cool = mad ? 1.7 : 2.1; for (const o of d.hp < d.max / 2 ? [-0.24, 0, 0.24] : [-0.15, 0.15]) F.shootOrb(d, o); } if (d.next <= 0) { d.st = 'wind'; d.next = 2.3; Q.shout('ふぶきが来る！', '自分の色をねらって、もぐれ', 1900, 'special'); sfx.special(); } }
    else if (d.st === 'wind') { if (d.next <= 0) { d.st = 'blow'; d.next = 2.1; d.gust = 0.1; } }
    else if (d.st === 'blow') {
      const to = d.p.clone().multiplyScalar(rand(0.25, 0.7)); to.x += rand(-0.7, 0.7); to.y += rand(-0.5, 0.6); burst(to, '#c8f4ff', 2, 2.5);
      if ((d.gust -= dt) <= 0) { d.gust = 0.5; sfx.suck(); touch(d, mad ? 9 : 7); if (gone(d)) return; }
      if (d.next <= 0) { d.st = 'tired'; d.next = 3.6; Q.shout('冷蔵庫がバテた！', '今だ、ダメージ2倍！', 1200, 'charged'); sfx.charged(); }
    } else if (d.next <= 0) { d.st = 'roam'; d.next = mad ? 5.5 : 7; d.cool = 1; if (S.G.drones.length < 3) spawn(pick(['sneaker', 'slime']), { yaw: d.yaw + rand(-0.4, 0.4), dist: d.dist, el: 0, hpk: 0.6 }); }
  },
  dj(d, dt) {                                // 弾 → ビートの波（もぐってよける）→ 息切れ。体力がへると、小さいのを呼ぶ
    const k = d.hp / d.max, mad = k < 0.45; approach(d, d.near, 1.6, dt); if (d.st !== 'tired') d.yaw = d.home + Math.sin(d.age * 0.55) * 0.3; if (d.age < 2.2) return;
    d.cool -= dt; d.next = (d.next ?? 4.5) - dt; d.bob = d.st === 'tired' ? -0.03 : Math.abs(Math.sin(d.t * (d.st === 'roam' ? 3 : 6))) * 0.05;
    if ((d.calls || 0) < (k < 0.35 ? 2 : k < 0.7 ? 1 : 0)) { d.calls = (d.calls || 0) + 1; say('コール＆レスポンス！', 'ちびスライムが飛び出した', 1300); sfx.charged(); for (const o of [-0.45, 0, 0.45]) { const c = spawn('slime', { yaw: d.yaw + o, dist: d.dist, el: 0, near: 4, small: true, hpk: 0.45 }); c.size *= 0.62; c.model.root.children[0].scale.multiplyScalar(0.62); } }
    if (d.st === 'roam') { if (d.cool <= 0) { d.cool = mad ? 1.8 : 2.2; for (const o of mad ? [-0.24, 0, 0.24] : [-0.15, 0.15]) F.shootOrb(d, o); } if (d.next <= 0) { d.st = 'wind'; d.next = 1.9; say('ビートが来る！', '自分の色をねらって、もぐれ', 1700); sfx.special(); } }
    else if (d.st === 'wind') { if (d.next <= 0) { d.st = 'blow'; d.next = 9; d.waves = mad ? 4 : 3; d.gust = 0; } }
    else if (d.st === 'blow') { if ((d.gust -= dt) <= 0) { if (d.waves-- > 0) { d.gust = 0.62; sfx.boom(true); fx.shake(9); for (const z of [2, 4, 7]) ring(d.p, pick([S.inks[1], S.inks[2], S.inks[3]]), z, 0.4); touch(d, mad ? 11 : 9); if (gone(d)) return; } else { d.st = 'tired'; d.next = 3.6; say('DJが息切れした！', '今だ、ダメージ2倍！', 1200); sfx.charged(); } } }
    else if (d.next <= 0) { d.st = 'roam'; d.next = mad ? 4.6 : 6; d.cool = 1; }
  },
  satchel(d, dt) {                           // えんぴつを投げる → 体当たり（もぐってよける）→ フタが開いて弱点が見える
    const k = d.hp / d.max, mad = k < 0.5; if (d.st !== 'dash') { approach(d, d.near, d.armor ? 1.6 : 3, dt); if (d.st === 'roam') d.yaw = d.home + Math.sin(d.age * 0.6) * 0.3; } if (d.age < 2) return;
    d.cool -= dt; d.next = (d.next ?? 3.8) - dt; if (d.st !== 'dash') d.bob = 0;
    if (d.st === 'roam') { if (d.cool <= 0) { d.cool = mad ? 1.3 : 1.6; sfx.snipe(0.15); for (const o of mad ? [-0.24, 0, 0.24] : [-0.15, 0.15]) F.shootOrb(d, o); } if (d.next <= 0) { d.st = 'wind'; d.next = mad ? 1.3 : 1.6; say('体当たりが来る！', '自分の色をねらって、もぐれ', 1500); sfx.special(); } }
    else if (d.st === 'wind') { if (d.next <= 0) { d.st = 'dash'; d.rams = (d.rams ?? (mad ? 2 : 1)) - 1; sfx.boom(true); } }
    else if (d.st === 'dash') {
      d.dist -= 11 * dt; if (d.dist > 1) return; d.dist = 1; const dodged = S.G.dive; fx.shake(dodged ? 10 : 20); sfx.boom(true); ring(d.p, S.inks[1], 3, 0.4); touch(d, mad ? 14 : 12); if (gone(d)) return;
      if (d.rams > 0) { d.st = 'wind'; d.next = 1.5; d.dist = 1.6; say('もう一回、来る！', '', 1000); return; }
      d.rams = undefined; d.st = 'tired'; d.armor = false; d.next = dodged ? 5.2 : 3.2; say('フタが開いた！', dodged ? 'よけられて、目を回している。今だ！' : '中をねらって撃て！', 1300); sfx.charged();
      if (mad) for (const o of [-0.5, 0.5]) spawn('dust', { yaw: d.yaw + o, dist: 3.4, el: 0.05 });
    } else if (d.next <= 0) { d.st = 'roam'; d.armor = true; d.next = mad ? 3.6 : 4.4; d.cool = 0.8; sfx.clank(); }
  },
  bear(d, dt) {                              // 風船3つで浮いている。ぜんぶ割ると落ちてきて、弱点が見える。大玉は、もぐってよける
    const k = d.hp / d.max, mad = k < 0.5, up = S.G.drones.filter(x => x.kind === 'balloon').length, low = d.st === 'tired'; approach(d, low ? 4.6 : d.near, 1.8, dt); d.el += ((low ? -0.02 : 0.16) - d.el) * (1 - Math.exp(-dt * (low ? 7 : 2))); if (!low) d.yaw = d.home + Math.sin(d.age * 0.5) * 0.34;
    const more = () => { for (const i of [-1, 0, 1]) spawn('balloon', { yaw: d.yaw, el: 0.8, dist: d.dist, lane: i, by: d }); };
    if (d.age < 1.6) return; if (!d.lift) { d.lift = true; return more(); }
    d.cool -= dt; d.next = (d.next ?? 6.5) - dt;
    if (!low && !up) { d.st = 'tired'; d.armor = false; d.roll = 0; d.next = mad ? 5 : 5.6; sfx.boom(true); fx.shake(14); ring(d.p, '#ffffff', 3, 0.4); say('団長が落ちてきた！', '今だ、ダメージ2倍！', 1300); return sfx.charged(); }
    if (d.st === 'roam') { if (d.cool <= 0) { d.cool = mad ? 1.6 : 2.1; for (const o of mad ? [-0.24, 0, 0.24] : [-0.15, 0.15]) F.shootOrb(d, o); } if (d.next <= 0) { d.st = 'wind'; d.next = 1.7; d.roll = 0.001; say('大玉ころがしだ！', '自分の色をねらって、もぐれ', 1600); sfx.special(); } }
    else if (d.st === 'wind') { d.roll = Math.min(0.12, d.roll + dt * 0.12); if (d.next <= 0) { d.st = 'blow'; sfx.boom(true); } }
    else if (d.st === 'blow') { d.roll += dt * 1.3; if (d.roll < 1) return; d.roll = 0; d.st = 'roam'; d.next = mad ? 5 : 7; fx.shake(S.G.dive ? 8 : 18); touch(d, mad ? 15 : 12); if (gone(d)) return; }
    else if (d.next <= 0) { d.st = 'roam'; d.armor = true; d.next = mad ? 4 : 5; d.cool = 1; say('風船、おかわり！', '', 1000); sfx.clank(); more(); }
  },
  balloon(d, dt) { const b = d.by; if (!b || !S.G.drones.includes(b)) return F.removeDrone(d); d.yaw = b.yaw + d.lane * 0.2; d.el = b.el + 0.42 - Math.abs(d.lane) * 0.07; d.dist = b.dist + 0.1; },
  washer(d, dt) {
    approach(d, d.near, 1.6, dt); d.yaw = d.home + Math.sin(d.age * 0.5) * 0.24; if (d.age < 1.6) return;
    d.wait -= dt; d.cool -= dt;
    if (d.armor) { if (d.cool <= 0) { d.cool = (d.hp < d.max / 2 ? 1.7 : 1.9) * (S.G.run.r.night >= 4 ? 0.8 : 1); for (const o of d.hp < d.max / 2 || S.G.run.r.night >= 4 ? [-0.24, 0, 0.24] : [-0.16, 0.16]) F.shootOrb(d, o); } if (d.wait <= 0) { d.armor = false; d.wait = 5.5; d.cool = 1.2; Q.shout('フタが開いた！', '今だ、撃て！', 1000, 'charged'); sfx.charged(); } }
    else { if (d.cool <= 0 && S.G.drones.length < 4) { d.cool = 2.6; spawn(Math.random() < 0.5 ? 'sneaker' : 'slime', { yaw: d.yaw + rand(-0.3, 0.3), dist: d.dist, el: 0, small: true, hpk: 0.6 }); } if (d.wait <= 0) { d.armor = true; d.wait = 4.6; d.cool = 0.9; sfx.clank(); } }
  },
  king(d, dt) {
    approach(d, d.near, 1.6, dt); d.cast = Math.max(0, (d.cast || 0) - dt); d.cool -= dt; d.sum = (d.sum ?? 5) - dt;
    const k = d.hp / d.max, G = S.G; d.rage = k < 0.34; if (d.age < 2) return;
    if (d.rage && !d.raged) { d.raged = true; unite(d); Q.shout('大王が本気を出した！', '', 1200, 'scold'); sfx.scold(); }
    if (!d.rage && k < 0.67) {                 // 3体に分かれる。本物は目が金色に光る
      d.split = (d.split ?? 0) - dt;
      if (!d.fakes && d.split <= 0) {
        d.fakes = [-1, 0, 1].sort(() => Math.random() - 0.5); burst(d.p, S.inks[1], 40, 5); sfx.dive(); d.lane = d.fakes[0];
        for (const l of d.fakes.slice(1)) { const f = spawn('fake', { yaw: d.home, el: d.el, dist: d.dist, near: d.near }); f.hp = f.max = 9; f.lane = l; f.home = d.home; f.age = 1; }
        d.taken = d.hp; d.split = 14; Q.shout('どれが本物？', '目が光るのを見のがすな', 1500, 'dive');
      } else if (d.fakes && (d.taken - d.hp > d.max * 0.11 || d.split <= 0)) { unite(d); d.split = 6; }
      d.wink = d.fakes && d.t % 2.2 < 0.5;
    } else d.wink = false;
    d.yaw += turn(d.home + (d.fakes ? d.lane * 0.42 : Math.sin(d.age * 0.45) * 0.36) - d.yaw) * Math.min(1, dt * 4);
    if (d.cool <= 0) { d.cool = (d.rage ? 2 : d.fakes ? 2.6 : 2.3) * (G.run.r.night >= 4 ? 0.78 : 1); d.cast = 0.4; for (const o of d.rage ? [-0.36, -0.12, 0.12, 0.36] : [-0.24, 0, 0.24]) F.shootOrb(d, o); }
    if (d.sum <= 0 && G.drones.length < 4) { d.sum = d.rage ? 6 : 9; d.cast = 0.6; spawn(d.rage ? 'clock' : pick(['slime', 'sneaker']), { yaw: d.yaw + rand(-0.5, 0.5), dist: d.dist, el: 0, hpk: 0.6 }); }
  },
  fake(d, dt) { d.yaw += turn(d.home + d.lane * 0.42 - d.yaw) * Math.min(1, dt * 4); if ((d.cool -= dt) <= 0) { d.cool = 3.2; d.cast = 0.4; F.shootOrb(d); } d.cast = Math.max(0, (d.cast || 0) - dt); },
};
THINK.mimic = THINK.slime;
function unite(d) { d.fakes = null; for (const f of S.G.drones.filter(x => x.kind === 'fake')) { burst(f.p, S.inks[1], 16, 3); F.removeDrone(f); } }
export function think(d, dt) {
  if (d.slow > 0) { d.slow -= dt; dt *= 0.45; }
  THINK[d.kind](d, dt);
  if (gone(d)) return;
  if (d.shot > 0 && (d.shot -= dt) <= 0) F.shootOrb(d);
  polar(d.p, d.yaw, d.el + (d.bob || 0) + (d.st === 'dash' ? 0 : Math.sin(d.t * 1.9) * 0.04), Math.max(0.5, d.dist));
}
export const orbHit = () => Math.round(10 * harm());

// ---- 画面表示 --------------------------------------------------------
export function meters() {
  if (S.story) return S.story.meters();
  const G = S.G, R = G.run, { r } = R, b = typeof R.boss === 'object' && R.boss, t = r.type;
  const sub = R.phase === 'doors' ? R.votes.size ? `投票 ${R.votes.size}/${Q.heads()}人` : 'ドアをえらぼう' : R.phase === 'wait' ? 'みんなを待っています' : R.phase !== 'room' ? 'クリア！' : t === 'chest' ? G.drones.length ? 'ニセモノをたおせ' : '本物はどれ？' : t === 'bed' ? `ほこり あと${G.drones.length}` : b ? b.st === 'wind' || b.st === 'blow' ? 'もぐってかわせ' : b.st === 'tired' ? 'ダメージ2倍！' : b.armor ? 'フタが開くのを待て' : b.fakes ? '本物をさがせ' : '撃て！' : R.queue.length || G.drones.length ? `あと${left()}体` : '';
  return ['コイン', String(r.coins), `${r.floor}/${LAST}`, sub, b ? b.hp / b.max : t === 'bed' && R.phase === 'room' ? R.wake : null];
}
export function tip() { if (S.story?.walking()) return S.story.tip(); const R = S.G.run, h = Q.online() && R.phase === 'room' && Q.helpTip(); return h ? h : R.bed && R.phase === 'room' ? R.angry ? ['おこられた…', true] : R.snore.on ? ['ぐおー…　今だ、撃て！', false] : [R.wake > 0.6 ? '起きそう！！' : 'しずかに…', true] : R.bub > 0 ? [`バリア ×${R.bub}`, false] : ['', false]; }
export function perkList() { return Object.entries(S.G.run.r.perks).filter(([id]) => PERKS[id]).map(([id, n]) => { const d = el('div'); d.append(icon(PERKS[id].icon), el('span', PERKS[id].name + (n > 1 ? ` ×${n}` : ''))); return d; }); }
