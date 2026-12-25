// レベル・称号・今日のおだい・自己ベスト。端末の中（localStorage）だけに保存する。
import { DEX } from './perks.js';
import { S } from './state.js';
import { EMOTES } from './emotes.js';
import { PARTS, nameOf } from './titles.js';
const KEY = 'inkroom.save';
const old = k => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
const fresh = () => ({
  xp: 0, name: '', title: '', titles: [], tf: '', tb: '', emote: 'hop', parts: [], skin: '', suit: 'spark', bgm: 2, auto: 0, weapon: 'blaster', daily: '', run: {}, story: {}, bank: 0, up: {}, dex: {}, deep: 1,
  best: { paint: old('arshooter.paint'), stage: old('arshooter.best'), boss: 0, clean: 0, dungeon: 0, zone: 0, cart: 0 },
  n: { plays: 0, kills: 0, safe: 0, caught: 0, wins: 0, items: 0, boss: 0, coop: 0, team: 0, zone: 0, cart: 0, praised: 0, hid: 0, dungeon: 0, night: 0, gacha: 0 },
});
export const save = fresh();
try {
  const w = localStorage.getItem('arshooter.weapon'); if (w) save.weapon = w;     // 前の版の記録を引きつぐ
  const s = JSON.parse(localStorage.getItem(KEY));
  if (s && typeof s === 'object') for (const k in save) {
    if (typeof s[k] !== typeof save[k]) continue;
    save[k] = Array.isArray(save[k]) ? (Array.isArray(s[k]) ? s[k] : []) : typeof save[k] === 'object' ? { ...save[k], ...s[k] } : s[k];
  }
} catch {}
export function store() { if (S.locked) return; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }

const need = lv => 60 + lv * 40;       // 次のレベルまでに必要な経験値
export function levelOf(xp = save.xp) {
  let lv = 1; while (xp >= need(lv)) xp -= need(lv++);
  return { lv, now: Math.floor(xp), next: need(lv) };
}
// レベルのごほうび。ブキの解放レベルは weapons.js
export const SKINS = {
  '': { name: 'おまかせ', level: 1 }, lemon: { name: 'レモン', color: '#ffe23d', level: 2 }, mint: { name: 'ミント', color: '#5ff0b0', level: 4 },
  gold: { name: '金', color: '#ffc428', fx: 2, level: 5 }, sakura: { name: 'さくら', color: '#ffa3c7', level: 7 }, rainbow: { name: 'にじ色', color: '#ff7ad9', fx: 1, level: 8 },
};
// 称号のことばをもらう条件（ことばは titles.js）
export const GOALS = {
  first: ['はじめて遊ぶ', r => r.kind],
  pocket: ['ママに3回見つかる', () => save.n.caught >= 3],
  ninja: ['ママを10回やりすごす', () => save.n.safe >= 10],
  hide: ['もぐってママから3回かくれる', () => save.n.hid >= 3],
  praised: ['おかたづけで97%以上きれいにする', () => save.n.praised > 0],
  wall: ['ぬりバトルで50%以上ぬる', r => r.area >= 50],
  hunter: ['合計100機を撃ち落とす', () => save.n.kills >= 100],
  boss: ['ボスをたおす', () => save.n.boss > 0],
  boss5: ['ボスを5回たおす', () => save.n.boss >= 5],
  tale1: ['ストーリーの第1章をクリアする', () => save.story.done >= 1],
  tale2: ['ストーリーの第2章をクリアする', () => save.story.done >= 2],
  wonder: ['ストーリーで、学校の七不思議をぜんぶ見つける', () => save.story.f?.won >= 7],
  ducks: ['ストーリーで、アヒルを5羽つかまえる', () => save.story.f?.ducks >= 5],
  paint1: ['ストーリーで、商店街の60%に色をもどす', () => save.story.f?.best >= 60],
  night: ['腕だめしか協力ダンジョンで中ボスをたおす', r => r.floor > 5],
  midnight: ['腕だめしか協力ダンジョンをクリアする', () => save.n.dungeon > 0],
  deep: ['腕だめしの5周目をクリアする', () => save.n.night >= 5],
  gear: ['きょうかを10回する', () => Object.values(save.up).reduce((a, b) => a + b, 0) >= 10],
  dex: ['図鑑の敵を全種類たおす', () => Object.keys(DEX).every(k => save.dex[k] > 0)],
  friend: ['協力プレイをクリアする', () => save.n.coop > 0],
  team: ['協力ダンジョンをクリアする', () => save.n.team > 0],
  zone: ['エリアバトルで3回勝つ', () => save.n.zone >= 3],
  cart: ['おやつワゴンで3回勝つ', () => save.n.cart >= 3],
  champ: ['友だちとの対戦で5回勝つ', () => save.n.wins >= 5],
  lucky: ['アイテムを20個とる', () => save.n.items >= 20],
  regular: ['50回遊ぶ', () => save.n.plays >= 50],
  guilty: ['ママに20回見つかる', () => save.n.caught >= 20],
  ace: ['合計1000機を撃ち落とす', () => save.n.kills >= 1000],
  rich: ['コインを500枚ためる', () => save.bank >= 500],
  lv10: ['レベル10になる', () => levelOf().lv >= 10],
  lv20: ['レベル20になる', () => levelOf().lv >= 20],
  gacha: ['ガチャを10回まわす', () => save.n.gacha >= 10],
};
// k: f=前 b=後ろ e=エモート
export const owns = (k, id) => k === 'e' ? Object.hasOwn(EMOTES, id) && (!EMOTES[id].r || save.parts.includes('e.' + id)) : Object.hasOwn(PARTS[k], id) && (PARTS[k][id].how ? save.titles.includes(id) : save.parts.includes(`${k}.${id}`));
export const titleText = (f = save.tf, b = save.tb) => { const x = nameOf('f', f), y = nameOf('b', b); return x && y ? `${x}の${y}` : x || y; };
export const wearPart = (k, id) => { save[k === 'f' ? 'tf' : 'tb'] = id; };
// 条件をみたしたことばを渡して、知らせる文を返す
export function check(r = {}) {
  const out = [];
  for (const id in GOALS) if (!save.titles.includes(id) && GOALS[id][1](r)) { save.titles.push(id); const w = ['f', 'b'].filter(k => PARTS[k][id]); for (const k of w) if (!save[k === 'f' ? 'tf' : 'tb']) wearPart(k, id); out.push(`称号「${w.map(k => PARTS[k][id].name).join('」「')}」を手に入れた！`); }
  if (out.length) store(); return out;
}
// 持っていない物をつけていたら直す。前の版の称号は、いちばん近いことばに置きかえる
export function tidy() {
  if (save.title) { if (!save.tf && !save.tb) for (const k of ['f', 'b']) { const id = [save.title, ...[...save.titles].reverse()].find(id => owns(k, id)); if (id) wearPart(k, id); } save.title = ''; }
  for (const [k, x] of [['f', 'tf'], ['b', 'tb']]) if (!owns(k, save[x])) save[x] = save.titles.includes('first') ? 'first' : '';
  if (!owns('e', save.emote)) save.emote = 'hop'; check(); store();
}
const DAILY = [
  ['ぬりバトルで30%以上ぬる', r => r.kind === 'paint' && r.area >= 30],
  ['ザブンバケットで25%以上ぬる', r => r.kind === 'paint' && r.weapon === 'bucket' && r.area >= 25],
  ['ステッカーローラーで35%以上ぬる', r => r.kind === 'paint' && r.weapon === 'roller' && r.area >= 35],
  ['ドローン防衛でステージ3まで進む', r => r.kind === 'stage' && r.stage >= 3],
  ['1回の試合で15機撃ち落とす', r => r.kills >= 15],
  ['ポールチャージャーで8機撃ち落とす', r => r.weapon === 'long' && r.kills >= 8],
  ['おかたづけで90%以上きれいにする', r => r.kind === 'clean' && r.clean >= 90],
  ['ママに見つからず、敵より広くぬる', r => r.kind === 'paint' && r.win && r.safe > 0 && !r.caught],
  ['ボスをたおす', r => r.kind === 'boss' && r.win],
  ['腕だめしで、4部屋目まで進む', r => r.floor >= 4],
  ['エリアバトルで勝つ', r => r.kind === 'zone' && r.win],
  ['おやつワゴンで勝つ', r => r.kind === 'cart' && r.win],
  ['アイテムを3個とる', r => r.items >= 3],
];
export function today() {
  const d = new Date(), key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const [text, test] = DAILY[n * 7 % DAILY.length];
  return { key, text, test, done: save.daily === key };
}
// 1試合の結果 r を記録して、画面に出す文を返す
export function award(r, unlocks) {
  const n = save.n, lines = [], before = levelOf().lv;
  n.plays++; n.kills += r.kills; n.safe += r.safe; n.caught += r.caught; n.hid += r.hid; n.items += r.items;
  if (r.party && r.win && r.kind !== 'coop' && r.kind !== 'dungeon') n.wins++;
  if (r.kind === 'coop' && r.win) n.coop++;
  if ((r.kind === 'zone' || r.kind === 'cart') && r.win) n[r.kind]++;
  if ((r.kind === 'boss' || r.kind === 'coop') && r.win) n.boss++;
  if (r.kind === 'dungeon' && r.win) { if (r.party) n.team++; n.night = Math.max(n.night, r.party ? Math.min(r.night, Math.max(n.night, n.dungeon ? 1 : 0) + 1) : r.night); n.dungeon++; }
  if (r.kind === 'clean' && r.clean >= 97) n.praised++;
  let xp = 20 + Math.min(60, r.kills * 3) + Math.min(80, (r.area || 0) * 1.5) + (r.clean || 0) * 0.5 + (r.stage || 0) * 8 + (r.floor || 0) * (12 + 6 * (r.night || 1)) + r.safe * 10 + (r.win ? 30 : 0);
  let coin = r.kind === 'dungeon' ? 0 : 8 + Math.min(12, Math.floor(r.kills / 2)) + (r.win ? 10 : 0);      // ダンジョンのコインは、もちかえった分
  const d = today();
  if (!d.done && d.test(r)) { save.daily = d.key; xp += 100; coin += 50; lines.push('今日のおだい達成！ けいけんち+100・コイン+50'); }
  xp = Math.round(xp); save.xp += xp; save.bank += coin;
  lines.unshift(`けいけんち +${xp}${coin ? `　コイン +${coin}` : ''}`);
  const after = levelOf().lv;
  if (after > before) { lines.push(`レベル${after}になった！`); lines.push(...unlocks(before, after).map(x => `${x} が使えるようになった！`)); }
  lines.push(...check(r));
  store();
  return lines;
}
export function record(kind, v) { const rec = v > save.best[kind]; if (rec) { save.best[kind] = v; store(); } return rec; }
