// インクの塗り。プレイヤーを囲む球の内側に塗り、面積も数える。
// プレイヤーは球の中心から動かないので、球に塗るだけで壁や家具に付いたように見える。
import * as THREE from './vendor/three.module.min.js';

const COLS = 120, ROWS = 30, LOW = -40 * Math.PI / 180, STEP = 3 * Math.PI / 180;   // 面積を数える範囲：上50度〜下40度
const BATCH = 64, TAU = Math.PI * 2;

export class InkField {
  constructor(renderer) {
    this.renderer = renderer;
    this.queue = [];
    this.cells = new Int8Array(COLS * ROWS).fill(-1);   // -1:なし 0:自分 1:相手
    this.sum = [0, 0];
    this.weight = Array.from({ length: ROWS }, (_, r) => Math.cos(LOW + (r + 0.5) * STEP));
    this.total = this.weight.reduce((a, b) => a + b, 0) * COLS;
    // R:チーム G:盛り上がり A:塗られた度合い（それぞれAを掛けた値）
    this.rt = new THREE.WebGLRenderTarget(1536, 768, { depthBuffer: false, wrapS: THREE.RepeatWrapping });
    const g = this.geo = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('at', this.at = new THREE.InstancedBufferAttribute(new Float32Array(BATCH * 4), 4));
    g.setAttribute('info', this.info = new THREE.InstancedBufferAttribute(new Float32Array(BATCH * 2), 2));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 at; attribute vec2 info; varying vec2 p, i;
        void main(){ p=position.xy; i=info; gl_Position=vec4((at.xy+position.xy*at.zw)*2.-1.,0.,1.); }`,
      fragmentShader: `varying vec2 p, i;
        void main(){
          float a=atan(p.y,p.x), s=i.y, r=length(p);
          float edge=.66+.1*sin(a*3.+s)+.09*sin(a*5.-s*2.3)+.07*sin(a*9.+s*4.1);
          float c=1.-smoothstep(edge-.12,edge+.04,r);
          for(int k=0;k<4;k++){ float b=s*1.7+float(k)*1.9; float q=.8+.07*sin(b*3.); c=max(c,1.-smoothstep(.05,.13,length(p-q*vec2(cos(b),sin(b))))); }
          float h=clamp(1.-r*r/(edge*edge),0.,1.)*.7+.3*(.5+.5*sin(p.x*7.+s)*sin(p.y*8.-s));
          gl_FragColor=vec4(i.x*c,h*c,0.,c);
        }`,
    }));
    m.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(m);
    this.cam = new THREE.Camera();
    this.uni = { map: { value: this.rt.texture }, me: { value: new THREE.Color() }, foe: { value: new THREE.Color() } };
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(7, 48, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: this.uni,
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D map; uniform vec3 me, foe; varying vec3 d;
        float H(vec2 u){ vec4 t=texture2D(map,u); return t.g+t.a*.6; }
        void main(){
          vec3 n=normalize(d);
          vec2 u=vec2(atan(-n.x,-n.z)/6.2831853,asin(clamp(n.y,-1.,1.))/3.1415927+.5), e=vec2(1./1536.,1./768.)*1.5;
          vec4 t=texture2D(map,u);
          float a=smoothstep(.42,.55,t.a);
          if(a<.01) discard;
          vec3 c=mix(me,foe,smoothstep(.44,.56,t.r/max(t.a,.001)));
          vec3 b=normalize(vec3(H(u+vec2(e.x,0.))-H(u-vec2(e.x,0.)),H(u-vec2(0.,e.y))-H(u+vec2(0.,e.y)),.28));
          float l=dot(b,normalize(vec3(.45,.6,.9)));
          c=c*(.62+.45*l)+vec3(.55)*pow(max(l,0.),28.)*smoothstep(.02,.12,length(b.xy));
          gl_FragColor=vec4(c,a*.94);
          #include <colorspace_fragment>
        }`,
    }));
    this.mesh.renderOrder = 10; this.mesh.frustumCulled = false;
    renderer.domElement.addEventListener('webglcontextrestored', () => this.repaint());
    this.wipe = true;
  }
  colors(me, foe) { this.uni.me.value.set(me); this.uni.foe.value.set(foe); }
  clear() { this.queue.length = 0; this.cells.fill(-1); this.sum = [0, 0]; this.wipe = true; }
  // 塗る。r は半径（ラジアン）。新しく自分の色に変わった割合(0〜1)を返す
  splat(yaw, el, r, team) {
    this.queue.push([yaw, el, r, team, Math.random() * 50]);
    const e = r * 0.68, cosE = Math.cos(e), sl = Math.sin(el), cl = Math.cos(el);
    let gain = 0;
    const r0 = Math.max(0, Math.floor((el - e - LOW) / STEP)), r1 = Math.min(ROWS - 1, Math.floor((el + e - LOW) / STEP));
    for (let y = r0; y <= r1; y++) {
      const ce = LOW + (y + 0.5) * STEP, a = Math.sin(ce) * sl, b = Math.cos(ce) * cl;
      for (let x = 0; x < COLS; x++) {
        if (a + b * Math.cos((x + 0.5) / COLS * TAU - yaw) < cosE) continue;
        const i = y * COLS + x, old = this.cells[i];
        if (old === team) continue;
        if (old >= 0) this.sum[old] -= this.weight[y];
        this.sum[team] += this.weight[y]; gain += this.weight[y];
        this.cells[i] = team;
      }
    }
    return gain / this.total;
  }
  teamAt(yaw, el) {
    const y = Math.floor((el - LOW) / STEP);
    if (y < 0 || y >= ROWS) return -1;
    return this.cells[y * COLS + Math.floor(((yaw / TAU) % 1 + 1) % 1 * COLS) % COLS];
  }
  percent() { return this.sum.map(s => Math.max(0, Math.round(s / this.total * 1000) / 10)); }
  repaint() {
    this.wipe = true; this.queue.length = 0;
    this.cells.forEach((t, i) => { if (t >= 0) this.queue.push([(i % COLS + 0.5) / COLS * TAU, LOW + (Math.floor(i / COLS) + 0.5) * STEP, 0.07, t, i]); });
  }
  flush() {
    if (!this.wipe && !this.queue.length) return;
    const R = this.renderer;
    R.setRenderTarget(this.rt);
    if (this.wipe) { R.clear(); this.wipe = false; }
    while (this.queue.length) {
      let n = 0;
      while (this.queue.length && n < BATCH - 1) {
        const [yaw, el, r, team, seed] = this.queue.shift();
        const u = ((yaw / TAU) % 1 + 1) % 1, v = el / Math.PI + 0.5, w = r / TAU / Math.max(0.25, Math.cos(el));
        const put = x => { this.at.setXYZW(n, x, v, w, r / Math.PI); this.info.setXY(n++, team, seed); };
        put(u);
        if (u < w) put(u + 1); else if (u > 1 - w) put(u - 1);      // 真後ろの継ぎ目をまたぐ分
      }
      this.geo.instanceCount = n;
      this.at.needsUpdate = this.info.needsUpdate = true;
      R.render(this.scene, this.cam);
    }
    R.setRenderTarget(null);
  }
}

// 画面に飛びちったインク（SVGの形）
export function blobPath() {
  const s = Math.random() * 9; let d = '';
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * TAU, r = 34 + 6 * Math.sin(a * 3 + s) + 5 * Math.sin(a * 5 - s * 2) + 4 * Math.sin(a * 8 + s * 3);
    d += `${i ? 'L' : 'M'}${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`;
  }
  return d + 'Z';
}
