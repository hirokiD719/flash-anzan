// みんなで使う状態と小さな道具
export const S = {
  G: null,             // 進行中のゲーム
  mode: 'menu',        // menu | play | break | pause | judge | over | fit(衣装の試着) | pick(ごほうびをえらぶ)
  back: 'play',        // 一時停止から戻る先
  ar: false,           // カメラ＋センサーで遊んでいるか
  story: null,         // ストーリーモードの受け口（story.js）
  vs: null,            // 友だちとの部屋
  inks: ['#ff7a1a', '#4d8dff', '#b6ec1b', '#ff5fa8'],   // [自分, ほかの人や敵…]
  clock: 0, firing: false, diving: false, ads: false, adsK: 0, recoil: 0, flash: 0,
};
export const $ = id => document.getElementById(id);
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const num = (x, a, b) => clamp(Number(x) || 0, a, b);      // 相手から届く数字は範囲を確かめる
export const turn = a => Math.atan2(Math.sin(a), Math.cos(a));     // 角度を -π〜π にそろえる
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const tell = (m, to) => S.vs?.link.send(m, to);
export const live = () => S.mode === 'play' || S.mode === 'break';
let msgTimer;
export function say(big, small = '', ms = 1600) {
  const m = $('msg');
  m.textContent = big;
  if (small) { const s = document.createElement('small'); s.textContent = small; m.append(s); }
  m.classList.remove('on'); void m.offsetWidth; m.classList.add('on');       // 出るたびに、はねて見せる
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => m.classList.remove('on'), ms);
}
export const hush = () => $('msg').classList.remove('on');
const PANELS = ['menu', 'select', 'sheet', 'pause', 'over', 'lobby', 'fit', 'pick'];
export function show(id) { if (id !== 'over') $('shr').hidden = true; for (const p of PANELS) $(p).hidden = p !== id; $('hud').hidden = !!id; if (id === 'over') $('why').style.setProperty('--n', Math.max(6, $('why').textContent.length)); }
