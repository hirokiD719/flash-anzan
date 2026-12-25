// 画面・カメラ・向きのセンサー・破片などの演出
import * as THREE from './vendor/three.module.min.js';
import { makeRoom } from './models.js';
import { makeTools } from './tools.js';
import { InkField } from './ink.js';
import { S, $, rand, clamp } from './state.js';

const LONG_FOV = 65;               // 画面の長辺方向の画角（スマホの背面カメラに近い値）
export const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), alpha: true, antialias: true });
renderer.autoClear = false;
renderer.setClearColor(0, 0);
export const backScene = new THREE.Scene(), scene = new THREE.Scene(), gunScene = new THREE.Scene(), photoScene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 60), gunCam = new THREE.PerspectiveCamera(50, 1, 0.01, 10);
const backLight = [];
for (const s of [backScene, scene, gunScene, photoScene]) {
  const h = new THREE.HemisphereLight(0xffffff, 0x8a8478, 2.2); s.add(h);
  const d = new THREE.DirectionalLight(0xfff2dd, 2.2);
  d.position.set(-3, 5, 2);
  s.add(d); if (s === backScene) backLight.push(h, d);
}
export const room = makeRoom(), field = new InkField(renderer), gun = makeTools();
backScene.add(room, field.mesh);
gunScene.add(gun.root);

// 部屋を夜の色にする。null でもとの昼間
export function mood(sky, ground, k = 1) {
  const [h, d] = backLight, night = sky !== null;
  h.color.set(night ? sky : 0xffffff); h.groundColor.set(night ? ground : 0x8a8478); h.intensity = night ? k * 1.5 : 2.2; d.intensity = night ? 0.35 : 2.2; d.color.set(night ? 0x9ab0ff : 0xfff2dd);
  room.userData.sky.color.set(night ? 0x141a3c : 0x8fd3f0); room.userData.cloud.color.set(night ? 0x3b4478 : 0xffffff);
  $('night').hidden = !night; if (night) $('night').style.backgroundColor = '#' + new THREE.Color(sky).multiplyScalar(0.35).getHexString();
}
// ---- 向き ----
export const aim = new THREE.Vector3();
export const look3 = () => aim.set(0, 0, -1).applyQuaternion(camera.quaternion);   // 今ねらっている向き
export const elOf = v => Math.asin(clamp(v.y / v.length(), -1, 1)), yawTo = v => Math.atan2(-v.x, -v.z);
export const polar = (out, yaw, el, dist) => out.set(-Math.sin(yaw) * Math.cos(el), Math.sin(el), -Math.cos(yaw) * Math.cos(el)).multiplyScalar(dist);
export const dirOf = (yaw, el) => polar(new THREE.Vector3(), yaw, el, 1);

export const look = { yaw: 0, pitch: 0, sensor: false, raw: new THREE.Quaternion(), offset: 0 };
export const keys = {};
const UP = new THREE.Vector3(0, 1, 0), ZAX = new THREE.Vector3(0, 0, 1), qTilt = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);
const eul = new THREE.Euler(), q1 = new THREE.Quaternion(), qGoal = new THREE.Quaternion(), fwd = new THREE.Vector3();
let needCenter = false, goal = 0;
function onOrient(e) {
  if (e.alpha == null || e.beta == null) return;
  const r = Math.PI / 180, ang = (screen.orientation?.angle ?? window.orientation ?? 0) * r;
  eul.set(e.beta * r, e.alpha * r, -e.gamma * r, 'YXZ');
  look.raw.setFromEuler(eul).multiply(qTilt).multiply(q1.setFromAxisAngle(ZAX, -ang));
  if (!look.sensor) { look.sensor = true; needCenter = true; goal = S.story ? look.yaw : 0; }
}
export function yawOf(q) { fwd.set(0, 0, -1).applyQuaternion(q); return Math.atan2(-fwd.x, -fwd.z); }
export function recenter() {
  if (look.sensor) look.offset = -yawOf(look.raw);
  else look.yaw = look.pitch = 0;
}
export function updateLook(dt) {
  if (look.sensor) {
    if (needCenter) { recenter(); look.offset += goal; needCenter = false; }
    qGoal.setFromAxisAngle(UP, look.offset).multiply(look.raw);
    camera.quaternion.slerp(qGoal, 1 - Math.exp(-dt * 35));   // 手ぶれを少しだけならす
  } else {
    const k = 1.8 * dt;
    if (keys.ArrowLeft) look.yaw += k;
    if (keys.ArrowRight) look.yaw -= k;
    if (keys.ArrowUp) look.pitch += k;
    if (keys.ArrowDown) look.pitch -= k;
    look.pitch = clamp(look.pitch, -1.2, 1.2);
    camera.quaternion.setFromEuler(eul.set(look.pitch, look.yaw, 0, 'YXZ'));
  }
  camera.updateMatrixWorld();
}

// ---- 画角とズーム ----
export const V = { W: 1, H: 1, zoom: 1 };
function resize() {
  V.W = innerWidth; V.H = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(V.W, V.H, false);
  camera.aspect = gunCam.aspect = V.W / V.H;
  gunCam.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
export function applyZoom() {
  const half = Math.tan(LONG_FOV / 2 * Math.PI / 180) / Math.max(1, V.W / V.H);
  camera.fov = 2 * Math.atan(half / V.zoom) * 180 / Math.PI;
  camera.updateProjectionMatrix();
  if (S.ar) $('cam').style.transform = `scale(${S.mirror ? -V.zoom : V.zoom},${V.zoom})`;
}
// 画面上の点(0〜1)がどの向きにあたるか
export function screenDir(x, y) {
  const ty = Math.tan(camera.fov * Math.PI / 360);
  return new THREE.Vector3((x * 2 - 1) * ty * camera.aspect, (1 - y * 2) * ty, -1).applyQuaternion(camera.quaternion).normalize();
}

// ---- カメラとセンサー ----
export function stopCam() {
  const v = $('cam');
  v.srcObject?.getTracks().forEach(t => t.stop());
  v.srcObject = null; v.hidden = true; v.style.transform = '';
}
export const askLock = () => navigator.wakeLock?.request('screen').catch(() => {});
// カメラとセンサーを使えるようにする。失敗したら理由の文を返す
// front: 自分をうつす側のカメラ（試着用）
export async function enterAR(front) {
  if (S.ar) return '';
  try {
    // iPhoneではセンサーの許可を、タップ直後の最初に求める必要がある。
    // 結果にかかわらず登録し、実際に値が届いたらセンサー操作に切り替える
    if (!front && typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission)
      await DeviceOrientationEvent.requestPermission().catch(() => {});
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotSupportedError');
    const v = $('cam');
    v.srcObject = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: front ? 'user' : 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    v.hidden = false;
    await v.play().catch(() => {});
    S.ar = true; room.visible = false;
    S.mirror = !!front; if (!front) addEventListener('deviceorientation', onOrient);
    await new Promise(r => setTimeout(r, 500));
    askLock();
    return '';
  } catch (e) {
    stopCam(); S.ar = false; room.visible = true;
    return e.name === 'NotAllowedError'
      ? 'カメラを使えませんでした。ブラウザの設定でこのサイトのカメラを許可してください。'
      : 'この環境ではカメラが使えません。';
  }
}
// カメラなしで、向きのセンサーだけ使う（ストーリーモード）
export async function enterSensor() {
  if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission().catch(() => {});
  addEventListener('deviceorientation', onOrient); askLock();
}
export function face(yaw) {              // その向きを正面にする
  if (look.sensor) look.offset = yaw - yawOf(look.raw); else { look.yaw = yaw; look.pitch = 0; }
  if (needCenter) goal = yaw;
}
export function leaveAR() {
  stopCam(); S.ar = S.mirror = false; room.visible = true;
  removeEventListener('deviceorientation', onOrient);
  look.sensor = false; look.yaw = look.pitch = 0;
}

// ---- 破片と輪 ----
const bits = [], rings = [], mats = {};
const bitGeo = new THREE.TetrahedronGeometry(0.06), ringGeo = new THREE.RingGeometry(0.82, 1, 40);
export const flat = color => mats[color] ||= new THREE.MeshBasicMaterial({ color });
export function burst(pos, color, n, power, big) {
  if (bits.length > (big ? 320 : 160)) return;
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(bitGeo, flat(color));
    m.position.copy(pos);
    scene.add(m);
    bits.push({ m, v: new THREE.Vector3().randomDirection().multiplyScalar(rand(0.3, 1) * power), life: rand(0.3, 0.8) * (big ? 1.7 : 1), size: rand(0.5, 1.5) * (big ? 2.2 : 1) });
  }
}
export function ring(pos, color, size, life) {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  m.position.copy(pos);
  scene.add(m);
  rings.push({ m, size, life, t: 0 });
}
export function updateFx(dt) {
  for (let i = bits.length; i--;) {
    const b = bits[i];
    b.life -= dt; b.v.y -= 5 * dt;
    b.m.position.addScaledVector(b.v, dt);
    b.m.rotation.x += 9 * dt; b.m.rotation.y += 7 * dt;
    b.m.scale.setScalar(b.size * Math.min(1, Math.max(0.01, b.life * 4)));
    if (b.life <= 0) { scene.remove(b.m); bits.splice(i, 1); }
  }
  for (let i = rings.length; i--;) {
    const r = rings[i], k = (r.t += dt) / r.life;
    r.m.quaternion.copy(camera.quaternion);
    r.m.scale.setScalar(r.size * (0.2 + 0.8 * k));
    r.m.material.opacity = Math.max(0, 1 - k);
    if (k >= 1) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); }
  }
}
export function draw() {
  if (S.mode === 'menu') return;           // メニューの間は見えないので描かない
  field.uni.time.value = S.clock;
  field.flush();
  field.mesh.visible = !S.story && S.G?.kind !== 'duel' && S.mode !== 'fit';
  renderer.clear(); renderer.render(backScene, camera);
  renderer.clearDepth(); renderer.render(scene, camera);
  renderer.clearDepth(); renderer.render(gunScene, gunCam);
}
// 3Dモデルを写して画像にする（メニューの絵用）
export function photo(target, scn, from, at, span, px = 300, slim = 1) {
  const c = $('gl'), s = Math.min(c.width, c.height), h = span / 2, cv = document.createElement('canvas');
  const cam = new THREE.OrthographicCamera(-h * c.width / s, h * c.width / s, h * c.height / s, -h * c.height / s, 0.01, 30);
  cam.position.set(...from).normalize().multiplyScalar(8).add(new THREE.Vector3(...at)); cam.lookAt(...at);
  if (target) scn.add(target);
  renderer.clear(); renderer.render(scn, cam);
  cv.width = px * slim; cv.height = px;
  cv.getContext('2d').drawImage(c, (c.width - s * slim) / 2, (c.height - s) / 2, s * slim, s, 0, 0, px * slim, px);
  if (target) scn.remove(target);
  return cv.toDataURL();
}
