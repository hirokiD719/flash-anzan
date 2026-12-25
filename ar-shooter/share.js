// 結果のシェア画像。1080×1350の1枚にまとめて、共有メニューから送る。カメラの映像と、友だちの名前は入れない
import { S, $ } from './state.js';
import { save, titleText } from './progress.js';
import { WEAPONS, MOP } from './weapons.js';
import { MODES } from './config.js';
import { heroPhoto, weaponPhoto } from './menu.js';
import { sfx, unlockAudio } from './sound.js';

const W = 1080, H = 1350, INK = '#17211f', PAPER = '#f6f8f3', SUN = '#ffd400', HEAD = 'Head,Pop,sans-serif', POP = 'Pop,sans-serif';
const home = () => new URL('./', location.href.split(/[?#]/)[0]).href;
const pic = src => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = src; });
let file = null, url = '', turn = 0;

function words(c, t, x, y, px, max, { font = HEAD, fill = PAPER, line = 0.2, align = 'center' } = {}) {     // はばに納まる大きさで、ふち付きの文字を書く
  c.font = `900 ${px}px ${font}`; const w = c.measureText(t).width; if (w > max) { px *= max / w; c.font = `900 ${px}px ${font}`; }
  c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (line) { c.lineWidth = px * line; c.strokeStyle = INK; c.strokeText(t, x, y); }
  c.fillStyle = fill; c.fillText(t, x, y); return Math.min(w, max);
}
function card(c, x, y, w, h, fill, r = 34) { c.beginPath(); c.roundRect(x, y + 10, w, h, r); c.fillStyle = INK; c.fill(); c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); }
function tilt(c, x, y, a, f) { c.save(); c.translate(x, y); c.rotate(a); f(); c.restore(); }

// 友だちが読む画像なので、「あなたの勝ち」は言いかえる
const title = (t, tool) => t === 'あなたの勝ち！' ? `${tool}で勝利！` : t === 'あなたの負け' ? 'くやしい負け…' : t;
async function draw(r) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = W; cv.height = H;
  const who = [titleText(), save.name].filter(Boolean), tool = r.wid === 'mop' ? MOP : WEAPONS[r.wid] || WEAPONS.blaster;
  r.why = title(r.why, tool.name);
  await Promise.all([document.fonts.load(`60px ${POP}`, who.join('') + tool.name + r.why), document.fonts.load(`60px ${HEAD}`, who.join('') + tool.name + r.why)]).catch(() => {});
  const { default: qrcode } = await import('./vendor/qrcode.min.js'), [hero, gun] = await Promise.all([pic(heroPhoto(r.color, r.happy, 1000)), pic(weaponPhoto(r.wid, 420, r.color))]);
  // 背景
  const cx = 540, cy = 640, bg = r.happy ? r.color : '#66769e'; c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = r.happy ? 'rgba(255,255,255,.26)' : 'rgba(255,255,255,.1)';
  for (let i = 0; i < 15; i++) { const a = i / 15 * Math.PI * 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * 1500, cy + Math.sin(a) * 1500); c.lineTo(cx + Math.cos(a + 0.209) * 1500, cy + Math.sin(a + 0.209) * 1500); c.fill(); }
  c.beginPath(); for (let i = 0; i < 240; i++) { const a = i / 240 * Math.PI * 2, q = 372 * (1 + 0.13 * Math.sin(a * 3 + 1) + 0.12 * Math.sin(a * 7 + 2) + 0.05 * Math.sin(a * 12)); c.lineTo(cx + Math.cos(a) * q * 1.06, cy + Math.sin(a) * q * 0.94); } c.fillStyle = PAPER; c.fill();
  const k = 850 / hero.height; c.drawImage(hero, cx - hero.width * k / 2, 222, hero.width * k, 850);
  // 題名
  tilt(c, 540, 88, -0.03, () => { const L = [...'INKROOM'], C = ['#ff7a1a', '#5ab4ff', '#c4f52a', '#ff7fb8']; c.font = `900 118px ${HEAD}`; const w = L.map(x => c.measureText(x).width + 6); let x = -w.reduce((a, b) => a + b) / 2; L.forEach((t, i) => { words(c, t, x + w[i] / 2, 0, 118, 999, { fill: C[i % 4], line: 0.26 }); x += w[i]; }); });
  tilt(c, 540, 174, -0.03, () => { c.fillStyle = INK; c.beginPath(); c.roundRect(-215, -29, 430, 58, 16); c.fill(); words(c, '〜ママに怒られる〜', 0, 2, 38, 400, { line: 0 }); });
  // モードの名前と、名札
  tilt(c, 150, 320, -0.09, () => { card(c, -118, -46, 236, 92, SUN, 24); words(c, r.mode, 0, 2, 40, 206, { fill: INK, line: 0 }); });
  if (who.length) tilt(c, 540, 892, 0, () => { c.font = `900 42px ${POP}`; const t = who.join('　'), w = Math.min(860, c.measureText(t).width) + 64; c.beginPath(); c.roundRect(-w / 2, -40, w, 80, 18); c.fillStyle = INK; c.fill(); c.lineWidth = 6; c.strokeStyle = PAPER; c.stroke(); words(c, t, 0, 2, 42, 860, { font: POP, fill: SUN, line: 0 }); });
  // 結果
  words(c, r.why, 540, 994, 96, 980, { fill: r.happy ? SUN : PAPER, line: 0.24 });
  // ブキ・点・QRコード
  card(c, 40, 1080, 1000, 226, PAPER, 40); c.drawImage(gun, 40, 1070, 236, 236);
  words(c, tool.name, 268, 1132, 46, 330, { fill: INK, line: 0, align: 'left' }); words(c, r.final, 268, 1222, 104, 330, { fill: r.color, line: 0.2, align: 'left' });
  const q = qrcode(0, 'M'); q.addData(home()); q.make(); const n = q.getModuleCount(), s = Math.floor(176 / (n + 2)), x0 = 1022 - s * n - 10, y0 = 1193 - s * n / 2; c.fillStyle = '#fff'; c.fillRect(x0 - s * 3, y0 - s * 3, s * (n + 6), s * (n + 6)); c.fillStyle = INK;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) c.fillRect(x0 + x * s, y0 + y * s, s, s);
  const m = (614 + x0 - s * 3) / 2; words(c, 'キミも', m, 1152, 40, 200, { fill: INK, line: 0 }); words(c, 'あそぼう！', m, 1202, 40, 200, { fill: INK, line: 0 }); words(c, '無料', m, 1256, 30, 200, { font: POP, fill: '#5c6b66', line: 0 });
  return cv;
}
const blobOf = cv => new Promise((ok, ng) => cv.toBlob(b => b ? ok(b) : ng(new Error('blob')), 'image/png'));
async function open() {
  const G = S.G; if (!G || S.mode !== 'over') return; unlockAudio(); sfx.tap(); const me = ++turn;
  file = null; $('shr').hidden = false; $('shrI').hidden = true; $('shrGo').disabled = true; $('shrN').textContent = '画像を作っています…';
  try {
    const o = $('over').classList, b = await blobOf(await draw({ why: $('why').textContent, final: $('final').dataset.to || $('final').textContent, happy: !o.contains('lost'), wid: G.wid, color: S.inks[0], mode: G.net ? MODES[G.kind].party || MODES[G.kind].name : MODES[G.kind].name }));
    if (me !== turn || $('shr').hidden) return;
    file = new File([b], 'inkroom.png', { type: 'image/png' }); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b);
    $('shrI').src = url; $('shrI').hidden = false; $('shrGo').disabled = false; $('shrGo').textContent = can() ? '画像を送る' : '画像を保存'; $('shrN').textContent = can() ? 'カメラの映像は入りません。送る画面から、写真に保存もできます。' : 'カメラの映像は入りません。';
  } catch (e) { console.error(e); if (me === turn) $('shrN').textContent = '画像を作れませんでした。もう一度ためしてください。'; }
}
const can = () => { try { return !!file && !!navigator.canShare?.({ files: [file] }); } catch { return false; } };
$('oShare').onclick = open;
$('shrBack').onclick = () => { sfx.tap(); turn++; $('shr').hidden = true; };
$('shrGo').onclick = () => {
  if (!file) return; sfx.ready();
  if (can()) navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') $('shrN').textContent = '送れませんでした。画像を長押しすると、保存できます。'; });
  else { const a = document.createElement('a'); a.href = url; a.download = 'inkroom.png'; a.click(); }
};
$('shrL').onclick = async () => {
  sfx.tap(); const link = home();
  if (navigator.share) return navigator.share({ title: 'INKROOM 〜ママに怒られる〜', url: link }).catch(() => {});
  try { await navigator.clipboard.writeText(link); $('shrN').textContent = 'ゲームのリンクをコピーしました。'; } catch { $('shrN').textContent = link; }
};
