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

// ---- きょうか ----
function drawUps() {
  $('uBank').textContent = `貯金 ${save.bank}枚`;
  $('uList').replaceChildren(...Object.entries(UPS).map(([id, u]) => {
    const n = up(id), max = n >= u.price.length, cost = u.price[n], b = el('button', '', 'card' + (max ? ' max' : '')), i = el('i'), t = el('span'), pips = el('span', '', 'pips'); b.type = 'button'; b.dataset.id = id; b.disabled = max || save.bank < cost;
    i.append(icon(u.icon)); pips.append(...u.price.map((_, k) => el('b', '', k < n ? 'on' : ''))); t.append(el('strong', u.name), el('small', u.about(max ? n : n + 1)), pips); b.append(i, t, el('em', max ? '最大' : `${cost}枚`));
    b.onclick = () => { if (up(id) !== n || save.bank < cost) return; save.bank -= cost; save.up[id] = n + 1; store(); sfx.gift(); drawUps(); drawBase(shown, going); };
    return b;
  }));
}
function openUps() { sfx.tap(); drawUps(); $('ups').hidden = false; $('ups').scrollTop = 0; }
$('sUp').onclick = $('oUp').onclick = openUps; $('uBack').onclick = () => { $('ups').hidden = true; };

// ---- 図鑑 ----
const shots = {};
function shot(k) {
  if (shots[k]) return shots[k];
  const m = (KINDS[k].mon ? makeMonster : makeDrone)(k, 0.5, '#ff5fa8'); m.tick(0.02, 0, 0, { armor: true, fuse: 9 }); m.root.position.y = k === 'king' ? -0.08 : 0; m.root.rotation.y = 0.4;
  shots[k] = photo(m.root, photoScene, [0, 0.12, 1], [0, 0.04, 0], KINDS[k].mon ? { king: 1.75, washer: 2, fridge: 2.15, remote: 1.75, mimic: 1.7, nabe: 1.7 }[k] || 1.55 : 1.45, 208); m.dispose(); return shots[k];
}
Promise.all([loadDrones(), loadKing()]).then(loadAll).then(() => { for (const k in shots) delete shots[k]; for (const i of $('xList').querySelectorAll('img[data-k]')) i.src = shot(i.dataset.k); });
function openDex() {
  sfx.tap(); const n = met(); $('xN').textContent = `${n} / ${total}種類${n === total ? '　コンプリート！' : ''}`;
  $('xList').replaceChildren(...Object.entries(DEX).map(([k, [name, story, tip, night]]) => {
    const c = save.dex[k] || 0, a = el('article', '', c ? '' : 'no'), img = el('img'), t = el('div'); img.alt = ''; img.src = shot(k); img.dataset.k = k;
    if (c) t.append(el('strong', name), el('p', story), el('p', '▶ ' + tip), el('small', starred(k) ? `たおした数 ${c}　★攻撃+10%` : `たおした数 ${c}　あと${starAt(k) - c}で★`));
    else t.append(el('strong', '？？？'), el('p', night ? `${night}周目から出てくる` : 'まだたおしていない'));
    const pic = el('i'); pic.append(img); a.append(pic, t); return a;
  }));
  $('dex').hidden = false; $('dex').scrollTop = 0;
}
$('sDex').onclick = openDex; $('xBack').onclick = () => { $('dex').hidden = true; };
