"""ミレイ・フィオ・ガルド（作り込み版）。顔と髪の部品は allen.py、体形は physique.py。"""
from allen import *
from physique import physique, PLANS

BLUNT = [.42, .9, 1.0, 1.0, 1.0, .96, .82]
def start(name, w, plan, hair, extra): M = skeleton(name, w, EXPR + hair, extra); M.res = 2; M.warp = physique(**PLANS[plan]); return M

def mirei():
    white, blue, aqua, pale = 0xf8faff, 0x2f6fc8, 0x62b4ea, 0xc4ecff; gold = 0xe9b44c
    M = start('mirei', 1., 'F', [('~hair1', 'head', (0, 1.2, -.19)), ('~hair2', '~hair1', (0, .95, -.22)), ('~sideL', 'head', (-.18, 1.2, .06)), ('~sideR', 'head', (.18, 1.2, .06))], skirt_bones() + [('~bow', 'hips', (0, .84, -.1))]); basics(M, True)
    drop = lambda p, x, y, k, c: p.poly([(x, y - k), (x + k * .62, y + k * .1) + (x + k * .3, y + k * .62), (x, y + k * .66), (x - k * .3, y + k * .62) + (x - k * .62, y + k * .1), (x, y - k)], c)
    face2(M, 0xffeadf, 0x2a74d6, 0x7fd8ff, 0x3f7fb8, blush=.6, fem=True, tilt=-.06, shape='droop', iris='wave', mouth='small', brow_=(.004, -.014, .66, .86, .003), jaw=.98, ink=0x24365e, extra=lambda p: [p.oval(*E(s * .118, .098), .004, .004, 0xffffff, .5) for s in (-1, 1)])
    hair2(M, aqua, pale, hi=0xe6f8ff); scalp(M); r = np.random.RandomState(2)
    # 切りそろえた前髪、頬にそう横髪、胸までの細い束
    for i, (a, w, dx, d) in enumerate(((-60, .052, .004, .082), (-41, .055, -.004, .070), (-21, .056, -.004, .066), (0, .054, .0, .070), (20, .056, .004, .066), (40, .055, .004, .070), (60, .052, -.004, .082))): bang(M, a, 79, w, dx, .0, i, 1.15 + .02 * (i % 2), d, prof=BLUNT)
    for i, (a, t, w, dx) in enumerate(((-30, 54, .046, -.022), (4, 50, .042, .012), (34, 54, .046, .022))): bang(M, a, t, w, dx, .012, i + 1, 1.22, .05, 8)
    for s in (-1, 1):
        sb = lambda p, s=s: ('head', '~side' + LR(s), smooth(1.24, 1.12, p[1])); q = S(s * 72, 94, 1.15)
        slock(M, s * 56, 40, s * 72, 94, .05, 1.08, 1.15, more=[q + V(s * .008, -.09, .014), q + V(s * .004, -.175, .02)], key='hair', prof=BLUNT, sq=1.35, n=16)
        slock(M, s * 66, 30, s * 88, 94, .056, 1.07, 1.14, more=[q + V(s * .03, -.12, -.05), q + V(s * .036, -.26, -.03), q + V(s * .012, -.42, .02), q + V(s * .0, -.52, .03)], bone=sb, key='hair2', n=22, prof=[.4, .9, 1, .92, .8, .66, .5, .3, 0], sq=1.35)
        c = q + V(s * .026, -.33, -.012); M.tube([c + V(0, .014, 0), c - V(0, .014, 0)], [.036, .036], 'gold', '~side' + LR(s), m=12, n=3, flat=.8, side=(1, 0, 0)); gem(M, c + V(s * .006, 0, .034), .011, 'gB', '~side' + LR(s))
    hb = lambda p: ('head', '~hair1', smooth(1.28, 1.1, p[1])) if p[1] > 1.06 else ('~hair1', '~hair2', smooth(1.02, .85, p[1]))
    for lay, (rr, yb, n, w) in enumerate(((1.08, .50, 9, .088), (1.15, .60, 8, .09), (1.2, .74, 6, .086))):
        for i, a in enumerate(np.linspace(96 + lay * 10, 264 - lay * 10, n)):
            x = math.sin(math.radians(a)); q = S(a, 92 - lay * 6, rr + .02); y = yb + .05 * r.rand() + .1 * abs(x) ** 2; slock(M, a * .9 + 18, 14, a, 92 - lay * 6, w, 1.03, rr + .02, more=[q + V(x * .015, -.16, -.016), V(q[0] * 1.16, y + .16, q[2] - .05), V(q[0] * 1.3 + .02 * r.randn(), y, q[2] - .035 - .03 * r.rand())], key=nx(i + lay), bone=hb, n=20, prof=[.36, .92, 1, 1, .96, .8, .48, .0], sq=1.35)
    crown(M, .03, .03)
    # 髪かざり: 大きな青いリボンと睡蓮、細い金の輪
    cloth(M, 'sashb', blue, 48, 64, 3, lambda p: (p.trim(.8, .12, white), p.line([(0, .74), (1, .74)], gold, .03))); plain(M, 'petal', 0xffffff, bot=0xffc4dc); plain(M, 'pist', 0xffd35a)
    for s in (-1, 1): ribbon(M, S(s * 66, 62, 1.21) + V(0, .02, 0), .115, 'sashb', 'head', 1.2, rot=-s * .5, d=.7)
    q = S(-56, 58, 1.27) + V(0, .03, 0); flower(M, q, .062, 'petal', 'pist', 'head', (-.7, .45, .7), 7); flower(M, q + V(-.006, .006, .006), .04, 'petal', 'pist', 'head', (-.7, .45, .7), 5)
    q = S(56, 58, 1.27) + V(0, .03, 0); gem(M, q, .026, 'gB', 'head', long=1.6)
    M.tube([S(a, 60 - 5 * math.cos(math.radians(a) * 1.4), 1.235) for a in np.linspace(-58, 58, 13)], .006, 'gold', 'head', m=6, n=26); gem(M, S(0, 58, 1.265), .02, 'gB', 'head', long=1.6)
    # ---- 巫女の衣 ----
    wave = lambda p, y, c, k=6, w=.022: [p.line([(i / k, y), ((i + .25) / k, y - .09) + ((i + .5) / k, y), ((i + .75) / k, y + .09) + ((i + 1) / k, y)], c, w) for i in range(k)]
    cloth(M, 'top', white, 224, 128, 9, lambda p: (p.poly([(.36, -.05), (.5, .62), (.64, -.05)], 0xffeadf), p.line([(.35, -.05), (.52, .66)], blue, .055), p.line([(.65, -.05), (.48, .66)], blue, .055), p.line([(.33, -.05), (.5, .7)], gold, .014), p.line([(.67, -.05), (.5, .7)], gold, .014), [drop(p, x, .5, .07, aqua) for x in (.3, .7)])); torso(M, 'top', True, 1.082, .76, .008)
    cloth(M, 'cape1', white, 224, 64, 7, lambda p: (p.trim(.8, .2, blue), p.line([(0, .76), (1, .76)], gold, .03), wave(p, .6, aqua, 10, .03))); y = np.array([1.1, 1.085, 1.05, 1.0, .965]); M.ring(np.stack([y * 0, y, y * 0 - .002], 1), [.062, .098, .15, .184, .198], [.056, .078, .104, .124, .134], 'cape1', 'chest', 40, 2, (180 + 26, 540 - 26), lambda t, a: 1 + .03 * t * np.cos(a * 9))
    cloth(M, 'chok', blue, 96, 24, 0, lambda p: (p.trim(0, .2, gold), p.trim(.8, .2, gold))); M.ring(np.array([(0, 1.128, -.004), (0, 1.1, -.004)]), [.052, .056], [.05, .054], 'chok', 'chest', 20); gem(M, (0, 1.09, .064), .016, 'gB', 'chest')
    cloth(M, 'wide', white, 192, 128, 8, lambda p: (p.trim(.86, .14, blue), p.line([(0, .84), (1, .84)], gold, .02), wave(p, .74, aqua, 5), wave(p, .66, pale, 5), [drop(p, (i + .5) / 5, .5, .06, pale) for i in range(5)])); plain(M, 'wideIn', 0x9fd4f4)
    from physique import ARM0
    def furi(s, k, tex, y0, **kw):
        """袂のある袖。後ろへ長くのばし、ひじを曲げると下へ垂れる。"""
        y = np.linspace(y0, .652, 18); t = (1.08 - y) / (1.08 - .652); f = lambda v: np.interp(t, np.linspace(0, 1, 6), v); cx = np.interp(y, ARM0[:, 0], ARM0[:, 1])
        M.ring(np.stack([s * (cx + .004), y, f([0, 0, -.004, -.026, -.062, -.092])], 1), f([.03, .058, .06, .058, .06, .064]) * k, f([.03, .058, .064, .09, .128, .158]) * k, tex, arm_b(s), 20, 2.3, **kw)
    for s in (-1, 1): furi(s, 1, 'wide', 1.08, cap=(True, False)); furi(s, .95, 'wideIn', .88, flip=False, line=0., glow=.5); sleeve(M, s, [.034, .032, .03, .028], 'skin', .85, .65); hand(M, s, w=.95); sleeve(M, s, [.034, .036], 'gold', .7, .68, n=3)
    cloth(M, 'sash', blue, 192, 32, 5, lambda p: (p.trim(0, .14, gold), p.trim(.84, .16, gold), [drop(p, x, .5, .18, aqua) for x in np.linspace(.05, .95, 10)])); band(M, .845, .09, 'sash', True, .018); ribbon(M, (0, .86, -.125), .19, 'sashb', '~bow', 1.6, d=-1)
    plain(M, 'cord', 0xffe7a8); band(M, .845, .016, 'cord', True, .034); gem(M, (0, .848, .124), .026, 'gB', 'chest'); [M.tube([(s * .012, .84, .126), (s * .03, .77, .142), (s * .022, .69, .16)], [.006, .005, .006], 'cord', '~skF', m=6, n=8) for s in (-1, 1)]; [M.ball((s * .022, .682, .161), (.014, .018, .014), 'gold', '~skF', m=10, n=7) for s in (-1, 1)]
    cloth(M, 'sk', blue, 288, 128, 0, lambda p: ([p.grad([(0, dark(blue, .55), .0), (.7, dark(blue, .55), .6), (1, dark(blue, .55), .0)], horiz=True, box=(i / 14, 0, (i + 1) / 14, 1)) for i in range(14)], p.trim(.9, .1, white), p.rect(0, .87, 1, .89, gold), wave(p, .79, white, 14), wave(p, .72, aqua, 14, .014), [drop(p, (i + .5) / 14, .58, .05, pale) for i in range(14)])); plain(M, 'skin2', 0x2a4a86)
    skirt(M, 'sk', .815, .32, (.103, .085), (.27, .25), 14, .06, 'skin2', curve_=1.25); cloth(M, 'frill', white, 160, 32, 20); skirt(M, 'frill', .36, .285, (.244, .226), (.262, .243), 28, .05, 'skin2', n=5, m=84)
    cloth(M, 'over', white, 256, 96, 6, lambda p: (p.trim(.86, .14, blue), p.line([(0, .84), (1, .84)], gold, .025), wave(p, .74, aqua, 9), wave(p, .64, pale, 9))); skirt(M, 'over', .818, .54, (.112, .094), (.226, .208), 8, .05, 'wideIn', arc=(180 + 26, 540 - 26), hem=lambda d: -.11 * (1 - abs(((d % 360) - 180) / 180)))
    thigh(M, y1=.05); M.tex('sock', 64, 64, lambda p: (p.fill(white), p.trim(0, .12, blue), p.line([(0, .15), (1, .15)], gold, .03), p.folds(0xb8c4dd, 5, .5))); [leg(M, s, [.062, .061, .052, .044], 'sock', .3, .05, bone='shin' + LR(s)) for s in (-1, 1)]; M.tex('geta', 32, 32, lambda p: p.fill(blue)); [shoe(M, s, 'geta', 'gold', .018) for s in (-1, 1)]
    for s in (-1, 1): ribbon(M, (s * .09, .135, .055), .045, 'sashb', 'shin' + LR(s), .7)
    setup(M, 0x5fc4ff, grip=0xf2f4ff); arm(M, 'staff', 0x5fc4ff, style='drop'); M.gloss.update(gold=1., trim=1., orb=.8, sash=.2); return M

def fio():
    green, cream, brown, blond = 0x35985a, 0xf8efd8, 0x74462a, 0xf0b850; lime, gold = 0xcfe88a, 0xe9b44c
    M = start('fio', .97, 'F', [('~pony1', 'head', (0, 1.5, -.2)), ('~pony2', '~pony1', (0, 1.25, -.33))], skirt_bones() + cape_bones(1.04)); basics(M, True)
    face2(M, 0xffe6d0, 0x239a58, 0x9af07a, 0xa8702c, blush=.5, fem=True, tilt=.05, shape='cat', iris='slit', lash=.95, brow_=(.003, -.005, .78, .95, .005), mouth='open', ears='elf', ink=0x47291a, extra=lambda p: [p.oval(*E(s * x, y), .0035, .0035, 0xd08a62, .8) for s in (-1, 1) for x, y in ((.09, .083), (.104, .09), (.116, .082))])
    hair2(M, blond, 0xffe9a0, hi=0xfff4cc); M.tex('hairb', 48, 96, lambda p: (p.grad([(0, dark(blond, .9)), (1, dark(blond, .78))]), p.folds(dark(blond, .62), 8, .6))); scalp(M); r = np.random.RandomState(6)
    # 横へ流した前髪と、長めの横髪
    for i, (a, t, w, dx, d) in enumerate(((-64, 93, .056, .008, .095), (-46, 84, .06, -.024, .078), (-27, 79, .062, -.03, .066), (-9, 76, .058, -.03, .062), (10, 77, .06, .03, .070), (30, 79, .064, .034, .072), (52, 88, .06, .016, .086))): bang(M, a, t, w, dx, .0, i, 1.15 + .03 * (i % 2), d)
    for i, (a, t, w, dx) in enumerate(((-24, 55, .052, -.035), (12, 53, .05, .03), (40, 56, .05, .03))): bang(M, a, t, w, dx, .012, i + 1, 1.22, .055, 8)
    for s in (-1, 1): q = S(s * 74, 96, 1.14); slock(M, s * 58, 42, s * 74, 96, .046, 1.08, 1.14, more=[q + V(s * .012, -.1, .012), q + V(s * .004, -.2, .02), q + V(-s * .012, -.29, .034)], key=nx(s > 0), prof=[.42, .9, 1, .92, .74, .5, .25, 0], sq=1.35, n=18)
    updo(M, (0, 1.5, -.2), np.linspace(60, 300, 15), w=.07, pull=(180, .35)); pb = lambda p: ('head', '~pony1', smooth(1.52, 1.4, p[1])) if p[1] > 1.36 else ('~pony1', '~pony2', smooth(1.34, 1.12, p[1]))
    for i in range(12): a = i * 2.399; k = .03 + .06 * (i / 12); x, z = math.sin(a) * k, math.cos(a) * k; lock(M, [V(0, 1.5, -.2), V(x * .8, 1.56 + z * .3, -.3 + z * .5), V(x * 1.7, 1.4, -.41 + z), V(x * 2.3, 1.16, -.42 + z * 1.2), V(x * 2.2 + .03 * r.randn(), .88 + .14 * r.rand(), -.35 + z * 1.3)], .068, nx(i), pb, n=18, center=(0, 1.3, -.38), prof=[.4, .85, 1, 1, .85, .5, .0], sq=1.35)
    crown(M, .02, .025)
    M.tex('ptie', 96, 32, lambda p: (p.fill(green), p.trim(0, .2, gold), p.trim(.8, .2, gold))); M.tube([(0, 1.53, -.185), (0, 1.545, -.255)], [.05, .054], 'ptie', 'head', m=16, n=4, cap=(False, False)); plain(M, 'leaf', 0x6fd06a, bot=0x2f7a3f); plain(M, 'petal', 0xffffff, bot=0xffe08a); plain(M, 'pist', 0xffb63a)
    def leaf(c, d, L, bone='head', w=.03, up=(0, 0, 1)): c, d = V(*c), norm(V(*d)); M.tube([c, c + d * L * .45 + V(0, .006, 0), c + d * L], [.007, w, .001], 'leaf', bone, m=8, n=9, flat=.28, side=np.cross(d, V(*up)))
    for d, L in (((-.2, 1, -.1), .15), ((.7, .9, .0), .15), ((-.9, .6, .0), .13), ((1, .25, .1), .11)): leaf((0, 1.585, -.2), d, L)
    # こめかみの葉と小花
    for s in (-1, 1):
        q = S(s * 62, 60, 1.2) + V(0, .02, 0); [leaf(q, d, .085, up=(s, .3, .4), w=.022) for d in ((s * .2, .9, -.6), (s * .1, .2, -1), (s * .1, -.5, -.8))]
        if s < 0: flower(M, q + V(-.012, .004, .012), .042, 'petal', 'pist', 'head', (-.8, .4, .5), 5)
    # ---- 狩人の服 ----
    cloth(M, 'blouse', cream, 192, 128, 9, lambda p: (p.line([(.5, 0), (.5, .4)], 0xc9b48a, .012), [p.oval(.5, .1 + i * .1, .008, .013, gold) for i in range(3)], [p.poly([(x, .16), (x + .03, .26) + (x, .4), (x - .03, .26) + (x, .16)], lime, .9) for x in (.38, .62)])); torso(M, 'blouse', True, 1.085, .76, .004)
    cloth(M, 'puff', cream, 128, 96, 9, lambda p: (p.trim(.82, .18, green), p.line([(0, .8), (1, .8)], gold, .025))); cloth(M, 'glove', brown, 96, 96, 3, lambda p: (p.trim(0, .12, gold), p.poly([(.5, .2), (.6, .42) + (.5, .72), (.4, .42) + (.5, .2)], green), p.line([(.5, .24), (.5, .68)], lime, .016), [p.line([(q, .2), (q, .9)], dark(brown, .55), .02) for q in (.25, .75)]))
    for s in (-1, 1): sleeve(M, s, [.028, .072, .09, .086, .07, .046], 'puff', 1.085, .86, n=16, wave=lambda t, a: 1 + .045 * np.cos(a * 9)); sleeve(M, s, [.034, .032, .03], 'skin', .88, .7); sleeve(M, s, [.044, .05, .044, .036], 'glove', .79, .655); hand(M, s, 'glove', .98)
    cloth(M, 'corset', brown, 224, 96, 5, lambda p: (p.trim(0, .1, light(brown, .3)), p.trim(.88, .12, gold), [p.line([(x, .1), (x, .88)], dark(brown, .6), .014) for x in (.3, .38, .62, .7)], [(p.line([(.45, y), (.55, y + .12)], cream, .02), p.line([(.55, y), (.45, y + .12)], cream, .02)) for y in (.16, .32, .48, .64)], [(p.poly([(x, .24), (x + .05, .48) + (x, .76), (x - .05, .48) + (x, .24)], green), p.line([(x, .3), (x, .72)], lime, .012)) for x in (.2, .8)])); torso(M, 'corset', True, .955, .78, .016, n=12)
    cloth(M, 'tunic', green, 288, 96, 8, lambda p: ([p.line([(i / 9 + .055, .2), (i / 9 + .055, .95)], light(green, .35), .012) for i in range(9)], [p.line([(i / 9 + .055, y), (i / 9 + .055 + d * .025, y - .1)], light(green, .3), .008) for i in range(9) for y in (.45, .62, .78) for d in (-1, 1)], p.trim(.9, .1, lime))); plain(M, 'tunicIn', dark(green, .6)); leafhem = lambda k: (lambda d: k * np.cos(np.radians(d) * 9))
    cloth(M, 'under', cream, 160, 32, 18); skirt(M, 'under', .72, .53, (.13, .11), (.226, .204), 18, .05, 'tunicIn', n=6, m=72); skirt(M, 'tunic', .8, .56, (.106, .086), (.235, .213), 9, .06, 'tunicIn', hem=leafhem(.04), m=54); skirt(M, 'tunic', .805, .635, (.112, .092), (.212, .19), 9, .06, 'tunicIn', hem=leafhem(-.04), m=54)
    M.tex('belt', 192, 24, lambda p: (p.grad([(0, light(brown, .4)), (1, dark(brown, .7))]), [p.oval(x, .5, .006, .14, gold) for x in np.linspace(.02, .98, 18)])); band(M, .785, .036, 'belt', True, .026, tilt=.014); buckle(M, .785, True, grow=.032, s=.024); M.tex('pouch', 64, 64, lambda p: (p.grad([(0, light(brown, .3)), (1, dark(brown, .75))]), p.line([(0, .42), (1, .42)], dark(brown, .45), .04), p.oval(.5, .42, .07, .07, gold)))
    M.box((.15, .735, .06), (.062, .076, .05), 'pouch', '~skR', bev=.25); leaf((-.12, .79, .1), (-.4, -1, .25), .13, '~skF', .03)
    thigh(M, y1=.3); cloth(M, 'short', dark(brown, .7), 64, 64, 3); torso(M, 'short', True, .78, .6, .004, bone='hips'); [leg(M, s, [.084, .086], 'short', .67, .59, n=6) for s in (-1, 1)]; leg(M, 1, [.071, .073, .071], 'belt', .5, .482, n=4, bone='legR')
    boots(M, 0x84532f, green, top=.42, lace=cream, R=(.068, .062, .054, .05, .044), trim=gold); [leaf((s * .14, .395, .03), (s * .9, .5, .1), .085, 'shin' + LR(s), .022, up=(0, .3, 1)) for s in (-1, 1)]
    cloth(M, 'cape', green, 160, 128, 7, lambda p: (p.trim(.88, .12, lime), p.line([(0, .86), (1, .86)], gold, .016), [(p.poly([(x, .5), (x + .05, .64) + (x, .82), (x - .05, .64) + (x, .5)], light(green, .4), .9), p.line([(x, .54), (x, .8)], green, .01)) for x in np.linspace(.12, .88, 6)])); cape(M, 'cape', 'tunicIn', 1.05, .56, .14, .24, 5, -.08, z0=.08, z1=.17, n=14)
    cloth(M, 'hoodc', green, 160, 48, 5, lambda p: (p.trim(.8, .2, lime), p.line([(0, .78), (1, .78)], gold, .04))); scarf(M, 'hoodc', 1.24, -.012); gemtex(M, 'gG', 0x63e08a); gem(M, (0, 1.045, .13), .021, 'gG', 'chest'); [leaf((s * .012, 1.045, .125), (s, -.15, .1), .075, 'chest', .02) for s in (-1, 1)]
    # 革の肩当て（弓を持つ左腕）と矢筒
    metal(M, 'spaul', 0x9a6238, 96, 64, gold, lambda p: p.poly([(.5, .2), (.6, .45) + (.5, .75), (.4, .45) + (.5, .2)], green)); dome(M, -1, 'spaul', (.092, .072, .09), (.15, 1.055, 0), 22, (0, .55))
    M.tube([(.11, .8, -.13), (.03, 1.12, -.17)], [.044, .05], 'corset', 'chest', m=12, n=6); plain(M, 'fea', 0xff9a4a, bot=0xffffff); [M.tube([(.03 + dx, 1.1, -.17 + dz), (.012 + dx, 1.19, -.178 + dz)], .0045, 'gold', 'chest', m=5, n=2) or M.tube([(.018 + dx, 1.16, -.176 + dz), (.006 + dx, 1.23, -.18 + dz)], [.013, .015], 'fea', 'chest', m=4, n=2, flat=.2) for dx, dz in ((0, 0), (.024, .01), (-.022, .008), (.005, -.022))]
    setup(M, 0x7ff0a0); M.bowc = 0x8a5a34; arm(M, 'bow', 0x7ff0a0, (-1,), style='leaf'); M.gloss.update(gold=1., trim=1., corset=.25, glove=.3, spaul=.45, boot=.25, shoe=.35, belt=.25); return M

def gald():
    gold, iron, navy, hairc = 0xd8a94e, 0x8f9bb2, 0x34456e, 0x5e4334
    M = start('gald', 1.32, 'G', [], skirt_bones() + cape_bones(1.05)); basics(M, False); M.sx.update(plate=.36, paul=.6)
    def beard(p):
        c = mix(hairc, 0x000000, .12); o = [E(-.2, .15), E(-.17, .082) + E(-.09, .076), E(-.036, .083) + E(0, .079), E(.036, .083) + E(.09, .076), E(.17, .082) + E(.2, .15), E(.22, -.05), E(-.22, -.05)]; p.poly(o, c)
        [p.line([E(x, .076 - abs(x) * .04), E(x * .9, .015)], dark(c, .72), .006, .7) for x in np.linspace(-.15, .15, 15)]; p.oval(*E(0, .0595), .06, .032, mix(0xf6d2b2, 0xe0a07c, .35)); [p.poly([E(s * .002, .078), E(s * .03, .088) + E(s * .056, .062), E(s * .03, .072) + E(s * .002, .071)], c) for s in (-1, 1)]
        p.line([E(.128, .235), E(.118, .19)], 0xc07860, .008, .9); p.line([E(.112, .118), E(.104, .1)], 0xc07860, .008, .9)      # 右目の古傷
    face2(M, 0xf6d2b2, 0x7a4a26, 0xe0a450, hairc, blush=.12, tilt=-.03, eh=.92, ew=.92, shape='stern', iris='pin', cx=.082, brow_=(-.013, .004, 1.75, 1.06, .0), mouth='calm', jaw=1.16, extra=beard)
    hair2(M, hairc, 0x94704f, hi=0xb8957a); scalp(M, front=56); r = np.random.RandomState(4)
    for i, (a, t, w, dx, d) in enumerate(((-60, 82, .058, .006, .05), (-38, 68, .06, -.03, .046), (-16, 66, .058, -.03, .06), (8, 63, .058, .034, .044), (30, 66, .06, .036, .05), (56, 80, .058, .008, .05))): bang(M, a, t, w, dx, .012, i, 1.17, d)
    for i, (a, da) in enumerate(((-52, -14), (-20, -16), (14, 14), (46, 16))): spike(M, a, 2, 40, .068, .12, (.1, .5, -.4), nx(i), da=da, l1=1.17, out=.3, n=20, prof=TIP, sq=1.35, sph=.55)
    for j, (n, t0, t1, L, w, l1) in enumerate(((8, 96, 118, .06, .062, 1.08), (8, 74, 100, .09, .07, 1.12), (7, 48, 80, .11, .076, 1.15), (6, 22, 58, .12, .08, 1.17), (5, 4, 34, .13, .08, 1.18))): [spike(M, a, t0, t1 + r.randint(-4, 5), w, L, (0, .25, -.4), nx(i + j), da=r.randint(-8, 9), l1=l1, out=.4, prof=PR, sq=1.35, sph=.55) for i, a in enumerate(np.linspace(84, 276, n))]
    for s in (-1, 1): q = S(s * 80, 100, 1.08); slock(M, s * 66, 48, s * 80, 100, .05, 1.07, 1.1, more=[q + V(s * .004, -.05, .012), q + V(-s * .012, -.1, .03)], n=12, prof=PR, sq=1.35)
    crown(M, .03, .03)
    for k, (n, y0, L, w) in enumerate(((9, .052, .095, .034), (6, .034, .085, .032))):                                            # あごひげの房
        for i in range(n): x = (i - (n - 1) / 2) * .235 / (n - 1); z = .150 - 2.4 * x * x + k * .008; lock(M, [V(x, CHIN + y0 + abs(x) * .28, z - .012), V(x * .97, CHIN + y0 - L * .45 + abs(x) * .3, z + .006), V(x * .72, CHIN + y0 - L + abs(x) * .34, z - .012)], w, nx(i + k), n=10, sq=1.35, prof=[.5, .95, 1, .7, .4, 0])
    # ---- 重い鎧 ----
    cloth(M, 'gamb', navy, 192, 128, 0, lambda p: [p.line([(i / 14, 0), ((i + 3) / 14, 1)], dark(navy, .6), .01) or p.line([(i / 14, 0), ((i - 3) / 14, 1)], dark(navy, .6), .01) for i in range(-3, 18)]); torso(M, 'gamb', False, 1.085, .7, .004); legs(M, 'gamb', (.088, .086, .078, .07, .066))
    sun = lambda p, x, y, k: (p.star(x, y, k, light(gold, .25), 8, .55), p.oval(x, y, k * .3, k * .48, 0xfff3c4), p.oval(x, y, k * .2, k * .32, 0xff7a3a))
    metal(M, 'plate', iron, 288, 176, None, lambda p: (p.trim(0, .07, gold), p.trim(.9, .1, gold), p.line([(.5, 0), (.5, 1)], dark(iron, .6), .01), p.line([(.26, .08), (.34, .58) + (.5, .84), (.66, .58) + (.74, .08)], gold, .034), p.line([(.29, .08), (.37, .5) + (.5, .7), (.63, .5) + (.71, .08)], dark(iron, .65), .01), [p.line([(.5 + s * .1, .16), (.5 + s * .2, .12), (.5 + s * .17, .3), (.5 + s * .1, .34)], light(iron, .5), .008) for s in (-1, 1)], p.poly([(.5, .12), (.56, .24), (.552, .5), (.5, .7), (.448, .5), (.44, .24)], gold), p.poly([(.5, .17), (.545, .27), (.538, .48), (.5, .64), (.462, .48), (.455, .27)], navy), p.star(.5, .39, .1, light(gold, .25), 8, .55), p.oval(.5, .39, .012, .05, 0xff7a3a), [p.oval(x, .95, .006, .014, 0xfff0c8) for x in np.linspace(.03, .97, 22)])); torso(M, 'plate', False, 1.07, .83, [.012, .034, .042, .034, .028, .02], n=16)
    metal(M, 'fauld', iron, 160, 48, None, lambda p: (p.trim(.74, .26, gold), [p.oval(x, .4, .01, .06, 0xfff0c8) for x in np.linspace(.04, .96, 9)]))
    for i, y in enumerate((.83, .785, .74)): skirt(M, 'fauld', y, y - .07, (.118 + i * .012, .102 + i * .012), (.146 + i * .016, .13 + i * .016), 0, 0, 'dark', n=5, m=28, bone='hips')
    M.tex('belt', 192, 24, lambda p: (p.grad([(0, 0x9a6a44), (1, 0x4a2c1c)]), p.line([(0, .16), (1, .16)], 0xd9a878, .05), p.line([(0, .84), (1, .84)], 0xd9a878, .05))); band(M, .825, .042, 'belt', False, .052); buckle(M, .825, False, grow=.064, s=.036); gem(M, V(0, .825, trow(M, .825, False, .064)[1] + .006), .02, 'gR', 'hips', long=1.)
    def tab(p): p.grad([(0, navy), (1, dark(navy, .8))]); p.folds(dark(navy, .5), 5, .5); p.rect(0, 0, .08, 1, gold); p.rect(.92, 0, 1, 1, gold); p.trim(.88, .12, gold); p.star(.5, .52, .2, light(gold, .25), 8, .55); p.oval(.5, .52, .07, .05, 0xff7a3a); [p.poly([(.5, y), (.6, y + .05), (.5, y + .1), (.4, y + .05)], gold) for y in (.2, .72)]
    M.tex('tab', 96, 128, tab); skirt(M, 'tab', .77, .4, (.146, .132), (.176, .206), 0, 0, 'gamb', arc=(150, 210), n=10, m=12, bone='~skF')
    metal(M, 'paul', iron, 192, 80, None, lambda p: (p.trim(.78, .22, gold), p.trim(.3, .06, gold), [p.oval(x, .6, .009, .02, 0xfff0c8) for x in np.linspace(.04, .96, 12)])); metal(M, 'vam', iron, 96, 96, gold, lambda p: (p.line([(.5, .12), (.5, .85)], gold, .05), p.poly([(.5, .3), (.62, .48), (.5, .68), (.38, .48)], gold), p.poly([(.5, .38), (.56, .48), (.5, .6), (.44, .48)], 0xff7a3a)))
    for s in (-1, 1):
        for i, (rx, y, x) in enumerate(((.122, 1.065, .16), (.104, 1.0, .174), (.09, .948, .18))): dome(M, s, 'paul', (rx, rx * .84, rx * 1.04), (x, y, 0), 16 + i * 5, (0, .54) if i == 0 else (.18, .56))
        o = V(s * .16 * M.w, 1.065, 0); M.tube([o + V(s * .085, .07, 0), o + V(s * .15, .125, -.005), o + V(s * .175, .2, -.01)], [.028, .02, .001], 'gold', 'arm' + LR(s), m=10, n=10); gem(M, o + V(s * .07, .045, .085), .022, 'gR', 'arm' + LR(s), long=1.)
        sleeve(M, s, [.05, .058, .056, .05], 'gamb', .97, .78); M.ball((s * .186 * M.w, .85, -.012), (.058, .052, .058), 'paul', 'fore' + LR(s), m=12, n=8); sleeve(M, s, [.078, .074, .062, .052], 'vam', .83, .66, bone='fore' + LR(s)); hand(M, s, 'steel', 1.3)
        leg(M, s, [.074, .082, .076, .062, .056], 'vam', .35, .07, bone='shin' + LR(s)); M.ball((s * .087 * M.w, .39, .034), (.082, .08, .072), 'paul', 'shin' + LR(s), m=12, n=8); M.tube([(s * .087 * M.w, .41, .095), (s * .087 * M.w, .455, .13)], [.02, .001], 'gold', 'shin' + LR(s), m=8, n=4); shoe(M, s, 'steel', 'sole', 0, 1.2, 1.05)
    # 毛皮のえりとマント
    plain(M, 'fur', 0xf4ead8, bot=0xb89a78)
    for k, (n, rx, rz, y, L) in enumerate(((22, .165, .118, 1.075, .085), (19, .135, .1, 1.105, .07))):
        for i in range(n): a = math.radians(lerp(38, 322, i / (n - 1))); d = V(math.sin(a), 0, math.cos(a)); c = V(d[0] * rx, y, d[2] * rz - .01); lock(M, [c + V(0, .02, 0), c + d * L * .5 + V(0, .012, 0), c + d * L + V(.012 * r.randn(), -.05, 0)], .036, 'fur', 'chest', center=(0, .98, 0), n=8, prof=[.6, 1, .8, .45, 0])
    for s in (-1, 1): M.ball((s * .118, 1.05, .098), (.024, .024, .014), 'gold', 'chest', m=12, n=7)
    M.tube([(-.118, 1.05, .104), (0, 1.02, .138), (.118, 1.05, .104)], .0075, 'gold', 'chest', m=6, n=14)
    cloth(M, 'cape', 0x8a2a32, 224, 160, 9, lambda p: (p.trim(.9, .1, gold), p.line([(0, .87), (1, .87)], gold, .008), p.star(.5, .48, .17, gold, 8, .55), p.oval(.5, .48, .05, .07, 0x8a2a32), [p.poly([(x, .78), (x + .02, .815), (x, .85), (x - .02, .815)], gold) for x in np.linspace(.06, .94, 12)])); plain(M, 'capeIn', 0x3a1a22); cape(M, 'cape', 'capeIn', 1.07, .3, .16, .26, 6, 0, z0=.105, z1=.23)
    setup(M, 0xffe066, trim=gold); arm(M, 'axe', 0xffe066, style='double', r=.27); M.gloss.update({k: 1. for k in ('gold', 'steel', 'trim', 'plate', 'fauld', 'paul', 'vam', 'axe')}); M.gloss.update(belt=.25, paul=.5, plate=.7); return M

HERO2 = dict(allen=allen, mirei=mirei, fio=fio, gald=gald)
