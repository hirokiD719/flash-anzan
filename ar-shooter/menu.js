// モード選択・そうび・マイページ
import * as fx from './fx.js';
import * as podium from './podium.js';
import * as THREE from './vendor/three.module.min.js';
import { WEAPONS, METERS } from './weapons.js';
import { MODES, KINDS, SPECIALS } from './config.js';
import { save, store, levelOf, SKINS, TITLES, today, titleName } from './progress.js';
import { S, $, show, calm } from './state.js';
import { room, scene, photoScene, gunScene, gun, field, photo, enterAR, leaveAR, V, flat } from './view.js';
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
import { newCode, cleanCode } from './net.js';
import { sfx, unlockAudio } from './sound.js';
import { prepareMode } from './bgm.js';
import { startScan, stopScan, warmUp } from './qr.js';

const lv = () => levelOf().lv, open = x => (x.level || 1) <= lv();
const PARTY = !window.claude;           // claude.ai の試遊ページでは通信できない
const make = (tag, text = '', cls = '') => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };

// ---- モードの絵（3Dモデルを写す） ------------------------------------
const art = {};
function weaponPhoto(id, px = 208) {
  const a = 0.45, r = gun.root, keep = [r.position.clone(), r.rotation.clone(), r.visible];
  r.position.set(0, 0, 0); r.rotation.set(0, 0, 0); r.visible = true;
  gun.use(id); gun.level(0.8); if (id === 'umbrella') gun.open(0.6); r.updateMatrixWorld(true);
  const b = gun.bounds(id), m = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3());
  gun.hands.visible = gun.flash.visible = false;
  const url = photo(null, gunScene, [-3 * Math.cos(a), id === 'bucket' ? 2.2 : 1.1, -3 * Math.sin(a)], [m.x, m.y, m.z], Math.max(z.y, z.z * 0.93 + z.x * 0.4) * 1.08, px);
  r.position.copy(keep[0]); r.rotation.copy(keep[1]); r.visible = keep[2];
  gun.use(save.weapon);
  return url;
}
// 読みこみが終わったら、出ている絵をさしかえる
function swapArt(id) { const i = document.querySelector(`[data-mode=${id}] img`); if (i) i.src = art[id]; if (chosen === id) $('sArt').src = art[id]; }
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
  loadDrones().then(() => { fly(); ['stage', 'boss', 'race', 'coop', 'zone'].forEach(swapArt); newDemo(); return loadGoods(); }).then(() => { fly(); things(); king(); ['coop', 'duel', 'cart', 'dungeon'].forEach(swapArt); return loadAll(); }).then(() => { things(); king(); ['cart', 'dungeon'].forEach(swapArt); });
  const mom = () => { const mama = makeMama(); mama.pose(1, 1, 'shout', 0.1); mama.frame.visible = false; mama.root.rotation.y = -0.25;
    set('clean', 1.45, [mama.root], [0, 0.05, 1], [0.02, 1.5, 0]); };
  mom(); loadMama().then(() => { if (figureReady('mama')) { mom(); swapArt('clean'); } });
  gun.paint('#ff5fa8'); art.paint = weaponPhoto('blaster', 300); gun.paint(S.inks[0]);
  loadArms(gun, save.weapon).then(() => {      // ブキの絵を新しい形で写し直す
    for (const k in art) if (k.startsWith('w-')) delete art[k];
    if (S.mode === 'menu') { gun.paint('#ff5fa8'); art.paint = weaponPhoto('blaster', 300); gun.paint(S.inks[0]); swapArt('paint'); for (const i of document.querySelectorAll('#rack [data-id] img')) i.src = art['w-' + i.closest('[data-id]').dataset.id] ||= weaponPhoto(i.closest('[data-id]').dataset.id); }
  });
}
function tile(id) {
  const m = MODES[id], b = make('button', '', 'tile'), [svg, p] = ['svg', 'path'].map(t => document.createElementNS('http://www.w3.org/2000/svg', t));
  b.type = 'button'; b.dataset.mode = id; b.style.setProperty('--c', m.color);
  svg.setAttribute('viewBox', '0 0 100 100'); p.setAttribute('d', blobPath()); svg.append(p);
  const img = make('img'); img.alt = ''; img.src = art[id];
  const s = make('span'); s.append(make('strong', tab === 'party' ? id === 'dungeon' && innerHeight > innerWidth ? '協力\nダンジョン' : m.party || m.name : id === 'dungeon' && innerHeight > innerWidth ? 'まよなかの\n大そうじ' : m.name), make('small', { dungeon: tab === 'party' ? '2〜4人・全10部屋' : saved() ? `つづき ${saved().floor}部屋目` : '全10部屋', paint: tab === 'party' ? '2〜4人' : '90秒', stage: 'ステージ制', boss: `Lv.${save.best.boss + 1}`, clean: '60秒', duel: '2人・カメラ', race: '2〜4人', zone: tab === 'party' ? '2〜4人・チーム' : `Lv.${save.best.zone + 1}`, cart: tab === 'party' ? '2〜4人・チーム' : `Lv.${save.best.cart + 1}`, coop: '2〜4人' }[id]));
  b.append(svg, img, s);
  return b;
}
let tab = 'solo';
function drawHub() {
  const l = levelOf(), d = today();
  $('lvN').textContent = l.lv; $('lvBar').style.width = l.now / l.next * 100 + '%';
  $('meN').textContent = save.name || 'ななし'; $('meT').textContent = titleName(save.title) || '称号なし';
  $('daily').classList.toggle('done', d.done); $('dailyT').textContent = d.text; $('dailyX').textContent = d.done ? '達成！' : '+100';
  for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.tab === tab);
  $('tiles').replaceChildren(...Object.keys(MODES).filter(k => tab === 'solo' ? MODES[k].solo : MODES[k].max).map(tile));
  $('joinF').hidden = tab !== 'party'; $('menu').classList.toggle('pt', tab === 'party');
}
// stay: 続けて別の画面（ロビーなど）を出すとき
export function goMenu(stay) {
  $('appNote').hidden = true;
  endVs(); endFit(); dropMatch(); dropDungeon(); clearThings(); dropMama(); dropProp();
  if (S.G) for (const f of S.G.foes.values()) dropFoe(f);
  fx.reset(); if (S.G) fx.curtain(S.inks[0]); S.G = null; S.mode = 'menu'; podium.drop(); prepFace();
  leaveAR(); setAds(false); setFiring(false); setDive(false); finder.stop();
  setInks(['#ff7a1a', '#4d8dff', '#b6ec1b', '#ff5fa8']); field.clear(); $('ink').replaceChildren(); gun.use(save.weapon);
  for (const [x, y, r, t] of [[0.9, 0.35, 0.5, 0], [0.45, -0.05, 0.36, 2], [0.12, 0.42, 0.26, 0], [-0.75, 0.3, 0.5, 1], [-0.35, 0.02, 0.3, 1], [-0.1, -0.3, 0.34, 3], [-0.55, -0.4, 0.4, 3], [0.5, -0.45, 0.42, 0], [-0.12, 0.2, 0.17, 1]]) field.splat(x, y, r, t);
  if (stay === true) return;
  drawHub(); show($('title').hidden ? 'menu' : 'title');
}

// ---- 始める前の画面 --------------------------------------------------
let chosen = 'paint', cont = false;
const drawRun = () => { drawBase(true, cont); $('sCont').setAttribute('aria-pressed', cont); $('sNew').setAttribute('aria-pressed', !cont); $('sRunNote').textContent = cont ? `ブキ：${WEAPONS[saved().weapon].name}${saved().night > 1 ? `　${saved().night}周目` : ''}` : '今の続きは消えます'; };
$('sCont').onclick = () => { cont = true; sfx.tap(); drawRun(); }; $('sNew').onclick = () => { cont = false; sfx.tap(); drawRun(); };
function openSheet(id) {
  chosen = id;
  const m = MODES[id], party = tab === 'party', best = !party && save.best[id];
  $('sheet').style.setProperty('--c', m.color);
  $('sArt').src = art[id]; $('sName').textContent = party ? m.party || m.name : m.name; $('sAbout').textContent = party && m.team || m.about;
  $('sBest').textContent = best ? { paint: `自己ベスト ${best}%`, stage: `自己ベスト ${best.toLocaleString()}点`, boss: `Lv.${best}までクリア`, zone: `Lv.${best}までクリア`, cart: `Lv.${best}までクリア`, dungeon: best >= 10 ? 'クリアずみ！' : `最高 ${best}部屋目`, clean: `自己ベスト ${best}%` }[id] : '';
  $('goAR').hidden = $('goRoom').hidden = $('sNote').hidden = party; $('mkRoom').hidden = !party;
  const run = id === 'dungeon' && !party && saved(); $('sRun').hidden = !run; cont = !!run; if (run) { $('sCont').textContent = `つづきから（${run.floor}部屋目）`; drawRun(); }
  if (id === 'dungeon') warm(run?.floor || 1);
  drawBase(id === 'dungeon', cont); $('sArms').hidden = id === 'clean'; $('note').textContent = '';
  show('sheet'); prepareMode(id);
}
async function startAR() {
  unlockAudio();
  $('note').textContent = '';
  const b = $('goAR'), old = b.textContent;
  b.disabled = true; b.textContent = 'カメラを準備しています…';
  const err = await enterAR();
  b.disabled = false; b.textContent = old;
  if (S.mode !== 'menu' || $('sheet').hidden) return leaveAR();
  if (err) $('note').textContent = err + '「カメラなしで遊ぶ」は今すぐ遊べます。';
  else startSolo(chosen, cont);
}
$('goAR').onclick = startAR;
$('goRoom').onclick = () => { unlockAudio(); startSolo(chosen, cont); };
$('mkRoom').onclick = () => { unlockAudio(); openRoom(chosen, newCode()); };
$('sBack').onclick = () => { sfx.tap(); show('menu'); };
$('tiles').onclick = e => { const b = e.target.closest('button'); if (b) { unlockAudio(); sfx.tap(); openSheet(b.dataset.mode); } };
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { unlockAudio(); sfx.tap(); tab = b.dataset.tab; if (tab === 'party') warmUp().catch(() => {}); $('note2').textContent = ''; drawHub(); } };
$('tabs').hidden = $('scanTop').hidden = !PARTY;
$('joinF').onsubmit = e => {
  e.preventDefault(); unlockAudio();
  const c = cleanCode($('codeIn').value);
  $('note2').textContent = c.length < 6 ? '6文字のコードを入れてください。' : '';
  if (c.length === 6) { $('codeIn').blur(); openRoom(null, c); }
};
// 招待QRコードをカメラで読み取って、そのまま入る
$('scanB').onclick = $('scanTop').onclick = async () => {
  unlockAudio(); sfx.tap(); $('codeIn').blur(); $('note2').textContent = ''; $('scan').hidden = false; $('qNote').textContent = 'カメラを準備しています…';
  const err = await startScan(code => { $('scan').hidden = true; sfx.ready(); navigator.vibrate?.(60); openRoom(null, code); }, t => { $('qNote').textContent = t; });
  if (err) { stopScan(); $('scan').hidden = true; $('note2').textContent = err; } else if (!$('scan').hidden) $('qNote').textContent = '友だちの画面のQRコードを、わくに入れてください';
};
$('qBack').onclick = () => { stopScan(); $('scan').hidden = true; };
$('title').onclick = () => { unlockAudio(); sfx.splat(); $('title').hidden = true; show('menu'); fx.curtain('#ff7a1a', 0.9); prepFace(); };
// リンクから来た人。スマホのブラウザで開いたときは、アプリで入る方法も伝える
export const invited = code => { $('title').hidden = true; $('appNote').hidden = matchMedia('(display-mode: standalone)').matches || !!navigator.standalone || !navigator.maxTouchPoints; openRoom(null, code); };

// ---- そうび（ブキとインクの色） ----------------------------------------
function drawArms() {
  $('rack').replaceChildren(...Object.entries(WEAPONS).map(([id, w]) => {
    const b = make('button'), ok = open(w), img = make('img'), m = make('div', '', 'm');
    b.type = 'button'; b.dataset.id = id; b.disabled = !ok; b.setAttribute('aria-pressed', id === save.weapon);
    img.alt = ''; img.src = art['w-' + id] ||= weaponPhoto(id);
    METERS.forEach((t, i) => { const s = make('span', t), v = make('i'); v.style.setProperty('--v', w.meter[i] * 20 + '%'); s.append(v); m.append(s); });
    b.append(img, make('strong', w.name), make('small', ok ? w.about : `レベル${w.level}で使えるようになる`), m, make('small', `必殺技：${SPECIALS[id].name}`, 'sp'));
    return b;
  }));
  $('skins').replaceChildren(...Object.entries(SKINS).map(([id, s]) => {
    const b = make('button'), ok = open(s), dot = make('i');
    b.type = 'button'; b.dataset.id = id; b.disabled = !ok; b.setAttribute('aria-pressed', id === save.skin);
    dot.style.background = s.fx === 1 ? 'conic-gradient(#ff5f5f,#ffd21a,#5ff0b0,#5ab4ff,#c77bff,#ff5f5f)' : s.fx === 2 ? 'linear-gradient(135deg,#fff0a8,#f0a010 55%,#ffe27a)' : s.color || 'conic-gradient(#ff7a1a 25%,#4d8dff 0 50%,#b6ec1b 0 75%,#ff5fa8 0)';
    b.append(dot, make('small', ok ? s.name : `Lv.${s.level}`));
    return b;
  }));
  label();
}
// 衣装：撃ち合いで、相手のカメラに映る自分の姿
function suitPhoto(id) {
  const c = makeCostume(id, '#ff7a1a'), g = new THREE.Group(), p = standing();
  p[16].set(-0.42, 0.12, 0.1); p[14].set(-0.4, -0.14, 0.04); c.pose(p, 1, new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)); g.add(c.root); g.rotation.y = -0.3;
  const url = photo(g, photoScene, [0, 0.12, 1], [0, -0.34, 0], 2.5, 240); c.dispose(); return url;
}
// 必殺技のカットインに出す顔
function prepFace() { const id = save.suit; loadFigure(id).then(() => { if (S.mode === 'menu' && id === save.suit && figureReady(id) && !fx.hasFace(id)) fx.setFace(id, suitArt(id)); }); }
const suitArt = id => art[`s-${id}-${figureReady(id)}`] ||= suitPhoto(id);
function drawSuits() {
  $('suits').replaceChildren(...Object.entries(COSTUMES).map(([id, s]) => {
    const b = make('button'), ok = open(s), img = make('img');
    b.type = 'button'; b.dataset.id = id; b.disabled = !ok; b.setAttribute('aria-pressed', id === save.suit);
    img.alt = ''; img.src = suitArt(id); if (!figureReady(id)) loadFigure(id).then(() => { if (figureReady(id)) img.src = suitArt(id); });
    b.append(img, make('strong', s.name), make('small', ok ? '' : `Lv.${s.level}`)); return b;
  }));
}
// 試着：カメラにうつった人に衣装を重ねる。レベルが足りない衣装もためせる
let fit = null, front = true;
const nextSuit = d => { const k = Object.keys(COSTUMES), id = k[(k.indexOf(fit.id) + d + k.length) % k.length]; wearFit(id); };
function wearFit(id) {
  fit.w?.drop(); fit.id = id; fit.w = new Wearer(id, S.inks[0]); $('fName').textContent = COSTUMES[id].name;
  const ok = open(COSTUMES[id]); $('fUse').disabled = !ok; $('fUse').textContent = ok ? 'これにする' : `レベル${COSTUMES[id].level}で使える`;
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
$('fUse').onclick = () => { save.suit = fit.id; store(); sfx.ready(); goMenu(); openArms(); };
$('fBack').onclick = () => { goMenu(); openArms(); };
$('suits').onclick = e => { const b = e.target.closest('button'); if (b) { save.suit = b.dataset.id; store(); sfx.ready(); drawSuits(); prepFace(); } };
const label = () => document.querySelectorAll('.arms').forEach(b => b.textContent = `ブキ：${WEAPONS[save.weapon].name}（変える）`);
function openArms() { sfx.tap(); drawArms(); drawSuits(); $('fitB').hidden = S.mode !== 'menu' || !!S.vs || !PARTY; $('arms').hidden = false; $('arms').scrollTop = 0; }
document.querySelectorAll('.arms,#navArms').forEach(b => b.onclick = openArms);
$('rack').onclick = e => { const b = e.target.closest('button'); if (b) { save.weapon = b.dataset.id; store(); sfx.ready(); drawArms(); } };
$('skins').onclick = e => { const b = e.target.closest('button'); if (b) { save.skin = b.dataset.id; store(); sfx.splat(); drawArms(); } };
$('aBack').onclick = () => { $('arms').hidden = true; };

// ---- マイページ ------------------------------------------------------
function openMe() {
  sfx.tap();
  const n = save.n, l = levelOf(), b = save.best;
  $('nameIn').value = save.name; $('pLv').textContent = `レベル${l.lv}　次まであと${l.next - l.now}`;
  $('tlist').replaceChildren(...Object.entries(TITLES).map(([id, [name, how]]) => {
    const has = save.titles.includes(id), x = make('button'); x.type = 'button'; x.dataset.id = id; x.disabled = !has; x.setAttribute('aria-pressed', save.title === id);
    x.append(make('strong', has ? name : '？？？'), make('small', how)); return x;
  }));
  $('recs').replaceChildren(...[['ぬりバトル', b.paint + '%'], ['ドローン防衛', b.stage.toLocaleString() + '点'], ['ボス', b.boss ? `Lv.${b.boss}` : '--'], ['おかたづけ', b.clean + '%'], ['ダンジョン', b.dungeon ? n.dungeon ? `クリア${n.dungeon}回` : `${b.dungeon}部屋目` : '--'], ['撃墜した数', n.kills + '機'], ['ママに見つかった', n.caught + '回']].map(([k, v]) => { const d = make('div'); d.append(make('small', k), make('b', v)); return d; }));
  $('mypage').hidden = false; $('mypage').scrollTop = 0;
}
$('meB').onclick = $('navMe').onclick = openMe;
$('nameIn').onchange = () => { save.name = $('nameIn').value.trim().slice(0, 8); store(); drawHub(); };
$('tlist').onclick = e => { const b = e.target.closest('button'); if (b) { save.title = b.dataset.id; store(); sfx.ready(); openMe(); drawHub(); } };
$('mBack').onclick = () => { $('nameIn').blur(); $('mypage').hidden = true; };

// ---- うしろで飛んでいるドローン ----------------------------------------
const DEMO = ['gunner', 'scout', 'scout'], fresh = () => DEMO.map((k, i) => { const m = makeDrone(k, KINDS[k].size, ['#4d8dff', '#ff5fa8', '#b6ec1b'][i]); scene.add(m.root); return m; });
let demo = fresh();
function newDemo() { demo.forEach(m => { scene.remove(m.root); m.dispose(); }); demo = fresh(); }
export function updateDemo(dt) {
  const on = S.mode === 'menu', wide = V.W > V.H;
  demo.forEach((m, i) => {
    m.root.visible = on;
    if (!on) return;
    const t = S.clock * (calm ? 0 : 1) + i * 2;
    m.root.position.set([0.1, -0.9, 1][i] * (wide ? 2 : 0.75) + Math.sin(t * 0.8) * 0.15, [0.1, -0.3, -0.5][i] + Math.sin(t * 1.3) * 0.12, [-3.2, -4.4, -4][i]);
    m.root.lookAt(0, 0, 0); m.root.rotateZ(Math.sin(t) * 0.15);
    m.tick(dt, 0, 0.5);
  });
}
export function initMenu() {
  $('navHow').hidden = !PARTY;            // 試遊ページには説明書を置いていない
  if (!Object.hasOwn(WEAPONS, save.weapon) || !open(WEAPONS[save.weapon])) save.weapon = 'blaster';
  if (!Object.hasOwn(SKINS, save.skin) || !open(SKINS[save.skin])) save.skin = '';
  if (!Object.hasOwn(COSTUMES, save.suit) || !open(COSTUMES[save.suit])) save.suit = PLAIN;
  drawArt(); label(); goMenu();
}
