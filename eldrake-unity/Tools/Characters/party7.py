"""第2部で仲間になる人物。第4章のコラル。部品は party5.py まで、仕上げの金具は finish.py。"""
from party5 import *
from party5 import _p

def kai_(p, x, y, r, c, line, asp=1.):
    """布に描く、ほたての貝がら。"""
    p.poly([(x - r * .25 / asp, y + r * .5), (x - r / asp, y - r * .1), (x, y - r * 1.25) + (x + r / asp, y - r * .1), (x + r * .25 / asp, y + r * .5)], c); [p.line([(x, y + r * .45), (x + math.sin(a) * r * .95 / asp, y - math.cos(a) * r * .75)], line, .008) for a in np.linspace(-1.1, 1.1, 6)]
def shell(M, c, r, bone, nrm=(0, 0, 1), up=(0, 1, 0), key='shl', n=7):
    """立体の貝がら。扇のようにうねる。"""
    c = V(*c); N = norm(V(*nrm)); U = norm(V(*up) - N * (V(*up) @ N)); X = np.cross(U, N)
    for a in np.linspace(-1.25, 1.25, n): d = X * math.sin(a) + U * math.cos(a); M.tube([c - U * r * .35, c + d * r * .35 + N * r * .24, c + d * r * .95 + N * r * .04], [r * .06, r * .20, r * .20], key, bone, m=7, n=7, flat=.5, side=np.cross(d, N))
    M.ball(c - U * r * .32 + N * r * .08, r * .20, 'gold', bone, m=8, n=6)
def twig(M, o, d, L, r, key, bone, dep, seed):
    """小さな枝珊瑚。"""
    q = np.random.RandomState(seed); o = V(*o); d = norm(V(*d)); e = o + d * L; M.tube([o, (o + e) / 2 + V(*(q.rand(3) - .5)) * L * .25, e], [r, r * .85, r * .72], key, bone, m=6, n=5)
    if dep == 0: M.ball(e, r * .9, key, bone, m=6, n=5); return
    [twig(M, e - d * r * .3, d + V(s * (.5 + .3 * q.rand()), .15, (q.rand() - .5) * .8), L * .7, r * .74, key, bone, dep - 1, seed * 3 + s + 5) for s in (-1, 1)]

def coral():
    white, aqua, teal, gold, cor = 0xfbfcff, 0xbdeef0, 0x4cc0c4, 0xe9bd62, 0xf4606c
    M = skeleton('coral', .96, EXPR + [('~pony1', 'head', (-.17, 1.50, -.1)), ('~pony2', '~pony1', (-.36, 1.24, -.14)), ('~pony3', '~pony2', (-.38, .92, -.14))], skirt_bones() + cape_bones(1.05)); M.res = 2; M.warp = physique(**PLANS['F']); basics(M, True)
    face2(M, 0xffeee6, 0x22a8a8, 0xb0fff0, 0xd85a68, blush=.55, fem=True, tilt=.04, iris='ring', lash=1.05, jaw=.94, eh=1.05, brow_=(.004, -.010, .85, 1., .003), mouth='smile', lipc=0xe8707c, ink=0x5a2434)
    hair2(M, 0xee6876, 0xffa8a4, hi=0xffccc0); scalp(M); r = np.random.RandomState(71)
    for k, a, b in (('hairw', 0xee6876, 0xffffff), ('hairw2', 0xe45a6c, 0xfff4ee)): M.tex(k, 96, 160, lambda p, a=a, b=b: (p.grad([(0, dark(a, .8)), (.12, a), (.30, light(a, .12)), (.50, mix(a, b, .60)), (.68, b), (1, b)]), [p.line([(u, 0), (u + .03 * math.sin(u * 40), .5), (u, 1)], light(a, .55) if i % 2 else dark(a, .72), .010, .30) for i, u in enumerate(np.linspace(.04, .96, 14))], p.grad([(0, 0xffffff, 0), (.5, 0xffffff, .5), (1, 0xffffff, 0)], box=(0, .20, 1, .27)))); M.gloss[k] = M.gloss.get('hair', 0)
    fringe(M, ((-62, 95, .056, .006, .11), (-43, 86, .062, -.024, .086), (-23, 78, .062, -.042, .07), (19, 75, .062, .046, .068), (40, 84, .064, .030, .084), (62, 96, .056, .004, .11)), l=1.15, top=((-31, 51, .054, -.042), (25, 49, .054, .042))); bang(M, -3, 79, .044, .014, .0, 1, 1.17, .064)
    sidelock(M, 1, 73, .34, .044, 1.15, 'hair', .03); sidelock(M, 1, 86, .26, .036, 1.12, 'hair2', .03); sidelock(M, -1, 73, .26, .040, 1.15, 'hair', .025)
    # 片側の高い位置で結んだ、波うつ長い髪。先へいくほど白い
    T = V(-.185, 1.505, -.09); updo(M, tuple(T), [-72, -92, -112, -132, -152, -172, 168, 148, 128, 108, 88, 70], w=.066, pull=(-100, .4)); crown(M, .02, .028)
    pb = lambda p: ('head', '~pony1', smooth(1.56, 1.42, p[1])) if p[1] > 1.36 else (('~pony1', '~pony2', smooth(1.34, 1.1, p[1])) if p[1] > 1.06 else ('~pony2', '~pony3', smooth(1.0, .8, p[1])))
    for i, (dx, dz, y, w, ph) in enumerate(((-.10, .03, .62, .072, 0), (-.18, -.05, .56, .070, 1), (-.04, -.09, .50, .072, 2), (-.24, .03, .74, .058, .6), (.02, .0, .70, .058, 1.6), (-.13, -.13, .66, .062, 2.6))):
        key = 'hairw' if i % 3 else 'hairw2'; W = lambda t: .055 * math.sin(ph + t * 9); top = T + V(-.05, .05 + .02 * (i % 2), -.02)
        lock(M, [T, top, T + V(-.15 + dx * .3, .02, dz), V(T[0] - .20 + dx * .7 + W(.2), 1.36, T[2] + dz), V(T[0] - .17 + dx + W(.4), 1.16, T[2] + dz * 1.3), V(T[0] - .14 + dx + W(.6), .96, T[2] + dz * 1.4), V(T[0] - .17 + dx + W(.8), lerp(.96, y, .55), T[2] + dz * 1.3), V(T[0] - .20 + dx * 1.2 + W(1.), y, T[2] + dz), V(T[0] - .27 + dx * 1.5, y + .02, T[2] + dz)], w, key, pb, n=34, center=(-.36, 1.1, -.12), prof=[.35, .8, 1, 1, .95, .85, .7, .45, 0], sq=1.35)
    # 枝珊瑚の飾りと真珠、ひれの形の耳
    plain(M, 'shl', white, bot=0xf4c0c4); gemtex(M, 'gA', 0x60f0e0); plain(M, 'prl', 0xffffff, bot=0xd8e4f4); shade2_ = lambda k, a, b: M.tex(k, 32, 64, lambda p: p.grad([(0, b), (1, a)])); shade2_('corl', 0xe83c50, 0xff9a90); shade2_('finn', 0x9ae0e8, 0xffffff)
    shell(M, T + V(.015, .065, .045), .080, 'head', (-.45, .35, .8), (0, 1, 0)); M.ball(T + V(.0, .045, .085), .022, 'prl', 'head', m=10, n=8); [twig(M, T + V(x, .085, -.01), (dx, 1, .1), .075, .015, 'corl', 'head', 2, sd) for x, dx, sd in ((-.05, -.55, 3), (.03, .15, 4))]
    c = S(62, 56, 1.30) + V(0, .02, 0); shell(M, c, .050, 'head', (.75, .4, .5)); [twig(M, c + V(.0, .03, -.01), (dx, 1, 0), .062, .012, 'corl', 'head', 2, sd) for dx, sd in ((.5, 8), (-.1, 9))]; chain(M, [T + V(.03, .03, .10), S(-30, 50, 1.24) + V(0, .02, 0), S(8, 47, 1.25) + V(0, .02, 0), S(40, 50, 1.26) + V(0, .02, 0), c], 'head', .0085, 22, 'prl')
    for s in (-1, 1): e = V(s * .185, 1.27, -.005); [M.tube([e, e + V(s * .07, dy * .5 + .01, -.02) , e + V(s * L, dy, -.045)], [.014, .026, .003], 'finn', 'head', m=6, n=7, flat=.25, side=(0, .4, 1)) for dy, L in ((.085, .115), (.03, .135), (-.03, .105))]; chain(M, [e + V(s * .012, -.05, .02), e + V(s * .016, -.10, .025)], 'head', .006, 5, 'gold', ('gA', .011))
    # 白い上着と金の刺しゅう。肩に貝がらを重ねたケープ
    wave_ = lambda p, y, c_, n=5: [p.line([(i / n, y), ((i + .3) / n, y - .06) + ((i + .5) / n, y), ((i + .7) / n, y + .05) + ((i + 1) / n, y)], c_, .012) for i in range(n)]
    cloth(M, 'top', white, 160, 112, 4, lambda p: (p.line([(.5, 0), (.5, 1)], gold, .012), [p.line([(x, 0), (.5 + (x - .5) * .45, 1)], gold, .010) for x in (.36, .64)], [p.oval(.5 + s * .022, y, .010, .016, gold) for s in (-1, 1) for y in (.3, .46, .62, .78)])); torso(M, 'top', True, 1.095, .77, .008); cloth(M, 'colr', white, 96, 32, 0, lambda p: (p.trim(0, .24, gold), p.trim(.78, .22, aqua))); collar(M, 'colr', .045, .062, 1.066, 18)
    cloth(M, 'capeA', aqua, 128, 40, 16, lambda p: p.trim(.84, .16, teal), top=white); hem = lambda k, n: (lambda d: -k * np.abs(np.sin(np.radians(d) * n / 2)))
    skirt(M, 'capeA', 1.085, .955, (.075, .068), (.225, .150), 16, .05, None, hem=hem(.018, 16), n=7, m=64, curve_=.62, bone='chest'); cloth(M, 'capeB', white, 160, 40, 0, lambda p: ([kai_(p, (i + .5) / 14, .62, .26, white, 0xe8c890, 4) for i in range(14)], p.trim(.88, .12, gold))); skirt(M, 'capeB', 1.095, 1.0, (.066, .060), (.205, .138), 14, .07, None, hem=hem(.020, 14), n=7, m=64, curve_=.62, bone='chest')
    brooch(M, (0, 1.052, .118), .022, 'gA', 'chest', pet=5); cloth(M, 'slv', white, 80, 112, 4, lambda p: (p.trim(.90, .10, gold), [wave_(p, y, gold, 2) for y in (.70, .80)])); plain(M, 'cufIn', 0xd4f2f4); cloth(M, 'cuf', aqua, 128, 40, 10, lambda p: p.trim(.82, .18, gold), top=white)
    for s in (-1, 1): sleeve(M, s, [.036, .050, .046, .042, .044, .050], 'slv', 1.085, .69, out=.004); hand(M, s, 'skin'); [furi(M, s, k, 'cuf', y0, d, d * .85, y1, cap=(False, False), flip=None) for k, y0, y1, d in ((1., .745, .665, .068), (.85, .725, .645, .058))]; furi(M, s, .95, 'cufIn', .742, .068, .058, .667, cap=(False, False), flip=False, line=0., glow=.5); furi(M, s, .80, 'cufIn', .722, .058, .049, .647, cap=(False, False), flip=False, line=0., glow=.5)
    # 首からさげた石板と、ペンの貝がら
    M.tex('stn', 64, 80, lambda p: (p.fill(0x8a94a8), p.rect(.12, .10, .88, .90, 0x6a748c), [p.line([(.24, y), (.24 + w, y)], 0xe8f0f8, .035) for y, w in ((.32, .5), (.50, .4), (.68, .28))])); chain(M, [(-.075, 1.06, .085), (-.06, .97, .150), (0, .905, .160), (.06, .97, .150), (.075, 1.06, .085)], 'chest', .0045, 25, 'gold'); M.box((0, .865, .160), (.078, .096, .018), 'stn', 'chest', bev=.12); [M.box((0, y, .160), (.088, .012, .024), 'gold', 'chest', bev=.3) for y in (.915, .815)]; M.tube([(.062, .905, .158), (.068, .86, .165), (.062, .795, .160)], [.006, .013, .002], 'shl', 'chest', m=7, n=8)
    # 三段に重なる、すそのふくらむスカート
    frilltex(M, 0x9ae2e2, 0x4cc0c4); cloth(M, 'sk3', teal, 160, 72, 14, lambda p: p.trim(.9, .1, 0x2f9aa4), top=aqua); skirt(M, 'sk3', .79, .455, (.112, .095), (.315, .300), 18, .055, 'capeA', n=12, m=76, curve_=1.05); frill(M, 'sk3', .045, k=34)
    cloth(M, 'sk1', white, 224, 96, 9, lambda p: (p.trim(.92, .08, gold), [kai_(p, (i + .5) / 8, .74, .13, 0xfff4e4, gold, 2.3) for i in range(8)], [p.line([(i / 8, .86), ((i + .25) / 8, .78) + ((i + .5) / 8, .86), ((i + .75) / 8, .94) + ((i + 1) / 8, .86)], gold, .010) for i in range(8)])); skirt(M, 'sk1', .80, .515, (.118, .100), (.300, .285), 14, .055, 'capeA', n=12, m=72, curve_=1.05)
    for key, c0, c1 in (('ptA', 0xffffff, 0xa8e8ec), ('ptB', 0xffffff, 0xf8f4ff)): M.tex(key, 80, 112, lambda p, c0=c0, c1=c1: (p.grad([(0, c0), (.55, mix(c0, c1, .5)), (1, c1)]), p.folds(0x7ac0d0, 4, .35), p.line([(.03, 0), (.03, .6), (.5, 1), (.97, .6), (.97, 0)], gold, .05)))
    [petal(M, 'ptA', i * 36 + 18, .080, .80, .585, .125, .262, tex2='capeA', lift=.02) for i in range(10)]; [petal(M, 'ptB', i * 40, .074, .81, .665, .125, .215, tex2='capeA', lift=.02) for i in range(9)]
    M.tex('belt', 192, 28, lambda p: (p.fill(0xfff6e4), p.trim(0, .2, gold), p.trim(.8, .2, gold))); band(M, .80, .044, 'belt', True, .024); shell(M, (0, .80, .150), .046, 'hips'); [shell(M, (s * .135, .795, .070), .040, 'hips', (s, 0, .5)) for s in (-1, 1)]; [swag(M, a, b_, .785, sg, .075, r=.0075, n=15, tex='prl', drop=dr) for a, b_, sg, dr in ((8, 66, .055, ('gA', .015)), (-66, -8, .055, None), (12, 100, .10, None))]
    # 背中から流れる、すきとおるひれのような布
    M.tex('veil', 48, 176, lambda p: (p.grad([(0, 0xf4ffff), (.5, 0xa8e8ee), (1, 0xd8dcff)]), p.rect(.21, 0, .26, 1, gold), p.rect(.74, 0, .79, 1, gold), [p.line([(.27, y), (.5, y - .02) + (.73, y)], 0xffffff, .012, .8) for y in np.linspace(.05, .97, 17)])); M.gloss['veil'] = .45
    for s in (-1, 1): [M.tube([(s * .04, .84, -.14), (s * (.17 + d), .84, -.26), (s * (.34 + d), .72, -.24), (s * (.40 + d), .56, -.17), (s * (.33 + d), .42, -.21), (s * (.44 + d), .27, -.17), (s * (.37 + d), .13 + d, -.23), (s * (.50 + d), .07 + d, -.18)], [.03, .066, .078, .074, .070, .064, .052, .008], 'veil', lambda p: ('~cape1', '~cape2', smooth(.8, .52, p[1])), m=10, n=44, flat=.08, side=(.25, 1, .3), glow=.35) for d in (0, .09)]
    # 白いタイツと、貝がらのくつ
    cloth(M, 'tights', 0xfaf8ff, 32, 48, 0, None); torso(M, 'tights', True, .80, .6, .002, bone='hips'); thigh(M, 'tights', .12); boots(M, 0xeefaff, aqua, top=.17, trim=gold, heel=.050, R=(.048, .047, .045, .044, .042), fold=False)
    for s in (-1, 1): x = s * .092; b = 'shin' + LR(s); shell(M, (x, .085, .125), .034, b, (0, .55, .8)); [M.tube(loop((x, y, .0), q, q), .0065, 'gold', b, m=5, n=20, cap=(False, False)) for y, q in ((.200, .047), (.235, .050))]; M.ball((x, .218, .052), .013, 'prl', b, m=8, n=6)
    pipe(M, 'sk1', 'bottom', .0085); pipe(M, 'capeB', 'bottom', .0065); pipe(M, 'capeA', 'bottom', .005)
    # 珊瑚と真珠の、三つまたの槍
    setup(M, 0x6af0e0, 0xeef6ff, gold, 0xf4f0fa); C, b = _p(M, 1); rod(M, 1, -.62, 1.02, [.017, .018, .018, .017], 'grip', n=12); M.tube([C + V(math.sin(a) * .021, math.cos(a) * .021, -.58 + a * .040) for a in np.linspace(0, 38, 150)], .006, 'trim', b, m=5, n=190); [rod(M, 1, z - .02, z + .02, .028, 'trim') for z in (-.60, -.12, .16, .98)]; wg(M, 1, [(0, 0, -.62), (0, 0, -.72), (0, 0, -.84)], [.022, .030, .001], 'trim', m=8); M.ball(C + V(0, 0, 1.06), .056, 'prl', b, m=14, n=10, glow=.3); M.tube([C + V(math.sin(a) * .066, 0, 1.06 + math.cos(a) * .066) for a in np.linspace(0, 6.283, 21)], .011, 'trim', b, m=6, n=28, cap=(False, False))
    blade(M, 1, [(1.10, .020), (1.18, .046), (1.24, .036), (1.44, .040), (1.52, .030), (1.64, .001)], .014, 'blade')
    for d in (-1, 1): wg(M, 1, [(d * .05, 0, 1.04), (d * .15, 0, 1.06), (d * .205, 0, 1.16), (d * .175, 0, 1.28)], [.022, .026, .024, .018], 'trim', n=18, flat=.7, side=(0, 1, 0)); wg(M, 1, [(d * .180, 0, 1.24), (d * .185, 0, 1.31), (d * .155, 0, 1.40), (d * .175, 0, 1.50)], [.022, .034, .024, .001], 'blade', n=14, flat=.35, side=(0, 1, 0)); twig(M, C + V(d * .10, 0, 1.03), (d * 1., .25, -.15), .075, .013, 'corl', b, 2, 13 + d); chain(M, [C + V(d * .15, -.01, 1.04), C + V(d * .155, -.07, 1.035), C + V(d * .15, -.12, 1.03)], b, .009, 6, 'prl')
    M.gloss.update(gold=1., trim=1., steel=1., blade=1., prl=1., shl=.6, boot=.45, belt=.4, corl=.6); return M

SEA2 = dict(coral=coral)
