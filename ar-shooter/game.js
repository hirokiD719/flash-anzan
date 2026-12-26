// INKROOM の入口。毎フレームの流れ・入力・ゲーム中の画面表示
import * as fx from './fx.js';
import * as podium from './podium.js';
import * as THREE from './vendor/three.module.min.js';
import { S, $, show, live, calm, hush } from './state.js';
import { camera, gunCam, gun, field, look, look3, keys, updateLook, recenter, yawOf, V, applyZoom, updateFx, draw, askLock, renderer } from './view.js';
import { finder, setAds, setFiring, setDive, throwBomb, updateBlobs, hiddenBox, coverAt } from './fight.js';
import { step, splitBar, cleaned, teamOf, startSolo } from './rules.js';
import { updateMama, mamaDir } from './mama.js';
import { startSpecial } from './special.js';
import * as D from './dungeon.js';
import { drawMates } from './squad.js';
import * as M2 from './match.js';
import { COOP, SPECIALS } from './config.js';
import { goMenu, initMenu, updateFit, invited, startPlain } from './menu.js';
import * as home from './home.js';
import * as mini from './mini.js';
import './gacha.js';
import './share.js';
import { ready, setReady, share, begin } from './party.js';
import { cleanCode } from './net.js';
import './transfer.js';
import { sfx, unlockAudio, setMuted, setEar } from './sound.js';
import { followBgm } from './bgm.js';
import { pollPad } from './pad.js';
// 音の聞こえる向き：画面の右にあるものは右から。遠いほど小さい
const heard = camera.position.clone(); setEar(p => { const d = heard.copy(p).length(); heard.applyMatrix4(camera.matrixWorldInverse); return { pan: d ? Math.max(-0.85, Math.min(0.85, heard.x / d)) : 0, near: Math.max(0.55, Math.min(1, 1.2 - d / 14)) }; });

// ---- 入力 ----------------------------------------------------------
let drag = null, firePtr = null, divePtr = null;
const dragStart = e => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id || !live()) return;
  if (look.sensor) { if (S.story) look.offset += (e.clientX - drag.x) * 0.006; drag.x = e.clientX; drag.y = e.clientY; return; }      // ストーリーでは、指でも向きを変えられる
  const s = 0.0055 / V.zoom * (S.G.dive ? 1.5 : 1);     // もぐると速く動ける
  look.yaw += (e.clientX - drag.x) * s; look.pitch += (e.clientY - drag.y) * s;
  drag.x = e.clientX; drag.y = e.clientY;
});
const endPtr = e => { if (drag?.id === e.pointerId) drag = null; if (firePtr === e.pointerId) { firePtr = null; setFiring(false); } if (divePtr === e.pointerId) { divePtr = null; setDive(false); } };
addEventListener('pointerup', endPtr);
addEventListener('pointercancel', endPtr);
$('gl').addEventListener('pointerdown', dragStart);
$('fire').addEventListener('pointerdown', e => { e.preventDefault(); firePtr = e.pointerId; setFiring(true); if (!drag) dragStart(e); }); // 撃ちながら指をずらして狙える
$('diveB').addEventListener('pointerdown', e => { e.preventDefault(); if (S.story?.walking()) return setDive(!S.diving); divePtr = e.pointerId; setDive(true); if (!drag) dragStart(e); });
$('ads').addEventListener('pointerdown', e => { e.preventDefault(); setAds(!S.ads); });
$('bomb').addEventListener('pointerdown', e => { e.preventDefault(); throwBomb(); });
$('spB').addEventListener('pointerdown', e => { e.preventDefault(); startSpecial(); });
addEventListener('keydown', e => {
  if (!live() || $('hud').hidden) return;
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  keys[e.code] = true; if (S.story?.key(e)) return;
  if (e.repeat) return;
  if (e.code === 'Space') setFiring(true);
  if (e.code === 'KeyB' && !$('bomb').hidden) throwBomb();
  if (e.code === 'KeyC') setDive(true);
  if (e.code === 'KeyV') startSpecial();
  if (e.code === 'KeyF') setAds(!S.ads);
  if (e.code === 'Escape') pause();
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') setFiring(false); if (e.code === 'KeyC') setDive(false); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; setFiring(false); setDive(false); });
for (const ev of ['contextmenu', 'gesturestart', 'dblclick']) addEventListener(ev, e => e.preventDefault());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  else if (S.ar) { askLock(); $('cam').play().catch(() => {}); }
});
function pause() {
  if (!live()) return;
  setFiring(false); setDive(false); S.G.power = 0;
  $('pTitle').textContent = S.G.net ? S.G.run ? '冒険は続いています' : '対戦は続いています' : '一時停止';
  $('pPerks').replaceChildren(...(S.G.run ? D.perkList() : [])); $('pNote').hidden = !S.G.run; $('pNote').textContent = S.G.net ? 'やめても、ここまでのコインは貯金できます。部屋を作った人がやめると、全員の冒険が終わります。' : S.story ? 'やめても、つづきから遊べます。' : 'やめても、この部屋の最初から続けられます。';
  if (S.G.net) return show('pause');               // 対戦は止められない
  S.back = S.mode; S.mode = 'pause'; hush();
  show('pause');
}
$('pauseB').onclick = pause;
$('resume').onclick = () => { unlockAudio(); show(null); if (S.mode === 'pause') S.mode = S.back; };
$('center').onclick = recenter;
$('mute').onclick = $('muteMe').onclick = () => {
  const m = $('mute').getAttribute('aria-pressed') !== 'true';
  setMuted(m); for (const b of [$('mute'), $('muteMe')]) { b.setAttribute('aria-pressed', m); b.textContent = m ? '音を出す' : '音を消す'; }
};
$('quit').onclick = $('home').onclick = $('lBack').onclick = () => { sfx.tap(); D.cashOut(); goMenu(); };
$('again').onclick = () => {
  unlockAudio();
  if (!S.G.net) return startSolo(S.G.kind);
  $('again').disabled = true; $('again').textContent = '全員の準備を待っています…';
  setReady();
};
$('rdyAR').onclick = () => ready(true);
$('startB').onclick = begin;
$('share').onclick = share;

// ---- 画面表示 ------------------------------------------------------
const arrows = Array.from({ length: 6 }, () => { const a = document.createElement('div'); a.className = 'arr'; $('arrows').append(a); return a; });
const v3 = new THREE.Vector3(), qInv = new THREE.Quaternion();
const put = (id, t) => { const el = $(id); if (el.textContent !== t) el.textContent = t; };
const frames = Array.from({ length: 4 }, () => $('boxes').appendChild(document.createElement('i')));
function drawBoxes(list) {          // 見つけた人を枠でかこむ
  const on = list.length && !coverAt(look3()) && finder.aimed();
  frames.forEach((f, i) => {
    const b = list[i];
    f.style.display = b ? '' : 'none';
    if (!b) return;
    const [x, y, w, h] = b;
    f.style.cssText = `left:${x * V.W}px;top:${y * V.H}px;width:${w * V.W}px;height:${h * V.H}px`;
    f.className = on && x < 0.5 && x + w > 0.5 ? 'on' : '';
  });
}
function meters(G, foes) {          // 画面上の数字: [左の見出し, 左, 真ん中, 真ん中の下, 横棒(0〜1)]
  const time = String(Math.ceil(G.time)), core = G.drones.find(d => d.kind === 'core'), hp = core ? core.hp / core.max : null;
  switch (G.kind) {
    case 'dungeon': return D.meters();
    case 'zone': case 'cart': return M2.meters();
    case 'paint': { const p = field.percent(), top = foes.sort((a, b) => p[teamOf(b.pid)] - p[teamOf(a.pid)])[0]; return ['ぬった広さ', p[0] + '%', time, top ? `${top.name} ${p[teamOf(top.pid)]}%` : `敵 ${p[1]}%`]; }
    case 'stage': return ['スコア', G.score.toLocaleString(), time, `あと${Math.max(0, G.rule.goal - G.done)}機`];
    case 'boss': return ['ポッド', String(G.drones.filter(d => d.kind === 'pod').length), time, core?.armor === false ? 'コアをねらえ！' : 'ポッドをこわせ', hp];
    case 'clean': return ['きれい度', cleaned() + '%', time, 'ママが帰るまで'];
    case 'duel': return ['', '', `${foes[0]?.downs || 0} - ${G.downs}`, '相手のライフ', (foes[0]?.life ?? 0) / 100];
    case 'race': { const top = foes.sort((a, b) => b.score - a.score)[0]; return ['スコア', G.score.toLocaleString(), time, top ? `${top.name} ${top.score.toLocaleString()}` : '']; }
    case 'coop': { const left = S.vs?.me === 0 ? G.rule.goal === Infinity ? -1 : G.rule.goal - G.done : G.left; return ['敵のインク', `${field.percent()[1]}%`, G.wave > COOP.waves ? 'ボス' : `第${G.wave}波`, left < 0 ? (core?.armor === false ? 'コアをねらえ！' : 'ポッドをこわせ') : `あと${left}機`, hp]; }
  }
}
function updateHud() {
  const G = S.G, foes = [...G.foes.values()], duel = G.kind === 'duel', [a, b, c, d, bar = null] = meters(G, foes);
  drawMates(); M2.hud();
  put('scoreL', a); put('score', b); put('time', c); put('goal', d);
  $('scoreBox').style.visibility = duel ? 'hidden' : '';
  $('time').classList.toggle('low', !duel && G.kind !== 'coop' && !G.run && G.time <= 10);
  $('area').hidden = G.kind !== 'paint';
  if (G.kind === 'paint') splitBar('area', field.percent());
  $('foe').hidden = bar === null;
  if (bar !== null) $('foe').firstElementChild.style.transform = `scaleX(${Math.max(0, bar)})`;
  const sees = S.mode === 'play' && duel ? finder.fresh() : [];
  drawBoxes(foes[0]?.down ? [] : sees.filter(x => !hiddenBox(x)));
  // ママ・アイテム・かくれているかの知らせ
  const m = G.mama?.state, buff = G.buff.mega > 0 ? `ビッグインク ${Math.ceil(G.buff.mega)}` : G.buff.tank > 0 ? `使いほうだい ${Math.ceil(G.buff.tank)}` : '';
  const guard = !G.w.guard ? '' : G.broke > 0 ? `修理中 ${Math.ceil(G.broke)}` : S.ads ? `ガード ${Math.ceil(G.guard)}` : '';
  const tip = m === 'look' ? '見てる！ 撃っちゃダメ' : m === 'warn' ? 'ママが来る！' : S.mode === 'play' && duel && !(G.down > 0) ? G.w.guard && (S.ads || G.broke > 0) ? guard : ['', 'かくれている', '見つかっている！'][G.seen] : buff || guard;
  const dt = G.run && D.tip();
  put('tip', dt ? dt[0] : tip); $('tip').className = 'chip' + (m === 'look' || m === 'warn' || duel && G.seen === 2 || dt && dt[1] ? ' warn' : ''); $('tip').hidden = !(dt ? dt[0] || tip : tip); if (dt && !dt[0]) put('tip', tip);
  $('am').style.transform = `scaleX(${G.ink})`;
  $('ammo').classList.toggle('fast', !!G.fast && G.ink < 1 || G.buff.tank > 0);
  $('bomb').style.setProperty('--c', Math.round(G.bomb * 100));
  $('bomb').classList.toggle('full', G.bomb >= 1);
  $('spB').style.setProperty('--c', Math.round((G.special ? 1 - G.special.t / SPECIALS[G.special.id].time : G.sp) * 100));
  $('spB').classList.toggle('full', G.sp >= 1);
  $('diveB').classList.toggle('can', G.own && !(G.down > 0) && !(G.stun > 0));
  $('life').hidden = G.kind === 'clean';
  $('life').querySelector('b').style.transform = `scaleX(${G.life / G.max})`; put('lifeN', G.run ? `ライフ ${Math.ceil(G.life)}` : 'ライフ');
  $('life').classList.toggle('low', G.life <= 30);
  $('cross').classList.toggle('h', G.mark > 0);
  $('cross').classList.toggle('a', S.ads);
  $('chg').setAttribute('stroke-dasharray', `${Math.round(G.power * 100)} 100`); $('chg').classList.toggle('full', G.power >= 1);
  // 画面の外にあるものを矢印で知らせる
  qInv.copy(camera.quaternion).invert();
  let i = 0;
  const ty = Math.tan(camera.fov * Math.PI / 360), tx = ty * camera.aspect, mp = mamaDir();
  for (const [p, col] of [...(mp ? [[mp, '#fff']] : []), ...(G.item ? [[G.item.p, '#ffd400']] : []), ...G.orbs.map(o => [o.p]), ...G.drones.filter(x => !(x.fade < 0.5)).map(x => [x.p]), ...(M2.on() && S.mode !== 'judge' ? [[M2.point(), '#fff']] : []), ...(S.story ? S.story.points() : []), ...(G.run ? D.choices().map(o => [o.p, '#fff']) : []), ...foes.filter(f => f.model && !f.down && !f.dive).map(f => [f.p, f.ink])]) {
    if (i >= arrows.length) break;
    v3.copy(p).applyQuaternion(qInv);
    if (v3.z < 0 && Math.abs(v3.x / -v3.z) < tx && Math.abs(v3.y / -v3.z) < ty * (p === mp ? 2 : 1)) continue;
    const a = Math.atan2(-v3.y, v3.x), rx = V.W / 2 - 34, ry = V.H * 0.27;
    const el = arrows[i++];
    el.style.display = ''; el.style.borderLeftColor = col || 'var(--foe)';
    el.style.transform = `translate(${Math.cos(a) * rx}px,${Math.sin(a) * ry}px) rotate(${a}rad)`;
  }
  for (; i < arrows.length; i++) arrows[i].style.display = 'none';
}
function updateGun(dt) {
  const G = S.G, kind = G?.w.kind, tool = kind === 'roller' || kind === 'bucket' || kind === 'vacuum', L = THREE.MathUtils.lerp;
  S.recoil = Math.max(0, S.recoil - dt * (kind === 'bucket' ? 3 : 9)); S.flash = Math.max(0, S.flash - dt * 18);
  S.adsK += ((S.ads ? 1 : 0) - S.adsK) * (1 - Math.exp(-dt * 14));
  V.zoom = 1 + ((G?.w.zoom || 1) - 1) * S.adsK;
  const hw = Math.tan(25 * Math.PI / 180) * 0.75 * gunCam.aspect, r = gun.root, recoil = S.recoil;
  const rl = G?.down > 0 || G?.stun > 0 ? 1 : G?.dive ? 2.2 : 0;   // やられている間と怒られている間は銃を下げる
  const sway = calm ? 0 : Math.sin(S.clock * 1.6) * 0.004;
  r.position.set(
    L(Math.min(0.2, hw * 0.5) * (tool ? 0.35 : 1), 0, S.adsK),
    L(-0.23, -gun.sightY, S.adsK) + sway * (1 - S.adsK) - rl * 0.13,
    -0.62 + recoil * 0.035);
  r.rotation.set(recoil * 0.03 * (1 - S.adsK * 0.8) - rl * 0.35, L(0.1, 0, S.adsK), rl * 0.5);
  if (G?.w.guard) { r.position.set(L(Math.min(0.2, hw * 0.5), 0.03, S.adsK), L(-0.23, -0.16, S.adsK) + sway - rl * 0.13, -0.62 + recoil * 0.035); r.rotation.y = L(0.1, 0, S.adsK); gun.open(S.adsK); }
  if (kind === 'vacuum' && (S.firing || S.auto) && !rl) { r.position.x += (Math.random() - 0.5) * 0.006; r.position.y += (Math.random() - 0.5) * 0.006; }
  if (kind === 'bucket') { const s = Math.sin(recoil * Math.PI); r.rotation.x = -s * 0.9; r.position.z -= s * 0.12; r.position.y += s * 0.1; }
  if (kind === 'roller' && (S.firing || S.auto) && !rl) { r.rotation.x = -0.06; r.position.z -= 0.05; }
  if (kind === 'auto') gun.barrels.rotation.z += dt * 26 * (G.power || 0);
  if (document.body.classList.contains('roll')) r.position.y -= 3;      // エンドロールの間は、しまう
  gun.sight(S.adsK); gun.level(G ? G.ink : 1);
  gun.flash.visible = S.flash > 0.05 && !tool;
  if (gun.flash.visible) { gun.flash.scale.setScalar(0.6 + S.flash * 0.7); gun.flash.rotation.z = S.clock * 40; }
  r.visible = live() || S.mode === 'pause';
}

// ---- 毎フレーム ----------------------------------------------------
let last = performance.now();
function frame(now) {
  const real = Math.min(0.05, Math.max(0, (now - last) / 1000)), dt = fx.pace(real); last = now;
  pollPad(real); updateLook(real);
  if (S.mode !== 'pause') {
    S.clock += dt;
    if (live()) step(dt); if (live() || S.mode === 'talk') S.story?.frame(dt);
    if (S.G && (S.mode === 'play' || S.mode === 'judge')) updateMama(dt);
    updateFx(dt); updateBlobs(dt); updateFit(dt); updateGun(dt); applyZoom();
  }
  followBgm();
  const G = S.G;
  if (G && S.mode !== 'over') updateHud();
  $('sea').classList.toggle('on', !!G?.dive && live());
  $('hurt').style.opacity = G && S.mode !== 'over' ? Math.max(G.hurt * 0.75, G.down > 0 ? 0.6 : 0) : 0;
  fx.tick(real, dt); podium.update(real);
  if (mini.on()) mini.render(real);
  else podium.active() && S.mode === 'over' ? podium.render() : home.on() ? home.render(real) : draw();
}
if (location.hash === '#menu') { $('title').hidden = true; history.replaceState(null, '', location.pathname + location.search); }   // 説明書からもどったとき
initMenu();
gun.root.visible = false;
renderer.setAnimationLoop(frame);
const query = new URLSearchParams(location.search);
// ?debug を付けて開いたときだけ、動作確認用に中身を見せる
if (query.has('debug')) Promise.all(['story', 'world', 'fight', 'rules', 'mama', 'progress', 'view', 'dungeon', 'bgm', 'auto', 'fx', 'podium'].map(f => import(`./${f}.js`))).then(([St, W, F, R, M, P, view, D, B, A, X, Pod]) => {
  // 試験用に、カメラなしで始めるボタンを出す
  for (const [id, box, f] of [['goRoom', 'sheet', startPlain], ['rdyRoom', 'lobby', () => ready(false)]]) { const b = document.createElement('button'); b.id = id; b.type = 'button'; b.style.cssText = 'position:absolute;right:0;top:0;width:12px;height:12px;max-width:none;opacity:.3;padding:0'; b.onclick = f; $(box).append(b); }
  window.debugGame = { St, W, get G() { return S.G; }, get mode() { return S.mode; }, get vs() { return S.vs; }, look, camera, yawOf, finder, field, F, R, M, P, view, D, S, B, M2, X, Pod };
});
{ // 招待リンクから来たとき
  const c = cleanCode(query.get('room'));
  if (c.length === 6) { history.replaceState(null, '', location.pathname); invited(c); }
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
    else $('cNote').textContent = 'ブラウザの共有ボタン（□に↑）を押して、「ホーム画面に追加」をえらんでください。';
  };
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    let done = false;
    // 新しい版が届いたら、モード選択にいるときだけ読みこみ直す
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (had && !done && S.mode === 'menu' && !S.vs && (!$('menu').hidden || !$('title').hidden) && ['mypage', 'days', 'gacha', 'arms', 'ups', 'dex', 'conf', 'move', 'joy'].every(id => $(id).hidden)) { done = true; location.reload(); }
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
      const check = () => { if (!document.hidden) r.update().catch(() => {}); };   // 起動時と、アプリに戻ったときに確かめる
      check(); document.addEventListener('visibilitychange', check);
    }).catch(() => {});
  }
}
