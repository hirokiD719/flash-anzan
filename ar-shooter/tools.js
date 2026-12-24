// ブキの3Dモデル。どれも家にある道具。先端は -Z 方向
// ここの形は読みこみ中だけ使う簡単なもの。読みこめたら arms.js が dress() でさしかえる
import * as THREE from './vendor/three.module.min.js';
import { std, mesh, box, cyl } from './models.js';

export function makeTools() {
  const root = new THREE.Group(), sets = {}, tips = {};
  const hot = std(0xff5a1f, 0.4), white = std(0xf6f8f3, 0.45), ink = std(0x2b3a37, 0.55), sun = std(0xffd400, 0.4), steel = std(0xb9c6c9, 0.3), sky = std(0x6cc4e8, 0.45), wood = std(0xc98a4e, 0.7), glove = std(0xff9fc0, 0.5), sleeve = std(0xff86b0, 0.5);
  const clear = (c, o) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const group = (n, tip = 0) => { const g = sets[n] = new THREE.Group(); tips[n] = tip; root.add(g); return g; };
  const tube = (r, len, mat, y, z, r2 = r, seg = 28) => { const c = cyl(r2, r, len, mat, 0, y, z, seg); c.rotation.x = Math.PI / 2; return c; };   // r: 前側 r2: 後ろ側の半径
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const loop = (r, w, mat, y, z, arc = Math.PI * 2) => mesh(new THREE.TorusGeometry(r, w, 10, 40, arc), mat, 0, y, z);
  const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 26, 18), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
  const lump = (pts, w, mat, b = 0.02) => {         // 横から見た輪郭を、角の丸い厚みのある形にする
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: Math.max(0.001, w - b * 2), bevelSize: b, bevelThickness: b, bevelSegments: 5 });
    g.translate(0, 0, -w / 2 + b); g.rotateY(Math.PI / 2);
    return new THREE.Mesh(g, mat);
  };
  const grip = mat => lump([[-0.13, -0.03], [-0.17, -0.15], [-0.13, -0.16], [-0.08, -0.03]], 0.05, mat, 0.012);

  // みずでっぽう：上にタンク、下にポンプの持ち手
  const wg = group('blaster', -0.64);
  wg.add(lump([[-0.18, -0.02], [-0.16, 0.03], [0.2, 0.03], [0.3, 0.005], [0.3, -0.025], [0.05, -0.04]], 0.1, hot), grip(sun),
    tube(0.026, 0.2, white, 0, -0.42), tube(0.034, 0.09, sun, 0, -0.31, 0.042), tube(0.044, 0.05, sun, 0, -0.545, 0.03), tube(0.018, 0.03, ink, 0, -0.575),
    tube(0.036, 0.13, sky, -0.055, -0.33), box(0.108, 0.018, 0.2, white, 0, 0, -0.02));
  for (let i = 0; i < 4; i++) wg.add(at(loop(0.037, 0.004, white, 0, 0), 0, -0.055, -0.285 - i * 0.03));

  // ものほしざお：洗たくばさみと、くつ下がぶら下がったまま
  const po = group('long', -1.1);
  po.add(tube(0.017, 1.3, sky, 0, -0.42), tube(0.021, 0.05, hot, 0, -1.06), tube(0.021, 0.04, hot, 0, 0.24), grip(hot), lump([[-0.15, -0.035], [-0.14, 0.02], [0.14, 0.02], [0.17, -0.035]], 0.06, white));
  for (const z of [-0.3, -0.52, -0.84]) po.add(tube(0.0215, 0.05, white, 0, z));
  [[-0.62, sun], [-0.7, hot], [-0.92, glove]].forEach(([z, m]) => po.add(box(0.012, 0.075, 0.02, m, -0.008, -0.01, z), box(0.012, 0.075, 0.02, m, 0.008, -0.01, z)));
  const sock = lump([[0, 0], [0.045, 0], [0.045, -0.09], [0.085, -0.115], [0.075, -0.145], [0.01, -0.13]], 0.03, hot, 0.008); sock.position.set(0, -0.035, -0.6); po.add(sock);
  const scope = mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.2, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xc9a26c, roughness: 0.9, side: THREE.DoubleSide }), 0, 0.118, -0.1); scope.rotation.x = Math.PI / 2;
  po.add(scope, box(0.03, 0.06, 0.07, white, 0, 0.055, -0.1));

  // せんぷうき
  const fa = group('gatling', -0.56), barrels = new THREE.Group(), FY = -0.045, FZ = -0.42;
  fa.add(at(tube(0.05, 0.13, white, 0, 0, 0.062), 0, FY, -0.28), at(loop(0.13, 0.008, white, 0, 0), 0, FY, FZ), at(loop(0.13, 0.008, white, 0, 0), 0, FY, FZ - 0.05), at(loop(0.07, 0.004, white, 0, 0), 0, FY, FZ - 0.062), at(tube(0.028, 0.02, hot, 0, 0), 0, FY, FZ - 0.068),
    grip(hot), lump([[-0.17, -0.05], [-0.15, 0.015], [0.16, 0.0], [0.18, -0.06], [0.05, -0.07]], 0.075, white), box(0.02, 0.012, 0.03, hot, 0.02, 0.02, 0.06), box(0.02, 0.012, 0.03, sky, -0.02, 0.02, 0.06));
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, s = box(0.0035, 0.106, 0.0035, white, Math.sin(a) * 0.076, FY + Math.cos(a) * 0.076, FZ - 0.056); s.rotation.z = -a; fa.add(s); }
  const blade = new THREE.Shape(); blade.moveTo(0, 0); blade.bezierCurveTo(-0.02, 0.05, -0.03, 0.1, 0.02, 0.118); blade.bezierCurveTo(0.075, 0.11, 0.07, 0.05, 0, 0);
  const bladeG = new THREE.ShapeGeometry(blade, 10), bladeM = hot.clone(); bladeM.side = THREE.DoubleSide;
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(bladeG, bladeM); b.rotation.set(0, 0.3, i * Math.PI / 2, 'ZYX'); barrels.add(b); }
  barrels.position.set(0, FY, FZ - 0.022); fa.add(barrels);

  // ケチャマヨ：2本まとめてテープでぐるぐる
  const km = group('shotgun', -0.62), red = std(0xe0392b, 0.35), cream = std(0xfff0bd, 0.4);
  for (const [x, a, b] of [[-0.054, red, white], [0.054, cream, red]]) {
    const g = new THREE.Group(); g.position.set(x, -0.01, 0);
    g.add(ball(0.052, a, 0, 0, -0.17, 1, 1.05, 0.7), tube(0.05, 0.2, a, 0, -0.27, 0.053), ball(0.05, a, 0, 0, -0.37, 1, 1, 0.8), tube(0.03, 0.045, b, 0, -0.425), tube(0.008, 0.12, b, 0, -0.505, 0.027), tube(0.052, 0.07, white, 0, -0.27));
    g.children[5].scale.set(1.03, 1, 1.03); km.add(g);
  }
  km.add(box(0.2, 0.036, 0.05, hot, 0, -0.01, -0.33), box(0.2, 0.036, 0.05, hot, 0, -0.01, -0.21), grip(hot), lump([[-0.15, -0.045], [-0.13, 0.01], [0.16, 0.01], [0.16, -0.045]], 0.06, ink));

  // すいはんき：ふたを開けて、ごはんの口から発射
  const rc = group('mortar', -0.5);
  rc.add(at(tube(0.118, 0.2, white, 0, 0, 0.108, 40), 0, -0.02, -0.3), at(ball(0.108, white, 0, 0, 0, 1, 1, 0.45), 0, -0.02, -0.2), at(loop(0.112, 0.013, hot, 0, 0), 0, -0.02, -0.4), at(tube(0.1, 0.012, ink, 0, 0, 0.1, 40), 0, -0.02, -0.402), at(tube(0.082, 0.014, hot, 0, 0, 0.082, 40), 0, -0.02, -0.407),
    grip(hot), box(0.012, 0.07, 0.1, ink, -0.114, -0.02, -0.3), box(0.014, 0.024, 0.045, sky, -0.117, -0.004, -0.3), box(0.014, 0.018, 0.018, hot, -0.117, -0.036, -0.28), box(0.014, 0.018, 0.018, sun, -0.117, -0.036, -0.32), tube(0.035, 0.24, ink, -0.02, -0.06));
  const lid = at(tube(0.112, 0.035, white, 0, 0, 0.112, 40), 0, -0.2, -0.47); lid.rotation.x = 0.35; rc.add(lid, box(0.06, 0.03, 0.07, ink, 0, -0.135, -0.42));

  // カーペットローラー：片側で支えるねん着ローラー
  const ro = group('roller'), drum = new THREE.Group();
  const roll = cyl(0.082, 0.082, 0.42, hot, 0, 0, 0, 40); roll.rotation.z = Math.PI / 2; drum.add(roll);
  for (let i = 0; i < 6; i++) { const s = loop(0.083, 0.004, white, 0, 0); s.position.x = -0.18 + i * 0.072; s.rotation.set(0, Math.PI / 2 + 0.25, 0); drum.add(s); }
  for (const x of [-0.213, 0.213]) { const c = cyl(0.05, 0.05, 0.01, wood, x, 0, 0, 28); c.rotation.z = Math.PI / 2; drum.add(c); }
  for (let i = 0; i < 3; i++) { const a = i * 2.1; drum.add(ball(0.013, ink, -0.1 + i * 0.1, Math.cos(a) * 0.083, Math.sin(a) * 0.083)); }
  drum.position.set(0, 0.02, -0.62);
  ro.add(drum, box(0.022, 0.026, 0.22, white, 0.236, 0.02, -0.53), box(0.25, 0.026, 0.026, white, 0.12, 0.02, -0.43), tube(0.018, 0.3, white, 0, -0.29), tube(0.03, 0.34, hot, 0, 0.02, 0.024), ball(0.031, white, 0, 0, 0.19, 1, 1, 0.5));

  // せんめんき
  const bu = group('bucket'), pail = new THREE.Group(), soft = sun.clone(); soft.side = THREE.DoubleSide;
  const shell = mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.12, 40, 1, true), soft), rim = loop(0.2, 0.013, sun, 0.06, 0); rim.rotation.x = Math.PI / 2;
  pail.add(shell, rim, cyl(0.15, 0.15, 0.01, sun, 0, -0.058, 0, 40), cyl(0.183, 0.174, 0.022, hot, 0, 0.0, 0, 40));
  const duck = new THREE.Group(); duck.add(ball(0.034, white, 0, 0, 0, 1, 0.75, 1.25), ball(0.022, white, 0, 0.034, -0.028), ball(0.01, hot, 0, 0.03, -0.052, 1.2, 0.5, 1), ball(0.0045, ink, -0.016, 0.042, -0.042), ball(0.0045, ink, 0.016, 0.042, -0.042)); pail.add(duck);
  bu.add(pail); pail.position.set(-0.02, 0.02, -0.4); pail.rotation.x = 0.35;

  // かさ：開くと、すけて前が見える
  const um = group('umbrella', -0.86), shut = new THREE.Group(), dome = new THREE.Group();
  um.add(tube(0.011, 0.9, steel, 0, -0.36), tube(0.008, 0.07, ink, 0, -0.83, 0.011), tube(0.017, 0.12, wood, 0, 0.12));
  const hook = loop(0.045, 0.016, wood, -0.045, 0.18, Math.PI); hook.rotation.set(0, Math.PI / 2, 0); hook.rotation.z = -Math.PI / 2; um.add(hook);
  shut.add(tube(0.014, 0.52, hot, 0, -0.52, 0.055, 8), tube(0.05, 0.02, white, 0, -0.33, 0.05, 8));
  const film = clear(0xff5a1f, 0.3), cap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 5, 0, Math.PI * 2, 0, 0.95), film); cap.rotation.x = -Math.PI / 2; dome.add(cap);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, g = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 7 }, (_, k) => { const e = k / 6 * 0.95; return new THREE.Vector3(Math.sin(e) * Math.cos(a) * 0.62, Math.sin(e) * Math.sin(a) * 0.62, -Math.cos(e) * 0.62); })); dome.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 7 }, (_, k) => new THREE.Vector3().fromBufferAttribute(g.attributes.position, k))), 10, 0.004, 5), white)); g.dispose(); }
  dome.position.z = -0.17; um.add(shut, dome);

  // そうじき
  const va = group('vacuum', -0.72);
  va.add(tube(0.02, 0.36, steel, -0.01, -0.46), box(0.3, 0.045, 0.085, hot, 0, -0.01, -0.67), box(0.28, 0.02, 0.012, ink, 0, -0.018, -0.715), ball(0.03, white, 0, -0.01, -0.63), tube(0.05, 0.1, hot, -0.01, -0.24, 0.066), ball(0.068, hot, 0, -0.01, 0.06, 1, 1, 0.8), tube(0.068, 0.02, white, -0.01, 0.025), grip(white), loop(0.05, 0.014, white, 0.05, 0.08, Math.PI));
  va.children[8].rotation.y = Math.PI / 2;

  // おかたづけ用のモップ
  const mp = group('mop'), cloth = std(0xf4f7f6, 0.95);
  mp.add(tube(0.016, 0.7, sky, 0.01, -0.2), box(0.44, 0.03, 0.12, sky, 0, 0.0, -0.62), box(0.46, 0.035, 0.15, cloth, 0, -0.024, -0.62), tube(0.022, 0.16, white, 0.01, 0.12), ball(0.03, sky, 0, 0.012, -0.57));
  for (let i = 0; i < 16; i++) mp.add(tube(0.014, 0.05, cloth, -0.028, -0.71, 0.014, 10)), mp.children.at(-1).position.x = -0.21 + i * 0.028;

  // インクの入れ物。中身の長さが残量になる（位置と大きさは道具ごと）
  const TANK = { blaster: [0, 0.048, 0.03, 1.5], long: [-0.07, 0, 0.02, 1], gatling: [-0.075, -0.02, 0, 1], shotgun: [0, -0.02, 0.03, 1.1], mortar: [-0.075, 0, 0, 1], umbrella: [0, -0.045, 0, 0.8], vacuum: [0, -0.01, -0.09, 1.75] };
  const cap3 = std(0x1c2138, 0.3), tank = new THREE.Group(), ink2 = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.25 }), fill = new THREE.Group();
  fill.add(tube(0.029, 0.15, ink2, 0, -0.075)); fill.position.z = 0.075;
  tank.add(fill, tube(0.034, 0.16, clear(0xffffff, 0.35), 0, 0), tube(0.037, 0.014, cap3, 0, 0.08), tube(0.037, 0.014, cap3, 0, -0.08), at(tube(0.026, 0.006, ink2, 0, 0), 0, 0, 0.0885), at(tube(0.012, 0.006, sun, 0, 0), 0, 0, 0.092)); root.add(tank);
  const soup = cyl(0.17, 0.17, 0.012, ink2, 0, 0, 0, 40); pail.add(soup);

  // 照準器：虫めがね。輪の中の赤い点が画面の中心に来る
  const sightY = 0.118, sight = new THREE.Group(), lens = mesh(new THREE.CircleGeometry(0.034, 40), clear(0xbfeaff, 0.12), 0, sightY, -0.06);
  const dot = mesh(new THREE.CircleGeometry(0.0024, 16), new THREE.MeshBasicMaterial({ color: 0xff2a10, depthTest: false }), 0, sightY, -0.06), frame = new THREE.Group();
  frame.add(loop(0.036, 0.006, sun, sightY, -0.06), box(0.013, 0.06, 0.013, sun, 0, 0.055, -0.06), lens);
  sight.add(dot, frame); root.add(sight);

  // ゴム手ぶくろの手
  const hands = group('hands'), cap2 = (r, l, mat, a, b) => { const m = mesh(new THREE.CapsuleGeometry(r, l, 6, 14), mat, ...a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...b).normalize()); return m; };
  hands.add(cap2(0.036, 0.06, glove, [0, -0.075, -0.3], [0.5, 0.15, -0.6]), cap2(0.045, 0.34, sleeve, [-0.1, -0.19, -0.13], [0.5, 0.55, -0.85]));
  for (let i = 0; i < 4; i++) hands.add(cap2(0.0135, 0.045, glove, [0.04, -0.04, -0.27 - i * 0.027], [0, 1, 0]));
  hands.add(cap2(0.036, 0.05, glove, [0.012, -0.1, 0.14], [0, 1, 0.25]), cap2(0.047, 0.3, sleeve, [0.06, -0.21, 0.32], [-0.2, 0.45, -0.8]));

  // 撃ったときのしぶき
  const flash = new THREE.Group(), fm = new THREE.MeshBasicMaterial({ color: 0xffe36b, side: THREE.DoubleSide }), star = new THREE.Shape();
  for (let i = 0; i < 14; i++) { const r = i % 2 ? 0.026 : 0.06 + (i % 3) * 0.012, a = i * Math.PI / 7; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  flash.add(new THREE.Mesh(new THREE.ShapeGeometry(star), fm)); root.add(flash);
  let scoped = false, now = '', tint = new THREE.Color(0xff5a1f), left = null, furl = null; const rigs = {}, boxes = {};
  // 左手の場所（ブキごと。モデルの大きさで、もとの場所からのずれ）
  const LEFT = { blaster: [0, 0.02, -0.2], long: [0, 0.06, -0.1], gatling: [0, -0.08, 0.6], shotgun: [0, -0.06, -0.02], mortar: [0, -0.06, 0.5], umbrella: [0, 0.18, 0.5], vacuum: [0, 0.2, -0.55], roller: [0, 0.22, 0.4], mop: [0.02, 0.22, 0], bucket: [-1.1, 0.36, -0.3] }, RIGHT = { roller: [0, 0.4, -0.3], mop: [0.03, 0.38, -0.1], umbrella: [0, 0.32, -0.02], bucket: [0.95, 0.44, -2.1] };
  const grab = () => { for (const [b, d] of left ? [[left, LEFT[now] || LEFT.blaster], [rigs.hands.by.right, RIGHT[now] || [0, 0, 0]]] : []) { const h = b.userData.home; b.position.set(h.x + d[0], h.y + d[1], h.z + d[2]); } };
  return {
    root, flash, sightY, hands, drum, barrels,
    dress(id, r, area, env) {
      const g = sets[id], keep = id === 'umbrella' ? dome : id === 'bucket' ? pail : null, host = id === 'bucket' ? pail : g;
      for (const o of [...g.children]) if (o !== keep) g.remove(o);
      if (id === 'bucket') for (const o of [...pail.children]) if (o !== soup) pail.remove(o);
      host.add(r.root); rigs[id] = r; r.u.ink.value.copy(tint); if (id === 'bucket') { pail.updateMatrix(); area.applyMatrix4(pail.matrix); } boxes[id] = area;
      if (id === 'roller') this.drum = r.by.drum; if (id === 'gatling') this.barrels = r.by.barrels; if (id === 'umbrella') furl = r.by.shut; if (id === 'hands') { left = r.by.left; grab(); }
      if (id === 'shotgun') TANK.shotgun = [0, 0.025, 0.03, 1.1];
      for (const o of tank.children.concat(fill.children, soup)) if (o.material && !o.material.envMap) { o.material.envMap = env; o.material.envMapIntensity = 0.8; o.material.needsUpdate = true; }
      if (now) this.use(now);
    },
    use(id) {
      now = id; grab();
      for (const n in sets) sets[n].visible = n === id || n === 'hands';
      const t = TANK[id]; tank.visible = !!t; if (t) { tank.position.set(t[0], t[1], t[2]); tank.scale.setScalar(t[3]); if (id === 'blaster') tank.scale.z = 1.1; }
      sight.visible = ['blaster', 'long', 'gatling', 'shotgun', 'mortar'].includes(id); scoped = id === 'long'; this.sight(0);
      flash.position.set(0, id === 'gatling' ? FY : 0, tips[id]); this.open(0);
    },
    sight(k) { frame.visible = !scoped && k > 0.12; dot.visible = k > 0.12; },   // のぞいている間だけ虫めがねを出す
    open(k) { dome.visible = k > 0.02; dome.scale.set(0.15 + 0.85 * k, 0.15 + 0.85 * k, 1); shut.visible = k < 0.5; furl?.scale.setScalar(k < 0.5 ? 1 : 0.001); },   // かさ
    bounds(id) { return boxes[id]?.clone() || new THREE.Box3().setFromObject(sets[id]); },
    level(k) {                                       // インクの残量を見せる
      fill.scale.z = Math.max(0.01, k);
      soup.position.y = -0.045 + 0.08 * k; soup.scale.setScalar(0.88 + 0.2 * k); soup.scale.y = 1; duck.position.set(0.05, soup.position.y + 0.025, 0.02);
      const d = rigs.bucket?.by.duck; if (d) d.position.set(0.2, soup.position.y * 4 + 0.09, 0.08);
    },
    paint(c) { tint.set(c); for (const n in rigs) rigs[n].u.ink.value.set(c); hot.color.set(c); ink2.color.set(c); fm.color.set(c); bladeM.color.set(c); film.color.set(c); },
  };
}
