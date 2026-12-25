// Blenderで作ったドローン・ボス・敵・味方（models/*.bin、作り方は tools/beast.py）を読みこんで動かす。
// 読みこめるまでは crew.js と monsters.js の簡単な形を使う
import * as THREE from './vendor/three.module.min.js';
import { loadModel, makeRig } from './king.js';

const { sin, cos, abs, max, min, exp, PI } = Math, got = {}, wait = {};
export const beastReady = id => !!got[id];
export const loadBeast = id => wait[id] ||= loadModel(`./models/${id}.bin`).then(m => { got[id] = m; }).catch(() => { delete wait[id]; });
export const DRONES = ['scout', 'gunner', 'heavy', 'pod', 'core'], BEASTS = ['slime', 'sneaker', 'ghost', 'nabe', 'clock', 'lamp', 'mimic', 'dust', 'chest', 'washer', 'remote', 'woofer', 'fridge', 'satchel', 'bear', 'horse', 'duck', 'buddy', 'bed'];
export const loadDrones = () => Promise.all(DRONES.map(loadBeast));
export async function loadAll() { for (const id of BEASTS) await loadBeast(id); }      // 1つずつ、じゃまにならないように

const CALM = new THREE.Color('#9dfcff'), HOT = new THREE.Color('#ff2a3d'), SUN = new THREE.Color('#ffd400'), PALE = new THREE.Color('#ffffff'), ease = (a, b, dt, k) => a + (b - a) * (1 - exp(-dt * k)), home = b => b.userData.home;
const MOVE = {
  sneaker: () => (by, u, t, d) => {
    const dash = d?.st === 'dash', wind = d?.st === 'wind', b = by.body; u.eye.value.copy(wind || dash ? HOT : PALE);
    for (const i of [0, 1]) by[`fire${i}`].scale.set(1, 1, dash ? 1.2 + sin(t * 50 + i) * 0.2 : wind ? 0.6 + sin(t * 50 + i) * 0.2 : 0.001);
    b.rotation.x = dash ? -0.18 : wind ? 0.3 : sin(t * 5) * 0.08; b.rotation.z = dash || wind ? 0 : sin(t * 2.5) * 0.05; b.position.set(wind ? sin(t * 70) * 0.06 : 0, dash || wind ? 0 : abs(sin(t * 5)) * 0.07, 0); by.jaw.rotation.x = wind ? 0.05 : dash ? 0.17 : 0.09 + sin(t * 5) * 0.07;
  },
  slime: () => (by, u, t) => { const h = abs(sin(t * 4)), b = by.body; b.scale.set(1.08 - h * 0.16, 0.86 + h * 0.28, 1.08 - h * 0.16); b.position.y = h * 0.25 - 0.1; b.rotation.z = sin(t * 4) * 0.07; },
  nabe: () => { let o = 0; return (by, u, t, d, dt) => {
    o = ease(o, d?.armor === false ? 1 : 0, dt, 12); const l = by.lid; l.position.set(o * 1.05, home(l).y - o * 0.3, 0.92 - o * 0.55); l.rotation.y = o * 1.1;
    by.body.position.y = abs(sin(t * 5)) * 0.08; by.body.rotation.z = sin(t * 5) * 0.04; by.sword.rotation.set(-0.15 + o * 0.7 + sin(t * 5) * 0.06, 0, 0.25 - o * 0.2);
  }; },
  ghost: () => (by, u, t) => { u.eye.value.copy(CALM); by.body.position.y = sin(t * 2.4) * 0.12; by.body.rotation.z = sin(t * 1.7) * 0.12; for (const i of [0, 1, 2]) by[`hem${i}`].rotation.set(sin(t * 2.4 - 1 + i) * 0.16 + (i === 2 ? 0.14 : 0), 0, sin(t * 1.7 - 1 + i * 0.8) * 0.16); },
  clock: () => (by, u, t, d) => {
    const hot = d ? max(0, 1 - d.fuse / 9) : 0; by.hand.rotation.z = -t * (1 + hot * 14); by.body.rotation.z = sin(t * 40) * 0.12 * hot; by.body.scale.setScalar(1 + (hot > 0.6 ? abs(sin(t * 12)) * 0.12 : 0)); u.eye.value.copy(hot > 0.6 && sin(t * 24) > 0 ? SUN : HOT);
    by.ham.rotation.z = sin(t * 34) * 0.4 * hot; for (const i of [0, 1]) { by[`bell${i}`].position.y = home(by[`bell${i}`]).y + abs(sin(t * 34 + i)) * 0.08 * hot; by[`hand${i}`].rotation.x = sin(t * (3 + hot * 20) + i * PI) * 0.25; }
  },
  lamp: () => (by, u, t) => { by.head.rotation.set(sin(t * 3) * 0.08, sin(t * 2) * 0.35, sin(t * 1.4) * 0.08); by.head.position.y = home(by.head).y + abs(sin(t * 3)) * 0.1; u.alt.value.setHSL(0.14, 1, 0.75 + sin(t * 6) * 0.12); },
  mimic: () => (by, u, t) => { by.lid.rotation.x = -0.4 - abs(sin(t * 9)) * 0.4; by.body.position.y = abs(sin(t * 6)) * 0.25; by.body.rotation.z = sin(t * 6) * 0.06; by.tng0.rotation.x = sin(t * 9) * 0.12; by.tng1.rotation.set(sin(t * 9 - 1) * 0.3, 0, sin(t * 4) * 0.2); u.eye.value.set('#ffe9e0'); },
  dust: () => (by, u, t) => { by.body.rotation.z = sin(t * 2) * 0.3; by.body.scale.setScalar(1 + sin(t * 6) * 0.03); },
  washer: () => { let o = 0; return (by, u, t, d, dt) => {
    const open = d?.armor === false, s = open ? 0.01 : 0.03; o = ease(o, open ? 1 : 0, dt, 9); by.door.rotation.y = -o * 2.1; by.drum.rotation.z -= dt * (open ? 3 : 14); by.drum.scale.setScalar(max(0.001, 1 - o * 1.3)); by.heart.scale.setScalar(max(0.001, o * 1.25 + (o > 0.2 ? sin(t * 12) * 0.12 : 0)));
    u.eye.value.copy(SUN); u.alt.value.copy(sin(t * 16) > 0 ? PALE : SUN); by.body.position.set(sin(t * 47) * s, sin(t * 61) * s, 0); for (const i of [0, 1]) by[`hand${i}`].rotation.x = sin(t * 5 + i * PI) * 0.3;
  }; },
  remote: () => (by, u, t, d) => {
    const on = d?.st === 'aim', { beam, lock } = by; beam.visible = on && sin(t * (d.wait < 0.5 ? 60 : 22)) > -0.4; lock.visible = on; if (on) lock.scale.setScalar(0.75 + d.wait * 0.9);
    u.eye.value.copy(on ? HOT : PALE); by.body.rotation.z = on ? sin(t * 50) * 0.02 : sin(t * 2.2) * 0.14; by.body.position.y = on ? 0 : abs(sin(t * 4)) * 0.12; for (const i of [0, 1]) by[`hand${i}`].rotation.x = on ? -0.4 : sin(t * 4 + i * PI) * 0.3;
  },
  woofer: () => (by, u, t, d) => { const on = d?.st === 'wind', b = abs(sin(t * (on ? 20 : 5))); by.cone.scale.set(1 + b * (on ? 0.12 : 0.04), 1 + b * (on ? 0.12 : 0.04), 1 + b * (on ? 0.7 : 0.25)); by.body.scale.set(1 + b * 0.05, 1 - b * 0.06, 1); u.eye.value.copy(on ? HOT : SUN); for (const i of [0, 1]) by[`hand${i}`].rotation.x = -b * 0.4; },
  satchel: () => { let o = 0; return (by, u, t, d, dt) => {          // ランドセル番長。フタが口
    const st = d?.st, on = d?.armor === false, w = st === 'wind', s = w ? 0.05 : 0; o = ease(o, on ? 1 : w ? 0.12 : 0, dt, on ? 9 : 14); by.flap.rotation.x = -o * 1.75 - (on ? sin(t * 9) * 0.05 : abs(sin(t * 5)) * 0.09); by.heart.scale.setScalar(max(0.001, o * 1.1 + sin(t * 12) * 0.1 * o));
    by.body.position.set(sin(t * 60) * s, on ? -0.1 : abs(sin(t * (st === 'dash' ? 16 : 5))) * 0.09, 0); by.body.rotation.set(w ? -0.2 : st === 'dash' ? 0.35 : 0, 0, on ? sin(t * 5) * 0.09 : sin(t * 2.5) * 0.05); u.eye.value.copy(w || st === 'dash' ? HOT : PALE); u.alt.value.copy(sin(t * 16) > 0 ? PALE : SUN);
    by.hand1.rotation.set(w ? -0.9 : st === 'dash' ? 0.6 : on ? 0.5 : sin(t * 3) * 0.2, 0, 0); by.hand0.rotation.x = on ? 0.4 : sin(t * 3 + 2) * 0.25;
  }; },
  bear: () => { let o = 0, f = 0; return (by, u, t, d, dt) => {          // くまの団長。風船で浮き、大玉をころがす。落ちると星が見える
    const st = d?.st, on = d?.armor === false, w = st === 'wind'; o = ease(o, on ? 1 : 0, dt, 9); f = ease(f, on ? 0 : 1, dt, 6); by.heart.scale.setScalar(max(0.001, o * 1.15 + sin(t * 12) * 0.1 * o)); u.eye.value.copy(w || st === 'blow' ? HOT : PALE); u.alt.value.copy(PALE);
    by.body.position.set(w ? sin(t * 50) * 0.03 : 0, on ? -0.12 : sin(t * 2) * 0.06, 0); by.body.rotation.set(on ? 0.12 : w ? -0.18 : 0, 0, on ? sin(t * 6) * 0.08 : sin(t * 1.6) * 0.1 * f);
    by.head.rotation.set(on ? 0.2 : 0, sin(t * 0.9) * 0.15, on ? sin(t * 5) * 0.14 : sin(t * 1.6 - 1) * 0.08); by.hat.rotation.z = sin(t * 3) * 0.05 + o * 0.3; by.hat.position.y = home(by.hat).y + (on ? abs(sin(t * 5)) * 0.06 : 0);
    by.hand0.rotation.set(w ? -1.2 : st === 'blow' ? 0.7 : sin(t * 2.4) * 0.25, 0, w ? 0.4 : 0); by.hand1.rotation.x = on ? 0.6 : sin(t * 2.4 + 2) * 0.3; for (const i of [0, 1]) { by[`foot${i}`].rotation.x = f * (0.35 + sin(t * 3 + i * PI) * 0.35); by[`tail${i}`].rotation.x = 0.1 + sin(t * 2.2 + i) * 0.12 * (1 + f); }
    const b = by.ball, r = d?.roll || 0; b.visible = r > 0; if (r) { b.position.set(0, -0.55 + (w ? abs(sin(t * 9)) * 0.1 : 0), 0.9 + r * r * (d.dist / 1.2 - 1.4)); b.rotation.x = r * 14; b.scale.setScalar(0.62 * Math.min(1, r * 8)); }
  }; },
  horse: () => () => {},
  fridge: () => { let o = 0; return (by, u, t, d, dt) => {
    const st = d?.st, s = st === 'wind' ? 0.05 : st === 'blow' ? 0.025 : 0; o = ease(o, st === 'blow' || st === 'tired' ? 1 : 0, dt, 10); by.door.rotation.y = -o * 2;
    by.body.position.set(sin(t * 60) * s, st === 'tired' ? -0.12 + sin(t * 5) * 0.04 : abs(sin(t * 3)) * 0.06, 0); by.body.rotation.x = st === 'tired' ? 0.2 : st === 'wind' ? -0.12 : 0;
    u.eye.value.set(st === 'wind' || st === 'blow' ? '#ff4a6a' : st === 'tired' ? '#ffd400' : '#9df6ff'); u.alt.value.setHSL(0.53, 1, 0.82 + sin(t * 18) * 0.1); by.scarf0.rotation.set(-0.08 - (st === 'blow' ? 0.8 + sin(t * 20) * 0.2 : sin(t * 3) * 0.08), 0, sin(t * 2.3) * 0.12); for (const i of [0, 1]) by[`hand${i}`].rotation.x = sin(t * 3 + i * PI) * 0.2;
  }; },
};
// 赤いねらいの光（リモコンスナイパー）
const redL = () => new THREE.MeshBasicMaterial({ color: 0xff2a3d }), BEAM = new THREE.CylinderGeometry(0.012, 0.04, 1, 8), LOCK = new THREE.TorusGeometry(1.5, 0.075, 8, 32);
const BALL = new THREE.SphereGeometry(1, 24, 16).toNonIndexed(); { const p = BALL.attributes.position, c = [], k = new THREE.Color(); BALL.rotateZ(PI / 2); for (let i = 0; i < p.count; i += 3) { let y = 0, z = 0; for (let q = 0; q < 3; q++) { y += p.getY(i + q); z += p.getZ(i + q); } k.set(['#ff4a5a', '#fff4dc', '#ffc833', '#fff4dc', '#3fb0ff', '#fff4dc'][Math.floor((Math.atan2(z, y) / PI + 1) * 6) % 6]); for (let q = 0; q < 3; q++) c.push(k.r, k.g, k.b); } BALL.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
const SETUP = { bear(by, extra) { const b = new THREE.Mesh(BALL, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 })); b.visible = false; by.body.add(b); by.ball = b; extra.push(b); }, remote(by, extra) { const a = new THREE.Mesh(BEAM, redL()), b = new THREE.Mesh(LOCK, a.material); a.position.set(0, 0.42, 3.4); a.scale.y = 6.6; a.rotation.x = PI / 2 + 0.2; b.position.z = 0.35; a.visible = b.visible = false; by.body.add(a, b); by.beam = a; by.lock = b; extra.push(a); } };
// プロペラのかたむきは tools/zoo.py の fan() と同じ
const TILT = { scout: 0.2, gunner: 0.25, heavy: 0.25, core: 0.3 }, AX = new THREE.Vector3(), qx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.25), DISC = new THREE.CircleGeometry(1, 24), blur = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }), SIZE = { scout: [0.42], gunner: [0.4], heavy: [0.36], core: [0.32] };
function droneMove(kind) {
  let kick = 0, was = 0, a = 0; const axis = [];
  return (by, u, t, d, dt, charge) => {
    a += dt * 28; if (was > 0.8 && charge < 0.3) kick = 1; was = charge; kick = max(0, kick - dt * 5); const hot = charge > 0.65, b = by.body;
    for (let i = 0; by[`fan${i}`]; i++) { const f = by[`fan${i}`]; axis[i] ||= new THREE.Vector3(0, 1, 0).applyAxisAngle(AX.set(0, 0, 1), (kind === 'heavy' && i > 1 ? 0.2 : TILT[kind]) * (i % 2 ? -1 : 1)).applyQuaternion(qx); f.quaternion.setFromAxisAngle(axis[i], i % 2 ? -a : a); }
    if (by.wing0) { by.wing0.rotation.set(sin(t * 1.4) * 0.35, 0, 0); by.wing1.rotation.set(-sin(t * 1.4) * 0.35, 0, 0); }
    u.eye.value.copy(hot ? HOT : CALM); u.alt.value.copy(hot ? SUN : CALM); b.position.set(0, sin(t * 3) * 0.05, -kick * 0.25); b.rotation.set((hot ? 0.12 : 0) - kick * 0.3, 0, sin(t * 1.9) * 0.05);
  };
}
function droneDisc(kind) { return by => { for (let i = 0; by[`fan${i}`]; i++) { const m = new THREE.Mesh(DISC, blur), n = new THREE.Vector3(0, 1, 0).applyAxisAngle(AX.set(0, 0, 1), (kind === 'heavy' && i > 1 ? 0.2 : TILT[kind]) * (i % 2 ? -1 : 1)).applyQuaternion(qx); m.quaternion.setFromUnitVectors(AX.set(0, 0, 1), n); m.scale.setScalar(SIZE[kind][0]); by[`fan${i}`].add(m); } }; }
export const makeBeast = (kind, size, color) => DRONES.includes(kind) ? makeRig(got[kind], size, color, droneMove(kind), droneDisc(kind)) : makeRig(got[kind], size, color, MOVE[kind](), SETUP[kind]);
// 部屋の物と味方。動きは呼ぶ側でつける
export const makeThing = (kind, color = '#ffffff') => { const r = makeRig(got[kind], 1 / 1.15, color, () => {}); return { root: r.root, by: r.by, u: r.u, dispose() { r.root.removeFromParent(); r.dispose(); } }; };
