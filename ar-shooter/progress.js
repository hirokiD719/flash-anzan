// レベル・称号・今日のおだい・自己ベスト。端末の中（localStorage）だけに保存する。
import { DEX } from './perks.js';
import { S } from './state.js';
const KEY = 'inkroom.save';
const old = k => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
const fresh = () => ({
  xp: 0, name: '', title: '', titles: [], skin: '', suit: 'spark', bgm: 2, auto: 0, weapon: 'blaster', daily: '', run: {}, bank: 0, up: {}, dex: {}, deep: 1,
  best: { paint: old('arshooter.paint'), stage: old('arshooter.best'), boss: 0, clean: 0, dungeon: 0, zone: 0, cart: 0 },
  n: { plays: 0, kills: 0, safe: 0, caught: 0, wins: 0, items: 0, boss: 0, coop: 0, team: 0, zone: 0, cart: 0, praised: 0, hid: 0, dungeon: 0, night: 0 },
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
export const TITLES = {
  first: ['しんまい', 'はじめて遊ぶ', () => true],
  pocket: ['おこづかい減額', 'ママに3回見つかる', () => save.n.caught >= 3],
  ninja: ['しのび足', 'ママを10回やりすごす', () => save.n.safe >= 10],
  hide: ['かくれんぼ名人', 'もぐってママから3回かくれる', () => save.n.hid >= 3],
  praised: ['ママ公認', 'おかたづけで97%以上きれいにする', () => save.n.praised > 0],
  wall: ['かべぬり職人', 'ぬりバトルで50%以上ぬる', r => r.area >= 50],
  hunter: ['ドローンハンター', '合計100機を撃ち落とす', () => save.n.kills >= 100],
  boss: ['ボスたおし', 'ボスをたおす', () => save.n.boss > 0],
  boss5: ['ラスボス', 'ボスを5回たおす', () => save.n.boss >= 5],
  night: ['夜ふかし', 'ダンジョンで中ボスをたおす', r => r.floor > 5],
  midnight: ['まよなかの主', 'ダンジョンをクリアする', () => save.n.dungeon > 0],
  deep: ['夜の支配者', 'ダンジョンの5周目をクリアする', () => save.n.night >= 5],
  gear: ['そなえあれば', 'ダンジョンの強化を10回する', () => Object.values(save.up).reduce((a, b) => a + b, 0) >= 10],
  dex: ['ものしり博士', '図鑑の敵を全種類たおす', () => Object.keys(DEX).every(k => save.dex[k] > 0)],
  friend: ['なかよし', '協力プレイをクリアする', () => save.n.coop > 0],
  team: ['夜の仲間たち', '協力ダンジョンをクリアする', () => save.n.team > 0],
  zone: ['エリアの番人', 'エリアバトルで3回勝つ', () => save.n.zone >= 3],
  cart: ['おやつ配達員', 'おやつワゴンで3回勝つ', () => save.n.cart >= 3],
  champ: ['負けずぎらい', '友だちとの対戦で5回勝つ', () => save.n.wins >= 5],
  lucky: ['ひろいもの名人', 'アイテムを20個とる', () => save.n.items >= 20],
  regular: ['へやの主', '50回遊ぶ', () => save.n.plays >= 50],
};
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
  ['まよなかの大そうじで、4部屋目まで進む', r => r.floor >= 4],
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
  const d = today();
  if (!d.done && d.test(r)) { save.daily = d.key; xp += 100; lines.push(`今日のおだい達成！ +100`); }
  xp = Math.round(xp); save.xp += xp;
  lines.unshift(`けいけんち +${xp}`);
  const after = levelOf().lv;
  if (after > before) { lines.push(`レベル${after}になった！`); lines.push(...unlocks(before, after).map(x => `${x} が使えるようになった！`)); }
  for (const id in TITLES) if (!save.titles.includes(id) && TITLES[id][2](r)) { save.titles.push(id); save.title = id; lines.push(`称号「${TITLES[id][0]}」を手に入れた！`); }
  store();
  return lines;
}
export function record(kind, v) { const rec = v > save.best[kind]; if (rec) { save.best[kind] = v; store(); } return rec; }
export const titleName = id => TITLES[id]?.[0] || '';
