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
    frame: old.frame,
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

// 寝室のママ。bed は models/bed.bin。寝ているときは大の字、起こすと起き上がってどなる
const LIE = { neck: V3(0.02, 0.36, -0.42), hip: V3(0, 0.13, 0.12), up: V3(0.05, 0.72, -0.69).normalize(), elbow: [[0.42, 0.33, -0.2], [-0.42, 0.3, -0.24]], hand: [[0.2, 0.52, 0], [-0.62, 0.3, -0.42]] };
const SIT = { neck: V3(0, 0.72, 0.08), hip: V3(0, 0.2, 0.1), up: V3(0, 0.99, 0.12).normalize(), elbow: [[0.3, 0.52, 0.32], [-0.42, 0.78, 0.18]], hand: [[0.16, 0.6, 0.55], [-0.46, 1.02, 0.26]] };
const DROP = new THREE.SphereGeometry(1, 20, 14);
export function makeSleeper(bed) {
  const fig = makeFigure('mama', '#ff4d6d'), root = bed.root, p = []; for (let i = 0; i < 33; i++) p.push(V3());
  const mat = new THREE.MeshStandardMaterial({ color: 0x9fe4ff, emissive: 0x2a6a88, transparent: true, opacity: 0.6, roughness: 0.05, depthWrite: false }), bub = new THREE.Mesh(DROP, mat); root.add(fig.root, bub);
  let w = 0, was = 0, pop = 0; const up = V3(), side = V3(1, 0, 0), front = V3(), n = V3(), hip = V3(), a = V3(), hq = new THREE.Quaternion(), e = new THREE.Euler();
  return {
    root, pose(t, snore, awake) {
      const dt = min(0.1, max(0, t - was)); was = t; w += ((awake ? 1 : 0) - w) * (1 - Math.exp(-dt * 14)); const br = snore ? sin(t * 3) : sin(t * 1.6) * 0.35, k = 1 - w;
      bed.by.tum.scale.set(1, 1 + br * 0.075 * k - w * 0.12, 1);
      n.lerpVectors(LIE.neck, SIT.neck, w); n.y += br * 0.012 * k + (awake ? abs(sin(t * 12)) * 0.03 : 0); hip.lerpVectors(LIE.hip, SIT.hip, w); up.lerpVectors(LIE.up, SIT.up, w).normalize(); front.crossVectors(side, up);
      for (const s of [0, 1]) {
        const x = 1 - 2 * s; p[11 + s].copy(n); p[11 + s].x += 0.185 * x; p[23 + s].copy(hip); p[23 + s].x += 0.1 * x; p[25 + s].set(0.13 * x, 0.08, 0.48); p[27 + s].set(0.14 * x, -0.12, 0.82);
        p[13 + s].fromArray(LIE.elbow[s]).lerp(a.fromArray(SIT.elbow[s]), w); p[15 + s].fromArray(LIE.hand[s]).lerp(a.fromArray(SIT.hand[s]), w); if (!s) p[15].y += br * 0.03 * k; else if (awake) { p[16].y += sin(t * 18) * 0.1; p[16].z += sin(t * 18) * 0.12; }
        p[7 + s].copy(n).addScaledVector(up, 0.27); p[7 + s].x += 0.08 * x;
      }
      hq.setFromEuler(e.set(0.08 * w, 0, 0.13 * k + (awake ? sin(t * 24) * 0.03 : 0)));
      fig.pose(p, 1, up, front, 0, { head: hq, mood: w > 0.4 ? 'shout' : 'sleep', wave: awake ? 3 : 0.4, lift: 0 });
      // はなちょうちん
      pop += ((snore && !awake ? 0.09 + sin(t * 3) * 0.06 : 0) - pop) * (awake ? 1 : 1 - Math.exp(-dt * 9)); bub.visible = pop > 0.012; bub.scale.setScalar(max(0.001, pop));
      bub.position.copy(p[7]).add(p[8]).multiplyScalar(0.5).addScaledVector(up, -0.1).addScaledVector(front, 0.27 + pop * 0.8); bub.position.x += 0.02 + pop * 0.8;
    },
    dispose() { fig.dispose(); mat.dispose(); bed.dispose(); },
  };
}
