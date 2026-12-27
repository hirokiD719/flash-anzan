"""仕上げ: できあがった人物に、立体の金ふち・宝石の金具・鎖・フリル・飾り布と、髪の大きな流れを足す。"""
from allen import *
from body import *

def edge(M, name, side='bottom', which=0, out=.004, cut=(0, 1)):
    """部品 name の縁の点の列。which=同じ名前の何番目か。"""
    q = [p for p in M.parts if p.rect == name and hasattr(p, 'shape')][which]; ni, nj = q.shape; P = q.P[:ni * nj].reshape(ni, nj, 3); L = {'bottom': P[-1], 'top': P[0], 'left': P[:, 0], 'right': P[:, -1]}[side]
    n = len(L); L = L[int(cut[0] * (n - 1)):int(round(cut[1] * (n - 1))) + 1]; d = L * V(1, 0, 1) - V(0, 0, 0); return L + norm(d) * out, q.bone
def pipe(M, name, side='bottom', r=.0075, tex='gold', which=0, flat=.8, **k):
    """縁にそって、立体の縁どりを縫いつける。"""
    L, b = edge(M, name, side, which, **k); L = L[np.r_[True, np.linalg.norm(np.diff(L, axis=0), axis=1) > 1e-5]]; M.tube(L, r, tex, b, m=6, n=len(L), flat=flat, side=(0, 1, 0) if side in ('bottom', 'top') else (1, 0, 0))
def frill(M, name, h=.04, tex='frill', k=26, out=.018, which=0, side='bottom', up=0., **kw):
    """縁から下がるフリル。"""
    L, b = edge(M, name, side, which, **kw); t = np.linspace(0, 1, 160); s = np.linspace(0, 1, len(L)); L = np.stack([np.interp(t, s, L[:, i]) for i in range(3)], 1); d = norm(L * V(1, 0, 1)); w = np.cos(t * k * 2 * math.pi)[:, None]
    P = np.stack([L + V(0, .006, 0), L + d * out * .5 * (1 + .5 * w) - V(0, h * .5 - up, 0), L + d * out * (1 + .9 * w) - V(0, h - up * 2, 0)]); M.grid(P, tex, b, flip=None, center=(0, L[:, 1].mean(), 0)); M.grid(P - d * .004, tex, b, center=(0, L[:, 1].mean(), 0), line=0.); M.parts[-1].tri = M.parts[-1].tri[:, ::-1]
def frilltex(M, c=0xffffff, trim=None, key='frill'): M.tex(key, 256, 32, lambda p: (p.grad([(0, dark(c, .72)), (.4, c), (1, light(c, .3))]), [p.poly([(x, 0), (x + .008, 1), (x - .008, 1)], dark(c, .68), .5, .01) for x in np.linspace(.01, .99, 27)], p.trim(.82, .18, trim) if trim else 0))
def brooch(M, c, r, g, bone, n=(0, 0, 1), pet=4, metal_='gold', rot=0.):
    """宝石をはめた金具。pet=まわりのとがった飾りの数。"""
    c, N = V(*c), norm(V(*n)); X = norm(np.cross(V(0, 1, 0), N)); Y = np.cross(N, X); A = np.linspace(0, 2 * math.pi, 17); M.tube([c + (X * math.sin(a) + Y * math.cos(a)) * r for a in A], r * .24, metal_, bone, m=6, n=17, cap=(False, False)); R = np.stack([X, Y, N], 1)
    M.ball(c, (r * .92, r * .92, r * .5), g, bone, m=12, n=8, rot=R, glow=.35)
    for i in range(pet): a = rot + 2 * math.pi * i / pet; d = X * math.sin(a) + Y * math.cos(a); M.tube([c + d * r * .95, c + d * r * 1.45, c + d * r * 2.0], [r * .34, r * .3, r * .02], metal_, bone, m=5, n=5, flat=.5, side=np.cross(N, d))
def chain(M, pts, bone, r=.006, n=14, tex='gold', drop=None):
    """玉をつないだ鎖。drop=(絵, 大きさ) で、いちばん低い所に宝石を下げる。"""
    C = curve(pts, n); [M.ball(q, r * (1.25 if i % 3 == 0 else .85), tex, bone, m=6, n=5) for i, q in enumerate(C)]
    if drop: q = C[np.argmin(C[:, 1])]; gem(M, q - V(0, drop[1] * 1.7, 0), drop[1], drop[0], bone)
def swag(M, a0, a1, y, sag, grow, fem=True, **k):
    """腰にそってたるむ鎖。"""
    pts = []
    for t in np.linspace(0, 1, 7): a = math.radians(lerp(a0, a1, t)); yy = y - sag * 4 * t * (1 - t); rx, rz, oz = trow(M, max(yy, .66), fem, grow + .16 * max(0, .8 - yy)); pts.append(V(math.sin(a) * rx, yy, oz + math.cos(a) * rz))
    chain(M, pts, skirt_b if False else 'hips', **k)
def panel(M, key, a, w, y0=.8, y1=.5, r0=(.13, .112), r1=(.24, .22), tip=.35, tex2='dark', curl=.0, bone=skirt_b, n=11):
    """腰から下がる、先のとがった飾り布。a=方位。金ふちつき。"""
    P = np.zeros((n, 9, 3)); a = math.radians(a)
    for i, t in enumerate(np.linspace(0, 1, n)):
        hw = w * (1 + .25 * t) * min(1., max(0, (1 - t) / tip) ** .7) + 1e-4
        for j, u in enumerate(np.linspace(-1, 1, 9)): k = t ** .8; c = V(math.sin(a) * lerp(r0[0], r1[0], k) * M.w ** .7, lerp(y0, y1, t), math.cos(a) * lerp(r0[1], r1[1], k)); tan = V(math.cos(a), 0, -math.sin(a)); o = V(math.sin(a), 0, math.cos(a)); P[i, j] = c + tan * u * hw - o * (u * hw) ** 2 * 2.2 + o * curl * t * t
    k0 = len(M.parts); M.sheet(P[:, ::-1], key, bone, tex2, thick=.008); L = np.vstack([P[:, 0], P[::-1, -1]]); L = L[np.r_[True, np.linalg.norm(np.diff(L, axis=0), axis=1) > 2e-4]]; M.tube(L + norm(L * V(1, 0, 1)) * .003, .0062, 'gold', bone, m=5, n=len(L) * 2, flat=.8)
def pantex(M, key, c, deco=None, w=80, h=128):
    M.tex(key, w, h, lambda p: (p.grad([(0, dark(c, .72)), (.3, c), (.8, light(c, .1)), (1, light(c, .22))]), p.folds(dark(c, .5), 4, .5), deco(p) if deco else 0))
def tress(M, pts, w, i=0, bone='head', prof=None, n=20, c=None, new=[]): lock(M, [V(*q) for q in pts], w, nx(i), bone, n=n, center=c, prof=prof or [.35, .85, 1, 1, .9, .7, .42, .16, 0], sq=1.35, sph=.55)
def rise(M, k0, k=.035, c=.045):
    """あとから足した髪にも、頭頂のふくらみを同じだけつける。"""
    old = M.parts; M.parts = old[k0:]; crown(M, k, c); M.parts = old
def braid(M, pts, w, bone, n=9, tie='gold'):
    """三つ編み。"""
    C = curve(pts, n * 2 + 1)
    for i in range(n): a, b = C[i * 2], C[min(i * 2 + 2, len(C) - 1)]; T = norm(b - a); X = norm(np.cross(T, V(0, 0, 1))); k = w * (1 - .45 * i / n); [M.tube([a + X * s * k * .75 - T * k * .3, (a + b) / 2 + X * s * k * .55 + V(0, 0, k * .35), b - X * s * k * .1], [k * .35, k * .62, k * .25], nx(i + (s > 0)), bone, m=7, n=6, spherical=(C[i * 2] - V(0, 0, .1), .4)) for s in (-1, 1)]
    e, T = C[-1], norm(C[-1] - C[-3]); M.tube([e - T * .012, e + T * .012], w * .62, tie, bone, m=10, n=3); [tress(M, [e, e + T * .05 + V(d, 0, 0), e + T * .1 + V(d * .6, 0, .01)], w * .5, i, bone, [.6, 1, .7, .3, 0], 7, e - V(0, 0, .1)) for i, d in enumerate((-.012, .012))]
def plumes(M, c, dirs, bone, tex, w=.024):
    for d in dirs: d = V(*d); M.tube([V(*c), V(*c) + d * .55 + V(0, .012, 0), V(*c) + d], [w * .45, w, .001], tex, bone, m=7, n=9, flat=.3, side=np.cross(norm(d), V(0, 0, 1)))
def strap_leg(M, s, ys, r=.074, tex='gold', bone='leg'): [leg(M, s, [r, r * 1.03, r], tex, y + .008, y - .008, n=4, bone=bone + LR(s)) for y in ys]
def crossing(M, s, y0, y1, r, tex, bone, turns=2):
    """足に巻きつくひも。"""
    x = s * .088 * M.w; T = np.linspace(0, 1, 26 * turns // 2 + 1); [M.tube([(x + math.sin(d * t * math.pi * 2 * turns) * r, lerp(y0, y1, t), math.cos(t * math.pi * 2 * turns) * r) for t in T], .0055, tex, bone + LR(s), m=5, n=len(T) * 2) for d in (-1, 1)]

# ---------------------------------------------------------------- 12人
def allen_(M):
    gemtex(M, 'gG', 0x40e0c0); k0 = len(M.parts)
    # 風になびく大きな房: 左右へはねる横髪と、頭頂の流れ
    for i, (a, t1, L, w, up) in enumerate(((64, 86, .15, .066, (.5, .15, -.1)), (-66, 84, .16, .068, (-.6, .2, -.1)), (92, 98, .13, .064, (.6, -.2, -.1)), (-94, 96, .14, .066, (-.7, -.1, -.1)))): spike(M, a * .8, 34, t1, w, L, up, nx(i), da=a * .2, l1=1.2, out=.75, prof=TIP, sq=1.35, n=20, sph=.55)
    for i, (a, da, L, w) in enumerate(((-30, 70, .20, .085), (20, 60, .19, .08), (150, -30, .2, .085), (210, -30, .19, .08))): spike(M, a, 2, 40, w, L, (.45, .5, -.25), nx(i), da=da, l1=1.24, out=.45, prof=TIP, sq=1.35, n=22, sph=.55)
    rise(M, k0)
    pipe(M, 'tail', 'bottom', .009); pipe(M, 'tail', 'left', .007); pipe(M, 'tail', 'right', .007); pipe(M, 'jacket', 'left', .006); pipe(M, 'jacket', 'right', .006)
    pantex(M, 'pan', 0x7e1f2c, lambda p: (p.star(.5, .3, .13, 0xe6ae45, 4, .4), p.poly([(.5, .5), (.62, .62), (.5, .78), (.38, .62)], 0xe6ae45), p.poly([(.5, .55), (.57, .62), (.5, .71), (.43, .62)], 0xff9a4a))); [panel(M, 'pan', s * 62, .052, .79, .53, (.15, .125), (.25, .22), .4, 'lin') for s in (-1, 1)]
    brooch(M, (0, 1.052, .134), .021, 'gR', 'chest'); chain(M, [(-.1, .99, .128), (-.06, .935, .146), (.0, .95, .148)], 'chest', .0055, 11)
    swag(M, -58, -8, .785, .045, .05, False, r=.0055, n=13); strap_leg(M, 1, (.55, .515), .083, 'belt'); M.box((.168, .53, .02), (.028, .06, .05), 'pouch', 'legR', bev=.25)
    for s in (-1, 1): crossing(M, s, .30, .17, .062, 'gold', 'shin', 1)
def mirei_(M):
    k0 = len(M.parts); pale = 0xc4ecff
    # 肩から前へ流れる長い髪と、ふわりと外へはねる後ろ髪
    for s in (-1, 1):
        b = lambda p, s=s: ('head', '~side' + LR(s), smooth(1.24, 1.12, p[1]))
        tress(M, [S(s * 80, 60, 1.16), S(s * 92, 88, 1.2), (s * .262, 1.16, .02), (s * .235, .98, .085), (s * .275, .80, .075), (s * .235, .62, .085), (s * .27, .50, .06)], .062, 0, b, n=26); tress(M, [S(s * 96, 60, 1.18), S(s * 104, 90, 1.24), (s * .29, 1.12, -.05), (s * .32, .92, -.02), (s * .29, .72, -.05), (s * .35, .56, -.06)], .066, 1, b, n=26)
    hb = lambda p: ('head', '~hair1', smooth(1.28, 1.1, p[1])) if p[1] > 1.06 else ('~hair1', '~hair2', smooth(1.02, .85, p[1]))
    for i, a in enumerate((118, 146, 180, 214, 242)): x = math.sin(math.radians(a)); q = S(a, 88, 1.28); tress(M, [S(a, 40, 1.12), q, q + V(x * .04, -.2, -.05), q + V(x * .02, -.42, -.09), q + V(x * .1, -.62, -.08), q + V(x * .17, -.78, -.14)], .085, i, hb, n=24)
    rise(M, k0, .03, .03)
    frilltex(M, 0xffffff, 0x9fd4f4); pipe(M, 'over', 'bottom', .0075); pipe(M, 'over', 'left', .006); pipe(M, 'over', 'right', .006); pipe(M, 'cape1', 'bottom', .0075); frill(M, 'sk', .035, k=30); pipe(M, 'wide', 'bottom', .006, which=0); pipe(M, 'wide', 'bottom', .006, which=1)
    pantex(M, 'pan', 0x2f6fc8, lambda p: (p.trim(0, .06, 0xe9b44c), [p.poly([(.5, y - .1), (.62, y + .02) + (.5, y + .1), (.38, y + .02) + (.5, y - .1)], pale) for y in (.32, .58)])); [panel(M, 'pan', a, .046, .82, .44, (.122, .104), (.262, .24), .35, 'skin2') for a in (-150, -72, 72, 150)]
    brooch(M, (0, .848, .128), .026, 'gB', 'chest', pet=6); brooch(M, (0, 1.045, .13), .018, 'gB', 'chest'); [swag(M, s * 8, s * 66, .80, .05, .05, r=.0055, n=14, drop=('gB', .012)) for s in (-1, 1)]
    q = S(-56, 58, 1.27); chain(M, [q + V(0, -.02, .02), q + V(-.02, -.09, .03), q + V(-.012, -.16, .035)], 'head', .006, 8, drop=('gB', .013))
def fio_(M):
    k0 = len(M.parts); lime, gold = 0xcfe88a, 0xe9b44c
    # 耳の前へたらす三つ編み（耳は見せる）と、結び目から左右へふくらむ厚い房
    for s in (-1, 1): q = S(s * 60, 100, 1.2); braid(M, [q, q + V(s * .022, -.10, .02), q + V(s * .012, -.21, .05), q + V(-s * .02, -.31, .075)], .034, 'head', 8, 'ptie')
    pb = lambda p: ('head', '~pony1', smooth(1.52, 1.4, p[1])) if p[1] > 1.36 else ('~pony1', '~pony2', smooth(1.34, 1.12, p[1]))
    for i, (x, y, z) in enumerate(((-.10, .84, -.36), (.10, .80, -.36), (-.17, .98, -.33), (.17, .94, -.33), (-.23, 1.12, -.31), (.23, 1.08, -.31))): tress(M, [(0, 1.53, -.2), (x * .7, 1.60, -.30), (x * 1.25, 1.44, z - .05), (x * 1.35, 1.24, z - .04), (x * 1.1, y + .16, z), (x * 1.3, y + .04, z), (x * 1.8, y + .02, z + .02)], .105, i, pb, n=24, c=(0, 1.3, -.34))
    rise(M, k0, .02, .025)
    frilltex(M, 0xf8efd8); pipe(M, 'tunic', 'bottom', .0065, which=0); pipe(M, 'tunic', 'bottom', .0065, which=1); pipe(M, 'corset', 'top', .008); pipe(M, 'corset', 'bottom', .007); frill(M, 'corset', .032, k=22, side='top', out=.02); pipe(M, 'cape', 'bottom', .007); frill(M, 'under', .03, k=26); [pipe(M, 'puff', 'bottom', .007, which=w) for w in (0, 1)]
    pantex(M, 'pan', 0x2c7a48, lambda p: (p.line([(.5, .05), (.5, .9)], lime, .02), [p.line([(.5, y), (.5 + d * .3, y - .12)], lime, .014) for y in (.3, .5, .7) for d in (-1, 1)])); [panel(M, 'pan', a, .044, .80, .52, (.125, .105), (.25, .225), .75, 'tunicIn') for a in (-128, -58, 58, 128)]
    brooch(M, (0, 1.045, .134), .02, 'gG', 'chest'); [swag(M, s * 12, s * 70, .775, .045, .046, r=.0052, n=13, drop=('gG', .011)) for s in (-1, 1)]; strap_leg(M, -1, (.5,), .076, 'ptie'); [M.ball((s * .088, .43, .068), .016, 'gG', 'shin' + LR(s), m=10, n=7, glow=True) for s in (-1, 1)]
def gald_(M):
    gold = 0xd8a94e; k0 = len(M.parts)
    # 獅子のたてがみのような、後ろへ流れる大きな房
    for j, (n, t1, L, w, up) in enumerate(((8, 84, .20, .09, (0, -.35, -.35)), (6, 56, .21, .095, (0, .1, -.6)), (4, 30, .19, .09, (0, .45, -.7)))): [spike(M, a, t1 - 40, t1, w, L, (math.sin(math.radians(a)) * .5, up[1], up[2]), nx(i + j), l1=1.24, out=.55, prof=TIP, sq=1.35, n=20, sph=.55) for i, a in enumerate(np.linspace(78 + j * 8, 282 - j * 8, n))]
    rise(M, k0, .03, .03); [braid(M, [(s * .05, CHIN - .035, .135), (s * .056, CHIN - .10, .155), (s * .05, CHIN - .15, .16)], .02, 'head', 4) for s in (-1, 1)]
    pipe(M, 'plate', 'bottom', .010); pipe(M, 'plate', 'top', .010); [pipe(M, 'fauld', 'bottom', .008, which=w) for w in range(3)]; pipe(M, 'cape', 'bottom', .010); pipe(M, 'tab', 'bottom', .008); pipe(M, 'tab', 'left', .007); pipe(M, 'tab', 'right', .007); [pipe(M, 'vam', side, .008, which=w) for w in range(4) for side in ('top', 'bottom')]
    # 胸の獅子の金の飾りと、腰の装甲
    c = V(0, .985, .185); brooch(M, c, .034, 'gR', 'chest', pet=8); [M.tube([c + V(s * .035, .012, -.004), c + V(s * .10, .035, -.012), c + V(s * .165, .012, -.045)], [.012, .017, .002], 'gold', 'chest', m=7, n=10, flat=.5, side=(0, 1, 0)) for s in (-1, 1)]; [M.tube([c + V(s * .03, -.02, -.002), c + V(s * .085, -.035, -.008), c + V(s * .125, -.075, -.03)], [.010, .013, .002], 'gold', 'chest', m=7, n=9, flat=.5, side=(0, 1, 0)) for s in (-1, 1)]
    metal(M, 'pan', 0x8f9bb2, 96, 128, None, lambda p: (p.star(.5, .4, .15, gold, 8, .5), p.oval(.5, .4, .06, .045, 0xff7a3a), p.poly([(.5, .6), (.62, .7), (.5, .84), (.38, .7)], gold))); M.gloss['pan'] = .8; [panel(M, 'pan', a, .07, .79, .5, (.165, .145), (.225, .22), .4, 'gamb') for a in (-128, -66, 66, 128)]
    swag(M, -52, 52, .80, .07, .085, False, r=.008, n=19)
def riese_(M):
    k0 = len(M.parts); teal, orange = 0x2f9f80, 0xf08a3c; gemtex(M, 'gO', 0xffa040)
    # 外へはねるすそと、左の長い三つ編み、頭頂のくせ毛
    for i, (a, t1, L, w) in enumerate(((74, 104, .15, .066), (98, 108, .16, .07), (124, 108, .15, .07), (152, 108, .14, .07), (180, 108, .13, .07), (208, 108, .14, .07), (236, 108, .15, .07), (262, 108, .16, .07), (286, 104, .15, .066))): x, z = math.sin(math.radians(a)), math.cos(math.radians(a)); q = S(a, t1 - 6, 1.37); w *= 1.45; tress(M, [S(a, -6, 1.19), S(a, 14, 1.23), S(a, 40, 1.30), S(a, 72, 1.37), q, q + V(x * .012, -.07, z * .012), q + V(x * .075, -.13, z * .06), q + V(x * .16, -.115, z * .10)], w, i, prof=TIP)
    q = S(-76, 96, 1.26); braid(M, [q, q + V(-.012, -.13, .045), q + V(.012, -.27, .085), q + V(.03, -.4, .1)], .042, 'head', 9); brooch(M, q + V(-.012, .01, .03), .02, 'gO', 'head', (-.8, 0, .6))
    spike(M, 10, 0, 16, .034, .2, (.4, .8, .3), 'hair', da=40, l1=1.2, prof=TIP); rise(M, k0, .025, .03)
    frilltex(M, 0xf6f7f0, orange); pipe(M, 'sk', 'bottom', .0075); frill(M, 'under', .03, k=24); pipe(M, 'vest', 'top', .007); [pipe(M, 'slv', 'bottom', .007, which=w) for w in (0, 1)]
    pantex(M, 'pan', 0xf6f7f0, lambda p: (p.rect(.12, 0, .2, 1, teal), p.rect(.8, 0, .88, 1, teal), p.poly([(.5, .22), (.62, .38), (.5, .56), (.38, .38)], orange), p.poly([(.5, .28), (.57, .38), (.5, .49), (.43, .38)], 0xffe0a0))); [panel(M, 'pan', a, .05, .795, .48, (.128, .108), (.265, .245), .35, 'skIn') for a in (-140, -62, 62, 140)]
    brooch(M, (0, 1.032, .134), .022, 'gG', 'chest'); [chain(M, [(s * .012, 1.02, .134), (s * .06, .985, .142), (s * .10, 1.03, .118)], 'chest', .005, 10) for s in (-1, 1)]; swag(M, 10, 72, .77, .05, .046, r=.0055, n=14, drop=('gO', .012)); strap_leg(M, -1, (.49, .465), .075, 'strap'); brooch(M, (-.10, .478, .07), .013, 'gO', 'legL', pet=0)
    for s in (-1, 1): crossing(M, s, .29, .13, .062, 'gold', 'shin', 1); brooch(M, (s * .088, .365, .078), .017, 'gO', 'shin' + LR(s), pet=4)
    plain(M, 'fea', 0xffffff, bot=0xffc890); [plumes(M, (s * .17, 1.09, -.02), [(s * .09, .05, -.03), (s * .115, .01, -.05), (s * .11, -.035, -.06)], 'arm' + LR(s), 'fea') for s in (-1, 1)]
def toto_(M):
    k0 = len(M.parts); sand = 0xdcc692; gemtex(M, 'gR2', 0xff6a4a)
    for i, (s, a, t1, L, w) in enumerate(((-1, 58, 92, .12, .05), (1, 58, 92, .12, .05), (-1, 70, 104, .13, .05), (1, 70, 104, .13, .05))): q = S(s * a, t1, 1.14); tress(M, [S(s * a * .9, 62, 1.08), q, q + V(s * .035, -.05, .03), q + V(s * .10, -.055 - .03 * (i > 1), .035)], w, i, prof=TIP)
    pipe(M, 'vest', 'left', .007); pipe(M, 'vest', 'right', .007); pipe(M, 'cape', 'bottom', .008, 'hoodr'); pipe(M, 'cape', 'left', .006, 'hoodr'); pipe(M, 'cape', 'right', .006, 'hoodr')
    pantex(M, 'pan', 0x2f7a5a, lambda p: (p.star(.5, .4, .15, sand, 4, .35), p.line([(.5, .6), (.5, .85)], sand, .02))); [panel(M, 'pan', a, .045, .78, .56, (.142, .122), (.205, .19), .4, 'hoodIn') for a in (-108, -66, 66, 108)]
    # 前髪の羽根、胸の革帯、宝の飾り
    plain(M, 'fea', 0xff6a4a, bot=0xffd070); plain(M, 'fea2', 0xf6f0dc, bot=0x7fd0a0); c = S(64, 46, 1.28); [plumes(M, c, [d], 'head', t, .022) for d, t in (((.10, .10, -.05), 'fea'), ((.13, .04, -.06), 'fea2'), ((.05, .13, -.05), 'fea2'))]; brooch(M, c, .018, 'gG', 'head', (.7, .3, .6), 0)
    pts = []
    for q in np.linspace(0, 1, 13): yy = lerp(1.05, .82, q); a = math.radians(lerp(-36, 44, q)); rx, rz, oz = trow(M, yy, False, .03); pts.append(V(math.sin(a) * rx, yy, oz + math.cos(a) * rz))
    M.tube(pts, .016, 'belt', spine, m=8, n=24, flat=.35, side=(.7, .7, 0), sq=3); [M.tube([q + V(0, .016, .008), q + V(0, -.02, .012)], [.008, .009], 'gold' if i % 2 else 'fea', 'chest', m=6, n=3) for i, q in enumerate(pts[3:11])]
    brooch(M, (0, 1.035, .134), .019, 'gG', 'chest'); swag(M, -60, 4, .765, .05, .05, False, r=.006, n=13, drop=('gR2', .012)); strap_leg(M, 1, (.5, .47), .083, 'belt'); M.tube([(.155, .53, .03), (.165, .43, .035)], [.017, .012], 'leather', 'legR', m=8, n=4, flat=.6); M.tube([(.153, .56, .03), (.155, .53, .03)], .012, 'gold', 'legR', m=8, n=2)
    [crossing(M, s, .23, .11, .062, 'hoodr', 'shin', 1) for s in (-1, 1)]
def igna_(M):
    k0 = len(M.parts); gold, orange = 0xffc84a, 0xff8a3c
    for s in (-1, 1):
        T = V(s * .188, 1.5, -.06); tb = lambda p, s=s: ('~tw1' + LR(s), '~tw2' + LR(s), smooth(1.36, 1.12, p[1]))
        for i in range(6): f = i / 5; a = 1.2 + i * 1.1; x, z = math.sin(a) * .055, math.cos(a) * .07; tress(M, [T, T + V(s * .11 + x * .4, .085, z * .6), T + V(s * .235 + x, -.04, z), T + V(s * .27 + x, -.24, z), T + V(s * .20 + x, -.42 + .06 * f, z), T + V(s * .27 + x * 1.5, -.55 + .1 * f, z * 1.2), T + V(s * .37 + x * 1.5, -.55 + .16 * f, z * 1.3)], .072, i, tb, n=26, c=T + V(s * .17, -.2, 0))
        q = S(s * 70, 88, 1.2); tress(M, [S(s * 58, 40, 1.12), q, q + V(s * .035, -.07, .02), q + V(s * .10, -.085, .02)], .046, s > 0, prof=TIP); ribbon(M, T + V(s * .03, .02, .02), .13, 'bowr', 'head', 1.2, rot=-s * .3)
    cloth(M, 'bowr', 0xd23a3a, 48, 64, 3, lambda p: p.trim(.78, .16, gold)); spike(M, -8, 0, 20, .036, .2, (-.4, .8, .3), 'hair', da=-30, l1=1.18, prof=TIP); rise(M, k0, .02, .025)
    frilltex(M, 0xfff0cc, orange); pipe(M, 'sk', 'bottom', .0075); pipe(M, 'sk', 'left', .006); pipe(M, 'sk', 'right', .006); frill(M, 'fril', .03, k=24); [pipe(M, 'slv', 'bottom', .0075, which=w) for w in (0, 1)]; [pipe(M, 'top2', 'bottom', .0065, which=w) for w in (0, 1)]; pipe(M, 'obi', 'top', .007, which=0) if False else 0
    pantex(M, 'pan', 0xc83a3a, lambda p: (p.star(.5, .34, .14, gold, 8, .4), [p.poly([(.5, .5), (.66, .68) + (.5, .92), (.34, .68) + (.5, .5)], c_) for c_ in (gold,)], p.poly([(.5, .58), (.6, .7) + (.5, .85), (.4, .7) + (.5, .58)], orange))); [panel(M, 'pan', a, .05, .81, .47, (.125, .106), (.26, .235), .4, 'slvIn') for a in (-146, -64, 64, 146)]
    brooch(M, (0, .855, .128), .026, 'gR', 'chest', pet=8); band(M, .855, .014, 'petal2', True, .03); [swag(M, s * 10, s * 72, .80, .05, .048, r=.0055, n=14, drop=('gR', .012)) for s in (-1, 1)]; brooch(M, (0, 1.02, .132), .016, 'gR', 'chest', pet=0)
    metal(M, 'spl', 0xffc84a, 96, 48, 0xc83a3a); M.gloss['spl'] = .9; dome(M, 1, 'spl', (.078, .062, .08), (.15, 1.055, 0), 20); dome(M, 1, 'spl', (.068, .054, .07), (.166, 1.01, 0), 26, (.2, .58)); strap_leg(M, 1, (.49, .465), .076, 'bowr'); [crossing(M, s, .3, .15, .066, 'petal2', 'shin', 1) for s in (-1, 1)]
def nox_(M):
    k0 = len(M.parts); gold = 0xf5d66e; violet = 0x8f7fd0
    for i, (s, a, L, dx) in enumerate(((-1, 72, .20, .05), (1, 72, .2, .05), (-1, 90, .22, .09), (1, 90, .22, .09), (-1, 112, .2, .1), (1, 112, .2, .1))): q = S(s * a, 98, 1.18); o = V(math.sin(math.radians(s * a)), 0, math.cos(math.radians(a))); tress(M, [S(s * a, 62, 1.1), q, q + V(s * .008, -L * .5, .01), q + o * dx * .6 + V(0, -L * .85, .01), q + o * dx * 1.5 + V(0, -L * .92, .01)], .058, i, prof=TIP)
    q = S(66, 98, 1.2); braid(M, [q, q + V(.012, -.12, .05), q + V(-.01, -.25, .085), q + V(-.035, -.36, .095)], .036, 'head', 8); rise(M, k0, 0, 0)
    pipe(M, 'brim', 'bottom', .010); pipe(M, 'skrt', 'bottom', .010); pipe(M, 'skrt', 'left', .008); pipe(M, 'skrt', 'right', .008); pipe(M, 'shoul', 'bottom', .008); pipe(M, 'shoul', 'left', .007); pipe(M, 'shoul', 'right', .007); pipe(M, 'cape', 'bottom', .009); [pipe(M, 'slv', 'bottom', .008, which=w) for w in (0, 1)]; pipe(M, 'front', 'bottom', .007)
    # 帽子の大きな星と羽根、鎖
    c = V(0, 1.55, .215); brooch(M, c, .03, 'gV', 'head', (0, .12, 1), 8); chain(M, [c + V(.03, .0, 0), c + V(.10, -.045, -.03), c + V(.175, -.01, -.10)], 'head', .0065, 13); chain(M, [c + V(-.03, .0, 0), c + V(-.10, -.045, -.03), c + V(-.175, -.01, -.10)], 'head', .0065, 13); plain(M, 'fea', 0xf4f0ff, bot=0x8f7fd0); plumes(M, (.17, 1.56, .10), [(.13, .13, -.10), (.17, .06, -.12), (.07, .18, -.09)], 'head', 'fea', .032)
    pantex(M, 'pan', 0x4a3f8c, lambda p: (p.oval(.5, .34, .2, .13, gold), p.oval(.58, .31, .17, .11, 0x4a3f8c), p.star(.5, .62, .08, gold, 4, .35), p.star(.5, .78, .05, 0xffffff, 4, .35))); [panel(M, 'pan', a, .055, .80, .34, (.142, .12), (.265, .25), .3, 'hatIn') for a in (-140, -62, 62, 140)]
    [swag(M, s * 10, s * 78, .795, .07, .06, False, r=.006, n=17, drop=('gV', .014)) for s in (-1, 1)]; brooch(M, (0, .8, .135), .023, 'gY', 'hips', pet=4)
def valerie_(M):
    k0 = len(M.parts); gold, crim = 0xe0a844, 0xc8283c
    hb = lambda p: ('head', '~hair1', smooth(1.3, 1.1, p[1])) if p[1] > 1.05 else ('~hair1', '~hair2', smooth(1.02, .82, p[1]))
    # 大きく波うち、先が外へはねる髪
    for i, (a, L, dx) in enumerate(((82, .62, .16), (104, .74, .2), (128, .8, .16), (154, .86, .1), (180, .90, .08), (206, .86, .1), (232, .8, .16), (256, .74, .2), (278, .62, .16))):
        x, z = math.sin(math.radians(a)), math.cos(math.radians(a)); q = S(a, 84, 1.36); o = V(x, 0, z * .6 - .3); tress(M, [S(a, 22, 1.16), S(a, 54, 1.31), q, q + o * .09 + V(0, -L * .28, 0), q + o * .08 + V(0, -L * .52, 0), q + o * .10 + V(0, -L * .76, 0), q + o * (dx + .04) + V(0, -L * .88, 0), q + o * (dx + .15) + V(0, -L * .86, 0)], .135, i, hb, n=28, prof=[.35, .85, 1, 1, .95, .8, .6, .35, 0])
    for i, s in enumerate((-1, 1)): q = S(s * 34, 44, 1.3); tress(M, [S(s * 8, 26, 1.2), q, S(s * 62, 66, 1.32), S(s * 72, 90, 1.32) + V(s * .03, 0, .02), S(s * 72, 90, 1.32) + V(s * .1, -.05, .03)], .066, i, prof=TIP)
    rise(M, k0, .035, .04)
    pipe(M, 'coat', 'bottom', .009); pipe(M, 'coat', 'left', .008); pipe(M, 'coat', 'right', .008); pipe(M, 'brst', 'bottom', .009); pipe(M, 'brst', 'top', .009); pipe(M, 'cape', 'bottom', .010); pipe(M, 'cape', 'left', .008); pipe(M, 'cape', 'right', .008); pipe(M, 'sash', 'bottom', .008); pipe(M, 'sash', 'left', .006); pipe(M, 'sash', 'right', .006); [pipe(M, 'grv', side, .0075, which=w) for w in range(4) for side in ('top', 'bottom')]; [pipe(M, 'fld', 'bottom', .008, which=w) for w in (0, 2, 4, 6)]
    c = V(0, .99, .158); brooch(M, c, .028, 'gR', 'chest', pet=4, rot=.785); [M.tube([c + V(s * .03, .01, 0), c + V(s * .075, .045, -.012), c + V(s * .125, .035, -.045)], [.010, .014, .001], 'gold', 'chest', m=7, n=10, flat=.5, side=(0, 1, 0)) for s in (-1, 1)]; [M.tube([c + V(s * .02, -.025, 0), c + V(s * .055, -.05, -.004), c + V(s * .10, -.055, -.02)], [.008, .011, .001], 'gold', 'chest', m=7, n=9, flat=.5, side=(0, 1, 0)) for s in (-1, 1)]
    metal(M, 'pan', 0x55384a, 80, 128, None, lambda p: (p.star(.5, .3, .13, gold, 8, .5), p.poly([(.5, .45), (.62, .6), (.5, .8), (.38, .6)], gold), p.poly([(.5, .52), (.57, .6), (.5, .72), (.43, .6)], crim))); M.gloss['pan'] = .8; [panel(M, 'pan', a, .056, .80, .46, (.145, .125), (.235, .225), .45, 'coatIn') for a in (-118, -58, 58, 118)]
    [swag(M, s * 12, s * 60, .785, .05, .062, r=.0065, n=13) for s in (-1, 1)]
    for s in (-1, 1): brooch(M, (s * .19, 1.075, .072), .02, 'gR', 'arm' + LR(s), (s * .5, .2, 1), 4); M.tube([(s * .215, 1.08, -.02), (s * .285, 1.10, -.04), (s * .34, 1.17, -.07)], [.024, .018, .001], 'gold', 'arm' + LR(s), m=8, n=9); brooch(M, (s * .092, .395, .076), .015, 'gR', 'shin' + LR(s), pet=4)
def celes_(M):
    k0 = len(M.parts); navy, ice = 0x2f4fa0, 0x8fd8ff
    # 肩の前へ流す、ゆるく巻いた長い髪
    for i, (w, dx, L) in enumerate(((.066, 0, .62), (.06, .05, .56), (.052, .025, .5))): q = S(82, 88, 1.18); tress(M, [S(66, 40, 1.12), q, q + V(.045 + dx, -.13, .03), q + V(.02 + dx, -.27, .085), q + V(.055 + dx, -L * .7, .075), q + V(.01 + dx, -L * .9, .095), q + V(.05 + dx, -L, .08)], w, i, n=26)
    for i, s in enumerate((-1, 1)): q = S(s * 76, 86, 1.2); tress(M, [S(s * 52, 36, 1.14), q, q + V(s * .03, -.07, .015), q + V(s * .095, -.10, .01)], .05, i, prof=TIP)
    pb = lambda p: ('head', '~pony1', smooth(1.55, 1.42, p[1])) if p[1] > 1.38 else (('~pony1', '~pony2', smooth(1.34, 1.1, p[1])) if p[1] > 1.06 else ('~pony2', '~pony3', smooth(1.0, .8, p[1])))
    for i, (x, y, z) in enumerate(((-.10, .62, -.38), (.10, .58, -.38), (-.17, .78, -.35), (.17, .74, -.35), (-.23, .94, -.33), (.23, .90, -.33))): tress(M, [(0, 1.55, -.2), (x * .7, 1.62, -.30), (x * 1.25, 1.44, z - .05), (x * 1.35, 1.20, z - .04), (x * 1.05, (1.2 + y) / 2, z), (x * 1.3, y + .05, z), (x * 1.8, y + .02, z + .02)], .105, i, pb, n=26, c=(0, 1.2, -.34))
    rise(M, k0, .02, .025)
    frilltex(M, 0xffffff, 0x8fd8ff); pipe(M, 'sk', 'bottom', .0075); frill(M, 'fril', .03, k=26); pipe(M, 'cape', 'bottom', .009); pipe(M, 'cape', 'left', .007); pipe(M, 'cape', 'right', .007)
    # 上着の長いすそ
    cloth(M, 'ctail', navy, 224, 160, 8, lambda p: (p.trim(.9, .1, 0xf6f9ff), p.rect(0, .87, 1, .885, GOLD), [p.star(x, .62, .09, ice, 6, .3) for x in (.2, .4, .6, .8)])); skirt(M, 'ctail', .805, .33, (.118, .1), (.27, .26), 8, .05, 'capeIn', arc=(180 + 58, 540 - 58), hem=lambda d: -.06 * (1 - abs(((d % 360) - 180) / 180)), n=12, m=48); [pipe(M, 'ctail', side, .008) for side in ('bottom', 'left', 'right')]
    pantex(M, 'pan', 0xf6f9ff, lambda p: (p.star(.5, .34, .15, 0x4f8fe0, 6, .3), p.poly([(.5, .5), (.6, .64), (.5, .8), (.4, .64)], ice))); [panel(M, 'pan', a, .044, .80, .52, (.126, .106), (.262, .24), .5, 'capeIn') for a in (-58, 58)]
    brooch(M, (0, 1.045, .124), .019, 'gB', 'chest', pet=6); brooch(M, (0, .8, .128), .023, 'gB', 'hips', pet=4); [swag(M, s * 10, s * 64, .785, .05, .046, r=.0055, n=13, drop=('gB', .012)) for s in (-1, 1)]
    [pipe(M, 'slv', 'bottom', .007, which=w) for w in (0, 1)]; [crossing(M, s, .42, .2, .068, 'gold', 'shin', 1) for s in (-1, 1)]
def luxia_(M):
    k0 = len(M.parts); gold, pink, white = 0xe8b64c, 0xff8fae, 0xfdfcf8
    for i, s in enumerate((-1, 1)):
        q = S(s * 74, 88, 1.2); tress(M, [S(s * 54, 38, 1.14), q, q + V(s * .035, -.08, .02), q + V(s * .11, -.095, .015)], .052, i, prof=TIP)
        T = V(s * .19, 1.47, -.07); tb = lambda p, s=s: ('~tw1' + LR(s), '~tw2' + LR(s), smooth(1.32, 1.1, p[1])) if p[1] > 1.02 else ('~tw2' + LR(s), '~tw3' + LR(s), smooth(1.0, .8, p[1]))
        for j in range(4): a = .6 + j * 1.3; x, z = math.sin(a) * .06, math.cos(a) * .08; tress(M, [T, T + V(s * .13 + x * .4, .09, z * .6), T + V(s * .25 + x, -.06, z), T + V(s * .24 + x, -.28, z), T + V(s * .17 + x, -.48, z), T + V(s * .25 + x, -.64 + .05 * j, z), T + V(s * .35 + x, -.63 + .05 * j, z)], .076, j, tb, n=26, c=T + V(s * .15, -.25, 0))
        c = at_(s * 70, 58, 1.27); plumes(M, c, [(s * .09, .17, -.06), (s * .135, .125, -.08), (s * .155, .07, -.09), (s * .15, .02, -.09)], 'head', 'feath', .034); brooch(M, c + V(0, 0, .012), .02, 'gP', 'head', (s * .7, .2, .7), 0)
    rise(M, k0, .02, .025)
    frilltex(M, 0xffffff, pink); pipe(M, 'sk', 'bottom', .008); pipe(M, 'sk', 'left', .007); pipe(M, 'sk', 'right', .007); frill(M, 'sk0', .034, k=26); pipe(M, 'brst', 'top', .008); pipe(M, 'brst', 'bottom', .008); [pipe(M, 'puff', 'bottom', .007, which=w) for w in (0, 1)]; pipe(M, 'cape', 'bottom', .009); [pipe(M, 'vam', side, .007, which=w) for w in range(4) for side in ('top', 'bottom')]
    pantex(M, 'pan', pink, lambda p: (p.star(.5, .32, .14, 0xfff0b0, 4, .35), p.poly([(.5, .48), (.62, .62), (.5, .8), (.38, .62)], gold), p.poly([(.5, .54), (.57, .62), (.5, .73), (.43, .62)], 0xffffff))); [panel(M, 'pan', a, .046, .80, .47, (.126, .106), (.285, .265), .45, 'skIn') for a in (-146, -60, 60, 146)]
    brooch(M, (0, 1.045, .122), .022, 'gP', 'chest', pet=8); brooch(M, (0, .80, .13), .025, 'gP', 'hips', pet=4); [swag(M, s * 12, s * 70, .785, .055, .05, r=.006, n=14, drop=('gP', .013)) for s in (-1, 1)]; [brooch(M, (s * .19, 1.08, .066), .015, 'gP', 'arm' + LR(s), (s * .5, .2, 1), 4) for s in (-1, 1)]
def shion_(M):
    k0 = len(M.parts); violet, silver = 0x8a4fc8, 0xd9d3f5
    # するどく流れる横髪と、背中でなびく長い髪
    for i, (s, a, t1, L) in enumerate(((-1, 66, 88, .15), (1, 66, 88, .15), (-1, 88, 100, .15), (1, 88, 100, .15))): spike(M, s * a * .8, 40, t1, .062, L, (s * .55, -.05, -.1), nx(i), da=s * a * .2, l1=1.2, out=.65, prof=TIP, sq=1.35, n=20, sph=.55)
    for i, (x, y) in enumerate(((0, .60), (-.07, .68), (.07, .66), (-.13, .8), (.13, .78))): tress(M, [S(180, 70, 1.12), (x * .4, 1.24, -.27), (x * .8, 1.08, -.30), (x * 1.1, .92, -.33), (x * 1.0, y + .1, -.38), (x * 1.8, y, -.42)], .062, i, 'head' if False else (lambda p: ('head', '~scarf2', .85 * smooth(1.2, .9, p[1]))), n=24, c=(0, 1.1, -.1), prof=TIP)
    M.tube([(0, 1.235, -.262), (0, 1.195, -.275)], [.05, .05], 'steel', 'head', m=12, n=3); rise(M, k0, .035, .04)
    for n, sd, r in (('tail', 'bottom', .009), ('tail', 'left', .008), ('tail', 'right', .008), ('coat', 'left', .007), ('coat', 'right', .007)): pipe(M, n, sd, r, 'steel')
    # 片方だけの肩マントと、交差する銀のベルト
    cloth(M, 'hcape', 0x2c2745, 160, 160, 7, lambda p: (p.trim(.9, .1, violet), p.trim(.86, .03, silver), p.oval(.5, .45, .14, .15, silver), p.oval(.56, .42, .12, .13, 0x2c2745), p.star(.6, .45, .05, violet, 4, .35))); th = np.linspace(-20, 200, 22); H = []
    for t in np.linspace(0, 1, 11): H.append([(-(.10 + math.sin(math.radians(max(0, min(180, a)))) * (.10 + .09 * t)) - .012 * t * math.cos(a * .12), 1.10 - .055 * math.sin(math.radians(max(0, min(180, a)))) * (1 if t > 0 else .4) - .40 * t - .05 * t * math.cos(a * .1), math.cos(math.radians(max(0, min(180, a)))) * (.075 + .09 * t) - .01) for a in th])
    ab = lambda p: ('chest', 'armL', .55 * smooth(-.1, -.2, p[0])); M.sheet(np.array(H)[:, ::-1], 'hcape', ab, 'tailIn', thick=.008); [pipe(M, 'hcape', sd, .008, 'steel') for sd in ('bottom', 'left', 'right')]
    plain(M, 'dark2', 0x1f1b33)
    for d in (-1, 1):
        pts = []
        for q in np.linspace(0, 1, 13): yy = lerp(1.045, .83, q); a = math.radians(d * lerp(-34, 40, q)); rx, rz, oz = trow(M, yy, False, .03); pts.append(V(math.sin(a) * rx, yy, oz + math.cos(a) * rz))
        M.tube(pts, .013, 'belt', spine, m=8, n=22, flat=.35, side=(.7 * d, .7, 0), sq=3); [M.ball(q + V(0, 0, .006), .0055, 'steel', 'chest', m=6, n=5) for q in pts[2:11:2]]
    brooch(M, (0, .945, .148), .022, 'gV', 'chest', pet=4, metal_='steel', rot=.785); brooch(M, (0, .8, .132), .02, 'gV', 'hips', pet=4, metal_='steel')
    pantex(M, 'pan', 0x3a2f66, lambda p: (p.star(.5, .35, .14, violet, 4, .35), p.line([(.5, .55), (.5, .85)], silver, .02)))
    n0 = len(M.parts); [panel(M, 'pan', a, .045, .79, .48, (.138, .118), (.225, .215), .5, 'tailIn') for a in (-64, 64)]
    for q in M.parts[n0:]: q.rect = 'steel' if q.rect == 'gold' else q.rect
    swag(M, -62, -6, .775, .055, .052, False, r=.006, n=14, tex='steel', drop=('gV', .012)); strap_leg(M, 1, (.55, .515), .08, 'belt'); strap_leg(M, -1, (.52,), .08, 'belt')
def at_(a, t, l): return S(a, t, l) + V(0, .02, 0)
FINISH = {k[:-1]: v for k, v in list(globals().items()) if k.endswith('_') and callable(v) and not k.startswith('_') and k != 'at_'}
