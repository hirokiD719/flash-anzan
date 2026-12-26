"""人の体・顔・髪・服の部品。どの冒険者もこれらを組み合わせて作る。"""
from kit import *

CHIN = 1.138; HC = V(0, CHIN + .245, -.012); HR = V(.2, .203, .208)     # あごの高さ、頭の中心、髪の内側の半径
FS = .44                                                                  # 顔の絵が覆う幅（m）
HEAD = [(0, .016, .014, .118), (.007, .048, .04, .1), (.024, .09, .082, .068), (.054, .131, .126, .034), (.094, .161, .16, .01), (.145, .18, .178, -.004), (.21, .187, .185, -.009), (.28, .184, .186, -.012), (.34, .164, .168, -.014), (.4, .11, .115, -.014), (.436, .01, .01, -.014)]
def F(x, y): return .5 + x / FS, (CHIN + .435 - y) / FS                   # 顔の上の位置 → 絵の座標
def E(x, y): return F(x, CHIN + y)
EY = .146                                                                 # 目の高さ（あごから）

def face_z(x, y):
    h = np.clip(np.asarray(y, float) - CHIN, .001, .435); rx, rz, oz = table(HEAD, h); return oz + rz * np.sqrt(np.clip(1 - (x / rx) ** 2, .02, 1))

def skeleton(name, w=1., hair=(), extra=()):
    """hair/extra = [(名前, 親, 位置)]。~ で始まる骨は、ゲーム側でゆれる。"""
    M = Model(name); M.w = w
    for b in [('hips', '', (0, .66, 0)), ('chest', 'hips', (0, .84, 0)), ('head', 'chest', (0, 1.105, 0)), ('blink', 'head', (0, CHIN + .15, .17))]: M.bone(*b)
    for s, n in ((-1, 'L'), (1, 'R')):
        M.bone('arm' + n, 'chest', (s * .148 * w, 1.045, 0)); M.bone('fore' + n, 'arm' + n, (s * .185 * w, .85, 0)); M.bone('weapon' + ('L' if n == 'L' else ''), 'fore' + n, (s * .203 * w, .632, .022))
        M.bone('leg' + n, 'hips', (s * .078 * w, .655, 0)); M.bone('shin' + n, 'leg' + n, (s * .086 * w, .37, 0))
    for b in list(hair) + list(extra): M.bone(*b)
    return M
def LR(s): return 'L' if s < 0 else 'R'
def hinge(a, b, y, r=.035): return lambda p: (a, b, 0. + smooth(y + r, y - r, p[1]))      # a（上）→ b（下）
def spine(p): return ('hips', 'chest', smooth(.78, .92, p[1]))
def arm_b(s): return hinge('arm' + LR(s), 'fore' + LR(s), .85)
def leg_b(s): return hinge('leg' + LR(s), 'shin' + LR(s), .37)

# ---------------------------------------------------------------- 顔
def face(M, skin=0xffe3cf, eye=0x3a7fd0, hair=0x6a3a22, fem=True, brow=0., tilt=0., eh=1., ew=1., mouth='smile', lash=None, blush=.5, extra=None, ears=None, age=0.):
    """tilt: 目じりの上がり（+でつり目）。brow: 眉の傾き（+で内側が下がる=きりっと）。"""
    M.skin = skin; ink = lash or mix(dark(hair, .38), 0x1c1420, .45); sh = mix(skin, 0xe8836a, .38)
    def eyes(p, s, shut=False):
        cx, cy = s * .084, EY; w, h = .044 * ew, .054 * eh
        q = lambda x, y: E(cx + s * x * w, cy + (y + tilt * x * .22) * h)      # x: -1=目がしら, 1=目じり
        if shut:
            p.line([q(-1.02, -.35), q(0, -1.1) + q(1.12, -.2)], ink, .0135); p.line([q(.75, -.52), q(1.3, -.62)], ink, .008); p.line([q(.45, -.72), q(.85, -1.0)], ink, .006); return
        top = [q(-1.02, .12), q(-.72, .93) + q(.02, 1.0), q(.86, .98) + q(1.06, .02)]; white = top + [q(.95, -.82) + q(.2, -.98), q(-.72, -.98) + q(-1.02, .12)]
        p.poly(white, 0xffffff); p.c.save(); p.c.clipPath(p.path(white), doAntiAlias=True)
        ix, iy = -.03, -.0; ox, oy = q(ix, iy); rx, ry = .8 * w / FS, 1.0 * h / FS
        p.oval(ox, oy, rx, ry, dark(eye, .34)); p.c.save(); z = skia.Path(); z.addOval(skia.Rect((ox - rx * .9) * p.w, (oy - ry * .93) * p.h, (ox + rx * .9) * p.w, (oy + ry * .93) * p.h)); p.c.clipPath(z, doAntiAlias=True)
        p.grad([(0, dark(eye, .3)), (.38, dark(eye, .68)), (.66, eye), (1, light(eye, .6))], box=(ox - rx, oy - ry, ox + rx, oy + ry)); p.oval(ox, oy + ry * .74, rx * .7, ry * .4, light(eye, .72), .85, .008)
        for k in range(9): a = (k - 4) * .3; p.line([(ox + math.sin(a) * rx * .4, oy + math.cos(a) * ry * .45), (ox + math.sin(a) * rx * .85, oy + math.cos(a) * ry * .85)], light(eye, .85), .0025, .5)
        p.c.restore(); p.oval(ox, oy - ry * .04, rx * .4, ry * .42, dark(eye, .16)); p.oval(ox, oy + ry * .1, rx * .2, ry * .12, eye, .6, .003)
        p.poly([q(-1.2, 1.2), q(1.2, 1.2), q(1.2, .42), q(0, .74) + q(-1.2, .42)], 0x5a4f80, .34, .006)        # まぶたの影
        p.c.restore(); hxs = -1 if s > 0 else 1
        p.oval(ox - .3 * rx * 1.15, oy - ry * .42, rx * .3, ry * .25, 0xffffff); p.oval(ox + .42 * rx, oy + ry * .42, rx * .15, ry * .12, 0xffffff, .95); p.oval(ox - .38 * rx, oy + ry * .1, rx * .08, ry * .07, 0xffffff, .8)
        t = 1. if fem else .74                                                                                    # まつげ
        p.poly([q(-1.1, .02), q(-.8, 1.0) + q(.02, 1.09), q(.95, 1.08) + q(1.2, .1), q(1.3, .2) if fem else q(1.34, .1), q(1.3, .5) if fem else q(1.28, .34), q(1.12, 1.02) + q(.5, 1.2 + .1 * t), q(-.2, 1.27 + .1 * t) + q(-.86, 1.06), q(-1.12, .5) + q(-1.1, .02)], ink)
        if fem: p.poly([q(.86, .98), q(1.3, .92) + q(1.62, 1.12), q(1.5, .66) + q(1.08, .4)], ink)
        p.line([q(.98, -.5), q(.75, -.95) + q(.15, -1.06)], ink, .0052 if fem else .007, .8); p.line([q(-.72, 1.42), q(0, 1.62) + q(.88, 1.36)], sh, .005, .9)
    def brows(p, s):
        a = lambda x, y: E(s * (.084 + x * .04 * ew), EY + .054 * eh * 1.5 + .008 + y * .012 - (brow * -x) * .010 - brow * .002); b = mix(dark(hair, .55), ink, .3); k = .42 if fem else .85
        p.poly([a(-.95, -.2 - k * .6), a(.0, .75 - k * .3) + a(1.05, -.1), a(.0, 1. + k) + a(-1.0, .25 + k * .5)], b)
    def draw(p):
        p.fill(skin); p.grad([(0, sh, .0), (.8, sh, 0), (1, sh, .35)])
        for s in (-1, 1):
            x, y = E(s * .118, .072); p.oval(x, y, .062, .034, 0xff7f78, blush * .62, .016)
            for k in range(3): p.line([E(s * (.107 + k * .011), .078), E(s * (.101 + k * .011), .066)], 0xf0605c, .0035, blush * .75)
            eyes(p, s); brows(p, s)
        p.poly([E(-.005, .09), E(.0035, .0945), E(.005, .0865)], sh, .9); p.oval(*E(.004, .101), .005, .008, 0xffffff, .5, .003)
        m = lambda x, y: E(x, .053 + y); lip = 0x9c3b3b
        if mouth == 'smile': p.line([m(-.019, .004), m(0, -.0075) + m(.019, .004)], lip, .0075); p.line([m(-.006, -.012), m(.006, -.012)], sh, .006, .8)
        elif mouth == 'open': o = [m(-.022, .006), m(0, .0) + m(.022, .006), m(.017, -.022) + m(0, -.023), m(-.017, -.022) + m(-.022, .006)]; p.poly(o, 0x8f2a34); p.c.save(); p.c.clipPath(p.path(o), doAntiAlias=True); p.oval(*m(0, -.021), .033, .018, 0xf08a86); p.rect(*m(-.02, .008), *m(.02, -.001), 0xffffff); p.c.restore(); p.line([m(-.023, .007), m(0, .0) + m(.023, .007)], lip, .006)
        elif mouth == 'calm': p.line([m(-.014, 0), m(0, -.002) + m(.014, 0)], lip, .007); p.line([m(-.005, -.009), m(.005, -.009)], sh, .006, .8)
        elif mouth == 'smirk': p.line([m(-.016, -.003), m(.004, -.007) + m(.02, .0065)], lip, .0075); p.line([m(-.004, -.014), m(.007, -.013)], sh, .006, .8)
        elif mouth == 'cat': p.line([m(-.02, .003), m(-.011, -.009) + m(0, .001), m(.011, -.009) + m(.02, .003)], lip, .0065); p.poly([m(.004, -.003), m(.013, -.004), m(.009, -.012)], 0xffffff)
        elif mouth == 'firm': p.line([m(-.019, -.003), m(0, .003) + m(.019, -.003)], lip, .0085); p.line([m(-.007, -.012), m(.007, -.012)], sh, .007, .9)
        if age:
            for s in (-1, 1): p.line([E(s * .038, .088), E(s * .05, .074) + E(s * .048, .062)], sh, .005, age)
        if extra: extra(p)
    M.tex('face', 512, 512, draw); M.tex('skin', 32, 64, lambda p: p.fill(skin)); yy = np.r_[.0, .005, np.linspace(.012, .43, 30), .4355]; rx, rz, oz = table(HEAD, yy[::-1]); a = np.radians(np.linspace(-100, 100, 33)); P = np.zeros((len(yy), 33, 3))
    for i, y in enumerate(yy[::-1]): P[i] = np.stack([np.sin(a) * rx[i], np.full(33, CHIN + y), oz[i] + np.cos(a) * rz[i]], 1)
    X, Y = P[..., 0], P[..., 1] - CHIN; P[..., 2] += .0125 * np.exp(-(X / .011) ** 2 - ((Y - .1) / .016) ** 2) - .0045 * np.exp(-((abs(X) - .084) / .045) ** 2 - ((Y - .15) / .045) ** 2) * (P[..., 2] > 0) + .002 * np.exp(-(X / .02) ** 2 - ((Y - .053) / .012) ** 2)
    k = M.grid(P, 'face', 'head', center=HC, spherical=(V(0, CHIN + .2, -.02), .72), ao=.35); k.uv = np.stack([np.clip(.5 + k.P[:, 0] / FS, 0, 1), np.clip((CHIN + .435 - k.P[:, 1]) / FS, 0, 1)], 1)
    M.loft([(CHIN + y, *r) for y, *r in [(HEAD[k][0], HEAD[k][1] * .98, HEAD[k][2] * .98, HEAD[k][3]) for k in range(2, 10)]], 'skin', 'head', m=20, arc=(-102, 102), n=10, center=HC, flip=None, line=0.)
    M.loft([(1.07, .052, .048, -.008), (1.11, .046, .044, -.004), (CHIN + .05, .05, .05, 0)], 'skin', 'head', m=14, ao=1.4)
    # まばたき
    M.tex('lid', 168, 168, lambda p: None)
    def lid(p):
        p.fill(skin); c = p.c; c.save(); c.scale(168 / 512 / (.146 / FS), 168 / 512 / (.146 / FS)); x, y = E(.084, EY); c.translate(-(x - .073 / FS) * 512, -(y - .073 / FS) * 512); q = Pen(c, 512, 512); eyes(q, 1, True); c.restore()
    M.rects['lid'][2] = lid; g = np.linspace(-.066, .066, 13)
    for s in (-1, 1): G = np.array([[(s * .084 + s * u, CHIN + EY - v * 1.05, 0) for u in g] for v in g]); G[..., 2] = face_z(G[..., 0], G[..., 1]) + .0035; M.grid(G, 'lid', 'blink', center=HC, spherical=(V(0, CHIN + .2, -.02), .8), line=0., ao=0., uvr=(.048, .025, .952, .975))
    if ears != 'none':
        M.tex('ear', 64, 64, lambda p: (p.fill(skin), p.oval(.5, .5, .3, .32, sh, .75, .06), p.line([(.3, .3), (.5, .15) + (.72, .4), (.65, .7)], dark(sh, .8), .04, .7)))
        for s in (-1, 1):
            if ears == 'elf': M.tube([(s * .165, CHIN + .15, .0), (s * .215, CHIN + .185, -.028), (s * .275, CHIN + .222, -.062), (s * .325, CHIN + .24, -.095)], [.03, .042, .028, .002], 'ear', 'head', m=10, flat=.36, side=(0, 1, 0), spherical=(HC, .3))
            else: M.ball((s * .184, CHIN + .135, -.012), (.014, .04, .027), 'ear', 'head', m=12, n=8)

# ---------------------------------------------------------------- 髪
def hair_tex(M, c, key='hair', band=.3, tip=None, shine=.85, inner=None):
    def draw(p, k=1.):
        b = dark(c, k) if k < 1 else c; p.grad([(0, dark(b, .82)), (.25, b), (.7, b), (1, tip or mix(b, light(c, .35), .6))])
        for i in range(16): x = p.r.rand(); p.line([(x, -.02), (x + (p.r.rand() - .5) * .16, .5) + (.5 + (x - .5) * .5, 1)], dark(b, .72) if i % 3 else light(b, .3), .004 + .01 * p.r.rand(), .42, .002)
        for i in range(9):                                                             # 天使の輪
            x = (i + .5) / 9; h = .05 + .05 * p.r.rand(); y = band + .04 * abs(x - .5) + (p.r.rand() - .5) * .02; p.poly([(x - .07, y), (x, y - h), (x + .07, y), (x, y + h * .8)], light(c, .42), shine * .6, .012)
        p.rect(0, 0, .16, 1, dark(b, .6), .35, .03); p.rect(.84, 0, 1, 1, dark(b, .6), .35, .03)
    M.tex(key, 96, 224, draw); M.tex(key + '2', 96, 224, lambda p: draw(p, .93)); M.tex(key + 'b', 48, 96, lambda p: (p.grad([(0, dark(c, .9)), (1, dark(inner or c, .8))]), [p.line([(x, 0), (x, 1)], dark(c, .6), .012, .4) for x in np.linspace(.1, .9, 7)])); M.hc = c

def S(az, th, lift=1.):
    a, t = math.radians(az), math.radians(th); return HC + lift * HR * V(math.sin(a) * math.sin(t), math.cos(t), math.cos(a) * math.sin(t))
def scalp(M, key='hair', back=.985, front=50):
    """頭にはりつく土台。前は生えぎわまで、後ろはうなじまで。"""
    th = np.linspace(0, 1, 13); A = np.linspace(-180, 180, 33); P = np.zeros((13, 33, 3))
    for j, a in enumerate(A): lim = lerp(front, 140, smooth(34, 112, abs(a))); P[:, j] = [S(a, 1 + lim * t, back) for t in th]
    M.grid(P, key + 'b', 'head', center=HC, spherical=(HC, .8), line=.6)
WP = [.5, .92, 1.0, .92, .66, .34, .0]
def lock(M, pts, w, key='hair', bone='head', th=.34, prof=WP, m=8, n=13, sph=.45, center=None, sq=1.6, line=1.):
    """髪の房。頂点の列に沿って、外向きにふくらんだ平たい房を作る。"""
    c = HC if center is None else V(*center); C = curve(pts, n); t = np.linspace(0, 1, n); R = w * np.interp(t, np.linspace(0, 1, len(prof)), prof); T = norm(np.gradient(C, axis=0)); ax = []; last = None
    for i in range(n):
        o = C[i] - c; o = o - T[i] * o.dot(T[i]); o = norm(o if np.linalg.norm(o) > 1e-4 else V(0, 0, 1)); o = norm(lerp(last, o, .5)) if last is not None else o; o = norm(o - T[i] * o.dot(T[i])); last = o; ax.append((norm(np.cross(o, T[i])) * -1, o))
    M.ring(C, R, R * th, key, bone, m, sq, (0, 360), None, (False, False), axes=ax, spherical=(c, sph), line=line)
def slock(M, a0, t0, a1, t1, w, l0=1.03, l1=1.08, more=(), mid=None, **k):
    """頭の面に沿う房: (方位, 頂点からの角度) を2つと、その先に続く点。"""
    k.setdefault('prof', [.3, .85, 1.0, .92, .66, .34, .0]); pts = [S(lerp(a0, a1, x ** 1.2), lerp(t0, t1, x), lerp(l0, l1, x) + .05 * math.sin(math.pi * x)) for x in ((0, .35, .7, 1) if mid is None else (0, .3, .6, 1))]; lock(M, pts + [V(*q) for q in more], w, **k)
def spike(M, a, t0, t1, w, L, up=(0, .5, 0), key='hair', bone='head', da=0., l1=1.1, out=.45, **k):
    """はねる房。頭に沿って進み、先だけ浮いて up の向きへ曲がる。"""
    q = S(a + da, t1, l1); T = norm(S(a + da * 1.3, t1 + 6, l1) - q); o = norm(q - HC); d1 = norm(T + o * out); d2 = norm(T * .9 + o * out + V(*up) * .8); k.setdefault('prof', [.25, .8, 1.0, .9, .64, .33, .0])
    pts = [S(a, t0, .96), S(lerp(a, a + da, .4), lerp(t0, t1, .4), 1.04), S(lerp(a, a + da, .75), lerp(t0, t1, .75), l1 * .985), q, q + d1 * L * .5, q + d1 * L * .5 + d2 * L * .55]; lock(M, pts, w, key, bone, **k)
def cap_locks(M, n=13, a0=70, a1=290, t1=118, w=.075, l1=1.1, key='hair', jag=8, seed=3, bone='head', flip=.0):
    """後ろ頭をおおう房の列。"""
    r = np.random.RandomState(seed)
    for i, a in enumerate(np.linspace(a0, a1, n)):
        e = t1 + (r.rand() - .5) * 2 * jag; q = S(a + 3 * (r.rand() - .5), e, l1); o = norm(q - HC); slock(M, a * .9 + 18, 14, a, e, w, 1.02, l1, more=[q + V(0, -.035, 0) + o * flip] if True else (), key=key + ('2' if i % 2 else ''), bone=bone, m=8)

# ---------------------------------------------------------------- 体と服
TORSO_F = [(1.095, .05, .046, -.006), (1.07, .085, .06, -.008), (1.045, .13, .073, -.004), (1.0, .137, .085, .004), (.95, .127, .094, .012), (.9, .11, .084, .008), (.835, .094, .074, .002), (.78, .108, .084, -.002), (.71, .134, .1, -.004), (.64, .13, .098, -.002), (.6, .09, .08, 0)]
TORSO_M = [(1.095, .054, .05, -.006), (1.07, .094, .064, -.008), (1.045, .144, .078, -.004), (1.0, .15, .092, .003), (.95, .141, .094, .006), (.9, .127, .087, .004), (.835, .114, .081, .002), (.78, .113, .083, 0), (.71, .121, .092, -.002), (.64, .12, .092, -.002), (.6, .085, .078, 0)]
def torso(M, tex, fem=True, top=1.095, bottom=.6, grow=0., gx=None, wave=None, m=26, n=22, bone=spine, w=None, arc=(0, 360), sq=2.15, **k):
    w = M.w if w is None else w; T = TORSO_F if fem else TORSO_M; y = np.linspace(top, bottom, n); rx, rz, oz = table(T, y); g = grow if np.ndim(grow) == 0 else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(grow)), grow)
    return M.ring(np.stack([y * 0, y, oz], 1), rx * w + g, rz * (.5 + .5 * w) + g, tex, bone, m, sq, arc, wave, (False, False), **k)
def trow(M, y, fem, grow=0.): r = table(TORSO_F if fem else TORSO_M, np.array([y])); return r[0][0] * M.w + grow, r[1][0] * (.5 + .5 * M.w) + grow, r[2][0]
def band(M, y, h, tex, fem, grow=.012, bone=None, tilt=0., m=26, bulge=.004, **k):
    """体に巻いた帯（ベルト・えり・すそ）。"""
    rows = np.linspace(h / 2, -h / 2, 5); P = []
    a = np.radians(np.linspace(0, 360, m + 1) + 180); 
    for i, d in enumerate([0, *range(5), 4]):
        P.append([]); g = grow - (.012 if i in (0, 6) else 0) + bulge * (1 - (d / 2 - 1) ** 2)
        for q in a: yy = y + rows[d] + tilt * math.sin(q); rx, rz, oz = trow(M, yy, fem, g); P[-1].append((math.copysign(abs(math.sin(q)) ** .93, math.sin(q)) * rx, yy, oz + math.copysign(abs(math.cos(q)) ** .93, math.cos(q)) * rz))
    M.grid(np.array(P), tex, bone or ('chest' if y > .87 else 'hips'), center=None, wrap=True, **k)
def sleeve(M, s, R, tex, y0=1.055, y1=.7, bone=None, m=14, n=16, cap=(True, False), sq=2., wave=None, out=0., **k):
    """腕に沿った袖。R は上から下への半径の列。"""
    w = M.w; A = [V(s * .143 * w, 1.05, 0), V(s * .166 * w, .95, -.002), V(s * .185 * w, .85, -.003), V(s * .196 * w, .75, .004), V(s * .204 * w, .655, .014)]; C = curve(A, 60); ys = np.linspace(y0, y1, n); C = np.stack([np.interp(ys, C[::-1, 1], C[::-1, i]) for i in range(3)], 1); C[:, 0] += s * out * np.linspace(0, 1, n)
    r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(R)), R); from scipy.ndimage import gaussian_filter1d
    r = gaussian_filter1d(r, .7, mode='nearest'); M.ring(C, r * (.45 + .55 * w), r * (.45 + .55 * w), tex, bone or arm_b(s), m, sq, (0, 360), wave, cap, **k)
def dome(M, s, tex, r=(.075, .06, .075), at=(.15, 1.055, 0), rot=18, v=(0, .56), **k):
    """肩当て。"""
    a = math.radians(-s * rot); R = [[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]; M.ball((s * at[0] * M.w, at[1], at[2]), r, tex, 'arm' + LR(s), rot=R, v=v, **k); M.ball((s * at[0] * M.w, at[1], at[2]), np.array(r) * .93, k.get('tex2', tex), 'arm' + LR(s), rot=R, v=v, flip=False, line=0.)
def hand(M, s, tex='skin', w=1.):
    """軽くにぎった手。"""
    b = 'fore' + LR(s); c = M.pos('weaponL' if s < 0 else 'weapon'); M.ball(c + V(s * .008, .022, -.004), (.019 * w, .032 * w, .03 * w), tex, b, m=12, n=8)
    for i in range(4):
        z = .022 - i * .0145; y = -.002 - abs(i - 1.3) * .002; r = .0088 * w; M.tube([c + V(s * .02, .012 + y, z), c + V(s * .021, -.016 + y, z + .001), c + V(-s * .001, -.03 + y, z + .002), c + V(-s * .017, -.016 + y, z + .002)], [r, r * 1.05, r, r * .75], tex, b, m=6, n=8)
    M.tube([c + V(s * .002, .03, .022), c + V(-s * .012, .012, .036), c + V(-s * .017, -.008, .03)], [.0105 * w, .01 * w, .007 * w], tex, b, m=6, n=7)
def leg(M, s, R, tex, y0=.66, y1=.09, m=14, n=18, bone=None, cap=(False, False), sq=2., wave=None, **k):
    w = M.w; A = curve([V(s * .072 * w, .69, -.002), V(s * .08 * w, .54, .002), V(s * .086 * w, .37, .004), V(s * .09 * w, .22, -.006), V(s * .092 * w, .07, -.008)], 60); ys = np.linspace(y0, y1, n); C = np.stack([np.interp(ys, A[::-1, 1], A[::-1, i]) for i in range(3)], 1); r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(R)), R); from scipy.ndimage import gaussian_filter1d
    r = gaussian_filter1d(r, .8, mode='nearest') * (.4 + .6 * w); M.ring(C, r, r, tex, bone or leg_b(s), m, sq, (0, 360), wave, cap, **k)
def shoe(M, s, tex, sole, heel=.0, w=1., toe=1.):
    """つま先の丸い靴。"""
    b = 'shin' + LR(s); x = s * .092 * M.w; w *= .4 + .6 * M.w; z = np.linspace(-.052, .118 * toe, 13); t = np.linspace(0, 1, 13); H = np.interp(t, [0, .08, .3, .5, .75, .93, 1], [.03, .075, .098, .07, .05, .036, .008]); W = np.interp(t, [0, .1, .35, .6, .8, .94, 1], [.012, .036, .04, .046, .047, .034, .008]) * w; up = heel * np.interp(t, [0, .4, .7, 1], [1, .75, 0, 0]); P = []
    a = np.radians(np.linspace(0, 360, 17) + 180)
    for i in range(13): e = .8; sx = np.sign(np.sin(a)) * abs(np.sin(a)) ** e; sy = np.cos(a); P.append(np.stack([x + s * .008 * t[i] + sx * W[i], .012 + up[i] + H[i] / 2 + sy * H[i] / 2 * -1, np.full(17, z[i])], 1))
    M.grid(np.array(P), tex, b, wrap=True)
    for i in range(13): P[i] = np.stack([x + s * .008 * t[i] + np.sin(a) * (W[i] + .004), np.where(np.cos(a) > 0, .016 + up[i], np.maximum(0, up[i] * (.0 if t[i] < .3 else .75))), np.full(17, z[i] * 1.03)], 1)
    M.grid(np.array(P), sole, b, wrap=True)
def skirt_b(p, y0=.76):
    a = math.degrees(math.atan2(p[0], p[2])) % 360; i = int(a // 90) % 4; n = ['~skF', '~skR', '~skB', '~skL']; return (n[i], n[(i + 1) % 4], smooth(0, 1, a % 90 / 90))
def skirt_bones(y=.76): return [('~skF', 'hips', (0, y, .08)), ('~skR', 'hips', (.1, y, 0)), ('~skB', 'hips', (0, y, -.08)), ('~skL', 'hips', (-.1, y, 0))]
def skirt(M, tex, y0=.8, y1=.52, r0=(.105, .082), r1=(.24, .215), pleat=12, amp=.05, lining=None, arc=(0, 360), curve_=1.5, hem=None, m=None, n=10, thick=.006, oz=0., bone=skirt_b, line=1.):
    m = m or pleat * 4; t = np.linspace(0, 1, n); k = t ** (1 / curve_); a = np.radians(np.linspace(arc[0], arc[1], m + 1) + 180); P = np.zeros((n, m + 1, 3))
    for i in range(n):
        f = 1 + amp * k[i] * np.cos(a * pleat) if pleat else 1; y = lerp(y0, y1, t[i]) + (hem(np.degrees(a) - 180) * t[i] if hem else 0); P[i] = np.stack([np.sin(a) * lerp(r0[0], r1[0], k[i]) * M.w ** .7 * f, np.broadcast_to(y, a.shape), oz + np.cos(a) * lerp(r0[1], r1[1], k[i]) * f], 1)
    c = P.mean((0, 1)); M.grid(P, tex, bone, center=None if arc == (0, 360) else (0, c[1], 0), wrap=arc == (0, 360), line=line); Q = P.copy(); Q[..., 0] *= .97; Q[..., 2] = oz + (Q[..., 2] - oz) * .97; M.grid(Q[:, ::-1], lining or tex, bone, center=(0, c[1] - .0, 0), flip=None, line=0.); M.parts[-1].tri = M.parts[-1].tri[:, ::-1]
def cape_b(p): return ('~cape1', '~cape2', smooth(.86, .66, p[1]))
def cape_bones(y=1.05): return [('~cape1', 'chest', (0, y, -.085)), ('~cape2', '~cape1', (0, .76, -.15))]
def cape(M, tex, lining, y0=1.06, y1=.3, w0=.13, w1=.27, folds=7, cut=0., arc=62, z0=.075, z1=.2, m=36, n=16, tails=False, off=0., bone=cape_b):
    """背中のマント。cut>0 ですそをとがらせる。"""
    P = np.zeros((n, m + 1, 3)); u = np.linspace(-1, 1, m + 1)
    for i in range(n):
        t = i / (n - 1); W = lerp(w0, w1, t ** .8) * M.w; Z = lerp(z0, z1 + .045, t ** .62); a = u * math.radians(lerp(arc + 24, arc, t)); wv = .017 * t ** .6 * np.cos(u * math.pi * folds) ; y = lerp(y0, y1, t) - cut * t ** 3 * (abs((u * (3 if tails else 1) * .999 + 1) % 2 - 1) if tails else (1 - abs(u))) - .012 * (1 - t) * (1 - u * u) * -1
        P[i] = np.stack([off + np.sin(a) * W / math.sin(math.radians(lerp(arc + 24, arc, t))), y, -(np.cos(a) * (Z + wv)) + .015 * t], 1)
    M.sheet(P, tex, bone, lining, thick=.008)
def ribbon(M, c, size, tex, bone, tail=0., rot=0., d=1):
    """ちょう結び。"""
    c = V(*c); ca, sa = math.cos(rot), math.sin(rot); R = lambda x, y, z: c + V(x * ca - y * sa, x * sa + y * ca, z * d) * size
    for s in (-1, 1):
        M.tube([R(0, 0, 0), R(s * .45, .22, .1), R(s * .95, .3, .05), R(s * 1.12, 0, 0), R(s * .9, -.28, .02), R(s * .4, -.14, .08), R(0, 0, 0)], np.array([.1, .22, .27, .27, .26, .2, .1]) * size, tex, bone, m=8, n=16, flat=.35, side=(0, 0, 1))
        if tail: M.tube([R(0, 0, 0), R(s * .3, -.5 * tail, .1), R(s * .5, -tail, .05), R(s * .62, -1.35 * tail, .02)], np.array([.1, .2, .27, .3]) * size, tex, bone, m=8, n=9, flat=.15, side=(1, 0, 0))
    M.ball(c + V(0, 0, .06 * d * size), np.array((.17, .19, .14)) * size, tex, bone, m=10, n=7)
def gem(M, c, r, tex, bone, glow=True, long=1.4): 
    P = [[(0, r * long, 0)] * 7, [(r * math.sin(a), r * .3 * long, r * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 7)], [(r * math.sin(a), -r * .2 * long, r * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 7)], [(0, -r * long, 0)] * 7]; M.grid(np.array(P) + V(*c), tex, bone, wrap=True, hard=True, glow=glow)
def gemtex(M, key, c): M.tex(key, 48, 48, lambda p: (p.grad([(0, light(c, .75)), (.5, c), (1, dark(c, .7))]), p.poly([(.1, .1), (.5, .3), (.3, .8)], 0xffffff, .5)))
def plain(M, key, c, fold=0, w=32, h=64, bot=None): M.tex(key, w, h, lambda p: (p.grad([(0, light(c, .1)), (1, bot or dark(c, .8))]), p.folds(dark(c, .6), fold) if fold else 0)); return key
def metal(M, key, c, w=64, h=64, trim=None, deco=None):
    """金属。空の映りこみ風の帯をのせる。"""
    def d(p):
        p.grad([(0, light(c, .75)), (.22, light(c, .2)), (.42, dark(c, .78)), (.52, dark(c, .62)), (.6, c), (.85, light(c, .3)), (1, dark(c, .72))]); p.poly([(.15, 0), (.3, 0), (.12, 1), (-.03, 1)], 0xffffff, .28, .02); p.poly([(.62, 0), (.7, 0), (.55, 1), (.47, 1)], 0xffffff, .2, .02)
        if trim: p.trim(0, .1, trim); p.trim(.86, .14, trim)
        if deco: deco(p)
    M.tex(key, w, h, d); return key
def updo(M, T, A, key='hair', w=.052, t0=128, pull=None, top=True):
    """うなじや前髪の後ろから、結び目 T へ集まる房。A=方位の列。"""
    T = V(*T)
    for i, a in enumerate(A): mid = lerp(a, pull[0], pull[1]) if pull else a; lock(M, [S(a, lerp(t0, 104, smooth(125, 70, abs(abs(a) - 0) if abs(a) <= 180 else 360 - abs(a))), .985), S(a, 98, 1.05), S(lerp(a, mid, .6), 78, 1.085), S(mid, 60, 1.1), T], w, key + ('2' if i % 2 else ''), prof=[.35, .85, 1, .95, .8, .45], n=15)
    if top:
        az = math.degrees(math.atan2(T[0], T[2] - HC[2]))
        for i, a in enumerate(np.linspace(-1, 1, 7)): lock(M, [S(az + a * 150, 20, .99), S(az + a * 95, 26, 1.07), S(az + a * 45, 40, 1.1), T], .05, key + ('2' if i % 2 else ''), prof=[.4, .9, 1, .8, .45])
