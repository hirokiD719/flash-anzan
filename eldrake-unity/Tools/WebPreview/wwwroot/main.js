// 確認用プレビューの描画・入力・音。シェーダーは Assets/Resources/Shaders を GLSL に写したもの。
import { dotnet } from './_framework/dotnet.js';
const cv = document.getElementById('gl'), uc = document.getElementById('ui'), msg = document.getElementById('msg');
const bar = (v, t) => { const f = document.getElementById('fill'), n = document.getElementById('note'); if (f) f.style.width = Math.round(v * 100) + '%'; if (n) n.textContent = t; };
const gl = cv.getContext('webgl2', { antialias: true, alpha: false }), g2 = uc.getContext('2d');
const F = v => { const s = v.slice(); return new Float32Array(s.buffer, s.byteOffset, s.byteLength / 4); };

// ---------- シェーダー ----------
const toon = `// 人物の質感。k: 0=布 1/3=肌 2/3=髪 1=金属。v=(くぼみの暗さ, つや, 種類, 影の強さ)
vec3 toon(vec3 b,vec4 v,vec3 n,vec3 e,vec3 l,float sh,vec3 shade){
float skin=1.-smoothstep(.1,.2,abs(v.z-.333)),hair=1.-smoothstep(.1,.2,abs(v.z-.667)),metal=smoothstep(.8,.95,v.z),cloth=1.-max(skin,max(hair,metal));
float ao=v.x,nl=dot(n,l)*.5+.5,nv=clamp(dot(n,e),0.,1.),f=1.-nv,lum=dot(b,vec3(.3,.59,.11));
float d=min(nl,mix(sh*.75+.2,sh*.5+.5,skin))*mix(.82,1.,ao);
float r=smoothstep(.43,.51,d),r2=smoothstep(.52,.74,d);
vec3 sat=b*mix(vec3(1.),b/max(.08,max(b.r,max(b.g,b.b))),.45);
vec3 dk=sat*mix(shade,vec3(1.),.3)*vec3(.98,.9,1.);
dk=mix(dk,b*vec3(.97,.77,.74),skin);dk=mix(dk,sat*vec3(.70,.60,.74),hair);
vec3 c=mix(dk,b*mix(vec3(.95,.94,.97),vec3(1.05,1.04,1.01),r2),r);
c+=sat*vec3(.16,.03,.0)*r*(1.-r)*4.*(.35+.65*skin);
c*=mix(mix(vec3(.86,.84,.95),vec3(1.04,1.03,1.),n.y*.5+.5),vec3(1.),skin*.8);
c*=mix(vec3(.55,.42,.56),vec3(1.),smoothstep(.15,.95,ao));
vec3 h=normalize(e+l);float nh=dot(n,h);
float z=n.y-e.y*.9-.40+sin(atan(n.x,n.z)*34.)*.022+sin(atan(n.x,n.z)*13.)*.03;
float ring=smoothstep(.12,.05,abs(z))*smoothstep(.25,.55,nv)*(.35+.65*r);
c=mix(c,min(vec3(1.),b*1.35+.22),ring*.6*hair);c+=b*smoothstep(.05,.75,n.y)*r*.10*hair;
vec3 q=reflect(-e,n);float y=q.y+q.x*.18;
vec3 env=mix(vec3(.40,.36,.52),vec3(.78,.76,.88),smoothstep(-.75,-.08,y));env=mix(env,vec3(.52,.48,.62),smoothstep(-.08,.02,y));env=mix(env,vec3(1.22,1.18,1.12),smoothstep(.08,.42,y));env=mix(env,vec3(.92,.94,1.04),smoothstep(.55,.95,y));
vec3 m=b*env*mix(.80,1.06,r)*mix(vec3(.6,.48,.6),vec3(1.),smoothstep(.15,.95,ao));m+=(b*.6+.4)*smoothstep(.93,.965,nh)*r*.75;c=mix(c,m,metal);
c=mix(c,min(vec3(1.),b*1.35+.18),smoothstep(.90,.97,nh)*r*v.y*.55*cloth);
float rim=smoothstep(.60,.80,f)*smoothstep(-.35,.45,n.y+.35*dot(n,l))*(.4+.6*r);
c+=(b*.55+vec3(.42,.40,.36))*rim*mix(.34,.16,skin)*smoothstep(1.,.996,n.y);
c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.10);return mix(b,c,v.w);}
`;
const head = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;`;
// 骨の行列は 3x4。骨のないモデルは skin=0
const sk = `layout(location=4)in vec2 uv;layout(location=5)in vec4 bw;uniform vec4 bn[96];uniform int skin;
void pose(inout vec3 q,inout vec3 a,inout vec3 b){if(skin==0)return;int i=int(bw.x*255.+.5)*3,j=int(bw.y*255.+.5)*3;vec4 X=mix(bn[i],bn[j],bw.z),Y=mix(bn[i+1],bn[j+1],bw.z),Z=mix(bn[i+2],bn[j+2],bw.z);mat3 m=mat3(X.xyz,Y.xyz,Z.xyz);q=m*q+vec3(X.w,Y.w,Z.w);a=m*a;b=m*b;}`;
const vs = head + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 t;layout(location=3)in vec4 c;${sk}
uniform mat4 vp,w,sm;uniform vec3 eye;uniform vec4 col;uniform float outline;out vec4 vc;out vec3 vn;out vec3 vv;out vec4 vs;out vec2 vu;
void main(){vec3 q=p,nn=n,tt=t.xyz;pose(q,nn,tt);if(skin==0){q=(w*vec4(p,1.)).xyz;tt=mat3(w)*t.xyz;nn=transpose(inverse(mat3(w)+mat3(1e-7)))*n;}
if(outline>0.){float dist=length(eye-q);q+=tt/max(1e-4,length(tt))*t.w*(skin>0?clamp(dist*.0014,.0035,.017):outline);if(skin>0)q-=(eye-q)/max(1e-3,dist)*.012;}vu=uv;vn=normalize(nn);vv=eye-q;vs=sm*vec4(q,1.);vc=c*col;gl_Position=vp*vec4(q,1.);}`;
const fs = head + `in vec4 vc;in vec3 vn;in vec3 vv;in vec4 vs;in vec2 vu;out vec4 o;uniform vec3 sun,shade,fogc;uniform vec2 fog;uniform vec4 flash;uniform int mode,skin;uniform sampler2DShadow sh;uniform sampler2D tx;
float shadow(){vec3 s=vs.xyz*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;float a=0.;for(int i=0;i<9;i++)a+=texture(sh,vec3(s.xy+vec2(float(i%3)-1.,float(i/3)-1.)*1.15/2048.,s.z-.0016));return a/9.;}
${toon}
vec3 fg(vec3 c){return mix(c,fogc,clamp((length(vv)-fog.x)/max(.01,fog.y-fog.x),0.,1.));}
void main(){if(mode==2){o=vc;return;}vec3 b=vc.rgb,sd=shade;if(skin>0)b=texture(tx,vu).rgb;if(mode==1){vec3 k=b*vec3(.28,.2,.3);if(skin>0){k=b*b*vec3(.42,.27,.36);if(abs(vc.b-.333)<.15)k=b*vec3(.62,.33,.30);}o=vec4(fg(k),1.);return;}
if(skin>0){o=vec4(fg(mix(toon(b,vc,normalize(vn),normalize(vv),-sun,shadow(),shade),flash.rgb,flash.a)),1.);return;}
vec3 n=normalize(vn);float l=dot(n,-sun)*.5+.5;l=min(l,shadow()*.75+.2);
float r=smoothstep(.46,.54,l);vec3 c=b*mix(sd,vec3(1.),r);c+=pow(1.-clamp(dot(n,normalize(vv)),0.,1.),3.)*r*.16;c=mix(b,c,vc.a);c=mix(c,flash.rgb,flash.a);o=vec4(fg(c),1.);}`;
const dv = head + `layout(location=0)in vec3 p;${sk}uniform mat4 vp,w;void main(){vec3 q=p,a=p,b=p;pose(q,a,b);gl_Position=vp*(skin>0?vec4(q,1.):w*vec4(p,1.));}`, df = head + `void main(){}`;
function prog(v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return new Proxy({ p }, { get: (t, k) => k in t ? t[k] : t[k] = gl.getUniformLocation(p, k) }); }
const P = prog(vs, fs), D = prog(dv, df), meshes = new Map(), texs = new Map(), SM = 2048;
const smT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, smT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM); for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['COMPARE_MODE', 'COMPARE_REF_TO_TEXTURE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
const smF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, smF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, smT, 0); gl.drawBuffers([gl.NONE]);
const PS = 512, ptF = gl.createFramebuffer(), ptT = gl.createTexture(), ptD = gl.createRenderbuffer(); gl.bindTexture(gl.TEXTURE_2D, ptT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, PS, PS); gl.bindRenderbuffer(gl.RENDERBUFFER, ptD); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, PS, PS); gl.bindFramebuffer(gl.FRAMEBUFFER, ptF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ptT, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, ptD);

// ---------- 行列（列優先。Unity と同じ左手系で z が奥） ----------
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const rot = (q, v) => { const [x, y, z, w] = q, [a, b, c] = v, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
const view = (r, u, f, p) => { const d = v => -(v[0] * p[0] + v[1] * p[1] + v[2] * p[2]); return new Float32Array([r[0], u[0], f[0], 0, r[1], u[1], f[1], 0, r[2], u[2], f[2], 0, d(r), d(u), d(f), 1]); };
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const W = new Float32Array(16); let calls = 0;
const world = (l, o) => { W.set([l[o + 4], l[o + 5], l[o + 6], 0, l[o + 7], l[o + 8], l[o + 9], 0, l[o + 10], l[o + 11], l[o + 12], 0, l[o + 13], l[o + 14], l[o + 15], 1]); return W; };
// 拡大率がマイナスだと面の向きが反転する（Unity は自動で直す）
const flip = (l, o) => { const a = [l[o + 4], l[o + 5], l[o + 6]], b = [l[o + 7], l[o + 8], l[o + 9]], c = cross(a, b); return c[0] * l[o + 10] + c[1] * l[o + 11] + c[2] * l[o + 12] < 0; };

// ---------- 人物モデル（骨と絵） ----------
const files = new Map(), pics = new Map(); let pal = null, use = [];
const HEROES = 'allen mirei fio gald riese toto igna nox valerie celes luxia shion kai ordo iris amane shishiri mei sylvie lumie cocotte kureha momoha komame rosetta gateau vulka melvie zephyr solaris nidra miel icedragon valganos vald guardian golem treant mochi mochi2 yuki yuki2 oni oni2 kooni choco choco2 choco3 crab kingcrab jelly ghost captain nerine moray echofish coralguard angler coral stamp sack unsaid whale'.split(' '), MOBS = 'slime goblin bat mage mushroom wisp roller beetle mimic'.split(' ');     // MOBS は形が1つ、絵が属性ごとに5枚
const white = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, white); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
const get = async f => { const r = await fetch('chars/' + f); if (!r.ok) throw Error(f + ' ' + r.status); return r; };
async function fetchShape(id) { const r = await get(id + '.bytes.gz'); files.set(id, new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())); }
// 絵は圧縮したまま持っておき、使う時にほどいて GPU に載せる。長く使っていないものから下ろす（スマホのメモリ対策）
const packs = new Map(), KEEP = (navigator.deviceMemory || 4) < 4 ? 14 : 20; let turn = 0, redo = [];
async function fetchPic(id) { packs.set(id, await (await get(id + '.webp')).blob()); }
function want(id) {
  const p = pics.get(id); if (p) { p.at = turn; return p.t; } if (!packs.has(id)) return null;
  const q = { t: null, at: turn }; pics.set(id, q); createImageBitmap(packs.get(id), { imageOrientation: 'flipY' }).then(im => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close(); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); q.t = t; q.at = turn;
    if (redo.length) { const l = redo; redo = []; const keep = [pal, use]; for (const r of l) { pal = r.pal; use = r.use; draw(r.target, r.cam, r.list, r.n); } [pal, use] = keep; }
    const old = [...pics].filter(([, v]) => v.t && turn - v.at > 90).sort((a, b) => a[1].at - b[1].at); while (pics.size > KEEP && old.length) { const [k, v] = old.shift(); gl.deleteTexture(v.t); pics.delete(k); }
  }).catch(e => { pics.delete(id); console.warn('絵を読めません', id, e); }); return null;
}
const SETS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].flatMap(i => ['set' + i, 'sky' + i]);
const fetchChar = id => MOBS.includes(id) ? Promise.all([fetchShape(id), ...[0, 1, 2, 3, 4].map(e => fetchPic(id + '_' + e))]) : Promise.all([fetchShape(id), fetchPic(id)]);
const asset = name => { const d = files.get(name); if (!d) lost = true; return d; };
function skin(id, uv, b) { const m = meshes.get(id); gl.bindVertexArray(m.vao); [[uv, 2, gl.FLOAT, false], [b, 4, gl.UNSIGNED_BYTE, true]].forEach(([d, k, ty, nm], i) => { const q = gl.createBuffer(); m.bufs.push(q); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, d.slice(), gl.STATIC_DRAW); gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, k, ty, nm, 0, 0); }); gl.bindVertexArray(null); }
function bones(d, t) { pal = F(d); use = t ? t.split(',').map(x => { const [n, a, c] = x.split(':'); return [n, +a, +c]; }) : []; }
const bindSkin = (Q, i) => { gl.uniform1i(Q.skin, i ? 1 : 0); if (!i) return true; const [n, a, c] = use[i - 1], t = want(n); if (!t) return false; gl.uniform4fv(Q.bn, pal.subarray(a * 12, (a + c) * 12)); if (Q === P) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.activeTexture(gl.TEXTURE0); } return true; };

function draw(target, camV, listV, n) {
  if (window.__blind && !target) return;      // 確認用: 早送りの間は描かない
  const c = F(camV), l = F(listV); if (!target) turn++; const q = [c[3], c[4], c[5], c[6]], eye = [c[0], c[1], c[2]], w = target ? PS : cv.width, h = target ? PS : cv.height, sun = [c[14], c[15], c[16]];
  const R = rot(q, [1, 0, 0]), U = rot(q, [0, 1, 0]), Z = rot(q, [0, 0, 1]), f = 1 / Math.tan(c[7] * Math.PI / 360), near = c[8], far = c[9], proj = new Float32Array([f * h / w, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (far - near), 1, 0, 0, -2 * far * near / (far - near), 0]), vp = mul(proj, view(R, U, Z, eye));
  const sd = Math.hypot(c[17] - eye[0], c[18] - eye[1], c[19] - eye[2]), ext = target ? 3 : Math.min(24, Math.max(7, sd * 1.15)), sr = norm(cross([0, 1, 0], sun)), su = cross(sun, sr), sc = target ? [eye[0] + Z[0] * 4, eye[1] + Z[1] * 4, eye[2] + Z[2] * 4] : [c[17], c[18], c[19]], so = sc.map((x, i) => x - sun[i] * 50), sm = mul(new Float32Array([1 / ext, 0, 0, 0, 0, 1 / ext, 0, 0, 0, 0, 2 / 100, 0, 0, 0, -1, 1]), view(sr, su, sun, so));
  const near2 = o => target ? Math.hypot(l[o + 13] - eye[0], l[o + 14] - eye[1], l[o + 15] - eye[2]) < 60 : l[o + 14] > -200;
  // 骨が1本だけの物（舞台のかたまり）は、画面や影の範囲の外なら飛ばす
  const seen = (o, light) => { const s = l[o + 3]; if (!s || use[s - 1][2] !== 1) return true; const m = meshes.get(l[o]), b = pal.subarray(use[s - 1][1] * 12), p = m.mid, w = [0, 1, 2].map(i => b[i * 4] * p[0] + b[i * 4 + 1] * p[1] + b[i * 4 + 2] * p[2] + b[i * 4 + 3]); if (light) return Math.hypot(w[0] - sc[0], w[1] - sc[1], w[2] - sc[2]) < m.rad + ext * 1.42; const d = w.map((x, i) => x - eye[i]), dot = v => d[0] * v[0] + d[1] * v[1] + d[2] * v[2], z = dot(Z), fx = f * h / w0; return z > -m.rad && Math.abs(dot(U)) * f - z < m.rad * Math.hypot(1, f) && Math.abs(dot(R)) * fx - z < m.rad * Math.hypot(1, fx); }, w0 = w;
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.depthMask(true); gl.disable(gl.BLEND); calls = 0;
  gl.bindFramebuffer(gl.FRAMEBUFFER, smF); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(D.p); gl.uniformMatrix4fv(D.vp, false, sm); gl.cullFace(gl.BACK); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
  for (let i = 0; i < n; i++) { const o = i * 24; if (!l[o + 2] || !near2(o) || !seen(o, true)) continue; const m = meshes.get(l[o]); if (!bindSkin(D, l[o + 3])) continue; gl.uniformMatrix4fv(D.w, false, world(l, o)); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); calls++; } gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target ? ptF : null); gl.viewport(0, 0, w, h); gl.clearColor(c[10], c[11], c[12], target ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(P.p); gl.uniformMatrix4fv(P.vp, false, vp); gl.uniformMatrix4fv(P.sm, false, sm); gl.uniform3fv(P.eye, eye); gl.uniform3fv(P.sun, sun); gl.uniform3f(P.shade, c[20], c[21], c[22]); gl.uniform3f(P.fogc, c[23], c[24], c[25]); gl.uniform2f(P.fog, c[26], c[27]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, smT); gl.uniform1i(P.sh, 0); gl.uniform1i(P.tx, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, white); gl.activeTexture(gl.TEXTURE0);
  const one = (o, mode, outline) => { const m = meshes.get(l[o]); if (!bindSkin(P, l[o + 3])) return; gl.uniform1i(P.mode, mode); gl.uniform1f(P.outline, outline); gl.uniform4f(P.col, l[o + 16], l[o + 17], l[o + 18], l[o + 19]); gl.uniform4f(P.flash, l[o + 20], l[o + 21], l[o + 22], l[o + 23]); gl.uniformMatrix4fv(P.w, false, world(l, o)); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); calls++; };
  for (let i = 0; i < n; i++) { const o = i * 24, k = l[o + 1]; if (k > 1 || !near2(o) || !seen(o)) continue; const fl = flip(l, o); gl.cullFace(fl ? gl.FRONT : gl.BACK); one(o, 0, 0); if (k === 0) { gl.cullFace(fl ? gl.BACK : gl.FRONT); one(o, 1, .022); } }
  gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.depthMask(false); for (const k of [2, 3]) { gl.blendFunc(gl.SRC_ALPHA, k === 3 ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); for (let i = 0; i < n; i++) if (l[i * 24 + 1] === k && near2(i * 24)) one(i * 24, 2, 0); } gl.depthMask(true);
  if (target) { const px = new Uint8ClampedArray(PS * PS * 4); gl.readPixels(0, 0, PS, PS, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = document.createElement('canvas'); t.width = t.height = PS; const x = t.getContext('2d'), im = new ImageData(PS, PS); for (let y = 0; y < PS; y++) im.data.set(px.subarray(y * PS * 4, (y + 1) * PS * 4), (PS - 1 - y) * PS * 4); x.putImageData(im, 0, 0); texs.set(target, t); for (const k of [...tints.keys()]) if (k.startsWith(target + ':')) tints.delete(k);
    for (let i = 0; i < n; i++) { const o = i * 24; if (l[o + 3] && near2(o) && !want(use[l[o + 3] - 1][0])) { redo.push({ target, cam: camV.slice(), list: listV.slice(), n, pal, use }); break; } } }
}
function mesh(id, v, n, t, c, tri) { const vao = gl.createVertexArray(), bufs = [], buf = () => { const b = gl.createBuffer(); bufs.push(b); return b; }; gl.bindVertexArray(vao); [[v, 3, gl.FLOAT, false], [n, 3, gl.FLOAT, false], [t, 4, gl.FLOAT, false], [c, 4, gl.UNSIGNED_BYTE, true]].forEach(([d, k, ty, nm], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf()); gl.bufferData(gl.ARRAY_BUFFER, d.slice(), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, ty, nm, 0, 0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf()); const s = tri.slice(); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s, gl.STATIC_DRAW); const p = F(v), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < lo[k]) lo[k] = p[i]; if (p[i] > hi[k]) hi[k] = p[i]; } meshes.set(id, { mid: lo.map((x, i) => (x + hi[i]) / 2), rad: Math.hypot(...lo.map((x, i) => hi[i] - x)) / 2, vao, bufs, n: s.byteLength / 4 }); gl.bindVertexArray(null); }

// ---------- UI（2D キャンバス） ----------
const tints = new Map();
function tex(id, w, h, px) { const t = document.createElement('canvas'); t.width = w; t.height = h; const d = px.slice(), im = new ImageData(w, h); for (let y = 0; y < h; y++) im.data.set(d.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4); t.getContext('2d').putImageData(im, 0, 0); texs.set(id, t); }
function tint(id, r, g, b) { const col = [r, g, b].map(x => Math.round(Math.min(1, x) * 51) * 5), k = id + ':' + col; let t = tints.get(k); if (t) return t; const s = texs.get(id); t = document.createElement('canvas'); t.width = s.width; t.height = s.height; const x = t.getContext('2d'); x.drawImage(s, 0, 0); if (col.some(v => v < 255)) { x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${col})`; x.fillRect(0, 0, t.width, t.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(s, 0, 0); } if (tints.size > 700) tints.clear(); tints.set(k, t); return t; }
const lines = (s, wrap, width, font) => { const out = []; for (const raw of s.split('\n')) { let size = 0, t = raw; const m = raw.match(/<size=(\d+)>/); if (m) { size = +m[1]; t = raw.replace(/<\/?size[^>]*>/g, ''); } if (!wrap) { out.push([t, size]); continue; } let cur = ''; for (const ch of t) { if (cur && g2.measureText(cur + ch).width > width) { out.push([cur, size]); cur = ch; } else cur += ch; } out.push([cur, size]); } return out; };
function ui(listV, n, texts) {
  const l = F(listV), H = uc.height, css = (o, a = 1) => `rgba(${l[o] * 255 | 0},${l[o + 1] * 255 | 0},${l[o + 2] * 255 | 0},${l[o + 3] * a})`; g2.setTransform(1, 0, 0, 1, 0, 0); g2.imageSmoothingQuality = 'high'; g2.clearRect(0, 0, uc.width, H);
  for (let i = 0; i < n; i++) {
    const o = i * 24, x = l[o + 1], y = H - l[o + 4], w = l[o + 3] - x, h = l[o + 4] - l[o + 2]; g2.save(); if (l[o + 9] > 0 || l[o + 10] > 0 || l[o + 11] < uc.width || l[o + 12] < H) { g2.beginPath(); g2.rect(l[o + 9], H - l[o + 12], l[o + 11] - l[o + 9], l[o + 12] - l[o + 10]); g2.clip(); }
    if (l[o] !== 2 && l[o + 18]) { g2.translate(x + w / 2, y + h / 2); g2.rotate(l[o + 18]); g2.translate(-(x + w / 2), -(y + h / 2)); }
    if (l[o] === 1) {
      const id = l[o + 13]; if (l[o + 15] === 1) { g2.beginPath(); g2.rect(x, y + h * (1 - l[o + 16]), w, h * l[o + 16]); g2.clip(); } else if (l[o + 15] === 2) { g2.beginPath(); g2.moveTo(x + w / 2, y + h / 2); g2.arc(x + w / 2, y + h / 2, w, -Math.PI / 2, -Math.PI / 2 + l[o + 16] * Math.PI * 2); g2.closePath(); g2.clip(); }
      if (!id) { g2.fillStyle = css(o + 5); g2.fillRect(x, y, w, h); } else { g2.globalAlpha = l[o + 8]; const t = tint(id, l[o + 5], l[o + 6], l[o + 7]), b = l[o + 14]; if (!b) g2.drawImage(t, x, y, w, h); else { const s = t.width, r = t.height, d = Math.min(b * l[o + 17], w / 2, h / 2), sx = [0, b, s - b, s], sy = [0, b, r - b, r], dx = [x, x + d, x + w - d, x + w], dy = [y, y + d, y + h - d, y + h]; for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) if (dx[a + 1] - dx[a] > .01 && dy[c + 1] - dy[c] > .01) { const X = Math.round(dx[a]), Y = Math.round(dy[c]); g2.drawImage(t, sx[a], sy[c], sx[a + 1] - sx[a], sy[c + 1] - sy[c], X, Y, Math.round(dx[a + 1]) - X, Math.round(dy[c + 1]) - Y); } } }
    } else if (l[o] === 3) { const s = texs.get(l[o + 13]); if (s) { if (w < 0) { g2.translate(x * 2 + w, 0); g2.scale(-1, 1); } /* 左右を逆にした立ち絵 */ g2.globalAlpha = l[o + 8]; const dark = Math.min(l[o + 5], l[o + 6], l[o + 7]) < .98; g2.drawImage(dark ? tint(l[o + 13], l[o + 5], l[o + 6], l[o + 7]) : s, Math.min(x, x + w), y, Math.abs(w), h); } }
    else {
      const fs = l[o + 13], al = l[o + 14], hx = al % 3, vy = al / 3 | 0; const ff = l[o + 15] >= 2 ? 'Kaisei, MPlus' : 'MPlus'; g2.font = `${fs}px ${ff}`; const ls = lines(texts[l[o + 17]], l[o + 15] % 2 === 1, w, fs), lh = fs * 1.485 * l[o + 16], total = lh * ls.length; let ty = vy === 0 ? y : vy === 1 ? y + (h - total) / 2 : y + h - total; const tx = hx === 0 ? x : hx === 1 ? x + w / 2 : x + w; g2.textAlign = ['left', 'center', 'right'][hx]; g2.textBaseline = 'alphabetic'; g2.lineJoin = 'round';
      if (l[o + 23] < .999) { g2.translate(0, y + h / 2); g2.scale(1, l[o + 23]); g2.translate(0, -(y + h / 2)); }
      for (const [t, sz] of ls) { if (sz) g2.font = `${sz * fs / 48}px ${ff}`; const by = ty + lh / 2 + fs * .36; if (l[o + 18]) { g2.strokeStyle = css(o + 19, l[o + 8]); g2.lineWidth = l[o + 18] * 2.4; g2.strokeText(t, tx, by); } g2.fillStyle = css(o + 5); g2.fillText(t, tx, by); if (sz) g2.font = `${fs}px ${ff}`; ty += lh; }
    }
    g2.restore();
  }
}

// ---------- 音・保存 ----------
let ac = null, master; const clips = new Map(), srcs = new Map(), waiting = new Map(), mem = {};
function wake() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .8; master.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); for (const [s, a] of waiting) play(s, ...a); waiting.clear(); }
function clip(id, rate, d) { clips.set(id, { rate, data: F(d) }); }
// 曲は mp3。前後に .25 秒ずつ余分な音が入れてあり、その内側をくり返すので、つなぎ目が出ない（loops.json=くり返しの長さ、0=1回だけ）
const loops = fetch('music/loops.json').then(r => r.json()), tunes = [];
function music(id, name) { clips.set(id, { name }); }
async function tune(c) { const d = await (await fetch(`${c.name.includes('/') ? c.name : 'music/' + c.name}.mp3`)).arrayBuffer(), b = await new Promise((ok, ng) => ac.decodeAudioData(d, ok, ng)); c.len = (await loops)[c.name]; return b; }
function play(src, id, loop, vol, pitch) {
  if (!ac) { if (loop) waiting.set(src, [id, loop, vol, pitch]); return; } stop(src); const c = clips.get(id), g = ac.createGain(), x = { g, s: null }; g.gain.value = vol; g.connect(master); srcs.set(src, x);
  const go = b => { if (srcs.get(src) !== x) return; const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = pitch; s.loop = loop; if (c.name && c.len) { s.loopStart = .25; s.loopEnd = .25 + c.len; } s.connect(g); s.start(0, c.name && c.len ? .25 : 0); x.s = s; };
  if (c.name) { (c.buf ||= tune(c)).then(go, e => { c.buf = null; console.warn('曲を読めません', c.name, e); }); if (c.name.includes('/')) return; const i = tunes.indexOf(c); if (i >= 0) tunes.splice(i, 1); tunes.push(c); if (tunes.length > 3) tunes.shift().buf = null; return; }      // ほどいた曲は大きいので、3曲だけ持つ
  if (!c.buf) { c.buf = ac.createBuffer(1, c.data.length, c.rate); c.buf.copyToChannel(c.data, 0); } go(c.buf);
}
function stop(src) { waiting.delete(src); const x = srcs.get(src); if (x) { try { x.s && x.s.stop(); } catch { } srcs.delete(src); } }
function volume(src, v) { const x = srcs.get(src); if (x) x.g.gain.setTargetAtTime(v, ac.currentTime, .015); const w = waiting.get(src); if (w) w[2] = v; }
const load = k => { try { return localStorage.getItem(k) ?? null; } catch { return mem[k] ?? null; } }, save = (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); } catch { } };

document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

// ---------- 起動 ----------
// タイトルに要る分だけを先に受け取って始め、残りは遊んでいる間に裏で受け取る。人物が要る場面に先に着いたら、App.Need が need() で待つ
const jobs = new Map(), order = []; let running = 0, lost = false;
function job(key, fn) { const j = { key, fn, on: false, done: false }; j.p = new Promise(r => j.ok = r); jobs.set(key, j); order.push(j); return j; }
function pump() {
  while (running < 8 && order.length) {
    const j = order.shift(); j.on = true; running++;
    j.fn().then(() => { running--; j.done = true; j.ok(); pump(); }, e => { running--; console.warn('受け取り直します', j.key, e); setTimeout(() => { order.unshift(j); pump(); }, 2000); });      // つながりが切れても、あきらめない
  }
}
const first = j => { const i = order.indexOf(j); if (i > 0) { order.splice(i, 1); order.unshift(j); } return j; };
// 絵の大きさは一覧（名前 幅 高さ）でわかるので、中身が届く前から置ける。届いたら出る
const arts = new Map(); function illust(name, id) { const a = arts.get(name); if (!a) return 0; if (a.im) texs.set(id, a.im); else { a.ids.push(id); first(a.job); } return a.w * 65536 + a.h; }
async function list(dir, pre) {
  const r = await fetch(dir + 'list.txt'); if (!r.ok) throw Error(dir + ' ' + r.status);
  for (const [f, w, h] of (await r.text()).split('\n').filter(x => x.trim()).map(x => x.trim().split(' '))) {
    const name = pre + f.replace(/\.\w+$/, ''), a = { w: +w, h: +h, im: null, ids: [] }; arts.set(name, a);
    a.job = job('i:' + name, async () => { const q = await fetch(dir + f); if (!q.ok) throw Error(f + ' ' + q.status); a.im = await createImageBitmap(await q.blob()); for (const id of a.ids) texs.set(id, a.im); });
  }
}
for (const h of [...SETS, ...HEROES, ...MOBS, ...[1, 2, 3, 4, 5, 6].map(i => 'relic' + i)]) job('c:' + h, () => fetchChar(h));
let party = [], opened = false; try { const v = JSON.parse(localStorage.getItem('eldrake.save')); opened = v.sawOpening; party = v.party.flatMap(h => [h, (v.heroes.find(x => x.id === h) || {}).dragon]).filter(x => x); } catch { }
const fonts = Promise.all([document.fonts.load('40px MPlus', 'あ'), document.fonts.load('40px Kaisei', 'あ')]);
const core = Promise.all([list('illust/', ''), list('ui/', 'ui/')]).then(() => {
  const near = [...party, 'allen', 'vulka', 'mirei', 'fio', 'gald', 'zephyr', 'melvie', 'solaris', 'nidra'], begin = j => j.key.startsWith('i:ui/') || ['i:title', 'c:set5', 'c:sky5'].includes(j.key);
  const rank = j => { const [t, n] = [j.key[0], j.key.slice(2)], k = near.findIndex(x => n === x || n === x + '_face'); return begin(j) ? 0 : /^(set|sky|home$)/.test(n) || !opened && n === 'valganos' ? 1 : t === 'i' && k >= 0 ? 2 + k / 100 : t === 'c' && party.includes(n) ? 3 : t === 'c' && ['slime', 'goblin', 'bat', 'treant', 'allen', 'vulka', 'mirei'].includes(n) ? 4 : t === 'i' ? 5 : 6; };
  order.sort((a, b) => rank(a) - rank(b)); const must = order.filter(begin); let got = 0; pump(); return Promise.all(must.map(j => j.p.then(() => { part[1] = ++got / must.length; show(); })));
});
const part = [0, 0], show = () => bar(part[0] * .6 + part[1] * .4, '読みこんでいます');
const all = core.then(() => Promise.all([...jobs.values()].map(j => j.p)));
// 要るデータがまだなら、画面をおさえて「読みこみ中」を出す。そろったら続きをする
function wall(js, then) {
  const d = document.createElement('div'); d.id = 'wall'; d.innerHTML = '<div>読みこみ中</div><p><b></b></p>'; box.append(d); const b = d.querySelector('b'); let n = 0;
  js.forEach(first); pump(); Promise.all(js.map(j => j.p.then(() => { b.style.width = ++n / js.length * 100 + '%'; }))).then(() => { d.remove(); then(); });
}
function need(models) { const js = [...new Set(models.split(' '))].map(n => jobs.get('c:' + n)).filter(j => j && !j.done); if (!js.length) return true; wall(js, () => X.Loaded()); return false; }
// 贈り物コード「名前.竜晶石の数.署名」。ここにあるのは確かめるための公開の鍵だけで、コードは作れない
const giftKey = { kty: 'EC', crv: 'P-256', x: 'JLIOup0D7o0J4b54CBZfgPHNi7CWuRt4ZuZsUQvH5Fw', y: '4WhI7OAlsWyl1_HmX3tyfk3GgcIP6pgeP5xEHjKYKEo' };
const readGift = async code => {
  const m = /^([a-z0-9]+)\.(\d{1,7})\.([\w-]{86})$/.exec(code.replace(/\s/g, '')); if (!m) return null;
  const A = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }, key = await crypto.subtle.importKey('jwk', giftKey, A, false, ['verify']), sig = Uint8Array.from(atob(m[3].replace(/-/g, '+').replace(/_/g, '/') + '=='), c => c.charCodeAt(0));
  return await crypto.subtle.verify(A, key, sig, new TextEncoder().encode('eldrake:' + m[1] + ':' + m[2])) ? { id: m[1], n: +m[2] } : null;
};
const askGift = () => {
  if (document.getElementById('gift')) return; const d = document.createElement('form'); d.id = 'gift'; d.innerHTML = '<div><h2>おくりものコード</h2><input type="text" aria-label="おくりものコード" placeholder="ここに貼りつけ" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><p role="status"></p><span><button type="button">とじる</button><button>受けとる</button></span></div>'; document.body.append(d);
  const note = d.querySelector('p'), inp = d.querySelector('input'); for (const t of ['keydown', 'keyup']) d.addEventListener(t, e => e.stopPropagation()); d.querySelector('button').onclick = () => d.remove(); let busy = false; inp.focus();
  d.onsubmit = async e => { e.preventDefault(); if (busy) return; busy = true; let g = null; try { g = await readGift(inp.value); } catch { } busy = false; if (!d.isConnected) return; if (!g) { note.textContent = 'このコードは使えません。全部コピーできているか、確かめてください'; return; } inp.blur(); d.remove(); X.Gift(g.id, g.n); };
};
const { setModuleImports, getAssemblyExports, getConfig, runMain } = await dotnet.withModuleConfig({ onDownloadResourceProgress: (a, b) => { part[0] = a / b; show(); } }).create();
const free = id => { const m = meshes.get(id); if (!m) return; meshes.delete(id); for (const b of m.bufs || []) gl.deleteBuffer(b); gl.deleteVertexArray(m.vao); };
setModuleImports('main.js', { illust, need, want, free, mesh, tex, draw, ui, load, save, clip, music, play, stop, volume, askGift, skin, asset, bones }); await core; const X = (await getAssemblyExports(getConfig().mainAssemblyName)).UnityEngine.Runtime; await runMain(getConfig().mainAssemblyName, []);
await fonts;
const box = document.getElementById('box'); let k = 1;
// iPhone でホーム画面から開くと、画面の高さが本来より低く伝わり、下に使われない帯が残ることがある（iOS の不具合）。足りない高さを返す。
// 上の余白（t）があれば、足りない分はぜんぶ下。なければ、上の時計の帯と同じ高さが、下にも余っている（時計の帯は70より低い）
function lack(t) { const w = innerWidth, h = document.documentElement.clientHeight; if (navigator.standalone !== true || w > 500 || w > h) return 0; const gap = Math.max(screen.width, screen.height) - h; return gap < 20 || gap > 200 ? 0 : t > 0 ? gap : gap > 70 ? Math.round(gap / 2) : 0; }
let less = 0;
function fit() { const css = getComputedStyle(document.documentElement), top = parseFloat(css.getPropertyValue('--t')) || 0, low = lack(top); if (low !== less) { less = low; box.style.bottom = -low + 'px'; } const r = box.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); k = dpr; const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (cv.width === w && cv.height === h) return null; cv.width = uc.width = w; cv.height = uc.height = h; return [w, h, (parseFloat(css.getPropertyValue('--t')) || 0) * dpr, Math.max(less, parseFloat(css.getPropertyValue('--b')) || 0) * dpr]; }
X.Start(...(fit() || [cv.width, cv.height, 0, 0])); setTimeout(() => { msg.style.opacity = 0; setTimeout(() => msg.remove(), 700); }, 250);
const at = e => { const r = uc.getBoundingClientRect(); return [(e.clientX - r.left) * k, uc.height - (e.clientY - r.top) * k]; }, send = (e, kind) => { const [x, y] = at(e); X.Pointer(e.pointerId, kind, x, y, e.pointerType === 'mouse'); };
uc.addEventListener('pointerdown', e => { e.preventDefault(); wake(); try { uc.setPointerCapture(e.pointerId); } catch { } send(e, 0); }); uc.addEventListener('pointermove', e => { if (e.buttons || e.pointerType !== 'mouse') send(e, 1); }); for (const t of ['pointerup', 'pointercancel']) uc.addEventListener(t, e => { send(e, 2); wake(); }); uc.addEventListener('contextmenu', e => e.preventDefault()); uc.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
const kn = c => c.replace(/^Key/, '').replace(/^Digit/, 'Alpha').replace(/^Arrow(.*)/, '$1Arrow'); addEventListener('keydown', e => { if (/Arrow|Space|Tab/.test(e.code)) e.preventDefault(); wake(); X.Key(kn(e.code), true); }); addEventListener('keyup', e => X.Key(kn(e.code), false));
let last = performance.now(); const stats = window.__stats = { frames: 0, ms: 0, max: 0, calls: 0, errors: 0 };
function frame(now) { requestAnimationFrame(frame); if (window.__manual) return; step((now - last) / 1000); last = now; }
function step(dt) { const s = fit(); if (s) X.Resize(...s); const t = performance.now(); try { X.Frame(Math.max(0, dt)); } catch (e) { if (stats.errors++ < 5) console.error(e.message + '\n' + (e.stack || '')); if (lost) { lost = false; window.__manual = true; wall([...jobs.values()].filter(j => !j.done), () => location.reload()); } } const d = performance.now() - t; stats.frames++; stats.ms += d; stats.max = Math.max(stats.max, d); stats.calls = calls; }
window.__busy = () => redo.length > 0 || [...arts.values()].some(a => a.ids.length && !a.im) || [...pics.values()].some(p => !p.t); window.__step = step; requestAnimationFrame(frame); window.__ready = true; all.then(() => { window.__all = true; });
