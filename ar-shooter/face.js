// 顔の絵。頭の正面から映すように貼る（1mm = 1の座標で描く。右がプラス、下がプラス）
import * as THREE from './vendor/three.module.min.js';
const LINE = '#1a1220';
const LOOKS = {
  spark: { eye: 'sharp', brow: '#c0326e', mouth: 'grin', extra: 'tape' }, beat: { eye: 'round', mouth: 'cat', extra: 'star', lash: 1 }, cap: { eye: '', mouth: 'grin', lip: '#5b2a1c' }, cyber: { eye: '', mouth: 'smirk' },
  punk: { eye: 'sharp', brow: '#2b2230', mouth: 'fang', extra: 'paint', liner: 1 }, ninja: { eye: 'sharp', brow: '#2b2230', mouth: '' }, rider: { eye: '' , mouth: '' }, phantom: { eye: 'led', mouth: '', glow: 1 }, 
  chef: { eye: 'round', mouth: 'smirk' }, pirate: { eye: 'sharp', brow: '#2b2230', mouth: 'fang' }, astro: { eye: 'round', mouth: 'grin' }, frog: { eye: 'round', mouth: 'cat', lash: 1 }, shark: { eye: 'sharp', brow: '#2b3a55', mouth: 'fang' },
  witch: { eye: 'sharp', mouth: 'smirk', lash: 1, extra: 'star' }, knight: { eye: 'sharp', brow: '#8a5f1e', mouth: 'smirk' }, diver: { eye: 'round', brow: '#4a2a1c', mouth: 'grin', lip: '#5b2a1c' }, west: { eye: 'sharp', brow: '#2b1a14', mouth: 'smirk', extra: 'tape' },
  paint: { eye: 'round', mouth: 'cat', lash: 1, extra: 'star' }, tele: { eye: 'led', mouth: '', glow: 1 }, dino: { eye: 'round', brow: '#a86a1c', mouth: 'fang', extra: 'tape' }, rabbit: { eye: 'round', mouth: 'cat', lash: 1 }, cat: { eye: 'sharp', mouth: 'cat', lash: 1 },
  oni: { eye: 'sharp', brow: '#8088a8', mouth: 'fang', extra: 'paint' }, angel: { eye: 'round', mouth: 'smirk', lash: 1 }, devil: { eye: 'sharp', brow: '#2b1a2c', mouth: 'fang', liner: 1 }, hoops: { eye: 'round', brow: '#1a100c', mouth: 'grin', lip: '#3b1a10' }, disco: { eye: '', mouth: 'grin', lip: '#5b2a1c' }, royal: { eye: 'sharp', brow: '#b07a1c', mouth: 'smirk' },
  mama: { eye: 'mama', brow: '#5a2038', mouth: 'smirk', iris: '#12a89a', lash: 1 },
};
const mix = (c, d, t) => '#' + new THREE.Color(c).lerp(new THREE.Color(d), t).getHexString();
function draw(o, ink, st) {
  const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = 512; x.translate(256, 256); x.scale(1.024, 1.024); x.lineCap = x.lineJoin = 'round';
  const path = (d, fill, stroke, w) => { const p = new Path2D(d); if (fill) { x.fillStyle = fill; x.fill(p); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = w; x.stroke(p); } return p; };
  if (o.eye === 'led') {
    x.shadowColor = ink; x.shadowBlur = 22; const c = mix(ink, '#ffffff', 0.35);
    for (const s of [-1, 1]) { x.save(); x.scale(s, 1); if (st === 'shut') path('M38 -4 L132 -14', null, c, 9); else { path('M30 4 L138 -48 Q136 2 102 18 Q62 26 30 4 Z', c); path('M40 34 L52 34', null, c, 5); } x.restore(); }
    path('M-92 66 L-70 88 L-47 64 L-23 90 L0 66 L23 90 L47 64 L70 88 L92 66', null, c, 9); return cv;
  }
  const sharp = o.eye === 'sharp', mama = o.eye === 'mama', mad = st === 'shout', iris = mad ? '#e0203a' : o.iris || ink;
  if (o.extra === 'paint') for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.globalAlpha = 0.92; path('M168 44 L84 70 L92 80 L172 62 Z', ink); path('M166 72 L98 94 L108 102 L164 86 Z', ink); x.restore(); }
  if (o.eye) for (const s of [-1, 1]) {
    x.save(); x.scale(s, 1); x.translate(97, -14); x.scale(1.16, 1.2);
    if (st === 'shut' || st === 'smile' || st === 'sleep') {
      path(st === 'smile' ? 'M-44 12 Q-4 -34 46 2' : 'M-44 8 Q0 34 48 -2', null, LINE, 10); if (o.lash) path('M44 0 L60 -8 M36 8 L52 6', null, LINE, 6);
    } else {
      const lid = sharp ? 'M-46 10 Q-24 -22 20 -36 Q46 -40 54 -26 Q58 6 38 26 Q6 40 -22 30 Q-40 22 -46 10 Z' : mama ? 'M-44 6 Q-26 -26 14 -36 Q44 -38 56 -20 Q56 8 36 26 Q8 38 -18 30 Q-38 22 -44 6 Z' : 'M-42 8 Q-34 -34 6 -44 Q44 -44 52 -10 Q52 24 28 40 Q0 48 -24 36 Q-40 26 -42 8 Z';
      if (o.liner) path(lid, null, '#3a2640', 20);
      const w = path(lid, '#ffffff'); x.save(); x.clip(w);
      const g = x.createLinearGradient(0, -40, 0, 44), R = mad ? 0.68 : 1, ox = st === 'left' ? -14 * s : st === 'right' ? 14 * s : -2, rx = (sharp ? 25 : 28) * R, ry = (sharp ? 35 : 40) * R;
      g.addColorStop(0, mix(iris, '#160a20', 0.72)); g.addColorStop(0.45, mix(iris, '#160a20', 0.18)); g.addColorStop(1, mix(iris, '#ffffff', 0.55));
      const el = (cx, cy, a, b, f, sk, sw) => { x.beginPath(); x.ellipse(cx, cy, a, b, 0, 0, 7); if (f) { x.fillStyle = f; x.fill(); } if (sk) { x.strokeStyle = sk; x.lineWidth = sw; x.stroke(); } };
      el(ox, 0, rx, ry, g, mix(iris, '#120818', 0.78), 5); el(ox, 1, rx * 0.42, ry * 0.46, '#140a1a');
      x.globalAlpha = 0.55; el(ox, ry * 0.62, rx * 0.6, ry * 0.2, mix(iris, '#ffffff', 0.75)); x.globalAlpha = 1;
      const sh = x.createLinearGradient(0, -44, 0, -6); sh.addColorStop(0, 'rgb(70 50 110/.6)'); sh.addColorStop(1, 'rgb(70 50 110/0)'); x.fillStyle = sh; x.fillRect(-70, -50, 140, 50);
      el(ox - 9 * s, -14, 8.5, 10.5, '#fff'); el(ox + 9 * s, 14, 4.5, 5, '#fff'); x.restore();
      path(sharp ? 'M-50 13 Q-26 -26 20 -40 Q50 -46 66 -34 Q58 -30 56 -20 Q46 -32 20 -29 Q-20 -17 -50 13 Z' : mama ? 'M-48 9 Q-28 -31 14 -42 Q50 -46 76 -34 Q62 -26 59 -14 Q46 -30 14 -29 Q-22 -20 -48 9 Z' : 'M-46 10 Q-38 -40 6 -51 Q48 -52 70 -26 Q58 -22 55 -8 Q44 -37 6 -36 Q-28 -30 -46 10 Z', LINE);
      if (o.lash) path('M52 -30 L70 -46 M56 -18 L76 -26', null, LINE, 6); path(sharp ? 'M-6 35 Q26 36 42 24' : 'M-8 45 Q22 44 38 32', null, mix(LINE, '#a0556a', 0.45), 4.5);
      path(sharp ? 'M-22 -34 Q8 -52 38 -52' : 'M-26 -46 Q4 -64 36 -58', null, 'rgb(120 50 60/.4)', 3.5);
    }
    const by = st === 'smile' ? -14 : mad ? 10 : 0; x.translate(0, by); if (mad) { x.rotate(0.14); }
    if (o.brow) path(sharp ? 'M-46 -42 Q0 -66 62 -78 Q66 -72 60 -66 Q8 -50 -38 -28 Q-50 -32 -46 -42 Z' : st === 'smile' ? 'M-40 -58 Q4 -86 56 -66 Q18 -72 -34 -50 Q-44 -52 -40 -58 Z' : 'M-44 -46 Q4 -72 62 -80 Q20 -62 -36 -35 Q-48 -38 -44 -46 Z', o.brow); else path('M-30 -66 Q6 -82 46 -72', null, mix(ink, '#30101e', 0.45), 7);
    x.restore();
  }
  const lip = o.lip || '#7a2a35', m = mad ? 'yell' : st === 'sleep' ? 'snore' : st === 'smile' ? 'happy' : o.mouth, teeth = '#fffdf8';
  if (m === 'grin' || m === 'fang' || m === 'happy') {
    const shp = m === 'happy' ? 'M-46 86 Q0 100 46 86 Q38 134 0 136 Q-38 134 -46 86 Z' : 'M-38 96 Q8 106 62 80 Q56 126 14 130 Q-24 128 -38 96 Z', p = path(shp, '#6d1230'); x.save(); x.clip(p);
    path(m === 'happy' ? 'M-60 78 L60 78 L50 100 Q0 114 -50 100 Z' : 'M-44 88 L66 72 L62 92 Q14 116 -40 106 Z', teeth); path('M-20 142 Q6 104 40 128 L40 150 L-20 150 Z', '#ff6a86'); if (m === 'fang') path('M34 98 L42 116 L50 92 Z', teeth); x.restore(); path(shp, null, LINE, 5);
  } else if (m === 'yell') { const s = 'M-52 82 Q0 66 52 82 Q60 128 34 142 Q0 150 -34 142 Q-60 128 -52 82 Z', p = path(s, '#6d1230'); x.save(); x.clip(p); path('M-60 66 L60 66 L56 94 Q0 88 -56 94 Z', teeth); path('M-30 150 Q0 106 30 150 Z', '#ff6a86'); x.restore(); path(s, null, LINE, 6); }
  else if (m === 'snore') { const s = 'M-24 96 Q0 84 24 96 Q30 122 0 126 Q-30 122 -24 96 Z', p = path(s, '#6d1230'); x.save(); x.clip(p); path('M-18 130 Q0 104 18 130 Z', '#ff6a86'); x.restore(); path(s, null, LINE, 5); path('M22 118 Q34 128 27 140 Q19 138 22 118 Z', '#bfeaff', LINE, 3); }
  else if (m === 'cat') path('M-30 98 Q-16 114 0 100 Q16 114 34 94', null, lip, 6); else if (m === 'smirk') { path('M-28 104 Q8 116 40 94', null, lip, 7); path('M-6 122 Q8 126 18 121', null, 'rgb(150 60 60/.35)', 4); }
  if (o.extra === 'tape') { x.save(); x.translate(122, 62); x.rotate(-0.3); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-30, -10, 60, 20, 7); x.fill(); x.fillStyle = ink; x.fillRect(-10, -10, 20, 20); x.restore(); }
  if (o.extra === 'star') { x.fillStyle = ink; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2 + 0.2, r = i % 2 ? 9 : 20; x.lineTo(-118 + Math.cos(a) * r, 58 + Math.sin(a) * r); } x.fill(); }
  return cv;
}
export function faceSet(id, ink) {
  const o = LOOKS[id], set = { glow: o.glow }, all = [], one = st => { const t = new THREE.CanvasTexture(draw(o, ink, st)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; all.push(t); return t; };
  set.open = one('open'); set.shut = o.eye ? one('shut') : set.open;
  if (id === 'mama') for (const s of ['left', 'right', 'shout', 'smile', 'sleep']) set[s] = one(s);
  set.dispose = () => all.forEach(t => t.dispose()); return set;
}
