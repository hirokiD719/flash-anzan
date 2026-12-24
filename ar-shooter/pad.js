// コントローラー（片手で持つ Joy-Con など）。スマホを動かしてねらい、撃つ・もぐるなどをボタンでする。
// ボタンの番号は機種でちがうので、設定画面で1つずつ押してもらって覚える。
import { S, $, live, say } from './state.js';
import { look, recenter, V } from './view.js';
import { setAds, setFiring, setDive, throwBomb } from './fight.js';
import { startSpecial } from './special.js';
import { sfx } from './sound.js';

const KEY = 'inkroom.pad', STEPS = [
  ['fire', '撃つ', 'いちばん押しやすいボタンを押してください'], ['dive', 'インクにもぐる', '押しているあいだ、もぐります'], ['ads', 'ねらう', '押すたびに切りかわります'], ['bomb', 'インクボム', ''], ['sp', '必殺技', ''], ['pause', '一時停止', ''], ['center', '今の向きを正面にする', ''],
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
// v:2 の記録は、決めていない物だけ「よくある並び」で補う（使わない物は []）
const mapOf = p => { const m = maps[p.id]; if (!m) return PLAIN; if (!m.v) return m; const used = Object.values(m).flat(), o = {}; for (const [a] of STEPS) o[a] = m[a] || PLAIN[a].filter(id => !used.includes(id)); return o; };
const amount = (list, act) => { let v = 0; for (const p of list) for (const id of mapOf(p)[act] || []) v = Math.max(v, press(p, id)); return v; };

const was = {}, tap = {}; let using = false, speed = 1; try { speed = Number(localStorage.getItem(KEY + '.speed')) || 1; } catch {}
const ON = 0.3, OFF = 0.18;              // 軽く押しただけでも反応させる
// 画面を描くあいまの短い押しも、のがさない
setInterval(() => { if (setup || document.hidden) return; const l = pads(); if (l.length) for (const a in DO) if (!was[a] && amount(l, a) > ON) tap[a] = true; }, 8);
const use = on => { if (using !== on) document.body.classList.toggle('pad', using = on); };
addEventListener('pointerdown', () => use(false), true);         // 画面をさわったら、画面のボタンを戻す
const DO = {
  fire: on => setFiring(on), dive: on => setDive(on), ads: on => on && setAds(!S.ads), bomb: on => on && throwBomb(), sp: on => on && startSpecial(), center: on => on && recenter(),
  pause: on => on && $('pauseB').click(),
};
const OPP = { b12: 'b13', b13: 'b12', b14: 'b15', b15: 'b14' };      // スティックが十字ボタンとして届く機種もある
const other = id => id[0] === 'a' ? id.slice(0, -1) + (id.endsWith('-') ? '+' : '-') : OPP[id];
const amountBack = (list, act) => { let v = 0; for (const p of list) for (const id of mapOf(p)[act] || []) { const o = other(id); if (o) v = Math.max(v, press(p, o)); } return v; };
export function pollPad(dt) {
  const list = pads(); if (!list.length && !setup) { if (using) { use(false); setFiring(false); setDive(false); for (const k in was) was[k] = tap[k] = false; } return; }
  if (setup) return ask(list);
  const playing = live() && !$('hud').hidden, G = S.G;
  for (const act in DO) {
    const on = !!tap[act] || amount(list, act) > (was[act] ? OFF : ON); tap[act] = false; if (on === !!was[act]) continue; was[act] = on; if (on) use(true);
    if (playing) DO[act](on); else if (act === 'pause' && on && !$('pause').hidden) $('resume').click();
  }
  // 押したままなら、もぐり終わったあとや次の部屋でも撃ちつづける
  if (playing && was.fire && !was.dive && !S.firing && !S.diving && S.mode === 'play' && !(G.down > 0) && !(G.stun > 0)) setFiring(true);
  if (playing && !look.sensor) {          // カメラなし：スティックでねらう
    const x = amount(list, 'right') - amountBack(list, 'right'), y = amount(list, 'up') - amountBack(list, 'up'), d = Math.min(1, Math.hypot(x, y));
    if (d > 0.12) { use(true); const k = Math.pow((d - 0.12) / 0.88, 1.4) / d * speed * dt / V.zoom; look.yaw -= x * k * 2.8; look.pitch += y * k * 1.9; }
  }
}

// ---- 設定画面 ----------------------------------------------------------
// はじめは順番に聞く。決めたあとは、変えたい物だけをタップして押し直せる。1つ決めるごとに保存する。
let setup = null, back = null;
const names = act => STEPS.find(s => s[0] === act)[1], stickAct = a => a === 'up' || a === 'right';
const label = id => id[0] === 'b' ? `${+id.slice(1) + 1}番` : `スティック${+id.slice(1, -1) + 1}${id.endsWith('-') ? '−' : '＋'}`;
const keep = () => { maps[setup.pad.id] = setup.map; try { localStorage.setItem(KEY, JSON.stringify(maps)); } catch {} };
const asking = () => setup.one ?? STEPS[setup.i]?.[0];
function draw() {
  const list = pads(), p = setup.pad, act = asking(), step = STEPS.find(s => s[0] === act);
  $('jState').textContent = p ? `つながっています：${p.id.replace(/\(.*?(Vendor|STANDARD).*?\)/i, '').trim().slice(0, 40)}` : list.length ? 'コントローラーのボタンを押してください' : 'まだ見つかりません。つないでから、ボタンを何か押してください';
  $('jHow').hidden = !!p; $('jAsk').hidden = !p || !step; $('jDone').hidden = $('jNow').hidden = !p || !!step; if (!p) $('jNow').hidden = true;
  if (p && step) { $('jN').textContent = setup.one ? 'ボタンを変える' : `${setup.i + 1} / ${STEPS.length}`; $('jName').textContent = step[1]; $('jTip').textContent = setup.warn || step[2] || '使いたいボタンを押してください'; }
  $('jList').replaceChildren(...(p ? STEPS : []).map(([a, n]) => { const b = document.createElement('button'), i = document.createElement('small'), id = setup.map[a]?.[0]; b.type = 'button'; b.dataset.act = a; b.textContent = n; i.textContent = id ? label(id) : setup.map[a] ? '使わない' : 'まだ'; b.append(i); b.classList.toggle('ask', a === act); return b; }));
  for (const b of $('jSpeed').children) b.setAttribute('aria-pressed', +b.dataset.v === speed);
}
function found(p) {
  const m = maps[p.id]; setup.pad = p; setup.up = false; setup.map = { v: 2 };
  if (m && !setup.fresh) { for (const [a] of STEPS) if (m[a] || !m.v) setup.map[a] = m[a] || []; setup.i = STEPS.findIndex(([a]) => !setup.map[a]); if (setup.i < 0) setup.i = STEPS.length; } else setup.i = 0;
  sfx.ready(); draw();
}
function ask(list) {
  const p = list.find(q => setup.pad ? q.index === setup.pad.index && q.id === setup.pad.id : held(q).length);
  if (!setup.pad) { const n = list.length; if (p) found(p); else if (n !== setup.n) { setup.n = n; draw(); } return; }
  if (!p) { setup.pad = null; setup.one = null; return draw(); }
  setup.pad = p; const now = held(p), act = asking(), t = now.length ? `いま押しているボタン：${now.map(label).join('、')}` : 'ボタンを押すと、ここに番号が出ます';
  if ($('jNow').textContent !== t) $('jNow').textContent = t;
  for (const b of $('jList').children) { const id = setup.map[b.dataset.act]?.[0]; b.classList.toggle('on', !!id && press(p, id) > ON); }
  if (!now.length) { setup.up = true; return; }
  if (!act || !setup.up) return;              // 1度はなすまで、次は聞かない
  setup.up = false; const id = now.find(k => !stickAct(act) || k[0] === 'a') || now[0], same = STEPS.map(s => s[0]).find(a => a !== act && setup.map[a]?.[0] === id);
  if (same && !setup.one) { setup.warn = `それは「${names(same)}」で使っています。別のボタンを押してください`; sfx.crack(); return draw(); }
  if (same) setup.map[same] = setup.map[act] || [];       // 変えるときは、入れかえる
  setup.map[act] = [id]; next();
}
function next() { setup.warn = ''; if (setup.one) setup.one = null; else setup.i++; keep(); asking() ? sfx.tap() : sfx.ready(); draw(); }
export function openPad(fresh) { sfx.tap(); setup = { pad: null, i: 0, map: { v: 2 }, up: false, n: -1, warn: '', one: null, fresh: fresh === true }; back = document.activeElement; $('joy').hidden = false; $('joy').scrollTop = 0; draw(); }
$('jSkip').onclick = () => { setup.map[asking()] = []; next(); };
$('jAgain').onclick = () => openPad(true);
$('jList').onclick = e => { const b = e.target.closest('button'); if (!b || STEPS[setup.i]) return; setup.one = b.dataset.act; setup.warn = ''; setup.up = false; sfx.tap(); draw(); $('joy').scrollTop = 0; };
$('jSpeed').onclick = e => { const b = e.target.closest('button'); if (!b) return; speed = +b.dataset.v; try { localStorage.setItem(KEY + '.speed', speed); } catch {} sfx.tap(); draw(); };
$('jBack').onclick = () => { setup = null; $('joy').hidden = true; for (const k in DO) was[k] = true; back?.focus?.(); };      // 押したままでも、すぐには動かさない
for (const b of document.querySelectorAll('.joyB')) b.onclick = () => openPad();
addEventListener('gamepadconnected', e => { if (!setup) say('コントローラーをつなぎました', maps[e.gamepad.id] ? '' : 'マイページの「コントローラー」で、ボタンを決められます', 2200); });
