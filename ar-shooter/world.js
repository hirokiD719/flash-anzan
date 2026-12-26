// ストーリーモードの世界。Blenderで作った場所（world/*.bin と光の絵。作り方は tools/town.py）を読みこみ、
// 歩く・ぶつかる・ぬる・色をもどす、を受けもつ。プレイヤーはいつも原点にいて、世界のほうを動かす
import * as THREE from './vendor/three.module.min.js';
import { clamp } from './state.js';
import { backScene, renderer, field } from './view.js';

export const N = 256, SPOTS = 14;
export let EYE = 1.5; export const setEye = v => { EYE = v; };          // 目の高さ。もぐると低くなる
const cache = {}, body = 0.34;
async function read(id) {
  const res = await fetch(`./world/${id}.bin`); if (!res.ok) throw new Error(id);
  let b = await res.arrayBuffer();
  if (new Uint8Array(b, 0, 2)[0] === 0x1f) b = await new Response(new Response(b).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n;
  const take = (T, c) => { const a = new T(b, o, c); o += a.byteLength; return a; }, g = new THREE.BufferGeometry();
  g.setIndex(new THREE.BufferAttribute(take(Uint32Array, h.i), 1));
  g.setAttribute('position', new THREE.BufferAttribute(take(Int16Array, h.n * 3), 3, true)); if (h.n % 2) o += 2;
  g.setAttribute('luv', new THREE.BufferAttribute(take(Uint16Array, h.n * 2), 2, true)); g.setAttribute('ink', new THREE.BufferAttribute(take(Uint8Array, h.n * 4), 4, true));
  const tex = await new THREE.TextureLoader().loadAsync(`./world/${id}.webp`); tex.flipY = false; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.colorSpace = THREE.NoColorSpace;
  return { h, g, tex };
}
export const load = id => cache[id] ||= read(id).catch(e => { delete cache[id]; throw e; });

const mask = new Uint8Array(N * N), maskTex = new THREE.DataTexture(mask, N, N, THREE.RedFormat); maskTex.minFilter = maskTex.magFilter = THREE.LinearFilter; maskTex.unpackAlignment = 1;
const uni = {
  lm: { value: null }, mk: { value: maskTex }, box: { value: new THREE.Vector4() }, all: { value: 0 }, me: { value: new THREE.Vector3() }, time: { value: 0 },
  sp: { value: Array.from({ length: SPOTS }, () => new THREE.Vector4(0, -99, 0, 0)) }, sa: { value: new Float32Array(SPOTS).fill(9) }, ic: { value: new THREE.Color() }, bon: { value: 0 }, bf: field.uni.map, bc: field.uni.c, fog: { value: new THREE.Color() }, dawn: { value: 0 }, far: { value: 60 },
};
const mat = new THREE.ShaderMaterial({
  uniforms: uni, side: THREE.DoubleSide,
  vertexShader: `attribute vec2 luv; attribute vec4 ink; varying vec2 u; varying vec3 c, w, v; varying float k;
    void main(){ u=luv; c=ink.rgb; k=ink.a*255.; vec4 p=modelMatrix*vec4(position,1.); w=(p.xyz-modelMatrix[3].xyz)+CEN; vec4 q=viewMatrix*p; v=q.xyz; gl_Position=projectionMatrix*q; }`.replace('CEN', 'cen').replace('attribute vec2 luv;', 'uniform vec3 cen; attribute vec2 luv;'),
  fragmentShader: `uniform sampler2D lm, mk; uniform vec4 box, sp[${SPOTS}]; uniform float sa[${SPOTS}], all, time, far; uniform float dawn; uniform vec3 ic, fog, me, bc[4]; uniform float bon; uniform sampler2D bf; varying vec2 u; varying vec3 c, w, v; varying float k;
    float h2(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); }
    float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    float tile(vec2 p, vec2 s, float g, out vec2 id){ p/=s; id.y=floor(p.y); p.x+=mod(id.y,2.)*.5; id.x=floor(p.x); vec2 f=abs(fract(p)-.5); vec2 e=(.5-f)*s, d=fwidth(p)*s; float l=max(d.x,d.y); return mix(smoothstep(g*.4-l*.5,g+l,min(e.x,e.y)),.9,clamp(l/min(s.x,s.y)*1.6,0.,1.)); }
    void main(){
      float kk=floor(k+.5), pat=floor(kk/16.), em=mod(kk,16.)*.5; vec3 n=normalize(cross(dFdx(v),dFdy(v))), wn=abs(normalize(cross(dFdx(w),dFdy(w))));
      vec3 a=pow(c,vec3(2.2)); vec2 id=vec2(0.), q=wn.y>.6?w.xz:wn.x>.6?w.zy:w.xy; float t=1.;
      if(pat>.5&&pat<1.5) { t=tile(q,vec2(.62,.42),.02,id); a*=mix(.62,1.,t)*(.86+.24*h2(id)); }
      else if(pat>1.5&&pat<2.5) { t=tile(wn.y>.6?q.yx:q.yx,vec2(2.4,.2),.008,id); a*=mix(.6,1.,t)*(.84+.22*h2(id)+.12*ns(q.yx*vec2(3.,34.))); }
      else if(pat>2.5&&pat<3.5) { t=tile(q,vec2(.5,.22),.018,id); a*=mix(.55,1.,t)*(.8+.32*h2(id)); }
      else if(pat>3.5&&pat<4.5) { float r=ns(q*3.+time*.7)+ns(q*5.-time*.9); a=a*(.7+.5*r)+smoothstep(1.35,1.6,r)*.35; }
      else if(pat>4.5) a*=.92+.1*ns(q*5.)+.05*ns(q*19.);
      vec3 l=texture2D(lm,u).rgb; l=l*l*4.; if(dawn>0.) { vec3 fn=normalize(cross(dFdx(w),dFdy(w))); float up=.55+.45*abs(fn.y), ft=max(0.,dot(fn,normalize(vec3(-.3,.5,-1.)))); l=mix(l,l*.45+vec3(.62,.6,.66)*up+vec3(1.05,.68,.36)*ft*.8,dawn); } vec3 o=a*(l+.05)+a*em*(1.-dawn*.5);
      o=o*1.5; o=o/(1.+max(o.r,max(o.g,o.b))*.42);
      float g=dot(o,vec3(.3,.59,.11)), m=max(all,smoothstep(.25,.7,texture2D(mk,(w.xz-box.xy)/box.zw).r+.18*(ns(w.xz*2.2+w.y)-.5))), ed=0.; vec3 wet=vec3(0.);
      for(int i=0;i<${SPOTS};i++){ vec3 d=w-sp[i].xyz; float r=length(d); if(r>sp[i].w*1.5) continue; float e=sp[i].w*(.72+.42*ns(d.xy*5.+d.z*4.+float(i)*7.)); float b=1.-smoothstep(e-.05,e,r); m=max(m,b); ed=max(ed,b*(1.-smoothstep(2.6,5.,sa[i]))); }
      vec3 gr=vec3(g)*vec3(.92,.97,1.1)*.86; o=mix(gr,o,m);
      o=mix(o,ic*(.35+.85*min(1.,g*1.6+.25)),ed*.86);
      if(bon>.5){ vec3 d=normalize(w-me); vec4 t=texture2D(bf,vec2(atan(-d.x,-d.z)/6.2831853,asin(clamp(d.y,-1.,1.))/3.1415927+.5)); float ba=smoothstep(.42,.55,t.a); vec2 q2=smoothstep(.44,.56,t.rg/max(t.a,.001)); vec3 ci=mix(mix(bc[0],bc[1],q2.x),mix(bc[2],bc[3],q2.x),q2.y); o=mix(o,ci*(.42+.75*min(1.,g*1.5+.2)+.3*smoothstep(.75,.95,t.b)),ba*.94); }
      o=mix(o,mix(vec3(dot(fog,vec3(.33))),fog,m),clamp(-v.z/far,0.,1.)*clamp(-v.z/far,0.,1.));
      gl_FragColor=vec4(o,1.);
      #include <colorspace_fragment>
    }`,
});
uni.cen = { value: new THREE.Vector3() };

const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { all: uni.all, time: uni.time, hue: uni.dawn },
  vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float all, time, hue; varying vec3 d; float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
    void main(){ vec3 n=normalize(d); float y=max(0.,n.y); vec3 c=mix(vec3(.30,.16,.42),vec3(.035,.05,.19),pow(y,.45));
      vec3 q=n*46., i=floor(q); float s=h(i); if(s>.988&&n.y>.02) c+=vec3(1.,.95,.8)*(1.-smoothstep(.05,.42,length(fract(q)-.5)))*(.55+.45*sin(time*2.+s*900.));
      vec3 m=normalize(vec3(.32,.62,-.72)); float r=acos(clamp(dot(n,m),-1.,1.)); vec3 mo=vec3(1.,.93,.7)*(1.-.12*smoothstep(.02,.03,length(n-m-vec3(.02,.015,0.)))); c=mix(c,mo,1.-smoothstep(.085,.09,r)); c+=vec3(.5,.42,.5)*.4*exp(-r*7.);
      vec3 mr=mix(vec3(1.,.62,.36),vec3(.36,.62,.95),smoothstep(0.,.55,y)); float su=dot(n,normalize(vec3(0.,.1,-1.))); mr+=vec3(1.,.8,.45)*(smoothstep(.985,.99,su)+.45*pow(max(0.,su),24.)); c=mix(c,mr,hue); float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g)*vec3(.95,.98,1.08),c,all); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` }));
sky.renderOrder = -5;

export const root = new THREE.Group(), pos = new THREE.Vector3(); root.visible = false; backScene.add(root);
const props = new THREE.Group(); root.add(props); root.add(sky);
export let zone = null;
let mesh = null, spot = 0, ghosts = [];
export async function enter(id) {
  const z = await load(id); leave(); zone = { id, ...z.h };
  uni.lm.value = z.tex; uni.cen.value.set(...z.h.c); mesh = new THREE.Mesh(z.g, mat); mesh.scale.setScalar(z.h.s); mesh.position.set(...z.h.c); mesh.frustumCulled = false; root.add(mesh);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const p = z.g.attributes.position; for (let i = 0; i < p.count; i += 3) { const a = p.getX(i) * z.h.s + z.h.c[0], b = p.getZ(i) * z.h.s + z.h.c[2]; x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); }
  uni.box.value.set(x0, z0, x1 - x0, z1 - z0); zone.box = [x0, z0, x1 - x0, z1 - z0]; mask.fill(0); maskTex.needsUpdate = true; uni.all.value = 0; uni.dawn.value = 0; uni.sa.value.fill(9); for (const s of uni.sp.value) s.set(0, -99, 0, 0);
  uni.fog.value.set(id === 'water' ? 0x1b1836 : id === 'house' ? 0x141a3c : id === 'school' ? 0x232a5c : id === 'park' ? 0x33245e : id === 'attic' ? 0x1a2048 : id === 'box' ? 0x3a2a6a : 0x3a2358); uni.far.value = id === 'park' || id === 'box' ? 84 : id === 'town' || id === 'school' ? 62 : 48; sky.visible = id !== 'water';
  root.visible = true; return zone;
}
export function leave() { if (mesh) root.remove(mesh); mesh = null; zone = null; root.visible = false; [...props.children].forEach(o => props.remove(o)); ghosts = []; }
export const add = o => { props.add(o); return o; }, drop = o => props.remove(o);
export const battle = on => { uni.bon.value = on ? 1 : 0; };
export const dawn = v => { uni.dawn.value = v; if (v) uni.fog.value.set(0xffc9a0); };          // 朝の光
export const setInk = c => uni.ic.value.set(c);

// ---- 色をもどす ----
const cell = (x, z) => [(x - zone.box[0]) / zone.box[2] * N, (z - zone.box[1]) / zone.box[3] * N];
export function heal(x, z, r) {
  const [u, v] = cell(x, z), a = r / zone.box[2] * N, b = r / zone.box[3] * N;
  for (let j = Math.max(0, Math.floor(v - b)); j <= Math.min(N - 1, v + b); j++) for (let i = Math.max(0, Math.floor(u - a)); i <= Math.min(N - 1, u + a); i++) { const d = Math.hypot((i + 0.5 - u) / a, (j + 0.5 - v) / b), q = 255 * clamp((1 - d) * 3, 0, 1); if (q > mask[j * N + i]) mask[j * N + i] = q; }
  maskTex.needsUpdate = true;
}
export const coloured = (x, z) => { const [u, v] = cell(x, z); return uni.all.value > 0.9 || mask[clamp(v | 0, 0, N - 1) * N + clamp(u | 0, 0, N - 1)] > 110; };
export const dawning = () => uni.dawn.value > 0, drain = () => { mask.fill(0); maskTex.needsUpdate = true; ghosts = []; for (const s of uni.sp.value) s.set(0, -99, 0, 0); };
export const flood = v => { uni.all.value = v; };
export const flooded = () => uni.all.value;
export const maskOf = () => mask, touch = () => { maskTex.needsUpdate = true; };
// 広がる色の波（バトルに勝ったときなど）
export function wave(x, z, r, sec = 1.4) { ghosts.push({ x, z, r, sec, t: 0 }); }
export function splat(p, r) { const i = spot++ % SPOTS; uni.sp.value[i].set(p.x, p.y, p.z, r); uni.sa.value[i] = 0; heal(p.x, p.z, r * 1.25); }

// ---- 動く・ぶつかる ----
const inside = (s, x, z) => { const dx = x - s[0], dz = z - s[1], c = Math.cos(s[4]), n = Math.sin(s[4]); return [dx * c - dz * n, dx * n + dz * c, c, n]; };
export const extra = [];             // 扉など、あとから置く通れない箱
export function clear(x, z, r = body, low) { return ![...zone.solids, ...extra].some(s => { if (low && s[5] < low) return false; const [a, b] = inside(s, x, z); return Math.hypot(Math.max(0, Math.abs(a) - s[2]), Math.max(0, Math.abs(b) - s[3])) < r; }); }
export function walk(p, dx, dz, r = body) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
  for (let i = 0; i < n; i++) {
    p.x += dx / n; p.z += dz / n;
    for (let k = 0; k < 3; k++) for (const s of [...zone.solids, ...extra]) {
      if (s[6] > (EYE < 1 ? 0.6 : 1.7)) continue;
      const [a, b, c, m] = inside(s, p.x, p.z), ca = clamp(a, -s[2], s[2]), cb = clamp(b, -s[3], s[3]); let ox = a - ca, oz = b - cb, d = Math.hypot(ox, oz);
      if (d >= r) continue;
      if (d < 1e-5) { const ex = s[2] - Math.abs(a), ez = s[3] - Math.abs(b); if (ex < ez) { ox = Math.sign(a) || 1; oz = 0; d = -ex; } else { ox = 0; oz = Math.sign(b) || 1; d = -ez; } } else { ox /= d; oz /= d; }
      const push = r - d, lx = ox * push, lz = oz * push; p.x += lx * c + lz * m; p.z += -lx * m + lz * c;
    }
  }
}
// ねらった先が何メートル先か（床・かべ・箱）
const roof = (id, z, x) => id === 'park' ? x < -10 && x > -23 && z < 1 && z > -13 ? 3.4 : 99 : id === 'house' ? 2.9 : id === 'attic' ? 3 : id === 'box' ? 99 : id === 'school' ? z > 6 ? 99 : z < -20 ? 6 : 3.5 : z < -56 ? 7 : 4;      // 天井の高さ
export function ray(d, from = pos, y = EYE, max = 30) {
  let t = max; if (d.y < -0.01) t = Math.min(t, -y / d.y);
  if (zone.id !== 'town' && d.y > 0.01) t = Math.min(t, (roof(zone.id, from.z, from.x) - y) / d.y);
  for (const s of [...zone.solids, ...extra]) {
    const [a, b, c, n] = inside(s, from.x, from.z), vx = d.x * c - d.z * n, vz = d.x * n + d.z * c; let lo = 0, hi = t, ok = true;
    for (const [o, v, h] of [[a, vx, s[2]], [b, vz, s[3]]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(o) > h) ok = false; continue; } const p = (-h - o) / v, q = (h - o) / v; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); }
    if (!ok || lo > hi || lo <= 0) continue; const hy = y + d.y * lo; if (hy < s[5] && hy > s[6]) t = lo; else if (hy >= s[5] && d.y < 0) { const k = (s[5] - y) / d.y; if (k > lo && k < hi) t = Math.min(t, k); }
  }
  return t;
}
export const sees = (a, b, low = 1.2) => { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1e-3, d = { x: dx / l, y: 0, z: dz / l }; return ray(d, a, low, l) >= l - 0.05; };
export function frame(dt) {
  uni.time.value += dt; for (let i = 0; i < SPOTS; i++) uni.sa.value[i] += dt;
  for (let i = ghosts.length; i--;) { const g = ghosts[i]; g.t += dt; const k = Math.min(1, g.t / g.sec); heal(g.x, g.z, g.r * (1 - (1 - k) ** 2)); if (k >= 1) ghosts.splice(i, 1); }
  uni.me.value.set(pos.x, EYE, pos.z); root.position.set(-pos.x, -EYE, -pos.z); sky.position.set(pos.x, EYE, pos.z);
}
export const warmUp = cam => renderer.compile(backScene, cam);
