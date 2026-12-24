// Blenderで作った遮蔽物・アイテムの箱・ワゴン・ゴール・ドア（models/*.bin、作り方は tools/goods.py）。
// 読みこめるまでは models.js・match.js・monsters.js の簡単な形を使う
import * as THREE from './vendor/three.module.min.js';
import { loadBeast, beastReady, makeThing } from './beast.js';
import { makeCover as oldCover, makeItem as oldItem } from './models.js';

export const GOODS = ['c_box', 'c_shelf', 'c_drum', 'gift', 'door', 'wagon', 'goal', 'gate'];
export const loadGoods = async () => { for (const id of GOODS) await loadBeast(id); };

// 遮蔽物。原点は上の面の高さ。HIGH: モデルの高さ（config.js の COVERS の y + 1.55 と同じ）
const HIGH = { box: 1.45, shelf: 1.95, drum: 1.67 };
export function makeCover(type, w, h) {
  if (!beastReady('c_' + type)) return oldCover(type, w, h);
  const m = makeThing('c_' + type), root = new THREE.Group(); m.root.scale.setScalar(h / HIGH[type]); root.add(m.root);
  return { root, tick(f) { m.u.hit.value = f * 0.6; }, dispose: m.dispose };
}
export function makeItem() {
  if (!beastReady('gift')) return oldItem();
  const m = makeThing('gift'), root = new THREE.Group(); root.add(m.root); root.userData.dispose = m.dispose; return root;
}
