// Blenderで作った人のキャラ（衣装8種とママ）を読みこんで、体の点に合わせて動かす。
// 作り方は tools/suit.py。読みこめるまでは costume.js と crew.js の簡単な形を使う
import * as THREE from './vendor/three.module.min.js';
import { loadModel, paintMat } from './king.js';
import { faceSet } from './face.js';

const got = {}, wait = {}, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4();
export const figureReady = id => !!got[id];
export const loadFigure = id => wait[id] ||= loadModel(`./models/${id}.bin`).then(m => { got[id] = m; }).catch(() => { delete wait[id]; });
const HEAD = V3(0, 0.3, 0), LIMBS = [[2, 0, 11, 13], [4, 2, 13, 15], [8, 0, 23, 25], [10, 8, 25, 27]];     // [骨, 親, 始めの点, 終わりの点]
const THICK = 1.12;                     // 服がはみ出さないよう、手足を少し太くする

export function makeFigure(id, color) {
  const { g, h } = got[id], face = faceSet(id, '#' + new THREE.Color(color).getHexString()), { mat, u } = paintMat(color, face.open), root = new THREE.Group();
  u.unit.value = h.scale; u.glowFace.value = face.glow ? 1 : 0;
  const N = h.bones.length, B = h.bones.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; root.add(b); return b; }), rest = h.bones.map(b => V3(...b[1]));
  const mesh = new THREE.SkinnedMesh(g, mat); mesh.frustumCulled = false; root.add(mesh); root.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(B, B.map(() => M4().makeScale(h.scale, h.scale, h.scale))), M4());       // 位置は -1〜1 の整数なので、ここで大きさを戻す
  // しみは頭と胴にくっつける
  const headG = new THREE.Group(), bodyG = new THREE.Group(); for (const o of [headG, bodyG]) { o.matrixAutoUpdate = false; root.add(o); }
  const Q = B.map(() => new THREE.Quaternion()), dir = [], turn = new THREE.Quaternion(), e = new THREE.Euler(), a = V3(), b = V3(), c = V3(), X = V3(), Y = V3(), Z = V3(), m1 = M4(), m2 = M4(), one = V3(1, 1, 1), blobs = [];
  for (const [i] of LIMBS) for (const s of [0, 1]) { const to = i === 4 ? 6 : i === 10 ? 12 : i + 2, d = V3().subVectors(rest[to + s], rest[i + s]), l = d.length(); dir[i + s] = { d: d.divideScalar(l), l, q: new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d) }; }
  const orient = (q, right, up) => { X.copy(right).normalize(); Z.crossVectors(X, up).normalize(); Y.crossVectors(Z, X); q.setFromRotationMatrix(m1.makeBasis(X, Y, Z)); };
  // 骨 i を、もとの位置 r から p へ。q=向き s=大きさ
  const put = (i, p, q, s, r = rest[i]) => { B[i].matrix.compose(p, q, s).multiply(m1.makeTranslation(-r.x, -r.y, -r.z)); };
  const old = [V3(), V3()], vel = [V3(), V3()]; let last = 0, blink = 2 + Math.random() * 3, mood = '';
  const set = tex => { if (tex && u.face.value !== tex) u.face.value = tex; };
  return {
    id, color, root, u, by: h.bones.map(x => x[0]),
    // p: 体の点 k: 大きさ up: 画面の上 near: 手前 flat: つぶれ具合 o: { head: 頭の向き, mood, wave }
    pose(p, k, up, near, flat = 0, o = {}) {
      const now = performance.now() / 1000, dt = Math.min(0.1, Math.max(0.001, now - last)); last = now;
      const n = a.addVectors(p[11], p[12]).multiplyScalar(0.5).clone(), hip = b.addVectors(p[23], p[24]).multiplyScalar(0.5).clone(), spine = V3().subVectors(n, hip), fat = k * THICK;
      orient(Q[0], c.subVectors(p[11], p[12]), spine); const wide = Math.max(k * 0.85, Math.min(k * 1.25, p[11].distanceTo(p[12]) / 0.38));
      put(0, n.clone().lerp(hip, 0.5), Q[0], X.set(wide * 1.04, Math.max(k * 0.75, spine.length() / 0.52), k * 1.05));
      orient(Q[1], c.subVectors(p[7], p[8]), up); if (o.head) Q[1].multiply(o.head); const hp = V3().addVectors(p[7], p[8]).multiplyScalar(0.5).addScaledVector(up, 0.03 * k); put(1, hp, Q[1], X.setScalar(k));
      for (const s of [0, 1]) for (const [i, par, from, to] of LIMBS) {
        const { d, l, q } = dir[i + s], P = par ? par + s : 0; b.subVectors(p[to + s], p[from + s]); const len = b.length() || 0.01; b.divideScalar(len); a.copy(d).applyQuaternion(Q[P]);
        Q[i + s].copy(turn.setFromUnitVectors(a, b)).multiply(Q[P]);
        // 骨の向きにだけのばす
        B[i + s].matrix.compose(p[from + s], turn.copy(Q[i + s]).multiply(q), X.set(fat, len / l, fat)).multiply(m2.makeRotationFromQuaternion(turn.copy(q).invert())).multiply(m2.makeTranslation(-rest[i + s].x, -rest[i + s].y, -rest[i + s].z));
      }
      for (const s of [0, 1]) { put(6 + s, p[15 + s], Q[4 + s], X.setScalar(fat)); put(12 + s, p[27 + s], Q[0], X.setScalar(fat)); }
      // 髪・マフラー・すそは、少しおくれてゆれる
      [hp, n].forEach((v, i) => { a.subVectors(v, old[i]).divideScalar(dt * k); if (a.lengthSq() > 60) a.set(0, 0, 0); vel[i].lerp(a, 1 - Math.exp(-dt * 7)); old[i].copy(v); });
      for (let i = 14; i < N; i++) {
        const P = h.bones[i][2], v = a.copy(vel[P === 1 || h.bones[i][0].startsWith('tail') ? 0 : 1]).applyQuaternion(turn.copy(Q[0]).invert()), w = o.wave || 1;
        e.set(Math.max(-0.7, Math.min(0.7, v.z * 0.16 + Math.abs(v.y) * 0.1)) + Math.sin(now * 2.1 * w + i) * 0.05 * w, 0, Math.max(-0.7, Math.min(0.7, v.x * 0.18)) + Math.sin(now * 1.6 * w + i * 1.7) * 0.06 * w);
        if (h.bones[i][0] === 'apron') e.x = -(o.lift || 0) + Math.sin(now * 2.1 * w) * 0.03;
        B[i].matrix.copy(B[P].matrix).multiply(m1.makeTranslation(rest[i].x, rest[i].y, rest[i].z)).multiply(m2.makeRotationFromEuler(e)).multiply(m1.makeTranslation(-rest[i].x, -rest[i].y, -rest[i].z));
      }
      if (flat) { const low = Math.min(p[27].dot(up), p[28].dot(up)) - 0.12 * k, f = 1 - flat * 0.86; m2.set(1 + (f - 1) * up.x * up.x, (f - 1) * up.x * up.y, (f - 1) * up.x * up.z, up.x * low * (1 - f), (f - 1) * up.y * up.x, 1 + (f - 1) * up.y * up.y, (f - 1) * up.y * up.z, up.y * low * (1 - f), (f - 1) * up.z * up.x, (f - 1) * up.z * up.y, 1 + (f - 1) * up.z * up.z, up.z * low * (1 - f), 0, 0, 0, 1); for (const x of B) x.matrix.premultiply(m2); }
      headG.matrix.copy(B[1].matrix).multiply(m1.makeTranslation(HEAD.x, HEAD.y, HEAD.z)); bodyG.matrix.copy(B[0].matrix).multiply(m1.makeTranslation(0, -0.26, 0));
      for (const x of B) x.matrixWorldNeedsUpdate = true; headG.matrixWorldNeedsUpdate = bodyG.matrixWorldNeedsUpdate = true;
      blink -= dt; if (blink < -0.13) blink = 2 + Math.random() * 3.5; mood = o.mood || 'open'; set(blink < 0 && mood !== 'shout' ? face[mood === 'smile' ? 'smile' : 'shut'] : face[mood]);
    },
    flash(v) { u.hit.value = v * 0.55; },
    stain(col, onHead) {
      if (blobs.length > 16) { const o = blobs.shift(); o.removeFromParent(); o.material.dispose(); }
      const t = onHead ? headG : bodyG, an = (Math.random() - 0.5) * 1.8, hh = (Math.random() - 0.5) * 1.1, [x, y, z] = onHead ? [0.27, 0.25, 0.25] : [0.22, 0.24, 0.17], w = Math.sqrt(1 - hh * hh * 0.7);
      for (let i = 0; i < 3; i++) { const r = (i ? 0.03 : 0.075) * (0.8 + Math.random() * 0.5), m = new THREE.Mesh(BLOB, new THREE.MeshStandardMaterial({ color: col, roughness: 0.15 })); m.position.set(Math.sin(an) * x * w + (i ? (Math.random() - 0.5) * 0.18 : 0), hh * y + (i ? (Math.random() - 0.5) * 0.18 : 0), Math.cos(an) * z * w); m.scale.set(r, r, r * 0.5); m.rotation.y = an; t.add(m); blobs.push(m); }
    },
    clean() { for (const o of blobs.splice(0)) { o.removeFromParent(); o.material.dispose(); } },
    dispose() { this.clean(); mat.dispose(); mesh.skeleton.dispose(); face.dispose(); },
  };
}
const BLOB = new THREE.SphereGeometry(1, 16, 12);
