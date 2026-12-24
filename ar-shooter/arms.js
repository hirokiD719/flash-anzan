// Blenderで作ったブキと手（models/w_*.bin、作り方は tools/guns.py）を読みこんで、tools.js の簡単な形とさしかえる
import * as THREE from './vendor/three.module.min.js';
import { loadModel, makeRig, studio } from './king.js';

export const ARMS = ['blaster', 'roller', 'bucket', 'long', 'gatling', 'umbrella', 'shotgun', 'vacuum', 'mortar'];
const S = 0.25, wait = {};                // モデルの 1 は、ゲームの 0.25
export const loadArm = (gun, id) => wait[id] ||= loadModel(`./models/w_${id}.bin`).then(m => {
  const r = makeRig(m, S / 1.15, '#ffffff', () => {}), p = m.g.attributes.position, box = new THREE.Box3(), v = new THREE.Vector3(), k = m.h.scale * S / 32767, a = p.array;
  for (let i = 0; i < p.count; i++) box.expandByPoint(v.set(a[i * p.itemSize], a[i * p.itemSize + 1], a[i * p.itemSize + 2]).multiplyScalar(k));
  gun.dress(id, r, box, studio());
}).catch(() => { delete wait[id]; });
// 今のブキと手を先に、残りは1つずつ
export async function loadArms(gun, first) { await Promise.all([loadArm(gun, first), loadArm(gun, 'hands')]); for (const id of [...ARMS, 'mop']) await loadArm(gun, id); }
