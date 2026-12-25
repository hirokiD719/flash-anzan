// ブキの性能表。ここの数字を変えるだけで強さを調整できる。
//  cost:1回に使うインク(満タン=1)  gap:次までの秒数  size:ぬる半径(ラジアン)  dmg:ドローンや遮蔽物への威力
//  rival:ぬり対決で相手に与えるダメージ  body/head:撃ち合いのダメージ（ライフは100）
//  meter:選ぶ画面に出す目安 [ぬり, 攻撃, あつかいやすさ] 5段階  level:使えるようになるレベル
export const WEAPONS = {
  blaster: { name: 'ビショヌレオン', item: '水でっぽう', about: '押している間、連射。まよったらこれ', kind: 'auto', cost: 1 / 30, gap: 0.12, size: 0.17, spread: 0.03, spin: 0, dmg: 1, rival: 10, body: 4, head: 8, zoom: 2, meter: [3, 3, 5] },
  roller: { name: 'ケダマイーター', item: '粘着ローラー', about: '押しながら向きを変えて、なぞってぬる。近い敵にも当たる', kind: 'roller', cost: 0.012, gap: 0.25, size: 0.13, dmg: 2, rival: 14, body: 14, head: 14, zoom: 0, meter: [5, 2, 4] },
  bucket: { name: 'オフロード', item: '洗面器', about: 'まとめてぶちまける。ねらいが少しずれても当たる', kind: 'bucket', cost: 0.15, gap: 0.55, size: 0.2, reach: 0.13, dmg: 4, rival: 30, body: 16, head: 16, zoom: 0, meter: [4, 4, 4] },
  long: { name: 'モノホシュート', item: '物干しざお', about: '押してため、離して撃つ。敵をつらぬき、線にぬる', kind: 'charge', cost: 0.18, gap: 0.2, size: 0.13, full: 0.9, dmg: 9, rival: 70, body: 50, head: 75, zoom: 3.2, meter: [2, 5, 1] },
  gatling: { name: 'ネッタイヤ', item: '扇風機', about: '少し回ってから超連射。弾はちらばる', kind: 'auto', cost: 1 / 60, gap: 0.065, size: 0.15, spread: 0.11, spin: 0.6, dmg: 1, rival: 6, body: 3, head: 4, zoom: 1.4, meter: [4, 4, 2] },
  umbrella: { name: 'アマガサス', item: 'かさ', about: '「ひらく」で弾を防ぎ、とじて撃つ。防ぎすぎるとこわれる', kind: 'shot', guard: true, cost: 0.085, gap: 0.48, size: 0.115, spread: 0.13, reach: 0.05, pellets: 6, dmg: 4, rival: 24, body: 14, head: 20, zoom: 0, meter: [3, 3, 4], level: 2 },
  shotgun: { name: 'ケチャマゲドン', item: 'ケチャップ＆マヨ', about: '一度に8発。広がる弾で、まわりをまとめてぬる', kind: 'shot', cost: 0.1, gap: 0.6, size: 0.12, spread: 0.2, reach: 0.07, pellets: 8, dmg: 5, rival: 32, body: 18, head: 24, zoom: 1.4, meter: [4, 4, 3], level: 3 },
  vacuum: { name: 'ゴミクイーン', item: '掃除機', about: '押して敵のインクと弾を吸い、離してまとめて発射', kind: 'vacuum', cost: 0.14, gap: 0.3, size: 0.2, reach: 0.3, full: 1.8, dmg: 10, rival: 60, body: 45, head: 45, zoom: 0, meter: [4, 4, 3], level: 4 },
  mortar: { name: 'メシアガーレ', item: '炊飯器', about: '山なりに飛んで、着いた所で大ばくはつ', kind: 'mortar', cost: 0.2, gap: 0.85, size: 0.3, dmg: 6, rival: 40, body: 24, head: 24, zoom: 1.4, meter: [5, 4, 2], level: 6 },
};
// おかたづけ専用
export const MOP = { name: 'シラバックレー', item: 'モップ', kind: 'roller', erase: true, cost: 0.005, gap: 0.3, size: 0.15, dmg: 2, rival: 0, body: 0, head: 0, zoom: 0 };
export const METERS = ['ぬり', '攻撃', 'かんたん'];
for (const id in WEAPONS) WEAPONS[id].id = id;           // 撃つ音をえらぶのに使う
