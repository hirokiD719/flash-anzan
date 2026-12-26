// モード選択・そうび・マイページ
import * as fx from './fx.js';
import * as podium from './podium.js';
import * as home from './home.js';
import * as THREE from './vendor/three.module.min.js';
import { WEAPONS, METERS } from './weapons.js';
import { MODES, KINDS, SPECIALS } from './config.js';
import { save, store, levelOf, SKINS, GOALS, daily, reroll, titleText, owns, wearPart, tidy } from './progress.js';
import { PARTS } from './titles.js';
import { PAY, CARD } from './daily.js';
import { EMOTES, act as emote } from './emotes.js';
import * as mini from './mini.js';
import { onClose, COST } from './gacha.js';
import { S, $, show, calm } from './state.js';
import { room, photoScene, gunScene, gun, field, photo, enterAR, enterSensor, leaveAR, V, flat } from './view.js';
import { box } from './models.js';
import { makeCover, makeItem, loadGoods } from './goods.js';
import { loadPano, pano } from './pano.js';
import { figureReady, loadFigure } from './figure.js';
import { makeDrone, makeMama, loadMama } from './crew.js';
import { blobPath } from './ink.js';
import { finder, setAds, setFiring, setDive, clearThings } from './fight.js';
import { setInks, startSolo, dropFoe } from './rules.js';
import { dropMama } from './mama.js';
import { dropProp } from './special.js';
import { saved, dropDungeon } from './dungeon.js';
import { warm } from './areas.js';
import { dropMatch, makeWagon } from './match.js';
import { loadKing, kingReady } from './king.js';
import { loadDrones, loadAll } from './beast.js';
import { loadArms } from './arms.js';
import { drawBase } from './base.js';
import { makeMonster, makeDoor } from './monsters.js';
import { ROOMS } from './perks.js';
import { endVs, openRoom } from './party.js';
import { COSTUMES, PLAIN, makeCostume, standing, Wearer, snapView } from './costume.js';
import { startStory, chapter, progress } from './story.js';
import { load as loadWorld } from './world.js';
import { newCode, cleanCode } from './net.js';
import { sfx, unlockAudio } from './sound.js';
import { prepareMode } from './bgm.js';
import { startScan, stopScan, warmUp } from './qr.js';

const lv = () => levelOf().lv, open = x => (x.level || 1) <= lv(), worn = id => owns('c', id), how = x => x.r ? `ガチャで出る ${'★'.repeat(x.r)}` : `レベル${x.level}で使える`;
const PARTY = !window.claude;           // claude.ai の試遊ページでは通信できない
const make = (tag, text = '', cls = '') => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };

// ---- モードの絵（3Dモデルを写す） ------------------------------------
const art = {};
export function weaponPhoto(id, px = 208, color) {
  const a = 0.45, r = gun.root, keep = [r.position.clone(), r.rotation.clone(), r.visible];
  r.position.set(0, 0, 0); r.rotation.set(0, 0, 0); r.visible = true;
  if (color) gun.paint(color); gun.use(id); gun.level(0.8); if (id === 'umbrella') gun.open(0.6); r.updateMatrixWorld(true);
  const b = gun.bounds(id), m = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3());
  gun.hands.visible = gun.flash.visible = false;
  const url = photo(null, gunScene, [-3 * Math.cos(a), id === 'bucket' ? 2.2 : 1.1, -3 * Math.sin(a)], [m.x, m.y, m.z], Math.max(z.y, z.z * 0.93 + z.x * 0.4) * 1.08, px);
  r.position.copy(keep[0]); r.rotation.copy(keep[1]); r.visible = keep[2];
  gun.use(save.weapon);
  return url;
}
// 読みこみが終わったら、出ている絵をさしかえる
function swapArt(id) { const i = document.querySelector(`[data-mode=${id}] img`); if (i) i.src = art[id]; if (id === 'dungeon') $('soloArt').src = art[id]; if (chosen === id) $('sArt').src = art[id]; }
function drawArt() {
  const D = (kind, color, x, y, z, ry = 0) => { const m = makeDrone(kind, KINDS[kind].size, color); m.root.position.set(x, y, z); m.root.rotation.set(0.15, ry, 0.08); m.tick(0, 0, kind === 'core' ? 1 : 0); return m.root; };
  const at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
  const set = (id, span, parts, from = [0, 0.12, 1], mid = [0, 0, 0]) => { const g = new THREE.Group(); g.add(...parts); art[id] = photo(g, photoScene, from, mid, span); };
  const mon = (k, z, x, y, d, ry) => { const m = makeMonster(k, z, '#ff5fa8'); m.tick(0.02, 0, 0, { armor: true, fuse: 9 }); return at(m.root, x, y, d, ry); };
  const king = () => { const door = makeDoor({ ...ROOMS.last, name: 'まよなか', color: '#ffd400' }); door.open(0.25);
    set('dungeon', 2.35, [at(door.root, 0.05, 0.05, -0.8, 0.1), mon('king', 0.62, 0.02, 0.1, 0.2, 0.12), mon('sneaker', 0.34, -0.72, -0.62, 0.9, 0.5), mon('ghost', 0.34, 0.76, -0.5, 0.8, -0.4)]); };
  const fly = () => {
    set('stage', 1.95, [D('gunner', '#ffd21a', -0.12, 0.12, 0.3, 0.35), D('scout', '#ff5fa8', 0.55, -0.42, 0, -0.4), D('scout', '#b6ec1b', -0.6, -0.5, 0, 0.3)]);
    set('boss', 3.4, [D('core', '#ff5fa8', 0, 0.02, 0, 0.12), D('pod', '#ffd21a', -1.05, 0.95, -0.3, 0.3), D('pod', '#ffd21a', 1.1, -0.85, 0.3, -0.3)]);
    set('race', 2.6, [D('heavy', '#ff5fa8', 0.05, 0.2, 0, -0.35), D('scout', '#4d8dff', -0.6, -0.65, 0.6, 0.4)]);
    set('coop', 2.6, [at(makeItem(), 0, 0.45, 0.4, 0.6), at(makeCover('shelf', 1, 1.3).root, 0, 0.12, 0, 0.2), D('scout', '#ff5fa8', -0.8, 0.4, 0.2, 0.5), D('scout', '#4d8dff', 0.82, 0.5, 0.2, -0.5)], [0, 0.25, 1]);
    { const f = [0.8, -0.8].map(x => box(0.1, 1.5, 0.1, flat('#ffffff'), x, 0, 0)).concat([0.7, -0.7].map(y => box(1.7, 0.1, 0.1, flat('#ffffff'), 0, y, 0))); set('zone', 2.5, [...f, D('gunner', '#ffd21a', 0.62, 0.5, 0.4, -0.4), D('scout', '#ff5fa8', -0.45, -0.3, 0.5, 0.4)], [0.35, 0.15, 1]); }
  };
  king(); fly();
  const things = () => {
  set('duel', 1.75, [at(makeCover('box', 0.95, 1.2).root, -0.32, 0.5, 0, 0.35), at(makeCover('drum', 0.62, 1.2).root, 0.42, 0.58, 0.3, -0.2)], [0.1, 0.35, 1]);
  { const w = makeWagon(['#ff5fa8', '#4d8dff']); w.ink(0.4); w.root.rotation.y = 0.45; w.root.position.y = -0.3; set('cart', 1.95, [w.root], [0, 0.3, 1], [0, 0.02, 0]); }
  };
  things();
  loadPano('living').then(ok => { if (ok) { for (const o of [...room.children]) { o.traverse(x => x.geometry?.dispose()); room.remove(o); } room.add(pano('living').root); } });
  loadKing().then(() => { if (!kingReady()) return; king(); swapArt('dungeon'); });
  loadDrones().then(() => { fly(); ['stage', 'boss', 'race', 'coop', 'zone'].forEach(swapArt); return loadGoods(); }).then(() => { fly(); things(); king(); ['coop', 'duel', 'cart', 'dungeon'].forEach(swapArt); return loadAll(); }).then(() => { things(); king(); ['cart', 'dungeon'].forEach(swapArt); });
  const mom = () => { const mama = makeMama(); mama.pose(1, 1, 'shout', 0.1); mama.frame.visible = false; mama.root.rotation.y = -0.25;
    set('clean', 1.45, [mama.root], [0, 0.05, 1], [0.02, 1.5, 0]); };
  mom(); loadMama().then(() => { if (figureReady('mama')) { mom(); swapArt('clean'); } });
  gun.paint('#ff5fa8'); art.paint = weaponPhoto('blaster', 300); gun.paint(S.inks[0]);
  loadArms(gun, save.weapon).then(() => {      // ブキの絵を新しい形で写し直す
    for (const k in art) if (k.startsWith('w-')) delete art[k];
    if (S.mode === 'menu') { gun.paint('#ff5fa8'); art.paint = weaponPhoto('blaster', 300); gun.paint(S.inks[0]); swapArt('paint'); label(); if (!$('arms').hidden) drawArms(); }
  });
}
function tile(id) {
  const m = MODES[id], b = make('button', '', 'tile'), [svg, p] = ['svg', 'path'].map(t => document.createElementNS('http://www.w3.org/2000/svg', t));
  b.type = 'button'; b.dataset.mode = id; b.style.setProperty('--c', m.color);
  svg.setAttribute('viewBox', '0 0 100 100'); p.setAttribute('d', blobPath()); svg.append(p);
  const img = make('img'); img.alt = ''; img.src = art[id];
  const s = make('span'); s.append(make('strong', tab === 'party' ? id === 'dungeon' ? '協力\nダンジョン' : m.party || m.name : id === 'dungeon' ? 'ストーリー\nモード' : m.name), make('small', { dungeon: tab === 'party' ? '2〜4人・全10部屋' : chapter(), paint: tab === 'party' ? '2〜4人' : '90秒', stage: 'ステージ制', boss: `Lv.${save.best.boss + 1}`, clean: '60秒', duel: '2人', race: '2〜4人', zone: tab === 'party' ? '2〜4人' : `Lv.${save.best.zone + 1}`, cart: tab === 'party' ? '2〜4人' : `Lv.${save.best.cart + 1}`, coop: '2〜4人' }[id]));
  b.append(svg, img, s);
  return b;
}
let tab = 'solo', at = 'menu';          // at: 遊び終わったときにもどる画面
const dress = () => home.wear(save.suit, SKINS[save.skin]?.color || '#ff7a1a');
function drawHub() {
  const l = levelOf(), d = daily(), next = d.list.find(x => !x.done);
  $('lvN').textContent = l.lv; $('lvBar').style.width = l.now / l.next * 100 + '%';
  $('meN').textContent = save.name || 'ななし'; $('plate').textContent = titleText() || '称号をえらぶ'; $('gachaB').classList.toggle('can', save.bank >= COST);
  $('daily').classList.toggle('done', !next); $('dailyT').textContent = next ? next.t : 'ぜんぶ達成！'; $('dailyX').replaceChildren(...d.list.map(x => make('i', '', x.done ? 'on' : '')));
  $('coinN').textContent = save.bank; $('soloArt').src = art.dungeon; $('soloN').textContent = saved() ? `つづき ${saved().floor}部屋目` : ''; label(); dress();
  for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.tab === tab);
  $('tiles').replaceChildren(...Object.keys(MODES).filter(k => tab === 'solo' ? MODES[k].solo : MODES[k].max).map(tile));
  $('joinF').hidden = tab !== 'party';
}
// stay: 続けて別の画面（ロビーなど）を出すとき
export function goMenu(stay) {
  $('appNote').hidden = true;
  endVs(); endFit(); dropMatch(); dropDungeon(); clearThings(); dropMama(); dropProp();
  if (S.G) for (const f of S.G.foes.values()) dropFoe(f);
  fx.reset(); if (S.G) fx.curtain(S.inks[0]); S.G = null; S.mode = 'menu'; podium.drop(); prepFace();
  leaveAR(); setAds(false); setFiring(false); setDive(false); finder.stop();
  setInks(['#ff7a1a', '#4d8dff', '#b6ec1b', '#ff5fa8']); field.clear(); $('ink').replaceChildren(); gun.use(save.weapon);
  if (stay === true) return;
  drawHub(); if ($('title').hidden) go(at); else show('title');
}
// ホームとモード選択を行き来する
function go(id) { at = id; show(id); const r = $('rays'); r.style.setProperty('--c', SKINS[save.skin]?.color || '#ff7a1a'); r.className = id === 'menu' ? 'on home' : ''; }
function pickMode(t) { unlockAudio(); sfx.tap(); tab = t; if (t === 'party') warmUp().catch(() => {}); $('note2').textContent = ''; drawHub(); go('select'); }
$('goSolo').onclick = () => pickMode('solo'); $('goParty').onclick = () => pickMode('party'); $('goParty').disabled = !PARTY;
$('selBack').onclick = () => { sfx.tap(); go('menu'); }; $('heroB').onclick = () => { unlockAudio(); sfx.ready(); home.cheer(); };

// ---- 始める前の画面 --------------------------------------------------
let chosen = 'paint', cont = false;
const drawRun = () => { drawBase(true, cont); $('sCont').setAttribute('aria-pressed', cont); $('sNew').setAttribute('aria-pressed', !cont); $('sRunNote').textContent = cont ? `ブキ：${WEAPONS[saved().weapon].name}${saved().night > 1 ? `　${saved().night}周目` : ''}` : '今の続きは消えます'; };
$('sCont').onclick = () => { cont = true; sfx.tap(); tale ? drawTale() : drawRun(); }; $('sNew').onclick = () => { cont = false; sfx.tap(); tale ? drawTale() : drawRun(); };
// ストーリーモードの画面には、「ストーリー」と「腕だめし」（10部屋の戦い）がある
let tale = false;
const drawTale = () => { $('sCont').setAttribute('aria-pressed', cont); $('sNew').setAttribute('aria-pressed', !cont); $('sRunNote').textContent = cont ? chapter() : 'お話の最初から。今の続きは消えます'; };
function pickTale(on) {
  tale = on; $('sTaleB').setAttribute('aria-pressed', on); $('sTryB').setAttribute('aria-pressed', !on); const m = MODES.dungeon, run = on ? progress() : saved();
  $('sAbout').textContent = on ? '色をとられた街を歩いて、色をとりもどすお話。最終章では、屋根裏のおもちゃ箱へ。' : m.about; $('sBest').textContent = on ? save.story.done ? `第${save.story.done}章クリア！` : '' : save.best.dungeon ? save.best.dungeon >= 10 ? 'クリアずみ！' : `最高 ${save.best.dungeon}部屋目` : '';
  $('sNote').textContent = on ? 'ブキは「ビショヌレオン」で遊びます。カメラは使いません。左のスティックで歩き、体の向きか、画面の右側をなぞって見回します。気分が悪くなったら、休んでください。' : NOTE; $('sRun').hidden = !run; cont = !!run; drawBase(!on, cont); $('sArms').hidden = on;
  if (run) { $('sCont').textContent = on ? run.done && run.step === 'free' ? '街を散歩' : 'つづきから' : `つづき（${run.floor}部屋目）`; on ? drawTale() : drawRun(); }
}
const NOTE = $('sNote').textContent; $('sTaleB').onclick = () => { sfx.tap(); pickTale(true); }; $('sTryB').onclick = () => { sfx.tap(); pickTale(false); };
function openSheet(id) {
  chosen = id;
  const m = MODES[id], party = tab === 'party', best = !party && save.best[id];
  $('sheet').style.setProperty('--c', m.color);
  $('sArt').src = art[id]; document.querySelector('#sArtB path').setAttribute('d', blobPath()); $('sName').textContent = party ? m.party || m.name : m.name; $('sAbout').textContent = party && m.team || m.about;
  $('sBest').textContent = best ? { paint: `自己ベスト ${best}%`, stage: `自己ベスト ${best.toLocaleString()}点`, boss: `Lv.${best}までクリア`, zone: `Lv.${best}までクリア`, cart: `Lv.${best}までクリア`, dungeon: best >= 10 ? 'クリアずみ！' : `最高 ${best}部屋目`, clean: `自己ベスト ${best}%` }[id] : '';
  $('goAR').hidden = $('sNote').hidden = party; $('mkRoom').hidden = !party;
  const run = id === 'dungeon' && !party && saved(); $('sRun').hidden = !run; cont = !!run; if (run) { $('sCont').textContent = `つづき（${run.floor}部屋目）`; drawRun(); }
  if (id === 'dungeon') warm(run?.floor || 1);
  drawBase(id === 'dungeon', cont); $('sArms').hidden = id === 'clean'; $('note').textContent = '';
  const st = id === 'dungeon' && !party; tale = false; $('sTale').hidden = !st; if (st) { $('sName').textContent = 'ストーリーモード'; pickTale(true); loadWorld(progress()?.zone || 'house').catch(() => {}); } else $('sNote').textContent = NOTE;
  show('sheet'); prepareMode(id);
}
async function startAR() {
  unlockAudio();
  $('note').textContent = ''; if (tale) { const c = cont; await enterSensor(); if (S.mode !== 'menu' || $('sheet').hidden) return leaveAR(); return startStory(c); }
  const b = $('goAR'), old = b.textContent;
  b.disabled = true; b.textContent = 'カメラを準備しています…';
  const err = await enterAR();
  b.disabled = false; b.textContent = old;
  if (S.mode !== 'menu' || $('sheet').hidden) return leaveAR();
  if (err) $('note').textContent = err;
  else startSolo(chosen, cont);
}
$('goAR').onclick = startAR;
export const startPlain = () => { unlockAudio(); tale ? startStory(cont) : startSolo(chosen, cont); };      // カメラなし（?debug の試験用）
$('mkRoom').onclick = () => { unlockAudio(); openRoom(chosen, newCode()); };
$('sBack').onclick = () => { sfx.tap(); go('select'); };
$('tiles').onclick = e => { const b = e.target.closest('button'); if (b) { unlockAudio(); sfx.tap(); openSheet(b.dataset.mode); } };
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) pickMode(b.dataset.tab); };
$('tabs').hidden = !PARTY;
$('joinF').onsubmit = e => {
  e.preventDefault(); unlockAudio();
  const c = cleanCode($('codeIn').value);
  $('note2').textContent = c.length < 6 ? '6文字のコードを入れてください。' : '';
  if (c.length === 6) { $('codeIn').blur(); openRoom(null, c); }
};
// 招待QRコードをカメラで読み取って、そのまま入る
$('scanB').onclick = async () => {
  unlockAudio(); sfx.tap(); $('codeIn').blur(); $('note2').textContent = ''; $('scan').hidden = false; $('qNote').textContent = 'カメラを準備しています…';
  const err = await startScan(code => { $('scan').hidden = true; sfx.ready(); navigator.vibrate?.(60); openRoom(null, code); }, t => { $('qNote').textContent = t; });
  if (err) { stopScan(); $('scan').hidden = true; $('note2').textContent = err; } else if (!$('scan').hidden) $('qNote').textContent = '友だちの画面のQRコードを、わくに入れてください';
};
$('qBack').onclick = () => { stopScan(); $('scan').hidden = true; };
$('title').onclick = () => { unlockAudio(); sfx.splat(); $('title').hidden = true; drawHub(); go('menu'); home.cheer(); fx.curtain('#ff7a1a', 0.9); prepFace(); };
// リンクから来た人。スマホのブラウザで開いたときは、アプリで入る方法も伝える
export const invited = code => { $('title').hidden = true; $('appNote').hidden = matchMedia('(display-mode: standalone)').matches || !!navigator.standalone || !navigator.maxTouchPoints; openRoom(null, code); };

// ---- そうび（ブキとインクの色） ----------------------------------------
// 上に、えらんだ物を大きく見せて、下に全部をならべる。まだ使えない物も、さわると中身が見られる
let kind = 'rack', seen = {}, rail = null;      // rail: 衣装の何ページ目か
const item = (id, on, ok, level, cls = '') => { const b = make('button', '', (ok ? '' : 'no ') + (seen[kind] === id ? 'see ' : '') + cls); b.type = 'button'; b.dataset.id = id; b.setAttribute('aria-pressed', on); if (!ok) b.append(make('small', `Lv.${level}`)); return b; };
function drawArms() {
  for (const b of $('aTabs').children) { b.setAttribute('aria-pressed', b.dataset.tab === kind); $(b.dataset.tab).hidden = b.dataset.tab !== kind; }
  mini.set(null); $('sNav').hidden = kind !== 'suits'; $('fitB').hidden = kind !== 'suits' || S.mode !== 'menu' || !!S.vs || !PARTY;
  let img = make('img'); const t = make('div'); img.alt = '';
  if (kind === 'emotes') {
    const id = seen.emotes ??= save.emote, e = EMOTES[id], ok = owns('e', id); img = $('aEmo') || Object.assign(make('canvas'), { id: 'aEmo' }); mini.set(img, home.show(id));
    t.append(make('strong', e.name), make('p', '勝ったときに、結果の画面でおどります。ホームでさわっても見られます。'), make('small', ok ? save.emote === id ? 'つけています' : 'もっています' : `ガチャで出る ${'★'.repeat(e.r)}`, 'sp'));
    $('emotes').replaceChildren(...Object.entries(EMOTES).map(([k, x]) => { const has = owns('e', k), b = item(k, k === save.emote, has, 0), i = make('img'); i.alt = ''; i.src = emoArt(k); b.setAttribute('aria-label', x.name); b.prepend(i); if (!has) b.querySelector('small').textContent = '★'.repeat(x.r); return b; }));
  } else if (kind === 'rack') {
    const id = seen.rack ??= save.weapon, w = WEAPONS[id], m = make('div', '', 'm'), wp = k => art['w-' + k] ||= weaponPhoto(k); img.src = wp(id);
    METERS.forEach((x, i) => { const s = make('span', x), v = make('i'); v.style.setProperty('--v', w.meter[i] * 20 + '%'); s.append(v); m.append(s); });
    t.append(make('strong', w.name), make('small', w.item, 'it'), make('p', w.about), m, make('small', open(w) ? `必殺技：${SPECIALS[id].name}` : `レベル${w.level}で使える`, 'sp'));
    $('rack').replaceChildren(...Object.entries(WEAPONS).map(([k, x]) => { const b = item(k, k === save.weapon, open(x), x.level), i = make('img'); i.alt = ''; i.src = wp(k); b.setAttribute('aria-label', `${x.name}（${x.item}）`); b.prepend(i); return b; }));
  } else if (kind === 'skins') {
    const id = seen.skins ??= save.skin, s = SKINS[id]; img.src = suitPhoto(save.suit, s.color || '#ff7a1a', 480);
    t.append(make('strong', s.name), make('p', id ? 'ほかの人の色と似ているときは、別の色になります。' : '対戦のたびに、色が変わります。')); if (!open(s)) t.append(make('small', `レベル${s.level}で使える`, 'sp'));
    $('skins').replaceChildren(...Object.entries(SKINS).map(([k, x]) => { const b = item(k, k === save.skin, open(x), x.level), dot = make('i');
      dot.style.background = x.fx === 1 ? 'conic-gradient(#ff5f5f,#ffd21a,#5ff0b0,#5ab4ff,#c77bff,#ff5f5f)' : x.fx === 2 ? 'linear-gradient(135deg,#fff0a8,#f0a010 55%,#ffe27a)' : x.color || 'conic-gradient(#ff7a1a 25%,#4d8dff 0 50%,#b6ec1b 0 75%,#ff5fa8 0)'; b.prepend(dot); if (open(x)) b.append(make('span', x.name)); return b; }));
  } else {
    const id = seen.suits ??= save.suit, s = COSTUMES[id], col = SKINS[save.skin]?.color || '#ff7a1a'; img.src = suitPhoto(id, col, 480);
    t.append(make('strong', s.name), make('p', 'ホームと、「撃ち合い」で相手のカメラに映る姿です。')); if (!worn(id)) t.append(make('small', how(s), 'sp'));
    const all = Object.entries(COSTUMES), n = innerWidth > innerHeight ? 10 : innerHeight < 700 ? 8 : 12, pages = Math.ceil(all.length / n); rail ??= Math.floor(Object.keys(COSTUMES).indexOf(id) / n); rail = (rail + pages) % pages;
    $('sPage').textContent = `${rail + 1} / ${pages}`; $('sHave').textContent = `${all.filter(([k]) => worn(k)).length}/${all.length}着`;
    $('suits').replaceChildren(...all.slice(rail * n, rail * n + n).map(([k, x]) => { const b = item(k, k === save.suit, worn(k), x.level), i = make('img'); i.alt = ''; i.src = suitArt(k); b.setAttribute('aria-label', x.name); b.prepend(i); if (worn(k)) b.append(make('span', x.name)); else if (x.r) b.querySelector('small').textContent = '★'.repeat(x.r);
      if (!figureReady(k)) loadFigure(k).then(() => { if (figureReady(k) && kind === 'suits' && !$('arms').hidden) { clearTimeout(redo); redo = setTimeout(drawArms, 60); } }); return b; }));
  }
  $('aView').replaceChildren(img, t); label();
}
let redo = 0;
$('sPrev').onclick = () => { sfx.tap(); rail--; drawArms(); }; $('sNext').onclick = () => { sfx.tap(); rail++; drawArms(); };
$('aTabs').onclick = e => { const b = e.target.closest('button'); if (b) { sfx.tap(); kind = b.dataset.tab; seen = {}; rail = null; drawArms(); } };
// 衣装：撃ち合いで、相手のカメラに映る自分の姿
function suitPhoto(id, color = '#ff7a1a', px = 240) {
  const c = makeCostume(id, color), g = new THREE.Group(), p = standing();
  p[16].set(-0.42, 0.12, 0.1); p[14].set(-0.4, -0.14, 0.04); c.pose(p, 1, new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)); g.add(c.root); g.rotation.y = -0.3;
  const url = photo(g, photoScene, [0, 0.12, 1], [0, COSTUMES[id].tall ? 0 : -0.12, 0], COSTUMES[id].tall ? 2.2 : 1.95, px); c.dispose(); return url;
}
const POSE = { hop: 0.2, guts: 0.7, banzai: 0.31, wave: 0.2, march: 0.22, robot: 0.3, guitar: 0.2, spin: 0.3, kick: 0.17, proud: 0, flip: 0.62, break: 0.2, float: 0.8 };
const emoArt = id => art[`e-${id}-${save.suit}-${figureReady(save.suit)}`] ||= (() => { const c = makeCostume(save.suit, '#ff7a1a'), g = new THREE.Group(), p = standing(), up = new THREE.Vector3(); emote(id, p, POSE[id], 0, up); c.pose(p, 1, up, new THREE.Vector3(0, 0, 1), 0, { mood: 'smile' }); g.add(c.root); g.rotation.y = -0.2; const y = id === 'flip' ? 0.3 : id === 'break' ? -0.2 : -0.35, url = photo(g, photoScene, [0, 0.1, 1], [0, y, 0], 2.2, 220, 0.6); c.dispose(); return url; })();
// 必殺技のカットインに出す顔
function prepFace() { const id = save.suit; loadFigure(id).then(() => { if (S.mode === 'menu' && id === save.suit && figureReady(id) && !fx.hasFace(id)) fx.setFace(id, suitArt(id)); }); }
// シェア画像のキャラ。勝ったときはエモート、負けたときはしょんぼり
export function heroPhoto(color, happy, px) {
  const id = save.emote, c = makeCostume(save.suit, color), g = new THREE.Group(), p = standing(), up = new THREE.Vector3(0, 1, 0), tilt = new THREE.Quaternion();
  if (happy) emote(id, p, POSE[id], 0, up); else { podium.sulk(p, 0); tilt.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.42); }
  c.pose(p, 1, up, new THREE.Vector3(0, 0, 1), 0, happy ? { mood: 'smile' } : { head: tilt, mood: 'shut' }); g.add(c.root); g.rotation.y = -0.2;
  const top = COSTUMES[save.suit].tall ? 0.12 : 0, y = top + (!happy ? -0.45 : id === 'flip' ? 0.3 : id === 'break' ? -0.2 : -0.35), url = photo(g, photoScene, [0, 0.1, 1], [0, y, 0], (happy ? 2.4 : 2.2) + top * 2, px, 0.9); c.dispose(); return url;
}
const suitArt = id => art[`s-${id}-${figureReady(id)}`] ||= suitPhoto(id);
// 試着：カメラにうつった人に衣装を重ねる。レベルが足りない衣装もためせる
let fit = null, front = true;
const nextSuit = d => { const k = Object.keys(COSTUMES), id = k[(k.indexOf(fit.id) + d + k.length) % k.length]; wearFit(id); };
function wearFit(id) {
  fit.w?.drop(); fit.id = id; fit.w = new Wearer(id, S.inks[0]); $('fName').textContent = COSTUMES[id].name;
  const ok = worn(id); $('fUse').disabled = !ok; $('fUse').textContent = ok ? 'これにする' : how(COSTUMES[id]);
}
async function startFit() {
  unlockAudio(); const me = fit = { id: save.suit, w: null }; S.mode = 'fit';
  $('arms').hidden = true; show('fit'); $('fNote').textContent = 'カメラを準備しています…'; wearFit(save.suit);
  let err = await enterAR(front);
  if (fit === me && !err) { $('fNote').textContent = '動きを読み取るAIを読みこんでいます…（はじめは約20MB）'; try { await finder.load(); } catch { err = 'AIを読みこめませんでした。電波のよい所でもう一度ためしてください。'; } }
  if (fit !== me) { if (S.mode === 'menu') leaveAR(); return; }
  $('fNote').textContent = err || '少しはなれて、体をうつしてください';
  if (!err) { finder.mirror = front; finder.start(() => ({ ...V, cap: snapView() })); }
}
export function updateFit(dt) { if (fit?.w && S.mode === 'fit') { fit.w.update(dt, finder, false); if (fit.w.suit.root.visible) $('fNote').textContent = ''; } }
function endFit() { if (!fit) return; fit.w?.drop(); fit = null; finder.stop(); finder.mirror = false; leaveAR(); S.mode = 'menu'; }
$('fitB').onclick = startFit;
$('fPrev').onclick = () => { sfx.tap(); nextSuit(-1); }; $('fNext').onclick = () => { sfx.tap(); nextSuit(1); };
$('fFlip').onclick = () => { front = !front; endFit(); startFit(); };
$('fUse').onclick = () => { save.suit = fit.id; store(); sfx.ready(); goMenu(); openArms('suits'); };
$('fBack').onclick = () => { goMenu(); openArms('suits'); };
function label() {
  for (const b of document.querySelectorAll('.arms')) {
    if (b.id === 'lArms' || b.id === 'oArms') { b.textContent = `ブキ：${WEAPONS[save.weapon].name}`; continue; }
    if (S.mode !== 'menu') continue;
    const i = make('img'); i.alt = ''; i.src = art['w-' + save.weapon] ||= weaponPhoto(save.weapon); b.replaceChildren(i, make('span', WEAPONS[save.weapon].name)); b.setAttribute('aria-label', `ブキを変える：${WEAPONS[save.weapon].name}`);
  }
}
function openArms(k) { sfx.tap(); kind = typeof k === 'string' ? k : 'rack'; seen = {}; rail = null; drawArms(); $('arms').hidden = false; }
document.querySelectorAll('.arms,#navArms').forEach(b => b.onclick = openArms);
const choose = (box, all, set, ok = id => open(all[id])) => { $(box).onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id; seen[box] = id; if (ok(id)) set(id); else sfx.empty(); drawArms(); }; };
choose('rack', WEAPONS, id => { save.weapon = id; store(); sfx.ready(); });
choose('skins', SKINS, id => { save.skin = id; store(); sfx.splat(); });
choose('suits', COSTUMES, id => { save.suit = id; store(); sfx.ready(); prepFace(); }, worn);
$('emotes').onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = seen.emotes = b.dataset.id; if (owns('e', id)) { save.emote = id; store(); sfx.ready(); } else sfx.tap(); drawArms(); };
$('aBack').onclick = () => { mini.set(null); sfx.tap(); $('arms').hidden = true; if (S.mode === 'menu' && !S.vs) { dress(); $('rays').style.setProperty('--c', SKINS[save.skin]?.color || '#ff7a1a'); } };

// ---- マイページ ------------------------------------------------------
let page = 'recs', side = 'f', why = '', leaf = 0;
const LEAF = 15, words = () => { const all = Object.keys(PARTS[side]), rank = id => owns(side, id) ? 0 : PARTS[side][id].how ? 1 : 2; return all.sort((a, b) => rank(a) - rank(b)); };
function drawTitle() {
  const list = words(), pages = Math.ceil(list.length / LEAF), on = side === 'f' ? save.tf : save.tb; leaf = (leaf + pages) % pages; why ||= on;
  $('tF').textContent = PARTS.f[save.tf]?.name || '？'; $('tB').textContent = PARTS.b[save.tb]?.name || '？'; $('tF').setAttribute('aria-pressed', side === 'f'); $('tB').setAttribute('aria-pressed', side === 'b');
  const x = PARTS[side][why], has = x && owns(side, why); $('tHow').textContent = !x ? '遊ぶと、ことばがもらえます' : x.how ? `${has ? x.name : '？？？'}：${GOALS[why][0]}` : has ? `${x.name}：ガチャ ${'★'.repeat(x.r)}` : `ガチャで出る ${'★'.repeat(x.r)}`;
  $('tlist').replaceChildren(...Array.from({ length: LEAF }, (_, i) => list[leaf * LEAF + i]).filter(Boolean).map(id => { const w = PARTS[side][id], ok = owns(side, id), b = make('button', ok ? w.name : w.how ? '？？？' : 'ガチャ', (ok ? '' : 'no') + (why === id ? ' see' : '')); b.type = 'button'; b.dataset.id = id; b.setAttribute('aria-pressed', on === id); return b; }));
  $('tPage').textContent = `${leaf + 1} / ${pages}`; $('tHave').textContent = `${side === 'f' ? '前' : '後ろ'} ${list.filter(id => owns(side, id)).length}/${list.length}`;
}
const flip = d => () => { sfx.tap(); leaf += d; drawTitle(); }, half = k => () => { sfx.tap(); side = k; why = ''; leaf = 0; drawTitle(); };
$('tPrev').onclick = flip(-1); $('tNext').onclick = flip(1); $('tF').onclick = half('f'); $('tB').onclick = half('b');
$('tMix').onclick = () => { for (const k of ['f', 'b']) { const a = Object.keys(PARTS[k]).filter(id => owns(k, id)); if (a.length) wearPart(k, a[Math.floor(Math.random() * a.length)]); } store(); sfx.spready(); why = ''; leaf = 0; drawTitle(); drawHub(); };
function openMe() {
  const n = save.n, l = levelOf(), b = save.best;
  for (const x of $('mTabs').children) { x.setAttribute('aria-pressed', x.dataset.tab === page); $(x.dataset.tab).hidden = x.dataset.tab !== page; }
  $('nameIn').value = save.name; $('pLvN').textContent = l.lv; $('pLv').textContent = `次のレベルまで あと${l.next - l.now}`;
  const ttl = page === 'tlist'; $('meT2').hidden = ttl; $('tNow').hidden = $('tHow').hidden = $('tNav').hidden = !ttl; if (ttl) drawTitle();
  $('recs').replaceChildren(...[['腕だめし', b.dungeon ? n.dungeon ? `クリア${n.dungeon}回` : `${b.dungeon}部屋目` : '--'], ['ぬりバトル', b.paint + '%'], ['ドローン防衛', b.stage.toLocaleString() + '点'], ['ボスバトル', b.boss ? `Lv.${b.boss}` : '--'], ['おかたづけ', b.clean + '%'], ['エリアバトル', b.zone ? `Lv.${b.zone}` : '--'], ['おやつワゴン', b.cart ? `Lv.${b.cart}` : '--'], ['撃墜した数', n.kills + '機'], ['ママに見つかった', n.caught + '回']].map(([k, v]) => { const d = make('div'); d.append(make('small', k), make('b', v)); return d; }));
  $('mypage').hidden = false;
}
$('mTabs').onclick = e => { const b = e.target.closest('button'); if (b) { sfx.tap(); page = b.dataset.tab; openMe(); } };
$('meB').onclick = $('navMe').onclick = () => { sfx.tap(); page = 'recs'; why = ''; openMe(); };
$('confB').onclick = () => { sfx.tap(); $('cNote').textContent = ''; $('conf').hidden = false; }; $('cBack').onclick = () => { sfx.tap(); $('conf').hidden = true; };
$('nameIn').onchange = () => { save.name = $('nameIn').value.trim().slice(0, 8); store(); drawHub(); };
$('tlist').onclick = e => { const b = e.target.closest('button'); if (b) { why = b.dataset.id; if (owns(side, why)) { wearPart(side, why); store(); sfx.ready(); drawHub(); } else sfx.tap(); drawTitle(); } };
$('plate').onclick = () => { sfx.tap(); page = 'tlist'; side = 'f'; why = ''; leaf = 0; openMe(); };
onClose(() => { drawHub(); });
// ---- デイリーミッション ----------------------------------------------
function drawDays() {
  const d = daily(); $('dCount').textContent = `${d.done}/3`;
  $('dList').replaceChildren(...d.list.map((x, i) => {
    const li = make('li', '', x.done ? 'done' : ''), bar = make('i', '', 'gauge'), fill = make('b'), row = make('div'), n = make('span', x.done ? '達成！' : `${x.n}/${x.go}${x.u || ''}`);
    fill.style.width = x.n / x.go * 100 + '%'; bar.append(fill); row.append(bar, n); li.append(make('strong', x.t), make('small', `+${PAY.one}枚`), row);
    if (!x.done) { const g = make('button', 'あそぶ', 'go p'); g.type = 'button'; g.dataset.go = i; const s = make('button', 'かえる', 'go s'); s.type = 'button'; s.dataset.swap = i; s.disabled = !d.swap; const two = make('p'); two.append(s, g); li.append(two); }
    return li;
  }));
  $('dAll').textContent = d.done === 3 ? `ぜんぶ達成！ ボーナス${PAY.all}枚をもらいました` : `3つとも達成すると、さらに${PAY.all}枚`;
  $('dCard').replaceChildren(...Array.from({ length: CARD }, (_, i) => { const e = make('i', i === CARD - 1 ? `${PAY.card}枚` : String(i + 1), i < d.stamps ? 'on' : ''); return e; }));
  $('dCard').setAttribute('aria-label', `スタンプ ${d.stamps}/${CARD}`);
  $('dNote').textContent = d.stamped ? '今日のスタンプは押しました。また明日！' : '1つ達成すると、今日のスタンプがもらえます';
}
$('daily').onclick = () => { unlockAudio(); sfx.tap(); $('days').hidden = false; drawDays(); };
$('dBack').onclick = () => { sfx.tap(); $('days').hidden = true; drawHub(); };
$('dList').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.swap) { reroll(+b.dataset.swap) ? sfx.ready() : sfx.empty(); return drawDays(); }
  const x = daily().list[b.dataset.go]; if (!x) return; $('days').hidden = true;
  if (x.w) { save.weapon = x.w; gun.use(x.w); store(); label(); }
  pickMode('solo'); if (x.mode) { openSheet(x.mode); if (x.mode === 'dungeon') pickTale(false); }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.mode === 'menu' && !$('menu').hidden) { drawHub(); if (!$('days').hidden) drawDays(); } });      // 開いたまま日付が変わったとき
$('mBack').onclick = () => { $('nameIn').blur(); $('mypage').hidden = true; };

export function initMenu() {
  $('navHow').hidden = !PARTY;            // 試遊ページには説明書を置いていない
  if (!Object.hasOwn(WEAPONS, save.weapon) || !open(WEAPONS[save.weapon])) save.weapon = 'blaster';
  if (!Object.hasOwn(SKINS, save.skin) || !open(SKINS[save.skin])) save.skin = '';
  if (!Object.hasOwn(COSTUMES, save.suit) || !worn(save.suit)) save.suit = PLAIN;
  tidy(); drawArt(); label(); goMenu();
}
