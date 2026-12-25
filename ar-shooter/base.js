// ダンジョンの外でできること：貯金での「きょうか」と、敵の「図鑑」、何周目に行くか
import * as THREE from './vendor/three.module.min.js';
import { save, store } from './progress.js';
import { KINDS } from './config.js';
import { UPS, DEX, NIGHTS, starAt } from './perks.js';
import { S, $, clamp } from './state.js';
import { photo, photoScene } from './view.js';
import { makeDrone } from './crew.js';
import { loadDrones, loadAll } from './beast.js';
import { loadKing } from './king.js';
import { makeMonster } from './monsters.js';
import { up, openNight, starred, icon } from './dungeon.js';
import { sfx } from './sound.js';

const el = (tag, text = '', cls = '') => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const met = () => Object.keys(DEX).filter(k => save.dex[k] > 0).length, total = Object.keys(DEX).length;
let shown = false, going = false;
// 始める前の画面の、ダンジョンだけの部分
export function drawBase(on, cont) {
  shown = on; going = cont; $('sMore').hidden = !on; $('sNight').hidden = !on || cont || openNight() < 2;
  if (!on) return;
  $('sBank').textContent = `貯金 ${save.bank}枚`; $('sDexN').textContent = `${met()} / ${total}`;
  const top = openNight(), n = save.deep = clamp(save.deep || 1, 1, top);
  $('nName').textContent = `${n}周目`; $('nNote').textContent = n > 1 ? NIGHTS[n] : 'ふつうの夜'; $('nDown').disabled = n < 2; $('nUp').disabled = n >= top;
}
const step = d => () => { save.deep = (save.deep || 1) + d; store(); sfx.tap(); drawBase(shown, going); };
$('nDown').onclick = step(-1); $('nUp').onclick = step(1);

// ---- きょうか ----  上に大きく1つ、下に全部。買うのは大きいほうのボタン
let pickUp = '';
function drawUps() {
  $('uBank').textContent = `貯金 ${save.bank}枚`; pickUp ||= Object.keys(UPS).find(id => up(id) < UPS[id].price.length) || Object.keys(UPS)[0];
  const pips = (u, n) => { const p = el('span', '', 'pips'); p.append(...u.price.map((_, k) => el('b', '', k < n ? 'on' : ''))); return p; };
  $('uList').replaceChildren(...Object.entries(UPS).map(([id, u]) => {
    const n = up(id), b = el('button', '', (n >= u.price.length ? 'max' : '') + (id === pickUp ? ' see' : '')); b.type = 'button'; b.dataset.id = id; b.setAttribute('aria-label', u.name);
    b.append(icon(u.icon), el('span', u.name), pips(u, n)); b.onclick = () => { pickUp = id; sfx.tap(); drawUps(); }; return b;
  }));
  const id = pickUp, u = UPS[id], n = up(id), max = n >= u.price.length, cost = u.price[n], i = el('span', '', 'ic'), t = el('div'), b = el('button', max ? '最大まで強化ずみ' : save.bank < cost ? `あと${cost - save.bank}枚` : `${cost}枚で強化`, 'go p');
  b.id = 'uBuy'; b.type = 'button'; b.disabled = max || save.bank < cost;
  b.onclick = () => { if (up(id) !== n || save.bank < cost) return; save.bank -= cost; save.up[id] = n + 1; store(); sfx.gift(); drawUps(); drawBase(shown, going); $('coinN').textContent = save.bank; };
  i.append(icon(u.icon)); t.append(el('strong', u.name), el('p', u.about(max ? n : n + 1)), pips(u, n), b); $('uView').replaceChildren(i, t);
}
function openUps() { sfx.tap(); pickUp = ''; drawUps(); $('ups').hidden = false; }
$('sUp').onclick = $('oUp').onclick = $('navUp').onclick = $('coin').onclick = openUps; $('uBack').onclick = () => { $('ups').hidden = true; };

// ---- 図鑑 ----
const shots = {};
function shot(k) {
  if (shots[k]) return shots[k];
  const m = (KINDS[k].mon ? makeMonster : makeDrone)(k, 0.5, '#ff5fa8'); m.tick(0.02, 0, 0, { armor: true, fuse: 9 }); m.root.position.y = k === 'king' ? -0.08 : 0; m.root.rotation.y = 0.4;
  shots[k] = photo(m.root, photoScene, [0, 0.12, 1], [0, 0.04, 0], KINDS[k].mon ? { king: 1.75, washer: 2, fridge: 2.15, remote: 1.75, mimic: 1.7, nabe: 1.7 }[k] || 1.55 : 1.45, 208); m.dispose(); return shots[k];
}
Promise.all([loadDrones(), loadKing()]).then(loadAll).then(() => { for (const k in shots) delete shots[k]; for (const i of document.querySelectorAll('#dex img[data-k]')) i.src = shot(i.dataset.k); });
let pickDex = '';
const pic = k => { const i = el('img'); i.alt = ''; i.src = shot(k); i.dataset.k = k; return i; };
function drawDex() {
  const n = met(); $('xN').textContent = n === total ? 'コンプリート！' : `${n} / ${total}`; pickDex ||= Object.keys(DEX).find(k => save.dex[k] > 0) || Object.keys(DEX)[0];
  $('xList').replaceChildren(...Object.entries(DEX).map(([k, [name]]) => { const has = save.dex[k] > 0, b = el('button', '', (has ? starred(k) ? 'star' : '' : 'no') + (k === pickDex ? ' see' : '')); b.type = 'button'; b.dataset.id = k; b.setAttribute('aria-label', has ? name : 'まだたおしていない敵'); b.append(pic(k)); b.onclick = () => { pickDex = k; sfx.tap(); drawDex(); }; return b; }));
  const k = pickDex, [name, story, tip, night] = DEX[k], c = save.dex[k] || 0, t = el('div'), i = pic(k); if (!c) i.style.cssText = 'filter:brightness(0);opacity:.5';
  if (c) t.append(el('strong', name), el('p', story), el('p', '▶ ' + tip), el('small', starred(k) ? `${c}体たおした　★攻撃+10%` : `${c}体たおした　あと${starAt(k) - c}体で★`, 'sp'));
  else t.append(el('strong', '？？？'), el('p', night ? `${night}周目から出てくる` : 'まだたおしていない'), el('p', 'たおすと、くわしく分かる'));
  $('xView').replaceChildren(i, t);
}
function openDex() { sfx.tap(); pickDex = ''; drawDex(); $('dex').hidden = false; }
$('sDex').onclick = $('navDex').onclick = openDex; $('xBack').onclick = () => { $('dex').hidden = true; };
