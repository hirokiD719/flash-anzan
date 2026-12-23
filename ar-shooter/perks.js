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
const POOL = [['sneaker', 1, 3], ['slime', 1, 3], ['scout', 1, 2], ['clock', 2, 2], ['gunner', 2, 2], ['ghost', 3, 3], ['nabe', 4, 2.5], ['lamp', 6, 1.5], ['remote', 1, 2.5, 2], ['woofer', 2, 2.5, 2]];      // 4つ目: 何周目から出るか
export function lineup(floor, danger, night = 1) {          // その部屋に出る敵の順番
  const pool = POOL.filter(p => p[1] <= floor && (p[3] || 1) <= night), sum = pool.reduce((a, p) => a + p[2], 0), out = [];
  const n = Math.round((7 + floor) * (danger ? 1.15 : 1));
  while (out.length < n) {
    let x = Math.random() * sum; const k = pool.find(p => (x -= p[2]) < 0)?.[0] || 'slime';
    if (['lamp', 'woofer'].includes(k) && out.filter(o => o === k).length >= 2) continue;
    out.push(k);
  }
  const fresh = pool.filter(p => p[1] === floor).map(p => p[0]);      // 初めて出る敵は必ず見せる
  fresh.forEach((k, i) => { if (!out.includes(k)) out[i] = k; });
  return out;
}
export const crowd = floor => Math.min(6, 3 + Math.floor(floor / 3));        // 同時に出る数
export const tough = (floor, night = 1) => (1 + (floor - 1) * 0.16) * (1 + 0.22 * (night - 1));                          // 敵の体力の倍率
export const hits = (floor, night = 1) => (0.6 + floor * 0.05) * (1 + 0.1 * (night - 1));                              // 受けるダメージの倍率
export const PRICE = { perk: 30, rare: 50, heal: 15 };
export const COIN = { kill: 2, danger: 3, clear: 6, mid: 25 };

// ---- 周回 ---- クリアすると次の周が開く。ルールは足されていく
export const NIGHTS = ['', '', '新しい敵が出る。敵の体力と攻撃も上がる', '王冠をかぶった強敵がまざる', 'ボスの攻撃がはげしくなる', '強敵が増え、えらべるドアが2つに減る'];
export const MAX_NIGHT = 5;
export const BANK = { keep: 0.4, floor: 5, win: 60, night: 0.25 };            // もちかえるコイン：残りの4割 + 部屋×5 + クリア60。周ごとに+25%
export const banked = (coins, floor, win, night) => Math.round((coins * BANK.keep + floor * BANK.floor + (win ? BANK.win : 0)) * (1 + BANK.night * (night - 1)));
export const elite = night => night >= 5 ? 0.24 : night >= 3 ? 0.14 : 0;      // 強敵がまざる割合
// ---- きょうか ---- 貯金で買う、ずっと残る力。price の数だけ段階がある
export const UPS = {
  power: { name: 'パワーグローブ', about: n => `攻撃が${n * 6}%強くなる`, price: [30, 60, 100, 150, 200], icon: PERKS.power.icon },
  heart: { name: 'じょうぶなパーカー', about: n => `最初のライフが${100 + n * 15}になる`, price: [30, 60, 100, 150], icon: PERKS.heart.icon },
  wallet: { name: 'へそくり', about: n => `コインを${n * 10}枚持って始まる`, price: [20, 40, 70], icon: PERKS.coin.icon },
  heal: { name: 'おやつポーチ', about: n => `部屋をクリアすると、ライフが${n * 3}回復する`, price: [60, 120, 180], icon: PERKS.vamp.icon },
  reroll: { name: 'ラッキーダイス', about: n => `ごほうびを、1回の冒険で${n}回まで引き直せる`, price: [50, 100, 160], icon: 'M4 4h16v16H4zM8.5 8.5v.1M15.5 8.5v.1M12 12v.1M8.5 15.5v.1M15.5 15.5v.1' },
  luck: { name: '金のステッカー', about: n => `レアなごほうびが${n * 8}%出やすくなる`, price: [60, 120, 180], icon: PERKS.sp.icon },
  start: { name: '旅じたく', about: n => `力を${n}つえらんでから出発できる`, price: [150, 300], icon: 'M8 7V4h8v3M4 7h16v13H4zM4 12h16M10 12v3h4v-3' },
  four: { name: '大きなリュック', about: () => 'ごほうびの候補が、3つから4つに増える', price: [250], icon: 'M7 9a5 5 0 0 1 10 0M5 9h14v12H5zM8 14h8v4H8M9 5V3h6v2' },
};
// ---- 図鑑 ---- star: 何体たおすと弱点がわかるか（攻撃+10%）
export const DEX = {
  sneaker: ['暴走スニーカー', '持ち主をさがして走り回るうちに、止まり方を忘れた。', '赤くふるえたら突進の合図。もぐるか、遮蔽物で止める。'],
  slime: ['スライムDJ', 'ヘッドホンから流れる曲で、体が2つに割れるほどノる。', '近づく前にたおす。分かれた後の小さいほうも忘れずに。'],
  scout: ['偵察ドローン', '家の間取りを、インク大王に送り続けている。', '速いけれど、体力は少ない。'],
  gunner: ['射撃ドローン', 'いちばんまじめな部下。残業が多い。', '弾は撃ち落とせる。'],
  clock: ['ばくおん時計', '朝を待ちきれず、夜中に鳴りたがる目覚まし。', '時間がくる前にたおすと、まわりの敵を巻きこむ。'],
  ghost: ['フードゴースト', '夜ふかししていたら、体のほうが先に寝てしまった。', '撃つときだけ姿を見せる。'],
  nabe: ['ナベナイト', '自分のフタを盾にする、台所の用心棒。', '盾を下げたときに撃つ。ナベの中身はずっと熱い。'],
  lamp: ['ライブランプ', '仲間を照らすと元気が出る。みんなの人気者。', 'ほかの敵を回復する。先にたおそう。'],
  remote: ['リモコンスナイパー', 'ソファのすき間に落とされたことを、今も根に持っている。', '赤い光でねらってきたら、撃ち続けて止めるか、もぐる。', 2],
  woofer: ['ウーファー', '重低音で、かべのインクまでふるえさせる。', '音を出す前にたおさないと、インクをうばわれる。', 2],
  mimic: ['ニセ宝箱', 'きれい好き。ホコリが入るとすぐ動いてしまう。', '開ける前に、ぴくっと動く箱をさがす。'],
  dust: ['ほこり坊主', 'ベッドの下で30年。家の中ではいちばんの先輩。', 'いびきの間に、1ぴきずつ。'],
  washer: ['ぐるぐるウォッシャー', 'くつ下を片方だけかくすのが趣味。', 'フタが開いている間だけ、攻撃が効く。', 0, 2],
  fridge: ['ふぶき冷蔵庫', '勝手に開けられるのがきらい。プリンの番人。', 'ふぶきの間はもぐる。バテたら2倍のダメージ。', 2, 2],
  king: ['インク大王', 'おもちゃ箱のすみで干からびた絵の具が、王を名乗った。', '3体に分かれたら、目が金色に光るのが本物。', 0, 2],
};
export const starAt = k => DEX[k]?.[4] || 10;
