"""人物モデルを作る道具。形（曲面の格子）・絵（skia）・骨の重みをまとめ、ゲーム用の .bytes と .png に書き出す。
座標は Unity と同じ（x=右手側, y=上, z=正面）。"""
import numpy as np, skia, struct, math

V = lambda *a: np.array(a, float)
def lerp(a, b, t): return a + (b - a) * t
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def curve(pts, n):
    """制御点を通るなめらかな曲線（Catmull-Rom）を等間隔に n 点。"""
    p = np.array(pts, float)
    if len(p) == 2: return np.array([lerp(p[0], p[1], t) for t in np.linspace(0, 1, n)])
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for i in range(len(p) - 1):
        a, b, c, d = q[i:i + 4]
        for t in np.linspace(0, 1, 16, endpoint=False): out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(p[-1]); out = np.array(out); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(out[:, :3], axis=0), axis=1))]; u = np.linspace(0, s[-1], n)
    return np.stack([np.interp(u, s, out[:, k]) for k in range(out.shape[1])], 1)
def table(rows, y):
    """[(y, a, b, ...)] を y で補間（なめらか）。"""
    r = np.array(sorted(rows), float); from scipy.interpolate import PchipInterpolator
    return [PchipInterpolator(r[:, 0], r[:, k])(np.clip(y, r[0, 0], r[-1, 0])) for k in range(1, r.shape[1])]

# ---- 色 ----
def rgb(c): return np.array([c >> 16 & 255, c >> 8 & 255, c & 255], float)
def hx(v): v = np.clip(np.round(v), 0, 255).astype(int); return int(v[0]) << 16 | int(v[1]) << 8 | int(v[2])
def mix(a, b, t): return hx(lerp(rgb(a), rgb(b), t))
def dark(c, k=.75):
    """影色。暗くしながら、赤紫へ少し寄せて濁りを防ぐ。"""
    return hx(rgb(c) * k * np.array([1, .93, 1.05]) + np.array([4, 0, 10]) * (1 - k))
def light(c, k=.3): return mix(c, 0xfffaf0, k)
def col(c, a=1.): return skia.Color(c >> 16 & 255, c >> 8 & 255, c & 255, int(a * 255))

class Pen:
    """0〜1の座標で絵を描く（u=横, v=縦, 上が0）。"""
    def __init__(s, cv, w, h, seed=0): s.c, s.w, s.h, s.r, s.sx = cv, w, h, np.random.RandomState(seed), 1.
    def _p(s, c, a=1, width=0, blur=0, cap=True):
        p = skia.Paint(AntiAlias=True, Color=col(c, a))
        if width: p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(width * s.h); p.setStrokeCap(skia.Paint.kRound_Cap if cap else skia.Paint.kButt_Cap); p.setStrokeJoin(skia.Paint.kRound_Join)
        if blur: p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur * s.h))
        return p
    def fill(s, c): s.c.drawRect(skia.Rect(0, 0, s.w, s.h), s._p(c)); return s
    def grad(s, stops, a=1, horiz=False, box=(0, 0, 1, 1)):
        p = skia.Paint(AntiAlias=True); pts = [skia.Point(box[0] * s.w, box[1] * s.h), skia.Point(box[2] * s.w if horiz else box[0] * s.w, box[1] * s.h if horiz else box[3] * s.h)]
        p.setShader(skia.GradientShader.MakeLinear(pts, [col(c, (al if al is not None else 1) * a) for _, c, al in [(x + (None,))[:3] for x in stops]], [x[0] for x in stops])); s.c.drawRect(skia.Rect(box[0] * s.w, box[1] * s.h, box[2] * s.w, box[3] * s.h), p); return s
    def rect(s, x0, y0, x1, y1, c, a=1, blur=0): s.c.drawRect(skia.Rect(x0 * s.w, y0 * s.h, x1 * s.w, y1 * s.h), s._p(c, a, 0, blur)); return s
    def path(s, pts, close=True):
        q = skia.Path(); q.moveTo(pts[0][0] * s.w, pts[0][1] * s.h)
        for k in pts[1:]:
            if len(k) == 2: q.lineTo(k[0] * s.w, k[1] * s.h)
            elif len(k) == 4: q.quadTo(k[0] * s.w, k[1] * s.h, k[2] * s.w, k[3] * s.h)
            else: q.cubicTo(*[k[i] * (s.w if i % 2 == 0 else s.h) for i in range(6)])
        if close: q.close()
        return q
    def poly(s, pts, c, a=1, blur=0): s.c.drawPath(s.path(pts), s._p(c, a, 0, blur)); return s
    def line(s, pts, c, width=.01, a=1, blur=0, cap=True): s.c.drawPath(s.path(pts, False), s._p(c, a, width, blur, cap)); return s
    def oval(s, x, y, rx, ry, c, a=1, blur=0, width=0): s.c.drawOval(skia.Rect((x - rx) * s.w, (y - ry) * s.h, (x + rx) * s.w, (y + ry) * s.h), s._p(c, a, width, blur)); return s
    def star(s, x, y, r, c, n=5, k=.45, a=1, rot=0):
        asp = s.h / s.w * s.sx; return s.poly([(x + math.sin(i * math.pi / n + rot) * r * (1 if i % 2 == 0 else k) * asp, y - math.cos(i * math.pi / n + rot) * r * (1 if i % 2 == 0 else k)) for i in range(2 * n)], c, a)
    def folds(s, c, n=7, a=.35, top=0., bottom=1.):
        """布のしわ。上から下へ流れる柔らかい影。"""
        for _ in range(n):
            x = s.r.rand(); y0 = lerp(top, bottom, s.r.rand() * .5); y1 = lerp(y0, bottom, .5 + .5 * s.r.rand()); d = (s.r.rand() - .5) * .08; w = .008 + .016 * s.r.rand()
            s.poly([(x - w * .3, y0), (x + d, (y0 + y1) / 2, x + d * 1.5 + w, y1), (x + d * 1.5 - w * 2, y1), (x + d * .4 - w, (y0 + y1) / 2, x - w * .3, y0)], c, min(1, a * 1.15), .004); s.line([(x + w * .5, y0 + .03), (x + d + w * .8, (y0 + y1) / 2, x + d * 1.5 + w * 1.9, y1)], 0xfff4e4, .006 + w * .35, .2, .003)
        return s
    def trim(s, y, h, c, edge=True, a=1):
        """横に一周する縁どり。上下に細い影と光。"""
        s.rect(0, y, 1, y + h, c, a); s.grad([(0, light(c, .5), .8), (.45, c, 0), (1, dark(c, .55), .7)], box=(0, y, 1, y + h))
        if edge: s.rect(0, y + h, 1, y + h + .012, 0x201020, .35, .004)
        return s

class Part:
    def __init__(s, P, uv, tri, rect, bone, nor, line, glow, ao, out): s.P, s.uv, s.tri, s.rect, s.bone, s.nor, s.line, s.glow, s.ao, s.out = P, uv, tri, rect, bone, nor, line, glow, ao, out

class Model:
    def __init__(s, name): s.name, s.bones, s.parts, s.rects, s.sx = name, [], [], {}, {}; s.res, s.warp, s.gloss = 1, None, {}    # res=絵の細かさ, warp=体形の変形, gloss=絵ごとのつや
    # ---- 骨 ----
    def bone(s, name, parent, at): s.bones.append((name, parent, V(*at))); return name
    def bi(s, name): return [b[0] for b in s.bones].index(name)
    def pos(s, name): return s.bones[s.bi(name)][2]
    # ---- 絵 ----
    def tex(s, key, w, h, draw):
        """w×h ピクセルの絵を予約する。draw(Pen)"""
        if key not in s.rects: s.rects[key] = [w, h, draw, None]
        return key
    # ---- 形 ----
    def add(s, P, uv, tri, tex, bone, spherical=None, line=1., glow=False, hard=False, ao=1., out=None):
        if isinstance(bone, tuple): bone = (lambda b: lambda p: b)(bone)             # 決まった混ぜ方の骨
        s.parts.append(Part(np.array(P, float), np.array(uv, float), np.array(tri, int), tex, bone, (spherical, hard), line, glow, ao, out)); return s.parts[-1]
    def grid(s, P, tex, bone, wrap=False, cap=(False, False), flip=None, uvr=(0, 0, 1, 1), center=None, **k):
        """P[i][j]=表面の点。wrap=横に一周。向きは center（列ごとの芯）から外向きに自動で決める。"""
        P = np.array(P, float); ni, nj = P.shape[:2]; idx = np.arange(ni * nj).reshape(ni, nj)
        uv = np.stack(np.meshgrid(np.linspace(0, 1, nj), np.linspace(0, 1, ni)), -1); a, b, c, d = idx[:-1, :-1].ravel(), idx[:-1, 1:].ravel(), idx[1:, 1:].ravel(), idx[1:, :-1].ravel()
        tri = np.vstack([np.stack([a, b, c], 1), np.stack([a, c, d], 1)]); Q = P.reshape(-1, 3); uv = uv.reshape(-1, 2)
        for e, on in enumerate(cap):
            if not on: continue
            row = 0 if e == 0 else ni - 1; m = P[row].mean(0); st = len(Q); Q = np.vstack([Q, P[row], m]); uv = np.vstack([uv, np.stack([np.linspace(0, 1, nj), np.full(nj, .01 if e == 0 else .99)], 1), [[.5, .01 if e == 0 else .99]]])
            r = np.arange(st, st + nj); t = np.stack([r[:-1], r[1:], np.full(nj - 1, st + nj)], 1); tri = np.vstack([tri, t if e == 1 else t[:, ::-1]])
        if flip is None:
            C = (P[:, :-1].mean(1) if wrap else np.tile(P.mean((0, 1)), (ni, 1))) if center is None else np.tile(np.array(center, float), (ni, 1)); t = tri[:2 * (ni - 1) * (nj - 1)]; n = np.cross(Q[t[:, 1]] - Q[t[:, 0]], Q[t[:, 2]] - Q[t[:, 0]]); o = Q[t].mean(1) - C[np.minimum(t.min(1) // nj, ni - 1)]; flip = (n * o).sum() < 0
        if flip: tri = tri[:, ::-1]
        uv = np.stack([lerp(uvr[0], uvr[2], uv[:, 0]), lerp(uvr[1], uvr[3], uv[:, 1])], 1); r = s.add(Q, uv, tri, tex, bone, **k); r.shape = (ni, nj); return r
    def loft(s, rows, tex, bone, m=20, sq=2., arc=(0, 360), n=None, wave=None, cap=(False, False), **k):
        """体に沿った筒。rows=[(y, 半径x, 半径z, zずれ[, xずれ])]。u=0.5 が正面。sq>2 で角ばる。"""
        rows = [tuple(r) + (0,) * (5 - len(r)) for r in rows]; y = np.linspace(max(r[0] for r in rows), min(r[0] for r in rows), n or max(6, len(rows) * 3)); rx, rz, oz, ox = table(rows, y); return s.ring(np.stack([ox, y, oz], 1), rx, rz, tex, bone, m, sq, arc, wave, cap, **k)
    def ring(s, C, rx, rz, tex, bone, m=20, sq=2., arc=(0, 360), wave=None, cap=(False, False), axes=None, **k):
        a = np.radians(np.linspace(arc[0], arc[1], m + 1) + 180); e = 2 / sq; sx, cz = np.sin(a), np.cos(a); sx = np.sign(sx) * abs(sx) ** e; cz = np.sign(cz) * abs(cz) ** e; P = np.zeros((len(C), m + 1, 3)); rx = np.broadcast_to(rx, len(C)); rz = np.broadcast_to(rz, len(C))
        for i in range(len(C)):
            f = wave(i / (len(C) - 1), a - math.pi) if wave else 1; X, Z = (V(1, 0, 0), V(0, 0, 1)) if axes is None else axes[i]; P[i] = C[i] + np.outer(sx * rx[i] * f, X) + np.outer(cz * rz[i] * f, Z)
        full = abs(arc[1] - arc[0]) >= 360; return s.grid(P, tex, bone, wrap=full, cap=cap, center=k.pop('center', None if full else C.mean(0)), **k)
    def tube(s, pts, r, tex, bone, m=10, n=None, flat=1., side=None, cap=(True, True), sq=2., wave=None, **k):
        """曲線に沿った管。r は数か、点ごとの半径。flat<1 で side と垂直な向きに薄くなる。"""
        pts = np.array(pts, float); n = n or max(2, (len(pts) - 1) * 5 + 1); r = np.broadcast_to(np.array(r, float), len(pts)) if np.ndim(r) < 1 or len(np.atleast_1d(r)) == len(pts) else np.interp(np.linspace(0, 1, len(pts)), np.linspace(0, 1, len(r)), r)
        C4 = curve(np.hstack([pts, r[:, None]]), n) if len(pts) > 1 else None; C, R = C4[:, :3], C4[:, 3]; T = norm(np.gradient(C, axis=0)); ax = []
        ref = V(*(side if side is not None else ((1, 0, 0) if abs(T[0][0]) < .8 else (0, 0, 1))))
        for t in T: X = norm(ref - t * ref.dot(t)); ax.append((X, norm(np.cross(t, X)))); ref = X
        return s.ring(C, R, R * flat, tex, bone, m, sq, (0, 360), wave, cap, axes=ax, **k)
    def ball(s, c, r, tex, bone, m=18, n=11, rot=None, v=(0, 1), **k):
        r = np.broadcast_to(np.array(r, float), 3); th = np.pi * np.linspace(max(v[0], .002), min(v[1], .998), n); a = np.radians(np.linspace(0, 360, m + 1) + 180); P = np.stack([np.outer(np.sin(th), np.sin(a)) * r[0], np.outer(np.cos(th), np.ones(m + 1)) * r[1], np.outer(np.sin(th), np.cos(a)) * r[2]], -1)
        if rot is not None: P = P @ np.array(rot).T
        return s.grid(P + V(*c), tex, bone, center=c, **k)
    def box(s, c, size, tex, bone, rot=None, bev=.18, **k):
        """角の丸い箱。"""
        h = np.array(size, float) / 2; th = np.pi * np.linspace(.002, .998, 9); a = np.radians(np.linspace(0, 360, 17) + 180 + 22.5 * 0); e = bev * 2; f = lambda q: np.sign(q) * abs(q) ** e
        P = np.stack([f(np.outer(np.sin(th), np.sin(a))) * h[0], f(np.outer(np.cos(th), np.ones(17))) * h[1], f(np.outer(np.sin(th), np.cos(a))) * h[2]], -1); P = P if rot is None else P @ np.array(rot).T; return s.grid(P + V(*c), tex, bone, center=c, **k)
    def sheet(s, P, tex, bone, tex2=None, thick=.006, **k):
        """両面の布。P[i][j]"""
        P = np.array(P, float); du = np.gradient(P, axis=1); dv = np.gradient(P, axis=0); n = norm(np.cross(du, dv)); s.grid(P + n * thick / 2, tex, bone, flip=False, **k); s.grid(P - n * thick / 2, tex2 or tex, bone, flip=True, **k)
    def mirror(s, fn, *a):
        """fn(side) を左右(-1,1)で作る。"""
        for q in (-1, 1): fn(q, *a)

    # ---- 書き出し ----
    def relief(s, im, key):
        """布・革・金属の絵に、縫いつけた厚みを感じる細い影と光を足す。肌と髪はそのまま。"""
        if s.kind(key) // 64 in (1, 2) or min(im.width(), im.height()) < 40: return im
        from scipy.ndimage import gaussian_filter as G
        a = im.toarray(colorType=skia.kRGBA_8888_ColorType).astype(float); L = a[..., :3] @ [.3, .59, .11] / 255; k = s.res / 2
        near, far = G(L, 1.2 * k), G(L, 7 * k); d = np.clip(near - far, -.3, .3); up = G(np.roll(near, -max(1, round(2 * k)), 0) - np.roll(near, max(1, round(2 * k)), 0), .6 * k); e = np.clip(up, -.3, .3)
        a[..., :3] = np.clip(a[..., :3] * (1 + np.where(d > 0, .45, .95) * d + .38 * e)[..., None], 0, 255); return skia.Image.fromarray(a.astype('uint8').copy(), colorType=skia.kRGBA_8888_ColorType)
    def paint(s, im, key):
        """布と革の色を深くする。暗い所は青むらさきへ、明るい所は暖かく寄せて、塗りの厚みを出す。"""
        if s.kind(key) // 64 != 0 or min(im.width(), im.height()) < 24: return im
        a = im.toarray(colorType=skia.kRGBA_8888_ColorType).astype(float); c = a[..., :3] / 255; L = (c @ [.3, .59, .11])[..., None]; m = L.mean(); k = np.clip((L - m) * 1.9, -1, 1); c = L + (c - L) * 1.14
        c = c * (1 + .20 * k) + np.minimum(k, 0) * -np.array([-.012, .0, .045]) + np.maximum(k, 0) * np.array([.02, .012, -.01]); a[..., :3] = np.clip(c, 0, 1) * 255; return skia.Image.fromarray(a.astype('uint8').copy(), colorType=skia.kRGBA_8888_ColorType)
    def kind(s, rect):
        """質感の種類（上位2ビット: 0布 1肌 2髪 3金属）と、つや（下位6ビット）。"""
        g = s.gloss.get(rect, 0.); k = 2 if rect.startswith('hair') else 1 if rect in ('skin', 'ear', 'face', 'shout', 'grin', 'grit') or rect.startswith(('blink', 'joy', 'fierce')) else 3 if g >= .6 else 0
        return k * 64 + round(min(1., g) * 63)
    def bake(s, path, size=1024, ao=True, scale=1.):
        import trimesh
        size *= s.res
        for q in s.rects.values(): q[0], q[1] = q[0] * s.res, q[1] * s.res
        if s.warp:
            s.pos0 = {n: a.copy() for n, _, a in s.bones}
            for p in s.parts:
                if callable(p.bone): b = p.bone; p.w = np.array([(s.bi(q[0]), s.bi(q[1]), q[2]) for q in map(b, p.P)])
                # 肩当ては腕の半分だけ動かす（腕を開いても、顔に刺さらないように）
                elif p.bone in ('armL', 'armR') and 'chest' in s.pos0 and p.P[:, 1].mean() > .95: p.w = np.tile([s.bi('chest'), s.bi(p.bone), .4], (len(p.P), 1))
                if getattr(p, 'rigid', None) is not None: p.P = p.P + s.warp(p.rigid[None], p.bone, s)[0] - p.rigid      # 形を変えずに運ぶ
                else: p.P = s.warp(p.P, p.bone, s)
            s.bones = [(n, p, s.warp(a[None], n, s)[0]) for n, p, a in s.bones]
        # 絵を並べる
        items = sorted(s.rects.items(), key=lambda kv: -kv[1][1]); x = y = shelf = 0; surf = skia.Surface(size, size); cv = surf.getCanvas(); cv.clear(skia.Color(128, 128, 128)); pad = 3
        for key, r in items:
            w, h = r[0], r[1]
            if x + w + pad * 2 > size: x, y, shelf = 0, y + shelf, 0
            if y + h + pad * 2 > size: raise Exception(f'{s.name}: 絵が入りきらない {key}')
            r[3] = (x + pad, y + pad); one = skia.Surface(w, h); pen = Pen(one.getCanvas(), w, h, len(key) * 7 + 1); pen.sx = s.sx.get(key, 1.); r[2](pen); im = s.relief(s.paint(one.makeImageSnapshot(), key), key); cv.save(); cv.clipRect(skia.Rect(x, y, x + w + 2 * pad, y + h + 2 * pad))
            for dx in (-pad, pad, 0):
                for dy in ((-pad, pad) if dx else (-pad, pad, 0)): cv.drawImage(im, x + pad + dx, y + pad + dy)
            cv.drawImage(im, x + pad, y + pad); cv.restore(); x += w + pad * 2; shelf = max(shelf, h + pad * 2)
        surf.makeImageSnapshot().save(path + '.png', skia.kPNG); s.used = (y + shelf) / size
        VP, VN, VO, UV, C, B, T = [], [], [], [], [], [], []; base = 0
        for p in s.parts:
            f = np.cross(p.P[p.tri[:, 1]] - p.P[p.tri[:, 0]], p.P[p.tri[:, 2]] - p.P[p.tri[:, 0]]); ok = np.linalg.norm(f, axis=1) > 1e-10; tri, f = p.tri[ok], f[ok]; P, uv = p.P, p.uv; _, w = np.unique(np.round(P, 5), axis=0, return_inverse=True); w = w.ravel()
            sm = np.zeros((w.max() + 1, 3)); [np.add.at(sm, w[tri[:, i]], f) for i in range(3)]; sm = norm(sm)
            used = tri.ravel()
            if p.nor[1]: P = P[tri].reshape(-1, 3); uv = uv[tri].reshape(-1, 2); o = sm[w[tri]].reshape(-1, 3); n = np.repeat(norm(f), 3, 0); tri = np.arange(len(P)).reshape(-1, 3)
            else: o = n = sm[w]
            if p.nor[0] is not None: c, k = p.nor[0]; n = norm(lerp(n, norm(P - V(*c)), k))
            rx, ry = s.rects[p.rect][3]; rw, rh = s.rects[p.rect][:2]; UV.append(np.stack([(rx + .5 + uv[:, 0] * (rw - 1)) / size, 1 - (ry + .5 + uv[:, 1] * (rh - 1)) / size], 1))
            b = p.bone; bw = np.zeros((len(P), 3))
            if hasattr(p, 'w'): bw = p.w[used] if p.nor[1] else p.w
            elif callable(b):
                for i, q in enumerate(P): r = b(q); bw[i] = (s.bi(r[0]), s.bi(r[1]), r[2])
            else: bw[:, 0] = bw[:, 1] = s.bi(b)
            VP.append(P); VN.append(n); VO.append(o * np.array(p.line).reshape(-1, 1)); B.append(bw); T.append(tri + base); base += len(P); C.append(np.stack([np.full(len(P), p.ao), np.full(len(P), 1. if p.glow is False else 0. if p.glow is True else p.glow), np.full(len(P), s.kind(p.rect))], 1))
        VP, VN, VO, UV, C, B, T = map(np.vstack, (VP, VN, VO, UV, C, B, T)); shade = np.ones(len(VP))
        if ao:
            mesh = trimesh.Trimesh(VP, T, process=False); rs = np.random.RandomState(1); N = 40; d = norm(rs.normal(size=(N, 3))); hit = np.zeros(len(VP)); I = trimesh.ray.ray_pyembree.RayMeshIntersector(mesh) if hasattr(trimesh.ray, 'ray_pyembree') else mesh.ray
            for q in d: q = np.where((VN @ q)[:, None] < 0, -q, q); hit += I.intersects_any(VP + VN * .007, q) * 1.
            # 遠い遮りは無視したいので、近距離版との平均にする
            shade = 1 - np.clip(hit / N - .25, 0, 1) * .62 * C[:, 0]
        VP = VP * scale; bones = [(n, s.bi(p) if p else -1, a * scale) for n, p, a in s.bones]; lo = VP.min(0); span = (VP.max(0) - lo).max()
        if len(VP) > 65535: raise Exception(f'{s.name}: 頂点が多すぎる {len(VP)}')
        with open(path + '.bytes', 'wb') as f:
            f.write(struct.pack('<4sIII4f', b'ELD3', len(VP), len(T) * 3, len(bones), *lo, span))
            for n, p, a in bones: e = n.encode(); f.write(struct.pack('<Bi3f', len(e), p, *a) + e)
            f.write(np.round((VP - lo) / span * 65535).astype('<u2').tobytes()); f.write(np.round(VN * 127).astype('i1').tobytes()); f.write(np.round(VO * 127).astype('i1').tobytes()); f.write(np.round(np.clip(UV, 0, 1) * 65535).astype('<u2').tobytes())
            f.write(np.round(shade * 255).astype('u1').tobytes()); f.write((C[:, 1] * 255).astype('u1').tobytes()); f.write(C[:, 2].astype('u1').tobytes()); f.write(B[:, :2].astype('u1').tobytes()); f.write(np.round(B[:, 2] * 255).astype('u1').tobytes()); f.write(T.astype('<u2' if len(VP) < 65536 else '<u4').tobytes())
        print(f'{s.name}: 頂点 {len(VP)} 三角 {len(T)} 骨 {len(bones)} 絵 {s.used:.0%}')
