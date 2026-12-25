// Blenderで作ったインク大王（models/king.bin、作り方は tools/king.py）を読みこんで動かす。
// 読みこめるまでは monsters.js の簡単な形を使う
import * as THREE from './vendor/three.module.min.js';
import { renderer } from './view.js';

let data = null, wait = null;
export const kingReady = () => !!data;
export const loadKing = () => wait ||= loadModel('./models/king.bin').then(m => { data = m; }).catch(() => { wait = null; });
export async function loadModel(url) {
  const res = await fetch(url); if (!res.ok) throw new Error(url);
  let b = await res.arrayBuffer();
  if (new Uint8Array(b, 0, 2)[0] === 0x1f) b = await new Response(new Response(b).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();      // 圧縮して置いてある
  const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n;
  const take = (T, c) => { const a = new T(b, o, c); o += a.byteLength; return a; }, g = new THREE.BufferGeometry(), at = (name, T, k, norm) => g.setAttribute(name, new THREE.BufferAttribute(take(T, h.n * k), k, norm));
  at('position', Int16Array, 3, true); if (h.n * 6 % 4) o += 2; at('normal', Int8Array, 4, true); at('paint', Uint8Array, 4, true); at('surf', Uint8Array, 4, true); at('skinIndex', Uint8Array, 4, false); at('skinWeight', Uint8Array, 4, true);
  g.setIndex(new THREE.BufferAttribute(take(Uint16Array, h.i), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2); g.keep = true; return { g, h };
}
// つやの写りこみ用の、小さなスタジオ
let env;
export function studio() {
  if (env) return env; const s = new THREE.Scene(), add = (c, k, x, y, z, w, hh) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: 1, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){float y=normalize(d).y;gl_FragColor=vec4(mix(vec3(.16,.13,.22),vec3(.55,.62,.85),smoothstep(-.4,.9,y)),1.);}' })));
  add('#fff4e0', 9, -5, 7, 5, 5, 4); add('#ffffff', 4, 6, 3, 5, 1.6, 6); add('#7aa8ff', 5, 6, 2, -6, 5, 5); add('#ff7ac8', 4, -7, 0, -5, 4, 5);
  const p = new THREE.PMREMGenerator(renderer); env = p.fromScene(s, 0.03).texture; s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return env;
}
// 絵の具（頂点の色）・インクの色・つや・影・顔の絵をまとめた材質。king と人のキャラで使う
const none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true;
export function paintMat(color, face = none) {
  const u = { ink: { value: new THREE.Color(color) }, eye: { value: new THREE.Color('#ffffff') }, hit: { value: 0 }, alt: { value: new THREE.Color('#ffffff') }, cold: { value: 0 }, face: { value: face }, glowFace: { value: 0 }, unit: { value: 1 }, grey: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ envMap: studio(), envMapIntensity: 0.8, roughness: 1, metalness: 1 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec4 paint, surf; varying vec4 vP, vS; varying vec3 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=paint; vS=surf; vR=position;');
    s.fragmentShader = 'uniform vec3 ink, eye, alt; uniform float cold, hit, glowFace, unit, grey; uniform sampler2D face; varying vec4 vP, vS; varying vec3 vR;\n' + s.fragmentShader
      .replace('#include <color_fragment>', 'float ao=pow(clamp(vS.a*1.6,0.,1.),.75); vec3 base=pow(vP.rgb,vec3(2.2)); diffuseColor.rgb=base*mix(vec3(1.),ink,vP.a); diffuseColor.rgb*=mix(mix(vec3(.55,.5,.75),vec3(1.),ao),vec3(1.),vS.b); vec3 lit=mix(mix(vec3(1.),alt,step(.78,vS.b)*step(vS.b,.86)),eye,step(.95,vS.b)); diffuseColor.rgb*=lit; float isF=step(.3,vS.r)*step(vS.r,.7); vec3 rp=vR*unit; vec4 fc=texture2D(face,vec2(rp.x*2.+.5,(rp.y-.3)*2.+.5))*isF*step(.04,rp.z); diffuseColor.rgb=mix(diffuseColor.rgb,fc.rgb/max(fc.a,.001),fc.a);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=max(vS.g,.05);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=step(.7,vS.r);')
      .replace('#include <emissivemap_fragment>', 'float fr=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),3.); totalEmissiveRadiance+=mix(vec3(.35,.4,.7),ink,vP.a*.6)*fr*.55*ao*(1.-step(.3,vS.r)*.7)*(1.-vS.b)+fc.rgb*glowFace*.9+base*mix(lit,ink,vP.a)*vS.b*.75+hit*vec3(.7)+cold*vec3(0.,.12,.3);')
      .replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.3,.59,.11))),grey);\n#include <opaque_fragment>')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=mix(ao*ao,1.,.15);');
  };
  return { mat, u };
}
// 骨つきの1体。move(by, u, t, d, dt, charge) で動かす。makeDrone・makeMonster と同じ使い方
export function makeRig({ g, h }, size, color, move, setup) {
  const { mat, u } = paintMat(color);
  const B = h.bones.map(([name, p]) => { const b = new THREE.Bone(); b.name = name; b.userData.p = p; return b; }), by = {};
  h.bones.forEach(([name, p, q], i) => { const b = B[i], w = q < 0 ? [0, 0, 0] : h.bones[q][1]; b.position.set(p[0] - w[0], p[1] - w[1], p[2] - w[2]); b.userData.home = b.position.clone(); by[name] = b; if (q >= 0) B[q].add(b); });
  const m = new THREE.SkinnedMesh(g, mat), root = new THREE.Group(), k = h.scale; root.add(B[0], m); m.frustumCulled = false; root.updateMatrixWorld(true);
  // 位置は -1〜1 の整数で入っているので、骨の行列の側で大きさを戻す
  const sk = new THREE.Skeleton(B); sk.boneInverses.forEach(x => x.multiply(new THREE.Matrix4().makeScale(k, k, k))); m.bind(sk, new THREE.Matrix4());
  const top = new THREE.Group(), body = new THREE.Group(), extra = []; top.add(body); body.add(root); body.scale.setScalar(size * 1.15); let t = Math.random() * 9, seen = 1; setup?.(by, extra);
  return { root: top, color, body: root, by, u, tick(dt, flash, charge, d) {
    t += dt; u.hit.value = flash * 0.6; u.cold.value = d?.slow > 0 && !flash ? 1 : 0;
    if (d?.fade !== undefined && Math.abs(d.fade - seen) > 0.01) { seen = d.fade; mat.transparent = seen < 0.98; mat.opacity = seen; mat.depthWrite = seen > 0.5; }
    move(by, u, t, d, dt, charge);
  }, dispose() { mat.dispose(); sk.dispose(); for (const o of extra) o.material.dispose(); } };
}
export function makeKing(size, color) {
  const { sin, cos, max, PI } = Math; let cast = 0;
  return makeRig(data, size, color, (by, u, t, d = {}, dt) => {
    cast += ((d.cast > 0 ? 1 : 0) - cast) * (1 - Math.exp(-dt * 9));
    const br = sin(t * 2.2), H = by.head; H.scale.set(1 + br * 0.018, 1 - br * 0.022, 1 + br * 0.018); H.rotation.set(-0.05 * cast + sin(t * 1.1) * 0.03, sin(t * 0.7) * 0.1, sin(t * 1.5) * 0.05); H.position.y = H.userData.home.y + br * 0.03 + cast * 0.08;
    by.crown.position.y = by.crown.userData.home.y + max(0, sin(t * 2.2 - 0.7)) * 0.035; by.crown.rotation.set(sin(t * 2.2 - 1) * 0.03, d.wink ? sin(t * 30) * 0.3 : 0, sin(t * 1.5 - 0.8) * 0.05);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 2 * PI; for (let j = 0; j < 5; j++) { const w = sin(t * 2 - j * 0.75 + i * 1.7) * (0.03 + j * 0.035) * (d.rage ? 1.5 : 1), v = cos(t * 1.5 - j * 0.6 + i * 2.3) * 0.03 * j; by[`t${i}_${j}`].rotation.set(cos(a) * w, v, -sin(a) * w); } }
    for (const [i, s] of [[8, 1], [9, -1]]) { for (let j = 0; j < 4; j++) by[`t${i}_${j}`].rotation.set(sin(t * 2.6 + s - j * 0.5) * 0.05 + cast * 0.05, 0, s * (sin(t * 2.2 + s - j * 0.5) * 0.05 + cast * 0.17)); by[s > 0 ? 'hand0' : 'hand1'].rotation.set(-cast * 0.2, sin(t * 1.7) * 0.12, s * (-0.12 + sin(t * 2.2 - 1.5) * 0.1 - cast * 0.45)); }
    for (let j = 0; j < 3; j++) by[`cape${j}`].rotation.set(0.08 + sin(t * 1.9 + j) * 0.07 + cast * 0.12, 0, sin(t * 1.6 + j * 1.3) * 0.05);
    u.eye.value.set(d.rage ? '#ff2a3d' : d.wink ? '#ffd400' : '#ffffff');
  });
}
