// コントローラー（片手で持つ Joy-Con など）。スマホを動かしてねらい、撃つ・もぐるなどをボタンでする。
// ボタンの番号は機種でちがうので、設定画面で1つずつ押してもらって覚える。
import { S, $, live, say } from './state.js';
import { look, recenter, V } from './view.js';
import { setAds, setFiring, setDive, throwBomb } from './fight.js';
import { startSpecial } from './special.js';
import { sfx } from './sound.js';

const KEY = 'inkroom.pad', STEPS = [
  ['fire', '撃つ', '人さし指の引き金がおすすめ'], ['dive', 'インクにもぐる', '押しているあいだ、もぐります'], ['ads', 'ねらう', '押すたびに切りかわります'], ['bomb', 'インクボム', ''], ['sp', '必殺技', ''], ['pause', '一時停止', ''], ['center', '今の向きを正面にする', ''],
  ['up', 'スティックを上へ', '持ったときの上にたおしてください。カメラなしで遊ぶときのねらいに使います'], ['right', 'スティックを右へ', '持ったときの右にたおしてください'],
];
// 設定していないときの割り当て（よくある並び）
const PLAIN = { fire: ['b7', 'b0'], dive: ['b6', 'b1'], ads: ['b5'], bomb: ['b2'], sp: ['b3'], pause: ['b9'], center: ['b8'], up: ['a1-'], right: ['a0+'] };
let maps = {}; try { maps = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const pads = () => { try { return [...(navigator.getGamepads?.() || [])].filter(p => p?.connected); } catch { return []; } };
const rest = new Map();          // スティックの、さわっていないときの値
function base(p) { const k = p.index + p.id; if (!rest.has(k)) rest.set(k, p.axes.map(v => Math.abs(v) < 0.35 ? v : 0)); return rest.get(k); }
const axis = (p, i) => { const v = p.axes[i]; return v === undefined || Math.abs(v) > 1.05 ? 0 : v - (base(p)[i] || 0); };
// 'b7' はボタン、'a1-' はスティック。どれだけ押しているか（0〜1）
const press = (p, id) => { const n = parseInt(id.slice(1)); return id[0] === 'b' ? p.buttons[n]?.pressed ? 1 : p.buttons[n]?.value || 0 : Math.max(0, axis(p, n) * (id.endsWith('-') ? -1 : 1)); };
const held = p => { const o = []; p.buttons.forEach((b, i) => { if (b.pressed || b.value > 0.5) o.push('b' + i); }); p.axes.forEach((_, i) => { const v = axis(p, i); if (Math.abs(v) > 0.6) o.push(`a${i}${v < 0 ? '-' : '+'}`); }); return o; };
const mapOf = p => maps[p.id] || PLAIN;
const amount = (list, act) => { let v = 0; for (const p of list) for (const id of mapOf(p)[act] || []) v = Math.max(v, press(p, id)); return v; };

const was = {}; let using = false;
const use = on => { if (using !== on) document.body.classList.toggle('pad', using = on); };
addEventListener('pointerdown', () => use(false), true);         // 画面をさわったら、画面のボタンを戻す
const DO = {
  fire: on => setFiring(on), dive: on => setDive(on), ads: on => on && setAds(!S.ads), bomb: on => on && throwBomb(), sp: on => on && startSpecial(), center: on => on && recenter(),
  pause: on => on && $('pauseB').click(),
};
export function pollPad(dt) {
  const list = pads(); if (!list.length && !setup) { if (using) { use(false); setFiring(false); setDive(false); for (const k in was) was[k] = false; } return; }
  if (setup) return ask(list);
  const playing = live() && !$('hud').hidden;
  for (const act in DO) {
    const on = amount(list, act) > (was[act] ? 0.35 : 0.55); if (on === !!was[act]) continue; was[act] = on; if (on) use(true);
    if (playing) DO[act](on); else if (act === 'pause' && on && !$('pause').hidden) $('resume').click();
  }
  if (playing && !look.sensor) {          // カメラなし：スティックでねらう
    const c = (a, b) => { const v = amount(list, a) - amountBack(list, a); return Math.abs(v) < 0.15 ? 0 : v * Math.abs(v) * b; }, s = dt / V.zoom;
    const x = c('right', 2.6), y = c('up', 1.7); if (x || y) { use(true); look.yaw -= x * s; look.pitch += y * s; }
  }
}
const amountBack = (list, act) => { let v = 0; for (const p of list) for (const id of mapOf(p)[act] || []) if (id[0] === 'a') v = Math.max(v, press(p, id.slice(0, -1) + (id.endsWith('-') ? '+' : '-'))); return v; };
export const freePad = () => { for (const k in was) was[k] = false; };

// ---- 設定画面 ----------------------------------------------------------
let setup = null, back = null;
const names = act => STEPS.find(s => s[0] === act)[1];
function draw() {
  const list = pads(), p = setup.pad, step = STEPS[setup.i];
  $('jState').textContent = p ? `つながっています：${p.id.replace(/\(.*?(Vendor|STANDARD).*?\)/i, '').trim().slice(0, 40)}` : list.length ? 'コントローラーのボタンを押してください' : 'まだ見つかりません。つないでから、ボタンを何か押してください';
  $('jHow').hidden = !!p; $('jAsk').hidden = !p || !step; $('jDone').hidden = !p || !!step;
  if (p && step) { $('jN').textContent = `${setup.i + 1} / ${STEPS.length}`; $('jName').textContent = step[1]; $('jTip').textContent = setup.warn || step[2]; }
  if (p && !step) $('jDone').textContent = 'できました！ このまま試せます。押すと名前が光ります。';
  $('jList').replaceChildren(...(p ? STEPS.filter(([a]) => setup.map[a]) : []).map(([a, n]) => { const s = document.createElement('span'); s.textContent = n; s.dataset.act = a; return s; }));
}
function ask(list) {
  const p = list.find(q => setup.pad ? q.index === setup.pad.index && q.id === setup.pad.id : held(q).length);
  if (!setup.pad) { const n = list.length; if (p) { setup.pad = p; setup.up = false; sfx.ready(); draw(); } else if (n !== setup.n) { setup.n = n; draw(); } return; }
  if (!p) { setup.pad = null; setup.i = 0; setup.map = {}; return draw(); }
  setup.pad = p; const now = held(p), step = STEPS[setup.i];
  for (const s of $('jList').children) s.classList.toggle('on', press(p, setup.map[s.dataset.act][0]) > 0.5);
  if (!now.length) { setup.up = true; return; }
  if (!step || !setup.up) return;              // 1度はなすまで、次は聞かない
  setup.up = false; const stick = step[0] === 'up' || step[0] === 'right', id = now.find(k => !stick || k[0] === 'a') || now[0], same = Object.keys(setup.map).find(a => setup.map[a][0] === id);
  if (same) { setup.warn = `それは「${names(same)}」で使っています。別のボタンを押してください`; sfx.crack(); return draw(); }
  setup.map[step[0]] = [id]; next();
}
function next() { setup.warn = ''; setup.i++; sfx.tap(); if (setup.i === STEPS.length) { if (setup.map.fire) { maps[setup.pad.id] = setup.map; try { localStorage.setItem(KEY, JSON.stringify(maps)); } catch {} sfx.ready(); } } draw(); }
export function openPad() { sfx.tap(); setup = { pad: null, i: 0, map: {}, up: false, n: -1, warn: '' }; back = document.activeElement; $('joy').hidden = false; $('joy').scrollTop = 0; draw(); }
$('jSkip').onclick = next;
$('jAgain').onclick = openPad;
$('jBack').onclick = () => { setup = null; $('joy').hidden = true; for (const k in DO) was[k] = true; back?.focus?.(); };      // 押したままでも、すぐには動かさない
for (const b of document.querySelectorAll('.joyB')) b.onclick = openPad;
addEventListener('gamepadconnected', e => { if (!setup) say('コントローラーをつなぎました', maps[e.gamepad.id] ? '' : 'マイページの「コントローラー」で、ボタンを決められます', 2200); });
