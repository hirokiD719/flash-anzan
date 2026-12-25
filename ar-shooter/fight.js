// 撃つ・ぬる・敵・遮蔽物・アイテム
import * as fx from './fx.js';
import * as THREE from './vendor/three.module.min.js';
import { makeCover, makeItem } from './goods.js';
import { makeDrone } from './crew.js';
import { blobPath } from './ink.js';
import { PersonFinder } from './detector.js';
import { REFILL, BOMB, SPECIAL, GUARD, DIVE, DUEL, DOWN, KINDS, MODES, COVERS, TALL, ITEMS } from './config.js';
import { sfx } from './sound.js';
import { S, $, rand, pick, clamp, turn, tell, say, live } from './state.js';
import { scene, camera, field, gun, aim, look3, elOf, yawTo, yawOf, polar, dirOf, burst, ring, flat, screenDir, V } from './view.js';
import { onKill, lifeGone } from './rules.js';
import { noise, callMama } from './mama.js';
import { makeMonster } from './monsters.js';
import * as D from './dungeon.js';
import * as Q from './squad.js';
import * as M from './match.js';

export const finder = new PersonFinder($('cam'));
const me = () => S.vs?.me ?? 0;
const domed = () => S.G.kind !== 'duel';       // 部屋をぬるモードか
export const guest = () => (S.G.kind === 'coop' || Q.online()) && me() !== 0;   // 協力プレイで、敵の動きを部屋の主から受けとる側

// ---- ぬる ----------------------------------------------------------
export function myPaint(yaw, el, r, free) {     // 自分の色でぬる。ぬった分だけボムがたまる
  const G = S.G;
  if (!domed()) return;
  if (S.story?.walking()) return S.story.paint(dirOf(yaw, el), r);
  if (G.w.erase) { field.erase(yaw, el, r); return; }
  if (G.buff.mega > 0) r *= 1.5;
  if (G.boost > 1) r *= G.boost;
  const gain = field.splat(yaw, el, r, 0);
  if (G.net && (G.kind === 'paint' || G.kind === 'coop' || M.on() || G.run)) G.out.push([+yaw.toFixed(3), +el.toFixed(3), +r.toFixed(3)]);
  if (S.mode === 'play' && !G.special && !free) charge(gain / BOMB.area);
}
export function charge(x) {
  const G = S.G;
  if (G.w.erase) return;
  if (G.sp < 1 && (G.sp = Math.min(1, G.sp + x * SPECIAL * (1 + 0.5 * (G.run?.r.perks.sp || 0)))) >= 1) { sfx.spready(); say('必殺技が使える！', '', 900); }
  if (G.bomb >= 1) return;
  G.bomb = Math.min(1, G.bomb + x * (1 + 0.6 * (G.run?.r.perks.bomb || 0)));
  if (G.bomb >= 1) sfx.charged();
}
const blobs = [], blobGeo = new THREE.SphereGeometry(1, 10, 8), muzzle = new THREE.Vector3(), tmp = new THREE.Vector3();
// 飛んでいくインクの玉。着いた所がぬれる。遮蔽物があればそこで止まる
export function throwInk(dir, r, dmg = 0, type = '', k = 1) {
  const m = new THREE.Mesh(blobGeo, flat(S.inks[0])), c = coverAt(dir), big = !!type;
  scene.add(m);
  blobs.push({ m, r, dmg, type, k, cover: c, dir: dir.clone(), t: 0, len: big ? 0.45 : c ? 0.1 : 0.2, reach: c ? c.dist : S.story ? S.story.reach(dir) : 6.5 });
}
export function updateBlobs(dt) {
  for (let i = blobs.length; i--;) {
    const b = blobs[i], k = Math.min(1, (b.t += dt) / b.len);
    muzzle.set(0.12 * (1 - S.adsK), -0.14, -0.7).applyQuaternion(camera.quaternion);
    b.m.position.copy(muzzle).lerp(tmp.copy(b.dir).multiplyScalar(b.reach), k);
    b.m.position.y += Math.sin(k * Math.PI) * (b.type ? 0.7 : 0.12);
    b.m.scale.setScalar(b.type ? 0.05 + 0.3 * k : 0.075);
    if (k < 1) continue;
    scene.remove(b.m); blobs.splice(i, 1);
    if (!S.G || !live() || S.G.stun > 0) continue;
    if (b.type) explode(b);
    else if (b.cover) { burst(b.m.position, S.inks[0], 4, 1.6); hitCover(b.cover, b.dmg); }
    else if (domed()) { myPaint(yawTo(b.dir), elOf(b.dir), b.r * rand(0.85, 1.15)); sfx.splat(b.dir); }
  }
}
export function throwBomb() {
  const G = S.G;
  if (S.mode !== 'play' || G.down > 0 || G.stun > 0) return;
  if (G.bomb < 1) return sfx.empty();
  setDive(false); noise(true);
  G.bomb = 0; S.recoil = 1.6;
  throwInk(look3(), BOMB.size, 0, 'bomb');
  sfx.toss(); $('bomb').blur();
}
function explode(b) {
  const G = S.G, bomb = b.type === 'bomb', at = b.dir.clone().multiplyScalar(b.cover || S.story ? b.reach : 5), size = bomb ? BOMB.size : 0.34 * (0.7 + 0.3 * b.k), free = b.type === 'fire';
  burst(at, S.inks[0], bomb ? 40 : 18, bomb ? 6 : 4); ring(at, S.inks[0], bomb ? 3 : 1.8, 0.45); sfx.boom(bomb, at);
  for (const c of [...G.covers]) if (Math.abs(turn(c.yaw - yawTo(b.dir))) < size) hitCover(c, bomb ? 10 : b.dmg);
  if (G.kind === 'duel') {          // 爆発したとき画面に見えている人がいれば命中
    if (bomb && finder.fresh().some(x => !hiddenBox(x))) { for (let i = 0; i < 5; i++) foe()?.wear?.hit(S.inks[0], !i); sendHit(foe(), BOMB.person); }
    return;
  }
  const y = yawTo(b.dir), e = elOf(b.dir), keep = [G.bomb, G.sp];
  if (!b.cover) {
    myPaint(y, e, b.r, free);
    const n = bomb ? 9 : 4;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rand(0, 0.5), d = b.r * rand(0.8, 1.4); myPaint(y + Math.cos(a) * d / Math.max(0.4, Math.cos(e)), clamp(e + Math.sin(a) * d, -1.2, 1.2), rand(0.12, 0.24) * (bomb ? 1 : 0.75), free); }
  }
  if (bomb) [G.bomb, G.sp] = keep;          // ボム自体ではたまらない
  const near = o => o.p.angleTo(b.dir) < size && !(b.cover && o.p.length() > b.cover.dist);
  strike(targets().filter(near), bomb ? BOMB.dmg * (1 + 0.5 * (G.run?.r.perks.bomb || 0)) : b.dmg, bomb ? BOMB.person : free ? 30 : Math.max(1, Math.round(G.w.rival * b.k)));
}
export function dirtyScreen(n, sumi) {    // 撃たれると画面にインクが付く
  const box = $('ink');
  while (n-- > 0 && box.childElementCount < (sumi ? 12 : 6)) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'), z = sumi ? rand(45, 75) : rand(24, 46);
    s.setAttribute('viewBox', '0 0 100 100'); p.setAttribute('d', blobPath()); s.append(p);
    s.style.cssText = `width:${z}vmin;height:${z}vmin;left:${rand(-12, 72)}%;top:${rand(0, 62)}%` + (sumi ? ';fill:#17211f;animation-duration:5s' : '');
    s.onanimationend = () => s.remove();
    box.append(s);
  }
}

// ---- 遮蔽物 --------------------------------------------------------
// 遮蔽物は x,z（目の位置が原点、-z が正面。単位m）に立つ
export function addCover(id, type, x, z, hp = COVERS[type].hp) {
  const c = COVERS[type], dist = Math.hypot(x, z), model = makeCover(c.look || type, c.w, c.y + 1.55);
  const o = { id, type, x, z, hp, max: c.hp, dist, yaw: Math.atan2(-x, -z), half: Math.atan(c.w / 2 / dist), top: Math.atan(c.y / dist), low: Math.atan(-1.55 / dist), model, flash: 0, age: 0 };
  model.root.position.set(x, c.y, z); model.root.rotation.y = Math.atan2(-x, -z);
  model.root.scale.setScalar(0.01);
  scene.add(model.root); S.G.covers.push(o);
  return o;
}
function dropCover(c) { scene.remove(c.model.root); c.model.dispose(); const i = S.G.covers.indexOf(c); if (i >= 0) S.G.covers.splice(i, 1); }
// 協力ダンジョン：部屋の主の遮蔽物に合わせる
export function syncCovers(list) {
  const G = S.G;
  for (const c of [...G.covers]) if (!list.some(l => l[0] === c.id)) { burst(c.model.root.position, '#c99a5f', 14, 3); sfx.crack(c.model.root.position); dropCover(c); }
  for (const [id, type, y, d, hp] of list) { const c = G.covers.find(x => x.id === id) || addCover(id, type, -Math.sin(y) * d, -Math.cos(y) * d); if (hp < c.hp) c.flash = 1; c.hp = hp; }
}
export function randomCover(id, spread = 1.3) {
  for (let i = 0; i < 12; i++) {
    const o = rand(-spread, spread), y = o + (Q.online() ? Q.base() : 0), d = rand(2.3, 3);
    if (S.G.covers.every(c => Math.abs(turn(c.yaw - y)) > 0.65) && (i > 6 || Math.abs(o) > 0.3)) return addCover(id, pick(TALL), -Math.sin(y) * d, -Math.cos(y) * d);
  }
}
export function coverAt(dir) {
  const G = S.G, y = yawTo(dir), e = elOf(dir); let best = null;
  for (const c of G?.covers || []) if (Math.abs(turn(y - c.yaw)) < c.half && e < c.top && e > c.low && (!best || c.dist < best.dist)) best = c;
  return best;
}
export function hitCover(c, n) {
  if (!S.G.covers.includes(c) || n <= 0) return;
  if (S.G.kind === 'duel') tell({ t: 'cd', i: c.id, n });
  if (S.G.run && guest()) tell({ t: 'ch', i: c.id, n }, 0);
  hurtCover(c, n);
}
export function hurtCover(c, n) {
  const G = S.G;
  c.flash = 1; if (G.run && guest()) return;
  c.hp -= n;
  if (c.hp > 0) return;
  const p = c.model.root.position.clone(); p.y -= 0.4;
  burst(p, '#c99a5f', 14, 3); burst(p, '#2b3533', 8, 2.5); sfx.crack(p);
  dropCover(c);
  if (G.kind !== 'duel' || me() === 0) G.regrow.push({ id: c.id, t: G.kind === 'duel' ? DUEL.regrow : 10 });
}
export function updateCovers(dt) {
  const G = S.G;
  for (const c of G.covers) { c.age += dt; c.flash = Math.max(0, c.flash - dt * 6); c.model.tick(c.flash); c.model.root.scale.setScalar(Math.min(1, 0.01 + c.age * 3)); }
  for (const r of [...G.regrow]) if ((r.t -= dt) <= 0) { G.regrow.splice(G.regrow.indexOf(r), 1); G.kind === 'duel' ? duelCover(r.id) : randomCover(r.id); }
}
// 撃ち合いの遮蔽物は、向かい合った2人の間に置き、相手には左右前後を逆にして伝える
export function duelCover(id) {
  const [sx, sz] = DUEL.spots[id % DUEL.spots.length], x = sx + rand(-0.1, 0.1), z = sz + rand(-0.12, 0.12), type = id ? pick(TALL) : 'crate';
  addCover(id, type, x, z);
  tell({ t: 'cov', i: id, k: type, x: +(-x).toFixed(2), z: +(-DUEL.apart - z).toFixed(2) });
}
// 映った人の上半身が遮蔽物にかくれているか
export const hiddenBox = ([x, y, w, h]) => !!coverAt(screenDir(x + w / 2, y + h * 0.3));

// ---- 敵 ------------------------------------------------------------
let serial = 1;
export function addDrone(kind, o = {}, color = S.inks[1]) {
  const G = S.G, k = KINDS[kind], model = (k.mon ? makeMonster : makeDrone)(kind, k.size, color);
  const d = {
    ...k, id: serial++, kind, model, p: model.root.position, max: k.hp, t: rand(0, 9), age: 0, flash: 0,
    yaw: yawOf(camera.quaternion) + rand(-1, 1) * (G.rule?.spread ?? 1), el: rand(-0.05, 0.4),
    dist: rand(5.6, 6.8), near: kind === 'heavy' ? 5 : rand(3.4, 5), dir: Math.random() < 0.5 ? -1 : 1,
    cool: k.shoot * rand(0.7, 1.2), spray: rand(1, 2), ...o,
  };
  d.home = d.yaw;
  polar(d.p, d.yaw, d.el, d.dist);
  model.root.scale.setScalar(0.01);
  scene.add(model.root);
  G.drones.push(d); if (fx.isBoss(kind) && live()) fx.bossIn(kind);
  ring(d.p, 0xffffff, k.size * 3, 0.5);
  sfx.spawn(d.p);
  return d;
}
export function addBoss(hard) {
  const core = addDrone('core', { yaw: yawOf(camera.quaternion), el: 0.18, dist: 6.4, armor: true });
  core.hp = core.max = Math.round(core.hp * hard);
  addPods(core, 4);
  return core;
}
function addPods(core, n) {
  core.armor = true; core.bare = 0;
  for (let i = 0; i < n; i++) addDrone('pod', { slot: i / n * 6.283, core: core.id, yaw: core.yaw, el: core.el, dist: 5.9 });
}
export function removeDrone(d) {
  scene.remove(d.model.root); d.model.dispose();
  const i = S.G.drones.indexOf(d); if (i >= 0) S.G.drones.splice(i, 1);
}
const orbGeo = new THREE.IcosahedronGeometry(0.13, 1), orbMat = new THREE.MeshBasicMaterial({ color: 0xff3d1f, side: THREE.BackSide }), orbCore = new THREE.MeshBasicMaterial({ color: 0xfff1a8 });
export const orbColor = c => orbMat.color.set(c);
export function shootOrb(d, off = 0) {
  const G = S.G, m = new THREE.Group(), shell = new THREE.Mesh(orbGeo, orbMat);
  shell.scale.setScalar(1.35);
  m.add(new THREE.Mesh(orbGeo, orbCore), shell);
  polar(m.position, yawTo(d.p) + off, elOf(d.p) + Math.abs(off) * 0.3, d.p.length());
  scene.add(m); if (Q.online() && !guest()) tell({ t: 'orb', i: d.id, o: off });
  G.orbs.push({ orb: true, m, p: m.position, size: 0.24, v: m.position.clone().normalize().multiplyScalar(-(2 + (G.stage || 2) * 0.12)) });
  sfx.orb(d.p);
}
export function volley(d) { for (const o of d.kind === 'core' ? [-0.22, 0, 0.22] : [0]) shootOrb(d, o); }
export function removeOrb(o) { scene.remove(o.m); const i = S.G.orbs.indexOf(o); if (i >= 0) S.G.orbs.splice(i, 1); }
// 敵のインク。協力プレイでは全員に伝える
function enemyInk(yaw, el, r, team = 1) {
  field.splat(yaw, el, r, team);
  if (S.G.kind === 'coop' || Q.online()) S.G.mess.push([+yaw.toFixed(3), +el.toFixed(3), +r.toFixed(3)]);
}

export function updateEnemies(dt) {
  const G = S.G, puppet = guest(), frozen = G.mama?.state === 'look';     // ママが見ている間は敵もじっとする
  for (const d of [...G.drones]) {
    d.age += dt; d.flash = Math.max(0, d.flash - dt * 7);
    if (!frozen) {
      d.t += dt;
      if (puppet) { const k = 1 - Math.exp(-dt * 10); d.yaw += turn(d.ty - d.yaw) * k; d.el += (d.te - d.el) * k; d.dist += (d.td - d.dist) * k; polar(d.p, d.yaw, d.el, d.dist); }
      else if (d.mon) { D.think(d, dt); if (S.mode !== 'play') return; if (!G.drones.includes(d)) continue; }
      else if (d.kind === 'core') { d.yaw = d.home + Math.sin(d.age * 0.4) * 0.5; polar(d.p, d.yaw, d.el + Math.sin(d.t * 0.9) * 0.08, d.dist); }
      else if (d.kind === 'pod') {
        const c = G.drones.find(x => x.id === d.core), a = d.slot + d.t * 0.7;
        if (c) polar(d.p, yawTo(c.p) + Math.cos(a) * 0.33, elOf(c.p) + Math.sin(a) * 0.3, d.dist);
      } else {
        d.yaw += d.dir * d.speed * 0.28 * dt * (1 + 0.6 * Math.sin(d.t * 0.7));
        if (Math.random() < dt * 0.15) d.dir *= -1;
        d.dist += (d.near - d.dist) * dt * 0.4;
        polar(d.p, d.yaw + Math.sin(d.t * 1.3) * 0.1 * d.speed, d.el + Math.sin(d.t * 1.9) * 0.07, d.dist);
      }
    }
    d.model.root.lookAt(0, 0, 0);
    if (d.kind !== 'core' && !d.mon) d.model.root.rotateZ(Math.sin(d.t * 1.3 + 1) * 0.25 * d.dir);
    d.model.root.scale.setScalar(Math.min(1, 0.01 + d.age * 2.5));
    d.model.tick(dt, d.flash, d.kind === 'core' ? (d.armor ? 0 : 1) : d.shoot ? 1 - d.cool / d.shoot : 0, d);
    if (frozen || puppet) continue;
    if (M.on() && (d.spray -= dt) <= 0) { const [y, e, r] = M.cpuSpray(d); enemyInk(y, e, r); burst(d.p, S.inks[1], 2, 1.5); }
    if ((G.kind === 'paint' || G.kind === 'coop' || G.kind === 'clean' || G.run && !G.run.bed && d.kind !== 'fake' || d.kind === 'core') && d.kind !== 'pod' && (d.spray -= dt) <= 0) {     // 敵も自分の色をぬってくる
      d.spray = G.kind === 'clean' ? rand(2.5, 4) : G.run ? rand(2.4, 4) : G.kind === 'coop' ? rand(1.2, 2) : rand(0.8, 1.4);
      enemyInk(yawTo(d.p) + rand(-0.12, 0.12), elOf(d.p) + rand(-0.25, 0.1), d.kind === 'core' ? 0.4 : d.kind === 'heavy' ? 0.36 : 0.23, G.kind === 'clean' ? pick([0, 1, 2, 3]) : 1);
      burst(d.p, S.inks[1], 2, 1.5);
    }
    if (d.shoot && d.age > 1 && (d.cool -= dt) <= 0) {
      d.cool = Math.max(1.4, d.shoot - (G.stage || 2) * 0.12) * rand(0.8, 1.2) * (d.kind === 'core' && d.hp < d.max / 2 ? 0.65 : 1);
      volley(d);
      if (G.kind === 'coop') tell({ t: 'orb', i: d.id });
    }
    if (d.kind === 'core' && !d.armor && (d.bare += dt) > 12) { addPods(d, 3); say('ポッドが復活！', 'もう一度こわそう', 1300); }
  }
  if (frozen) return;
  for (const o of [...G.orbs]) {
    const was = o.p.length();
    o.p.addScaledVector(o.v, dt);
    o.m.rotation.y += dt * 6;
    const now = o.p.length(), c = coverAt(o.p);
    if (c && was >= c.dist && now < c.dist) { burst(o.p, S.inks[1], 8, 2); removeOrb(o); hurtCover(c, 4); continue; }   // 遮蔽物がまもってくれた
    if (now < 0.7 && guarding(o.p)) { burst(o.p, S.inks[1], 8, 2); removeOrb(o); guardHit(GUARD.orb); continue; }
    if (now < 0.45 && G.dive) { burst(o.p, S.inks[1], 6, 2); removeOrb(o); continue; }
    if (now < 0.45) { removeOrb(o); hurt(G.run ? D.orbHit() : 12); if (S.mode !== 'play') return; }
  }
}
// ---- インクにもぐる ----
// もぐるボタンを押している間(S.diving)、自分の色をねらっていれば姿を隠して回復する(G.dive)
export function setDive(v) {
  const G = S.G;
  if (v && (S.mode !== 'play' || $('diveB').hidden || G.down > 0 || G.stun > 0)) return;
  S.diving = v; $('diveB').classList.toggle('on', v);
  if (!v) return;
  setFiring(false); setAds(false); G.power = 0; G.roll = null;
  if (!G.own) { sfx.empty(); say(S.story?.walking() ? 'ぬった床の上でもぐろう' : '自分の色に向けてもぐろう', '', 900); }
}
export function diveStep(dt) {
  const G = S.G; look3();
  G.own = S.story?.walking() ? S.story.own() : domed() && !G.w.erase && !coverAt(aim) && field.teamAt(yawTo(aim), elOf(aim)) === 0;
  G.slip = G.own ? 0 : G.slip + dt;
  const v = S.diving && !(G.down > 0) && !(G.stun > 0) && (G.own || G.dive && G.slip < DIVE.slip);
  if (v !== G.dive) {
    G.dive = v; tell({ t: 'dive', v }); v ? sfx.dive() : sfx.rise(); navigator.vibrate?.(20); G.ripple = 0;
    burst(aim.clone().multiplyScalar(4.5), S.inks[0], v ? 14 : 10, 2.5);
  }
  if (!v) return;
  G.idle = 1; if (!G.run) G.life = Math.min(100, G.life + DIVE.life * dt);      // ダンジョンでは、もぐっても回復しない
  if ((G.ripple -= dt) <= 0) { G.ripple = 0.55; ring(aim.clone().multiplyScalar(5), '#ffffff', 0.9, 0.6); }
}

// ---- かさで防ぐ ----
export const guarding = p => S.G.w.guard && S.ads && !(S.G.down > 0) && p.angleTo(look3()) < 0.95;
export function guardHit(n) {
  const G = S.G;
  sfx.guard(); navigator.vibrate?.(30); ring(look3().clone().multiplyScalar(1.2), '#ffffff', 0.5, 0.2);
  if ((G.guard -= n) > 0) return;
  G.guard = 0; G.broke = GUARD.broke; setAds(false); sfx.crack(); say('シェルターがこわれた！', `${GUARD.broke}秒で直る`, 1300);
}
export function takeHit(n, from) {     // ほかの人の攻撃を受けた
  if (S.G.dive) return;               // もぐっている間は当たらない
  const f = S.G.foes.get(from);
  if (S.G.kind === 'duel' ? S.G.w.guard && S.ads : f && guarding(f.p)) return guardHit(n);
  hurt(n);
}
export function hurt(n) {
  const G = S.G;
  if (G.down > 0 || G.run && D.absorb()) return;
  G.life = Math.max(0, G.life - n); G.hurt = 1;
  dirtyScreen(n > 10 ? 2 : 1);
  sfx.hurt(); navigator.vibrate?.(120); fx.shake(n > 10 ? 9 : 5);
  if (G.life <= 0) lifeGone();
}
export function knockedOut(by) {
  const G = S.G, s = DOWN[G.kind] || 3;
  G.power = 0; G.roll = null; G.special = null; G.downs++; G.down = s; setFiring(false); setAds(false); setDive(false);
  tell({ t: 'down', n: G.downs, by });
  sfx.boom(true); dirtyScreen(4); fx.shake(18); fx.rush(S.inks[1], 0.6); fx.sparks(0.5, 0.5, S.inks[1], 36);
  say('やられた！', G.kind === 'duel' ? `${s}秒で復活。遮蔽物にかくれよう` : `${s}秒ぬれない`, s * 1000 - 300);
}

// ---- 撃つ ----------------------------------------------------------
export function setAds(v) { S.ads = v = v && !!(S.G?.w.zoom || S.G?.w.guard && !(S.G.broke > 0)); $('ads').setAttribute('aria-pressed', v); }
export function setFiring(v) { if (v && S.diving) setDive(false); S.firing = v; $('fire').classList.toggle('on', v); }
export function refill(dt) {
  const G = S.G;
  G.fast = false;
  if (G.broke > 0) { if ((G.broke -= dt) <= 0) { G.guard = GUARD.max; sfx.ready(); } } else if (!S.ads) G.guard = Math.min(GUARD.max, G.guard + GUARD.heal * dt);
  if (G.buff.tank > 0 || G.special?.id === 'blaster') { G.ink = 1; return; }
  if (G.dive) { G.fast = true; G.ink = Math.min(1, G.ink + dt * DIVE.ink); return; }
  if ((S.firing || S.auto) && G.ink >= G.w.cost || (G.idle += dt) < 0.3) return;
  look3();
  G.fast = S.story?.walking() ? S.story.own() : domed() && !G.w.erase && field.teamAt(yawTo(aim), elOf(aim)) === 0;
  G.ink = Math.min(1, G.ink + dt * (G.w.erase ? REFILL.clean : !domed() ? REFILL.duel : G.fast ? REFILL.own : REFILL.slow));
}
// ブキの種類ごとの動き。毎フレーム呼ばれる
export function fireStep(dt) {
  const G = S.G, w = G.w, held = (S.firing || S.auto) && !(G.down > 0) && !(G.stun > 0);
  if (w.kind === 'charge') {
    if (held) {
      if (G.ink < w.cost) { if (G.cool <= 0) { sfx.empty(); G.cool = 0.4; } return; }
      if (G.cool > 0) return;
      const was = G.power; G.power = Math.min(1, was + dt / w.full);
      if (was < 1 && G.power === 1) sfx.ready();
    } else if (G.power > 0) { const k = G.power; G.power = 0; if (k > 0.15 && !(G.stun > 0)) snipe(w, k); }
    return;
  }
  if (w.kind === 'vacuum') return suckStep(w, held, dt);
  if (w.kind === 'roller') return rollStep(w, held);
  if (held && w.guard && S.ads) setAds(false);      // 撃つときは、かさをとじる
  G.power = w.spin ? clamp(G.power + (held ? dt : -dt * 2) / w.spin, 0, 1) : 0;
  if (!held || G.cool > 0 || w.spin && G.power < 1) return;
  if (G.ink < w.cost) { sfx.empty(); G.cool = 0.4; return; }
  spend(w); if (G.special?.id === 'blaster') G.cool = w.gap * 0.6;
  SHOOT[w.kind](w);
}
function spend(w, k = 1) {
  const G = S.G;
  G.ink = Math.max(0, G.ink - w.cost * k); G.idle = 0; G.cool = w.gap; G.shots++;
  S.recoil = 1; S.flash = 1; navigator.vibrate?.(12); look3(); noise();
  if (G.run) D.onFire(w, k);
}
// ねらえるもの全部。どれも p:位置 size:半径 を持つ
export function targets() {
  const G = S.G, list = [...G.drones, ...G.orbs];
  if (G.item) list.push(G.item);
  if (G.run) list.push(...D.choices(), ...Q.bubbles());
  if (M.on()) list.push(...M.targets());
  for (const f of G.foes.values()) if (f.model && !f.ally && !f.down && !f.dive) list.push(f);
  return list;
}
// dir の先にいる敵を近い順に返す。reach を付けると広い範囲に当たる。遮蔽物の後ろには当たらない
export function inSight(dir, reach = 0) {
  const list = [], c = coverAt(dir);
  for (const x of targets()) {
    const t = x.p.dot(dir);
    if (t > 0 && !(c && t > c.dist) && Math.sqrt(Math.max(0, x.p.lengthSq() - t * t)) < x.size * 1.15 + reach * t) list.push([t, x]);
  }
  return list.sort((a, b) => a[0] - b[0]).map(e => e[1]);
}
export function strike(list, dmg, rival, side) {       // side: 左右に飛んだおまけの弾
  const G = S.G;
  if (!list.length) return false;
  if (G.run && list.some(x => x.choice)) { const all = list; list = all.filter(x => !x.choice); D.choose(all); if (!list.length) return true; }
  G.hits++; G.mark = 0.12; sfx.hit();
  if (G.run && !side) D.onHit(list);
  for (const x of list) {
    if (x.kind && !G.drones.includes(x)) continue;       // 先にほかの効果でたおれた
    if (x.orb) { G.score += 50; burst(x.p, S.inks[1], 8, 2); removeOrb(x); continue; }
    if (x.gift) { openItem(); continue; }
    if (x.wagon) { burst(x.p.clone().multiplyScalar(0.92), S.inks[0], 4, 2); M.hitCart(dmg); continue; }
    if (x.res) { Q.rescue(x, dmg); continue; }
    burst(x.p.clone().multiplyScalar(1 - 0.2 / x.p.length()), S.inks[0], 4, 2);
    if (x.model && x.pid !== undefined) { x.flash = 1; tell({ t: 'hit', n: rival }, x.pid); } else damage(x, dmg, me());
    if (S.mode !== 'play') break;     // ステージクリアなどで敵が片づいた
  }
  return true;
}
const SHOOT = {
  auto(w) {
    const G = S.G, j = w.spread * (1 - 0.5 * S.adsK), d = aim.clone(), off = () => d.add(muzzle.randomDirection().multiplyScalar(rand(0, j))).normalize();
    sfx.fire(w.id);
    if (G.kind === 'duel') { throwInk(d, w.size, w.dmg); return hitPerson(w); }
    if (w.spin) off();
    if (strike(inSight(d).slice(0, 1), w.dmg, w.rival)) return;
    if (!w.spin) off();
    throwInk(d, w.size * (G.special?.id === 'blaster' ? 1.4 : 1), w.dmg);
  },
  bucket(w) {                         // 下から上へ、たてに広がる
    sfx.fire(w.id);
    const y = yawTo(aim), e = elOf(aim);
    for (const [a, b, r] of [[0, 0.05, 1.15], [0.13, -0.12, 0.85], [-0.14, -0.08, 0.9], [0.04, 0.26, 0.75], [-0.03, -0.28, 0.8]])
      throwInk(dirOf(y + a / Math.max(0.4, Math.cos(e)), clamp(e + b, -1.4, 1.4)), w.size * r, w.dmg / 2);
    if (S.G.kind === 'duel') return hitPerson(w);
    strike(inSight(aim, w.reach), w.dmg, w.rival);
  },
  shot(w) {
    sfx.fire(w.id);
    const y = yawTo(aim), e = elOf(aim), j = w.spread * (1 - 0.4 * S.adsK);
    for (let i = 0; i < w.pellets; i++) { const a = i / w.pellets * 6.283 + rand(0, 0.6), d = j * (i ? rand(0.45, 1) : 0); throwInk(dirOf(y + Math.cos(a) * d / Math.max(0.4, Math.cos(e)), clamp(e + Math.sin(a) * d, -1.4, 1.4)), w.size, 1); }
    if (S.G.kind === 'duel') return hitPerson(w);
    strike(inSight(aim, w.reach), w.dmg, w.rival);
  },
  mortar(w) {
    sfx.fire(w.id); S.recoil = 1.5;
    throwInk(aim, w.size, w.dmg, 'shell');
    if (S.G.kind === 'duel') hitPerson(w);
  },
};
function snipe(w, k) {              // ためた分だけ強く、足もとから線にぬる
  const G = S.G;
  spend(w, Math.max(0.4, k)); S.recoil = 1 + k;
  sfx.snipe(k);
  const y = yawTo(aim), e = elOf(aim), n = Math.round(2 + 6 * k);
  for (let i = 0; i < n; i++) throwInk(dirOf(y + rand(-0.02, 0.02), Math.max(-1.3, e - i * 0.13)), w.size * (i ? rand(0.85, 1.1) : 1.5), i ? 0 : w.dmg * k);
  if (G.kind === 'duel') return hitPerson(w, k);
  strike(inSight(aim), Math.max(1, Math.round(w.dmg * k)), Math.round(w.rival * k));
}
function suckStep(w, held, dt) {     // 押している間すいこみ、離すと吸った分だけ強く撃つ
  const G = S.G; look3();
  if (held && G.cool <= 0) {
    noise(); G.idle = 0;
    const was = G.power; let got = dt / w.full;
    if ((G.suck -= dt) <= 0) {
      G.suck = 0.09; sfx.suck();
      const y = yawTo(aim), e = elOf(aim), k = domed() ? field.others(y, e, 0.2) : 0, side = rand(0, 6.283);
      if (k > 0) { got += k * 0.05; for (const [a, b] of [[0, 0], [Math.cos(side) * 0.15, Math.sin(side) * 0.15]]) eraseAt(y + a / Math.max(0.3, Math.cos(e)), clamp(e + b, -1.3, 1.3), 0.13); }
      ring(aim.clone().multiplyScalar(2.6), S.inks[k > 0 ? 1 : 0], 0.7, 0.16);
      const c = coverAt(aim), list = c ? [] : targets().filter(o => !o.orb && o.p.angleTo(aim) < 0.14);
      if (list.length && (G.suckHit = !G.suckHit)) strike(list, 1, 4);
    }
    for (const o of [...G.orbs]) if (o.p.angleTo(aim) < w.reach) { got += 0.25; burst(o.p, S.inks[1], 8, 2); removeOrb(o); sfx.hit(); G.score += 50; }
    G.power = Math.min(1, was + got);
    if (was < 1 && G.power === 1) sfx.ready();
  } else if (!held && G.power > 0) {
    const k = G.power; G.power = 0;
    if (k < 0.12 || G.stun > 0) return;
    if (G.ink < w.cost) return sfx.empty();
    spend(w); S.recoil = 1 + k; sfx.fire(w.id, k);
    throwInk(aim, w.size + 0.24 * k, Math.round(2 + w.dmg * k), 'shell', k);
    if (G.kind === 'duel') hitPerson(w, k);
  }
}
// 自分以外の色があればふき取る（みんなにも伝える）
export function eraseAt(y, e, r) {
  if (!domed() || !field.others(y, e, r)) return;
  field.erase(y, e, r); if (S.G.net) S.G.wiped.push([+y.toFixed(3), +e.toFixed(3), r]);
}
// 必殺技の当たり判定
export const hitNear = (dir, reach, dmg, rival) => strike(targets().filter(o => o.p.angleTo(dir) < reach), dmg, rival);
export const pierce = (dir, dmg, rival) => { for (const c of [...S.G.covers]) if (Math.abs(turn(c.yaw - yawTo(dir))) < c.half) hitCover(c, dmg); strike(targets().filter(o => o.p.angleTo(dir) < 0.09 + o.size / o.p.length()), dmg, rival); };
export function hitVisible(n) { const ok = !foe()?.down && finder.fresh().some(x => !hiddenBox(x)); if (ok) { for (let i = 0; i < 4; i++) foe()?.wear?.hit(S.inks[0], !i); sendHit(foe(), n); } return ok; }
function rollStep(w, held) {        // 向きを変えた分だけ、進む向きと直角の帯でぬる（モップならふく）
  look3();
  const G = S.G, y = yawTo(aim), e = elOf(aim), R = G.roll;
  if (!held || G.ink < w.cost) {
    if (held && G.cool <= 0) { sfx.empty(); G.cool = 0.4; }
    G.roll = null; return;
  }
  G.idle = 0; noise();
  if (!R) { G.roll = { y, e }; band(w, y, e, 1, 0); G.ink -= w.cost; }
  else {
    const c = Math.max(0.3, Math.cos(e)), dy = turn(y - R.y), dx = dy * c, de = e - R.e, d = Math.hypot(dx, de);
    if (d > 0.06) {
      const n = Math.min(12, Math.ceil(d / 0.07));
      for (let i = 1; i <= n && G.ink >= w.cost; i++) { band(w, R.y + dy * i / n, R.e + de * i / n, -de / d, dx / d); G.ink -= w.cost; }
      R.y = y; R.e = e; gun.drum.rotation.x -= d * 5; sfx.roll();
    }
  }
  G.ink = Math.max(0, G.ink);
  if (G.cool > 0) return;
  const c = coverAt(aim);
  if (c) { G.cool = w.gap; hitCover(c, w.dmg); }
  if (G.kind === 'duel') {          // すぐ近くの相手だけに当たる
    if (finder.fresh().some(b => b[3] > 0.55)) { G.cool = w.gap; hitPerson(w); }
  } else if (strike(inSight(aim, 0.16 + 0.12 * (G.run?.r.perks.triple || 0)), w.dmg, w.rival)) G.cool = w.gap;
}
function band(w, y, e, px, py) {
  if (!domed()) return;
  const wide = S.G.run?.r.perks.triple || 0;
  for (const o of [[-0.21, -0.07, 0.07, 0.21], [-0.35, -0.21, -0.07, 0.07, 0.21, 0.35], [-0.49, -0.35, -0.21, -0.07, 0.07, 0.21, 0.35, 0.49]][wide]) {
    const a = y + px * o / Math.max(0.3, Math.cos(e)), b = clamp(e + py * o, -1.4, 1.4);
    if (!coverAt(dirOf(a, b))) myPaint(a, b, w.size * rand(0.9, 1.1));
  }
}
// ---- 当たった後 ----------------------------------------------------
export function damage(d, n, by, soft) {      // soft: 力や味方による追加のダメージ。盾もすりぬける
  if (S.G.run && !soft) n = D.power(n, d);
  rawHit(d, n, by, soft);
}
export function rawHit(d, n, by, soft) {      // 力をかけた後のダメージ。協力プレイでは、部屋の主に伝えて引いてもらう
  d.flash = 1;
  if (d.armor && !(soft && d.kind === 'nabe')) { if (by === me()) { sfx.clank(d.p); ring(d.p, 0xffffff, d.size, 0.2); } return; }
  if (guest()) return tell({ t: 'dh', i: d.id, n: +n.toFixed(2), s: soft ? 1 : 0, c: d.slow > 1.5 ? 1 : 0 }, 0);
  d.hp -= n;
  if (d.hp > 0) return;
  if (S.G.kind === 'coop' || Q.online()) tell({ t: 'dk', i: d.id, by });
  kill(d, by);
}
export function kill(d, by) {
  const G = S.G, p = d.p.clone(), big = d.kind === 'heavy' || d.kind === 'core' || d.kind === 'washer' || d.kind === 'fridge' || d.kind === 'king';
  const boss = fx.isBoss(d.kind); if (by === me()) fx.kill(p, G.run ? 0 : d.pts);
  if (boss) { fx.bossOut(d); G.drones.splice(G.drones.indexOf(d), 1); } else {
  burst(p, S.inks[0], big ? 40 : 16, big ? 5 : 3.2);
  burst(p, '#2b3533', big ? 20 : 8, 2.5);
  ring(p, S.inks[0], d.size * 4, 0.4);
  sfx.boom(big, p); sfx.squeal(d.kind, p);
  removeDrone(d); if (big) fx.shake(8); }
  if (by === me()) { myPaint(yawTo(p), elOf(p), big ? 0.55 : 0.32); G.score += d.pts; G.kills++; }   // 落とした場所が自分の色になる
  G.done++;
  onKill(d, by);
}
export const foe = () => [...S.G.foes.values()][0];
function sendHit(f, n) {
  if (!f || f.down) return;
  S.G.mark = 0.15; sfx.hit(); charge(n / BOMB.duel);
  tell({ t: 'hit', n: Math.round(n) }, f.pid);
}
export function hitPerson(w, k = 1) {      // 撃ち合い：照準の先に人がいるか
  const G = S.G, part = coverAt(aim) || foe()?.down ? null : finder.aimed();
  if (!part) return;
  if (w.kind !== 'roller') G.hits++;
  burst(aim.clone().multiplyScalar(3), S.inks[0], part === 'head' ? 8 : 4, 2);
  foe()?.wear?.hit(S.inks[0], part === 'head');
  sendHit(foe(), Math.max(1, Math.round(w[part] * k)));
}

// ---- アイテム ------------------------------------------------------
export function updateItem(dt) {
  const G = S.G;
  for (const k in G.buff) G.buff[k] = Math.max(0, G.buff[k] - dt);
  if (G.item) {
    const i = G.item;
    i.t += dt; polar(i.p, i.yaw + Math.sin(i.t * 0.6) * 0.2, i.el + Math.sin(i.t * 2) * 0.05, 4.2);
    i.m.rotation.y += dt * 1.6; i.m.scale.setScalar(Math.min(1, i.t * 3, Math.max(0.01, (14 - i.t) * 3)));
    if (i.t > 14) dropItem();
  } else if (MODES[G.kind].items && (G.itemIn -= dt) <= 0) {
    const m = makeItem(), yaw = yawOf(camera.quaternion) + rand(0.5, 1.4) * pick([-1, 1]);
    G.item = { gift: true, m, p: m.position, size: 0.36, yaw, el: rand(-0.05, 0.35), t: 0 };
    polar(m.position, yaw, G.item.el, 4.2); m.scale.setScalar(0.01); scene.add(m); sfx.ready();
  }
}
export function dropItem() { const G = S.G; if (G?.item) { const m = G.item.m; scene.remove(m); m.userData.dispose ? m.userData.dispose() : m.traverse(o => o.geometry?.dispose()); G.item = null; } if (G) G.itemIn = rand(9, 15); }
function openItem() {
  const G = S.G, id = pick(Object.keys(ITEMS).filter(k => G.net || !ITEMS[k].net)), it = ITEMS[id], others = [...G.foes.values()].filter(f => !f.ally).map(f => f.pid);
  burst(G.item.p, '#ffd400', 20, 3.5); dropItem(); G.items++; sfx.gift(); fx.sparks(0.5, 0.45, '#ffd400', 34); fx.confetti(24, 'sides');
  if (it.time) G.buff[id] = it.time;
  if (id === 'bomb') G.bomb = 1;
  if (it.net) for (const to of id === 'mama' ? others.length ? [pick(others)] : [] : others) tell({ t: 'item', k: id }, to);
  say(it.name, it.about, 1700);
}
export function gotItem(k) {          // 相手のアイテムを受けた
  if (S.mode !== 'play') return;
  if (k === 'sumi') { dirtyScreen(9, true); say('まっくら！', '相手が墨をなげてきた', 1500); sfx.slosh(); }
  if (k === 'mama') callMama(true);
}
export function clearThings() {       // 敵・弾・遮蔽物などを全部片づける
  const G = S.G;
  if (!G) return;
  [...G.drones].forEach(removeDrone);
  [...G.orbs].forEach(removeOrb);
  [...G.covers].forEach(dropCover);
  G.regrow.length = 0;
  dropItem();
}
// ぬり対決：相手がねらっている場所に飛ばす、相手の色のドローン
export function addRivals() {
  for (const f of S.G.foes.values()) {
    const t = f.pid < me() ? f.pid + 1 : f.pid;
    f.model = makeDrone('gunner', f.size, S.inks[t]); f.ink = S.inks[t];
    polar(f.p, f.yaw, 0, 5); f.model.root.position.copy(f.p); scene.add(f.model.root);
  }
}
