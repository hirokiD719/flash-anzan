"""作り込み版の顔・髪の部品と、アレン。ほかの3人は party.py。"""
from heroes import *

def stroke(p, pts, w, c, a=1.):
    """太さの変わる筆の線。w=点ごとの太さ（顔の座標）。"""
    asp = p.h / p.w; C = curve([(x / asp, y, k) for (x, y), k in zip(pts, w)], 40); T = norm(np.gradient(C[:, :2], axis=0)); N = np.stack([-T[:, 1], T[:, 0]], 1); L = C[:, :2] + N * C[:, 2:] / 2 / FS; R = C[:, :2] - N * C[:, 2:] / 2 / FS
    p.poly([(x * asp, y) for x, y in np.vstack([L, R[::-1]])], c, a)
def blob(pts): C = curve(list(pts) + [pts[0]], 60); return [tuple(q) for q in C]

# 目の形（目の幅・高さを1とした座標。x は目じり側が +）: 上まぶた5点、目じりの角、下まぶた4点（目じり側から）、まつげの先
EYES = dict(
    std=(((-1., -.16), (-.66, .52), (-.1, .84), (.5, .82), (.92, .46)), (1.10, .16), ((.84, -.58), (.36, -.90), (-.22, -.94), (-.76, -.66)), (1.24, .26)),
    droop=(((-1., .02), (-.66, .64), (-.1, .90), (.48, .80), (.90, .34)), (1.08, -.08), ((.86, -.70), (.38, -.98), (-.22, -.96), (-.76, -.60)), (1.26, -.10)),
    round=(((-1., -.10), (-.68, .62), (-.1, .98), (.5, .94), (.90, .52)), (1.04, .14), ((.84, -.62), (.38, -.98), (-.22, -1.02), (-.76, -.70)), (1.18, .24)),
    cat=(((-1., -.28), (-.66, .42), (-.1, .82), (.5, .92), (.94, .66)), (1.14, .42), ((.86, -.44), (.36, -.88), (-.22, -.94), (-.76, -.72)), (1.30, .60)),
    sharp=(((-1.02, -.22), (-.66, .24), (-.1, .56), (.5, .68), (.96, .54)), (1.18, .36), ((.86, -.44), (.36, -.76), (-.22, -.82), (-.78, -.60)), (1.36, .50)),
    half=(((-1., -.04), (-.66, .34), (-.1, .52), (.5, .50), (.92, .26)), (1.10, .04), ((.84, -.58), (.36, -.88), (-.22, -.92), (-.76, -.62)), (1.26, .08)),
    stern=(((-1., -.10), (-.66, .30), (-.1, .48), (.5, .48), (.92, .30)), (1.10, .12), ((.80, -.44), (.36, -.68), (-.22, -.72), (-.74, -.50)), (1.22, .16)))
def face2(M, skin, eye, eye2, hair, blush=.4, fem=False, tilt=0., ew=1., eh=1., brow_=(0., 0., 1.), mouth='smile', extra=None, ears='round', bangs=True, jaw=1., ink=None, shape='std', iris='std', lash=1., cx=.087, lipc=None):
    """表情つきの顔。目・眉・口を絵で描き、表情は顔の上に重ねる小さな面で切りかえる。
    tilt=目じりの上がり, ew/eh=目の幅と高さ, brow_=(高さ, 傾き, 太さ), extra=肌に描き足すもの（傷・そばかす・ひげ）, jaw=あごの広さ,
    shape=目の形（EYES）, iris=ひとみの模様, lash=まつげの太さ, cx=目の間隔, lipc=口紅。brow_ の4・5番目は長さと反り。"""
    M.skin = skin; ink = ink or mix(dark(hair, .3), 0x1c1018, .5); sh = mix(skin, 0xe07a62, .42); CX, CY, W, H = cx, .145, (.0452 if fem else .0462) * ew, (.0440 if fem else .0405) * eh
    Q = lambda s: (lambda x, y: E(s * (CX + x * W), CY + (y + x * (.05 + tilt * .7)) * H))
    def base(p):
        p.fill(skin); p.grad([(0, sh, .0), (.82, sh, 0), (1, sh, .3)])
        # 前髪が落とす影
        if bangs: z = [(-.2, .44)]; [z.append((x, y)) for x, y in ((-.2, .215), (-.165, .245), (-.13, .208), (-.095, .248), (-.05, .212), (-.012, .258), (.03, .214), (.07, .248), (.105, .21), (.14, .246), (.175, .206), (.2, .22))]; z.append((.2, .44)); p.poly([E(q[0], q[1] - .014) for q in z], sh, .62, .004)
        for s in (-1, 1): p.oval(*E(s * .122, .092), .056, .024, 0xff7a68, blush * .75, .02); [p.line([E(s * (.114 + k * .010), .0945), E(s * (.110 + k * .010), .0875)], 0xf08a78, .0024, blush) for k in range(3) if blush >= .5]
        p.oval(*E(.0025, .0915), .0095, .0065, sh, .95, .0015)
        if extra: extra(p)
    def eye_(p, s, look=0.):
        q = Q(s); U, K, D, T = EYES[shape]; up = [y for _, y in U]; top = curve(list(U) + [K], 40); low = curve([K] + list(D) + [U[0]], 40); white = [q(*z) for z in np.vstack([top, low[1:-1]])]
        p.poly(white, 0xfffdfb); c = p.c; c.save(); c.clipPath(p.path(white), doAntiAlias=True)
        # ひとみ: たて長の丸。色は鮮やかに、上だけ暗く、下へ明るく。縁は黒くせず、同じ色の濃いところで締める
        iy = {'half': -.18, 'stern': -.12, 'sharp': -.10}.get(shape, -.04); ox, oy = q(-.05 if fem else -.08, iy); rx, ry = (.0346 if fem else .0320) * (1.06 if shape == 'round' else 1) / FS, {'stern': .0330, 'sharp': .0362}.get(shape, .0392) / FS
        ov = lambda k, j=None: skia.Path().addOval(skia.Rect((ox - rx * k) * p.w, (oy - ry * (j or k)) * p.h, (ox + rx * k) * p.w, (oy + ry * (j or k)) * p.h)); O = lambda x, y: (ox + rx * x, oy - ry * y); deep, br = mix(dark(eye, .42), 0x24184a, .18), light(eye2, .72)
        p.oval(ox, oy, rx, ry, mix(deep, eye, .25), 1, .0016); c.save(); c.clipPath(ov(.93, .945), doAntiAlias=True)
        p.grad([(0, deep), (.2, mix(deep, eye, .35)), (.42, light(eye, .06)), (.68, mix(eye, eye2, .85)), (1, light(eye2, .35))], box=(ox - rx, oy - ry, ox + rx, oy + ry))
        p.oval(ox, oy + ry * .60, rx * .62, ry * .30, light(eye2, .45), .8, .010); p.oval(ox, oy - ry * .02, rx * .50, ry * .50, mix(deep, eye, .45), .55, .008)
        ph = {'slit': (.15, .34), 'pin': (.19, .22), 'big': (.30, .33)}.get(iris, (.22, .27)); p.oval(ox, oy - ry * .02, rx * ph[0], ry * ph[1], mix(deep, 0x120c20, .45), 1, .002)
        if iris == 'wave': stroke(p, [O(-.7, -.46), O(-.35, -.58), O(.0, -.48), O(.35, -.58), O(.7, -.46)], [.0006, .003, .0034, .003, .0006], br, .75)
        if iris == 'ember': [p.poly([O(x - .1, -.95), O(x - .03, -.7) + O(x, h), O(x + .08, -.68) + O(x + .1, -.95)], br, .6, .003) for x, h in ((-.42, -.5), (0, -.42), (.42, -.5))]
        if iris == 'ring': p.oval(ox, oy, rx * .64, ry * .66, br, .5, .001, .003)
        if iris == 'snow': [p.line([O(math.sin(a) * .46, math.cos(a) * .46), O(math.sin(a) * .8, math.cos(a) * .8)], br, .0028, .75) for a in np.linspace(2.0, 4.28, 5)]
        c.restore()
        # まぶたが落とす影
        p.poly([q(-1.4, 1.4), q(1.4, 1.4)] + [q(x, y - .24) for x, y in top[::-4]], 0x6a5a86, .40, .005); c.restore()
        p.oval(ox - .34 * rx, oy - ry * min(.46, (up[2] - iy) * .5), rx * .23, ry * .19, 0xffffff, 1, .001); p.oval(ox + .44 * rx, oy + ry * .46, rx * .10, ry * .085, 0xffffff, .9, .001)
        if iris == 'star': p.star(ox + .42 * rx, oy + ry * .44, .013, 0xffffff, 4, .36)
        # 線: 上は太く、目じりの角で折れて、細い線が下まぶたへ回りこむ
        L = lash; stroke(p, [q(x, y + .05) for x, y in U] + [q(K[0] + .02, K[1] + .08), q(*T)], [L * k for k in (.0016, .0074, .0102, .0116, .0112, .0088, .0006)], ink)
        soft = mix(ink, sh, .30); stroke(p, [q(K[0] - .02, K[1] + .04), q((K[0] + D[0][0]) / 2 + .03, (K[1] + D[0][1]) / 2), q(*D[0]), q(*D[1]), q(D[2][0], D[2][1])], [.0044, .0036, .0036, .0028, .0005], soft)
        if fem: [stroke(p, [q(ax, ay), q(lerp(ax, bx, .55), lerp(ay, by, .4)), q(bx, by)], [w, w * .6, .0005], ink) for (ax, ay), (bx, by), w in (((.90, U[4][1] + .06), (T[0] + .10, T[1] + .30), .0074), ((.94, K[1] - .06), (T[0] + .10, T[1] - .18), .0056))]
        stroke(p, [q(x, y + .30 + .05 * i) for i, (x, y) in enumerate(U[1:])], [.0004, .0030, .0032, .0005], mix(sh, 0x9a5a50, .35))       # 二重まぶた
    def brow(p, s, dy=0., t=0., arch=.0):
        dy, t, bw = dy + brow_[0] * .6, t + brow_[1] * .8 - (.0075 if fem else .0030), brow_[2] * (.62 if fem else .74); bl, ba = (brow_ + (1., 0.))[3:5]; arch = arch + ba
        a = lambda x, y=0: E(s * (CX + .001 + (x * bl) * .043), CY + (.0660 if fem else .0600) + dy + (x + .2) * (.0072 + t) + arch * (1 - x * x) + y + .004 * (1 - x * x))
        stroke(p, [a(-1.0), a(-.72), a(.0), a(.7), a(1.12)], [bw * k for k in (.0030, .0118, .0128, .0085, .0006)], mix(dark(hair, .66), ink, .2))
    def shut(p, s, up):
        q = Q(s)
        if up: stroke(p, [q(-1.08, -.5), q(-.62, .12), q(.02, .4), q(.68, .1), q(1.18, -.52)], [.0015, .0085, .0112, .0095, .001], ink)
        else: stroke(p, [q(-1.02, -.12), q(-.55, -.72), q(.1, -.9), q(.72, -.68), q(1.22, -.08)], [.0012, .0072, .0098, .009, .0008], ink); [stroke(p, [q(x, -.8 + (x - .3) * .3), q(x + .2, -1.16 + (x - .3) * .42)], [.005, .0006], ink) for x in ((.42, .82) if fem else (.82,))]
    MO = lambda x, y: E(x * 1.22, .0635 + y); lip = 0x9c5044
    def smile(p): stroke(p, [MO(-.0215, .003), MO(-.012, -.0025), MO(.002, -.0045), MO(.014, -.0005), MO(.0235, .0075)], [.0008, .0036, .0042, .0036, .0012], lip); p.line([MO(-.005, -.0165), MO(.007, -.0165)], sh, .005, .9)
    def cat(p): stroke(p, [MO(-.025, .005), MO(-.018, -.004), MO(-.008, -.005), MO(0, .002), MO(.008, -.005), MO(.018, -.004), MO(.025, .005)], [.0008, .0036, .0038, .003, .0038, .0036, .0008], lip); p.poly([MO(-.007, -.0065), MO(.007, -.0065), MO(0, -.0135) + MO(-.007, -.0065)], 0xf08a80)
    def calm(p): stroke(p, [MO(-.024, -.001), MO(-.01, -.001), MO(.008, 0), MO(.024, .004)], [.0012, .0046, .0046, .0012], lip); p.line([MO(-.008, -.016), MO(.009, -.016)], sh, .005, .9)
    def small(p): stroke(p, [MO(-.013, .002), MO(-.006, -.0035), MO(.002, -.0042), MO(.013, .003)], [.0006, .0036, .0038, .0006], lip); p.oval(*MO(.0, -.0125), .014, .005, 0xf29a94, .45, .002)
    def open_(p):
        o = [MO(-.019, .005), MO(0, .0005) + MO(.019, .005), MO(.013, -.0165) + MO(0, -.0175), MO(-.013, -.0165) + MO(-.019, .005)]; p.poly(o, 0x8a2832); p.c.save(); p.c.clipPath(p.path(o), doAntiAlias=True); p.oval(*MO(0, -.0175), .026, .015, 0xf59a90); p.poly([MO(-.02, .008), MO(.02, .008), MO(.016, -.0015), MO(0, -.004) + MO(-.016, -.0015)], 0xffffff); p.c.restore(); stroke(p, [MO(-.0215, .0075), MO(-.017, .003), MO(0, .0005), MO(.017, .003), MO(.0215, .0075)], [.0006, .0034, .0036, .0034, .0006], lip); p.line(o, lip, .0024, .8)
    def fang(p):
        o = [MO(-.024, .008), MO(0, .001) + MO(.025, .01), MO(.016, -.0175) + MO(.002, -.0195), MO(-.014, -.0165) + MO(-.024, .008)]; p.poly(o, 0x8a2832); p.c.save(); p.c.clipPath(p.path(o), doAntiAlias=True); p.oval(*MO(.002, -.0195), .03, .017, 0xf59a90); p.c.restore(); p.poly([MO(.008, .0045), MO(.0165, .0065), MO(.0125, -.0055)], 0xffffff); p.line(o, lip, .0036)
    def smirk(p): stroke(p, [MO(-.021, -.003), MO(-.008, -.0045), MO(.008, -.002), MO(.019, .005), MO(.0265, .0115)], [.0008, .0038, .0044, .004, .0012], lip); stroke(p, [MO(.024, .0155), MO(.0295, .0115), MO(.03, .006)], [.0004, .0024, .0004], sh)
    def flat(p): stroke(p, [MO(-.016, .0), MO(-.004, -.0005), MO(.008, -.001), MO(.0165, -.003)], [.0008, .0036, .0036, .0006], lip); p.line([MO(-.005, -.013), MO(.006, -.013)], sh, .004, .8)
    def lips(p):
        if lipc: p.poly([MO(-.017, .0), MO(-.007, .0055), MO(0, .0035), MO(.007, .0055), MO(.017, .001), MO(.008, -.0105) + MO(-.008, -.0105), MO(-.017, .0)], lipc, .85, .0008); p.oval(*MO(.002, -.006), .009, .003, 0xffffff, .45, .001)
        stroke(p, [MO(-.02, .001), MO(-.007, -.0005), MO(0, -.0018), MO(.008, -.0005), MO(.0215, .005)], [.0006, .003, .0032, .003, .0008], lip)
    def shout(p):
        o = [MO(-.021, .012), MO(0, .017) + MO(.022, .012), MO(.021, -.02) + MO(.001, -.026), MO(-.019, -.022) + MO(-.021, .012)]; p.poly(o, 0x7a1f2a); p.c.save(); p.c.clipPath(p.path(o), doAntiAlias=True); p.oval(*MO(.001, -.022), .034, .024, 0xf08a80); p.poly([MO(-.024, .02), MO(.024, .02), MO(.02, .006), MO(0, .0075) + MO(-.02, .006)], 0xffffff); p.c.restore(); p.line(o, lip, .0042)
    def grin(p):
        o = [MO(-.024, .009), MO(0, .003) + MO(.024, .009), MO(.018, -.019) + MO(0, -.02), MO(-.018, -.019) + MO(-.024, .009)]; p.poly(o, 0x7a1f2a); p.c.save(); p.c.clipPath(p.path(o), doAntiAlias=True); p.oval(*MO(0, -.02), .032, .018, 0xf08a80); p.poly([MO(-.026, .013), MO(.026, .013), MO(.02, -.002), MO(0, -.005) + MO(-.02, -.002)], 0xffffff); p.c.restore(); p.line(o, lip, .0042)
    def grit(p): o = [MO(-.02, -.002), MO(-.01, .007) + MO(.012, .006), MO(.021, .001), MO(.016, -.011) + MO(0, -.0105), MO(-.015, -.0125) + MO(-.02, -.002)]; p.poly(o, 0xffffff); [p.line([MO(x, .005), MO(x, -.011)], 0xc9b0b4, .002) for x in (-.009, .001, .011)]; p.line([MO(-.019, -.003), MO(.02, -.003)], 0xb58a90, .0025); p.line(o, lip, .0048)
    M.tex('face', 512, 512, lambda p: (base(p), [(eye_(p, s), brow(p, s)) for s in (-1, 1)], dict(smile=smile, cat=cat, calm=calm, small=small, open=open_, fang=fang, smirk=smirk, flat=flat, lips=lips)[mouth](p))); M.tex('skin', 32, 64, lambda p: p.fill(skin))
    # 形: あごを少し細く、ほおと鼻すじをつける
    HD = [(.02, .010, .010, .124), (.0245, .040, .036, .102), (.036, .077, .070, .071), (.057, .122, .113, .037), (.085, .160, .150, .009), (.118, .182, .169, -.004), (.155, .191, .178, -.010), (.21, .194, .181, -.012), *HEAD[7:]]; HD = [(y, a * lerp(1, jaw, smooth(.17, .06, y)), b, c) for y, a, b, c in HD]
    yy = np.r_[.02, .0225, np.linspace(.0265, .43, 40), .4355]; rx, rz, oz = table(HD, yy[::-1]); a = np.radians(np.linspace(-100, 100, 45)); P = np.zeros((len(yy), 45, 3))
    for i, y in enumerate(yy[::-1]): P[i] = np.stack([np.sin(a) * rx[i], np.full(45, CHIN + y), oz[i] + np.cos(a) * rz[i]], 1)
    def relief(X, Y): B = lambda x, y, sx, sy: np.exp(-((X - x) / sx) ** 2 - ((Y - y) / sy) ** 2); return .0085 * B(0, .094, .009, .010) - .0045 * (B(-.088, .15, .045, .036) + B(.088, .15, .045, .036)) + .003 * B(0, .062, .026, .012) - .002 * B(0, .078, .03, .007) + .004 * (B(-.12, .095, .035, .028) + B(.12, .095, .035, .028))
    P[..., 2] += relief(P[..., 0], P[..., 1] - CHIN) * (P[..., 2] > 0); FG = .34
    k = M.grid(P, 'face', 'head', center=HC, spherical=(V(0, CHIN + .2, -.02), .62), ao=.25, glow=FG); k.uv = np.stack([np.clip(.5 + k.P[:, 0] / FS, 0, 1), np.clip((CHIN + .435 - k.P[:, 1]) / FS, 0, 1)], 1)
    from scipy.interpolate import RegularGridInterpolator
    def fz(x, y): h = np.clip(y - CHIN, .0225, .43); a_, b_, c_ = table(HD, h); return c_ + b_ * np.sqrt(np.clip(1 - (x / a_) ** 2, .02, 1)) + relief(x, y - CHIN)
    M.loft([(CHIN + y, a * .98, b * .98, c) for y, a, b, c in HD[1:10]], 'skin', 'head', m=20, arc=(-102, 102), n=10, center=HC, line=0., glow=FG); M.loft([(1.05, .056, .05, -.01), (1.08, .05, .046, -.007), (1.115, .043, .042, -.004), (CHIN + .05, .046, .048, 0)], 'skin', 'head', m=14, ao=1.3, glow=.8)
    def patch(key, bone, cx, cy, hw, hh, draw, lift=.003):
        def d(p):
            c = p.c; c.save(); k = p.w / (2 * hw / FS); x, y = E(cx, cy); c.translate(p.w / 2 - x * k, p.h / 2 - y * k); q = Pen(c, k, k); base(q); draw(q); c.restore()
        M.tex(key, int(hw * 1250), int(hh * 1250), d); u, v = np.linspace(-hw, hw, 11), np.linspace(-hh, hh, 13); G = np.array([[(cx + a, CHIN + cy - b, 0) for a in u] for b in v]); G[..., 2] = fz(G[..., 0], G[..., 1]) + lift; M.grid(G, key, bone, center=HC, spherical=(V(0, CHIN + .2, -.02), .62), line=0., ao=0., glow=FG)
    for s in (-1, 1):
        n = LR(s); patch('blink' + n, 'blink', s * .086, .17, .074, .1, lambda p, s=s: (shut(p, s, False), brow(p, s, -.004))); patch('joy' + n, 'joy', s * .086, .17, .074, .1, lambda p, s=s: (shut(p, s, True), brow(p, s, .003, -.003, .004)), .0045); patch('fierce' + n, 'fierce', s * .086, .17, .074, .1, lambda p, s=s: (eye_(p, s), brow(p, s, -.0125, .0095)))
    patch('shout', 'shout', 0, .062, .033, .033, shout); patch('grin', 'joy', 0, .062, .032, .033, grin); patch('grit', 'grit', 0, .062, .032, .033, grit)
    M.tex('ear', 64, 64, lambda p: (p.fill(skin), p.oval(.5, .5, .3, .34, sh, .75, .06), p.line([(.3, .3), (.5, .12) + (.72, .4), (.62, .72)], dark(sh, .78), .045, .7))); [M.ball((s * .183, CHIN + .15, -.034), (.012, .036, .024), 'ear', 'head', m=14, n=9, glow=.8) for s in (-1, 1)]
    if ears == 'elf': [M.tube([(s * .165, CHIN + .15, -.02), (s * .215, CHIN + .185, -.045), (s * .28, CHIN + .218, -.075), (s * .345, CHIN + .24, -.105)], [.03, .044, .03, .002], 'ear', 'head', m=10, flat=.36, side=(0, 1, 0), spherical=(HC, .3), glow=.6) for s in (-1, 1)]

def hair2(M, c, tip, key='hair', hi=None):
    """髪の塗り。根もとと房のきわは深い色、中ほどは鮮やかに、細い毛筋を重ね、ギザギザの光の輪をのせる。"""
    lit = hi or mix(c, 0xffc890, .5); deep = mix(dark(c, .52), 0x4a1840, .14)
    def draw(p, c=c, k=0):
        p.grad([(0, deep), (.14, mix(deep, c, .55)), (.34, c), (.70, mix(c, tip, .35)), (1, tip)])
        for q, r in ((0, .15), (1, .85)): p.poly([(q, 0), (r, 0), (r + (.5 - r) * .12, .5) + (.5 + (r - .5) * .5, 1), (q, 1)], deep, .42, .03)
        to = lambda x: .5 + (x - .5) * .4                                                  # 毛筋は先で一か所へ集まる
        for i in range(15): x = .12 + .76 * (i + p.r.rand() * .8) / 15; w = .004 + .007 * p.r.rand(); y0 = p.r.rand() * .35; p.poly([(x - w, y0), (x + w, y0), (x + w * .8, .6) + (to(x), 1), (x - w * .8, .6) + (x - w, y0)], deep if i % 3 else light(lit, .1), .30 if i % 3 else .32, .0025)
        # 光の輪: 上下がとがった房ごとの光
        for i in range(6): x = .2 + .12 * i; h = .055 + .05 * p.r.rand(); y = .30 + .05 * abs(i - 2.5) / 2.5 + .02 * k; p.poly([(x - .055, y), (x - .02, y - h * .5), (x, y - h), (x + .018, y - h * .4), (x + .055, y), (x + .02, y + h * .5), (x + .004, y + h * 1.35), (x - .02, y + h * .4)], light(lit, .25), .62 if k == 0 else .42, .006)
        p.poly([(.36, .56), (.5, .52) + (.62, .58), (.56, .8) + (.5, .97), (.44, .8) + (.36, .56)], lit, .30, .02)
    M.tex(key, 112, 256, draw); M.tex(key + '2', 112, 256, lambda p: draw(p, dark(c, .9), 1)); M.tex(key + 'b', 48, 96, lambda p: p.grad([(0, dark(c, .55)), (1, deep)])); M.hc = c

PR = [.42, .9, 1.0, .86, .6, .3, .0]; TIP = [.3, .85, 1.0, .88, .66, .46, .28, .12, .0]        # TIP=先の細い房
EXPR = [(n, 'head', (0, CHIN + .15, .1)) for n in ('joy', 'fierce', 'shout', 'grit')]
nx = lambda i: 'hair2' if i % 2 else 'hair'

def bang(M, a, t, w, dx, dz, i, l=1.15, drop=.055, root=14, prof=PR):
    if t > 60 and abs(a) < 66 and prof is PR: drop += dict(gald=.0, valerie=.008, shion=.004).get(M.name, .024)       # 前髪は、まゆにかかるところまで下ろす
    q = S(a, t, l); slock(M, a * .4 + dx * 200, root, a, t, w, 1.04, l, more=[q + V(dx * .45, -drop * .55, .006), q + V(dx, -drop, dz)], key=nx(i), prof=prof, sq=1.35, m=8, n=16, sph=.55)
def crown(M, k=.035, c=.045):
    """頭頂にふくらみを足す。"""
    for q in M.parts:
        if q.rect.startswith('hair'): q.P[:, 1] += k * smooth(1.42, 1.62, q.P[:, 1]) + c * np.exp(-(q.P[:, 0] ** 2 + (q.P[:, 2] + .02) ** 2) / .018) * smooth(1.42, 1.56, q.P[:, 1])

def allen(plan='1'):
    red, cream, brown, navy = 0xcf2f2a, 0xf8efe0, 0x6b3f28, 0x3d4058; gold = 0xe6ae45
    M = skeleton('allen', 1., EXPR + [('~hairB', 'head', (0, 1.36, -.19))], skirt_bones() + [('~scarf1', 'chest', (.05, 1.08, -.1)), ('~scarf2', '~scarf1', (.12, .92, -.2)), ('~scarf3', '~scarf2', (.16, .74, -.26))])
    from physique import physique, PLANS; M.res = 2; M.warp = physique(**PLANS[plan])
    basics(M, False); face2(M, 0xffe2cd, 0xd0561a, 0xffa838, 0x8c3b22, iris='ember', lash=1.08, tilt=.05, brow_=(-.008, .012, 1.35, 1.0, -.001), extra=lambda p: (p.poly([E(-.146, .1), E(-.113, .0855), E(-.1135, .0815), E(-.144, .0935)], 0xfff4ea, .95), p.line([E(-.145, .0925), E(-.114, .0805)], mix(0xffe2cd, 0xe07a62, .42), .0025, .9)))
    # ---- 髪 ----
    hair2(M, 0xa2401f, 0xe8783a); scalp(M); r = np.random.RandomState(7)
    for i, (a, t, w, dx, d) in enumerate([(-62, 92, .056, .010, .085), (-43, 84, .062, -.02, .072), (-22, 79, .062, -.026, .072), (0, 78, .056, -.012, .088), (18, 74, .058, .026, .066), (38, 80, .062, .028, .070), (60, 91, .056, -.008, .088)]): bang(M, a, t, w, dx, .0, i, 1.15 + .035 * (i % 2), d)
    for i, (a, t, w, dx) in enumerate([(-34, 56, .052, -.03), (0, 54, .05, .03), (32, 55, .052, .03)]): bang(M, a, t, w, dx, .012, i + 1, 1.23, .055, 8)      # 上の層
    for s in (-1, 1):                                                                       # 頬にかかる横髪
        for k, (a, L, w) in enumerate(((71, .150, .046), (85, .115, .05))): q = S(s * a, 96, 1.15); slock(M, s * 60, 46, s * a, 96, w, 1.08, 1.15, more=[q + V(s * .010, -L * .5, .014), q + V(-s * .016, -L, .026)], key=nx(k), prof=PR, sq=1.35)
    # うしろへ流れるはね髪。下の層ほど短く、上の層ほど大きい
    L_ = [(7, 98, 122, .085, .064, (0, -.5, -.05), 1.07), (7, 80, 106, .125, .074, (0, -.15, -.25), 1.12), (7, 56, 88, .155, .082, (0, .15, -.4), 1.16), (6, 34, 68, .17, .088, (0, .4, -.4), 1.19), (5, 14, 46, .175, .09, (0, .7, -.4), 1.2)]
    for j, (n, t0, t1, L, w, up, l1) in enumerate(L_):
        for i in range(n): a = lerp(80, 280, (i + (.5 if j % 2 else 0)) / (n - (0 if j % 2 else 1))); spike(M, a, t0, t1 + r.randint(-6, 7), w, L * (.85 + .35 * r.rand()), up, nx(i + j), '~hairB' if t1 > 100 else 'head', da=r.randint(-12, 13), l1=l1, out=.42, prof=TIP, sq=1.35, m=8, n=20, sph=.55)
    for i, (a, da, t1, L, w) in enumerate(((-72, -22, 58, .15, .072), (70, 20, 60, .16, .072), (-40, -26, 38, .14, .066), (44, 26, 36, .15, .068))): spike(M, a, 4, t1, w, L, (0, .5, -.35), nx(i), da=da, l1=1.18, out=.3, n=20, prof=TIP, sq=1.35, sph=.55)
    for i, (a, t1, L, w, o) in enumerate(((14, 20, .15, .074, 1.25), (-24, 25, .13, .066, 1.1), (186, 20, .17, .074, 1.0), (120, 24, .15, .068, .9), (242, 25, .16, .068, .9), (62, 22, .13, .062, 1.1), (-58, 20, .14, .062, 1.1))): d = S(a, 90, 1.) - HC; spike(M, a, -6, t1, w, L, (d[0] * .5 + .25, .3, d[2] * .5 - .55), nx(i), l1=1.16, out=o * .5, prof=TIP, sq=1.35, n=20, sph=.55)
    crown(M)
    # ---- 服 ----
    lace = lambda p, y0, dy, n, c, w=.014, d=.022: [p.line([(.5 + q * d, y0 + i * dy), (.5 - q * d, y0 + (i + .7) * dy)], c, w) for i in range(n) for q in (-1, 1)]
    def shirt(p): p.fill(cream); p.grad([(0, 0xe2c6ac, .55), (.12, cream, 0)]); p.folds(0xd2b096, 14, .55); p.poly([(.455, 0), (.545, 0), (.5, .42)], 0xeabf9e); p.line([(.455, 0), (.5, .42), (.545, 0)], 0xb48a68, .012); lace(p, .1, .09, 4, brown, .012, .03); [p.line([(x, .45), (x + .004, 1)], 0xd8bda2, .006, .7) for x in (.46, .54)]
    M.tex('shirt', 192, 128, shirt); torso(M, 'shirt', False, 1.09, .76, .003)
    def jk(p):
        p.grad([(0, light(red, .08)), (.5, red), (1, dark(red, .7))]); p.folds(dark(red, .48), 12, .55); lin = dark(red, .5)
        for s in (0, 1):
            f = lambda x: x if s == 0 else 1 - x; p.poly([(f(0), 0), (f(.055), 0), (f(.055), 1), (f(0), 1)], gold); p.line([(f(.013), 0), (f(.013), 1)], light(gold, .6), .008); p.line([(f(.055), 0), (f(.055), 1)], dark(gold, .45), .01); p.line([(f(.066), 0), (f(.066), 1)], lin, .006, .8)
            for k in range(7): y = .08 + k * .14; p.poly([(f(.026), y), (f(.036), y + .035), (f(.026), y + .07), (f(.018), y + .035)], 0xb0342a)
            p.line([(f(.25), 0), (f(.24), .5) + (f(.26), 1)], lin, .007, .9); p.line([(f(.258), 0), (f(.248), .5) + (f(.268), 1)], light(red, .25), .004, .7)
            p.poly([(f(.11), .5), (f(.21), .5), (f(.21), .6), (f(.16), .65), (f(.11), .6)], dark(red, .82)); p.line([(f(.11), .5), (f(.21), .5), (f(.21), .6), (f(.16), .65), (f(.11), .6), (f(.11), .5)], gold, .009); p.oval(f(.16), .6, .008, .014, light(gold, .4))
        # 背中の竜の紋章
        c = .5; W = lambda s: [(c + s * .012, .26), (c + s * .05, .1) + (c + s * .14, .1), (c + s * .125, .2) + (c + s * .155, .28), (c + s * .12, .27) + (c + s * .115, .38), (c + s * .085, .33) + (c + s * .07, .44), (c + s * .045, .36) + (c + s * .012, .42)]; [p.poly(W(s), gold) for s in (-1, 1)]; p.poly([(c, .08), (c + .02, .16) + (c + .014, .3), (c + .02, .5) + (c, .7), (c - .02, .5) + (c - .014, .3), (c - .02, .16) + (c, .08)], light(gold, .35)); p.oval(c, .2, .01, .02, red)
    M.tex('jacket', 256, 192, jk); gap = 25; y = np.linspace(1.085, .735, 22); t = table(TORSO_M, y); M.ring(np.stack([y * 0, y, t[2]], 1), t[0] + np.linspace(.013, .021, 22), t[1] + np.linspace(.014, .021, 22), 'jacket', spine, 34, 2.15, (180 + gap, 540 - gap))
    def tail(p):
        p.grad([(0, dark(red, .78)), (.6, red), (1, light(red, .06))]); p.folds(dark(red, .45), 12, .6); p.trim(.86, .14, gold); p.line([(0, .815), (1, .815)], gold, .018); p.rect(0, 0, .035, 1, gold); p.rect(.965, 0, 1, 1, gold); [p.line([(x, 0), (x, 1)], dark(gold, .5), .01) for x in (.036, .964)]
        for i in range(11): x = (i + .5) / 11; p.poly([(x - .03, .8), (x - .012, .72) + (x, .6), (x + .012, .72) + (x + .03, .8), (x, .75) + (x - .03, .8)], gold); p.oval(x + .045, .76, .005, .014, gold)
    M.tex('tail', 256, 112, tail); plain(M, 'lin', 0x6a1f2a, 5, 96, 64); hem = lambda d: .06 * (abs(((d % 360) - 180) / 180)) ** 1.5 - .03; hem = lambda d: -.075 * (1 - abs(((d % 360)) - 180) / 180 if False else (1 - np.abs((np.asarray(d) % 360) - 180) / 180))
    skirt(M, 'tail', .8, .485, (.128, .098), (.222, .2), 6, .045, 'lin', arc=(180 + 32, 540 - 32), hem=hem, m=54, n=14)
    M.tex('lapel', 96, 64, lambda p: (p.fill(light(red, .1)), p.folds(dark(red, .6), 4, .4), p.rect(0, 0, 1, .12, gold), p.rect(0, .88, 1, 1, gold), p.line([(0, .15), (1, .15)], dark(gold, .5), .02), p.line([(0, .85), (1, .85)], dark(gold, .5), .02)))
    for s in (-1, 1): M.sheet([[(s * .028, 1.105, .058), (s * .078, 1.135, .02), (s * .09, 1.135, -.05)], [(s * .038, 1.07, .1), (s * .118, 1.09, .06), (s * .136, 1.085, -.05)], [(s * .052, 1.02, .122), (s * .122, 1.04, .092), (s * .155, 1.055, -.035)], [(s * .062, .965, .127), (s * .092, 1.01, .118), (s * .15, 1.045, -.03)]][::(1 if s < 0 else -1)], 'lapel', 'chest', thick=.014)
    # ベルト・ななめの革帯・小物
    def strap(p): p.grad([(0, light(brown, .32)), (.5, brown), (1, dark(brown, .65))]); p.line([(0, .16), (1, .16)], 0xd9a878, .045); p.line([(0, .84), (1, .84)], 0xb98658, .045); [p.oval(x, .5, .0045, .13, gold) for x in np.linspace(.02, .98, 20)]
    M.tex('belt', 256, 24, strap); band(M, .795, .044, 'belt', False, .026); buckle(M, .795, False, grow=.034, s=.028); gem(M, V(0, .795, trow(M, .795, False, .034)[1] + .004), .013, 'gR', 'hips', long=1.); band(M, .752, .03, 'belt', False, .038, tilt=.034)
    pts = []
    for q in np.linspace(0, 1, 15): yy = lerp(1.055, .84, q); a = math.radians(lerp(-38, 42, q)); rx, rz, oz = trow(M, yy, False, .027 + .006 * math.sin(math.pi * q)); pts.append(V(math.sin(a) * rx, yy, oz + math.cos(a) * rz))
    M.tube(pts, .017, 'belt', spine, m=8, n=24, flat=.32, side=(.7, .7, 0), sq=3); q = pts[7]; M.tube([q + V(math.cos(b) * .021, math.sin(b) * .021, .008) for b in np.linspace(0, 2 * math.pi, 5) + .78], .0045, 'gold', 'chest', m=6, n=17, cap=(False, False))
    M.tex('pouch', 64, 64, lambda p: (p.grad([(0, light(brown, .3)), (1, dark(brown, .75))]), p.line([(0, .42), (1, .42)], dark(brown, .45), .04), p.line([(0, .36), (1, .36)], 0xc99a6a, .025))); M.box((-.142, .715, .062), (.064, .082, .05), 'pouch', '~skL', bev=.25); M.ball((-.144, .72, .09), .009, 'gold', '~skL', m=8, n=5); M.box((-.165, .72, -.01), (.045, .07, .06), 'pouch', '~skL', bev=.25)
    metal(M, 'gold', gold); metal(M, 'steel', STEEL); M.tex('fang', 24, 48, lambda p: p.grad([(0, 0xd8b088), (.4, 0xfff4dc), (1, 0xffffff)]))
    for k, x in enumerate((-.03, 0, .03)): z = .118 + (.004 if k == 1 else 0); M.tube([(x, 1.045, z), (x * 1.05, 1.025 - (.012 if k == 1 else 0), z + .006), (x * .9, .995 - (.02 if k == 1 else 0), z + .002)], [.0085, .0075, .001], 'fang', 'chest', m=7, n=7)
    setup(M, 0xff7a3a, trim=gold, grip=0x4a2c22); n0 = len(M.parts); arm(M, 'sword', 0xff7a3a, L=1.02, w=.062)
    for q in M.parts[n0:]:                                                                  # つばを小さく
        c = M.pos('weapon')[0]; q.P[:, 0] = c + np.sign(q.P[:, 0] - c) * np.minimum(np.abs(q.P[:, 0] - c), .035 + np.maximum(0, np.abs(q.P[:, 0] - c) - .035) * .55)
    # さや（左の腰）
    metal(M, 'sheath', 0x7a2a2a, 48, 128, gold, lambda p: [p.poly([(.5, y), (.72, y + .05), (.5, y + .1), (.28, y + .05)], gold) for y in (.2, .36, .52, .68)]); M.tube([(-.172, .8, .06), (-.2, .66, -.1), (-.232, .5, -.28)], [.03, .031, .024], 'sheath', '~skL', m=10, n=12, flat=.45, side=(0, 1, 0), sq=2.6); M.tube([(-.23, .51, -.27), (-.24, .455, -.34)], [.027, .003], 'gold', '~skL', m=8, n=4, flat=.6, side=(0, 1, 0))
    for q in M.parts[-2:]: q.rigid = V(-.172, .8, .06)
    # ---- ズボンとブーツ ----
    M.tex('pants', 128, 128, lambda p: (p.grad([(0, light(navy, .06)), (1, dark(navy, .82))]), p.folds(dark(navy, .5), 12, .65), p.line([(.25, 0), (.25, 1)], dark(navy, .5), .008), p.line([(.262, 0), (.262, 1)], light(navy, .3), .005, .7)))
    torso(M, 'pants', False, .8, .6, .004, bone='hips'); [leg(M, s, [.087, .086, .076, .064, .048], 'pants', .67, .3, n=16) for s in (-1, 1)]
    def bt(p): p.grad([(0, light(brown, .2)), (.6, brown), (1, dark(brown, .65))]); p.folds(dark(brown, .5), 6, .55, .4, 1); lace(p, .12, .125, 6, 0xf0dcb0, .018, .08); [p.oval(.5 + q * .085, .12 + i * .125, .012, .016, gold) for i in range(7) for q in (-1, 1)]; p.line([(0, .97), (1, .97)], dark(brown, .4), .03)
    M.tex('boot', 160, 160, bt); M.tex('shoe', 96, 128, lambda p: (p.grad([(0, dark(brown, .75)), (1, light(brown, .1))]), p.trim(.4, .05, dark(brown, .5)), p.line([(0, .72), (1, .72)], 0xc99a6a, .012), p.oval(.25, .85, .1, .08, light(brown, .55), .5, .03))); M.tex('cuff', 160, 40, lambda p: (p.grad([(0, light(0x9a6238, .35)), (1, dark(0x9a6238, .7))]), p.trim(.74, .2, gold), [p.poly([(x - .02, .14), (x + .02, .14), (x, .56)], gold, .85) for x in np.linspace(.04, .96, 12)]))
    metal(M, 'knee', STEEL, 96, 64, None, lambda p: (p.trim(.8, .2, gold), p.poly([(.5, .2), (.56, .5), (.5, .8), (.44, .5)], 0xff6a3a)))
    for s in (-1, 1):
        n = LR(s); leg(M, s, [.061, .06, .054, .044, .041], 'boot', .335, .055, n=14, bone=leg_b(s)); shoe(M, s, 'shoe', 'sole', .012, 1.1, 1.05); leg(M, s, [.068, .086, .085, .075], 'cuff', .352, .285, n=9, bone='shin' + n); leg(M, s, [.057, .068], 'cuff', .346, .352, n=3, bone='shin' + n, flip=False)
        M.ball((s * .087, .392, .044), (.056, .058, .05), 'knee', 'shin' + n, m=14, n=9); M.tube([(s * .087, .4, .09), (s * .087, .432, .115)], [.016, .001], 'gold', 'shin' + n, m=6, n=4); leg(M, s, [.07, .072, .07], 'belt', .43, .412, n=4, bone='leg' + n); leg(M, s, [.05, .0515, .0495], 'belt', .15, .13, n=4, bone='shin' + n); M.ball((s * .092 + s * .054, .14, .0), (.008, .013, .013), 'gold', 'shin' + n, m=8, n=6)
    # ---- 腕 ----
    def slv(p): p.grad([(0, light(red, .1)), (.7, red), (1, dark(red, .7))]); p.folds(dark(red, .48), 12, .6); p.line([(0, .13), (1, .13)], dark(red, .5), .008); p.trim(.3, .035, gold)
    M.tex('sleeve', 128, 128, slv); M.tex('turn', 128, 40, lambda p: (p.grad([(0, light(red, .15)), (1, dark(red, .85))]), p.trim(0, .18, gold), p.trim(.8, .2, gold), [p.poly([(x, .26), (x + .02, .48), (x, .72), (x - .02, .48)], gold) for x in np.linspace(.06, .94, 9)])); brace = lambda p: (p.trim(0, .14, gold), p.trim(.86, .14, gold), p.poly([(.5, .22), (.58, .46), (.5, .78), (.42, .46)], 0xff6a3a), [p.line([(x, .16), (x, .84)], dark(brown, .4), .02) for x in (.2, .8)], [p.line([(.0, y), (.14, y + .08)], 0xf0dcb0, .02) for y in (.25, .42, .59)], [p.line([(1., y), (.86, y + .08)], 0xf0dcb0, .02) for y in (.25, .42, .59)])
    M.tex('brace', 128, 96, lambda p: (p.grad([(0, light(brown, .3)), (.5, brown), (1, dark(brown, .7))]), brace(p))); M.tex('gloveh', 48, 64, lambda p: (p.grad([(0, light(0x5a3524, .15)), (1, dark(0x5a3524, .75))]), p.line([(0, .5), (1, .5)], dark(0x5a3524, .5), .03)))
    wr = lambda t, a: 1 + .035 * math.sin(t * 22) * np.cos(a * 2 + 1)
    for s in (-1, 1):
        n = LR(s); sleeve(M, s, [.03, .062, .06, .053, .056, .058], 'sleeve', 1.09, .8, n=22, wave=wr); sleeve(M, s, [.062, .069, .069, .066], 'turn', .82, .762, n=6, bone='fore' + n); sleeve(M, s, [.055, .064], 'lin', .764, .762, n=3, bone='fore' + n, flip=False); sleeve(M, s, [.05, .051, .046, .04, .045], 'brace', .775, .66, bone='fore' + n); hand(M, s, 'gloveh', 1.08); c = M.pos('weaponL' if s < 0 else 'weapon'); M.ball(c + V(s * .024, .016, .0), (.012, .021, .026), 'steel', 'fore' + n, m=10, n=7)
    # 竜のうろこの肩当て（左）と、布の肩（右）
    M.tex('scale', 160, 112, lambda p: (p.grad([(0, 0xff9a52), (.5, 0xe2502c), (1, 0x9a2420)]), [(p.poly([(x - .05, y - .1), (x - .055, y + .06) + (x, y + .12), (x + .055, y + .06) + (x + .05, y - .1)], mix(0xf0683a, 0x9a2420, j / 6), 1), p.line([(x - .05, y - .06), (x - .05, y + .07) + (x, y + .115), (x + .05, y + .07) + (x + .05, y - .06)], 0x5e1418, .012), p.line([(x - .028, y - .02), (x, y + .03) + (x + .02, y - .02)], 0xffc07a, .012, .8)) for j in range(5, -1, -1) for i in range(10) for x, y in [((i + (j % 2) * .5) / 9, .1 + j * .15)]], p.trim(.88, .12, gold)))
    for k, (r_, y, x, rot) in enumerate(((.09, 1.055, .152, 22), (.081, 1.005, .168, 27), (.07, .962, .176, 32))): dome(M, -1, 'scale', (r_, r_ * .9, r_ * 1.05), (x, y, 0), rot, (0, .52) if k == 0 else (.18, .58), hard=False)
    for i, z in enumerate((-.05, 0, .05)): M.tube([(-.178, 1.108 - abs(z) * .3, z), (-.222, 1.15, z * 1.25), (-.24, 1.215 - abs(z), z * 1.35)], [.02, .014, .001], 'fang', 'armL', m=9, n=10)
    gem(M, (-.246, 1.04, .0), .018, 'gR', 'armL', long=1.2)
    # ---- スカーフ ----
    M.tex('scarf', 224, 80, lambda p: (p.grad([(0, 0xffcf68), (.5, 0xf5a834), (1, 0xd27c1e)]), p.folds(0x9c4c14, 18, .55), p.rect(0, .8, 1, .88, 0xfff0c8), [p.poly([(x, .9), (x + .02, .95), (x, 1), (x - .02, .95)], 0xb8322a) for x in np.linspace(.03, .97, 14)]))
    M.ring(np.array([(0, 1.128, -.004), (0, 1.125, 0), (0, 1.1, .008), (0, 1.07, .014), (0, 1.055, .012)]), [.052, .08, .098, .096, .062], [.047, .074, .09, .088, .058], 'scarf', 'chest', 36, 2, (0, 360), lambda t, a: 1 + .05 * np.cos(a * 6 + t * 7)); sb = lambda p: ('chest', '~scarf1', smooth(1.09, 1.03, p[1])) if p[1] > 1.0 else (('~scarf1', '~scarf2', smooth(.97, .86, p[1])) if p[1] > .84 else ('~scarf2', '~scarf3', smooth(.8, .68, p[1])))
    M.ball((.045, 1.085, -.095), (.035, .034, .028), 'scarf', 'chest', m=12, n=8)
    for x, l in ((0, 0), (.06, .13)): M.tube([(.04, 1.09, -.09), (.075 + x * .4, 1.02, -.15), (.125 + x * .7, .86, -.215), (.165 + x, .7 + l * .5, -.265), (.19 + x * 1.2, .52 + l, -.285)], [.028, .045, .056, .064, .07], 'scarf', sb, m=12, n=26, flat=.14, side=(1, 0, .3), wave=lambda t, a: 1 + .1 * np.sin(a * 3 + t * 10))
    M.gloss.update(gold=1., steel=1., trim=1., knee=1., scale=.6, blade=1., boot=.25, shoe=.35, brace=.3, belt=.25, sheath=.7); return M
