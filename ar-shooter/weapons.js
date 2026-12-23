// ブキの性能表。ここの数字を変えるだけで強さを調整できる。
//  cost:1回に使うインク(満タン=1)  gap:次までの秒数  size:ぬる半径(ラジアン)  dmg:ドローンへの威力
//  rival:ぬり対決で相手に与えるダメージ  body/head:撃ち合いのダメージ（ライフは100）
//  meter:選ぶ画面に出す目安 [ぬり, 攻撃, あつかいやすさ] 5段階
export const WEAPONS = {
  blaster: { name: 'ブラスター', about: '押している間、連射。まよったらこれ', kind: 'auto', cost: 1 / 30, gap: 0.12, size: 0.17, spread: 0.03, spin: 0, dmg: 1, rival: 10, body: 4, head: 8, zoom: 2, meter: [3, 3, 5] },
  roller: { name: 'ローラー', about: '押しながら向きを変えて、なぞってぬる。近い敵にも当たる', kind: 'roller', cost: 0.012, gap: 0.25, size: 0.13, dmg: 2, rival: 14, body: 14, head: 14, zoom: 0, meter: [5, 2, 4] },
  bucket: { name: 'バケツ', about: 'まとめてぶちまける。ねらいが少しずれても当たる', kind: 'bucket', cost: 0.15, gap: 0.55, size: 0.2, reach: 0.13, dmg: 4, rival: 30, body: 16, head: 16, zoom: 0, meter: [4, 4, 4] },
  long: { name: 'ロングショット', about: '押してため、離して撃つ。敵をつらぬき、線にぬる', kind: 'charge', cost: 0.18, gap: 0.2, size: 0.13, full: 0.9, dmg: 9, rival: 70, body: 50, head: 75, zoom: 3.2, meter: [2, 5, 1] },
  gatling: { name: 'ガトリング', about: '少し回してから超連射。弾はちらばる', kind: 'auto', cost: 1 / 60, gap: 0.065, size: 0.15, spread: 0.11, spin: 0.6, dmg: 1, rival: 6, body: 3, head: 4, zoom: 1.4, meter: [4, 4, 2] },
};
export const METERS = ['ぬり', '攻撃', 'かんたん'];
