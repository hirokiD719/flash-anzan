// ダンジョン「まよなかの大そうじ」のごほうび・部屋・敵の出方。ここの数字で難しさを調整できる
// max: 何回まで重ねられるか  rare: 宝箱や「きけん」の部屋で出やすい
// icon: 24x24 の線の絵（ドアの看板にも使う）
export const PERKS = {
  power: { name: 'パワーインク', about: '攻撃が25%強くなる', max: 4, icon: 'M5 19 14 4l-1 7h6L10 21l1-7H5' },
  rapid: { name: 'れんしゃスイッチ', about: '次に撃つまでが17%早くなる', max: 3, icon: 'M4 6l6 6-6 6M12 6l6 6-6 6' },
  big: { name: 'でっかいしぶき', about: 'ぬる広さと弾が25%大きくなる', max: 3, icon: 'M12 3c5 7 7 9 7 12a7 7 0 0 1-14 0c0-3 2-5 7-12' },
  tank: { name: '予備タンク', about: 'インクの減りが25%少なくなる', max: 3, icon: 'M7 7h10v14H7zM10 7V3h4v4M7 13h10' },
  heart: { name: 'タフボディ', about: '最大ライフ+25。その分回復もする', max: 4, icon: 'M12 20C4 14 3 10 4 7c2-4 7-3 8 1 1-4 6-5 8-1 1 3 0 7-8 13' },
  vamp: { name: 'ライフドレイン', about: '敵をたおすと、ライフが3回復する', max: 3, icon: 'M12 20C4 14 3 10 4 7c2-4 7-3 8 1 1-4 6-5 8-1 1 3 0 7-8 13M12 10v6M9 13h6' },
  coin: { name: 'コインじしゃく', about: '手に入るコインが50%増える', max: 2, icon: 'M12 3a9 9 0 1 0 .1 0M10 8h4v8h-4z' },
  bomb: { name: 'ボムマニア', about: 'ボムが60%早くたまり、威力が1.5倍になる', max: 2, icon: 'M10 8a7 7 0 1 0 .1 0M14 8l3-3M17 5c1-3 3-2 4-1' },
  sp: { name: '必殺チャージャー', about: '必殺技のゲージが50%早くたまる', max: 2, icon: 'M12 3l2.6 6 6.4.6-4.8 4.3 1.4 6.3L12 17l-5.6 3.2 1.4-6.3L3 9.6 9.4 9z' },
  ice: { name: 'ひえひえインク', about: '当たった敵が、2秒間おそくなる', max: 1, icon: 'M12 3v18M4 7.5l16 9M20 7.5l-16 9' },
  crit: { name: 'クリティカル', about: '15%の確率で、威力が3倍になる', max: 3, icon: 'M12 4a8 8 0 1 0 .1 0M12 1v6M12 17v6M1 12h6M17 12h6' },
  thorns: { name: 'おかえしインク', about: 'ダメージを受けると、まわりの敵に反撃する', max: 2, icon: 'M12 2l2 6 6-2-3 5 5 3-6 1 1 6-5-4-5 4 1-6-6-1 5-3-3-5 6 2z' },
  triple: { name: 'スリーウェイ', about: '左右にも弾が飛ぶ。ローラーは幅が広がる', max: 2, rare: true, icon: 'M12 21V4M9 7l3-3 3 3M12 21 4 8M4 12V8h4M12 21l8-13M20 12V8h-4' },
  burst: { name: 'はじけるインク', about: '当たると時々ばくはつして、まわりも巻きこむ', max: 3, rare: true, icon: 'M12 9a3 3 0 1 0 .1 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2' },
  melt: { name: 'とけるインク', about: '自分の色の上にいる敵の体力が、減り続ける', max: 3, rare: true, icon: 'M4 6h16M7 6v8M12 6v13M17 6v6M7 18v1M17 16v1' },
  clone: { name: 'インク分身', about: 'もぐると分身が出て、しばらくいっしょに戦う', max: 2, rare: true, icon: 'M9 4a3 3 0 1 0 .1 0M3 20c0-7 12-7 12 0M17 6a2.5 2.5 0 1 0 .1 0M18 14c3 0 4 3 4 6' },
  duck: { name: 'アヒル隊長', about: 'グラサンのアヒルがついてきて、敵を撃つ', max: 3, rare: true, icon: 'M9 4a4 4 0 0 1 4 4c0 3 8 0 8 5 0 4-4 7-9 7s-9-2-8-6c1-3 1-3 1-6a4 4 0 0 1 4-4M5 8H2M9 7v1' },
  chain: { name: 'れんさイナズマ', about: 'たおした敵から、近くの2体へイナズマが走る', max: 2, rare: true, icon: 'M13 2 6 12h5l-2 10 9-13h-6z' },
  bubble: { name: 'バブルバリア', about: '攻撃を1回防ぐ。12秒で復活する', max: 2, rare: true, icon: 'M12 3a9 9 0 1 0 .1 0M8 9a5 5 0 0 1 3-3' },
  revive: { name: 'おまもり', about: '力つきても、1回だけライフ半分で復活する', max: 1, rare: true, icon: 'M7 8h10v13H7zM12 8V3M9 3h6M12 12v5M10 14h4' },
};
export const ROOMS = {
  fight: { name: 'たたかい', about: '敵を全部たおす', color: '#4d8dff', icon: PERKS.power.icon },
  danger: { name: 'きけん', about: '強い敵。ごほうびは豪華', color: '#ff4a5a', icon: 'M12 3a8 8 0 0 0-8 8c0 3 2 5 3 6v4h10v-4c1-1 3-3 3-6a8 8 0 0 0-8-8M8.5 11v1M15.5 11v1M10 21v-3M14 21v-3' },
  chest: { name: '宝箱', about: '本物は1つだけ。ニセモノは、時々ぴくっと動く', color: '#ffb800', icon: 'M3 10c0-6 18-6 18 0v10H3zM3 12h18M10 11h4v4h-4z' },
  bath: { name: 'おふろ', about: 'ひと休みして回復', color: '#1fd6c4', icon: 'M3 12h18c0 5-2 7-5 7H8c-3 0-5-2-5-7M8 8c-2-2 2-3 0-5M13 8c-2-2 2-3 0-5M7 19v2M17 19v2' },
  shop: { name: 'おみせ', about: 'コインで買い物', color: '#c4f52a', icon: PERKS.coin.icon },
  bed: { name: 'ママの寝室', about: 'いびきの間だけ撃って、起こさずに通りぬけろ', color: '#a77bff', icon: 'M20 15A9 9 0 1 1 10 4a7 7 0 0 0 10 11M15 4h5l-5 5h5' },
  mid: { name: '中ボス', about: 'ぐるぐるウォッシャー。フタが開いたら撃て', color: '#ff7a1a', icon: 'M4 3h16v18H4zM12 8a5 5 0 1 0 .1 0M7 5.5h2' },
  last: { name: '大ボス', about: 'インク大王。ここまでの力をぶつけろ', color: '#ff5fa8', icon: 'M3 18 2 7l6 4 4-7 4 7 6-4-1 11zM3 21h18' },
};
export const LAST = 10, MID = 5;
// 敵の種類: 出始める部屋・出やすさ
const POOL = [['sneaker', 1, 3], ['slime', 1, 3], ['scout', 1, 2], ['clock', 2, 2], ['gunner', 2, 2], ['ghost', 3, 3], ['nabe', 4, 2.5], ['lamp', 6, 1.5]];
export function lineup(floor, danger) {          // その部屋に出る敵の順番
  const pool = POOL.filter(p => p[1] <= floor), sum = pool.reduce((a, p) => a + p[2], 0), out = [];
  const n = Math.round((7 + floor) * (danger ? 1.15 : 1));
  while (out.length < n) {
    let x = Math.random() * sum; const k = pool.find(p => (x -= p[2]) < 0)?.[0] || 'slime';
    if (k === 'lamp' && out.filter(o => o === 'lamp').length >= 2) continue;
    out.push(k);
  }
  const fresh = pool.filter(p => p[1] === floor).map(p => p[0]);      // 初めて出る敵は必ず見せる
  fresh.forEach((k, i) => { if (!out.includes(k)) out[i] = k; });
  return out;
}
export const crowd = floor => Math.min(6, 3 + Math.floor(floor / 3));        // 同時に出る数
export const tough = floor => 1 + (floor - 1) * 0.16;                          // 敵の体力の倍率
export const hits = floor => 0.6 + floor * 0.05;                              // 受けるダメージの倍率
export const PRICE = { perk: 30, rare: 50, heal: 15 };
export const COIN = { kill: 2, danger: 3, clear: 6, mid: 25 };
