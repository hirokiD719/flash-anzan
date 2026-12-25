// 遊びの調整はこのファイルと weapons.js でできる
export const REFILL = { slow: 0.14, own: 0.7, duel: 0.35, clean: 0.6 };  // 1秒に回復するインク（own: 自分の色をねらっている間）
export const BOMB = { size: 0.5, dmg: 6, person: 30, area: 0.12, duel: 60 };  // area/duel: たまるまでにぬる面積・与えるダメージ
export const SPECIAL = 0.36;          // 必殺技のゲージ。ボムのたまる速さの何倍か
export const GUARD = { max: 100, orb: 14, heal: 14, broke: 5 };   // かさ：丈夫さ・弾1発で減る量・1秒に直る量・こわれている秒数
export const DIVE = { ink: 1.6, life: 18, slip: 0.25 };   // もぐる：1秒に回復するインクとライフ・色から外れても浮かばない秒数
export const MAX_HIT = 80;           // 相手から1回に受けるダメージの上限
export const DUEL = { wins: 3, apart: 4.4, regrow: 6,
  // 遮蔽物を置く所 [x, z]。2人から見て同じ並びになるよう、点対称にする。衣装(3.6m)より手前に置く。間のすき間からのぞいて撃つ
  spots: [[0, -2.2], [-1, -2.2], [1, -2.2], [-1.95, -2.7], [1.95, -1.7], [1.95, -2.7], [-1.95, -1.7]] };          // 勝ちに必要な回数・向かい合う距離の目安(m)
export const DOWN = { paint: 3, zone: 4, cart: 4, duel: 5, coop: 4 };   // やられてから復活するまでの秒数

// 人数分の色。上に乗る文字が読めるよう明るい色だけにする
export const PALETTES = [
  ['#ff7a1a', '#4d8dff', '#b6ec1b', '#ff5fa8'], ['#ff5fa8', '#b6ec1b', '#5ab4ff', '#ffd21a'],
  ['#ffd21a', '#a77bff', '#1fd6c4', '#ff6a5a'], ['#1fd6c4', '#ff6a5a', '#ffd21a', '#a77bff'],
];

export const KINDS = {
  scout:  { hp: 2,  size: 0.34, pts: 100, speed: 1.0, shoot: 0 },
  gunner: { hp: 4,  size: 0.42, pts: 200, speed: 0.6, shoot: 3.6 },
  heavy:  { hp: 16, size: 0.75, pts: 800, speed: 0.35, shoot: 2.2 },
  pod:    { hp: 10, size: 0.36, pts: 150, speed: 0, shoot: 0 },
  // ダンジョンの敵（mon: 動きは dungeon.js の THINK）
  sneaker: { mon: true, hp: 5, size: 0.38, pts: 150, speed: 1, shoot: 0 }, slime: { mon: true, hp: 6, size: 0.4, pts: 150, speed: 0.7, shoot: 0 },
  nabe: { mon: true, hp: 8, size: 0.44, pts: 250, speed: 0.6, shoot: 0 }, ghost: { mon: true, hp: 5, size: 0.42, pts: 200, speed: 0.9, shoot: 0 },
  clock: { mon: true, hp: 4, size: 0.36, pts: 200, speed: 0.6, shoot: 0 }, lamp: { mon: true, hp: 7, size: 0.42, pts: 250, speed: 0.6, shoot: 0 },
  mimic: { mon: true, hp: 10, size: 0.4, pts: 200, speed: 0.8, shoot: 0 }, dust: { mon: true, hp: 1, size: 0.24, pts: 50, speed: 0.5, shoot: 0 },
  remote: { mon: true, hp: 6, size: 0.42, pts: 250, speed: 0.8, shoot: 0 }, woofer: { mon: true, hp: 10, size: 0.44, pts: 250, speed: 0.5, shoot: 0 }, fridge: { mon: true, hp: 120, size: 0.95, pts: 3500, speed: 0, shoot: 0 },
  bear: { mon: true, hp: 105, size: 1.05, pts: 3400, speed: 0, shoot: 0 }, balloon: { mon: true, hp: 4, size: 0.42, pts: 100, speed: 0, shoot: 0 },
  satchel: { mon: true, hp: 110, size: 1.05, pts: 3200, speed: 0, shoot: 0 }, dj: { mon: true, hp: 95, size: 1.05, pts: 3000, speed: 0, shoot: 0 }, washer: { mon: true, hp: 120, size: 0.95, pts: 3000, speed: 0, shoot: 0 }, king: { mon: true, hp: 260, size: 0.95, pts: 8000, speed: 0, shoot: 0 }, fake: { mon: true, hp: 9, size: 0.95, pts: 0, speed: 0, shoot: 0 },
  core:   { hp: 70, size: 1.15, pts: 5000, speed: 0, shoot: 3 },
};
export const KIND_IDS = ['scout', 'gunner', 'heavy', 'pod', 'core'];       // 協力プレイの通信で使う番号

// solo/party: 遊べる人数  covers: 遮蔽物の数  mama: ママが来る回数  items: アイテム箱が出るか
export const MODES = {
  dungeon: { name: '腕だめし', about: '夜の家がインクに乗っとられた！ 部屋を進み、力を集めて、10部屋目のインク大王をたおせ', solo: true, color: '#8f6bff',
    party: '協力ダンジョン', team: '全員で10部屋を進み、インク大王をたおせ。力とコインは1人ずつ。たおれた仲間は、バブルを撃って助けよう', max: 4 },
  paint: { name: 'ぬりバトル', party: 'ぬり対決', about: '90秒で、だれよりも広くぬる。ママが来たら手を止めて！', time: 90, solo: true, max: 4, mama: 2, items: true, color: '#ff7a1a',
    rule: { goal: Infinity, max: 4, spread: Math.PI, gunners: 0.3, heavies: 1 } },
  stage: { name: 'ドローン防衛', about: '攻めてくるドローンを時間内に撃ち落とす。物かげをうまく使おう', time: 45, solo: true, covers: 3, color: '#4d8dff' },
  boss: { name: 'ボスバトル', about: 'まわりのポッドを全部こわすと、コアに攻撃が通る', time: 150, solo: true, covers: 3, color: '#a77bff',
    rule: { goal: Infinity, max: 2, spread: 1.2, gunners: 0.2, heavies: 0 } },
  clean: { name: 'おかたづけ', about: 'ママが帰ってくるまで60秒。モップでインクをふき取ろう', time: 60, solo: true, color: '#1fd6c4',
    rule: { goal: Infinity, max: 2, spread: 1.5, gunners: 0, heavies: 0 } },
  duel: { name: '撃ち合い', about: '同じ場所で、カメラに映った相手をねらう。遮蔽物にかくれよう', max: 2, covers: 7, camera: true, color: '#ff6a5a' },
  zone: { name: 'エリアバトル', about: 'わくの中のエリアを70%ぬると、カウントが進む。先に0にしたチームの勝ち', time: 120, solo: true, max: 4, mama: 1, items: true, color: '#22c3ff',
    team: 'わくの中のエリアを70%ぬると、カウントが進む。先に0にしたチームの勝ち。3人以上は、くじ引きで2チームに分かれる' },
  cart: { name: 'おやつワゴン', about: 'ワゴンを撃って自分の色に染めると、ゴールへ進む。遠くまで運んだチームの勝ち', time: 120, solo: true, max: 4, mama: 1, items: true, color: '#ff8ac6',
    team: 'ワゴンを撃って自分の色に染めると、自分のゴールへ進む。遠くまで運んだチームの勝ち。3人以上は、くじ引きで2チームに分かれる' },
  race: { name: 'スコア対決', about: '離れていてもOK。90秒でドローンを多く落とす', time: 90, max: 4, covers: 2, items: true, color: '#ffd21a',
    rule: { goal: Infinity, max: 5, spread: 2.1, gunners: 0.35, heavies: 2 } },
  coop: { name: '協力プレイ', about: 'みんなで部屋を守る。3回の波をしのいで、ボスをたおせ', max: 4, covers: 3, color: '#b6ec1b' },
};
export const COOP = { waves: 3, lose: 35 };           // lose: 敵のインクがこの%をこえたら負け
export const coopRule = (wave, n) => ({ goal: Math.round((7 + wave * 4) * (0.5 + n * 0.5)), max: Math.min(8, 3 + wave + n), spread: 1.2 + wave * 0.5, gunners: 0.2 + wave * 0.1, heavies: wave > 1 ? wave - 1 : 0 });
export const stageRule = n => ({
  goal: 6 + n * 2, max: Math.min(2 + n, 6), spread: Math.min(50 + n * 25, 180) * Math.PI / 180,
  gunners: Math.min(0.15 * n, 0.6), heavies: n % 3 === 0 ? 1 : 0,
});
// 遮蔽物  w/h: 大きさ  y: 上の端の高さ（目の高さが0）
export const COVERS = { box: { w: 0.95, y: -0.1, hp: 14 }, shelf: { w: 1.0, y: 0.4, hp: 24 }, drum: { w: 0.62, y: 0.12, hp: 18 }, crate: { w: 0.8, y: -0.4, hp: 14, look: 'box' } };     // crate: 撃ち合いのまん中の低い箱
export const TALL = ['box', 'shelf', 'drum'];
export const ITEMS = {
  mega: { name: 'ビッグインク', about: '8秒間、大きくぬれる', time: 8 },
  tank: { name: 'インク使いほうだい', about: '8秒間、インクが減らない', time: 8 },
  bomb: { name: 'ボム満タン', about: 'すぐ投げられる' },
  sumi: { name: 'まっくら墨', about: '相手の画面を墨だらけにした！', net: true },
  mama: { name: 'ママ召喚', about: '相手の部屋にママを送りこんだ！', net: true },
};
// 必殺技  time: 続く秒数
export const SPECIALS = {
  blaster: { name: 'メガトンホース', about: 'インクが減らず、太く連射！', time: 6, free: true },
  roller: { name: 'ギガローリング', about: '巨大ローラーが部屋を半周！', time: 2.4 },
  bucket: { name: 'ビッグウェーブ', about: '左右に波が広がる！', time: 1.3 },
  long: { name: 'ロングポールビーム', about: '遮蔽物もつらぬく！', time: 2.2 },
  gatling: { name: 'インクサイクロン', about: 'たつまきがぬり広げる！', time: 4.5 },
  umbrella: { name: 'ゲリラスコール', about: 'インクの大雨！', time: 5 },
  shotgun: { name: 'ケチャマヨスターマイン', about: 'ばくはつの連発！', time: 1.5 },
  vacuum: { name: 'ブラックホールバキューム', about: '敵もインクも吸って、大ばくはつ！', time: 2.6 },
  mortar: { name: 'タキタテメテオ', about: '大ばくはつを3つ！', time: 1 },
};
