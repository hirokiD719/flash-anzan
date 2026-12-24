// ママの演技。体の点を手で決めて、figure.js の人のキャラを動かす。ドアは crew.js のものを使う
import * as THREE from './vendor/three.module.min.js';
import { makeFigure } from './figure.js';

const { sin, cos, abs, min, max } = Math, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), NEAR = V3(0, 0, 1);
// 腕: 肩からひじ、ひじから手首への向き。左(x+)が0、右(おたま)が1
const POSE = {
  look: { up: [[0.72, -0.62, -0.25], [-0.5, -0.85, 0.25]], fore: [[-0.86, -0.42, 0.32], [-0.35, 0.62, 0.7]], hip: 0.03 },
  smile: { up: [[0.72, -0.62, -0.25], [-0.55, -0.8, 0.3]], fore: [[-0.86, -0.42, 0.32], [-0.5, 0.8, 0.35]], hip: 0.04 },
  shout: { up: [[0.42, -0.12, 0.9], [-0.75, 0.42, 0.1]], fore: [[0.05, 0.12, 1], [-0.2, 0.5, 0.85]], hip: 0 },
};
export function makeMamaFigure(old) {
  const fig = makeFigure('mama', '#ff4d6d'), body = new THREE.Group(), S = 0.88; body.add(fig.root); body.scale.setScalar(S); old.root.add(body); old.mama.removeFromParent();
  const cur = { up: POSE.look.up.map(a => V3(...a)), fore: POSE.look.fore.map(a => V3(...a)), hip: 0 }, t1 = V3(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = []; for (let i = 0; i < 33; i++) p.push(V3());
  let was = -1, hq = new THREE.Quaternion();
  return {
    ...old,
    pose(open, angry, mood, t) {
      const mad = mood === 'shout', look = mood === 'look', happy = mood === 'smile', P = POSE[mood], snap = was < 0 || t < was ? 1 : 0.22, sway = look ? sin(t * 2.6) : 0; was = t;
      old.door.rotation.y = -open * 1.9; body.visible = open > 0.02;
      const hop = mad ? abs(sin(t * 12)) * 0.05 : 0, breath = sin(t * 2.4) * 0.006;
      for (const s of [0, 1]) { cur.up[s].lerp(t1.set(...P.up[s]), snap); cur.fore[s].lerp(t1.set(...P.fore[s]), snap); } cur.hip += (P.hip - cur.hip) * snap;
      const w = cur.hip, yaw = look ? sway * 0.22 : mad ? 0.12 : 0, lean = mad ? 0.17 : 0.02, set = (i, x, y, z) => p[i].set(x, y, z);
      // 足もとは動かさず、腰から上をひねる
      for (const s of [0, 1]) { const k = 1 - 2 * s; set(23 + s, 0.1 * k + w, 0.98 + (s ? 0.012 : -0.012) * (w ? 1 : 0), 0); set(27 + s, (mad ? 0.24 : 0.17) * k, 0.145, s ? 0.03 : 0); p[25 + s].addVectors(p[23 + s], p[27 + s]).multiplyScalar(0.5); p[25 + s].z += 0.05; p[25 + s].x += 0.015 * k; }
      e.set(lean, yaw, w ? 0.05 : 0); q.setFromEuler(e);
      for (const s of [0, 1]) {
        const k = 1 - 2 * s; p[11 + s].set(0.185 * k, 0.52 + breath, 0).applyQuaternion(q); p[11 + s].x += w; p[11 + s].y += 0.98;
        const u = t1.copy(cur.up[s]); if (mad && s) { u.x += sin(t * 18) * 0.12; u.y += sin(t * 18) * 0.25; } if (mad && !s) u.y += sin(t * 9) * 0.05; u.normalize().applyQuaternion(q); p[13 + s].copy(p[11 + s]).addScaledVector(u, 0.28);
        const f = t1.copy(cur.fore[s]); if (mad && s) { f.z += sin(t * 18 + 0.6) * 0.6; } if (happy && s) f.x += sin(t * 7) * 0.35; f.normalize().applyQuaternion(q); p[15 + s].copy(p[13 + s]).addScaledVector(f, 0.255);
      }
      const n = t1.set(0, 0.79, mad ? 0.05 : 0.01).applyQuaternion(q).clone(); n.x += w; n.y += 0.98; p[7].set(0.08, 0, 0).applyQuaternion(q).add(n); p[8].set(-0.08, 0, 0).applyQuaternion(q).add(n);
      hq.setFromEuler(e.set(mad ? 0.1 : happy ? -0.06 : 0.04, look ? sway * 0.5 : 0, happy ? 0.12 + sin(t * 3) * 0.05 : mad ? sin(t * 24) * 0.03 : 0));
      fig.pose(p, 1, UP, NEAR, 0, { head: hq, mood: mad ? 'shout' : happy ? 'smile' : sway > 0.55 ? 'right' : sway < -0.55 ? 'left' : 'open', wave: mad ? 3 : 1, lift: mad ? 0.34 : 0.04 });
      body.position.set(0, hop, -0.42 + open * 0.75);
      old.mark.visible = mad || angry > 0.8; old.mark.scale.setScalar(1.25 + sin(t * 14) * 0.18); old.mark.position.set(0.34, 2.02 * S, 0.33 + body.position.z);
    },
  };
}
