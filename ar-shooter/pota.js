// ストーリーの相棒「ポタ」。手のひらサイズのインクのしずく。いつも画面の左下をふわふわついてくる
import * as THREE from './vendor/three.module.min.js';
import { studio } from './king.js';
import { NAVY, SPH } from './toon.js';
const { sin, cos, abs, max, PI } = Math;
export function makePota() {
  const root = new THREE.Group(), body = new THREE.Group(), env = studio(), std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, envMap: env, roughness: 0.16, ...o });
  const skin = std(0xffc21e, { emissive: 0x6a3a00, emissiveIntensity: 0.55 }), white = std(0xffffff, { roughness: 0.3, emissive: 0x555566 }), navy = std(NAVY, { roughness: 0.1 }), pink = std(0xff6f7d, { roughness: 0.6 }), red = std(0x8a1a30, { roughness: 0.6 }), mats = [skin, white, navy, pink, red];
  const add = (g, geo, m, x, y, z, a, b = a, c = a) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(a, b, c); g.add(o); return o; };
  const P = [[0, -0.5], [0.2, -0.49], [0.37, -0.42], [0.48, -0.28], [0.515, -0.1], [0.48, 0.08], [0.39, 0.24], [0.27, 0.4], [0.17, 0.55], [0.1, 0.7], [0.05, 0.82], [0, 0.88]];
  const geo = new THREE.LatheGeometry(new THREE.SplineCurve(P.map(p => new THREE.Vector2(...p))).getPoints(34), 36), at = geo.attributes.position, home = at.array.slice(); geo.computeVertexNormals();
  root.add(body); body.add(new THREE.Mesh(geo, skin));
  const eyes = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(0.18 * s, 0.02, 0.44); g.rotation.y = 0.34 * s; body.add(g); add(g, SPH, white, 0, 0, 0, 0.135, 0.165, 0.06); const p = add(g, SPH, navy, 0, 0, 0.04, 0.082, 0.11, 0.035); add(p, SPH, white, -0.32, 0.4, 0.75, 0.34, 0.3, 0.3); return { g, p }; });
  const mouth = add(body, SPH, red, 0, -0.17, 0.475, 0.075, 0.03, 0.03); for (const s of [-1, 1]) add(body, SPH, pink, 0.33 * s, -0.14, 0.355, 0.075, 0.045, 0.03);
  const arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(0.47 * s, -0.12, 0.04); body.add(g); add(g, SPH, skin, 0.1 * s, 0, 0, 0.13, 0.075, 0.075); return g; }), feet = [-1, 1].map(s => add(body, SPH, skin, 0.17 * s, -0.5, 0.06, 0.13, 0.075, 0.16));
  let t = 0, blink = 2, talk = 0, sway = 0;
  return {
    root, tick(dt, o = {}) {            // o: { talk, scared, happy }
      t += dt; talk += ((o.talk ? 1 : 0) - talk) * (1 - Math.exp(-dt * 12)); blink -= dt; if (blink < -0.12) blink = 1.6 + Math.random() * 3;
      const sp = o.scared ? 26 : 2.4, h = o.happy ? abs(sin(t * 7)) * 0.22 : 0; sway = sin(t * 1.9) * 0.14 + (o.scared ? sin(t * 40) * 0.04 : 0);
      for (let i = 0; i < at.count; i++) { const y = home[i * 3 + 1], k = max(0, y - 0.1); at.setXYZ(i, home[i * 3] + sway * k * k * 1.6, y - abs(sway) * k * 0.2, home[i * 3 + 2] - k * k * 0.12); } at.needsUpdate = true;
      body.position.y = h; body.scale.set(1 + sin(t * 2.4) * 0.02, 1 - sin(t * 2.4) * 0.025 + h * 0.3, 1); body.rotation.z = sin(t * 1.3) * 0.05;
      mouth.scale.y = 0.02 + talk * (0.02 + abs(sin(t * 13)) * 0.06) + (o.happy ? 0.03 : 0); mouth.scale.x = o.scared ? 0.05 : 0.075;
      for (const [i, e] of eyes.entries()) { e.g.scale.y = blink < 0 ? 0.08 : o.scared ? 1.15 : 1; e.p.scale.set(o.scared ? 0.05 : 0.082, o.scared ? 0.066 : 0.11, 0.035); arms[i].rotation.z = (i ? 1 : -1) * (o.happy || o.scared ? 1.1 : 0.1) + sin(t * sp + i * PI) * (o.scared ? 0.1 : 0.2); }
      feet.forEach((f, i) => { f.position.y = -0.5 + sin(t * 3 + i * PI) * 0.03; });
    },
    dispose() { root.removeFromParent(); geo.dispose(); mats.forEach(m => m.dispose()); },
  };
}
