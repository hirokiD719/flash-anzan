"""竜7体と騎士2体のデザイン。 python foes.py 出力先 [id ...]"""
from heroes import *

def dragon(name, main, sub, acc, horns=2, style='spike', eye=None, big=1.):
    """首から尾まで1本の芯に沿った胴に、頭・つばさ・足を足す。style=背びれや耳の形。"""
    eye = eye or acc; M = Model(name); M.w = 1.
    for b in [('hips', '', (0, 1.15, 0)), ('head', 'hips', (0, 2.1, .84)), ('jaw', 'head', (0, 2.08, 1.02)), ('tail', 'hips', (0, 1.03, -.5)), ('~tail2', 'tail', (0, .84, -1.1)), ('~tail3', '~tail2', (0, .82, -1.62)), ('~tail4', '~tail3', (0, .95, -2.1))]: M.bone(*b)
    for s, n in ((-1, 'L'), (1, 'R')): M.bone('arm' + n, 'hips', (s * .3, 1.62, .02)); M.bone('fore' + n, 'arm' + n, (s * 1.08, 2.28, -.12)); M.bone('leg' + n, 'hips', (s * .36, 1.0, -.2)); M.bone('shin' + n, 'leg' + n, (s * .47, .58, .06))
    back, belly, bone_c, ink = dark(main, .62), sub, 0xf4e8cc, 0x231a28

    # ---- 絵 ----
    def scales(p, c, n=16, rows=24, x0=0., x1=1., a=.6):
        for j in range(rows):
            for i in range(-1, n + 1):
                x, y, w, h = lerp(x0, x1, (i + (j % 2) * .5) / n), j / rows, (x1 - x0) / n * .5, 1 / rows
                p.line([(x, y), (x + w * .2, y + h * .95) + (x + w, y + h), (x + w * 1.8, y + h * .95) + (x + w * 2, y)], dark(main, .52), .0032, a); p.line([(x + w * .5, y + h * .55), (x + w, y + h * .78) + (x + w * 1.4, y + h * .6)], light(main, .55), .0028, a * .7)
    def body(p):
        p.fill(main); p.rect(0, 0, .16, 1, back, .85, .035); p.rect(.84, 0, 1, 1, back, .85, .035); scales(p, main)
        for k in range(9):                                                                 # 背中のしま
            y = .1 + k * .1
            for q in (0, 1): f = lambda x: x if q == 0 else 1 - x; p.poly([(f(0), y), (f(.16), y + .012) + (f(.27), y + .05), (f(.15), y + .035) + (f(0), y + .045)], mix(acc, main, .25), .8)
        W = [(.355, 0), (.33, .2) + (.34, .45), (.37, .75) + (.47, 1), (.53, 1), (.63, .75) + (.66, .45), (.67, .2) + (.645, 0)]; p.poly(W, dark(main, .5), .55, .006); cv = p.c; cv.save(); cv.clipPath(p.path(W), doAntiAlias=True); p.grad([(0, light(belly, .25)), (1, belly)])
        for j in range(30): y = j / 30; p.rect(.3, y, .7, y + .010, dark(belly, .62), .75, .002); p.rect(.3, y + .012, .7, y + .018, light(belly, .75), .7, .002)
        p.rect(.3, 0, .375, 1, dark(belly, .6), .4, .02); p.rect(.625, 0, .7, 1, dark(belly, .6), .4, .02); cv.restore()
    M.tex('body', 384, 512, body)
    def headtex(p):                                                                       # u=.5 が頭のてっぺん、v=0 が後ろ
        p.fill(main); p.grad([(0, back, .7), (.35, back, 0)]); p.rect(.42, 0, .58, .8, back, .55, .03); scales(p, main, 14, 13, a=.42)
        for s in (-1, 1): f = lambda x: .5 + s * x; p.poly([(f(.09), .1), (f(.16), .4) + (f(.05), .8), (f(.02), .95), (f(.02), .7) + (f(.06), .4)], mix(acc, main, .2), .85); p.oval(f(.215), .56, .075, .16, dark(main, .42), .8, .02); p.poly([(f(.3), .0), (f(.27), .5) + (f(.29), 1), (f(.5), 1), (f(.5), 0)], belly); p.rect(min(f(.395), f(.5)), .3, max(f(.395), f(.5)), 1, 0x7a2530); p.line([(f(.395), .3), (f(.39), 1)], dark(main, .35), .016); p.oval(f(.105), .9, .022, .03, ink)
        for x in (.27, .73): p.line([(x if x < .5 else x, .02), (x, .4)], dark(main, .5), .008, .4)
    M.tex('head', 256, 224, headtex)
    M.tex('jaw', 128, 96, lambda p: (p.fill(belly), [p.line([(.3 + .0, y), (.7, y)], dark(belly, .65), .02, .6) for y in np.linspace(.1, .95, 8)], p.rect(0, 0, .24, 1, main), p.rect(.76, 0, 1, 1, main), p.rect(0, 0, .15, 1, 0x8f2f3a), p.rect(.85, 0, 1, 1, 0x8f2f3a), p.line([(.155, 0), (.155, 1)], dark(main, .4), .03), p.line([(.845, 0), (.845, 1)], dark(main, .4), .03)))
    def eyetex(p):
        p.fill(ink); c = p.c; q = p.path([(.3, .5), (.42, .2) + (.72, .4), (.66, .78) + (.38, .84), (.3, .7) + (.3, .5)]); c.save(); c.clipPath(q, doAntiAlias=True); p.grad([(.15, dark(eye, .5)), (.45, eye), (.8, light(eye, .65))]); p.oval(.5, .52, .1, .25, dark(eye, .5), .5, .02); p.oval(.5, .52, .035, .27, ink); p.poly([(.2, .2), (.8, .2), (.75, .38) + (.25, .5)], ink, .5, .03); c.restore(); p.oval(.44, .4, .035, .07, 0xffffff); p.oval(.57, .66, .018, .035, 0xffffff, .9)
    M.tex('eye', 160, 96, eyetex)
    def wing(p):                                                                          # v=0 が骨のつけ根側
        p.grad([(0, dark(acc, .75)), (.35, acc), (.75, light(acc, .25)), (1, light(acc, .55))])
        for i in range(5):
            for q in range(6): x = (i + (q + .5) / 6) / 4; p.line([(x, .1), (x + .01, .5) + (x + (q - 2.5) * .012, .98)], dark(acc, .55), .006, .4)
            x = i / 4; p.rect(x - .02, 0, x + .02, 1, dark(acc, .5), .5, .02)
        for i in range(4): x = (i + .5) / 4; p.oval(x, .62, .035, .09, light(acc, .7), .5, .03)
        p.rect(0, .955, 1, 1, dark(acc, .55), .8, .006)
    M.tex('wing', 320, 160, wing); M.tex('wing2', 160, 96, lambda p: (p.grad([(0, dark(acc, .55)), (1, dark(acc, .95))]), [p.line([(x, .1), (x, .95)], dark(acc, .42), .01, .5) for x in np.linspace(0, 1, 17)]))
    M.tex('skin', 128, 128, lambda p: (p.grad([(0, main), (1, dark(main, .7))]), scales(p, main, 9, 10)))
    M.tex('horn', 48, 96, lambda p: (p.grad([(0, dark(bone_c, .6)), (.35, bone_c), (1, light(bone_c, .8))]), [p.line([(-.1, y), (.5, y + .03) + (1.1, y)], dark(bone_c, .5), .018, .6) for y in np.linspace(.06, .72, 9)]))
    M.tex('fin', 64, 64, lambda p: (p.grad([(0, dark(acc, .7)), (.5, acc), (1, light(acc, .6))]), [p.line([(x, 0), (x * .8 + .1, 1)], dark(acc, .5), .02, .5) for x in np.linspace(.1, .9, 6)])); plain(M, 'claw', 0xfbf3e2, bot=0xffffff); plain(M, 'nail', 0x55424a, bot=0x2c2230); gemtex(M, 'gem', eye); metal(M, 'trim', 0xe9b44c)

    # ---- 胴・首・尾 ----
    SP = [(2.22, .8, .2), (2.05, .8, .215), (1.86, .72, .25), (1.64, .6, .35), (1.4, .36, .475), (1.2, .06, .5), (1.07, -.28, .45), (.97, -.58, .33), (.88, -.9, .24), (.82, -1.25, .175), (.8, -1.6, .125), (.87, -1.95, .085), (1.0, -2.28, .045), (1.08, -2.42, .012)]
    def body_b(p):
        z = p[2]
        if z > .3 and p[1] > 1.6: return ('hips', 'head', smooth(1.78, 2.2, p[1]))
        for a, b, z0, z1 in (('~tail3', '~tail4', -1.85, -2.2), ('~tail2', '~tail3', -1.4, -1.75), ('tail', '~tail2', -.85, -1.25)):
            if z < z0: return (a, b, smooth(z0, z1, z))
        return ('hips', 'tail', smooth(-.32, -.72, z))
    pts = [(0, y, z) for y, z, _ in SP]; M.tube(pts, np.array([r for *_, r in SP]), 'body', body_b, m=26, n=50, side=(1, 0, 0), cap=(False, True))
    C = curve(np.array([(0, y, z, r) for y, z, r in SP]), 60); T = norm(np.gradient(C[:, :3], axis=0)); N = np.stack([T[:, 0] * 0, -T[:, 2], T[:, 1]], 1) * -1; N = np.where((N[:, 1] < 0)[:, None], -N, N); N[:14] = np.where((N[:14, 2] > 0)[:, None], -N[:14], N[:14]); M.core = C, T, N, body_b; M.pal = main, sub, acc, eye
    # 背びれ
    for i in range(3, 56, 4 if style != 'fin' else 3):
        o, t, r = C[i, :3], T[i], C[i, 3]; h = (.36 if style != 'fin' else .4) * (.45 + 1.1 * min(r, .4)) * (1.25 if i < 26 else 1); base = o + N[i] * r * .9; w = h * .5 if style != 'fin' else h * .66; b = body_b(o)
        M.tube([base, base + N[i] * h * .55 + t * h * .12, base + N[i] * h * 1.05 + t * h * .62], [w, w * .62, .002], 'fin' if style != 'gold' else 'trim', b[0] if b[2] < .5 else b[1], m=6, n=7, flat=.26, side=t)
    # 尾の先
    e = V(0, 1.02, -2.3); K = dict(spike=[(0, 1)], fin=[(-.75, .8), (0, 1.), (.75, .8)], leaf=[(-.6, .85), (0, 1.1), (.6, .85)], gold=[(-.9, .7), (-.35, 1.), (.35, 1.), (.9, .7)], dark=[(-.5, 1.), (.5, 1.)])[style]
    for a, l in K: d = V(math.sin(a), .35, -math.cos(a)); d2 = norm(d + V(0, .5, 0)); M.tube([e, e + d * l * .2, e + d * l * .34 + d2 * l * .16], [.04, .13 if style != 'dark' else .07, .002], 'fin' if style != 'gold' else 'trim', '~tail4', m=8, n=10, flat=.2, side=norm(np.cross(d, V(0, 1, 0))))

    # ---- 頭 ----
    R = np.array([(.6, .14, 2.32, 2.06), (.7, .235, 2.44, 1.99), (.84, .3, 2.53, 1.96), (1.0, .315, 2.545, 1.98), (1.14, .275, 2.47, 2.02), (1.28, .205, 2.355, 2.06), (1.42, .172, 2.305, 2.07), (1.56, .165, 2.31, 2.07), (1.67, .135, 2.28, 2.08), (1.735, .075, 2.23, 2.11), (1.755, .004, 2.17, 2.16)]); z = np.linspace(.6, 1.755, 30); w, y1, y0 = table(R.tolist(), z); a = np.radians(np.linspace(-180, 180, 33)); sq = .86
    P = np.stack([np.stack([np.sign(np.sin(a)) * abs(np.sin(a)) ** sq * w[i], (y1[i] + y0[i]) / 2 + np.sign(np.cos(a)) * abs(np.cos(a)) ** sq * (y1[i] - y0[i]) / 2, a * 0 + z[i]], 1) for i in range(30)]); M.grid(P, 'head', 'head', wrap=True, cap=(True, False)); HP = P
    def surf(zz, deg, lift=0.): i = int(round((zz - .6) / 1.155 * 29)); q = HP[i][int(round((deg + 180) / 360 * 32))]; return q + norm(q - V(0, 2.26, zz)) * lift
    M.surf = surf
    R = np.array([(.86, .2, 2.08, 1.93), (1.05, .215, 2.075, 1.9), (1.25, .175, 2.07, 1.93), (1.45, .138, 2.075, 1.96), (1.58, .1, 2.085, 1.99), (1.65, .004, 2.06, 2.04)]); z = np.linspace(.86, 1.65, 14); w, y1, y0 = table(R.tolist(), z)
    P = np.stack([np.stack([np.sin(a) * w[i], (y1[i] + y0[i]) / 2 - np.cos(a) * (y1[i] - y0[i]) / 2, a * 0 + z[i]], 1) for i in range(14)]); M.grid(P, 'jaw', 'jaw', wrap=True); M.ball((0, 2.075, 1.34), (.075, .025, .22), 'gem', 'jaw', m=10, n=7); M.tex('tongue', 16, 16, lambda p: p.fill(0xe0626a)); M.parts[-1].rect = 'tongue'
    for s in (-1, 1):
        q = math.radians(s * 66); ca, sa = math.cos(q), math.sin(q); rt = [[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]]; M.ball((s * .238, 2.325, 1.115), (.115, .088, .055), 'eye', 'head', m=22, n=13, rot=rt, spherical=((s * .1, 2.32, 1.05), .7), line=.3)
        M.tube([surf(1.36, s * 34), surf(1.24, s * 45, .012), surf(1.08, s * 56, .02), surf(.95, s * 56, .03), surf(.84, s * 56, .1)], [.012, .036, .046, .034, .002], 'skin', 'head', m=8, n=13)                          # まぶたの上
        for k, (zz, l) in enumerate(((1.68, .05), (1.58, .1), (1.47, .055), (1.36, .05), (1.25, .045))): x = np.interp(zz, [1.2, 1.42, 1.6, 1.7], [.2, .16, .138, .1]); M.tube([(s * x, 2.105, zz), (s * x * 1.02, 2.105 - l * .6, zz + .004), (s * x * .96, 2.105 - l, zz - .005)], [l * .3, l * .22, .001], 'claw', 'head', m=6, n=5, line=.5)
        M.tube([(s * .12, 2.05, 1.52), (s * .125, 2.12, 1.525)], [.018, .001], 'claw', 'jaw', m=6, n=3, line=.5)
        for k in range(horns if style != 'dark' else 3):
            u = k / max(1, horns - 1) if horns > 1 else 0; L = big * [.62, .4, .3, .24][k]; x, y, zz = .14 + k * .075, 2.5 - k * .085, .82 - k * .04; o = V(.28 + k * .3, .62 - k * .34, -.72)
            if style == 'gold' and k == 0: o = V(.2, 1.0, -.35)
            p0 = V(s * x, y, zz); d = V(s * o[0], o[1], o[2]); d = d / np.linalg.norm(d); c = V(0, .5, -.1) if style in ('dark', 'gold') else V(0, .28, -.2); r = .078 * (1 - k * .17) * big ** .5
            M.tube([p0 - d * .06, p0 + d * L * .4 - c * L * .1, p0 + d * L * .8 + c * L * .12, p0 + d * L * 1.05 + c * L * .5], [r, r * .85, r * .52, .002], 'horn' if style != 'gold' else 'trim', 'head', m=9, n=17, sq=2.3)
        E_ = V(s * .27, 2.2, .82); n = {'fin': 5, 'leaf': 3}.get(style, 3); l = {'fin': .5, 'leaf': .56}.get(style, .36); tips = [E_ + V(s * .75, .75 - 1.25 * i / (n - 1), -.62) * l * (1 - .18 * abs(i / (n - 1) - .3) * 2) for i in range(n)]                       # 耳のひれ
        if style in ('fin', 'spike', 'gold', 'dark'):
            for tp in tips: M.tube([E_, lerp(E_, tp, .6) + V(0, .015, 0), tp], [.024, .015, .002], 'skin', 'head', m=6, n=6)
            G = [];
            for i in range(n - 1):
                for u in np.linspace(0, 1, 6)[:5 if i < n - 2 else 6]: e2 = lerp(tips[i], tips[i + 1], u); G.append([lerp(E_, e2, t * (1 - .24 * math.sin(math.pi * u))) for t in np.linspace(.05, .97, 6)])
            M.sheet(np.array(G).transpose(1, 0, 2), 'fin', 'head', thick=.012)
        else:
            for tp in tips: M.tube([E_, lerp(E_, tp, .5) + V(0, .05, 0), tp + (tp - E_) * .25], [.03, .11, .002], 'fin', 'head', m=8, n=10, flat=.2, side=(0, 1, 0) if tp[1] < 2.3 else (0, .7, .7))
        if style in ('fin', 'gold'): M.tube([(s * .12, 2.2, 1.66), (s * .26, 2.16, 1.72), (s * .4, 2.02, 1.62), (s * .5, 1.98, 1.42)], [.016, .013, .01, .002], 'fin' if style == 'fin' else 'trim', 'head', m=6, n=16)
    if style in ('gold', 'dark'): gem(M, (0, 2.43, 1.24), .045, 'gem', 'head'); M.ball((0, 1.42, .84), (.085, .11, .05), 'gem', 'hips', m=12, n=9, glow=True); M.tube([V(0, 1.42, .83) + V(math.sin(a) * .1, math.cos(a) * .125, .022 - math.cos(a) * .03) for a in np.linspace(0, 2 * math.pi, 21)], .018, 'trim' if style == 'gold' else 'horn', 'hips', m=6, n=24, cap=(False, False))

    # ---- 足・手・つばさ ----
    for s, n in ((-1, 'L'), (1, 'R')):
        lb = lambda p, n=n: ('leg' + n, 'shin' + n, smooth(.68, .48, p[1])); x = lambda v: s * v
        M.tube([(x(.3), 1.2, -.24), (x(.4), .98, -.16), (x(.47), .72, .02), (x(.48), .54, .02), (x(.48), .33, -.13), (x(.485), .16, -.1), (x(.49), .1, .06)], [.17, .3, .255, .165, .1, .088, .1], 'skin', lb, m=16, n=28); M.ball((x(.49), .085, .1), (.13, .08, .17), 'skin', 'shin' + n, m=14, n=8)
        for t in (-1, 0, 1): d = V(t * .32 + s * .06, 0, 1); d /= np.linalg.norm(d); o = V(x(.49) + t * .07, .075, .16); M.tube([o, o + d * .12 + V(0, .015, 0), o + d * .22], [.06, .056, .042], 'skin', 'shin' + n, m=8, n=7); M.tube([o + d * .19 + V(0, .012, 0), o + d * .28 + V(0, .012, 0), o + d * .36 + V(0, -.055, 0)], [.036, .028, .001], 'nail', 'shin' + n, m=7, n=7)
        M.tube([(x(.49), .1, -.08), (x(.49), .09, -.2), (x(.49), .03, -.27)], [.045, .032, .001], 'nail', 'shin' + n, m=7, n=6)
        M.tube([(x(.34), 1.52, .52), (x(.5), 1.33, .6), (x(.56), 1.17, .68), (x(.5), 1.14, .86), (x(.45), 1.17, .98)], [.1, .125, .078, .07, .062], 'skin', 'hips', m=12, n=20)
        for t in (-1, 0, 1): o = V(x(.45) + t * .042, 1.165, 1.0); M.tube([o, o + V(t * .02, .012, .07), o + V(t * .03, -.02, .115)], [.034, .028, .02], 'skin', 'hips', m=7, n=6); M.tube([o + V(t * .03, -.012, .1), o + V(t * .035, -.05, .15), o + V(t * .035, -.105, .145)], [.019, .014, .001], 'nail', 'hips', m=6, n=6)
        wb = lambda p, n=n: ('arm' + n, 'fore' + n, smooth(.95, 1.22, abs(p[0]) - max(0, 1.6 - p[1]) * .35)); O, W = V(x(.28), 1.6, 0), V(x(1.1), 2.32, -.12)
        M.tube([O, (x(.6), 1.78, -.1), (x(.88), 2.08, -.1), W], [.15, .105, .078, .085], 'skin', wb, m=12, n=16); M.tube([W + V(0, -.02, 0), W + V(x(.0), .14, .06), W + V(x(-.05), .27, -.02)], [.045, .032, .001], 'horn', 'fore' + n, m=7, n=8)
        F_ = [[W, (x(1.75), 2.62, -.3), (x(2.65), 2.42, -.62)], [W, (x(1.75), 2.2, -.42), (x(2.42), 1.52, -.82)], [W, (x(1.5), 1.85, -.42), (x(1.82), 1.02, -.86)], [W, (x(1.12), 1.72, -.36), (x(1.12), .92, -.76)], [O + V(0, .05, -.1), (x(.36), 1.42, -.32), (x(.36), 1.12, -.5)]]
        for i, f in enumerate(F_[:4]): M.tube(f, [.07 if i == 0 else .042, .04 if i == 0 else .026, .004], 'skin', wb, m=8, n=16); M.tube([V(*f[2]) + (V(*f[2]) - V(*f[1])) * q for q in (-.03, .1)], [.014, .001], 'nail', lambda p, w=wb(f[2]): w, m=5, n=3)
        cu = [curve(f, 13) for f in F_]; G = []
        for i in range(4):
            for u in np.linspace(0, 1, 9)[:8 if i < 3 else 9]:
                A = lerp(cu[i], cu[i + 1], u); t = np.linspace(0, 1, 13); sc = 1 - .2 * math.sin(math.pi * u); A = np.stack([np.interp(t * sc, t, A[:, k]) for k in range(3)], 1); A[:, 2] -= .1 * math.sin(math.pi * u) * np.sin(math.pi * np.minimum(1, t * 1.0)); G.append(A)
        M.sheet(np.array(G).transpose(1, 0, 2), 'wing', wb, 'wing2', thick=.012)
    return M

def knight(name, armor, trim, clo, glow, light_=False, tabc=None):
    """全身よろいの騎士。よろいの面・角かぶと・大剣。"""
    M = skeleton(name, 1.24, [], skirt_bones() + cape_bones(1.05)); basics(M, False); M.sx.update(plate=.5, paul=.6); gemtex(M, 'glow', glow); GO = lambda p, pts, w=.02: (p.line(pts, dark(glow, .8), w * 2.2, .5, .012), p.line(pts, glow, w), p.line(pts, light(glow, .8), w * .35))
    cloth(M, 'under', dark(armor, .55), 96, 96, 4); torso(M, 'under', False, 1.09, .62, .004); legs(M, 'under', (.088, .086, .078, .07, .066))
    def plate(p):
        p.trim(0, .06, trim); p.trim(.9, .1, trim); p.poly([(.36, .1), (.5, .2), (.64, .1), (.6, .5) + (.5, .86), (.4, .5) + (.36, .1)], dark(armor, .6), .8); [p.line([(.5 + s * .3, .1), (.5 + s * .12, .5) + (.5, .84)], trim, .03) for s in (-1, 1)]; [GO(p, [(.5 + s * .17, .22), (.5 + s * .1, .42), (.5 + s * .14, .56)], .014) for s in (-1, 1)]; p.line([(0, .3), (.2, .62)], trim, .02); p.line([(1, .3), (.8, .62)], trim, .02)
    metal(M, 'plate', armor, 256, 160, None, plate); torso(M, 'plate', False, 1.075, .83, [.014, .036, .044, .036, .026, .022], n=18, m=30); gem(M, (0, .985, .152), .036, 'glow', 'chest', long=1.5)
    metal(M, 'fauld', armor, 128, 48, None, lambda p: (p.trim(.74, .26, trim), [p.line([(x, 0), (x, .74)], dark(armor, .5), .04) for x in np.linspace(0, 1, 9)]))
    spk = (lambda d: -.022 * abs(np.sin(np.radians(d) * 5)))
    for i, y in enumerate((.835, .79, .74, .69)): skirt(M, 'fauld', y, y - .075, (.116 + i * .013, .1 + i * .013), (.142 + i * .017, .126 + i * .017), 0, 0, 'dark', n=5, m=40, bone='hips' if i < 2 else skirt_b, hem=spk)
    tabc = tabc or clo
    def tab(p): p.grad([(0, tabc), (1, dark(tabc, .7))]); p.folds(dark(tabc, .45), 6, .5); p.rect(0, 0, .09, 1, trim); p.rect(.91, 0, 1, 1, trim); p.trim(.9, .1, trim); p.star(.5, .5, .2, trim, 4, .35); p.star(.5, .5, .1, glow, 4, .4)
    M.tex('tab', 96, 160, tab); [skirt(M, 'tab', .76, .24 if not light_ else .3, (.148, .134), (.19, .225), 0, 0, 'under', arc=a, n=12, m=12, bone=b, hem=lambda d: -.0 * d) for a, b in (((153, 207), '~skF'), ((-27, 27), '~skB'))]
    metal(M, 'paul', armor, 160, 80, None, lambda p: (p.trim(.8, .2, trim), p.trim(.28, .06, trim), GO(p, [(.0, .62), (1, .62)], .02))); metal(M, 'vam', armor, 96, 96, trim, lambda p: (p.line([(.5, .14), (.5, .85)], dark(armor, .5), .03), GO(p, [(.38, .3), (.5, .5), (.62, .3)], .02)))
    for s in (-1, 1):
        for i, (rx, y, x) in enumerate(((.128, 1.07, .165), (.11, 1.005, .182), (.094, .95, .186))): dome(M, s, 'paul', (rx, rx * .84, rx * 1.02), (x, y, 0), 18 + i * 6, (0, .54) if i == 0 else (.18, .57))
        b = 'arm' + LR(s); X = s * .2 * M.w
        if light_: [M.tube([(X, 1.12, .0), (X + s * (.1 + .02 * k), 1.2 + .05 * k, -.05 - k * .02), (X + s * (.2 - .03 * k), 1.24 + .11 * k, -.12 - k * .02)], [.03, .05, .002], 'trim_', b, m=8, n=10, flat=.3, side=(0, 1, 0)) for k in range(3)]
        else: M.tube([(X + s * .02, 1.14, -.01), (X + s * .10, 1.22, -.01), (X + s * .125, 1.33, .0), (X + s * .07, 1.47, .02)], [.052, .046, .03, .001], 'trim_', b, m=10, n=18); M.tube([(X + s * .022, 1.145, -.01), (X + s * .045, 1.165, -.01)], [.062, .058], 'trim_', b, m=12, n=4)
        sleeve(M, s, [.05, .058, .056, .05], 'under', .97, .78); M.ball((s * .186 * M.w, .85, -.012), (.06, .054, .06), 'paul', 'fore' + LR(s), m=12, n=8); M.tube([(s * .2 * M.w, .85, -.05), (s * .23 * M.w, .87, -.13)], [.028, .001], 'horn', 'fore' + LR(s), m=6, n=4); sleeve(M, s, [.074, .07, .06, .052, .06], 'vam', .84, .655, bone='fore' + LR(s)); hand(M, s, 'gaunt', 1.35)
        leg(M, s, [.092, .094, .086], 'vam', .6, .42, bone='leg' + LR(s)); leg(M, s, [.074, .084, .076, .062, .056], 'vam', .355, .06, bone='shin' + LR(s)); M.ball((s * .087 * M.w, .385, .022), (.074, .068, .066), 'paul', 'shin' + LR(s), m=12, n=8); M.tube([(s * .087 * M.w, .39, .07), (s * .087 * M.w, .45, .115)], [.03, .001], 'horn', 'shin' + LR(s), m=6, n=4); shoe(M, s, 'gaunt', 'sole', 0, 1.25, 1.12)
    metal(M, 'gaunt', dark(armor, .8)); metal(M, 'trim_', trim); M.tex('horn', 48, 96, lambda p: (p.grad([(0, dark(armor, .6)), (.6, trim), (1, light(trim, .6))]), [p.line([(-.1, y), (1.1, y)], dark(armor, .4), .015, .5) for y in np.linspace(.06, .6, 8)])); metal(M, 'plate2', armor, 96, 32, trim); collar(M, 'plate2', .07, .088, 1.055, 30, .02)
    # かぶと（顔の部分は暗く、目だけが光る）
    y = np.linspace(CHIN + .45, CHIN - .035, 24); rx, rz, oz = table([(h + CHIN - .02, a * 1.09 + .012, b * 1.1 + .014, c) for h, a, b, c in HEAD] + [(CHIN + .455, .004, .004, -.014)], y)
    def helm(p):
        p.rect(0, .86, 1, 1, dark(armor, .6)); p.trim(.9, .1, trim); p.line([(.5, 0), (.5, .5)], trim, .05); [p.line([(.5 + s * .06, .1), (.5 + s * .2, .4), (.5 + s * .24, .85)], trim, .022) for s in (-1, 1)]; p.line([(0, .47), (1, .47)], dark(armor, .4), .012, .7); [p.oval(x, .43, .006, .012, light(trim, .5)) for x in np.linspace(.02, .98, 24) if abs(x - .5) > .16]
        p.poly([(.36, .47), (.5, .58), (.64, .47), (.63, .6), (.545, .66), (.53, .94), (.47, .94), (.455, .66), (.37, .6)], 0x120c18); [p.line([(.5 + s * .16, .7 + k * .06), (.5 + s * .07, .73 + k * .06)], 0x120c18, .02) for s in (-1, 1) for k in range(3)]
        for s in (-1, 1): p.poly([(.5 + s * .045, .595), (.5 + s * .125, .515), (.5 + s * .118, .578), (.5 + s * .06, .625)], glow, 1); p.poly([(.5 + s * .06, .597), (.5 + s * .115, .535), (.5 + s * .105, .57)], 0xffffff, .9); p.oval(.5 + s * .085, .57, .06, .06, glow, .4, .025)
    metal(M, 'helm', armor, 320, 224, None, helm); M.ring(np.stack([y * 0, y, oz], 1), rx, rz, 'helm', 'head', 36, 2.05)
    M.tube([(0, CHIN + .27, .215), (0, CHIN + .4, .17), (0, CHIN + .475, .04), (0, CHIN + .44, -.14), (0, CHIN + .3, -.24)], [.01, .026, .034, .03, .012], 'trim_', 'head', m=8, n=20, flat=1.3, side=(1, 0, 0)); gem(M, (0, CHIN + .33, .212), .03, 'glow', 'head')
    for s in (-1, 1):
        if light_:
            for k in range(4): M.tube([(s * .19, CHIN + .25 - k * .03, -.0), (s * (.29 - k * .012), CHIN + .36 - k * .055, -.06 - k * .015), (s * (.34 - k * .012), CHIN + .6 - k * .12, -.16 - k * .03)], [.03, .055, .002], 'feather', 'head', m=8, n=12, flat=.28, side=(0, .3, 1))
        else:
            for k, (y0, L, up) in enumerate(((.24, .235, 1.), (.18, .19, .62), (.12, .14, .25))): o = V(s * .205, CHIN + y0, -.0 - .012 * k); d = V(s * .16, up, -.62) * L; M.tube([o, o + d * .5 + V(s * .035, 0, 0), o + d], [.03, .042, .001], 'trim_', 'head', m=8, n=12, flat=.34, side=(0, .5, 1)); M.tube([o + V(s * .006, 0, 0), o + d * .5 + V(s * .046, 0, 0), o + d * .86 + V(s * .012, 0, 0)], [.018, .028, .001], 'gaunt', 'head', m=8, n=10, flat=.34, side=(0, .5, 1))
            M.ball((s * .213, CHIN + .19, .03), (.022, .05, .05), 'trim_', 'head', m=14, n=8); M.ball((s * .232, CHIN + .19, .03), (.014, .026, .026), 'glow', 'head', m=10, n=6)
    M.tex('feather', 48, 96, lambda p: (p.grad([(0, 0xd8dcea), (1, 0xffffff)]), p.line([(.5, 0), (.5, 1)], trim, .03), [p.line([(.5, y), (.5 + s * .5, y + .12)], 0xb8bdd2, .012) for y in np.linspace(0, .9, 10) for s in (-1, 1)])); HCc = clo if not light_ else trim
    hair_tex(M, HCc, tip=light(HCc, .3), shine=.5)                                       # 房かざり
    if not light_:                                                                      # とさかの刃
        M.tube([(0, CHIN + .30, .20), (0, CHIN + .43, .205), (0, CHIN + .57, .13)], [.044, .056, .001], 'trim_', 'head', m=8, n=14, flat=.3, side=(1, 0, 0)); M.tube([(0, CHIN + .33, .212), (0, CHIN + .43, .222), (0, CHIN + .53, .165)], [.028, .038, .001], 'gaunt', 'head', m=8, n=12, flat=.3, side=(1, 0, 0))
    for k in range(7 if light_ else 0): x = (k - 3) * .02; lock(M, [(x * .4, CHIN + .47, -.02), (x * 1.5, CHIN + .6 - abs(x), -.16), (x * 3, CHIN + .46, -.36), (x * 3.4, CHIN + .2, -.4 - .01 * (k % 2)), (x * 2.6, CHIN - .02 - .03 * (k % 3), -.35)], .05, 'hair2' if k % 2 else 'hair', prof=[.3, .8, 1, .95, .7, .4, 0], n=16)
    cloth(M, 'cape', clo, 224, 192, 11, lambda p: (p.trim(.93, .07, trim), p.star(.5, .42, .2, trim, 8, .4), p.star(.5, .42, .1, glow, 4, .4))); plain(M, 'capeIn', dark(clo, .45)); cape(M, 'cape', 'capeIn', 1.08, .12, .16, .31, 7, .1 if not light_ else 0, z0=.115, z1=.27, tails=not light_)
    setup(M, glow, dark(armor, .9) if not light_ else 0xf0f3ff, trim, 0x3a2a34); M.glow = glow
    rod(M, 1, -.2, .12, [.02, .023, .02], 'grip'); orb(M, 1, -.23, .038, 'trim', False)
    for d in (-1, 1): wg(M, 1, [(0, 0, .13), (d * .1, 0, .12), (d * .2, 0, .17), (d * .24, 0, .28)], [.036, .036, .028, .002], 'trim', flat=.75, side=(0, 0, 1)); wg(M, 1, [(d * .04, 0, .15), (d * .12, 0, .2), (d * .13, 0, .3)], [.026, .024, .002], 'trim', flat=.7, side=(0, 0, 1))
    blade(M, 1, [(.13, .06), (.22, .095), (.3, .07), (.95, .085), (1.08, .115), (1.3, .001)] if not light_ else [(.13, .06), (.24, .085), (1.05, .072), (1.3, .001)], .022, 'blade'); C, b = _oo(M); M.ball(C + V(0, 0, .14), (.038, .042, .038), 'orb', b, m=12, n=8, glow=True); return M
def _oo(M): return M.pos('weapon'), 'weapon'

FOES = dict(
    vulka=lambda: dragon('vulka', 0xd8402f, 0xffd9a0, 0xff9a2e, 2, 'spike', 0xffc22e), melvie=lambda: dragon('melvie', 0x3f8fe0, 0xe2f6ff, 0x4fe0e8, 1, 'fin', 0xffd35a), zephyr=lambda: dragon('zephyr', 0x3aa856, 0xf4f3c0, 0xb7e84a, 2, 'leaf', 0xffc94a),
    solaris=lambda: dragon('solaris', 0xf3ecdc, 0xffe6a0, 0xffc83e, 2, 'gold', 0x39a8ff), nidra=lambda: dragon('nidra', 0x453163, 0xb9a0dc, 0xb14fe8, 3, 'dark', 0xff4f8a),
    miel=lambda: dragon('miel', 0xffd45c, 0xfff4d8, 0xff8fb8, 2, 'leaf', 0x7ad84a),
    icedragon=lambda: dragon('icedragon', 0x7cc4ea, 0xf2fbff, 0x3f8fe0, 2, 'fin', 0x7ff0ff, 1.35), valganos=lambda: dragon('valganos', 0x3c2f42, 0xa8506a, 0xe04a34, 3, 'dark', 0xffb52a, 1.5),
    vald=lambda: knight('vald', 0x35302f, 0xd09a3e, 0x8a1a2e, 0xff2a30, tabc=0x2c3358), guardian=lambda: knight('guardian', 0xe6e4ee, 0xe0b54a, 0x3f66b8, 0xffd85a, True))
def one(a):
    from foes2 import FOEFIN
    i, out = a; M = FOES[i](); FOEFIN[i](M); M.bake(os.path.join(out, i))
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); ids = sys.argv[2:] or list(FOES)
    from multiprocessing import Pool
    with Pool(min(4, len(ids))) as p: p.map(one, [(i, out) for i in ids])
