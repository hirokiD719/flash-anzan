// モードごとの始まり・進み方・終わり方
import * as fx from './fx.js';
import * as podium from './podium.js';
import * as THREE from './vendor/three.module.min.js';
import { WEAPONS, MOP } from './weapons.js';
import { MODES, PALETTES, DUEL, COOP, coopRule, stageRule, KIND_IDS } from './config.js';
import { save, store, award, record, SKINS } from './progress.js';
import { S, $, rand, pick, clamp, turn, tell, say, hush, show, calm } from './state.js';
import { loadFigure } from './figure.js';
import { scene, field, gun, room, aim, look3, elOf, yawTo, polar, burst, ring, V, recenter } from './view.js';
import * as F from './fight.js';
import { callMama, judge, dropMama } from './mama.js';
import { updateSpecial, dropProp } from './special.js';
import { Wearer, COSTUMES, snapView } from './costume.js';
import * as D from './dungeon.js';
import { autoStep } from './auto.js';
import { banked } from './perks.js';
import { dropPal } from './squad.js';
import * as M from './match.js';
import { sfx } from './sound.js';
import { setSong } from './bgm.js';

// ---- 色 ------------------------------------------------------------
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const apart = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
export function setInks(list, fx = 0) {
  S.inks = list;
  document.documentElement.style.setProperty('--hot', list[0]);
  document.documentElement.style.setProperty('--foe', list[1]);
  field.colors(list, fx); gun.paint(list[0]); F.orbColor(list[1]);
}
function dress(list) {              // 選んだインクの色を、ほかの色とまぎれないときだけ使う
  const s = SKINS[save.skin];
  if (!s?.color || list.slice(1).some(c => apart(c, s.color) < 95)) return setInks(list);
  setInks([s.color, ...list.slice(1)], s.fx || 0);
}
export function soloInks() {
  const p = pick(PALETTES), s = SKINS[save.skin]?.color, all = PALETTES.flat();
  if (!s) return setInks([p[0], p[1], p[2], p[3]]);
  const f = all.sort((a, b) => apart(b, s) - apart(a, s));
  setInks([s, pick(f.slice(0, 3)), p[2], p[3]], SKINS[save.skin].fx || 0);
}
export const teamOf = pid => { if (M.on()) return M.sideTeam(pid); const me = S.vs?.me ?? 0; return pid === me ? 0 : pid < me ? pid + 1 : pid; };

// ---- 始まり --------------------------------------------------------
export function fresh(kind, wid = save.weapon) {
  M.dropMatch(); D.dropDungeon(); F.clearThings(); dropMama(); dropProp(); fx.reset(); podium.drop();
  if (S.G) for (const f of S.G.foes.values()) dropFoe(f);
  const w = kind === 'clean' ? MOP : WEAPONS[wid];
  S.G = {
    kind, net: false, w, wid: kind === 'clean' ? 'mop' : wid, max: 100, run: null, sp: 0, special: null, dive: false, own: false, slip: 9, ripple: 0, hid: 0, guard: 100, broke: 0, suck: 0, wiped: [], rule: MODES[kind].rule, time: MODES[kind].time || 0, stage: 2, wait: 3.3, next: 0.3, heavies: MODES[kind].rule?.heavies || 0,
    score: 0, kills: 0, done: 0, shots: 0, hits: 0, safe: 0, caught: 0, items: 0, downs: 0,
    life: 100, ink: 1, idle: 0, bomb: 0, power: 0, cool: 0, down: 0, stun: 0, hurt: 0, mark: 0, roll: null, tick: 0,
    drones: [], orbs: [], covers: [], regrow: [], foes: new Map(), out: [], mess: [], buff: { mega: 0, tank: 0 }, item: null, itemIn: rand(8, 12), mama: null, visits: [], result: null, seen: 0,
  };
  field.clear(); $('ink').replaceChildren();
  F.setAds(false); F.setFiring(false); F.setDive(false);
  gun.use(S.G.wid);
  $('ads').hidden = !w.zoom && !w.guard; $('ads').textContent = w.guard ? 'ひらく' : 'ねらう'; $('diveB').hidden = kind === 'clean' || kind === 'duel'; $('bomb').hidden = $('spB').hidden = $('oArms').hidden = kind === 'clean'; $('arms').hidden = $('mypage').hidden = true;
  room.visible = !S.ar;
  show(null); S.mode = 'break'; fx.curtain(S.inks[0]); loadFigure(save.suit);
  return S.G;
}
export function dropFoe(f) { dropPal(f); if (f.wear) { f.wear.drop(); f.wear = null; } if (f.model) { scene.remove(f.model.root); f.model.dispose(); f.model = null; } }
const covers = (n, spread) => { for (let i = 0; i < n; i++) F.randomCover(i, spread); };
function planMama(n) { const t = S.G.time; S.G.visits = Array.from({ length: n }, (_, i) => t * (1 - (i + 0.6) / n) + rand(-5, 5) + 6).filter(x => x > 8); }

export function startSolo(kind, cont) {
  if (kind === 'dungeon') return D.startDungeon(cont);
  const m = MODES[kind];
  soloInks();
  const G = fresh(kind);
  if (kind === 'stage') { G.stage = 0; nextStage(); covers(m.covers, 1.2); return; }
  if (kind === 'paint') { planMama(m.mama); say(m.name, m.about, 2900); }
  if (M.on()) { recenter(); planMama(m.mama); M.begin(); }
  if (kind === 'boss') { covers(m.covers, 1); say('ボスバトル', m.about, 2900); }
  if (kind === 'clean') {
    for (let i = 0; i < 34; i++) field.splat(rand(-1.7, 1.7), rand(-0.45, 0.7), rand(0.22, 0.44), i % 4);
    G.dirt = dirt();
    say('おかたづけ', m.about, 2900);
  }
}
const dirt = () => field.sum.reduce((a, b) => a + b, 0) / field.total;
export const cleaned = () => clamp(Math.round((1 - dirt() / S.G.dirt) * 1000) / 10, 0, 100);

export function startParty(c, ids, night = 1, song) {
  const vs = S.vs, kind = vs.kind, m = MODES[kind], pal = PALETTES[c], me = vs.me;
  const G = fresh(kind), duo = kind === 'zone' || kind === 'cart', my = ids.indexOf(me) % 2;
  G.net = true; if (kind !== 'coop' && kind !== 'dungeon') setSong(G, song);
  const list = [0, 1, 2, 3].map(t => pal[duo ? t < 2 ? my ? 1 - t : t : t : kind === 'coop' || kind === 'dungeon' ? t : [0, 1, 2, 3].find(p => teamOf(p) === t)]);
  dress(list);
  gun.paint(S.inks[0]);
  for (const pid of ids) if (pid !== me) G.foes.set(pid, { pid, name: vs.players.get(pid)?.name || '相手', score: 0, life: 100, downs: 0, down: false, final: null, p: new THREE.Vector3(), size: 0.45, flash: 0, yaw: Math.PI, el: 0, ty: Math.PI, te: 0 });
  G.startAt = performance.now() + 3500;
  if (kind === 'dungeon') return D.startNet(night);
  if (duo) { recenter(); if (me === 0) planMama(m.mama); M.begin(ids); return; }
  if (kind === 'paint') {
    if (me === 0) planMama(m.mama);
    F.addRivals();
    say('よーい…', `${m.time}秒で、だれよりも広くぬろう`, 3200);
  } else if (kind === 'race') { covers(m.covers, 1.5); say('よーい…', `${m.time}秒で多く撃ち落とせ`, 3200); }
  else if (kind === 'duel') {
    recenter();                     // 向かい合ったこの向きを正面として、遮蔽物の場所を2人でそろえる
    room.visible = false;
    F.finder.mirror = false; F.finder.start(() => ({ ...V, cap: snapView() }));
    for (const f of G.foes.values()) f.wear = new Wearer(vs.players.get(f.pid)?.suit || 'spark', S.inks[1]);
    if (me === 0) for (let i = 0; i < m.covers; i++) F.duelCover(i);
    say('相手のほうを向いて！', `先に${DUEL.wins}回たおせば勝ち`, 3200);
  } else { covers(m.covers, 1.4); G.wave = 0; if (me === 0) nextWave(); else say('協力プレイ', m.about, 3000); }
}

// ---- 進み方 --------------------------------------------------------
function nextStage() {
  const G = S.G;
  G.stage++; G.rule = stageRule(G.stage);
  G.done = 0; G.time = MODES.stage.time; G.next = 0.3; G.heavies = G.rule.heavies; G.wait = 2;
  S.mode = 'break';
  say(`ステージ ${G.stage}`, `${G.time}秒で${G.rule.goal}機を撃ち落とせ` + (G.heavies ? '。大型機が来る！' : G.stage === 1 ? '。敵の弾も撃ち落とせる' : ''), 2300);
}
function clearStage() {
  const G = S.G, bonus = Math.ceil(G.time) * 10;
  G.score += bonus; G.life = Math.min(100, G.life + 30);
  for (const d of [...G.drones]) { burst(d.p, S.inks[1], 6, 2); F.removeDrone(d); }
  for (const o of [...G.orbs]) F.removeOrb(o);
  S.mode = 'break'; G.wait = 2.4; G.cleared = true;
  sfx.clear();
  hush(); fx.banner('ステージクリア！', `タイムボーナス +${bonus}　ライフ回復`, 'clear', 2000); fx.confetti(70, 'sides'); fx.shake(8);
}
function nextWave() {               // 協力プレイ（部屋の主だけが進める）
  const G = S.G;
  setWave(G.wave + 1);
  tell({ t: 'wave', n: G.wave });
  if (G.wave > COOP.waves) F.addBoss(0.7 + 0.5 * (G.foes.size + 1));
}
export function setWave(n) {
  const G = S.G;
  G.wave = n; G.done = 0; G.rule = n > COOP.waves ? { ...coopRule(1, G.foes.size + 1), goal: Infinity, max: 3 } : coopRule(n, G.foes.size + 1);
  G.heavies = G.rule.heavies; G.next = 2.5; G.left = G.rule.goal;
  if (n > 1) { sfx.clear(); fx.confetti(40, 'sides'); }
  say(n > COOP.waves ? 'ボスが来た！' : `第${n}波`, n > COOP.waves ? 'ポッドを全部こわすとコアに攻撃が通る' : `みんなで${G.rule.goal}機おとせ。敵のインクを${COOP.lose}%までに抑えよう`, 2600);
}
export function onKill(d, by) {
  const G = S.G;
  if (G.run) return D.onKill(d, by);
  if (d.kind === 'pod') {
    const core = G.drones.find(x => x.id === d.core);
    if (core && !F.guest() && !G.drones.some(x => x.kind === 'pod')) { core.armor = false; core.bare = 0; say('コアがむき出し！', '今だ、撃て！', 1500); sfx.charged(); }
  }
  if (F.guest() || S.mode !== 'play') return;
  if (G.kind === 'stage' && G.done >= G.rule.goal) clearStage();
  if (G.kind === 'boss' && d.kind === 'core') finishBoss(true);
  if (G.kind === 'coop') { if (d.kind === 'core') endCoop(true); else if (G.done >= G.rule.goal) nextWave(); }
}
export function lifeGone() {
  const G = S.G;
  if (G.run) return D.lifeOut();
  if (G.kind === 'race') { G.score = Math.max(0, G.score - 300); G.life = 100; return say('−300点', 'ライフがなくなった'); }
  if (G.kind === 'stage') return finishStage('ライフがなくなった');
  if (G.kind === 'boss') return finishBoss(false, 'ライフがなくなった');
  F.knockedOut(G.lastHit);
  if (G.kind === 'duel' && G.downs >= DUEL.wins) finishParty();      // やられた側もここで終わる
}
function spawnStep(dt) {
  const G = S.G;
  if (F.guest() || G.kind === 'duel' || (G.kind === 'paint' || M.on()) && G.net || !G.rule || G.mama) return;
  if (G.kind === 'boss' && !G.boss) { G.boss = F.addBoss(1 + 0.25 * save.best.boss); G.next = 8; }
  const n = G.drones.filter(d => d.kind !== 'pod' && d.kind !== 'core').length;
  if ((G.next -= dt) > 0 || n >= G.rule.max) return;
  const heavy = G.heavies > 0 && (G.rule.goal === Infinity ? G.time < (G.heavies > 1 ? 60 : 25) : G.done >= G.rule.goal / 3);
  if (heavy) G.heavies--;
  F.addDrone(heavy ? 'heavy' : Math.random() < G.rule.gunners ? 'gunner' : 'scout', M.on() ? M.spawnAt() : {});
  G.next = G.kind === 'paint' || G.kind === 'coop' ? rand(1, 2) : M.on() ? rand(1.8, 3) / (1 + Math.min(12, G.level) * 0.13) : G.kind === 'boss' || G.kind === 'clean' ? rand(5, 9) : rand(0.5, 1.3);
}
export function step(dt) {
  const G = S.G;
  if (G.kind === 'duel') for (const f of G.foes.values()) f.wear?.update(dt, F.finder, f.down);
  if (M.on()) M.animate(dt);
  if (S.mode === 'break') {
    const left = Math.ceil(G.net ? (G.startAt - performance.now()) / 1000 : G.wait); if (!G.run && !G.cleared && left > 0 && left < 4 && left !== G.cnt) fx.count(G.cnt = left);
    if (G.net ? performance.now() >= G.startAt : (G.wait -= dt) <= 0) {
      if (G.cleared) { G.cleared = false; nextStage(); }
      else { S.mode = 'play'; G.cnt = 0; if (!G.run && G.kind !== 'boss') { if (G.net) hush(); fx.start(); } }
    }
  }
  G.cool -= dt; G.mark -= dt; G.hurt = Math.max(0, G.hurt - dt * 2);
  F.updateCovers(dt);
  if (S.mode === 'play' && G.down > 0 && (G.down -= dt) <= 0) { G.down = 0; G.life = 100; G.ink = 1; tell({ t: 'up' }); say('復活！', '', 700); fx.sparks(0.5, 0.6, S.inks[0], 40); sfx.rise(); }
  if (S.mode === 'play') F.diveStep(dt);
  autoStep(dt); F.refill(dt);
  if (S.mode !== 'play') return;
  if (MODES[G.kind].time && G.time > 0) fx.clock(Math.ceil(G.time));
  if (MODES[G.kind].time) G.time = Math.max(0, G.net ? MODES[G.kind].time - (performance.now() - G.startAt) / 1000 : G.time - dt);   // 対戦では時計がずれないよう実時間で数える
  updateMama();
  spawnStep(dt); F.updateEnemies(dt);
  if (S.mode !== 'play') return;
  F.updateItem(dt); F.fireStep(dt);
  if (S.mode !== 'play') return;
  updateSpecial(dt); if (G.run) return S.mode === 'play' && D.update(dt);
  if (S.mode !== 'play') return;
  if (G.net) netStep(dt);
  if (M.on()) return M.step(dt);
  if (G.kind === 'clean' && cleaned() >= 99.5) return finishClean();
  if (MODES[G.kind].time && G.time <= 0) ({ paint: finishPaint, stage: () => finishStage('時間切れ'), boss: () => finishBoss(false, '時間切れ'), clean: finishClean, race: finishParty })[G.kind]();
  function updateMama() {
    if (G.visits.length && G.time < G.visits[0]) { G.visits.shift(); callMama(); if (G.net) tell({ t: 'mama' }); }
  }
}
function netStep(dt) {
  const G = S.G;
  if (G.wiped.length) tell({ t: 'wipe', l: G.wiped.splice(0, 40) });
  if (G.out.length) tell({ t: 'ink', l: G.out.splice(0, 80) });
  for (const f of G.foes.values()) if (f.model) {               // 相手がねらっている場所へ動かす
    const k = 1 - Math.exp(-dt * 12);
    f.yaw += turn(f.ty - f.yaw) * k; f.el += (f.te - f.el) * k; f.flash = Math.max(0, f.flash - dt * 7);
    polar(f.p, f.yaw, f.el, 5); f.model.root.position.copy(f.p);
    f.model.root.lookAt(0, 0, 0); f.model.root.visible = !f.down && !f.dive;
    if (f.dive && !f.down && (f.rip = (f.rip || 0) - dt) <= 0 && Math.abs(turn(f.ty - f.yaw)) + Math.abs(f.te - f.el) > 0.03) { f.rip = 0.35; ring(f.p, '#ffffff', 0.7, 0.5); }   // もぐって動くと波が立つ
    f.model.tick(dt, f.flash, 1);
  }
  if ((G.tick -= dt) > 0) return;
  G.tick = 0.12;
  if (G.kind === 'paint' || M.on()) { look3(); tell({ t: 'aim', y: +yawTo(aim).toFixed(3), e: +elOf(aim).toFixed(3) }); }
  if (G.kind === 'race') { G.tick = 0.4; tell({ t: 'score', v: G.score }); }
  if (G.kind === 'duel') { G.tick = 0.4; const b = F.finder.fresh(); tell({ t: 'seen', v: !b.length ? 0 : b.some(x => !F.hiddenBox(x)) ? 2 : 1 }); }
  if (G.kind === 'coop' && S.vs.me === 0) {
    tell({ t: 'sim', l: G.drones.map(d => [d.id, KIND_IDS.indexOf(d.kind), +yawTo(d.p).toFixed(3), +elOf(d.p).toFixed(3), +d.p.length().toFixed(2), Math.round(d.hp / d.max * 100), d.armor ? 1 : 0]), n: G.rule.goal === Infinity ? -1 : G.rule.goal - G.done, m: G.mess.splice(0) });
    if (field.percent()[1] >= COOP.lose) endCoop(false);
  }
}
export function onSim(m) {          // 協力プレイ：部屋の主から届いた敵のようすに合わせる
  const G = S.G, ids = new Set();
  if (!Array.isArray(m.l)) return;
  for (const a of m.l.slice(0, 40)) {
    if (!Array.isArray(a)) continue;
    const [id, k, y, e, r, hp, armor] = a.map(Number), kind = KIND_IDS[k];
    if (!kind || ![id, y, e, r].every(Number.isFinite)) continue;
    ids.add(id);
    const d = G.drones.find(x => x.id === id) || F.addDrone(kind, { id, yaw: y, el: e, dist: clamp(r, 1, 12), ty: y, te: e, td: clamp(r, 1, 12) });
    d.ty = y; d.te = e; d.td = clamp(r, 1, 12); d.hp = hp / 100 * d.max;
    if (d.kind === 'core' && d.armor && !armor) { say('コアがむき出し！', '今だ、撃て！', 1500); sfx.charged(); }
    d.armor = !!armor;
  }
  for (const d of [...G.drones]) if (!ids.has(d.id)) F.removeDrone(d);
  G.left = Number(m.n) || 0;
  if (Array.isArray(m.m)) for (const s of m.m.slice(0, 40)) if (Array.isArray(s)) field.splat(clamp(+s[0] || 0, -99, 99), clamp(+s[1] || 0, -1.5, 1.5), clamp(+s[2] || 0, 0.02, 0.7), 1);
}

// ---- 終わり --------------------------------------------------------
export function endPlay() {
  for (const f of S.G.foes.values()) if (f.wear) { f.wear.drop(); f.wear = null; }
  S.mode = 'over'; S.G.dive = false; F.setDive(false); F.setFiring(false); F.setAds(false); F.finder.stop(); hush(); dropMama(); F.dropItem(); dropProp();
  for (const id of ['bar', 'ranks']) $(id).hidden = true;
  $('over').classList.remove('see'); $('gain').replaceChildren(); $('oUp').hidden = $('oShare').hidden = true;
}
const unlocks = (a, b) => [...Object.values(WEAPONS), ...Object.values(SKINS), ...Object.values(COSTUMES).map(x => ({ ...x, suit: true }))].filter(x => x.level > a && x.level <= b).map(x => x.suit ? `衣装「${x.name}」` : x.color ? `インク「${x.name}」` : `ブキ「${x.name}」`);
export function reward(r) {
  const G = S.G;
  if (G.paid) return;
  G.paid = true;
  const lines = award({ kind: G.kind, party: G.net, weapon: G.w === MOP ? '' : G.wid, kills: G.kills, safe: G.safe, caught: G.caught, hid: G.hid, items: G.items, win: false, ...r }, unlocks);
  const names = re => lines.filter(t => re.test(t)).map(t => /「(.+)」/.exec(t)?.[1].replaceAll('」「', '・')), got = names(/使えるように/), won = names(/^称号/);
  G.got = got;
  const short = [...lines.filter(t => !/使えるように|^称号/.test(t)), ...(got.length ? [`使えるようになった：${got.join('・')}`] : []), ...(won.length ? [`称号を手に入れた：${won.join('・')}`] : [])];
  $('gain').replaceChildren(...short.map(t => { const d = document.createElement('div'); d.textContent = t; if (/^レベル|^称号|使えるように/.test(t)) d.className = 'big'; return d; }));
}
const acc = () => S.G.shots ? `命中率${Math.min(100, Math.round(S.G.hits / S.G.shots * 100))}%` : '';
export function result(why, final, stat, win) {
  $('why').textContent = why; $('final').textContent = $('final').dataset.to = final; $('stat').textContent = stat;
  $('again').disabled = false; $('again').textContent = S.G.net ? 'もう一度あそぶ' : 'もう一度';
  fx.outro('しゅうりょう！', 'end'); fx.after(() => { show('over'); celebrate(win, final); });
}
// 結果の画面：ステージにキャラが飛び出し、数字が増えて、経験値やレベルアップが順に出る
function celebrate(win, final) {
  const G = S.G; if (G.shown) return; G.shown = true; $('oShare').hidden = !!window.claude;
  const me = S.vs?.me ?? 0, one = (id, happy, place) => ({ emote: id === me || !G.net ? save.emote : S.vs?.players.get(id)?.emote, suit: id === me || !G.net ? save.suit : S.vs?.players.get(id)?.suit, color: S.inks[G.net && id !== me ? G.kind === 'duel' ? 1 : teamOf(id) : 0], happy, place });
  const all = G.net ? [me, ...G.foes.keys()].slice(0, 4) : [me], tie = G.tie, side = id => G.mt?.sides?.get(id) ?? 0;
  const list = all.map(id => G.places ? one(id, G.places.get(id) === 1, G.places.get(id)) : G.net && M.on() ? one(id, tie || (side(id) === side(me)) === win) : one(id, win));
  podium.open(list, { win: win || tie, see: $('over').classList.contains('see') });
  $('over').classList.toggle('won', !!win); $('over').classList.toggle('lost', !win && !tie); $('over').scrollTop = 0;
  if (win) { sfx.win(); fx.confetti(130, 'sides'); fx.soon(1080, () => { if (S.G === G) { fx.confetti(90, 'sides'); fx.shake(8); } }); fx.soon(2100, () => S.G === G && fx.confetti(110)); } else tie ? sfx.clear() : sfx.lose();
  const n = /^([\d,]+)(%?)$/.exec(final), v = n && Number(n[1].replaceAll(',', ''));
  if (v >= 5 && !calm) { const t0 = performance.now(), el = $('final'); (function up() { if (S.G !== G || S.mode !== 'over' || el.dataset.to !== final) return; const k = Math.min(1, (performance.now() - t0) / 1000); el.textContent = k < 1 ? Math.round(v * (1 - (1 - k) ** 3)).toLocaleString() + n[2] : final; if (k < 1) requestAnimationFrame(up); })(); }
  fx.soon(2300, () => {
    if (S.G !== G || S.mode !== 'over' || $('over').hidden) return;
    const up = [...$('gain').children].map(x => x.textContent), l = up.find(x => /^レベル\d+になった/.test(x)); if (!l) { const d = up.find(x => /^デイリーをぜんぶ達成/.test(x)); if (d) { fx.banner('デイリー達成！', up.find(x => /^スタンプ/.test(x)) || '3つともクリア！', 'win', 2000, '#ffd400'); sfx.gift(); fx.confetti(90, 'sides'); } return; }
    fx.banner('レベルアップ！', [l, ...(G.got?.length ? [`NEW：${G.got.slice(0, 3).join('・')}`] : [])].join('\n'), 'win', 2300, '#ffd400'); sfx.level(); fx.confetti(110, 'sides'); fx.shake(6);
  });
}
const bestText = (kind, v, unit) => record(kind, v) ? '自己ベスト更新！' : `自己ベスト ${save.best[kind].toLocaleString()}${unit}`;
function finishPaint() {
  if (S.G.net) return finishParty();
  endPlay();
  const [a, b] = field.percent(), win = a > b;
  splitBar('bar', [a, b]); $('bar').hidden = false; $('over').classList.add('see');
  const c = S.G.caught ? `　ママに怒られた${S.G.caught}回` : '';
  result(win ? 'あなたの勝ち！' : a < b ? 'あなたの負け' : '引き分け', a + '%', `敵 ${b}%${c}　${bestText('paint', a, '%')}`, win);
  reward({ area: a, win });
}
function finishStage(why) {
  endPlay(); fx.outro(why === '時間切れ' ? 'タイムアップ！' : 'ライフゼロ…', 'lose', 1900);
  result(why, S.G.score.toLocaleString(), `ステージ${S.G.stage}　撃墜${S.G.kills}機　${acc()}　${bestText('stage', S.G.score, '')}`, false);
  reward({ stage: S.G.stage });
}
function finishBoss(win, why) {
  const G = S.G, lv = save.best.boss + 1;
  endPlay(); win ? fx.outro('撃破！', 'ko', 3700, 1550) : fx.outro(why === '時間切れ' ? 'タイムアップ！' : 'ライフゼロ…', 'lose', 1900);
  if (win) record('boss', lv);
  result(win ? 'ボスをたおした！' : why, `Lv.${lv}`, win ? `残り${Math.ceil(G.time)}秒　次のボスはもっと強い` : `ボスの残り体力 ${Math.max(1, Math.round((G.boss?.hp || 0) / (G.boss?.max || 1) * 100))}%`, win);
  reward({ win });
}
export function finishDungeon(win) {
  const G = S.G, { r } = G.run, floor = r.floor, best = record('dungeon', floor), n = Object.values(r.perks).reduce((a, b) => a + b, 0), last = D.openNight(), get = banked(r.coins, floor, win, r.night);
  save.bank = (save.bank || 0) + get;
  if (!G.net) D.forget();
  D.dropDungeon(); for (const f of G.foes.values()) dropPal(f); F.clearThings(); endPlay(); win ? fx.outro('クリア！', 'win', 1900) : fx.outro('力つきた…', 'lose', 2000);
  result(win ? r.night > 1 ? `${r.night}周目の家をとりもどした！` : '家をとりもどした！' : '力つきた…', win ? 'クリア' : `${floor}部屋目`, `たおした敵 ${G.kills}体　集めた力 ${n}こ　${G.saved ? `助けた仲間 ${G.saved}回　` : ''}${best ? '自己ベスト更新！' : ''}`, win);
  reward({ floor, win, night: r.night });
  const now = D.openNight(); if (now > last) { save.deep = now; store(); }
  for (const t of [`コインを${get}枚もちかえった（貯金 ${save.bank}枚）`, ...(now > last ? [`${now}周目に挑戦できるようになった！`] : [])].reverse()) { const d = document.createElement('div'); d.textContent = t; $('gain').prepend(d); }
  $('oUp').hidden = false;
  if (G.net && !(S.vs?.players.size > 1)) { $('again').disabled = true; $('again').textContent = '友だちがいなくなりました'; }
}
function finishClean() {            // ママが帰ってきて部屋を見る
  const c = cleaned(), [face, why] = c >= 97 ? ['smile', 'ママ公認！ピカピカ'] : c >= 85 ? ['smile', 'まあ合格'] : c >= 60 ? ['look', 'おこづかい減額'] : ['shout', '大目玉！'];
  F.setFiring(false); S.G.stun = 9; S.mode = 'judge'; hush();
  for (const d of [...S.G.drones]) F.removeDrone(d);
  judge(face); say('ただいま〜', '', 1600);
  const g = S.G;
  setTimeout(() => {
    if (S.G !== g || S.mode !== 'judge') return;
    endPlay(); $('over').classList.add('see'); fx.outro(why, c >= 85 ? 'win' : 'lose', 1700);
    result(why, c + '%', `きれいになった割合　${bestText('clean', c, '%')}`, c >= 85);
    reward({ clean: c, win: c >= 85 });
  }, 2600);
}
export function endCoop(win) {
  const G = S.G;
  if (S.mode === 'over') return;
  if (S.vs?.me === 0) tell({ t: 'end', win });
  endPlay(); $('over').classList.add('see'); win ? fx.outro('撃破！', 'ko', 3700, 1550) : fx.outro('のっとられた…', 'lose', 2000);
  result(win ? '部屋をまもりきった！' : '部屋をのっとられた…', win ? 'クリア' : G.wave > COOP.waves ? 'ボス戦' : `第${G.wave}波`, `あなたの撃墜 ${G.kills}機　${acc()}`, win);
  reward({ win });
}
// 友だちとの対戦。結果がそろうまで待ってから順位を出す
export function finishParty() {
  const G = S.G, vs = S.vs;
  endPlay();
  if (G.kind === 'race') tell({ t: 'final', v: G.score });
  if (G.kind === 'paint' && vs.me === 0) setTimeout(() => {      // 届きかけの分を待って、部屋の主の集計にそろえる
    if (S.G !== G || S.vs !== vs) return;
    const p = field.percent();
    G.result = [0, ...G.foes.keys()].map(id => [id, p[teamOf(id)]]);
    tell({ t: 'area', l: G.result }); showParty();
  }, 700);
  if (G.kind === 'race') setTimeout(() => { if (S.G === G && S.mode === 'over') { for (const f of G.foes.values()) f.final ??= f.score; showParty(); } }, 4000);
  $('again').disabled = false; $('again').textContent = 'もう一度あそぶ';
  $('final').textContent = '--'; $('stat').textContent = ''; $('why').textContent = '集計しています…';
  fx.outro(G.kind !== 'duel' ? 'しゅうりょう！' : G.downs >= DUEL.wins ? 'やられた…' : 'K.O.！', G.kind !== 'duel' ? 'end' : G.downs >= DUEL.wins ? 'lose' : 'ko', 2300);
  fx.after(() => { if (!G.shown) { show('over'); sfx.drum(); } }); showParty();
}
export function showParty() {
  if (M.on()) return;
  const G = S.G, me = S.vs?.me ?? 0; let rows, unit = '';
  if (G.kind === 'duel') {
    const f = [...G.foes.values()][0], a = f?.downs || 0, b = G.downs, win = a > b; G.tie = a === b; if (a !== b) G.places = new Map([[me, win ? 1 : 2], [f?.pid ?? 1 - me, win ? 2 : 1]]);
    result(win ? 'あなたの勝ち！' : a < b ? 'あなたの負け' : '引き分け', `${a} - ${b}`, acc(), win);
    return reward({ win });
  }
  if (G.kind === 'paint') { if (!G.result) return; rows = G.result; unit = '%'; $('over').classList.add('see'); }
  else { if ([...G.foes.values()].some(f => f.final == null)) return; rows = [[me, G.score], ...[...G.foes.values()].map(f => [f.pid, f.final])]; }
  rows = [...rows].sort((a, b) => b[1] - a[1]);
  const mine = rows.find(r => r[0] === me)?.[1] ?? 0, place = rows.filter(r => r[1] > mine).length + 1, win = place === 1 && rows.length > 1 && rows[1][1] < mine;
  G.tie = place === 1 && !win; if (!G.tie) G.places = new Map(rows.map(([id, v]) => [id, rows.filter(r => r[1] > v).length + 1]));
  const box = $('ranks'); box.hidden = false;
  box.replaceChildren(...rows.map(([id, v]) => {
    const d = document.createElement('div'), n = document.createElement('span'), x = document.createElement('b'), i = document.createElement('i');
    i.style.background = S.inks[teamOf(id)] || S.inks[1];
    n.textContent = id === me ? 'あなた' : G.foes.get(id)?.name || '相手'; x.textContent = v.toLocaleString() + unit;
    d.append(i, n, x); d.classList.toggle('me', id === me); return d;
  }));
  const why = rows.length > 2 ? (win ? '優勝！' : `${place}位`) : win ? 'あなたの勝ち！' : place === 1 ? '引き分け' : 'あなたの負け';
  if (G.paid) return;
  result(why, mine.toLocaleString() + unit, acc(), win);
  reward({ win, area: G.kind === 'paint' ? mine : 0 });
}
export function splitBar(id, list) {
  const box = $(id);
  while (box.childElementCount < list.length) box.append(document.createElement('b'));
  [...box.children].forEach((b, i) => { b.style.width = (list[i] || 0) + '%'; b.style.background = S.inks[i]; });
}
