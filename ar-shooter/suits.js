// 衣装の一覧。level=そのレベルで使える  r=ガチャで出る（★の数）  tall=ぼうしなどで背が高い。形は models/ の同じ名前のファイル
export const COSTUMES = {
  spark: { name: 'スパーク', level: 1 }, beat: { name: 'ビート', level: 1 }, cap: { name: 'ストリート', level: 2 }, cyber: { name: 'サイバー', level: 3 },
  punk: { name: 'パンク', level: 4 }, ninja: { name: 'シノビ', level: 5 }, rider: { name: 'ライダー', level: 6 }, phantom: { name: 'ファントム', level: 7 },
  frog: { name: 'ケロッパ', level: 8 }, chef: { name: 'シェフ', tall: 1, level: 9 }, hoops: { name: 'ダンク', level: 10 }, west: { name: 'ウエスタン', level: 11 },
  cat: { name: 'ニャンコ', level: 12 }, paint: { name: 'アトリエ', level: 13 }, diver: { name: 'ダイバー', level: 14 }, tele: { name: 'テレビマン', tall: 1, level: 15 },
  witch: { name: 'ウィッチ', tall: 1, level: 16 }, knight: { name: 'ナイト', level: 18 },
  shark: { name: 'シャーク', r: 2 }, rabbit: { name: 'モコウサ', tall: 1, r: 2 }, pirate: { name: 'パイレーツ', r: 2 }, angel: { name: 'エンジェル', r: 2 }, devil: { name: 'デビル', r: 2 },
  dino: { name: 'ガオー', r: 3 }, oni: { name: 'オニ', r: 3 }, astro: { name: 'アストロ', r: 3 }, disco: { name: 'ディスコ', r: 3 }, royal: { name: 'キング', r: 3 },
};
export const PLAIN = 'spark';            // 最初の衣装
