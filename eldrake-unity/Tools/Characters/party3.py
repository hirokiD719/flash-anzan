"""カイ・オルド・イリス。部品は allen.py と party2.py、仕上げの金具は finish.py。"""
from party2 import *
from finish import pipe, panel, pantex, brooch, swag, chain, tress, rise, frill, frilltex, plumes, strap_leg, crossing
BACK = ((9, 98, 120, .10, .064, (0, -.7, -.05), 1.07), (8, 78, 104, .12, .074, (0, -.4, -.2), 1.12), (8, 54, 84, .14, .08, (0, -.05, -.35), 1.16), (7, 30, 60, .15, .084, (0, .25, -.4), 1.19), (5, 8, 34, .15, .084, (0, .6, -.35), 1.2))
def back_spikes(M, r, k=1.): [spike(M, lerp(80, 280, (i + .5 * (j % 2)) / (n - (0 if j % 2 else 1))), t0, t1 + r.randint(-5, 6), w, L * k * (.85 + .35 * r.rand()), up, nx(i + j), da=r.randint(-10, 11), l1=l1, out=.35, prof=TIP, sq=1.35, sph=.55) for j, (n, t0, t1, L, w, up, l1) in enumerate(BACK) for i in range(n)]
def waves(p, y, c, n=8, h=.09, w=.02): [p.line([(i / n, y), ((i + .25) / n, y - h) + ((i + .5) / n, y), ((i + .75) / n, y + h) + ((i + 1) / n, y)], c, w) for i in range(n)]
def fall(M, r, layers, n0, spread, bone, wave=.03, w=.09, keys=nx):
    """背中へ流れる長い髪。layers=(ふくらみ, すその高さ)。"""
    for lay, (rr, yb) in enumerate(layers):
        for i, a in enumerate(np.linspace(84 + lay * 6, 276 - lay * 6, n0 - lay)):
            x = math.sin(math.radians(a)); q = S(a, 92 - lay * 6, rr + .02); d = wave * (1 if i % 2 else -1); y = yb + .08 * r.rand() + .12 * x * x
            slock(M, a * .9 + 18, 12, a, 92 - lay * 6, w, 1.03 + lay * .02, rr + .02, more=[q + V(x * .03 + d, -.15, -.03), q + V(x * .05 - d, lerp(q[1], y, .62) - q[1], -.06), V(q[0] * spread + d * 2, y, q[2] - .09)], key=keys(i + lay) if lay or keys is nx else 'hairr', bone=bone, n=22, prof=[.32, .92, 1, 1, .94, .76, .46, 0], sq=1.35)
LONG = lambda p: ('head', '~hair1', smooth(1.3, 1.1, p[1])) if p[1] > 1.05 else ('~hair1', '~hair2', smooth(1.02, .82, p[1]))

def kai():
    navy, white, aqua, gold, tan, brown = 0x2b4186, 0xf8f8f6, 0x42d0ea, 0xf0b840, 0xe6ab80, 0x7a4a2c
    M = skeleton('kai', 1., EXPR + [('~hat1', 'head', (.19, 1.45, -.1)), ('~hat2', '~hat1', (.27, 1.3, -.15))], skirt_bones() + cape_bones(1.05)); M.res = 2; M.warp = physique(**PLANS['1']); basics(M, False)
    face2(M, tan, 0x1f86e6, 0x8af4ff, 0x1c8c96, blush=.28, tilt=.08, iris='wave', lash=1.02, brow_=(-.001, -.002, 1.15, 1.0, .003), mouth='fang', ink=0x15343e)
    hair2(M, 0x2caab4, 0xd4fbff, hi=0xd0ffff); scalp(M); r = np.random.RandomState(17); gemtex(M, 'gA', aqua)
    fringe(M, ((-62, 93, .056, .008, .085), (-43, 85, .062, -.024, .074), (-23, 79, .062, -.03, .068), (-3, 77, .058, .022, .08), (17, 77, .062, .034, .066), (38, 83, .062, .028, .074), (60, 92, .056, -.006, .09)))
    for s in (-1, 1): sidelock(M, s, 74, .15, .05, key=nx(s > 0))
    back_spikes(M, r, 1.1); [spike(M, a, 3, t, .072, .16, (.3, .55, -.2), nx(i), da=da, l1=1.2, out=.4, n=20, prof=TIP, sq=1.35, sph=.55) for i, (a, da, t) in enumerate(((-70, -22, 40), (64, 26, 40), (-26, 40, 26), (20, 50, 24), (150, 20, 30), (210, -20, 30)))]
    crown(M, .035, .04)
    # 白いバンダナ。右で結び、2本の先が風になびく
    cloth(M, 'bnd', white, 224, 48, 8, lambda p: (p.trim(.78, .12, 0x9ad8ee), p.trim(.08, .08, 0xd8e4ee))); A = np.linspace(0, 360, 49); P = np.array([[S(a, 63 - 6 * math.cos(math.radians(a)) + d, 1.30 + .02 * (1 - (d / 8) ** 2)) + V(0, .028, 0) for a in A] for d in (-8, -4, 0, 4, 8)]); M.grid(P, 'bnd', 'head', wrap=True)
    c = S(100, 64, 1.32) + V(0, .028, 0); M.ball(c, (.034, .036, .034), 'bnd', 'head', m=12, n=8); tb = lambda p: ('head', '~hat1', smooth(1.47, 1.4, p[1])) if p[1] > 1.36 else ('~hat1', '~hat2', smooth(1.34, 1.2, p[1]))
    for x, l in ((0, .30), (.05, .20)): M.tube([c, c + V(.06 + x, -.02, -.05), c + V(.10 + x, -l * .5, -.09), c + V(.15 + x * 1.4, -l, -.10)], [.02, .05, .055, .03], 'bnd', tb, m=10, n=16, flat=.16, side=(.3, 0, 1), wave=lambda t, a: 1 + .1 * np.sin(a * 3 + t * 9))
    brooch(M, S(30, 56, 1.36) + V(0, .03, 0), .024, 'gA', 'head', (.45, .5, .8), 8); plain(M, 'shell', 0xfff4e4, bot=0xf2c8a8); shell = lambda c, k, b: [M.tube([V(*c), V(*c) + V(math.sin(a) * k, -math.cos(a) * k, .004)], [k * .12, k * .3], 'shell', b, m=6, n=4) for a in np.linspace(-.8, .8, 5)]
    shell(c + V(.01, -.05, .03), .05, 'head')
    # 胸元の開いた白いシャツと、紺の船乗りの上着
    cloth(M, 'shirt', white, 192, 128, 12, lambda p: (p.poly([(.4, -.02), (.6, -.02), (.5, .52)], tan), p.line([(.4, -.02), (.5, .52), (.6, -.02)], 0xb8a890, .014))); torso(M, 'shirt', False, 1.09, .76, .004)
    cloth(M, 'vest', navy, 256, 160, 7, lambda p: (p.rect(0, 0, .045, 1, gold), p.rect(.955, 0, 1, 1, gold), p.trim(.93, .07, gold), waves(p, .83, white, 9, .1, .022), waves(p, .76, aqua, 9, .1, .012), [p.oval(f, .12 + i * .15, .014, .022, gold) for f in (.1, .9) for i in range(4)])); jacket(M, 'vest', False, 30, 1.082, .76, .014, .022); cloth(M, 'lap', navy, 64, 48, 2, lambda p: (p.trim(0, .12, gold), p.trim(.86, .14, gold))); lapels(M, 'lap')
    cloth(M, 'slv', white, 128, 96, 9, lambda p: p.trim(.84, .16, 0xe4dcd0)); M.tex('wr', 64, 48, lambda p: (p.fill(brown), p.trim(0, .16, gold), p.trim(.84, .16, gold), p.oval(.5, .5, .1, .16, aqua)))
    for s in (-1, 1): sleeve(M, s, [.03, .066, .068, .066, .07], 'slv', 1.085, .83, n=14); sleeve(M, s, [.036, .034, .032], 'skin', .87, .65); sleeve(M, s, [.043, .044, .042], 'wr', .745, .68, n=6, bone='fore' + LR(s)); hand(M, s, 'skin', 1.04)
    metal(M, 'epa', gold, 96, 48, None, lambda p: p.star(.5, .5, .22, aqua, 8, .4))
    for s in (-1, 1): dome(M, s, 'epa', (.084, .05, .088), (.152, 1.068, 0), 16); [M.tube([(s * (.155 + .068 * math.cos(q)), 1.05, .074 * math.sin(q)), (s * (.162 + .074 * math.cos(q)), .985, .08 * math.sin(q))], .008, 'gold', 'arm' + LR(s), m=5, n=3) for q in np.linspace(-1.6, 1.6, 11)]
    for k in range(3): M.tube([(.135, 1.055, .07), (.11, .97 - .03 * k, .128), (.06, .94 - .034 * k, .146), (.03, 1.0 - .02 * k, .14)], .006, 'gold', 'chest', m=6, n=18)
    chain(M, [(-.07, 1.08, .085), (-.045, 1.0, .125), (0, .965, .134), (.045, 1.0, .125), (.07, 1.08, .085)], 'chest', .0055, 15); shell((0, .962, .142), .036, 'chest')
    # 金の腰布、縄、羅針盤のバックル
    cloth(M, 'sash', gold, 192, 48, 8, lambda p: (p.trim(.0, .12, 0xfff0c0), waves(p, .55, 0xfff4d0, 10, .16, .04))); band(M, .80, .075, 'sash', False, .026); pantex(M, 'pan', gold, lambda p: (p.trim(.84, .16, 0xfff0c0), waves(p, .68, 0xffffff, 3, .05, .02), waves(p, .5, 0xfff0c0, 3, .05, .012))); [panel(M, 'pan', a, w, .80, y, (.146, .124), (.23, .215), .25, 'sash') for a, w, y in ((34, .055, .46), (52, .05, .56))]
    pantex(M, 'pan2', aqua, lambda p: waves(p, .7, 0xffffff, 3, .06, .03)); [panel(M, 'pan2', a, .052, .79, .42, (.14, .12), (.24, .225), .4, 'bnd') for a in (72, -76)]
    brooch(M, (0, .80, .142), .03, 'gA', 'hips', pet=8); plain(M, 'rope', 0xf0e0bc); [M.tube([(-.02, .79, .15), (-.09, y, .17), (-.155, .77, .07)], .0095, 'rope', 'hips', m=7, n=16) for y in (.70, .665, .63)]; shell((-.09, .65, .18), .042, '~skL')
    metal(M, 'spy', 0x8a5a34, 48, 96, gold); M.tube([(-.18, .74, .08), (-.215, .60, .02)], [.026, .034], 'spy', '~skL', m=10, n=5); M.box((-.165, .73, -.03), (.05, .075, .065), 'belt', '~skL', bev=.25); M.tex('belt', 192, 24, lambda p: (p.fill(brown), p.trim(0, .16, gold), p.trim(.84, .16, gold)))
    pts = []
    for q in np.linspace(0, 1, 13): yy = lerp(1.05, .84, q); a = math.radians(lerp(38, -36, q)); rx, rz, oz = trow(M, yy, False, .032); pts.append(V(math.sin(a) * rx, yy, oz + math.cos(a) * rz))
    M.tube(pts, .016, 'belt', spine, m=8, n=24, flat=.35, side=(-.7, .7, 0), sq=3)
    # ひざ下までのズボンとブーツ
    cloth(M, 'pants', 0x2a3768, 160, 160, 9, lambda p: (p.trim(.93, .07, gold), waves(p, .84, white, 6, .06, .02))); torso(M, 'pants', False, .8, .6, .005, bone='hips'); [leg(M, s, [.09, .094, .09, .088, .084], 'pants', .67, .30, n=15) for s in (-1, 1)]; [leg(M, s, [.05, .048, .046], 'skin', .33, .16) for s in (-1, 1)]
    boots(M, brown, 0x9a6640, top=.215, trim=gold, heel=.015, lace=0xf0e0bc, R=(.062, .058, .052, .048, .045)); [M.ball((s * .09, .225, .078), .014, 'shell', 'shin' + LR(s), m=8, n=6) for s in (-1, 1)]
    # 肩にかけた船長のコート
    cloth(M, 'cape', navy, 224, 192, 9, lambda p: (p.trim(.93, .07, gold), p.poly([(0, .74), (.12, .66) + (.25, .74), (.37, .82) + (.5, .74), (.62, .66) + (.75, .74), (.87, .82) + (1, .74), (1, .93), (0, .93)], white), waves(p, .74, gold, 2, .08, .016), waves(p, .84, aqua, 5, .05, .018), p.star(.5, .4, .17, gold, 8, .38), p.star(.5, .4, .07, aqua, 8, .5), p.rect(0, 0, .03, 1, gold), p.rect(.97, 0, 1, 1, gold))); cape(M, 'cape', 'bnd', 1.085, .24, .16, .29, 6, .0, z0=.105, z1=.36)
    [pipe(M, 'cape', sd, .009) for sd in ('bottom', 'left', 'right')]; pipe(M, 'vest', 'left', .007); pipe(M, 'vest', 'right', .007); [pipe(M, 'pants', 'bottom', .008, which=w) for w in (1, 2)]
    setup(M, aqua, trim=gold, grip=brown); M.bowc = 0x2a7fe4; arm(M, 'bow', aqua, (-1,), H=.68, style='flame'); plain(M, 'foam', 0xffffff, bot=0xa8ecff)
    for d in (-1, 1):                                                                        # 弓に立つ白波
        for y, k in ((.17, 1.), (.31, .85), (.45, .6)): wg(M, -1, [(0, d * y, .07), (0, d * (y + .03), .07 + .075 * k), (0, d * (y + .085), .07 + .07 * k), (0, d * (y + .075), .07 + .025 * k)], [.026 * k, .024 * k, .015 * k, .002], 'foam', n=14, flat=.6)
    M.gloss.update(gold=1., trim=1., steel=1., epa=1., spy=.8, boot=.25, belt=.3); return M

def iris():
    blk, crim, gold, wine = 0x33262f, 0xb02444, 0xd8a24c, 0x5c1a30
    M = skeleton('iris', .97, EXPR + [('~hair1', 'head', (0, 1.2, -.2)), ('~hair2', '~hair1', (0, .95, -.27))], skirt_bones() + cape_bones(1.05)); M.res = 2; M.warp = physique(**PLANS['F']); basics(M, True)
    face2(M, 0xffe9e2, 0xc22a7c, 0xffa0cc, 0x2c1c28, blush=.28, fem=True, tilt=.10, shape='sharp', iris='std', lash=1.12, jaw=.95, brow_=(.001, .002, .82, 1.0, .002), mouth='lips', lipc=0xd8566e, ink=0x22121c, extra=lambda p: p.oval(*E(.066, .062), .004, .004, 0x4a2a30))
    hair2(M, 0xb42a48, 0xff7088, key='hairr', hi=0xff9aa8); [M.rects.pop(k) for k in ('hairr2', 'hairrb')]; hair2(M, 0x40303e, 0x6a2a44, hi=0xb8a0c8); scalp(M); r = np.random.RandomState(23)
    fringe(M, ((-63, 97, .058, .006, .11), (-45, 88, .064, -.026, .088), (-26, 78, .062, -.042, .074), (20, 72, .064, .05, .07), (40, 83, .066, .036, .084), (62, 97, .058, .002, .11)), l=1.16, top=((-32, 50, .056, -.045), (26, 48, .056, .045))); bang(M, -4, 78, .048, .016, .0, 1, 1.18, .07)
    for s in (-1, 1): sidelock(M, s, 73, .36, .052, 1.17, nx(s > 0), .016); sidelock(M, s, 86, .30, .046, 1.13, 'hairr', .02)
    fall(M, r, ((1.05, .40), (1.14, .46), (1.21, .62), (1.25, .88)), 10, 1.5, LONG, .036, keys=lambda i: nx(i)); crown(M, .03, .035)
    k0 = len(M.parts)                                                                       # 大きく波うつ毛先。内側は深紅
    for i, (a, L, dx) in enumerate(((84, .70, .15), (110, .84, .17), (140, .94, .12), (180, 1.0, .08), (220, .94, .12), (250, .84, .17), (276, .70, .15))): x, z = math.sin(math.radians(a)), math.cos(math.radians(a)); q = S(a, 86, 1.33); o = V(x, 0, z * .6 - .3); tress(M, [S(a, 24, 1.15), S(a, 56, 1.29), q, q + o * .07 + V(0, -L * .3, 0), q + o * .05 + V(0, -L * .55, 0), q + o * (dx * .6) + V(0, -L * .8, 0), q + o * (dx + .1) + V(0, -L * .92, 0), q + o * (dx + .2) + V(0, -L * .88, 0)], .11, i, LONG, n=26, prof=[.35, .85, 1, .95, .82, .64, .42, .22, 0]); tress(M, [q - o * .05, q + o * .02 + V(0, -L * .35, 0), q + o * .1 + V(0, -L * .7, 0), q + o * (dx + .06) + V(0, -L * 1.0, 0)], .085, 0, LONG, n=20); [setattr(M.parts[-1], 'rect', 'hairr')]
    rise(M, k0, .03, .035)
    # 黒百合の髪かざりと、細い冠
    plain(M, 'lily', 0x4a2c4a, bot=0x1c1220); plain(M, 'lily2', 0x7a2a5a, bot=0x2a1428); gemtex(M, 'gM', 0xe83a90); c = S(62, 56, 1.36) + V(0, .03, 0); N = (.72, .45, .6); flower(M, c, .10, 'lily', 'gold', 'head', N, 6); flower(M, c + V(.012, .008, .01), .068, 'lily2', 'gold', 'head', N, 5); [M.tube([c, c + V(.03 + .012 * i, .03 - .012 * i, .05), c + V(.05 + .016 * i, .05 - .02 * i, .075)], [.003, .003, .006], 'gold', 'head', m=5, n=7) for i in range(3)]
    chain(M, [c + V(0, -.03, .01), c + V(.012, -.10, .02), c + V(.005, -.17, .03)], 'head', .006, 8, drop=('gM', .015)); M.tube([S(a, 58 - 4 * math.cos(math.radians(a) * 1.3), 1.34) + V(0, .03, 0) for a in np.linspace(-68, 58, 15)], .0065, 'gold', 'head', m=6, n=28); gem(M, S(0, 57, 1.37) + V(0, .02, 0), .021, 'gM', 'head', long=1.7)
    # 鎧とドレスを合わせた戦装束
    vine = lambda p, y, c, n=4: [(p.line([(i / n, y), ((i + .3) / n, y - .07) + ((i + .5) / n, y), ((i + .7) / n, y + .06) + ((i + 1) / n, y)], c, .013), p.star((i + .5) / n, y - .06, .05, c, 6, .35)) for i in range(n)]
    cloth(M, 'suit', blk, 96, 96, 6); torso(M, 'suit', True, 1.09, .74, .003); metal(M, 'brst', 0x54404e, 224, 128, None, lambda p: (p.trim(0, .08, gold), p.trim(.9, .1, gold), p.line([(.34, .1), (.42, .6) + (.5, .88), (.58, .6) + (.66, .1)], gold, .03), p.line([(.44, .30), (.57, .52)], 0x2a1c26, .02), p.line([(.46, .52), (.55, .34)], 0x2a1c26, .014), p.star(.5, .7, .07, crim, 4, .5))); M.sx.update(brst=.5, paul=.6); torso(M, 'brst', True, 1.06, .84, [.008, .016, .018, .010, .006], n=15); cloth(M, 'colr', wine, 96, 32, 0, lambda p: p.trim(0, .24, gold)); collar(M, 'colr', .055, .066, 1.062, 24)
    metal(M, 'grv', 0x54404e, 96, 96, gold, lambda p: p.poly([(.5, .25), (.6, .5), (.5, .75), (.4, .5)], crim)); metal(M, 'paul', 0x54404e, 160, 80, None, lambda p: (p.trim(.78, .22, gold), [p.poly([(x, .3), (x + .03, .68), (x - .03, .68)], gold) for x in np.linspace(.08, .92, 8)]))
    for s in (-1, 1): sleeve(M, s, [.03, .046, .042, .040, .038], 'suit', 1.08, .74); sleeve(M, s, [.052, .049, .042, .038], 'grv', .82, .66, bone='fore' + LR(s)); hand(M, s, 'dark')
    [dome(M, -1, 'paul', (q, q * .84, q), (x, y, 0), rot, v) for q, x, y, rot, v in ((.10, .155, 1.055, 18, (0, .56)), (.088, .17, 1.0, 25, (.2, .57)), (.076, .18, .955, 30, (.2, .57)))]; dome(M, 1, 'paul', (.08, .066, .082), (.15, 1.055, 0), 18)
    M.tube([(-.2, 1.12, 0), (-.25, 1.17, -.02), (-.275, 1.25, -.05)], [.022, .017, .001], 'gold', 'armL', m=8, n=9)
    plain(M, 'crimIn', 0x7a1a34); cloth(M, 'gown', crim, 224, 128, 0, lambda p: ([p.grad([(0, wine, 0), (.75, wine, .8), (1, wine, 0)], horiz=True, box=(i / 12, 0, (i + 1) / 12, 1)) for i in range(12)], p.trim(.93, .07, gold), vine(p, .84, 0xf0b868, 7))); skirt(M, 'gown', .8, .17, (.112, .094), (.30, .29), 12, .07, 'crimIn', arc=(180 + 38, 540 - 38), hem=lambda d: -.03 + .10 * (abs(((d % 360) - 180) / 180)) ** 2, n=14, m=60, curve_=1.3)
    cloth(M, 'over', blk, 224, 112, 8, lambda p: (p.trim(.9, .1, gold), vine(p, .74, gold, 6), p.rect(0, 0, .025, 1, gold), p.rect(.975, 0, 1, 1, gold))); skirt(M, 'over', .81, .40, (.122, .104), (.262, .25), 9, .06, 'crimIn', arc=(180 + 52, 540 - 52), hem=lambda d: -.10 * np.abs(np.sin(np.radians(d) * 2)), n=12, m=54)
    metal(M, 'pan', 0x54404e, 80, 128, None, lambda p: (p.star(.5, .3, .15, gold, 6, .35), p.poly([(.5, .5), (.62, .64), (.5, .84), (.38, .64)], crim))); [panel(M, 'pan', a, .052, .80, .50, (.142, .122), (.225, .215), .5, 'crimIn') for a in (-112, -62, 62, 112)]
    cloth(M, 'front', crim, 64, 128, 4, lambda p: (p.trim(.9, .1, gold), p.rect(0, 0, .09, 1, gold), p.rect(.91, 0, 1, 1, gold), p.star(.5, .45, .3, gold, 6, .35), p.star(.5, .45, .12, crim, 6, .5), p.star(.5, .72, .12, gold, 4, .35))); skirt(M, 'front', .8, .30, (.128, .112), (.17, .235), 0, 0, 'crimIn', arc=(158, 202), m=8, n=12, curve_=1.2, bone='~skF')
    M.tex('belt', 192, 24, lambda p: (p.fill(0x4a2c34), p.trim(0, .2, gold), p.trim(.8, .2, gold))); band(M, .8, .044, 'belt', True, .024); brooch(M, (0, .8, .138), .026, 'gM', 'hips', pet=6); [swag(M, s * 10, s * 66, .785, .055, .058, r=.006, n=14, drop=('gM', .014)) for s in (-1, 1)]
    cloth(M, 'legw', blk, 64, 96, 4); legs(M, 'legw', (.078, .074, .064, .056, .052), .28, True); boots(M, 0x3a2a32, crim, top=.42, trim=gold, heel=.035, R=(.066, .062, .054, .05, .044), fold=False); [(leg(M, s, [.064, .066, .058, .05], 'grv', .34, .1, n=9, bone='shin' + LR(s)), M.ball((s * .088 * M.w, .39, .026), (.05, .06, .046), 'grv', 'shin' + LR(s), m=12, n=8), brooch(M, (s * .092, .395, .078), .014, 'gM', 'shin' + LR(s), pet=4), leg(M, s, [.077, .078, .073], 'grv', .56, .47, n=7, bone='leg' + LR(s))) for s in (-1, 1)]
    # 花びらのように裂けたマント
    cloth(M, 'cape', crim, 192, 160, 9, lambda p: (p.trim(.94, .06, gold), vine(p, .84, 0xf0b868, 5), [p.poly([(.5, .5), (.5 + math.sin(a) * .13 - math.cos(a) * .05, .5 - math.cos(a) * .13), (.5 + math.sin(a) * .22, .5 - math.cos(a) * .25), (.5 + math.sin(a) * .13 + math.cos(a) * .05, .5 - math.cos(a) * .13)], gold, .9) for a in np.linspace(0, 2 * math.pi, 7)[:-1]])); cape(M, 'cape', 'crimIn', 1.075, .30, .15, .30, 6, .14, z0=.105, z1=.36, tails=True)
    [pipe(M, 'cape', sd, .009) for sd in ('bottom', 'left', 'right')]; [pipe(M, n, 'bottom', .008) for n in ('gown', 'over')]; [pipe(M, 'over', sd, .007) for sd in ('left', 'right')]; [pipe(M, 'gown', sd, .007) for sd in ('left', 'right')]; [pipe(M, 'brst', sd, .008) for sd in ('top', 'bottom')]; brooch(M, (0, 1.045, .125), .022, 'gM', 'chest', pet=6)
    # 黒百合の槍
    setup(M, 0xff4a9c, 0x6a5264, gold, 0x2a1e28); arm(M, 'lance', 0xff4a9c, style='plain', L=1.6); C = V(*M.pos('weapon')) + V(0, 0, 1.12)
    for ring_, (n, L, o, t) in enumerate(((6, .17, .10, 'lily'), (5, .12, .055, 'lily2'))): [M.tube([C, C + V(math.sin(a) * o * .6, math.cos(a) * o * .6, L * .45), C + V(math.sin(a) * o * 1.5, math.cos(a) * o * 1.5, L * .8), C + V(math.sin(a) * o * 2.1, math.cos(a) * o * 2.1, L * .55)], [.012, .036, .03, .001], t, 'weapon', m=8, n=12, flat=.3, side=(math.cos(a), -math.sin(a), 0)) for a in np.linspace(0, 2 * math.pi, n + 1)[:-1] + ring_ * .5]
    M.gloss.update(gold=1., trim=1., steel=1., brst=.85, grv=.9, paul=.85, pan=.8, blade=1., belt=.25, boot=.35); return M

def ordo():
    white, gold, navy, sky, plat = 0xfdf9ee, 0xe8b850, 0x2c3672, 0x9ad4f4, 0xe6dccb
    M = skeleton('ordo', .98, EXPR + [('~hair1', 'head', (0, 1.2, -.2)), ('~hair2', '~hair1', (0, .95, -.25))], skirt_bones(.8) + cape_bones(1.05)); M.res = 2; M.warp = physique(**dict(PLANS['1'], flare=.05)); basics(M, False)
    face2(M, 0xfdeade, 0xd8941c, 0xfff098, 0xa89a84, blush=.16, tilt=.03, eh=.94, shape='std', iris='ring', lash=.85, jaw=.94, brow_=(.004, -.004, .74, .98, .003), mouth='smile', ink=0x5a4434)
    hair2(M, plat, 0xffffff, hi=0xffffff); scalp(M); r = np.random.RandomState(31)
    fringe(M, ((-63, 97, .054, .004, .11), (-45, 88, .06, -.024, .09), (-26, 79, .06, -.04, .074), (18, 73, .062, .046, .07), (38, 82, .064, .036, .084), (61, 96, .056, .002, .11)), l=1.15, top=((-30, 51, .054, -.042), (24, 49, .054, .042))); bang(M, -5, 80, .042, -.012, .0, 1, 1.17, .06)
    for s in (-1, 1): sidelock(M, s, 73, .30, .046, 1.14, nx(s > 0), .014)
    fall(M, r, ((1.05, 1.06), (1.12, 1.08), (1.17, 1.12)), 10, .75, 'head', .012, .082)
    # うなじでゆるく束ね、腰まで流れる髪
    for i, (x, y) in enumerate(((0, .42), (-.06, .5), (.06, .46), (-.11, .62), (.11, .58), (0, .7))): tress(M, [S(180, 88, 1.1), (x * .4, 1.16, -.27), (x * .8, 1.02, -.27), (x * 1.5, .86, -.31), (x * 1.3, y + .16, -.31), (x * 1.8, y + .04, -.37), (x * 2.6 + .02, y, -.42)], .078, i, LONG, n=26, c=(0, 1.0, -.1))
    M.tube([(0, 1.115, -.262), (0, 1.075, -.27)], [.05, .052], 'gold', '~hair1', m=12, n=3); cloth(M, 'rib', 0xc0344a, 48, 64, 3, lambda p: p.trim(.8, .14, gold)); ribbon(M, (0, 1.10, -.315), .10, 'rib', '~hair1', 1.6, d=-1); crown(M, .03, .035)
    # 丸い眼鏡
    fzz = lambda x, y: face_z(x, y) + .020
    for s in (-1, 1): Y = CHIN + .148; M.tube([(s * .087 + math.sin(a) * .066, Y + math.cos(a) * .062, float(fzz(s * .087 + math.sin(a) * .05, Y)) + .004) for a in np.linspace(0, 2 * math.pi, 25)], .0048, 'gold', 'head', m=6, n=32, cap=(False, False)); M.tube([(s * .152, Y + .008, float(fzz(.14, Y))), (s * .188, Y + .012, .05), (s * .196, Y + .01, -.04)], .0042, 'gold', 'head', m=5, n=8)
    M.tube([(-.022, CHIN + .154, float(fzz(.02, CHIN + .15)) + .004), (0, CHIN + .162, float(fzz(0, CHIN + .15)) + .010), (.022, CHIN + .154, float(fzz(.02, CHIN + .15)) + .004)], .0044, 'gold', 'head', m=5, n=8); chain(M, [(.19, CHIN + .15, .04), (.215, CHIN + .06, .03), (.2, CHIN + .0, .0)], 'head', .004, 9)
    # 星図のケープと、白と金の法衣
    star = lambda p, n, y0, y1, s=.045: [p.star(p.r.rand(), lerp(y0, y1, p.r.rand()), s * (.4 + p.r.rand()), gold if i % 3 else 0xffffff, 4, .3) for i in range(n)]
    def chart(p, n=4): [(p.oval((i + .5) / n, .5, .42 / n, .24, gold, .9, 0, .008), p.line([((i + .2) / n, .62), ((i + .4) / n, .38), ((i + .62) / n, .55), ((i + .82) / n, .36)], gold, .007, .9)) for i in range(n)]
    leaf = lambda p, y, n=6, c=gold: [(p.line([(i / n, y), ((i + .25) / n, y - .06) + ((i + .5) / n, y), ((i + .75) / n, y + .05) + ((i + 1) / n, y)], c, .012), p.poly([((i + .5) / n, y - .10), ((i + .56) / n, y - .03), ((i + .5) / n, y + .02), ((i + .44) / n, y - .03)], c)) for i in range(n)]
    cloth(M, 'robe', white, 224, 160, 8, lambda p: (p.poly([(.42, 0), (.58, 0), (.56, 1), (.44, 1)], navy), p.line([(.42, 0), (.44, 1)], gold, .024), p.line([(.58, 0), (.56, 1)], gold, .024), [p.star(.5, .16 + i * .2, .04, gold, 4, .35) for i in range(4)])); torso(M, 'robe', False, 1.085, .77, .012); cloth(M, 'col', white, 96, 48, 0, lambda p: p.trim(0, .24, gold)); collar(M, 'col', .06, .068, 1.058, 26, .02)
    plain(M, 'skyIn', sky, 5, 64, 64); M.sx.update(skrt=.55, robe=.6, front=1.4); cloth(M, 'skrt', white, 256, 160, 10, lambda p: (p.trim(.93, .07, gold), leaf(p, .82, 8), p.rect(0, 0, .025, 1, gold), p.rect(.975, 0, 1, 1, gold))); skirt(M, 'skrt', .81, .15, (.118, .094), (.275, .26), 9, .06, 'skyIn', arc=(180 + 20, 540 - 20), curve_=1.2, n=14); cloth(M, 'front', navy, 64, 128, 4, lambda p: (p.trim(.9, .1, gold), p.rect(0, 0, .1, 1, gold), p.rect(.9, 0, 1, 1, gold), [p.star(.5, y, .13, gold, 4, .32) for y in (.2, .45, .7)])); skirt(M, 'front', .8, .22, (.114, .092), (.18, .225), 0, 0, 'skyIn', arc=(156, 204), m=8, n=12, curve_=1.2)
    cloth(M, 'slv', white, 160, 128, 8, lambda p: (p.trim(.88, .12, gold), leaf(p, .72, 5)))
    from physique import ARM0
    def furi(s, k, tex, y0, **kw):                                                            # 後ろへ長くたれる袖（ミレイと同じ作り）
        y = np.linspace(y0, .652, 18); q = (1.08 - y) / (1.08 - .652); f = lambda v: np.interp(q, np.linspace(0, 1, 6), v); M.ring(np.stack([s * (np.interp(y, ARM0[:, 0], ARM0[:, 1]) + .004), y, f([0, 0, -.004, -.022, -.05, -.072])], 1), f([.03, .06, .06, .056, .054, .054]) * k, f([.03, .06, .064, .084, .112, .134]) * k, tex, arm_b(s), 20, 2.3, **kw)
    for s in (-1, 1): furi(s, 1, 'slv', 1.085, cap=(True, False)); furi(s, .95, 'skyIn', .88, flip=False, line=0., glow=.5); sleeve(M, s, [.036, .034, .031], 'suitn', .84, .67); hand(M, s, 'skin')
    plain(M, 'suitn', navy); y = np.array([1.09, 1.065, 1.02, .965, .915]); cloth(M, 'shoul', navy, 288, 96, 7, lambda p: (star(p, 14, .12, .75, .05), chart(p, 6), p.trim(.86, .14, gold))); M.ring(np.stack([y * 0, y, y * 0 - .002], 1), [.092, .145, .188, .212, .226], [.084, .112, .136, .154, .164], 'shoul', 'chest', 44, 2, (180 + 26, 540 - 26), lambda t, a: 1 + .035 * t * np.cos(a * 8))
    cloth(M, 'cape', navy, 224, 192, 9, lambda p: (star(p, 26, .08, .86, .035), [p.oval(.5, .5, k, k * .9, gold, .95, 0, .009) for k in (.12, .22, .32)], [p.line([(.5, .5), (.5 + math.sin(a) * .32, .5 - math.cos(a) * .29)], gold, .006, .8) for a in np.linspace(0, 2 * math.pi, 9)[:-1]], p.star(.5, .5, .10, 0xffe9a8, 8, .35), p.trim(.93, .07, gold))); cape(M, 'cape', 'skyIn', 1.05, .22, .15, .29, 6, .0, z0=.115, z1=.36)
    gemtex(M, 'gS', 0x4ab8ff); brooch(M, (0, 1.045, .134), .025, 'gS', 'chest', pet=8); [brooch(M, (s * .10, 1.04, .108), .015, 'gR', 'chest', (s * .5, 0, 1), 4) for s in (-1, 1)]; [chain(M, [(s * .09, 1.02, .118), (s * .05, .985, .148), (s * .01, 1.02, .145)], 'chest', .005, 9) for s in (-1, 1)]
    M.tex('belt', 192, 24, lambda p: (p.fill(0x7a4a30), p.trim(0, .18, gold), p.trim(.82, .18, gold))); band(M, .8, .04, 'belt', False, .024); brooch(M, (0, .8, .138), .024, 'gR', 'hips', pet=6); swag(M, 12, 74, .795, .06, .062, False, r=.0058, n=16, drop=('gS', .015)); swag(M, -74, -12, .795, .05, .062, False, r=.0058, n=15)
    M.tex('book', 64, 64, lambda p: (p.fill(0x7a3c28), p.trim(0, .12, gold), p.trim(.88, .12, gold), p.rect(0, 0, .1, 1, gold), p.rect(.9, 0, 1, 1, gold), p.star(.5, .5, .24, gold, 8, .4))); M.box((-.168, .70, .055), (.05, .115, .095), 'book', '~skL', bev=.1); plain(M, 'page', 0xfff6da); M.box((-.168, .70, .06), (.038, .102, .098), 'page', '~skL', bev=.1)
    pantex(M, 'pan', sky, lambda p: (leaf(p, .7, 2), p.star(.5, .4, .14, gold, 8, .35))); [panel(M, 'pan', a, .05, .80, .30, (.144, .122), (.285, .27), .35, 'skyIn') for a in (-140, -58, 58, 140)]
    thigh(M, 'suitn', .2); boots(M, 0x7a4a30, 0xa06a40, top=.28, trim=gold, R=(.056, .054, .05, .046, .044))
    for n, sides in (('skrt', ('bottom', 'left', 'right')), ('cape', ('bottom', 'left', 'right')), ('shoul', ('bottom', 'left', 'right')), ('front', ('bottom',))): [pipe(M, n, sd, .009 if sd == 'bottom' else .007) for sd in sides]
    [pipe(M, 'slv', 'bottom', .008, which=w) for w in (0, 1)]
    # 星の輪がめぐる水晶の杖
    setup(M, 0x58c0ff, trim=gold, grip=0x7a5030); arm(M, 'staff', 0x58c0ff, style='moon', L=1.0); C = V(*M.pos('weapon')) + V(0, 0, 1.02)
    M.grid(np.array([[C + V(math.sin(a) * w, math.cos(a) * w, z) for a in np.linspace(0, 2 * math.pi, 7)] for z, w in ((.17, .001), (.07, .062), (-.05, .055), (-.12, .001))]), 'orb', 'weapon', wrap=True, hard=True, glow=True)
    for t, R in ((.5, .19), (-.7, .21)): M.tube([C + V(math.cos(a) * R, math.sin(a) * R * math.cos(t), math.sin(a) * R * math.sin(t) + .01) for a in np.linspace(0, 2 * math.pi, 33)], .0085, 'trim', 'weapon', m=6, n=40, cap=(False, False)); M.ball(C + V(R * .7, R * .7 * math.cos(t), R * .7 * math.sin(t)), .018, 'orb', 'weapon', m=8, n=6, glow=True)
    M.gloss.update(gold=1., trim=1., steel=1., orb=.8, boot=.25, belt=.3); return M

NEW = dict(kai=kai, iris=iris, ordo=ordo)
