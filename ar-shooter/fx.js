// 派手な演出。決着・ボスの登場と爆発・カウントダウン・連続撃破・紙ふぶき・インクの幕など。
// 遊びの結果には関わらない。動きをひかえる設定（calm）では、ゆれ・光・スローを使わない。
import * as THREE from './vendor/three.module.min.js';
import { S, $, rand, clamp, pick, calm, live } from './state.js';
import { camera, field, V, burst, ring, yawTo, elOf } from './view.js';
import { blobPath } from './ink.js';
import { sfx } from './sound.js';

const cv = $('fx'), c = cv.getContext('2d'), FONT = 'Head,Pop,sans-serif', PARTY = ['#ff7a1a', '#5ab4ff', '#c4f52a', '#ff7fb8', '#ffd400', '#ffffff'];
const bits = [], pops = [], coins = [], dying = [], v3 = new THREE.Vector3();
let drain = null, lines = null, quake = 0, slow = { k: 1, t: 0 }, out = null, combo = { n: 0, t: 0 }, clean = true;
const later = new Set(), wait = (ms, f) => { const id = setTimeout(() => { later.delete(id); f(); }, ms); later.add(id); return id; };
export const soon = wait;

// 前の試合の演出を全部消す
export function reset() {
  for (const id of later) clearTimeout(id); later.clear();
  for (const d of dying.splice(0)) { d.m.root.removeFromParent(); d.m.dispose(); }
  bits.length = pops.length = coins.length = 0; lines = null; quake = 0; slow.t = 0; out = null; combo.n = 0; lastSec = 0;
  document.body.classList.remove('outro'); for (const id of ['ban', 'warn', 'cut', 'cnt', 'flash']) $(id).className = '';
}
const play = (el, cls) => { el.className = ''; void el.offsetWidth; el.className = cls; };       // 動きを最初からやり直す

// ---- 画面全体 ----------------------------------------------------------
export const shake = n => { if (!calm) quake = Math.max(quake, n); };
export function flash(color = '#ffffff', soft) { if (calm) return; $('flash').style.background = color; play($('flash'), soft ? 'soft' : 'on'); }
export function slowly(k, sec) { if (!calm) slow = { k, t: sec }; }
// インクの幕。画面をおおった色が、上から下へ流れ落ちて次の画面が見える
export function curtain(color = S.inks[0], sec = 0.85) { drain = { color, t: 0, sec: calm ? 0.25 : sec, seed: rand(0, 99) }; }
export function rush(color = '#ffffff', sec = 0.8) { if (!calm) lines = { color, t: sec, sec }; }       // 集中線

export function confetti(n = 120, from = 'top') {
  if (calm) n = Math.min(n, 24);
  for (let i = 0; i < n && bits.length < 320; i++) {
    const side = i % 2 ? 1 : -1, w = V.W, h = V.H, up = from === 'sides';
    bits.push({ x: up ? (side < 0 ? -10 : w + 10) : rand(0, w), y: up ? h * rand(0.55, 0.75) : rand(-h * 0.5, -10), vx: up ? -side * rand(0.25, 1.1) * w : rand(-40, 40), vy: up ? -rand(0.6, 1.5) * h : rand(60, 200), r: rand(0, 6), vr: rand(-9, 9), s: rand(6, 13), f: rand(0, 6), c: pick(PARTY), life: rand(2.4, 4.4), blob: Math.random() < 0.25 });
  }
}
// 画面の中の点(0〜1)から飛びちる
export function sparks(x, y, color, n = 26, power = 1) {
  for (let i = 0; i < n && bits.length < 320; i++) { const a = rand(0, 6.283), v = rand(0.2, 1) * V.H * 0.7 * power; bits.push({ x: x * V.W, y: y * V.H, vx: Math.cos(a) * v, vy: Math.sin(a) * v - V.H * 0.2, r: a, vr: rand(-9, 9), s: rand(5, 14), f: 0, c: i % 4 ? color : '#ffffff', life: rand(0.5, 1.1), blob: true }); }
}

// ---- 文字 --------------------------------------------------------------
// kind: go | clear | win | lose | ko
export function banner(text, sub = '', kind = 'clear', ms = 1500, color = S.inks[0]) {
  const b = $('ban'), t = b.querySelector('strong'); b.querySelector('path').setAttribute('d', blobPath()); b.style.setProperty('--c', color);
  t.style.setProperty('--n', Math.max(4, [...text].length)); t.setAttribute('aria-label', text);
  t.replaceChildren(...[...text].map((x, i) => { const e = document.createElement('b'); e.textContent = x; e.style.setProperty('--i', i); e.setAttribute('aria-hidden', 'true'); return e; }));
  b.querySelector('small').textContent = sub; play(b, 'on ' + kind); clearTimeout(banner.t); banner.t = wait(ms, () => b.classList.add('off'));
}
let lastSec = 0;
export function count(n) { const e = $('cnt'); e.textContent = n; play(e, 'on'); sfx.count(); }
// 残り時間。30秒と、最後の10秒
export function clock(sec) {
  if (sec === lastSec) return; const was = lastSec; lastSec = sec; if (was <= sec) return;
  if (sec === 30) { banner('のこり30秒！', '', 'go', 900); sfx.charged(); }
  if (sec <= 10 && sec > 0) { const e = $('cnt'); e.textContent = sec; play(e, 'low'); sfx.tick(); if (sec <= 3) sfx.count(); }
}
export function start() { banner('スタート！', '', 'go', 650); sfx.go(); }

// ---- 撃破・コイン ------------------------------------------------------
export function kill(p, pts) {
  combo.n = combo.t > 0 ? combo.n + 1 : 1; combo.t = 2.6;
  if (pts) pops.push({ p: p.clone(), text: '+' + pts, t: 0, size: 22, c: '#ffffff' });
  if (combo.n > 1) { const n = combo.n; for (let i = pops.length; i--;) if (pops[i].combo) pops.splice(i, 1); pops.push({ x: 0.5, y: 0.36, text: `${n}れんぞく！`, t: 0, size: Math.min(46, 24 + n * 3), c: n > 6 ? '#ff7fb8' : n > 3 ? '#ffd400' : '#ffffff', combo: true }); sfx.combo(n); if (n % 5 === 0) { rush(S.inks[0], 0.5); sparks(0.5, 0.36, S.inks[0], 24, 0.6); } }
}
// コインが、撃った所や画面の中央から点数の表示へ飛ぶ
export function coin(n, p) {
  let x = 0.5, y = 0.45; if (p) { v3.copy(p).project(camera); if (v3.z < 1) { x = clamp(v3.x / 2 + 0.5, 0.05, 0.95); y = clamp(0.5 - v3.y / 2, 0.1, 0.9); } }
  for (let i = 0; i < Math.min(14, n) && coins.length < 40; i++) coins.push({ x: x * V.W, y: y * V.H, vx: rand(-160, 160), vy: rand(-260, -60), t: -i * 0.03 });
}

// ---- ボス --------------------------------------------------------------
const NAMES = { core: 'ボスドローン', dj: '巨大スライムDJ', satchel: 'ランドセル番長', bear: 'くまの団長', washer: 'ぐるぐるウォッシャー', fridge: 'ふぶき冷蔵庫', king: 'インク大王' };
export const bossName = kind => NAMES[kind] || '';
export const isBoss = kind => kind in NAMES;
export function bossIn(kind) {
  const w = $('warn'); w.querySelector('strong').textContent = NAMES[kind]; play(w, 'on' + (kind === 'king' ? ' king' : '')); wait(2500, () => { w.className = ''; });
  sfx.siren(); shake(10); wait(420, () => { sfx.boom(true); shake(14); rush(S.inks[1], 0.7); }); navigator.vibrate?.([60, 60, 60, 60, 160]);
}
// たおしたボスは、ふくらみながら何度も爆発して、最後に大きくはじける
export function bossOut(d) {
  dying.push({ d, m: d.model, p: d.p, home: d.p.clone(), t: 0, n: 0, k: d.model.root.scale.x, size: d.size }); slowly(0.4, 0.9); rush('#ffffff', 0.6); flash('#ffffff', true); shake(12); sfx.impact(); navigator.vibrate?.([40, 60, 40, 60, 40, 60, 300]);
}
const BANG = 1.45;                      // 爆発までの秒数。スロー中でも、決着の文字とずれないよう実時間で数える
function die(o, dt) {
  o.t += dt; const k = Math.min(1, o.t / BANG), j = calm ? 0 : 0.05 + k * 0.12;
  o.m.root.position.copy(o.home).add(v3.set(rand(-j, j), rand(-j, j), 0)); o.m.root.scale.setScalar(o.k * (1 + k * k * 0.32)); if (!calm) o.m.root.rotation.z = Math.sin(o.t * 30) * 0.08 * k;
  o.m.tick(dt * 0.5, k, 0, o.d);
  if (o.t > o.n * 0.17) { o.n++; const q = o.home.clone().add(v3.set(rand(-1, 1), rand(-1, 1), rand(0, 0.4)).multiplyScalar(o.size * 1.1)); burst(q, pick([S.inks[0], '#ffd400', '#ffffff']), 9, 3.5); ring(q, S.inks[0], o.size * 1.6, 0.3); sfx.boom(false); shake(5 + k * 5); }
  if (k < 1) return false;
  o.m.root.removeFromParent(); o.m.dispose();
  for (const [col, n, v] of [[S.inks[0], 60, 8], ['#ffd400', 34, 6], ['#ffffff', 20, 9]]) burst(o.home, col, n, v, true);
  for (let i = 0; i < 3; i++) ring(o.home, ['#ffffff', S.inks[0], '#ffd400'][i], 4 + i * 2.5, 0.5 + i * 0.22);
  const y = yawTo(o.home), e = elOf(o.home); field.splat(y, e, 0.7, 0); for (let i = 0; i < 9; i++) field.splat(y + Math.cos(i * 0.7) * rand(0.5, 0.95), clamp(e + Math.sin(i * 0.7) * rand(0.35, 0.7), -1.2, 1.2), rand(0.14, 0.34), 0);
  flash('#ffffff'); shake(26); slowly(0.3, 0.5); sfx.blast(); confetti(70, 'sides'); return true;
}

// ---- 必殺技 ------------------------------------------------------------
let face = {}; export const setFace = (id, url) => { face = { id, url }; };
export const hasFace = id => face.id === id;
export function cutin(name) {
  const e = $('cut'), i = e.querySelector('img'); i.hidden = !face.url; if (face.url && i.src !== face.url) i.src = face.url;
  e.querySelector('strong').textContent = name; e.style.setProperty('--c', S.inks[0]); play(e, 'on'); wait(1100, () => { e.className = ''; }); rush(S.inks[0], 0.7); shake(8); sfx.impact();
}

// ---- 決着 --------------------------------------------------------------
// 決着の文字を見せて、ms たったら then を順に呼ぶ。画面をタップすると先へ進む（連打中に飛ばないよう、少したってから）
export function outro(text, kind, ms = 2100, at = 0, sub = '') {
  const G = S.G; if (out?.G === G) return; if (calm) { ms = Math.min(ms, 1200); at = 0; }
  out = { G, end: performance.now() + ms, from: performance.now() + at + 1100, then: [], done: false }; document.body.classList.add('outro');
  const go = () => { banner(text, sub, kind, 99999, kind === 'lose' ? '#3b4664' : S.inks[0]); if (kind === 'lose') { sfx.down(); shake(8); } else { sfx.impact(); flash('#ffffff', true); rush(S.inks[0], 0.8); shake(12); } if (kind === 'end') sfx.whistle(); };
  if (kind !== 'lose') slowly(0.45, 0.7); at ? wait(at, go) : go();
}
export const after = f => { if (out && out.G === S.G && !out.done) out.then.push(f); else f(); };
function reveal() {
  const o = out; o.done = true; document.body.classList.remove('outro'); $('ban').className = '';
  if (S.G !== o.G || S.mode !== 'over' || $('hud').hidden) return;       // その間に、別の画面へ移っていた
  curtain(S.inks[0]); for (const f of o.then) f();
}
addEventListener('pointerdown', () => { if (out && !out.done && performance.now() > out.from) out.end = 0; }, true);

// ---- 毎フレーム --------------------------------------------------------
// 進める時間を返す（スロー中は小さくなる）。友だちと同時に遊んでいる間は、時間をずらさない
export function pace(dt) { if (slow.t <= 0) return dt; slow.t -= dt; return S.G?.net && live() ? dt : dt * slow.k; }
let seen = 0;
export function tick(real, dt) {
  const at = performance.now(), raw = Math.min(0.5, (at - seen) / 1000); seen = at;
  if (out && !out.done && performance.now() >= out.end) reveal();
  if (S.mode === 'pause') { if (drain) paint(real); return; }      // 幕だけは流し切る
  for (let i = dying.length; i--;) if (die(dying[i], raw)) dying.splice(i, 1);
  combo.t -= dt;
  if (quake > 0.3) { quake *= Math.exp(-real * 7); const t = `translate(${rand(-quake, quake).toFixed(1)}px,${rand(-quake, quake).toFixed(1)}px)`; $('gl').style.transform = t; } else if (quake) { quake = 0; $('gl').style.transform = ''; }
  paint(real);
}
function text(s, x, y, size, color, a) {
  c.globalAlpha = a; c.font = `900 ${size}px ${FONT}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = size * 0.24; c.strokeStyle = '#17211f'; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y);
}
function paint(dt) {
  const busy = bits.length || pops.length || coins.length || drain || lines;
  if (!busy) { if (!clean) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); cv.hidden = clean = true; } return; }
  const W = V.W, H = V.H, k = Math.min(1.5, devicePixelRatio || 1); clean = cv.hidden = false;
  if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); }
  c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H);
  if (lines) {
    lines.t -= dt; const a = clamp(lines.t / lines.sec, 0, 1); if (lines.t <= 0) lines = null; else {
      c.globalAlpha = a * 0.7; c.fillStyle = lines.color; const R = Math.hypot(W, H) / 2; c.beginPath();
      for (let i = 0; i < 46; i++) { const g = i / 46 * 6.283 + rand(-0.04, 0.04), w = rand(0.008, 0.03), r = R * rand(0.55, 0.8) * (1.15 - a * 0.25); c.moveTo(W / 2 + Math.cos(g) * r, H / 2 + Math.sin(g) * r); c.lineTo(W / 2 + Math.cos(g - w) * R * 1.1, H / 2 + Math.sin(g - w) * R * 1.1); c.lineTo(W / 2 + Math.cos(g + w) * R * 1.1, H / 2 + Math.sin(g + w) * R * 1.1); }
      c.fill();
    }
  }
  for (let i = bits.length; i--;) {
    const b = bits[i]; b.life -= dt; if (b.life <= 0 || b.y > H + 30 && b.vy > 0) { bits.splice(i, 1); continue; }
    b.vy += (b.blob ? 900 : 420) * dt; const drag = Math.exp(-dt * (b.blob ? 0.8 : 1.9)); b.vx *= drag; b.vy *= drag; b.x += b.vx * dt + (b.blob ? 0 : Math.sin(b.f += dt * 5) * 0.7); b.y += b.vy * dt; b.r += b.vr * dt;
    c.globalAlpha = Math.min(1, b.life * 2.5); c.fillStyle = b.c;
    if (b.blob) { c.beginPath(); c.arc(b.x, b.y, b.s * 0.55, 0, 6.283); c.fill(); } else { const s = Math.sin(b.r), q = Math.cos(b.r); c.setTransform(q * k, s * k, -s * k, q * k, b.x * k, b.y * k); c.fillRect(-b.s / 2, -b.s * 0.3 * Math.abs(Math.cos(b.f * 1.7)), b.s, b.s * 0.6 * Math.abs(Math.cos(b.f * 1.7)) + 1); c.setTransform(k, 0, 0, k, 0, 0); }
  }
  for (let i = pops.length; i--;) {
    const o = pops[i]; o.t += dt; const life = o.combo ? 1 : 0.85; if (o.t > life) { pops.splice(i, 1); continue; }
    let x = (o.x ?? 0) * W, y = (o.y ?? 0) * H; if (o.p) { v3.copy(o.p).project(camera); if (v3.z > 1) continue; x = (v3.x / 2 + 0.5) * W; y = (0.5 - v3.y / 2) * H; }
    const g = calm ? 1 : o.t < 0.12 ? 0.4 + o.t / 0.12 * 0.9 : 1 + Math.max(0, 0.3 - (o.t - 0.12) * 2.5); text(o.text, x, y - o.t * 38, o.size * g, o.c, Math.min(1, (life - o.t) * 5));
  }
  if (coins.length) {
    const b = $('scoreBox').getBoundingClientRect(), tx = b.width ? b.left + b.width / 2 : 60, ty = b.width ? b.top + b.height / 2 : 40;
    for (let i = coins.length; i--;) {
      const o = coins[i]; o.t += dt; if (o.t < 0) continue; if (o.t < 0.32) { o.vy += 700 * dt; o.x += o.vx * dt; o.y += o.vy * dt; } else { const f = 1 - Math.exp(-dt * (4 + o.t * 14)); o.x += (tx - o.x) * f; o.y += (ty - o.y) * f; if (Math.hypot(tx - o.x, ty - o.y) < 14 || o.t > 1.6) { coins.splice(i, 1); continue; } }
      const s = Math.abs(Math.cos(o.t * 9 + i)); c.globalAlpha = 1; c.fillStyle = '#b97a00'; c.beginPath(); c.ellipse(o.x, o.y + 1.5, 9 * s + 2, 10, 0, 0, 6.283); c.fill(); c.fillStyle = '#ffd400'; c.beginPath(); c.ellipse(o.x, o.y, 8 * s + 1.5, 9, 0, 0, 6.283); c.fill(); c.fillStyle = '#fff3a0'; c.beginPath(); c.ellipse(o.x - 1, o.y - 2, 3 * s + 0.5, 4, 0, 0, 6.283); c.fill();
    }
  }
  if (drain) {
    drain.t += dt; const q = drain.t / drain.sec; if (q >= 1) drain = null; else {
      const e = q * q * (3 - 2 * q), n = 26, top = x => H * (e * 1.6 - 0.2 - 0.13 * Math.sin(x * 7 + drain.seed) - 0.07 * Math.sin(x * 15 + drain.seed * 2));
      c.globalAlpha = 1; for (const [col, off] of [['rgba(255,255,255,.55)', -7], [drain.color, 0]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, H + 9); let px = 0, py = top(0) + off; c.lineTo(px, py); for (let i = 1; i <= n; i++) { const x = i / n * W, y = top(i / n) + off; c.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); px = x; py = y; } c.lineTo(W, py); c.lineTo(W, H + 9); c.fill(); }
    }
  }
  c.globalAlpha = 1;
}
