// 称号のことば。「前」と「後ろ」を1つずつえらんで、「前 の 後ろ」にする
// how: 条件をみたすともらえる（条件は progress.js の GOALS）  r: ガチャで出る（1=★ 2=★★ 3=★★★）
import { EMOTES } from './emotes.js';
import { COSTUMES } from './suits.js';
const got = list => Object.fromEntries(list.map(([id, name]) => [id, { name, how: id }]));
const luck = list => Object.fromEntries(list.flatMap(([r, words]) => Object.entries(words).map(([id, name]) => [id, { name, r }])));
export const PARTS = {
  f: { ...got([['first', 'はじめて'], ['pocket', 'おこづかい減額中'], ['praised', 'ママ公認'], ['boss', 'ボスたおし'], ['night', '夜ふかし'], ['midnight', 'まよなか'], ['gear', '準備ばんたん'], ['friend', 'なかよし'], ['champ', '負けずぎらい'], ['guilty', '反省ゼロ'], ['ace', '百発百中'], ['rich', 'お金持ち'], ['lv10', 'ベテラン'], ['lv20', '頂上'], ['gacha', '運だのみ'], ['tale1', '商店街'], ['paint1', 'いろどり'], ['tale2', '夜の学校'], ['tale3', '遊園地'], ['tale4', '朝いちばん'], ['stamp1', 'まいにち']]),
    ...luck([[1, { f_nebo: 'ねぼすけ', f_peko: 'はらぺこ', f_kutu: 'くつした片方', f_non: 'のんびり', f_hou: '放課後', f_niti: '日曜日', f_syuku: '宿題わすれ', f_ukka: 'うっかり' }],
      [2, { f_neon: 'ネオン', f_mami: 'インクまみれ', f_nege: '寝ぐせ', f_himi: '秘密', f_nazo: 'なぞ', f_arasi: '嵐', f_urami: '裏通り', f_sai: '最速' }],
      [3, { f_den: '伝説', f_uchu: '宇宙', f_kin: '黄金', f_unmei: '運命', f_mute: '無敵' }]]) },
  b: { ...got([['first', 'しんまい'], ['ninja', 'しのび足'], ['hide', 'かくれんぼ名人'], ['wall', 'かべぬり職人'], ['hunter', 'ドローンハンター'], ['boss5', 'ラスボス'], ['deep', '支配者'], ['dex', 'ものしり博士'], ['team', '相棒'], ['zone', '番人'], ['cart', 'おやつ配達員'], ['lucky', 'ひろいもの名人'], ['regular', 'あるじ'], ['tale1', '色のはこび手'], ['ducks', 'アヒルさがし名人'], ['tale2', '日直'], ['tale3', 'まいごの味方'], ['tale4', '大王の友だち'], ['lost', '落とし物係'], ['pops', '絶叫マスター'], ['wonder', '七不思議はかせ'], ['stamp2', '皆勤賞']]),
    ...luck([[1, { b_mina: '見習い', b_sanpo: 'おさんぽ係', b_neko: 'ねこ好き', b_oyatu: 'おやつ泥棒', b_hiru: '昼寝王', b_rusu: 'るすばん係', b_kuisi: 'くいしんぼう', b_hako: '段ボール係' }],
      [2, { b_eka: '絵かき', b_hero: 'ヒーロー', b_kaito: '怪盗', b_penki: 'ペンキ屋', b_snipe: 'スナイパー', b_sirei: '司令官', b_ten: '天才', b_dance: 'ダンサー' }],
      [3, { b_oja: '王者', b_master: 'インクマスター', b_kyuse: '救世主', b_legend: 'レジェンド', b_maou: '大魔王' }]]) },
};
// ガチャに入っている物 [種類, id, ★の数]
export const POOL = [...['f', 'b'].flatMap(k => Object.entries(PARTS[k]).filter(([, x]) => x.r).map(([id, x]) => [k, id, x.r])), ...Object.entries(EMOTES).filter(([, x]) => x.r).map(([id, x]) => ['e', id, x.r]), ...Object.entries(COSTUMES).filter(([, x]) => x.r).map(([id, x]) => ['c', id, x.r])];
export const nameOf = (k, id) => (k === 'e' ? EMOTES : k === 'c' ? COSTUMES : PARTS[k])[id]?.name || '';
