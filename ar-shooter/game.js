import * as THREE from './vendor/three.module.min.js';
import { makeRoom, makeBlaster, makeDrone } from './models.js';
import { InkField, blobPath } from './ink.js';
import { Link, newCode, cleanCode } from './net.js';
import { PersonFinder } from './detector.js';
import { WEAPONS, METERS } from './weapons.js';
import { sfx, unlockAudio, setMuted } from './sound.js';

// ---- 調整用の数値 -------------------------------------------------
const REFILL = { slow: 0.14, own: 0.7, duel: 0.35 };       // 1秒に回復するインク（own: 自分の色をねらっている間）
const BOMB = { size: 0.5, dmg: 6, person: 30, area: 0.12 };  // area: たまるまでにぬる面積
const MAX_HIT = 80;                                        // 相手から1回に受けるダメージの上限
const PAINT_DOWN = 3;                                      // ぬりバトルでやられたときの秒数
// 自分の色と相手の色。上に乗る文字が読めるよう明るい色だけにする
const INKS = [['#ff7a1a', '#4d8dff'], ['#ff5fa8', '#b6ec1b'], ['#ffd21a', '#a77bff'], ['#1fd6c4', '#ff6a5a']];
const LONG_FOV = 65;               // 画面の長辺方向の画角（スマホの背面カメラに近い値）
const KINDS = {
  scout:  { hp: 2,  size: 0.34, pts: 100, speed: 1.0, shoot: 0 },
  gunner: { hp: 4,  size: 0.42, pts: 200, speed: 0.6, shoot: 3.6 },
  heavy:  { hp: 16, size: 0.75, pts: 800, speed: 0.35, shoot: 2.2 },
};
const PAINT = { goal: Infinity, time: 90, max: 4, spread: Math.PI, gunners: 0.3, heavies: 1 };
const RACE = { goal: Infinity, time: 90, max: 5, spread: 2.1, gunners: 0.35, heavies: 2 };
const DUEL = { wins: 3, down: 5, bomb: 60 };             // 勝ちに必要な回数・復活までの秒数・ボムがたまるダメージ
const stageRule = n => ({
  goal: 6 + n * 2, time: 45, max: Math.min(2 + n, 6),
  spread: Math.min(50 + n * 25, 180) * Math.PI / 180,   // 出現する左右の範囲
  gunners: Math.min(0.15 * n, 0.6), heavies: n % 3 === 0 ? 1 : 0,
});
// ------------------------------------------------------------------

const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = THREE.MathUtils.clamp;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), alpha: true, antialias: true });
renderer.autoClear = false;
renderer.setClearColor(0, 0);
const backScene = new THREE.Scene(), scene = new THREE.Scene(), gunScene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 60);
const gunCam = new THREE.PerspectiveCamera(50, 1, 0.01, 10);
for (const s of [backScene, scene, gunScene]) {
  s.add(new THREE.HemisphereLight(0xffffff, 0x8a8478, 2.2));
  const d = new THREE.DirectionalLight(0xfff2dd, 2.2);
  d.position.set(-3, 5, 2);
  s.add(d);
}
const room = makeRoom();
backScene.add(room);
const field = new InkField(renderer);
backScene.add(field.mesh);
const gun = makeBlaster();
gunScene.add(gun.root);

let G = null;                      // 進行中のゲーム
let mode = 'menu';                 // menu | play | break | pause | over
let resumeMode = 'play';
let ar = false;                    // カメラ＋センサーで開始したか
let meInk, foeInk;                 // 今の試合のインクの色
let clock = 0;                     // 演出用の経過時間

// ---- 視点：センサー or スワイプ ------------------------------------
const look = { yaw: 0, pitch: 0, sensor: false, raw: new THREE.Quaternion(), offset: 0 };
const UP = new THREE.Vector3(0, 1, 0), ZAX = new THREE.Vector3(0, 0, 1);
const qTilt = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);
const eul = new THREE.Euler(), q1 = new THREE.Quaternion(), fwd = new THREE.Vector3();
let needCenter = false;

function onOrient(e) {
  if (e.alpha == null || e.beta == null) return;
  const r = Math.PI / 180;
  const ang = (screen.orientation?.angle ?? window.orientation ?? 0) * r;
  eul.set(e.beta * r, e.alpha * r, -e.gamma * r, 'YXZ');
  look.raw.setFromEuler(eul).multiply(qTilt).multiply(q1.setFromAxisAngle(ZAX, -ang));
  if (!look.sensor) { look.sensor = true; needCenter = true; }
}
function yawOf(q) { fwd.set(0, 0, -1).applyQuaternion(q); return Math.atan2(-fwd.x, -fwd.z); }
function recenter() {
  if (look.sensor) look.offset = -yawOf(look.raw);
  else look.yaw = look.pitch = 0;
}
const qGoal = new THREE.Quaternion();
function updateLook(dt) {
  if (look.sensor) {
    if (needCenter) { recenter(); needCenter = false; }
    qGoal.setFromAxisAngle(UP, look.offset).multiply(look.raw);
    camera.quaternion.slerp(qGoal, 1 - Math.exp(-dt * 35));   // 手ぶれを少しだけならす
  } else {
    const k = 1.8 * dt;
    if (keys.ArrowLeft) look.yaw += k;
    if (keys.ArrowRight) look.yaw -= k;
    if (keys.ArrowUp) look.pitch += k;
    if (keys.ArrowDown) look.pitch -= k;
    look.pitch = clamp(look.pitch, -1.2, 1.2);
    camera.quaternion.setFromEuler(eul.set(look.pitch, look.yaw, 0, 'YXZ'));
  }
  camera.updateMatrixWorld();
}

// ---- 画角とズーム --------------------------------------------------
let zoom = 1, W = 1, H = 1;
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);
  camera.aspect = gunCam.aspect = W / H;
  gunCam.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
function applyZoom() {
  const half = Math.tan(LONG_FOV / 2 * Math.PI / 180) / Math.max(1, W / H);
  camera.fov = 2 * Math.atan(half / zoom) * 180 / Math.PI;
  camera.updateProjectionMatrix();
  if (ar) $('cam').style.transform = `scale(${zoom})`;
}

// ---- 破片・弾道などの演出 -------------------------------------------
const bits = [];
const bitGeo = new THREE.TetrahedronGeometry(0.06);
const bitMats = {};
function burst(pos, color, n, power) {
  if (bits.length > 160) return;
  const mat = bitMats[color] ||= new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(bitGeo, mat);
    m.position.copy(pos);
    const v = new THREE.Vector3().randomDirection().multiplyScalar(rand(0.3, 1) * power);
    scene.add(m);
    bits.push({ m, v, life: rand(0.3, 0.8), size: rand(0.5, 1.5) });
  }
}
const ringGeo = new THREE.RingGeometry(0.82, 1, 40);
const rings = [];
function ring(pos, color, size, life) {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  m.position.copy(pos);
  scene.add(m);
  rings.push({ m, size, life, t: 0 });
}
function updateFx(dt) {
  for (let i = bits.length; i--;) {
    const b = bits[i];
    b.life -= dt; b.v.y -= 5 * dt;
    b.m.position.addScaledVector(b.v, dt);
    b.m.rotation.x += 9 * dt; b.m.rotation.y += 7 * dt;
    b.m.scale.setScalar(b.size * Math.min(1, Math.max(0.01, b.life * 4)));
    if (b.life <= 0) { scene.remove(b.m); bits.splice(i, 1); }
  }
  for (let i = rings.length; i--;) {
    const r = rings[i], k = (r.t += dt) / r.life;
    r.m.quaternion.copy(camera.quaternion);
    r.m.scale.setScalar(r.size * (0.2 + 0.8 * k));
    r.m.material.opacity = Math.max(0, 1 - k);
    if (k >= 1) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); }
  }
}

// ---- インク --------------------------------------------------------
function setInks(pair, swap) {
  [meInk, foeInk] = swap ? [...INKS[pair]].reverse() : INKS[pair];
  document.documentElement.style.setProperty('--hot', meInk);
  document.documentElement.style.setProperty('--foe', foeInk);
  field.colors(meInk, foeInk); gun.paint(meInk); orbMat.color.set(foeInk);
}
const elOf = v => Math.asin(clamp(v.y / v.length(), -1, 1)), yawTo = v => Math.atan2(-v.x, -v.z);
const tell = m => vs?.link.send(m);
function myPaint(yaw, el, r) {      // 自分の色でぬる。ぬった分だけボムがたまる
  const gain = field.splat(yaw, el, r, 0);
  if (G.vs === 'paint') G.out.push([+yaw.toFixed(3), +el.toFixed(3), +r.toFixed(3)]);
  if (mode === 'play') charge(gain / BOMB.area);
}
function charge(x) {
  if (G.bomb >= 1) return;
  G.bomb = Math.min(1, G.bomb + x);
  if (G.bomb >= 1) sfx.charged();
}
const blobs = [], blobGeo = new THREE.SphereGeometry(1, 10, 8), muzzle = new THREE.Vector3(), blobTo = new THREE.Vector3();
function throwInk(dir, r) {         // 飛んでいくインクの玉。着いた所がぬれる
  const m = new THREE.Mesh(blobGeo, bitMats[meInk] ||= new THREE.MeshBasicMaterial({ color: meInk }));
  m.scale.setScalar(r > 0.3 ? 0.3 : 0.075);
  scene.add(m);
  blobs.push({ m, r, dir: dir.clone(), t: 0, len: r > 0.3 ? 0.45 : 0.2 });
}
function updateBlobs(dt) {
  for (let i = blobs.length; i--;) {
    const b = blobs[i], k = Math.min(1, (b.t += dt) / b.len);
    muzzle.set(0.12 * (1 - adsK), -0.14, -0.7).applyQuaternion(camera.quaternion);
    b.m.position.copy(muzzle).lerp(blobTo.copy(b.dir).multiplyScalar(6.5), k);
    b.m.position.y += Math.sin(k * Math.PI) * (b.r > 0.3 ? 0.7 : 0.12);
    if (k < 1) continue;
    scene.remove(b.m); blobs.splice(i, 1);
    if (!G || mode !== 'play' && mode !== 'break') continue;
    if (b.r > 0.3) explode(b);
    else if (G.vs !== 'duel') { myPaint(yawTo(b.dir), elOf(b.dir), b.r * rand(0.85, 1.15)); sfx.splat(); }
  }
}
function throwBomb() {
  if (mode !== 'play' || G.down > 0) return;
  if (G.bomb < 1) return sfx.empty();
  G.bomb = 0; recoil = 1.6;
  throwInk(aim.set(0, 0, -1).applyQuaternion(camera.quaternion), BOMB.size);
  sfx.shot(); $('bomb').blur();
}
function explode(b) {
  const p = blobTo.copy(b.dir).multiplyScalar(5).clone();
  burst(p, meInk, 40, 6); ring(p, meInk, 3, 0.45); sfx.boom(true);
  if (G.vs === 'duel') {            // 爆発したとき画面に人が映っていれば命中
    if (!G.foe.down && finder.fresh().length) { G.mark = 0.3; tell({ t: 'hit', n: BOMB.person }); }
    return;
  }
  const y = yawTo(b.dir), e = elOf(b.dir), keep = G.bomb;
  myPaint(y, e, BOMB.size);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rand(0, 0.5), d = rand(0.4, 0.7); myPaint(y + Math.cos(a) * d / Math.max(0.4, Math.cos(e)), clamp(e + Math.sin(a) * d, -1.2, 1.2), rand(0.12, 0.24)); }
  G.bomb = keep;                    // ボム自体ではたまらない
  const near = o => (o.m || o.model.root).position.angleTo(b.dir) < BOMB.size;
  for (const o of [...G.orbs]) if (near(o)) removeOrb(o);
  if (G.rival && !G.foe.down && near(G.rival)) { G.mark = 0.3; tell({ t: 'hit', n: BOMB.person }); }
  for (const d of [...G.drones]) if (near(d)) { G.mark = 0.3; damage(d, BOMB.dmg); if (mode !== 'play') return; }
}
function dirtyScreen(n) {           // 撃たれると画面にインクが付く
  const box = $('ink');
  while (n-- > 0 && box.childElementCount < 6) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'), z = rand(24, 46);
    s.setAttribute('viewBox', '0 0 100 100'); p.setAttribute('d', blobPath()); s.append(p);
    s.style.cssText = `width:${z}vmin;height:${z}vmin;left:${rand(-5, 75)}%;top:${rand(2, 62)}%`;
    s.onanimationend = () => s.remove();
    box.append(s);
  }
}

// ---- 敵 ------------------------------------------------------------
function polar(out, yaw, el, dist) {
  return out.set(-Math.sin(yaw) * Math.cos(el), Math.sin(el), -Math.cos(yaw) * Math.cos(el)).multiplyScalar(dist);
}
function spawn(kind) {
  const k = KINDS[kind], model = makeDrone(kind, k.size, foeInk);
  const d = {
    ...k, kind, model, max: k.hp, t: rand(0, 9), age: 0, flash: 0,
    yaw: yawOf(camera.quaternion) + rand(-1, 1) * G.rule.spread, el: rand(-0.05, 0.4),
    dist: rand(5.6, 6.8), near: kind === 'heavy' ? 5 : rand(3.4, 5), dir: Math.random() < 0.5 ? -1 : 1,
    cool: k.shoot * rand(0.7, 1.2), spray: rand(1, 2),
  };
  polar(model.root.position, d.yaw, d.el, d.dist);
  model.root.scale.setScalar(0.01);
  scene.add(model.root);
  G.drones.push(d);
  ring(model.root.position, 0xffffff, k.size * 3, 0.5);
  sfx.spawn();
}
function removeDrone(d) {
  scene.remove(d.model.root);
  d.model.dispose();
  G.drones.splice(G.drones.indexOf(d), 1);
}
const orbGeo = new THREE.IcosahedronGeometry(0.13, 1);
const orbMat = new THREE.MeshBasicMaterial({ color: 0xff3d1f });
const orbCore = new THREE.MeshBasicMaterial({ color: 0xfff1a8 });
function shootOrb(d) {
  const m = new THREE.Group();
  m.add(new THREE.Mesh(orbGeo, orbCore));
  const shell = new THREE.Mesh(orbGeo, orbMat);
  shell.scale.setScalar(1.35); shell.material.side = THREE.BackSide;
  m.add(shell);
  m.position.copy(d.model.root.position);
  scene.add(m);
  G.orbs.push({ m, size: 0.24, v: m.position.clone().normalize().multiplyScalar(-(2 + G.stage * 0.12)) });
  sfx.orb();
}
function removeOrb(o) { scene.remove(o.m); G.orbs.splice(G.orbs.indexOf(o), 1); }

function updateEnemies(dt) {
  for (const d of [...G.drones]) {
    d.t += dt; d.age += dt; d.flash = Math.max(0, d.flash - dt * 7);
    d.yaw += d.dir * d.speed * 0.28 * dt * (1 + 0.6 * Math.sin(d.t * 0.7));
    if (Math.random() < dt * 0.15) d.dir *= -1;
    d.dist += (d.near - d.dist) * dt * 0.4;
    const p = d.model.root.position;
    polar(p, d.yaw + Math.sin(d.t * 1.3) * 0.1 * d.speed, d.el + Math.sin(d.t * 1.9) * 0.07, d.dist);
    d.model.root.lookAt(0, 0, 0);
    d.model.root.rotateZ(Math.sin(d.t * 1.3 + 1) * 0.25 * d.dir);
    d.model.root.scale.setScalar(Math.min(1, 0.01 + d.age * 2.5));
    d.model.tick(dt, d.flash, d.shoot ? 1 - d.cool / d.shoot : 0);
    if (G.kind === 'paint' && (d.spray -= dt) <= 0) {          // 敵も自分の色をぬってくる
      d.spray = rand(0.8, 1.4);
      field.splat(yawTo(p) + rand(-0.12, 0.12), elOf(p) + rand(-0.25, 0.1), d.kind === 'heavy' ? 0.36 : 0.23, 1);
      burst(p, foeInk, 2, 1.5);
    }
    if (d.shoot && d.age > 1 && (d.cool -= dt) <= 0) {
      d.cool = Math.max(1.4, d.shoot - G.stage * 0.12) * rand(0.8, 1.2);
      shootOrb(d);
    }
  }
  for (const o of [...G.orbs]) {
    o.m.position.addScaledVector(o.v, dt);
    o.m.rotation.y += dt * 6;
    if (o.m.position.length() < 0.45) { removeOrb(o); hurt(12); if (mode !== 'play') return; }
  }
}
function hurt(n) {
  if (G.down > 0) return;
  G.life = Math.max(0, G.life - n); G.hurt = 1;
  dirtyScreen(n > 10 ? 2 : 1);
  sfx.hurt(); navigator.vibrate?.(120);
  if (G.life > 0) return;
  if (G.vs === 'race') { G.score = Math.max(0, G.score - 300); G.life = 100; say('−300点', 'ライフがなくなった'); }
  else if (G.vs === 'duel' || G.kind === 'paint') knockedOut();
  else finish('ライフがなくなった');
}

// ---- 撃つ・装填 ----------------------------------------------------
const aim = new THREE.Vector3();
let firing = false, ads = false, recoil = 0, flash = 0, adsK = 0;
function setAds(v) { ads = v = v && !!G?.w.zoom; $('ads').setAttribute('aria-pressed', v); }
function setFiring(v) { firing = v; $('fire').classList.toggle('on', v); }
function refill(dt) {
  G.fast = false;
  if (firing && G.ink >= G.w.cost || (G.idle += dt) < 0.3) return;
  look3();
  G.fast = G.vs !== 'duel' && field.teamAt(yawTo(aim), elOf(aim)) === 0;
  G.ink = Math.min(1, G.ink + dt * (G.vs === 'duel' ? REFILL.duel : G.fast ? REFILL.own : REFILL.slow));
}
const look3 = () => aim.set(0, 0, -1).applyQuaternion(camera.quaternion);   // 今ねらっている向き
const dirOf = (yaw, el) => polar(new THREE.Vector3(), yaw, el, 1);

// ブキの種類ごとの動き。毎フレーム呼ばれる
function fireStep(dt) {
  const w = G.w, held = firing && !(G.down > 0);
  if (w.kind === 'charge') {
    const low = G.ink < w.cost;
    if (held) {
      if (low) { if (G.cool <= 0) { sfx.empty(); G.cool = 0.4; } return; }
      if (G.cool > 0) return;
      const was = G.power; G.power = Math.min(1, was + dt / w.full);
      if (was < 1 && G.power === 1) sfx.ready();
    } else if (G.power > 0) { const k = G.power; G.power = 0; if (k > 0.15) snipe(w, k); }
    return;
  }
  if (w.kind === 'roller') return rollStep(w, held);
  G.power = w.spin ? clamp(G.power + (held ? dt : -dt * 2) / w.spin, 0, 1) : 0;
  if (!held || G.cool > 0 || w.spin && G.power < 1) return;
  if (G.ink < w.cost) { sfx.empty(); G.cool = 0.4; return; }
  spend(w); w.kind === 'bucket' ? slosh(w) : shoot(w);
}
function spend(w, k = 1) { G.ink = Math.max(0, G.ink - w.cost * k); G.idle = 0; G.cool = w.gap; G.shots++; recoil = 1; flash = 1; navigator.vibrate?.(12); look3(); }

// dir の先にいる敵を近い順に返す。reach を付けると広い範囲に当たる
function inSight(dir, reach = 0) {
  const list = [];
  for (const x of [...G.drones, ...G.orbs, ...rivalList()]) {
    const c = (x.m || x.model.root).position, t = c.dot(dir);
    if (t > 0 && Math.sqrt(Math.max(0, c.lengthSq() - t * t)) < x.size * 1.15 + reach * t) list.push([t, x]);
  }
  return list.sort((a, b) => a[0] - b[0]).map(e => e[1]);
}
function strike(list, dmg, rival) {
  if (!list.length) return false;
  G.hits++; G.mark = 0.12; sfx.hit();
  for (const x of list) {
    const p = (x.m || x.model.root).position;
    if (x.m) { G.score += 50; burst(p, foeInk, 8, 2); removeOrb(x); continue; }
    burst(p.clone().multiplyScalar(1 - 0.2 / p.length()), meInk, 4, 2);
    if (x === G.rival) { x.flash = 1; tell({ t: 'hit', n: rival }); } else damage(x, dmg);
    if (mode !== 'play') break;     // ステージクリアで敵が片づいた
  }
  return true;
}
function shoot(w) {                 // ブラスター・ガトリング
  w.spin ? sfx.spray() : sfx.shot();
  const j = w.spread * (1 - 0.5 * adsK), d = aim.clone();
  if (G.vs === 'duel') { throwInk(d, w.size); return hitPerson(w); }
  if (w.spin) d.add(muzzle.randomDirection().multiplyScalar(rand(0, j))).normalize();
  if (strike(inSight(d).slice(0, 1), w.dmg, w.rival)) return;
  if (!w.spin) d.add(muzzle.randomDirection().multiplyScalar(rand(0, j))).normalize();
  throwInk(d, w.size);
}
function slosh(w) {                 // バケツ：下から上へ、たてに広がる
  sfx.slosh();
  const y = yawTo(aim), e = elOf(aim);
  for (const [a, b, r] of [[0, 0.05, 1.15], [0.13, -0.12, 0.85], [-0.14, -0.08, 0.9], [0.04, 0.26, 0.75], [-0.03, -0.28, 0.8]])
    throwInk(dirOf(y + a / Math.max(0.4, Math.cos(e)), clamp(e + b, -1.4, 1.4)), w.size * r);
  if (G.vs === 'duel') return hitPerson(w);
  strike(inSight(aim, w.reach), w.dmg, w.rival);
}
function snipe(w, k) {              // ロングショット：ためた分だけ強く、足もとから線にぬる
  spend(w, Math.max(0.4, k)); G.cool = w.gap; recoil = 1 + k;
  sfx.snipe(k);
  const y = yawTo(aim), e = elOf(aim), n = Math.round(2 + 6 * k);
  for (let i = 0; i < n; i++) throwInk(dirOf(y + rand(-0.02, 0.02), Math.max(-1.3, e - i * 0.13)), w.size * (i ? rand(0.85, 1.1) : 1.5));
  if (G.vs === 'duel') return hitPerson(w, k);
  strike(inSight(aim), Math.max(1, Math.round(w.dmg * k)), Math.round(w.rival * k));
}
function rollStep(w, held) {        // ローラー：向きを変えた分だけ、進む向きと直角の帯でぬる
  look3();
  const y = yawTo(aim), e = elOf(aim), R = G.roll;
  if (!held || G.ink < w.cost) {
    if (held && G.cool <= 0) { sfx.empty(); G.cool = 0.4; }
    G.roll = null; return;
  }
  G.idle = 0;
  if (!R) { G.roll = { y, e, px: 1, py: 0 }; if (G.vs !== 'duel') band(w, y, e, 1, 0); G.ink -= w.cost; }
  else {
    const c = Math.max(0.3, Math.cos(e)), dy = Math.atan2(Math.sin(y - R.y), Math.cos(y - R.y)), dx = dy * c, de = e - R.e, d = Math.hypot(dx, de);
    if (d > 0.06) {
      const n = Math.min(12, Math.ceil(d / 0.07));
      R.px = -de / d; R.py = dx / d;
      for (let i = 1; i <= n && G.ink >= w.cost; i++) { if (G.vs !== 'duel') band(w, R.y + dy * i / n, R.e + de * i / n, R.px, R.py); G.ink -= w.cost; }
      R.y = y; R.e = e; gun.drum.rotation.x -= d * 5; sfx.roll();
    }
  }
  G.ink = Math.max(0, G.ink);
  if (G.cool > 0) return;
  if (G.vs === 'duel') {            // すぐ近くの相手だけに当たる
    if (finder.fresh().some(b => b[3] > 0.55)) { G.cool = w.gap; hitPerson(w); }
  } else if (strike(inSight(aim, 0.16), w.dmg, w.rival)) G.cool = w.gap;
}
function band(w, y, e, px, py) {
  for (const o of [-0.21, -0.07, 0.07, 0.21]) myPaint(y + px * o / Math.max(0.3, Math.cos(e)), clamp(e + py * o, -1.4, 1.4), w.size * rand(0.9, 1.1));
}
const rivalList = () => G.rival && !G.foe.down ? [G.rival] : [];
function damage(best, n) {
  best.hp -= n; best.flash = 1;
  if (best.hp > 0) return;
  const p = best.model.root.position, big = best.kind === 'heavy';
  burst(p, meInk, big ? 40 : 16, big ? 5 : 3.2);
  myPaint(yawTo(p), elOf(p), big ? 0.55 : 0.32);         // 落とした場所が自分の色になる
  burst(p, 0x2b3533, big ? 20 : 8, 2.5);
  ring(p, meInk, best.size * 4, 0.4);
  sfx.boom(big);
  G.score += best.pts; G.kills++; G.done++;
  removeDrone(best);
  if (G.done >= G.rule.goal) clearStage();
}

// ---- 進行 ----------------------------------------------------------
let msgTimer;
function say(big, small = '', ms = 1600) {
  const m = $('msg');
  m.textContent = big;
  if (small) { const s = document.createElement('small'); s.textContent = small; m.append(s); }
  m.classList.add('on');
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => m.classList.remove('on'), ms);
}
function clearField() {
  if (!G) return;
  [...G.drones].forEach(removeDrone);
  [...G.orbs].forEach(removeOrb);
  if (G.rival) { scene.remove(G.rival.model.root); G.rival.model.dispose(); G.rival = null; }
}
function show(id) { for (const p of ['menu', 'pause', 'over', 'lobby']) $(p).hidden = p !== id; $('hud').hidden = !!id; }
function freshGame() {
  clearField();
  G = { stage: 0, score: 0, kills: 0, shots: 0, hits: 0, life: 100, w: WEAPONS[weapon], power: 0, roll: null, out: [], ink: 1, idle: 0, bomb: 0, down: 0, kind: 'stage', cool: 0, hurt: 0, mark: 0, drones: [], orbs: [] };
  field.clear(); $('ink').replaceChildren();
  setAds(false); setFiring(false);
  gun.use(weapon); $('ads').hidden = !G.w.zoom; $('arms').hidden = true;
  show(null);
}
function newGame() {                // 一人用
  setInks(Math.floor(Math.random() * INKS.length));
  freshGame();
  if (document.querySelector('[name=solo]:checked').value === 'stage') return nextStage();
  Object.assign(G, { kind: 'paint', stage: 2, done: 0, next: 0.3, heavies: PAINT.heavies, rule: PAINT, time: PAINT.time, wait: 2.6 });
  mode = 'break';
  say('ぬりバトル', `${PAINT.time}秒で敵より広くぬろう。自分の色をねらうとインクが早く回復`, 2900);
}
function finishPaint() {            // 一人用ぬりバトルの結果
  endPlay();
  G.result = field.percent();
  let best = 0; try { best = +localStorage.getItem('arshooter.paint') || 0; } catch {}
  const rec = G.result[0] > best;
  if (rec) try { localStorage.setItem('arshooter.paint', G.result[0]); } catch {}
  showArea('敵');
  $('stat').textContent += `　撃墜${G.kills}機　` + (rec ? '自己ベスト更新！' : `自己ベスト ${best}%`);
  $('again').disabled = false; $('again').textContent = 'もう一度';
  G.result[0] > G.result[1] ? sfx.clear() : sfx.over();
  show('over');
}
function endPlay() { mode = 'over'; setFiring(false); setAds(false); finder.stop(); $('msg').classList.remove('on'); $('bar').hidden = true; $('over').classList.remove('see'); }
function showArea(name) {
  const [a, b] = G.result;
  $('why').textContent = a > b ? 'あなたの勝ち！' : a < b ? 'あなたの負け' : '引き分け';
  $('final').textContent = a + '%';
  $('stat').textContent = `${name} ${b}%`;
  $('bar').hidden = false; splitBar('bar', a, b);
  $('over').classList.add('see');
}
function splitBar(id, a, b) { const [x, y] = $(id).children; x.style.width = a + '%'; y.style.width = b + '%'; }
function nextStage() {
  G.stage++;
  G.rule = stageRule(G.stage);
  G.done = 0; G.time = G.rule.time; G.next = 0.3; G.heavies = G.rule.heavies; G.wait = 2;
  mode = 'break';
  say(`ステージ ${G.stage}`, `${G.rule.time}秒で${G.rule.goal}機を撃ち落とせ` + (G.heavies ? '。大型機が来る！' : G.stage === 1 ? '。赤い弾も撃ち落とせる' : ''), 2300);
}
function clearStage() {
  const bonus = Math.ceil(G.time) * 10;
  G.score += bonus; G.life = Math.min(100, G.life + 30);
  for (const d of G.drones) burst(d.model.root.position, foeInk, 6, 2);
  clearField();
  mode = 'break'; G.wait = 2.4; G.cleared = true;
  sfx.clear();
  say('ステージクリア', `タイムボーナス +${bonus}　ライフ回復`, 2100);
}
function finish(why) {
  endPlay();
  let best = loadBest();
  const rec = G.score > best;
  if (rec) { best = G.score; try { localStorage.setItem('arshooter.best', best); } catch {} }
  $('why').textContent = why;
  $('final').textContent = G.score.toLocaleString();
  $('stat').textContent = `ステージ${G.stage}　撃墜${G.kills}機　${acc()}　` + (rec ? '自己ベスト更新！' : `自己ベスト ${best.toLocaleString()}`);
  sfx.over();
  $('again').disabled = false; $('again').textContent = 'もう一度';
  show('over');
}
function showBest() {
  const paint = document.querySelector('[name=solo]:checked').value === 'paint';
  let b = 0; try { b = +localStorage.getItem(paint ? 'arshooter.paint' : 'arshooter.best') || 0; } catch {}
  $('best').textContent = b ? `自己ベスト ${b.toLocaleString()}${paint ? '%' : ''}` : '';
}
$('pick').onchange = showBest;
const acc = () => G.shots ? `命中率${Math.min(100, Math.round(G.hits / G.shots * 100))}%` : '';

// ---- ブキえらび ----------------------------------------------------
let weapon = 'blaster';
try { const w = localStorage.getItem('arshooter.weapon'); if (Object.hasOwn(WEAPONS, w)) weapon = w; } catch {}
function setWeapon(id) {
  weapon = id;
  try { localStorage.setItem('arshooter.weapon', id); } catch {}
  document.querySelectorAll('.arms').forEach(b => b.textContent = `ブキ：${WEAPONS[id].name}（変える）`);
}
function weaponPhoto(id) {          // 3Dモデルを写して、選ぶ画面の絵にする
  const c = $('gl'), s = Math.min(c.width, c.height), a = 0.4, k = 0.62, cv = document.createElement('canvas');
  const cam = new THREE.OrthographicCamera(-k * c.width / s, k * c.width / s, k * c.height / s, -k * c.height / s, 0.01, 10);
  const mid = { long: -0.3, roller: -0.28, bucket: -0.36 }[id] ?? -0.08;
  const zoomK = { bucket: 2.6, roller: 1.25 }[id] || (id === 'long' ? 0.86 : 1.15);
  cam.zoom = zoomK; cam.updateProjectionMatrix();
  cam.position.set(-3 * Math.cos(a), id === 'bucket' ? 1.6 : 1, mid - 3 * Math.sin(a)); cam.lookAt(0, 0, mid);
  const r = gun.root, keep = [r.position.clone(), r.rotation.clone(), r.visible];
  r.position.set(0, 0, 0); r.rotation.set(0, 0, 0); r.visible = true;
  gun.use(id); gun.level(0.8); gun.hands.visible = gun.flash.visible = false;
  renderer.clear(); renderer.render(gunScene, cam);
  cv.width = cv.height = 208;
  cv.getContext('2d').drawImage(c, (c.width - s) / 2, (c.height - s) / 2, s, s, 0, 0, 208, 208);
  r.position.copy(keep[0]); r.rotation.copy(keep[1]); r.visible = keep[2];
  gun.use(weapon);
  return cv.toDataURL();
}
function openArms() {
  $('rack').innerHTML = Object.entries(WEAPONS).map(([id, w]) => `<button type="button" data-id="${id}" aria-pressed="${id === weapon}"><img alt="" src="${weaponPhoto(id)}"><strong>${w.name}</strong><small>${w.about}</small><div class="m">${METERS.map((m, i) => `<span>${m}<i style="--v:${w.meter[i] * 20}%"></i></span>`).join('')}</div></button>`).join('');
  $('arms').hidden = false; $('arms').scrollTop = 0;
}
document.querySelectorAll('.arms').forEach(b => b.onclick = openArms);
$('rack').onclick = e => { const b = e.target.closest('button'); if (b) { setWeapon(b.dataset.id); $('arms').hidden = true; } };
setWeapon(weapon);
function loadBest() { try { return +localStorage.getItem('arshooter.best') || 0; } catch { return 0; } }
function pause() {
  if (mode !== 'play' && mode !== 'break') return;
  setFiring(false); G.power = 0;
  $('pTitle').textContent = G.vs ? '対戦は続いています' : '一時停止';
  if (G.vs) return show('pause');                 // 対戦は止められない
  resumeMode = mode; mode = 'pause';
  $('msg').classList.remove('on');
  show('pause');
}
function goMenu() {
  endVs();
  clearField(); G = null; mode = 'menu'; ar = false;
  stopCam(); setAds(false);
  removeEventListener('deviceorientation', onOrient);
  look.sensor = false; look.yaw = look.pitch = 0;
  room.visible = true;
  setInks(0); field.clear(); $('ink').replaceChildren();
  for (const [x, y, r, t] of [[0.9, 0.35, 0.5, 0], [0.45, -0.05, 0.36, 0], [0.12, 0.42, 0.26, 0], [-0.75, 0.3, 0.5, 1], [-0.35, 0.02, 0.3, 1], [-0.1, -0.3, 0.34, 0], [-0.55, -0.4, 0.4, 1], [0.5, -0.45, 0.42, 0], [-0.12, 0.2, 0.17, 1]]) field.splat(x, y, r, t);
  showBest();
  show('menu');
}

// ---- 開始（カメラとセンサーの許可） ----------------------------------
function stopCam() {
  const v = $('cam');
  v.srcObject?.getTracks().forEach(t => t.stop());
  v.srcObject = null; v.hidden = true; v.style.transform = '';
}
async function openCam() {
  if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotSupportedError');
  const v = $('cam');
  v.srcObject = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
  v.hidden = false;
  await v.play().catch(() => {});
}
const askLock = () => navigator.wakeLock?.request('screen').catch(() => {});
// カメラとセンサーを使えるようにする。失敗したら理由の文を返す
async function enterAR() {
  if (ar) return '';
  try {
    // iPhoneではセンサーの許可を、タップ直後の最初に求める必要がある
    // 結果にかかわらず登録し、実際に値が届いたらセンサー操作に切り替える
    if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission)
      await DeviceOrientationEvent.requestPermission().catch(() => {});
    await openCam();
    ar = true; room.visible = false;
    addEventListener('deviceorientation', onOrient);
    await new Promise(r => setTimeout(r, 500));
    askLock();
    return '';
  } catch (e) {
    stopCam(); ar = false; room.visible = true;
    return e.name === 'NotAllowedError'
      ? 'カメラを使えませんでした。ブラウザの設定でこのサイトのカメラを許可してください。'
      : 'この環境ではカメラが使えません。';
  }
}
async function startAR() {
  unlockAudio();
  $('note').textContent = '';
  const btns = ['goAR', 'goRoom', 'goVs'].map($);
  btns.forEach(b => b.disabled = true);
  const err = await enterAR();
  btns.forEach(b => b.disabled = false);
  if (err) { $('note').textContent = err + 'カメラなしでも遊べます。'; return; }
  newGame();
  if (!look.sensor) say('スワイプで向きを変えよう', '向きのセンサーが使えません', 3000);
}

// ---- 対戦 ----------------------------------------------------------
// 当たりは撃った側が判定し、ライフと「やられた回数」は撃たれた側が管理する
let vs = null;                     // { kind, link, me, foe }  me/foe: 準備できたか
const finder = new PersonFinder($('cam'));
const VS_NAME = { paint: 'ぬり対決', duel: '撃ち合い', race: 'スコア対決' };
const num = (x, lo, hi) => clamp(Number(x) || 0, lo, hi);  // 相手から届く数字は範囲を確かめる

function lobby(part, note = '', bad = false) {
  for (const p of ['lPick', 'lWait', 'lReady']) $(p).hidden = p !== part;
  $('lnote').textContent = note; $('lnote').classList.toggle('bad', bad);
  if ($('lobby').hidden) show('lobby');
}
function endVs() {
  finder.stop();
  vs?.link.send({ t: 'bye' });
  vs?.link.close();
  vs = null;
}
function openRoom(kind, code) {     // kind があれば部屋を作る側
  endVs();
  const me = vs = { kind, me: false, foe: false };
  const mine = fn => (...a) => { if (vs === me) fn(...a); };
  vs.link = new Link(code, !!kind, {
    open: mine(() => { if (kind) { vs.link.send({ t: 'hello', kind }); toReady(); } }),
    message: mine(onPeer),
    lost: mine(() => foeGone('相手との接続が切れました。')),
    error: mine(t => { vs = null; lobby('lPick', t, true); }),
  });
  if (kind) {
    $('lTitle').textContent = VS_NAME[kind] + 'のへや';
    $('code').textContent = code;
    lobby('lWait', '友だちが入るのを待っています…');
  } else lobby('', `へや ${code} につないでいます…`);
  vs.link.start();
}
function toReady() {
  vs.me = vs.foe = false;
  $('rTitle').textContent = VS_NAME[vs.kind];
  $('rText').textContent = vs.kind === 'duel'
    ? `カメラに映った人をねらって撃とう。先に${DUEL.wins}回たおした方の勝ち。家具のかげに隠れるのもOK。走らず、まわりに人がいない広い場所で遊んでください（映った人はだれでも相手と判定されます）。`
    : vs.kind === 'paint' ? `${PAINT.time}秒間に、部屋を自分の色で広くぬった方の勝ち。相手がねらっている場所にはドローンが飛んでいて、撃つと相手をじゃまできます。`
    : `${RACE.time}秒間に、ドローンを撃って多く点をとった方の勝ち。`;
  $('rdyRoom').hidden = vs.kind === 'duel';
  $('rdyAR').disabled = $('rdyRoom').disabled = false;
  lobby('lReady', 'つながりました！');
}
async function ready(cam) {
  const v = vs;
  if (!v) return;
  unlockAudio();
  $('rdyAR').disabled = $('rdyRoom').disabled = true;
  lobby('lReady', '準備しています…');
  let err = cam ? await enterAR() : '';
  if (!err && v.kind === 'duel') {
    if (vs === v) lobby('lReady', '人を見つけるAIを読みこんでいます…（はじめは約14MB）');
    try { await finder.load(); } catch { err = 'AIを読みこめませんでした。電波のよい所でもう一度ためしてください。'; }
  }
  if (vs !== v) { if (cam && !vs && mode === 'menu') goMenuKeepLobby(); return; }
  if (err) { $('rdyAR').disabled = $('rdyRoom').disabled = false; return lobby('lReady', err, true); }
  setReady();
}
function goMenuKeepLobby() {        // 準備中に相手が抜けたとき、カメラだけ片づける
  const note = $('lnote').textContent, inLobby = !$('lobby').hidden;
  goMenu();
  if (inLobby) lobby('lPick', note, true);
}
function setReady() {
  vs.me = true; vs.link.send({ t: 'ready' });
  if (mode !== 'over') lobby('lReady', '相手の準備を待っています…');
  tryStart();
}
function tryStart() {
  if (!vs.me || !vs.foe || !vs.link.host) return;
  const c = Math.floor(Math.random() * INKS.length);
  vs.link.send({ t: 'start', c }); startVs(c);
}
function startVs(c) {
  vs.me = vs.foe = false;
  setInks(c, !vs.link.host);
  freshGame();
  const rule = vs.kind === 'paint' ? PAINT : RACE;
  Object.assign(G, { vs: vs.kind, kind: vs.kind, foe: { score: 0, life: 100, downs: 0, down: false, final: null }, downs: 0, tick: 0, stage: 2, done: 0, next: 0, heavies: rule.heavies, rule, time: rule.time });
  G.startAt = performance.now() + 3500;
  mode = 'break';
  if (vs.kind === 'duel') { room.visible = false; finder.start(() => ({ W, H, zoom })); say('相手からはなれて！', `先に${DUEL.wins}回たおせば勝ち`, 3200); }
  else if (vs.kind === 'paint') {
    const model = makeDrone('gunner', 0.45, foeInk);
    G.rival = { model, size: 0.45, yaw: Math.PI, el: 0, ty: Math.PI, te: 0, flash: 0 };
    polar(model.root.position, Math.PI, 0, 5); scene.add(model.root);
    say('よーい…', `${PAINT.time}秒で相手より広くぬろう`, 3200);
  } else say('よーい…', `${RACE.time}秒で多く撃ち落とせ`, 3200);
}
function onPeer(m) {
  const F = G?.foe;
  switch (m.t) {
    case 'hello': if (!vs.link.host && VS_NAME[m.kind]) { vs.kind = m.kind; toReady(); } break;
    case 'full': vs.link.close(); vs = null; lobby('lPick', 'このへやは、もう2人います。', true); break;
    case 'bye': vs.link.close(); foeGone('相手がやめました。'); break;
    case 'ready':
      vs.foe = true;
      if (mode === 'over') $('stat').textContent = '相手がもう一度やりたがっています';
      else if (!vs.me && vs.kind) $('lnote').textContent = '相手は準備OKです';
      tryStart(); break;
    case 'start': if (!vs.link.host && vs.me) startVs(Math.floor(num(m.c, 0, INKS.length - 1))); break;
    case 'ink': if (G?.vs === 'paint' && !G.result && Array.isArray(m.l)) for (const s of m.l.slice(0, 80)) if (Array.isArray(s)) field.splat(num(s[0], -99, 99), num(s[1], -1.5, 1.5), num(s[2], 0.02, 0.7), 1); break;
    case 'aim': if (G?.rival) { G.rival.ty = num(m.y, -4, 4); G.rival.te = num(m.e, -1.5, 1.5); } break;
    case 'area': if (G?.vs === 'paint' && !vs.link.host) { G.result = [num(m.b, 0, 100), num(m.a, 0, 100)]; if (mode === 'over') showVs(); } break;
    case 'score': if (F) F.score = num(m.v, 0, 1e6); break;
    case 'final': if (F) { F.score = num(m.v, 0, 1e6); F.final = F.score; if (mode === 'over') showVs(); } break;
    case 'hit':
      if ((G?.vs === 'duel' || G?.vs === 'paint') && mode === 'play' && !(G.down > 0)) { hurt(num(m.n, 1, MAX_HIT)); vs?.link.send({ t: 'life', v: G.life }); }
      break;
    case 'life': if (F) F.life = num(m.v, 0, 100); break;
    case 'down':
      if (!F) break;
      if (G.vs === 'paint') {
        F.down = true; F.life = 0; G.kills++;
        if (mode !== 'play') break;
        const p = G.rival.model.root.position;
        burst(p, meInk, 30, 4); ring(p, meInk, 2, 0.4); sfx.boom(true);
        myPaint(G.rival.yaw, clamp(G.rival.el, -1.2, 1.2), 0.5);
        say('たおした！', `相手は${PAINT_DOWN}秒ぬれない`, 1300);
        break;
      }
      F.downs = num(m.n, 0, DUEL.wins); F.down = true; F.life = 0; G.kills = F.downs;
      if (mode === 'over') showVs();
      else if (F.downs >= DUEL.wins) finishVs();
      else { say('たおした！', '相手はすぐ復活する', 1800); sfx.boom(true); }
      break;
    case 'up': if (F) { F.down = false; F.life = 100; } break;
  }
}
function foeGone(text) {
  $('arms').hidden = true;
  vs = null; finder.stop();
  if (mode === 'play' || mode === 'break') { endPlay(); $('final').textContent = '--'; }
  if (mode === 'over') {
    if (G.vs === 'race' && G.foe.final == null || G.vs === 'paint' && !G.result || $('final').textContent === '--') $('why').textContent = '対戦終了';
    $('stat').textContent = text; $('again').textContent = 'もう一度'; $('again').disabled = true;
    return show('over');
  }
  if (ar) goMenu();
  lobby('lPick', text, true);
}
function knockedOut() {
  const paint = G.kind === 'paint';
  G.power = 0; G.roll = null;
  G.downs++; G.down = paint ? PAINT_DOWN : DUEL.down; setFiring(false); setAds(false);
  tell({ t: 'down', n: G.downs });
  sfx.boom(true); dirtyScreen(4);
  if (paint) return say('やられた！', `${PAINT_DOWN}秒ぬれない`, PAINT_DOWN * 1000 - 300);
  if (G.downs >= DUEL.wins) finishVs();
  else say('やられた！', `${DUEL.down}秒で復活。相手からはなれよう`, DUEL.down * 1000 - 300);
}
function hitPerson(w, k = 1) {      // 撃ち合い：照準の先に人がいるか
  const part = G.foe.down ? null : finder.aimed();
  if (!part) return;
  const n = Math.max(1, Math.round(w[part] * k));
  if (w.kind !== 'roller') G.hits++;
  G.mark = 0.12; charge(n / DUEL.bomb);
  burst(aim.clone().multiplyScalar(3), meInk, part === 'head' ? 8 : 4, 2);
  sfx.hit();
  tell({ t: 'hit', n });
}
function stepVs(dt) {
  const now = performance.now();
  if (mode === 'break') {
    if (now < G.startAt) return;
    mode = 'play'; say('スタート！', '', 700);
  }
  if (G.vs === 'duel') return;
  G.time = Math.max(0, G.rule.time - (now - G.startAt) / 1000);   // 2人の時計がずれないよう実時間で数える
  if (G.vs === 'paint') {
    aim.set(0, 0, -1).applyQuaternion(camera.quaternion);
    if ((G.tick -= dt) <= 0) { G.tick = 0.1; tell({ t: 'aim', y: yawTo(aim), e: elOf(aim) }); }
    const r = G.rival, k = 1 - Math.exp(-dt * 12);             // 相手がねらっている場所へ動かす
    r.yaw += Math.atan2(Math.sin(r.ty - r.yaw), Math.cos(r.ty - r.yaw)) * k; r.el += (r.te - r.el) * k;
    r.flash = Math.max(0, r.flash - dt * 7);
    polar(r.model.root.position, r.yaw, r.el, 5);
    r.model.root.lookAt(0, 0, 0); r.model.root.visible = !G.foe.down;
    r.model.tick(dt, r.flash, 1);
    return;
  }
  if ((G.tick -= dt) <= 0) { G.tick = 0.4; vs.link.send({ t: 'score', v: G.score }); }
}
function finishVs() {
  endPlay();
  if (G.vs === 'paint' && vs.link.host) {   // 届きかけの分を待って、部屋を作った側の集計にそろえる
    const g = G;
    setTimeout(() => { if (G !== g || !vs) return; const [a, b] = G.result = field.percent(); tell({ t: 'area', a, b }); showVs(); }, 700);
  }
  if (G.vs === 'race') vs.link.send({ t: 'final', v: G.score });
  $('again').disabled = false; $('again').textContent = 'もう一度対戦';
  showVs(); sfx.over(); show('over');
}
function showVs() {
  if (G.vs === 'paint') {
    if (G.result) return showArea('相手');
    $('why').textContent = '集計しています…'; $('final').textContent = '--'; $('stat').textContent = '';
    $('over').classList.add('see');
    return;
  }
  const F = G.foe, duel = G.vs === 'duel', a = duel ? F.downs : G.score, b = duel ? G.downs : F.score;
  const wait = !duel && F.final == null;
  $('why').textContent = wait ? '相手の結果を待っています…' : a > b ? 'あなたの勝ち！' : a < b ? 'あなたの負け' : '引き分け';
  $('final').textContent = duel ? `${a} - ${b}` : a.toLocaleString();
  $('stat').textContent = (duel ? '' : `相手 ${b.toLocaleString()}点　`) + acc();
}
$('goVs').hidden = !!window.claude;   // claude.ai の試遊ページでは通信できない
$('goVs').onclick = () => { $('note').textContent = ''; lobby('lPick'); };
$('mkPaint').onclick = () => openRoom('paint', newCode());
$('mkDuel').onclick = () => openRoom('duel', newCode());
$('mkRace').onclick = () => openRoom('race', newCode());
$('joinF').onsubmit = e => {
  e.preventDefault();
  const c = cleanCode($('codeIn').value);
  if (c.length < 6) return lobby('lPick', '6文字のコードを入れてください。', true);
  $('codeIn').blur(); openRoom(null, c);
};
$('share').onclick = async () => {
  const url = `${location.origin}${location.pathname}?room=${vs.link.code}`;
  try {
    if (navigator.share) await navigator.share({ title: 'INKROOM 〜ママに怒られる〜', text: `INKROOMで${VS_NAME[vs.kind]}しよう！`, url });
    else { await navigator.clipboard.writeText(url); $('lnote').textContent = 'リンクをコピーしました。友だちに送ってください。'; }
  } catch (e) { if (e.name !== 'AbortError') $('lnote').textContent = '送れませんでした。上のコードを友だちに伝えてください。'; }
};
$('rdyAR').onclick = () => ready(true);
$('rdyRoom').onclick = () => ready(false);
$('lBack').onclick = () => goMenu();

// ---- 入力 ----------------------------------------------------------
const keys = {};
let drag = null;
function dragStart(e) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; }
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id || look.sensor || mode !== 'play' && mode !== 'break') return;
  const s = 0.0055 / zoom;
  look.yaw += (e.clientX - drag.x) * s; look.pitch += (e.clientY - drag.y) * s;
  drag.x = e.clientX; drag.y = e.clientY;
});
const endPtr = e => { if (drag?.id === e.pointerId) drag = null; if (firePtr === e.pointerId) { firePtr = null; setFiring(false); } };
let firePtr = null;
addEventListener('pointerup', endPtr);
addEventListener('pointercancel', endPtr);
$('gl').addEventListener('pointerdown', dragStart);
$('fire').addEventListener('pointerdown', e => { e.preventDefault(); firePtr = e.pointerId; setFiring(true); if (!drag) dragStart(e); }); // 撃ちながら指をずらして狙える
$('ads').addEventListener('pointerdown', e => { e.preventDefault(); setAds(!ads); });
$('bomb').addEventListener('pointerdown', e => { e.preventDefault(); throwBomb(); });
addEventListener('keydown', e => {
  if (mode !== 'play' && mode !== 'break' || $('hud').hidden) return;
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === 'Space') setFiring(true);
  if (e.code === 'KeyB') throwBomb();
  if (e.code === 'KeyF') setAds(!ads);
  if (e.code === 'Escape') pause();
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') setFiring(false); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; setFiring(false); });
for (const ev of ['contextmenu', 'gesturestart', 'dblclick']) addEventListener(ev, e => e.preventDefault());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  else if (ar) { askLock(); $('cam').play().catch(() => {}); }
});
$('goAR').onclick = startAR;
$('goRoom').onclick = () => { unlockAudio(); $('note').textContent = ''; newGame(); };
$('pauseB').onclick = pause;
$('resume').onclick = () => { unlockAudio(); show(null); if (!G.vs) mode = resumeMode; };
$('center').onclick = recenter;
$('mute').onclick = () => {
  const m = $('mute').getAttribute('aria-pressed') !== 'true';
  setMuted(m); $('mute').setAttribute('aria-pressed', m); $('mute').textContent = m ? '音を出す' : '音を消す';
};
$('quit').onclick = $('home').onclick = goMenu;
$('again').onclick = () => {
  unlockAudio();
  if (!vs) return newGame();
  $('again').disabled = true; $('again').textContent = '相手を待っています…';
  setReady();
};

// ---- 画面表示 ------------------------------------------------------
const arrows = Array.from({ length: 5 }, () => { const a = document.createElement('div'); a.className = 'arr'; $('arrows').append(a); return a; });
const v3 = new THREE.Vector3(), qInv = new THREE.Quaternion();
const put = (id, t) => { const el = $(id); if (el.textContent !== t) el.textContent = t; };
const frames = Array.from({ length: 4 }, () => $('boxes').appendChild(document.createElement('i')));
function drawBoxes(list) {          // 見つけた人を枠でかこむ
  const on = list.length && finder.aimed();
  frames.forEach((f, i) => {
    const b = list[i];
    f.style.display = b ? '' : 'none';
    if (!b) return;
    const [x, y, w, h] = b;
    f.style.cssText = `left:${x * W}px;top:${y * H}px;width:${w * W}px;height:${h * H}px`;
    f.className = on && x < 0.5 && x + w > 0.5 ? 'on' : '';
  });
}
function updateHud() {
  const paint = G.kind === 'paint', pct = paint && field.percent();
  put('scoreL', paint ? 'ぬった広さ' : 'スコア');
  put('score', paint ? pct[0] + '%' : G.score.toLocaleString());
  $('area').hidden = !paint;
  if (paint) splitBar('area', ...pct);
  const duel = G.vs === 'duel';
  put('time', duel ? `${G.foe.downs} - ${G.downs}` : String(Math.ceil(G.time)));
  $('time').classList.toggle('low', !duel && G.time <= 10);
  put('goal', duel ? '相手のライフ' : paint ? (G.vs ? '相手 ' : '敵 ') + pct[1] + '%' : G.vs ? `相手 ${G.foe.score.toLocaleString()}` : `あと${Math.max(0, G.rule.goal - G.done)}機`);
  $('scoreBox').style.visibility = duel ? 'hidden' : ''; $('foe').hidden = !duel;
  if (duel) $('foe').firstElementChild.style.transform = `scaleX(${G.foe.life / 100})`;
  drawBoxes(duel && mode === 'play' ? finder.fresh() : []);
  $('am').style.transform = `scaleX(${G.ink})`;
  $('ammo').classList.toggle('fast', !!G.fast && G.ink < 1);
  $('bomb').style.setProperty('--c', Math.round(G.bomb * 100));
  $('bomb').classList.toggle('full', G.bomb >= 1);
  $('life').querySelector('b').style.transform = `scaleX(${G.life / 100})`;
  $('life').classList.toggle('low', G.life <= 30);
  $('cross').classList.toggle('h', G.mark > 0);
  $('cross').classList.toggle('a', ads);
  $('chg').setAttribute('stroke-dasharray', `${Math.round(G.power * 100)} 100`); $('chg').classList.toggle('full', G.power >= 1);
  // 画面の外にいる敵を矢印で知らせる
  qInv.copy(camera.quaternion).invert();
  let i = 0;
  const ty = Math.tan(camera.fov * Math.PI / 360), tx = ty * camera.aspect;
  for (const x of [...G.orbs, ...G.drones, ...rivalList()]) {
    if (i >= arrows.length) break;
    v3.copy((x.m || x.model.root).position).applyQuaternion(qInv);
    if (v3.z < 0 && Math.abs(v3.x / -v3.z) < tx && Math.abs(v3.y / -v3.z) < ty) continue;
    const a = Math.atan2(-v3.y, v3.x), rx = W / 2 - 34, ry = H * 0.27;
    const el = arrows[i++];
    el.style.display = '';
    el.style.transform = `translate(${Math.cos(a) * rx}px,${Math.sin(a) * ry}px) rotate(${a}rad)`;
  }
  for (; i < arrows.length; i++) arrows[i].style.display = 'none';
}
function updateGun(dt) {
  const kind = G?.w.kind, tool = kind === 'roller' || kind === 'bucket';
  recoil = Math.max(0, recoil - dt * (kind === 'bucket' ? 3 : 9)); flash = Math.max(0, flash - dt * 18);
  adsK += ((ads ? 1 : 0) - adsK) * (1 - Math.exp(-dt * 14));
  zoom = 1 + ((G?.w.zoom || 1) - 1) * adsK;
  const hw = Math.tan(25 * Math.PI / 180) * 0.75 * gunCam.aspect, r = gun.root;
  const rl = G?.down > 0 ? 1 : 0;   // やられている間は銃を下げる
  const sway = calm ? 0 : Math.sin(clock * 1.6) * 0.004;
  r.position.set(
    THREE.MathUtils.lerp(Math.min(0.2, hw * 0.5) * (tool ? 0.35 : 1), 0, adsK),
    THREE.MathUtils.lerp(-0.23, -gun.sightY, adsK) + sway * (1 - adsK) - rl * 0.13,
    -0.62 + recoil * 0.035);
  r.rotation.set(recoil * 0.03 * (1 - adsK * 0.8) - rl * 0.35, THREE.MathUtils.lerp(0.1, 0, adsK), rl * 0.5);
  if (kind === 'bucket') { const s = Math.sin(recoil * Math.PI); r.rotation.x = -s * 0.9; r.position.z -= s * 0.12; r.position.y += s * 0.1; }
  if (kind === 'roller' && firing && !rl) { r.rotation.x = -0.06; r.position.z -= 0.05; }
  if (kind === 'auto') gun.barrels.rotation.z += dt * 26 * (G.power || 0);
  gun.level(G ? G.ink : 1);
  gun.flash.visible = flash > 0.05 && !tool;
  if (gun.flash.visible) { gun.flash.scale.setScalar(0.6 + flash * 0.7); gun.flash.rotation.z = clock * 40; }
}

// ---- タイトル画面で飛んでいるドローン --------------------------------
const demo = ['gunner', 'scout', 'scout'].map((k, i) => {
  const m = makeDrone(k, KINDS[k].size, INKS[0][1]); scene.add(m.root); return { m, i };
});
function updateDemo(dt) {
  const on = mode === 'menu', wide = W > H;
  for (const { m, i } of demo) {
    m.root.visible = on;
    if (!on) continue;
    const t = clock * (calm ? 0 : 1) + i * 2;
    m.root.position.set([0.1, -0.9, 1][i] * (wide ? 2 : 0.75) + Math.sin(t * 0.8) * 0.15, [0.35, 0.05, -0.15][i] + Math.sin(t * 1.3) * 0.12, [-3.2, -4.4, -4][i]);
    m.root.lookAt(0, 0, 0); m.root.rotateZ(Math.sin(t) * 0.15);
    m.tick(dt, 0, 0.5);
  }
}

// ---- 毎フレーム ----------------------------------------------------
function step(dt) {
  if (G.vs) stepVs(dt);
  else if (G.wait > 0 && mode === 'break' && (G.wait -= dt) <= 0) {
    if (G.cleared) { G.cleared = false; nextStage(); } else mode = 'play';
  }
  G.cool -= dt; G.mark -= dt; G.hurt = Math.max(0, G.hurt - dt * 2);
  if (mode === 'play' && G.down > 0 && (G.down -= dt) <= 0) { G.down = 0; G.life = 100; G.ink = 1; tell({ t: 'up' }); say('復活！', '', 700); }
  refill(dt);
  if (mode !== 'play') return;
  if (!G.vs) G.time = Math.max(0, G.time - dt);
  if (G.vs !== 'duel' && G.vs !== 'paint' && (G.next -= dt) <= 0 && G.drones.length < G.rule.max) {
    const heavy = G.heavies > 0 && (G.rule.goal === Infinity ? G.time < (G.heavies > 1 ? 60 : 25) : G.done >= G.rule.goal / 3);
    if (heavy) G.heavies--;
    spawn(heavy ? 'heavy' : Math.random() < G.rule.gunners ? 'gunner' : 'scout');
    G.next = G.kind === 'paint' ? rand(1, 2) : rand(0.5, 1.3);
  }
  updateEnemies(dt);
  if (mode !== 'play') return;
  fireStep(dt);
  if (G.out.length) tell({ t: 'ink', l: G.out.splice(0) });
  if (mode === 'play' && G.vs !== 'duel' && G.time <= 0) G.vs ? finishVs() : G.kind === 'paint' ? finishPaint() : finish('時間切れ');
}
let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  if (mode !== 'pause') {
    clock += dt;
    updateLook(dt);
    if (mode === 'play' || mode === 'break') step(dt);
    updateFx(dt); updateBlobs(dt); updateDemo(dt); updateGun(dt); applyZoom();
  } else updateLook(dt);
  if (G) updateHud();
  $('hurt').style.opacity = G && mode !== 'over' ? Math.max(G.hurt * 0.75, G.down > 0 ? 0.6 : 0) : 0;
  gun.root.visible = mode !== 'over' && mode !== 'menu';
  field.flush();
  field.mesh.visible = G?.vs !== 'duel';
  renderer.clear();
  renderer.render(backScene, camera);
  renderer.clearDepth();
  renderer.render(scene, camera);
  renderer.clearDepth();
  renderer.render(gunScene, gunCam);
});
goMenu();
// ?debug を付けて開いたときだけ、動作確認用に中身を見せる
if (new URLSearchParams(location.search).has('debug')) window.debugGame = { get G() { return G; }, get mode() { return mode; }, look, camera, yawOf, finder, field, get vs() { return vs; } };

{ // 招待リンクから来たとき
  const c = cleanCode(new URLSearchParams(location.search).get('room'));
  if (c.length === 6) { history.replaceState(null, '', location.pathname); openRoom(null, c); }
}

// ---- アプリとして使う（PWA） ----------------------------------------
if (!window.claude) {
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  let ask = null;
  $('install').hidden = app || !ios;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('install').hidden = false; });
  addEventListener('appinstalled', () => { ask = null; $('install').hidden = true; });
  $('install').onclick = () => {
    if (ask) { ask.prompt(); ask = null; $('install').hidden = true; }
    else $('note').textContent = 'ブラウザの共有ボタン（□に↑）を押して、「ホーム画面に追加」をえらんでください。';
  };
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    let done = false;
    // 新しい版が届いたら、タイトル画面にいるときだけ読みこみ直す
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (had && !done && mode === 'menu' && !vs && !$('menu').hidden && !$('goAR').disabled) { done = true; location.reload(); }
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
      const check = () => { if (!document.hidden) r.update().catch(() => {}); };   // 起動時と、アプリに戻ったときに確かめる
      check(); document.addEventListener('visibilitychange', check);
    }).catch(() => {});
  }
}
