"""リーゼ・トト・イグナ・ノクス・ヴァレリー・セレス・ルクシア・シオン（作り込み版）。部品は allen.py、体形は physique.py。"""
from allen import *
from physique import physique, PLANS
INK = 0x2a1a22
def fringe(M, rows, l=1.15, top=(), prof=PR):
    """前髪。rows=(方位, 高さ, 太さ, 流れ, 長さ)、top=上に重ねる層。"""
    for i, (a, t, w, dx, d) in enumerate(rows): bang(M, a, t, w, dx, .0, i, l + .03 * (i % 2), d, prof=prof)
    for i, (a, t, w, dx) in enumerate(top): bang(M, a, t, w, dx, .012, i + 1, l + .075, .055, 8)
def sidelock(M, s, a, L, w=.046, l=1.14, key='hair', wave=0.):
    """頬にかかる横髪。"""
    q = S(s * a, 96, l); slock(M, s * (a - 14), 42, s * a, 96, w, 1.08, l, more=[q + V(s * (.012 + wave), -L * .34, .012), q + V(s * (.006 - wave), -L * .68, .02), q + V(-s * .012, -L, .03)], key=key, prof=[.42, .9, 1, .95, .78, .5, .25, 0], sq=1.35, n=18)
def nape(M, c):
    """結び目の間の、つむじから後ろへ流す髪。すき間を埋める。"""
    M.tex('hairb', 48, 96, lambda p: (p.grad([(0, dark(c, .9)), (1, dark(c, .74))]), p.folds(dark(c, .6), 8, .6)))
    for k, (n, w, t1, l) in enumerate(((7, .07, 104, 1.05), (5, .075, 72, 1.1))):
        for i, a in enumerate(np.linspace(136, 224, n)): slock(M, 180 + (a - 180) * .5, -8 + 10 * k, a, t1, w, 1.05 + .04 * k, l, key=nx(i + k), prof=[.5, .95, 1, .95, .8, .5, 0], sq=1.35, n=14)
def at(a, t, l, dy=.0): return S(a, t, l) + V(0, dy, 0)

def riese():
    white, teal, orange = 0xf6f7f0, 0x2f9f80, 0xf08a3c
    M = skeleton('riese', .98, EXPR + [], skirt_bones() + [('~scarf1', 'chest', (0, 1.06, -.09)), ('~scarf2', '~scarf1', (0, .92, -.2)), ('~scarf3', '~scarf2', (0, .76, -.27))]); M.res = 2; M.warp = physique(**PLANS['F']); basics(M, True)
    face2(M, 0xffe4cf, 0x12967a, 0x7af0c0, 0x257a62, blush=.55, fem=True, tilt=.02, shape='std', iris='ring', lash=.92, brow_=(-.001, .0, 1.05, 1.0, -.001), mouth='smile', ink=0x17332c)
    hair2(M, 0x43b592, 0xa6f5d6, hi=0xe2fff2); scalp(M)
    fringe(M, ((-62, 93, .056, .008, .085), (-43, 84, .06, -.02, .072), (-24, 79, .06, -.026, .064), (-5, 77, .056, -.02, .076), (14, 77, .06, .026, .064), (35, 81, .062, .026, .07), (58, 91, .056, .006, .088)), top=((-28, 55, .052, -.03), (6, 53, .05, .03), (36, 55, .052, .03)))
    for lay, (n, t, w, l, L) in enumerate(((13, 106, .076, 1.17, .125), (10, 96, .082, 1.23, .1), (8, 82, .08, 1.25, .08))):       # 内巻きのボブ
        for i, a in enumerate(np.linspace(66 + lay * 8, 294 - lay * 8, n)): q = S(a, t, l); c = norm(V(q[0], 0, q[2])); slock(M, a * .9 + 18, 14, a, t, w, 1.05, l, more=[q + V(0, -L * .55, 0) + c * .012, q + V(0, -L, 0) - c * .022], key=nx(i + lay), prof=[.3, .9, 1, 1, .95, .72, .15], sq=1.35)
    for a, da in ((160, 20), (205, -18), (182, 6)): spike(M, a, 2, 30, .05, .12, (0, .7, -.2), nx(a), da=da, l1=1.18, prof=PR, sq=1.35)
    crown(M, .025, .03)
    # 風車のかみかざり
    c = at(54, 58, 1.3, .02); N = norm(c - HC); X = norm(np.cross(V(0, 1, 0), N)); Y = np.cross(N, X); plain(M, 'vane', orange, bot=0xffd27a); plain(M, 'vane2', 0xfff6e4, bot=0xffd27a)
    for i in range(6): a = i * math.pi / 3 + .4; d = X * math.sin(a) + Y * math.cos(a); e = X * math.sin(a + .75) + Y * math.cos(a + .75); M.sheet([[c, c + d * .045 + N * .014], [c + e * .062, c + d * .088 + e * .024]], 'vane' if i % 2 else 'vane2', 'head', thick=.004)
    M.ball(c + N * .012, .015, 'gold', 'head', m=10, n=7)
    cloth(M, 'vest', white, 224, 160, 9, lambda p: (p.poly([(.37, 0), (.63, 0), (.56, 1), (.44, 1)], teal), p.line([(.37, 0), (.44, 1)], GOLD, .022), p.line([(.63, 0), (.56, 1)], GOLD, .022), [(p.oval(.5, .15 + i * .17, .013, .018, GOLD), p.line([(.46, .15 + i * .17), (.54, .15 + i * .17)], GOLD, .012)) for i in range(5)], p.trim(.94, .06, GOLD))); torso(M, 'vest', True, 1.085, .765, .01); collar(M, 'colr', .045, .064, 1.066, 25); cloth(M, 'colr', teal, 96, 32, 0, lambda p: p.trim(0, .2, GOLD))
    cloth(M, 'slv', white, 96, 96, 6, lambda p: (p.trim(.8, .2, teal), p.rect(0, .76, 1, .8, GOLD))); cloth(M, 'glv', 0x6b4630, 64, 64, 3, lambda p: (p.trim(0, .16, GOLD), p.trim(.5, .1, orange)))
    for s in (-1, 1): sleeve(M, s, [.03, .068, .072, .066, .06], 'slv', 1.085, .9, n=12); sleeve(M, s, [.035, .033, .031], 'skin', .92, .7); sleeve(M, s, [.042, .045, .04, .034], 'glv', .8, .655); hand(M, s, 'glv')
    metal(M, 'spl', 0xb8c6cc, 96, 64, GOLD); dome(M, -1, 'spl', (.078, .07, .08), (.15, 1.045, 0), 20); dome(M, -1, 'spl', (.068, .056, .07), (.164, 1.0, 0), 26, (.2, .58)); M.tex('strap', 192, 24, lambda p: (p.fill(0x6b4630), p.line([(0, .5), (1, .5)], 0xb08050, .1))); band(M, .95, .026, 'strap', True, .017, tilt=.05); buckle(M, .95, True, .03, .015, grow=.022, bone='chest')
    ck = lambda p: ([p.grad([(0, dark(teal, .5), .0), (.75, dark(teal, .5), .6), (1, dark(teal, .5), 0)], horiz=True, box=(i / 14, 0, (i + 1) / 14, 1)) for i in range(14)], p.trim(.84, .1, white), p.rect(0, .78, 1, .8, orange)); cloth(M, 'sk', teal, 256, 96, 0, ck); plain(M, 'skIn', dark(teal, .55)); skirt(M, 'sk', .8, .535, (.107, .088), (.245, .225), 14, .06, 'skIn'); band(M, .795, .038, 'strap', True, .02); buckle(M, .795, True, grow=.026, s=.021); band(M, .765, .024, 'strap', True, .03, tilt=-.03)
    thigh(M, y1=.3); cloth(M, 'spats', 0x27453f, 48, 48, 2); torso(M, 'spats', True, .78, .6, .003, bone='hips'); [leg(M, s, [.082, .083, .078], 'spats', .67, .52, n=7) for s in (-1, 1)]
    boots(M, white, teal, top=.34, trim=GOLD, R=(.06, .057, .052, .046, .043)); [leg(M, s, [.064, .063, .056], 'spl', .3, .13, n=8, bone='shin' + LR(s), arc=None) if False else M.ball((s * .088, .365, .038), (.044, .05, .036), 'spl', 'shin' + LR(s), m=12, n=8) for s in (-1, 1)]
    cloth(M, 'scarf', orange, 192, 64, 12, lambda p: (p.rect(0, .78, 1, .84, 0xfff2d0), p.rect(0, .88, 1, .94, 0xfff2d0))); scarf(M, 'scarf', 1.04); sb = lambda p: ('~scarf1', '~scarf2', smooth(.98, .86, p[1])) if p[1] > .8 else ('~scarf2', '~scarf3', smooth(.8, .68, p[1]))
    for x, l in ((-.035, 0), (.05, .09)): M.tube([(x * .6, 1.07, -.07), (x, 1.0, -.15), (x * 1.4, .86, -.225), (x * 1.9, .7 + l, -.27), (x * 2.3, .54 + l, -.28)], [.026, .036, .043, .05, .054], 'scarf', sb, m=10, n=16, flat=.18, side=(1, 0, 0), wave=lambda t, a: 1 + .1 * np.sin(a * 3 + t * 9))
    cloth(M, 'under', white, 160, 32, 18); skirt(M, 'under', .66, .505, (.17, .15), (.246, .226), 14, .05, 'skIn', n=6, m=72)
    M.box((.152, .725, .055), (.062, .076, .05), 'glv', '~skR', bev=.25); gemtex(M, 'gG', 0x63e0a8); gem(M, (0, 1.03, .13), .022, 'gG', 'chest')
    dome(M, 1, 'spl', (.07, .058, .072), (.15, 1.045, 0), 22); [M.ball((s * .088, .365, .056), (.018, .024, .012), 'gG', 'shin' + LR(s), m=8, n=6, glow=True) for s in (-1, 1)]
    for s in (-1, 1): M.tube([(s * .02, .79, .118), (s * .05, .7, .16), (s * .062, .58, .2)], [.012, .02, .026], 'scarf', '~skF', m=8, n=10, flat=.25, side=(1, 0, 0))
    setup(M, 0x7ff0b8, grip=0x8a5a34); arm(M, 'lance', 0x7ff0b8, style='plain'); M.gloss.update(spl=1., gold=1., trim=1., strap=.25, glv=.25, boot=.2, shoe=.3); return M

def toto():
    green, sand, red = 0x2f7a5a, 0xdcc692, 0xd0463a
    M = skeleton('toto', .95, EXPR + [], skirt_bones() + cape_bones(1.04)); M.res = 2; M.warp = physique(**PLANS['1']); basics(M, False)
    face2(M, 0xf8d0aa, 0x5a9a2a, 0xc8f060, 0x6d4a2e, blush=.42, tilt=.02, shape='round', iris='big', lash=.85, cx=.086, jaw=1.05, brow_=(.007, -.008, 1.15, .68, .004), mouth='cat', ink=0x36231a, extra=lambda p: (p.poly([E(-.146, .108), E(-.113, .1), E(-.113, .088), E(-.146, .094)], 0xfff1dc), p.line([E(-.13, .104), E(-.13, .091)], 0xd8b48a, .003), [p.oval(*E(x, y), .003, .003, 0xb87a54, .7) for x, y in ((.112, .088), (.124, .094), (.119, .08))]))
    hair2(M, 0x8a5c36, 0xd09a5c, hi=0xe8c090); scalp(M, back=.96)
    fringe(M, ((-58, 90, .054, .004, .075), (-40, 82, .058, -.024, .07), (-20, 77, .06, -.026, .066), (0, 78, .056, -.012, .082), (20, 77, .06, .028, .062), (40, 82, .058, .024, .072), (58, 90, .054, .004, .078)), l=1.11)
    for s in (-1, 1): q = S(s * 66, 96, 1.1); slock(M, s * 60, 60, s * 66, 96, .044, 1.05, 1.1, more=[q + V(s * .004, -.05, .014), q + V(-s * .012, -.105, .024)], key=nx(s > 0), prof=PR, sq=1.35)
    # ねこ耳のフード
    cloth(M, 'hood', green, 224, 160, 10, lambda p: (p.trim(.93, .07, sand), p.line([(.5, 0), (.5, .92)], dark(green, .55), .012), [p.line([(.488, y), (.512, y + .02)], sand, .01) for y in np.linspace(.05, .88, 14)])); plain(M, 'hoodIn', dark(green, .5))
    th = np.linspace(0, 1, 14); A = np.linspace(-180, 180, 37); P = np.zeros((14, 37, 3))
    for j, a in enumerate(A):
        lim = lerp(50, 134, smooth(38, 92, abs(a)))
        for i, t in enumerate(th): P[i, j] = S(a, 1 + lim * t, 1.2 + .035 * math.sin(t * 3)) + V(0, .008, -.02 * (abs(a) > 90) - .05 * math.exp(-((abs(a) - 180) / 40) ** 2) * math.sin(t * math.pi))
    M.uvback = 1; k = M.grid(P, 'hood', 'head', center=HC, spherical=(HC, .4)); M.grid(HC + (P - HC) * .955, 'hoodIn', 'head', center=HC, flip=None, line=0.); M.parts[-1].tri = M.parts[-1].tri[:, ::-1]
    rim = P[-1]; M.tube(list(rim[4:33]), .015, 'hoodr', 'head', m=8, n=60, cap=(True, True)); cloth(M, 'hoodr', sand, 32, 64, 0)
    for s in (-1, 1): c = S(s * 38, 26, 1.2); M.tube([c + V(-s * .0, -.03, 0), c + V(s * .02, .055, -.005), c + V(s * .035, .135, -.012)], [.082, .066, .004], 'hoodr2', 'head', m=10, n=8, flat=.5, side=(1, -.2 * s, 0)); M.tube([c + V(s * .004, -.01, .025), c + V(s * .02, .045, .024), c + V(s * .032, .1, .006)], [.05, .04, .003], 'earin', 'head', m=8, n=7, flat=.35, side=(1, 0, 0), line=0.)
    cloth(M, 'hoodr2', green, 48, 64, 3); plain(M, 'earin', 0xf2b8a0)
    # ゴーグル
    for s in (-1, 1): q = S(s * 21, 47, 1.235); N = norm(q - HC); X = norm(np.cross(V(0, 1, 0), N)); Y = np.cross(N, X); M.tube([q + (X * math.sin(a) + Y * math.cos(a)) * .043 for a in np.linspace(0, 2 * math.pi, 17)], .011, 'gold', 'head', m=6, n=17, cap=(False, False)); M.tube([q - N * .012, q + N * .008], [.04, .036], 'gO', 'head', m=16, n=2, glow=True)
    gemtex(M, 'gO', 0xff9a3a); M.tube([S(a, 47 + abs(a) * .12, 1.225) for a in np.linspace(-125, 125, 21)], .012, 'leather', 'head', m=6, n=40, flat=1.4)
    cloth(M, 'shirt', sand, 192, 128, 8, lambda p: (p.line([(.5, 0), (.5, .35)], brownc, .014), [p.line([(.0, y), (1, y)], 0xb89a62, .02, .8) for y in (.5, .62, .74, .86)])); brownc = 0x6a452c; torso(M, 'shirt', False, 1.085, .74, .004)
    cloth(M, 'vest', green, 224, 128, 7, lambda p: (p.rect(0, 0, .045, 1, sand), p.rect(.955, 0, 1, 1, sand), p.trim(.92, .08, sand), [p.rect(x - .06, .55, x + .06, .8, dark(green, .75)) and p.rect(x - .06, .55, x + .06, .6, sand) for x in (.17, .83)])); jacket(M, 'vest', False, 32, 1.08, .78)
    cloth(M, 'slv', sand, 96, 64, 6, lambda p: p.trim(.8, .2, 0xb89a62)); M.tex('wrap', 64, 96, lambda p: (p.fill(0xf3e6cc), [p.line([(-.1, y), (1.1, y + .09)], 0xb89c78, .02) for y in np.linspace(-.1, 1, 9)]))
    for s in (-1, 1): sleeve(M, s, [.03, .06, .064, .062], 'slv', 1.085, .9, n=11); sleeve(M, s, [.036, .034, .031], 'skin', .92, .7); sleeve(M, s, [.038, .039, .034], 'wrap', .8, .655); hand(M, s)
    cloth(M, 'pants', 0x6d5a48, 96, 96, 7, lambda p: p.trim(.86, .14, 0x4a3a2e)); legs(M, 'pants', (.09, .094, .092, .082, .074), .36); thigh(M, y1=.2); boots(M, 0x7a4b30, 0xa8713f, top=.27, lace=sand, R=(.058, .056, .052, .048, .045), w=1.05)
    M.tex('belt', 192, 24, lambda p: (p.fill(0x6a452c), p.line([(0, .5), (1, .5)], 0xb08050, .12))); band(M, .785, .04, 'belt', False, .024); buckle(M, .785, False, grow=.03); band(M, .75, .026, 'belt', False, .034, tilt=.035)
    for x, b, w in ((-.15, '~skL', .07), (.15, '~skR', .055)): M.box((x, .715, .03), (.05, w, w), 'leather', b, bev=.3); M.box((x * 1.03, .74, .03), (.055, .028, w * 1.08), 'belt', b, bev=.3); M.ball((x * 1.19, .728, .03), .008, 'gold', b, m=8, n=5)
    M.tube([(-.09, .7, .11), (-.09, .6, .125)], [.012, .014], 'gold', '~skF', m=8, n=3); [M.ball((-.06 + .02 * i, .755 - .012 * abs(i - 1), .125), (.011, .011, .004), 'gold', '~skF', m=8, n=5) for i in range(4)]
    M.sx.update(scf=.6); cloth(M, 'scf', red, 128, 48, 8, lambda p: [p.star(x, .5, .16, 0xffd9a0, 4, .4) for x in np.linspace(.05, .95, 9)]); scarf(M, 'scf', 1.1); cloth(M, 'cape', green, 160, 128, 8, lambda p: (p.trim(.9, .1, sand), p.rect(.62, .5, .76, .66, 0x5a9a72), [p.line([(x, .48), (x, .52)], sand, .012) for x in (.64, .69, .74)])); cape(M, 'cape', 'hoodIn', 1.04, .7, .135, .21, 5, -.04, z0=.085, z1=.17, n=13)
    # しっぽと、腰の巻き縄
    tb = lambda p: ('hips', '~skB', smooth(.76, .6, p[1])); M.tube([(.0, .72, -.09), (.02, .62, -.2), (.07, .54, -.29), (.14, .57, -.34), (.17, .68, -.34), (.14, .76, -.33)], [.026, .032, .035, .037, .034, .004], 'hoodr2', tb, m=11, n=26); M.tube([(.168, .65, -.342), (.168, .71, -.34), (.14, .775, -.33)], [.0385, .034, .003], 'hoodr', '~skB', m=11, n=9)
    for k in range(3): M.tube([V(.16 + .012 * math.sin(b), .66 + .05 * math.cos(b), -.05 + .045 * math.sin(b) + .012 * k) for b in np.linspace(0, 2 * math.pi, 13)], .0085, 'wrap', '~skR', m=6, n=24, cap=(False, False))
    gemtex(M, 'gG', 0x7ff0a0); gem(M, (0, 1.035, .128), .02, 'gG', 'chest'); metal(M, 'spl', 0xb98a58, 96, 48, 0xe9b44c); dome(M, 1, 'spl', (.078, .062, .08), (.15, 1.05, 0), 22)
    setup(M, 0x7ff0a0, grip=0x3a2a22); arm(M, 'dagger', 0x7ff0a0, (-1, 1)); M.gloss.update(gold=1., trim=1., steel=1., belt=.25, leather=.25, boot=.25, spl=.6); return M

def igna():
    wine, gold, orange = 0x8a2f55, 0xffc84a, 0xff8a3c
    M = skeleton('igna', .98, EXPR + [(n, p, a) for s in (-1, 1) for n, p, a in (('~tw1' + LR(s), 'head', (s * .19, 1.5, -.06)), ('~tw2' + LR(s), '~tw1' + LR(s), (s * .31, 1.25, -.1)))], skirt_bones(.82) + [('~bow', 'hips', (0, .86, -.1)), ('~slL', 'foreL', (-.19, .72, 0)), ('~slR', 'foreR', (.19, .72, 0))]); M.res = 2; M.warp = physique(**PLANS['F']); basics(M, True)
    face2(M, 0xffe2c8, 0xe0541a, 0xffc040, 0xb04a1c, blush=.6, fem=True, tilt=.09, shape='cat', iris='star', lash=1.1, jaw=1.03, brow_=(-.001, .005, 1.0, .9, .001), mouth='fang', ink=0x4a1a14, extra=lambda p: [p.poly([E(s * .134, .098), E(s * .143, .084) + E(s * .134, .07), E(s * .125, .084) + E(s * .134, .098)], 0xff4a2a, .9) for s in (-1, 1)])
    hair2(M, 0xf07a30, 0xffd868, hi=0xffdca0); scalp(M)
    fringe(M, ((-61, 92, .054, .008, .085), (-42, 83, .058, -.02, .068), (-23, 78, .06, -.022, .062), (-2, 79, .054, .006, .082), (18, 77, .06, .026, .062), (39, 82, .06, .022, .07), (60, 92, .054, -.006, .086)), top=((-28, 55, .05, -.03), (4, 53, .05, .03), (34, 55, .05, .03)))
    r = np.random.RandomState(3)
    for s in (-1, 1):
        sidelock(M, s, 72, .24, .046, key=nx(s > 0)); T = V(s * .188, 1.5, -.06); updo(M, T, [s * a for a in (72, 90, 108, 126, 144, 162, 178)], w=.066, pull=(s * 100, .4)); tb = lambda p, s=s: ('~tw1' + LR(s), '~tw2' + LR(s), smooth(1.36, 1.12, p[1]))
        for i in range(10): a = i * 2.399; k = .025 + .065 * i / 10; x, z = math.sin(a) * k, math.cos(a) * k; f = .07 * r.rand(); lock(M, [T, T + V(s * .09 + x * .6, .06 + z * .2, z * .5), T + V(s * .17 + x * 1.3, -.1, z * 1.3 - .03), T + V(s * .2 + x * 1.7, -.32, z * 1.7 - .05), T + V(s * .15 + x * 1.4, -.52 + f, z * 1.3 - .03), T + V(s * (.23 + .05 * r.randn()) + x, -.6 + f, z * 1.2)], .068, nx(i), tb, n=18, center=T + V(s * .15, -.22, -.03), prof=[.4, .9, 1, 1, .85, .5, 0], sq=1.35)
        flower(M, T + V(s * .03, .03, .045), .072, 'petal', 'gold', 'head', (s * .5, .2, 1)); flower(M, T + V(s * .035, .035, .056), .044, 'petal3', 'gold', 'head', (s * .5, .2, 1)); M.tube([T + V(s * .03, 0, .06), T + V(s * .035, -.06, .08), T + V(s * .038, -.13, .08)], [.004, .008, .012], 'petal2', '~tw1' + LR(s), m=6, n=6); M.ball(T + V(s * .038, -.145, .08), .017, 'gold', '~tw1' + LR(s), m=10, n=7)
    nape(M, 0xf07a30); plain(M, 'petal3', 0xffe08a, bot=0xff8a4a); crown(M, .02, .025)
    plain(M, 'petal', 0xff5a5a, bot=0xffc0a0); plain(M, 'petal2', gold); 
    flame = lambda p, y, h, k, c: [p.poly([((i) / k, 1), ((i + .1) / k, y + h * .6), ((i + .3) / k, y + h * .5) + ((i + .45) / k, y), ((i + .55) / k, y + h * .45) + ((i + .7) / k, y + h * .35), ((i + .95) / k, y + h * .7) + ((i + 1) / k, 1)], c) for i in range(k)]
    cloth(M, 'top', wine, 224, 128, 7, lambda p: (p.poly([(.37, -.05), (.5, .5), (.63, -.05)], 0xffdfc2), p.line([(.36, -.05), (.52, .56)], gold, .06), p.line([(.64, -.05), (.48, .56)], gold, .06), [p.oval(x, y, .03, .05, orange, .9, 0, .012) or p.star(x, y, .035, gold, 6, .3) for x, y in ((.2, .35), (.8, .5), (.06, .6), (.94, .25))])); torso(M, 'top', True, 1.08, .8, .008)
    def slv(p): flame(p, .5, .5, 6, orange); flame(p, .68, .32, 6, gold); p.trim(.0, .05, gold); [p.star(x, .3, .1, gold, 8, .25) for x in (.15, .5, .85)]
    cloth(M, 'slv', wine, 160, 160, 5, slv); plain(M, 'slvIn', 0xd05a3a)
    for s in (-1, 1): 
        sleeve(M, s, [.034, .036, .034, .03, .028], 'skin', 1.08, .65); sleeve(M, s, [.03, .056, .06, .066], 'top2', 1.075, .93, n=10); sleeve(M, s, [.045, .066, .092, .115], 'slv', .87, .65, bone='fore' + LR(s), out=.02, cap=(False, False)); sleeve(M, s, [.043, .062, .088, .111], 'slvIn', .868, .652, bone='fore' + LR(s), out=.02, cap=(False, False), flip=False, line=0.); hand(M, s); sleeve(M, s, [.046, .05, .046], 'gold', .88, .86, n=4, bone='fore' + LR(s))
    cloth(M, 'top2', wine, 64, 64, 4, lambda p: p.trim(.84, .16, gold)); cloth(M, 'obi', 0xffe0a8, 192, 64, 5, lambda p: (p.trim(.42, .16, 0xff5a4a), [p.oval(x, .22, .012, .06, orange) or p.oval(x + .03, .8, .012, .06, orange) for x in np.linspace(.02, .95, 14)])); band(M, .855, .1, 'obi', True, .018); cloth(M, 'obib', 0xffe0a8, 64, 64, 4, lambda p: p.trim(.78, .14, 0xff5a4a)); ribbon(M, (0, .87, -.125), .2, 'obib', '~bow', 1.1, d=-1); M.ball((0, .855, .122), (.022, .022, .012), 'petal', 'chest', m=10, n=6)
    def hak(p): flame(p, .45, .55, 9, orange); flame(p, .66, .34, 9, gold); flame(p, .83, .17, 9, 0xfff0b0)
    cloth(M, 'sk', wine, 256, 128, 6, hak); skirt(M, 'sk', .81, .52, (.105, .088), (.235, .21), 9, .045, 'slvIn', arc=(180 + 14, 540 - 14), hem=lambda d: -.04 * (1 - abs(((d % 360) - 180) / 180)), m=40)
    thigh(M, y1=.06); cloth(M, 'spats', 0x3a2430, 48, 48, 2); torso(M, 'spats', True, .8, .6, .004, bone='hips'); [leg(M, s, [.083, .084, .08], 'spats', .67, .53, n=7) for s in (-1, 1)]
    cloth(M, 'gaiter', wine, 96, 128, 3, lambda p: (p.trim(0, .08, gold), flame(p, .6, .4, 5, orange), flame(p, .78, .22, 5, gold), [p.line([(-.1, y), (1.1, y)], 0xffe0a8, .014) for y in (.25, .4)])); [leg(M, s, [.062, .068, .062, .053, .054], 'gaiter', .33, .07, bone='shin' + LR(s)) for s in (-1, 1)]; plain(M, 'zori', 0x5a2438); [shoe(M, s, 'zori', 'petal2', .01) for s in (-1, 1)]
    M.tube([(.13, .75, -.14), (.05, 1.08, -.17)], [.044, .05], 'obi', 'chest', m=12, n=6); [M.tube([(.05 + dx, 1.06, -.17 + dz), (.028 + dx, 1.2, -.178 + dz)], .005, 'gold', 'chest', m=5, n=2) or M.ball((.026 + dx, 1.205, -.179 + dz), (.015, .02, .015), 'petal', 'chest', m=8, n=6) for dx, dz in ((0, 0), (.026, .01), (-.024, .008), (.004, -.026))]
    # 腰のちょうちん、鈴、すそのフリル
    M.tex('lamp', 64, 64, lambda p: (p.grad([(0, 0xff8a3c), (.5, 0xffe08a), (1, 0xff6a30)]), [p.line([(0, y), (1, y)], 0xb0342a, .02) for y in np.linspace(.12, .88, 6)])); M.ball((-.19, .66, .07), (.046, .054, .046), 'lamp', '~skL', m=14, n=10, glow=True); [M.tube([(-.19, .66 + d * .045, .07), (-.19, .66 + d * .06, .07)], .026, 'dark', '~skL', m=10, n=2) for d in (-1, 1)]; M.tube([(-.125, .79, .07), (-.17, .77, .075), (-.19, .72, .07)], .005, 'gold', '~skL', m=6, n=8)
    cloth(M, 'fril', 0xffe9c4, 160, 32, 16); skirt(M, 'fril', .66, .5, (.16, .14), (.226, .204), 18, .05, 'slvIn', n=6, m=72)
    for s in (-1, 1): M.tube([(s * .02, .85, .126), (s * .035, .77, .148), (s * .03, .7, .165)], .006, 'petal2', '~skF', m=6, n=8); M.ball((s * .03, .69, .166), .017, 'gold', '~skF', m=10, n=7); M.ball((s * .088, .33, .068), .018, 'gold', 'shin' + LR(s), m=10, n=7)
    setup(M, 0xff9a3c); M.bowc = 0xb03a3a; arm(M, 'bow', 0xff9a3c, (-1,), style='flame'); M.gloss.update(gold=1., trim=1., steel=1.); return M

def nox():
    navy, violet, gold = 0x352d62, 0x8f7fd0, 0xf5d66e
    M = skeleton('nox', .98, EXPR + [('~hat', 'head', (0, 1.72, -.1))], skirt_bones(.8) + cape_bones(1.05)); M.res = 2; M.warp = physique(**dict(PLANS['1'], flare=.05)); basics(M, False)
    face2(M, 0xfae6de, 0x7a58d8, 0xd0b0ff, 0x4a4080, blush=.18, tilt=-.04, eh=.98, shape='half', iris='ring', jaw=.94, brow_=(.001, -.009, .8, .95, .0), mouth='flat', ink=0x221c3c, extra=lambda p: ([stroke(p, [E(s * .05, .1), E(s * .085, .0865), E(s * .115, .097)], [.0005, .004, .0005], 0x9a7fb0, .55) for s in (-1, 1)], p.star(*E(.132, .078), .016, 0xf0b840, 4, .3)))
    hair2(M, 0x6a60b0, 0xb8a8f4, hi=0xd8d0ff); scalp(M); r = np.random.RandomState(9)
    fringe(M, ((-62, 95, .054, .008, .1), (-43, 87, .06, -.018, .084), (-24, 83, .06, .02, .076), (-4, 80, .056, .026, .08), (16, 83, .06, .026, .07), (37, 88, .062, .016, .084), (59, 95, .054, -.006, .1)), l=1.12)
    for s in (-1, 1): sidelock(M, s, 74, .2, .046, 1.11, nx(s > 0))
    for lay, (n, t, w, l, L) in enumerate(((12, 106, .074, 1.13, .16), (9, 94, .078, 1.16, .14))):
        for i, a in enumerate(np.linspace(72 + lay * 8, 288 - lay * 8, n)): q = S(a, t, l); o = norm(V(q[0], 0, q[2])); slock(M, a * .9 + 18, 16, a, t, w, 1.04, l, more=[q + V(0, -L * .5, 0) + o * .006, q + V(.012 * r.randn(), -L - .04 * r.rand(), 0) + o * (.05 if i % 2 else .015)], key=nx(i + lay), prof=PR, sq=1.35)
    # 星の帽子。先がくたっと折れる
    star = lambda p, n, y0, y1, s=.05: [p.star(p.r.rand(), lerp(y0, y1, p.r.rand()), s * (.4 + p.r.rand()), gold if i % 3 else 0xffffff, 4 if i % 2 else 5, .35) for i in range(n)]
    cloth(M, 'hat', navy, 224, 192, 8, lambda p: (star(p, 24, .05, .75), p.trim(.8, .14, gold), p.line([(.3, .55), (.42, .4), (.55, .5), (.68, .3)], gold, .006, .8))); cloth(M, 'brim', navy, 192, 64, 6, lambda p: (p.trim(.88, .12, gold), star(p, 12, .1, .8, .09))); plain(M, 'hatIn', 0x5a4c96)
    tl = lambda p: ('head', '~hat', smooth(1.68, 1.8, p[1])) if p[2] > -.16 else ('~hat', '~hat', 0)
    M.tube([(0, 1.5, -.02), (0, 1.58, -.035), (0, 1.68, -.06), (0, 1.79, -.12), (.03, 1.85, -.22), (.07, 1.8, -.33), (.09, 1.7, -.38)][::-1], [.002, .035, .06, .092, .14, .186, .222], 'hat', tl, m=22, n=20, side=(1, 0, 0), cap=(False, False), wave=lambda t, a: 1 + .025 * np.sin(a * 3 + t * 14)); M.tube([(.09, 1.7, -.38), (.092, 1.66, -.385)], [.003, .001], 'gold', '~hat', m=5, n=2); gem(M, (.093, 1.635, -.387), .02, 'gY', '~hat'); gemtex(M, 'gY', 0xffe27a)
    a = np.radians(np.linspace(0, 360, 41) + 180); R0, R1 = .212, .36; B = np.array([np.stack([np.sin(a) * lerp(R0, R1, t), 1.5 + .012 * np.sin(a * 3) * t - .05 * t * t + .035 * t * np.cos(a * 2), -.02 + np.cos(a) * lerp(R0, R1, t) * .98], 1) for t in np.linspace(0, 1, 7)]); M.grid(B, 'brim', 'head', flip=None, center=(0, 0, 0)); M.grid(B - V(0, .009, 0), 'hatIn', 'head', center=(0, 5, 0))
    M.ball((.0, 1.545, .195), (.028, .028, .012), 'gold', 'head', m=10, n=6); gem(M, (0, 1.545, .205), .016, 'gY', 'head')
    cloth(M, 'robe', navy, 224, 160, 9, lambda p: (p.poly([(.41, 0), (.59, 0), (.57, 1), (.43, 1)], 0xe6def8), p.line([(.41, 0), (.43, 1)], gold, .022), p.line([(.59, 0), (.57, 1)], gold, .022), [p.star(.5, .2 + i * .2, .045, violet, 4, .35) for i in range(4)], star(p, 0, 0, 1))); torso(M, 'robe', False, 1.085, .77, .012); cloth(M, 'col', violet, 96, 48, 0, lambda p: p.trim(0, .2, gold)); collar(M, 'col', .07, .068, 1.055, 28, .022)
    M.sx.update(skrt=.55, robe=.6, front=1.4, brim=.6); cloth(M, 'skrt', navy, 256, 160, 10, lambda p: (star(p, 26, .2, .78), p.trim(.86, .05, gold), p.trim(.94, .06, violet))); skirt(M, 'skrt', .81, .17, (.116, .092), (.25, .235), 7, .05, 'hatIn', arc=(180 + 16, 540 - 16), curve_=1.15, n=14); cloth(M, 'front', 0xe6def8, 64, 128, 4, lambda p: (p.trim(.9, .1, violet), [p.star(.5, y, .05, violet, 4, .35) for y in (.2, .45, .7)])); skirt(M, 'front', .8, .2, (.112, .09), (.17, .215), 0, 0, 'hatIn', arc=(156, 204), m=8, n=12, curve_=1.15)
    cloth(M, 'slv', navy, 128, 128, 8, lambda p: (p.trim(.86, .14, gold), p.trim(.76, .06, violet), star(p, 7, .3, .7)))
    for s in (-1, 1): sleeve(M, s, [.03, .062, .062, .066, .082, .1], 'slv', 1.085, .7, out=.012); sleeve(M, s, [.055, .06, .078, .095], 'hatIn', .84, .702, out=.012, cap=(False, False), flip=False, line=0.); sleeve(M, s, [.036, .034, .032], 'dark', .84, .65); hand(M, s, 'dark')
    M.tex('belt', 192, 24, lambda p: (p.fill(0x5a3a6a), p.line([(0, .5), (1, .5)], gold, .14))); band(M, .8, .036, 'belt', False, .022); buckle(M, .8, False, grow=.028); M.box((.15, .73, .04), (.045, .08, .07), 'book', '~skR', bev=.12); M.tex('book', 64, 64, lambda p: (p.fill(0x7a2f4f), p.trim(0, .1, gold), p.trim(.9, .1, gold), p.star(.5, .5, .25, gold, 5, .4)))
    thigh(M, 'dark', .2); boots(M, 0x3a3050, violet, top=.27, trim=gold, R=(.056, .054, .05, .046, .044))
    cloth(M, 'cape', violet, 192, 160, 10, lambda p: (star(p, 16, .15, .8, .045), p.trim(.92, .08, gold))); cape(M, 'cape', 'hatIn', 1.05, .34, .14, .25, 6, .0, z0=.11, z1=.31); gem(M, (0, 1.045, .118), .02, 'gY', 'chest')
    # 肩かけ、月の留め具、浮かぶ水晶
    y = np.array([1.085, 1.06, 1.02, .97, .935]); cloth(M, 'shoul', violet, 224, 64, 7, lambda p: (star(p, 9, .15, .65, .07), p.trim(.82, .18, gold))); M.ring(np.stack([y * 0, y, y * 0 - .002], 1), [.092, .14, .18, .204, .216], [.084, .11, .132, .15, .158], 'shoul', 'chest', 40, 2, (180 + 24, 540 - 24), lambda t, a: 1 + .035 * t * np.cos(a * 8))
    M.tube([V(math.sin(b) * .032, 1.04 + math.cos(b) * .032, .142) for b in np.linspace(.9, 5.4, 14)], [.002, .008, .011, .008, .002], 'gold', 'chest', m=8, n=18); gem(M, (0, 1.04, .146), .016, 'gY', 'chest')
    gemtex(M, 'gV', 0xb48aff); [M.tube([(s * .1, .8, .09), (s * .07, .755, .125), (s * .02, .765, .14)], .0045, 'gold', '~skF', m=6, n=10) for s in (-1, 1)]; gem(M, (0, .755, .146), .02, 'gV', '~skF'); M.box((-.15, .73, .05), (.05, .066, .05), 'belt', '~skL', bev=.25)
    setup(M, 0xb58aff, trim=gold, grip=0x4a3560); arm(M, 'staff', 0xb58aff, style='moon'); M.gloss.update(gold=1., trim=1., gY=.6); return M

def valerie():
    crim, blk, gold = 0xc8283c, 0x3a2733, 0xe0a844
    M = skeleton('valerie', 1.06, EXPR + [('~hair1', 'head', (0, 1.2, -.2)), ('~hair2', '~hair1', (0, .95, -.27))], skirt_bones() + cape_bones(1.05)); M.res = 2; M.warp = physique(**PLANS['F']); basics(M, True)
    face2(M, 0xf9d8c0, 0xe09a18, 0xffe070, 0x8a1828, blush=.25, fem=True, tilt=.1, eh=.98, ew=1.04, shape='sharp', iris='pin', lash=1.15, jaw=.95, brow_=(-.001, .009, 1.1, 1.08, .004), mouth='smirk', ink=0x34101a, extra=lambda p: (p.line([E(.126, .24), E(.116, .2)], 0xc87a66, .006, .9), p.line([E(.112, .112), E(.106, .096)], 0xc87a66, .006, .9), p.oval(*E(-.05, .056), .0042, .0042, 0x5a2a2a)))
    hair2(M, crim, 0xff7a48, hi=0xffb090); scalp(M); r = np.random.RandomState(5)
    fringe(M, ((-64, 97, .058, .008, .1), (-47, 87, .064, -.03, .08), (-28, 72, .062, -.055, .07), (22, 66, .064, .06, .07), (42, 82, .068, .042, .08), (62, 96, .058, .004, .1)), l=1.17, top=((-34, 48, .056, -.05), (24, 46, .056, .05), (52, 56, .054, .03))); bang(M, -8, 75, .046, -.012, .0, 1, 1.19, .07)
    for s in (-1, 1): sidelock(M, s, 74, .34, .054, 1.17, nx(s > 0), .02)
    hb = lambda p: ('head', '~hair1', smooth(1.3, 1.1, p[1])) if p[1] > 1.05 else ('~hair1', '~hair2', smooth(1.02, .82, p[1]))
    for lay, (rr, yb) in enumerate(((1.08, .52), (1.18, .66), (1.24, .86), (1.26, 1.06))):
        for i, a in enumerate(np.linspace(78 + lay * 5, 282 - lay * 5, 10 - lay)):
            x = math.sin(math.radians(a)); q = S(a, 90 - lay * 5, rr + .02); w = .034 * (1 if i % 2 else -1); y = yb + .08 * r.rand() + .1 * x * x; slock(M, a * .92 + 14, 12, a, 90 - lay * 5, .092, 1.03 + lay * .02, rr + .02, more=[q + V(x * .045 + w, -.13, -.035), q + V(x * .06 - w, lerp(q[1], y, .62) - q[1], -.07), V(q[0] * 1.3 + w * 2, y, q[2] - .1)], key=nx(i + lay), bone=hb, n=22, prof=[.3, .9, 1, 1, .92, .74, .45, 0], sq=1.35)
    crown(M, .035, .04)
    M.tube([S(a, 58 - 4 * math.cos(math.radians(a) * 1.3), 1.3) + V(0, .03, 0) for a in np.linspace(-72, 72, 15)], .008, 'gold', 'head', m=6, n=30); gem(M, S(0, 57, 1.33) + V(0, .02, 0), .024, 'gR', 'head')
    for s in (-1, 1): c = at(s * 74, 58, 1.24, .02); M.tube([c, c + V(s * .055, .04, -.01), c + V(s * .075, .12, -.045)], [.03, .024, .001], 'gold', 'head', m=10, n=12); M.tube([c + V(0, -.03, 0), c + V(s * .04, -.03, -.03), c + V(s * .07, .01, -.08)], [.02, .016, .001], 'gold', 'head', m=8, n=10)      # 獅子の角かざり
    cloth(M, 'suit', blk, 192, 128, 6); torso(M, 'suit', True, 1.085, .74, .003)
    M.sx.update(brst=.5); metal(M, 'brst', 0x55384a, 224, 128, None, lambda p: (p.trim(0, .08, gold), p.trim(.88, .12, gold), p.line([(.36, .1), (.42, .7) + (.5, .86), (.58, .7) + (.64, .1)], gold, .03), p.star(.5, .42, .14, crim, 8, .55), p.star(.5, .42, .08, gold, 8, .5))); torso(M, 'brst', True, 1.055, .84, [.012, .024, .028, .02, .014], n=15); collar(M, 'colr', .05, .066, 1.06, 32); cloth(M, 'colr', crim, 96, 32, 0, lambda p: p.trim(0, .22, gold))
    cloth(M, 'coat', crim, 256, 160, 10, lambda p: (p.rect(0, 0, .03, 1, gold), p.rect(.97, 0, 1, 1, gold), p.trim(.91, .09, gold), [p.poly([((i + .5) / 10, .7), ((i + .8) / 10, .86), ((i + .2) / 10, .86)], gold, .9) for i in range(10)])); plain(M, 'coatIn', 0x4a1a28); skirt(M, 'coat', .81, .24, (.112, .094), (.25, .25), 8, .04, 'coatIn', arc=(180 + 52, 540 - 52), hem=lambda d: -.05 * (1 - abs(((d % 360) - 180) / 180)), n=13)
    metal(M, 'fld', 0x55384a, 64, 64, gold)
    for s in (-1, 1):
        for i in range(2): M.sheet([[(s * lerp(.03, .15, u) * (1 + i * .1), .795 - i * .055 - .11 * t + .02 * u * t, math.sqrt(max(0, 1 - (lerp(.03, .15, u) / .17) ** 2)) * (.115 + .03 * t + .012 * i)) for u in np.linspace(0, 1, 6)] for t in np.linspace(0, 1, 5)][::(1 if s < 0 else -1)], 'fld', '~skF' if i == 0 else ('~skR' if s > 0 else '~skL'), thick=.01)
    M.tex('belt', 192, 24, lambda p: (p.fill(0x5a3224), p.trim(.0, .2, gold), p.trim(.8, .2, gold))); band(M, .8, .044, 'belt', True, .022); buckle(M, .8, True, grow=.028, s=.028); gem(M, (0, .8, .128), .016, 'gR', 'hips')
    cloth(M, 'legw', blk, 64, 96, 4); legs(M, 'legw', (.084, .08, .07, .06, .056), .28, True); boots(M, 0x4a2a34, crim, top=.4, trim=gold, heel=.035, R=(.066, .062, .054, .05, .044), fold=False); metal(M, 'grv', 0x55384a, 96, 96, gold); [(leg(M, s, [.064, .066, .058, .05], 'grv', .33, .1, n=9, bone='shin' + LR(s)), M.ball((s * .088 * M.w, .385, .026), (.05, .058, .046), 'grv', 'shin' + LR(s), m=12, n=8)) for s in (-1, 1)]
    metal(M, 'paul', 0x55384a, 160, 80, None, lambda p: (p.trim(.78, .22, gold), p.line([(x, .1) for x in (0, 1)], gold, .03), [p.poly([(x, .3), (x + .03, .68), (x - .03, .68)], gold) for x in np.linspace(.08, .92, 8)]))
    for s in (-1, 1): dome(M, s, 'paul', (.1, .088, .1), (.158, 1.055, 0), 18); dome(M, s, 'paul', (.086, .07, .086), (.172, 1.0, 0), 25, (.2, .57)); sleeve(M, s, [.044, .046, .044, .04], 'suit', 1.0, .78); sleeve(M, s, [.06, .058, .048, .042], 'grv', .82, .66, bone='fore' + LR(s)); hand(M, s, 'dark', 1.05); M.tube([(s * .2, 1.13, 0), (s * .25, 1.19, -.01), (s * .27, 1.26, -.03)], [.022, .016, .001], 'gold', 'arm' + LR(s), m=8)
    cloth(M, 'cape', crim, 224, 192, 10, lambda p: (p.trim(.93, .07, gold), p.star(.5, .48, .2, gold, 8, .55), p.star(.5, .48, .14, crim, 8, .55), p.star(.5, .48, .07, gold, 8, .5))); cape(M, 'cape', 'coatIn', 1.08, .2, .16, .27, 7, .0, z0=.1, z1=.27); cloth(M, 'fur', 0xf2dcc0, 96, 48, 0, lambda p: [p.line([(x, .1 + .6 * p.r.rand()), (x + .02, .3 + .7 * p.r.rand())], 0xb8946e, .03, .7) for x in np.linspace(0, 1, 50)])
    if False: M.tube([(math.sin(a) * .135, 1.072 + .018 * math.cos(a), -.01 + math.cos(a) * .1) for a in np.radians(np.linspace(62, 298, 15))], .036, 'fur', 'chest', m=9, n=26, wave=lambda t, a: 1 + .16 * np.sin(a * 4 + t * 70))
    # 毛皮のえり、胸の宝石、腰布
    plain(M, 'furl', 0xfff0dc, bot=0xc8a07c)
    for k, (n, rx, rz, y, L) in enumerate(((20, .15, .112, 1.07, .08), (17, .124, .095, 1.1, .066))):
        for i in range(n): a = math.radians(lerp(46, 314, i / (n - 1))); d = V(math.sin(a), 0, math.cos(a)); c = V(d[0] * rx, y, d[2] * rz - .01); lock(M, [c + V(0, .02, 0), c + d * L * .5 + V(0, .012, 0), c + d * L + V(.01 * r.randn(), -.045, 0)], .034, 'furl', 'chest', center=(0, .98, 0), n=8, prof=[.6, 1, .8, .45, 0])
    gem(M, (0, .99, .152), .026, 'gR', 'chest'); [M.tube([(s * .115, 1.05, .09), (s * .06, 1.015, .138), (0, 1.0, .15)], .006, 'gold', 'chest', m=6, n=10) for s in (-1, 1)]
    cloth(M, 'sash', crim, 64, 128, 4, lambda p: (p.trim(.88, .12, gold), p.rect(0, 0, .1, 1, gold), p.rect(.9, 0, 1, 1, gold), p.star(.5, .5, .22, gold, 8, .5))); skirt(M, 'sash', .78, .44, (.128, .118), (.17, .2), 0, 0, 'coatIn', arc=(162, 198), n=10, m=9, bone='~skF')
    setup(M, 0xff7040, 0x8a6a78, gold); arm(M, 'axe', 0xff7040, style='single', r=.33, L=1.02); M.gloss.update(gold=1., trim=1., steel=1., axe=1., brst=.8, fld=.9, grv=.9, paul=.8, belt=.25, boot=.25); return M

def celes():
    navy, ice, white = 0x2f4fa0, 0x8fd8ff, 0xf6f9ff
    M = skeleton('celes', 1., EXPR + [('~pony1', 'head', (0, 1.52, -.2)), ('~pony2', '~pony1', (0, 1.22, -.33)), ('~pony3', '~pony2', (0, .92, -.33))], skirt_bones() + cape_bones(1.05)); M.res = 2; M.warp = physique(**PLANS['F']); basics(M, True)
    face2(M, 0xffeee8, 0x2a90e0, 0xa0f0ff, 0x7a9ac8, blush=.32, fem=True, tilt=.05, ew=1.02, shape='sharp', iris='snow', lash=.92, jaw=.95, brow_=(.001, .001, .7, 1.0, .002), mouth='lips', lipc=0xe88a98, ink=0x2a3a60)
    hair2(M, 0xc4d8f8, 0xf2faff, hi=0xffffff); scalp(M)
    fringe(M, ((-62, 93, .054, .01, .09), (-44, 86, .058, .014, .076), (-26, 81, .06, .022, .07), (-8, 76, .056, .03, .066), (12, 73, .06, .04, .064), (34, 79, .064, .034, .072), (57, 91, .056, .004, .09)), top=((-30, 56, .052, .03), (0, 52, .054, .04), (32, 54, .054, .036)))
    for s in (-1, 1): sidelock(M, s, 73, .31, .046, key=nx(s > 0))
    updo(M, (0, 1.52, -.2), np.linspace(64, 296, 15), w=.07, pull=(180, .35))
    pb = lambda p: ('head', '~pony1', smooth(1.55, 1.42, p[1])) if p[1] > 1.38 else (('~pony1', '~pony2', smooth(1.34, 1.1, p[1])) if p[1] > 1.06 else ('~pony2', '~pony3', smooth(1.0, .8, p[1]))); r = np.random.RandomState(8)
    for i in range(14): a = i * 2.399; k = .025 + .06 * i / 14; x, z = math.sin(a) * k, math.cos(a) * k; lock(M, [V(0, 1.52, -.2), V(x * .7, 1.58 + z * .3, -.3 + z * .5), V(x * 1.6, 1.4, -.4 + z), V(x * 2, 1.12, -.4 + z * 1.2), V(x * 2 + .02, .86, -.37 + z * 1.3), V(x * 2.4, .56 + .14 * r.rand(), -.36 + z * 1.4)], .066, nx(i), pb, n=20, center=(0, 1.1, -.37), prof=[.4, .8, 1, 1, .95, .75, .4, 0], sq=1.35)
    crown(M, .02, .025)
    ribbon(M, (0, 1.545, -.24), .16, 'rib', 'head', 1.4, d=-1); cloth(M, 'rib', navy, 48, 64, 3, lambda p: (p.trim(.82, .12, white), p.line([(0, .76), (1, .76)], GOLD, .03)))
    # 氷の結晶のかみかざり
    c = at(60, 58, 1.27, .02); N = norm(c - HC)
    for a, l in ((-1.3, .085), (-.6, .12), (0, .165), (.6, .12), (1.3, .085)): u = norm(V(math.sin(a), math.cos(a), 0) - N * .15); M.tube([c, c + u * l * .55, c + u * l], [.009, .019, .001], 'gB', 'head', m=5, n=5, glow=True, hard=True)
    M.ball(c + N * .012, .02, 'gold', 'head', m=10, n=7); M.tube([S(a, 57 - 4 * math.cos(math.radians(a) * 1.4), 1.29) + V(0, .02, 0) for a in np.linspace(-58, 58, 13)], .0055, 'gold', 'head', m=6, n=26)
    cloth(M, 'coat', navy, 224, 160, 7, lambda p: (p.poly([(.4, 0), (.6, 0), (.55, 1), (.45, 1)], white), p.line([(.4, 0), (.45, 1)], 0xd8e4f8, .035), p.line([(.6, 0), (.55, 1)], 0xd8e4f8, .035), [(p.line([(.425, .14 + i * .17), (.575, .14 + i * .17)], GOLD, .016), p.oval(.425 + i * .004, .14 + i * .17, .012, .018, GOLD), p.oval(.575 - i * .004, .14 + i * .17, .012, .018, GOLD)) for i in range(5)])); torso(M, 'coat', True, 1.085, .765, .01); cloth(M, 'jab', white, 64, 48, 5); ribbon(M, (0, 1.045, .098), .06, 'jab', 'chest', 1.2); gem(M, (0, 1.045, .118), .017, 'gB', 'chest'); collar(M, 'colr', .05, .064, 1.064, 22); cloth(M, 'colr', white, 96, 32, 0, lambda p: p.trim(0, .22, GOLD))
    cloth(M, 'slv', navy, 96, 128, 8, lambda p: (p.trim(.72, .06, GOLD), p.trim(.8, .2, white))); cloth(M, 'wgl', white, 48, 48, 2)
    for s in (-1, 1): sleeve(M, s, [.03, .06, .054, .048, .046, .05, .06], 'slv', 1.085, .7); hand(M, s, 'wgl'); sleeve(M, s, [.032, .031], 'wgl', .72, .65, n=4); dome(M, s, 'epa', (.074, .046, .08), (.148, 1.066, 0), 16); [M.tube([(s * (.15 + .062 * math.cos(q)), 1.05, .068 * math.sin(q)), (s * (.155 + .068 * math.cos(q)), .995, .074 * math.sin(q))], .0075, 'gold', 'arm' + LR(s), m=5, n=3) for q in np.linspace(-1.6, 1.6, 11)]
    M.sx.update(epa=.6, sk=.5); metal(M, 'epa', GOLD, 96, 48, None, lambda p: p.star(.5, .5, .25, 0x8fd8ff, 6, .35)); snow = lambda p, x, y, r_, c: [p.line([(x - math.sin(q) * r_ * p.h / p.w * p.sx, y - math.cos(q) * r_), (x + math.sin(q) * r_ * p.h / p.w * p.sx, y + math.cos(q) * r_)], c, .016) for q in (0, math.pi / 3, 2 * math.pi / 3)]
    cloth(M, 'sk', navy, 256, 112, 0, lambda p: ([p.grad([(0, dark(navy, .5), .0), (.75, dark(navy, .5), .65), (1, dark(navy, .5), 0)], horiz=True, box=(i / 16, 0, (i + 1) / 16, 1)) for i in range(16)], p.trim(.88, .1, white), p.rect(0, .82, 1, .84, GOLD), [snow(p, (i + .5) / 8, .64, .09, ice) for i in range(8)])); plain(M, 'skIn', 0x1c2c5c); skirt(M, 'sk', .8, .5, (.107, .088), (.25, .23), 16, .06, 'skIn'); cloth(M, 'fril', white, 192, 32, 9); skirt(M, 'fril', .6, .475, (.19, .175), (.245, .225), 16, .06, 'fril', n=5)
    M.tex('belt', 192, 24, lambda p: (p.fill(white), p.trim(0, .2, GOLD), p.trim(.8, .2, GOLD))); band(M, .8, .042, 'belt', True, .02); buckle(M, .8, True, grow=.026)
    thigh(M, y1=.35); cloth(M, 'spats', 0x1c2c5c, 32, 32, 0); torso(M, 'spats', True, .78, .6, .002, bone='hips'); boots(M, white, navy, top=.46, trim=GOLD, heel=.035, R=(.072, .066, .056, .053, .045), deco=lambda p: snow(p, .5, .25, .1, ice)); [M.ball((s * .088, .375, .045), (.03, .042, .02), 'epa', 'shin' + LR(s), m=10, n=7) for s in (-1, 1)]
    cloth(M, 'cape', white, 192, 192, 9, lambda p: (p.trim(.93, .07, GOLD), p.trim(.87, .035, navy), snow(p, .5, .5, .17, navy), snow(p, .5, .5, .09, ice), [snow(p, x, .76, .05, ice) for x in (.15, .32, .68, .85)])); plain(M, 'capeIn', ice); cape(M, 'cape', 'capeIn', 1.07, .36, .145, .26, 6, .1, z0=.105, z1=.32, tails=False)
    # 飾りひも、腰の結晶
    for k in range(3): M.tube([(.135, 1.055, .06), (.115, .985 - .028 * k, .12), (.06, .95 - .034 * k, .136), (.012, 1.01 - .02 * k, .122)], .0055, 'gold', 'chest', m=6, n=18)
    [M.tube([(.118 + d, .94, .11), (.12 + d, .88, .118)], [.006, .009], 'gold', 'chest', m=6, n=4) for d in (-.012, .012)]
    for s in (-1, 1):
        for a, l in ((-.45, .11), (0, .15), (.45, .11)): c = V(s * .135, .78, .05); u = norm(V(s * (.5 + a * .5), -1 + abs(a) * .4, .25 + a * .4)); M.tube([c, c + u * l * .5, c + u * l], [.009, .021, .001], 'gB', '~sk' + ('R' if s > 0 else 'L'), m=5, n=5, glow=True, hard=True)
    setup(M, 0x7fdcff, 0xe6f6ff); arm(M, 'sword', 0x7fdcff, style='ice', L=1.0, w=.052); M.gloss.update(gold=1., trim=1., steel=1., epa=1., blade=1., boot=.25); return M

def luxia():
    white, gold, pink, blond = 0xfdfcf8, 0xe8b64c, 0xff8fae, 0xffe08a
    M = skeleton('luxia', 1., EXPR + [(n, p, a) for s in (-1, 1) for n, p, a in (('~tw1' + LR(s), 'head', (s * .19, 1.47, -.07)), ('~tw2' + LR(s), '~tw1' + LR(s), (s * .3, 1.2, -.11)), ('~tw3' + LR(s), '~tw2' + LR(s), (s * .3, .92, -.11)))], skirt_bones() + cape_bones(1.05)); M.res = 2; M.warp = physique(**PLANS['F']); basics(M, True)
    face2(M, 0xffeadf, 0xe08a18, 0xffe878, 0xb87c28, blush=.6, fem=True, tilt=-.01, shape='round', iris='star', jaw=1.02, brow_=(.006, -.011, .74, .8, .005), mouth='open', ink=0x4e2c1c)
    hair2(M, 0xf6cf6a, 0xffd8c0, hi=0xfffbe0); scalp(M); r = np.random.RandomState(3)
    fringe(M, ((-61, 93, .054, .008, .088), (-42, 85, .058, -.014, .072), (-22, 80, .06, -.018, .064), (-2, 80, .054, .0, .08), (18, 80, .06, .018, .064), (39, 85, .058, .014, .072), (60, 93, .054, -.008, .088)), top=((-30, 55, .052, -.026), (0, 52, .052, .0), (30, 55, .052, .026))); spike(M, 14, 2, 20, .036, .19, (.3, .9, .2), da=34, l1=1.18, prof=PR)
    for s in (-1, 1):
        sidelock(M, s, 72, .27, .046, key=nx(s > 0), wave=.012); T = V(s * .19, 1.47, -.07); updo(M, T, [s * a for a in (72, 90, 108, 126, 144, 162, 178)], w=.066, pull=(s * 100, .4))
        tb = lambda p, s=s: ('~tw1' + LR(s), '~tw2' + LR(s), smooth(1.32, 1.1, p[1])) if p[1] > 1.02 else ('~tw2' + LR(s), '~tw3' + LR(s), smooth(1.0, .8, p[1]))
        for i in range(8):                                                                  # 縦ロール
            a = i * 2.399; k = .02 + .05 * i / 8; pts = [T]
            for t in np.linspace(.12, 1, 8): ph = a + t * 6.5 * s; kk = k * (1 + 1.3 * math.sin(math.pi * min(1, t * 1.1))) * (1.05 - t * .55); pts.append(T + V(s * (.14 * math.sin(min(1, t * 2.4) * math.pi / 2)) + math.sin(ph) * kk, .06 * math.sin(min(t * 4, 1) * math.pi) - .74 * t ** 1.15 * (1 - .12 * (i % 3) / 2), math.cos(ph) * kk - .035))
            lock(M, pts, .064, nx(i), tb, n=26, center=T + V(s * .12, -.35, -.035), prof=[.4, .9, 1, 1, .95, .8, .5, 0], sq=1.35)
        ribbon(M, T + V(s * .035, .03, .045), .12, 'rib', 'head', 1.5, rot=-s * .25)
        for i in range(5): c = at(s * 74, 62, 1.24, .02); M.tube([c, c + V(s * (.05 + .014 * i), .02 + .03 * i, -.02 - .014 * i), c + V(s * (.105 - .008 * i), .045 + .055 * i, -.05 - .026 * i)], [.014, .027, .001], 'feath', 'head', m=8, n=9, flat=.35, side=(0, 1, 1))     # つばさ
    nape(M, 0xf6cf6a); crown(M, .02, .025)
    cloth(M, 'rib', pink, 48, 64, 3, lambda p: p.trim(.8, .12, white)); plain(M, 'feath', 0xffffff, bot=0xf6d890); M.tube([S(a, 58 - 5 * math.cos(math.radians(a) * 1.4), 1.29) + V(0, .02, 0) for a in np.linspace(-60, 60, 15)], .007, 'gold', 'head', m=6, n=30); gem(M, S(0, 56, 1.31) + V(0, .02, 0), .023, 'gP', 'head'); gemtex(M, 'gP', 0xff7fa8)
    cloth(M, 'dress', white, 224, 128, 7, lambda p: (p.line([(.5, 0), (.5, 1)], 0xe0d8d0, .01), p.trim(.0, .07, gold))); torso(M, 'dress', True, 1.085, .765, .006)
    M.sx.update(brst=.5, sk=.5, paul=.6); metal(M, 'brst', 0xf4ecdc, 224, 112, None, lambda p: (p.trim(0, .1, gold), p.trim(.86, .14, gold), p.line([(.34, .1), (.42, .55) + (.5, .84), (.58, .55) + (.66, .1)], gold, .035), p.star(.5, .4, .17, gold, 8, .4), p.star(.5, .4, .08, pink, 4, .5))); torso(M, 'brst', True, 1.03, .85, [.012, .022, .026, .018, .014], n=13); collar(M, 'colr', .045, .064, 1.064, 0); cloth(M, 'colr', white, 96, 32, 0, lambda p: (p.trim(0, .22, gold), p.trim(.8, .2, pink)))
    cloth(M, 'puff', white, 128, 64, 8, lambda p: p.trim(.84, .16, pink)); metal(M, 'vam', 0xf4ecdc, 96, 96, gold, lambda p: p.star(.5, .5, .2, gold, 4, .35)); metal(M, 'paul', 0xf4ecdc, 128, 64, None, lambda p: (p.trim(.76, .24, gold), p.star(.5, .4, .25, gold, 4, .35)))
    for s in (-1, 1): sleeve(M, s, [.03, .074, .084, .074, .05], 'puff', 1.085, .9, n=13, wave=lambda t, a: 1 + .035 * np.cos(a * 9)); sleeve(M, s, [.034, .032, .03], 'skin', .92, .7); sleeve(M, s, [.05, .052, .044, .036], 'vam', .83, .66, bone='fore' + LR(s)); hand(M, s, 'puff'); dome(M, s, 'paul', (.082, .066, .084), (.152, 1.062, 0), 18); M.tube([(s * .19, 1.11, .0), (s * .245, 1.135, -.02), (s * .285, 1.19, -.05)], [.024, .022, .001], 'feath', 'arm' + LR(s), m=8, n=7, flat=.35, side=(0, 1, 1))
    sun = lambda p, n, y: [(p.star((i + .5) / n, y, .1, gold, 8, .4), p.oval((i + .5) / n, y, .008, .02, pink)) for i in range(n)]
    cloth(M, 'sk', white, 256, 128, 0, lambda p: ([p.grad([(0, 0xcfc0d8, .0), (.75, 0xcfc0d8, .8), (1, 0xcfc0d8, 0)], horiz=True, box=(i / 14, 0, (i + 1) / 14, 1)) for i in range(14)], p.trim(.88, .11, gold), p.rect(0, .82, 1, .845, pink), sun(p, 7, .64))); plain(M, 'skIn', 0xf2b8c8); skirt(M, 'sk', .805, .44, (.107, .088), (.265, .245), 14, .06, 'skIn', arc=(180 + 26, 540 - 26), hem=lambda d: -.09 * (1 - abs(((d % 360) - 180) / 180)), n=12, m=52); cloth(M, 'sk0', pink, 192, 64, 8, lambda p: p.trim(.86, .14, white)); skirt(M, 'sk0', .8, .52, (.1, .082), (.22, .2), 12, .06, 'skIn')
    metal(M, 'fld', 0xf4ecdc, 64, 64, gold); [M.sheet([[(s * lerp(.05, .155, u), .8 - .12 * t + .03 * abs(u - .5) * t * 2, math.sqrt(max(0, 1 - (lerp(.05, .155, u) / .175) ** 2)) * (.115 + .06 * t)) for u in np.linspace(0, 1, 6)] for t in np.linspace(0, 1, 5)][::(1 if s < 0 else -1)], 'fld', '~sk' + ('R' if s > 0 else 'L'), thick=.01) for s in (-1, 1)]
    M.tex('belt', 192, 24, lambda p: (p.fill(pink), p.trim(0, .2, gold), p.trim(.8, .2, gold))); band(M, .802, .044, 'belt', True, .02); gem(M, (0, .8, .122), .02, 'gP', 'hips'); buckle(M, .8, True, grow=.024, s=.026)
    thigh(M, y1=.3); cloth(M, 'spats', white, 32, 32, 0); torso(M, 'spats', True, .78, .6, .002, bone='hips'); boots(M, white, white, top=.42, trim=gold, heel=.025, R=(.068, .063, .055, .051, .045), fold=False); [(leg(M, s, [.062, .066, .058, .05], 'vam', .34, .1, n=9, bone='shin' + LR(s)), M.ball((s * .087, .39, .026), (.046, .055, .044), 'paul', 'shin' + LR(s), m=12, n=8), ribbon(M, (s * .135, .47, .01), .045, 'rib', 'leg' + LR(s), 1.)) for s in (-1, 1)]
    cloth(M, 'cape', white, 192, 192, 9, lambda p: (p.trim(.93, .07, gold), p.trim(.88, .03, pink), p.star(.5, .5, .2, gold, 8, .4), p.oval(.5, .5, .06, .06, white), p.star(.5, .5, .05, pink, 4, .5))); cape(M, 'cape', 'skIn', 1.07, .3, .145, .27, 6, 0, z0=.11, z1=.34)
    # 背中の大きなリボン、腰と足首のつばさ
    ribbon(M, (0, .83, -.225), .19, 'rib', 'hips', 1.3, d=-1)
    for s in (-1, 1):
        for i in range(4): c = V(s * .13, .79, -.02); M.tube([c, c + V(s * (.05 + .01 * i), -.03 - .028 * i, -.02 - .02 * i), c + V(s * (.13 - .014 * i), -.02 - .062 * i, -.05 - .035 * i)], [.014, .027, .001], 'feath', '~sk' + ('R' if s > 0 else 'L'), m=8, n=9, flat=.35, side=(0, 1, 1))
        for i in range(3): c = V(s * .125, .17, -.01); M.tube([c, c + V(s * (.03 + .006 * i), .02 + .024 * i, -.02), c + V(s * (.06 - .008 * i), .05 + .04 * i, -.05)], [.01, .019, .001], 'feath', 'shin' + LR(s), m=8, n=8, flat=.35, side=(0, 1, 1))
    gem(M, (0, 1.045, .115), .02, 'gP', 'chest')
    setup(M, 0xffe27a, 0xfff6e0, gold, 0xf6f0e6); arm(M, 'lance', 0xffe27a, style='wing', L=1.55); M.gloss.update(gold=1., trim=1., steel=1., brst=.8, paul=.8, vam=.8, fld=.9, belt=.3); return M

def shion():
    blk, violet, silver = 0x2c2745, 0x8a4fc8, 0xd9d3f5
    M = skeleton('shion', .98, EXPR + [], skirt_bones() + [('~scarf1', 'chest', (0, 1.06, -.09)), ('~scarf2', '~scarf1', (0, .9, -.22)), ('~scarf3', '~scarf2', (0, .7, -.31)), ('~scarf4', '~scarf3', (0, .5, -.34))]); M.res = 2; M.warp = physique(**dict(PLANS['1'], flare=.05)); basics(M, False)
    face2(M, 0xf9e6e0, 0x9a3ee0, 0xf0a0ff, 0x332c54, blush=.12, tilt=.08, eh=.94, shape='sharp', iris='slit', lash=.95, jaw=.94, cx=.082, brow_=(-.005, .008, 1.0, 1.04, -.001), mouth='flat', ink=0x1a1430, extra=lambda p: [stroke(p, [E(s * .108, .086), E(s * .13, .094), E(s * .15, .108)], [.001, .008, .001], violet, .9) for s in (-1, 1)])
    hair2(M, 0x3f3868, 0x9a62e0, hi=0xa8a0e0); scalp(M); r = np.random.RandomState(11)
    # 右目にかかる長い前髪
    fringe(M, ((-63, 94, .056, .004, .1), (-45, 85, .062, -.022, .082), (-26, 78, .062, -.028, .07), (-6, 78, .06, .02, .078), (15, 82, .066, .03, .092), (36, 87, .068, .024, .105), (58, 94, .058, -.008, .115)), top=((-34, 54, .054, -.03), (2, 51, .056, .044), (34, 54, .058, .04)))
    for s in (-1, 1): sidelock(M, s, 75, .17, .05, key=nx(s > 0))
    for j, (n, t0, t1, L, w, up, l1) in enumerate(((9, 98, 120, .11, .064, (0, -.7, -.05), 1.07), (8, 78, 104, .13, .074, (0, -.4, -.2), 1.12), (8, 54, 84, .14, .08, (0, -.1, -.3), 1.16), (7, 30, 60, .14, .084, (0, .2, -.35), 1.19), (5, 8, 34, .14, .084, (0, .5, -.35), 1.2))): [spike(M, lerp(80, 280, (i + .5 * (j % 2)) / (n - (0 if j % 2 else 1))), t0, t1 + r.randint(-5, 6), w, L * (.85 + .35 * r.rand()), up, nx(i + j), da=r.randint(-10, 11), l1=l1, out=.35, prof=PR, sq=1.35, sph=.55) for i in range(n)]
    for i, (a, da) in enumerate(((-66, -20), (64, 20), (-30, -24), (36, 24))): spike(M, a, 3, 48, .07, .13, (0, .4, -.35), nx(i), da=da, l1=1.18, out=.3, n=20, prof=TIP, sq=1.35, sph=.55)
    crown(M, .035, .04)
    cloth(M, 'inner', 0x4a4468, 192, 128, 0, lambda p: [p.line([(i / 16, 0), ((i + 2) / 16, 1)], 0x2c2745, .01) or p.line([(i / 16, 0), ((i - 2) / 16, 1)], 0x2c2745, .01) for i in range(-2, 19)]); torso(M, 'inner', False, 1.085, .74, .003)
    cloth(M, 'coat', blk, 256, 160, 9, lambda p: (p.rect(0, 0, .035, 1, violet), p.rect(.965, 0, 1, 1, violet), p.line([(.035, 0), (.035, 1)], silver, .009), p.line([(.965, 0), (.965, 1)], silver, .009), [p.line([(x, .3), (x + .05, .42), (x, .54)], violet, .016) for x in (.15, .8)])); jacket(M, 'coat', False, 17, 1.082, .76, .013, .018)
    cloth(M, 'tail', blk, 256, 160, 9, lambda p: (p.rect(0, 0, .03, 1, violet), p.rect(.97, 0, 1, 1, violet), p.trim(.93, .07, violet), p.oval(.5, .55, .06, .1, silver), p.oval(.525, .53, .05, .085, blk), [p.line([((i + .5) / 9, .75), ((i + .5) / 9, .93)], violet, .014) for i in range(9)])); plain(M, 'tailIn', 0x5a2f88); skirt(M, 'tail', .8, .26, (.115, .092), (.235, .24), 7, .045, 'tailIn', arc=(180 + 34, 540 - 34), hem=lambda d: -.09 * np.abs(np.sin(np.radians(d) * 1.5)) + .04, n=13, m=45)
    cloth(M, 'slv', blk, 96, 128, 7, lambda p: (p.trim(.84, .06, silver), p.trim(.9, .1, violet))); metal(M, 'vam', 0x5a5478, 96, 96, silver, lambda p: (p.oval(.5, .5, .16, .16, silver), p.oval(.56, .47, .14, .14, 0x5a5478))); cloth(M, 'wrp', 0x1f1b33, 48, 64, 0, lambda p: [p.line([(-.1, y), (1.1, y + .1)], 0x5a5478, .02) for y in np.linspace(-.1, 1, 8)])
    for s in (-1, 1): sleeve(M, s, [.03, .058, .056, .052, .054], 'slv', 1.085, .84, n=13); sleeve(M, s, [.036, .036, .034, .032], 'wrp', .86, .65); sleeve(M, s, [.046, .047, .041], 'vam', .8, .68, n=8, bone='fore' + LR(s)); hand(M, s, 'wrp'); dome(M, s, 'vam2', (.074, .062, .076), (.15, 1.052, 0), 20)
    metal(M, 'vam2', 0x5a5478, 96, 48, silver); cloth(M, 'pants', 0x35304f, 64, 96, 7); legs(M, 'pants', (.086, .086, .08, .072, .064), .27); boots(M, 0x2a2440, violet, top=.35, trim=silver, R=(.062, .058, .052, .048, .044), fold=False, deco=lambda p: [p.line([(.0, y), (1, y)], violet, .02) for y in (.3, .5, .7)]); [M.ball((s * .087, .37, .026), (.046, .05, .042), 'vam2', 'shin' + LR(s), m=12, n=8) for s in (-1, 1)]
    M.tex('belt', 192, 24, lambda p: (p.fill(0x4a3a6a), p.line([(0, .5), (1, .5)], silver, .1))); band(M, .8, .036, 'belt', False, .022); buckle(M, .8, False, grow=.028); band(M, .765, .026, 'belt', False, .032, tilt=-.03); [M.tube([(-.13 + .0 * i, .73 - i * .0, .05 - i * .035), (-.142, .66, .055 - i * .035)], [.007, .001], 'steel', '~skL', m=4, n=3) for i in range(4)]
    for s, a in ((-1, .5), (1, -.5)): C = V(0, .86, -.135); d = V(math.sin(a), math.cos(a), 0); M.tube([C - d * .16, C + d * .12], [.017, .021], 'dark', 'chest', m=8, n=4, flat=.6); M.tube([C + d * .12, C + d * .135], .026, 'steel', 'chest', m=8, n=2)
    cloth(M, 'scarf', violet, 192, 96, 14, lambda p: (p.trim(.9, .1, silver), p.rect(0, .8, 1, .83, silver))); scarf(M, 'scarf', 1.12, .012, .045)
    sb = lambda p: ('~scarf1', '~scarf2', smooth(.98, .84, p[1])) if p[1] > .8 else (('~scarf2', '~scarf3', smooth(.78, .62, p[1])) if p[1] > .58 else ('~scarf3', '~scarf4', smooth(.56, .44, p[1])))
    for x, l in ((-.045, 0), (.05, .12)): M.tube([(x * .5, 1.075, -.07), (x, 1.0, -.16), (x * 1.5, .84, -.25), (x * 2, .66 + l * .5, -.31), (x * 2.4, .48 + l, -.33), (x * 2.9, .3 + l, -.32)], [.026, .036, .044, .05, .055, .058], 'scarf', sb, m=10, n=20, flat=.16, side=(1, 0, 0), wave=lambda t, a: 1 + .1 * np.sin(a * 3 + t * 9))
    # 三日月の留め具、肩のとげ、羽のえり
    M.tube([V(math.sin(b) * .034, .985 + math.cos(b) * .034, .142) for b in np.linspace(.9, 5.4, 14)], [.002, .009, .012, .009, .002], 'steel', 'chest', m=8, n=18); gemtex(M, 'gV', 0xc07fff); gem(M, (.006, .985, .145), .016, 'gV', 'chest')
    plain(M, 'plume', 0x4a4078, bot=0x1c1830)
    for i in range(19): a = math.radians(lerp(58, 302, i / 18)); d = V(math.sin(a), 0, math.cos(a)); c = V(d[0] * .135, 1.07, d[2] * .1 - .01); lock(M, [c + V(0, .015, 0), c + d * .05 + V(0, .02, 0), c + d * .105 + V(0, -.03, 0)], .036, 'plume', 'chest', center=(0, .98, 0), n=8, prof=[.6, 1, .85, .5, 0])
    for s in (-1, 1): M.tube([(s * .195, 1.09, 0), (s * .235, 1.13, -.01), (s * .25, 1.2, -.025)], [.022, .015, .001], 'steel', 'arm' + LR(s), m=8, n=8); gem(M, (s * .175, 1.08, .066), .016, 'gV', 'arm' + LR(s))
    M.box((.148, .725, .055), (.052, .066, .048), 'belt', '~skR', bev=.25)
    setup(M, 0xc07fff, 0xcfc8ea, silver, 0x1f1b33); arm(M, 'dagger', 0xc07fff, (-1, 1), L=.56, curve_=.09, k=1.1); M.gloss.update(gold=1., trim=1., steel=1., blade=1., vam=.9, vam2=.8, belt=.3, boot=.3, shoe=.4); return M

REST = dict(riese=riese, toto=toto, igna=igna, nox=nox, valerie=valerie, celes=celes, luxia=luxia, shion=shion)
