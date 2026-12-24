// 自動で撃つ設定。0:オフ  1:おまかせ（ママが来たら自動で止まる）  2:スリル（止めるのは自分）
// 自動の「押している」は S.auto に入れ、指で押す S.firing とは別にする。ボムと必殺技は使わない。
import { S, $ } from './state.js';
import { save, store } from './progress.js';
import { look3, field, yawTo, elOf } from './view.js';
import { finder, inSight, coverAt, hiddenBox, foe } from './fight.js';
import * as D from './dungeon.js';
import { sfx } from './sound.js';

const MODE = [['オフ', '自分で撃って、自分で止めます。'], ['おまかせ', 'ねらうと自動で撃ちます。ママが来たら自動で止まります。'], ['スリル', 'ねらうと自動で撃ちます。ママが来ても止まらないので、もぐって止めましょう。']];
const PAINT = ['paint', 'zone', 'cart', 'clean'];
// いびきはいちばん短くて2.4秒。ためたブキを離す音もふくめて、その前にやめる
const SNORE = 1.9;
let keep = 0, rest = false, snore = 0, lost = 0;

// ママに見つからないように、撃つのをやめる時か
function hush() {
  const G = S.G, R = G.run;
  if (R?.bed) return !(R.snore.on && !R.angry && snore < SNORE);
  return !!G.mama && G.mama.state !== 'leave';
}
const good = x => !x.choice && !x.armor && x.fade !== 0.12 && !(x.age < 0.3 && x.kind);
// ねらいの先に、撃つ相手がいるか。loose: ためるブキやローラーのため、広めに見る
function sees(dir, reach) {
  const G = S.G;
  if (G.kind !== 'duel') return inSight(dir, reach).some(good);
  if (foe()?.down) return false;
  return reach > 0.2 ? finder.fresh().some(x => !hiddenBox(x)) : !coverAt(dir) && !!finder.aimed();
}
export function autoStep(dt) {
  const G = S.G, w = G.w; snore = G.run?.bed && G.run.snore?.on ? snore + dt : 0;
  const was = S.auto; S.auto = false;
  if (!save.auto || S.mode !== 'play' || S.diving || G.dive || G.down > 0 || G.stun > 0 || w.guard && S.ads) { keep = 0; return; }
  if (save.auto === 1 && hush()) { keep = 0; return; }
  if (G.run && D.choices().length) { keep = 0; return; }              // ドアやカードは自分でえらぶ
  const paint = PAINT.includes(G.kind), slow = w.kind === 'charge' || w.kind === 'vacuum';
  if (G.ink < w.cost && !(slow && G.power > 0)) rest = true; else if (G.ink >= (paint ? 0.6 : 0.35)) rest = false;       // インクが減ったら少し休む
  if (rest) { keep = 0; return; }
  const dir = look3(), hit = sees(dir, (w.reach && w.kind !== 'vacuum' ? w.reach : 0) + 0.02);
  const open = paint && (w.kind === 'roller' || G.kind === 'clean' || field.teamAt(yawTo(dir), elOf(dir)) !== 0);        // もう自分の色の所には撃たない
  if (slow) {                                                          // ためて、相手に合ったら離す
    const near = hit || open || sees(dir, 0.3); lost = near ? 0 : lost + dt;
    if (was && G.power >= 1) { S.auto = !(hit || open) && lost < 1; return; }
    S.auto = near || was && lost < 1; return;
  }
  keep = hit || open || w.kind === 'roller' && sees(dir, 0.3) ? 0.2 : keep - dt;
  S.auto = keep > 0;
}

// ---- 設定 --------------------------------------------------------------
function draw() {
  for (const box of document.querySelectorAll('.auto')) {
    box.querySelector('div').replaceChildren(...MODE.map(([n], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.v = i; b.setAttribute('aria-pressed', i === save.auto); return b; }));
    box.querySelector('p').textContent = MODE[save.auto][1];
  }
  $('fire').classList.toggle('auto1', save.auto > 0);
}
for (const box of document.querySelectorAll('.auto')) box.onclick = e => { const b = e.target.closest('button'); if (!b) return; save.auto = +b.dataset.v; store(); sfx.tap(); draw(); };
if (!MODE[save.auto]) save.auto = 0;
draw();
