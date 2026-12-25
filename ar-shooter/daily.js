// デイリーミッション。毎日3つ。1つでも達成するとスタンプが1つ押される。連続でなくても、7つでごほうび
import { WEAPONS } from './weapons.js';
export const PAY = { one: 20, xp: 40, all: 40, card: 150 }, CARD = 7;
const sum = k => r => r[k] || 0, once = f => r => f(r) ? 1 : 0;
// t:お題 go:必要な数 f:1試合の結果 r で進む数 mode:「あそぶ」で開くモード w:ブキ lv:出はじめるレベル
export const POOL = [{
  kills: { t: '敵を合計30体たおす', go: 30, f: sum('kills') },
  plays: { t: '3回あそぶ', go: 3, f: () => 1 },
  wins: { t: '2回勝つ', go: 2, f: once(r => r.win) },
  items: { t: 'ぬりバトルで、アイテムを合計2個とる', go: 2, f: sum('items'), mode: 'paint' },
  safe: { t: 'ママを合計2回やりすごす', go: 2, f: sum('safe'), mode: 'paint' },
  hid: { t: 'もぐって、ママから1回かくれる', go: 1, f: sum('hid'), mode: 'paint' },
  area: { t: 'ぬりバトルで、合計80%ぬる', go: 80, f: r => r.kind === 'paint' ? Math.round(r.area || 0) : 0, mode: 'paint', u: '%' },
}, {
  paint: { t: 'ぬりバトルで30%以上ぬる', go: 1, f: once(r => r.kind === 'paint' && r.area >= 30), mode: 'paint' },
  stage: { t: 'ドローン防衛でステージ3まで進む', go: 1, f: once(r => r.kind === 'stage' && r.stage >= 3), mode: 'stage' },
  clean: { t: 'おかたづけで85%以上きれいにする', go: 1, f: once(r => r.kind === 'clean' && r.clean >= 85), mode: 'clean' },
  floor: { t: '腕だめしで4部屋目まで進む', go: 1, f: once(r => r.floor >= 4), mode: 'dungeon' },
  zone: { t: 'エリアバトルで勝つ', go: 1, f: once(r => r.kind === 'zone' && r.win), mode: 'zone' },
  cart: { t: 'おやつワゴンで勝つ', go: 1, f: once(r => r.kind === 'cart' && r.win), mode: 'cart' },
  boss: { t: 'ボスバトルで勝つ', go: 1, f: once(r => r.kind === 'boss' && r.win), mode: 'boss', lv: 3 },
}, Object.fromEntries(Object.entries(WEAPONS).map(([id, w]) => ['w_' + id, { t: `${w.name}で、合計10体たおす`, go: 10, f: r => r.weapon === id ? r.kills || 0 : 0, w: id, lv: w.level }]))];

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const pick = (g, lv, not) => { const l = Object.keys(POOL[g]).filter(id => (POOL[g][id].lv || 1) <= lv), m = l.filter(id => !not.includes(id)), a = m.length ? m : l; return a[Math.floor(Math.random() * a.length)]; };
// 今日の3つ。日付が変わっていたら、前の日とちがう物をえらび直す
export function day(save, lv) {
  const d = save.day, key = dayKey();
  const ok = d.key === key && Array.isArray(d.id) && Array.isArray(d.n) && POOL.every((p, i) => Object.hasOwn(p, d.id[i]) && Number.isFinite(d.n[i]));
  if (!ok) save.day = { key, id: POOL.map((_, i) => pick(i, lv, Array.isArray(d.id) ? d.id : [])), n: [0, 0, 0], stamp: false, swap: false };
  if (!Number.isFinite(save.stamps) || save.stamps < 0) save.stamps = 0;
  return save.day;
}
export function view(save, lv) {
  const d = day(save, lv), list = d.id.map((id, i) => ({ ...POOL[i][id], n: Math.min(d.n[i], POOL[i][id].go), done: d.n[i] >= POOL[i][id].go })), k = save.stamps % CARD;
  return { list, done: list.filter(x => x.done).length, swap: !d.swap, stamps: d.stamp && !k ? CARD : k, stamped: !!d.stamp };
}
// 1日1回だけ、まだ達成していないお題を取りかえる
export function swap(save, lv, i) {
  const d = day(save, lv); if (d.swap || d.n[i] >= POOL[i][d.id[i]].go) return false;
  d.id[i] = pick(i, lv, [d.id[i]]); d.n[i] = 0; d.swap = true; return true;
}
// 1試合の結果を足して、もらえる物と知らせる文を返す
export function advance(save, lv, r) {
  const d = day(save, lv), out = { coin: 0, xp: 0, lines: [], all: false }; let now = 0;
  d.id.forEach((id, i) => { const m = POOL[i][id]; if (d.n[i] >= m.go) return; d.n[i] += Math.max(0, m.f(r)); if (d.n[i] < m.go) return; now++; out.coin += PAY.one; out.xp += PAY.xp; });
  if (!now) return out;
  const left = d.id.filter((id, i) => d.n[i] < POOL[i][id].go).length;
  if (!left) { out.all = true; out.coin += PAY.all; }
  out.lines.push(`${left ? `デイリー達成！ あと${left}つ` : 'デイリーをぜんぶ達成！'}　コイン+${out.coin}`);
  if (!d.stamp) { d.stamp = true; save.stamps++; const k = save.stamps % CARD; if (!k) out.coin += PAY.card; out.lines.push(k ? `スタンプ ${k}/${CARD}` : `スタンプカード完成！　コイン+${PAY.card}`); }
  return out;
}
