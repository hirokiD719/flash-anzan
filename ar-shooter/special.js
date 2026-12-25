// 必殺技。ぬってゲージがたまると使える。ブキごとに違う
import * as fx from './fx.js';
import * as THREE from './vendor/three.module.min.js';
import { SPECIALS } from './config.js';
import { S, rand, clamp, turn, tell, say } from './state.js';
import { scene, camera, field, look3, elOf, yawTo, polar, dirOf, burst, ring, flat } from './view.js';
import { myPaint, hitNear, pierce, hitVisible, setDive, throwInk, eraseAt, guest, removeOrb } from './fight.js';
import { noise } from './mama.js';
import { sfx } from './sound.js';

let prop = null;                      // 必殺技の間だけ出る物
export function dropProp() { if (prop) { scene.remove(prop); prop.traverse(o => { o.geometry?.dispose(); if (o.userData.own) o.material.dispose(); }); prop = null; } }
const put = o => { dropProp(); prop = o; scene.add(o); return o; };
export function startSpecial() {
  const G = S.G;
  if (S.mode !== 'play' || G.down > 0 || G.stun > 0 || G.special || G.w.erase) return;
  if (G.sp < 1) return sfx.empty();
  setDive(false); noise(true); if (G.stun > 0) return;
  const d = look3(), sp = SPECIALS[G.wid];
  G.sp = 0; G.special = { id: G.wid, t: 0, n: 0, yaw: yawTo(d), el: clamp(elOf(d), -0.35, 0.45), hit: false };
  if (sp.free) G.ink = 1;
  sfx.special(); navigator.vibrate?.([40, 40, 80]);
  fx.cutin(sp.name); say('', sp.about, 1300); tell({ t: 'sp', k: G.wid });
  MAKE[G.wid]?.(G.special);
}
const MAKE = {
  roller() { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 3, 32), flat(S.inks[0])); g.add(m); for (const y of [-1, 0, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 32), flat('#ffffff')); r.rotation.x = Math.PI / 2; r.position.y = y; r.rotation.y = 0.2; m.add(r); } put(g); },
  long() { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.05, 8, 16), flat(S.inks[0])), c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.025, 8.1, 12), flat('#ffffff')), g = new THREE.Group(); m.rotation.x = c.rotation.x = -Math.PI / 2; m.position.z = c.position.z = -5.1; g.add(m, c); put(g); },
  gatling() { const g = new THREE.Group(); for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.22 + i * 0.12, 0.07, 8, 28, 5), flat(i % 3 === 2 ? '#ffffff' : S.inks[0])); m.rotation.x = Math.PI / 2; m.position.y = -1.3 + i * 0.4; g.add(m); } put(g); },
  vacuum() { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 28, 20), flat('#17211f'))); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.6 + i * 0.2, 0.05, 8, 36, 4.5), flat(S.inks[0])); g.add(m); } put(g); },
};
// s.t: 経過秒数  each(s, 間隔): その間隔ごとに何回分進んだか
const each = (s, gap) => { const n = Math.floor(s.t / gap) - s.n; s.n += n; return n; };
const RUN = {
  blaster() {},                       // ホース全開：fight.js で連射が強くなる
  roller(s) {
    const T = SPECIALS.roller.time, k = s.t / T, y = s.yaw + (k - 0.5) * Math.PI;
    polar(prop.position, y, s.el, 4.6); prop.lookAt(0, 0, 0); prop.children[0].rotation.y = -s.t * 9;
    for (let i = each(s, T / 21); i-- > 0;) { for (const e of [-0.24, 0, 0.24]) myPaint(y, s.el + e, 0.17); hitNear(dirOf(y, s.el), 0.36, 5, 25); sfx.roll(); }
  },
  bucket(s) {
    const T = SPECIALS.bucket.time;
    for (let i = each(s, T / 9); i-- > 0;) {
      const a = s.t / T * 1.05;
      for (const d of [-1, 1]) { const y = s.yaw + a * d; for (const e of [-0.42, -0.14, 0.14]) { myPaint(y, e + Math.sin(a * 5) * 0.08, 0.19); burst(polar(new THREE.Vector3(), y, e + 0.1, 5), S.inks[0], 3, 3); } hitNear(dirOf(y, 0), 0.5, 5, 30); }
      sfx.splat();
    }
  },
  long(s) {
    const d = look3();
    prop.position.set(0.1, -0.14, 0).applyQuaternion(camera.quaternion); prop.lookAt(prop.position.clone().multiplyScalar(2).addScaledVector(d, -8)); prop.scale.setScalar(1); prop.children[0].scale.x = prop.children[0].scale.z = 1 + Math.sin(s.t * 60) * 0.25;
    for (let i = each(s, 0.08); i-- > 0;) { const y = yawTo(d), e = elOf(d); myPaint(y, e, 0.16); myPaint(y, e - 0.2, 0.12); pierce(d, 4, 14); if (s.n % 3 === 0) sfx.beam(); }
  },
  gatling(s) {
    const y = s.yaw + Math.sin(s.t * 1.4) * 0.85;
    polar(prop.position, y, 0, 4.8); prop.children.forEach((m, i) => { m.rotation.z += 0.35; m.position.x = Math.sin(s.t * 5 + i * 0.6) * 0.12; });
    for (let i = each(s, 0.1); i-- > 0;) { myPaint(y + rand(-0.3, 0.3), rand(-0.45, 0.45), rand(0.1, 0.17)); if (s.n % 2) { hitNear(dirOf(y, 0), 0.42, 2, 12); sfx.spray(); } }
  },
  shotgun(s) { for (let i = each(s, 0.12); i-- > 0;) { throwInk(dirOf(s.yaw + rand(-0.75, 0.75), clamp(s.el + rand(-0.4, 0.4), -0.6, 0.7)), 0.2, 5, 'fire'); sfx.shot(); } },
  mortar(s) { for (let i = each(s, 0.3); i-- > 0;) if (s.n <= 3) { throwInk(dirOf(s.yaw + (s.n - 2) * 0.6, s.el), 0.4, 9, 'fire'); sfx.slosh(); } },
  umbrella(s) {
    for (let i = each(s, 0.08); i-- > 0;) {
      const y = s.yaw + rand(-0.8, 0.8), e = rand(-0.55, 0.6), d = dirOf(y, e);
      myPaint(y, e, rand(0.09, 0.14)); burst(d.clone().multiplyScalar(5), S.inks[0], 2, 2); hitNear(d, 0.2, 2, 14); if (s.n % 3 === 0) sfx.splat();
    }
  },
  vacuum(s, dt) {
    polar(prop.position, s.yaw, s.el, 4.6); prop.lookAt(0, 0, 0); prop.children.forEach((m, i) => { if (i) { m.rotation.z -= dt * (9 - i * 2); } }); prop.scale.setScalar(Math.min(1.3, s.t * 2));
    for (const d of S.G.drones) if (!guest() && d.kind !== 'core' && d.kind !== 'pod' && Math.abs(turn(d.yaw - s.yaw)) < 1.3) { d.yaw += turn(s.yaw - d.yaw) * dt * 2.5; d.el += (s.el - d.el) * dt * 2.5; }
    for (const o of [...S.G.orbs]) if (o.p.angleTo(prop.position) < 0.9) { burst(o.p, S.inks[1], 6, 2); removeOrb(o); }
    for (let i = each(s, 0.09); i-- > 0;) { eraseAt(s.yaw + rand(-0.6, 0.6), s.el + rand(-0.5, 0.5), 0.17); if (s.n % 2) sfx.suck(); }
  },
};
const END = { vacuum(s) { const d = dirOf(s.yaw, s.el), p = d.clone().multiplyScalar(4.6); burst(p, S.inks[0], 40, 6); ring(p, S.inks[0], 4, 0.5); sfx.boom(true); for (let i = 0; i < 8; i++) myPaint(s.yaw + Math.cos(i * 0.785) * 0.3, s.el + Math.sin(i * 0.785) * 0.3, 0.24); myPaint(s.yaw, s.el, 0.38); hitNear(d, 0.7, 10, 50); } };
export function updateSpecial(dt) {
  const G = S.G, s = G?.special;
  if (!s) { if (prop) dropProp(); return; }
  if (S.mode !== 'play') return;
  if (G.down > 0 || G.stun > 0) { G.special = null; return dropProp(); }
  if (G.mama?.state === 'look') return;           // ママが見ている間は止まる
  s.t = Math.min(s.t + dt, SPECIALS[s.id].time);
  RUN[s.id](s, dt);
  if (G.kind === 'duel' && s.id !== 'blaster' && !s.hit && s.t > 0.4) s.hit = hitVisible(45);
  if (S.G === G && s.t >= SPECIALS[s.id].time) { END[s.id]?.(s); G.special = null; dropProp(); }
}
