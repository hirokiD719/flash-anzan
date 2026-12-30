"""竜7体と騎士2体の仕上げ。体形の描き分け・重なるうろこ・腹の甲・装身具と、竜ごとの飾りを足す。"""
from finish import *

def shape(neck=0., fwd=0., slim=0., tuck=0., wing=1., head=1., tall=1., chest=0.):
    """体形。neck/fwd=頭の位置, slim=胴の細さ, tuck=腹の引きしまり, wing=つばさの大きさ, tall=足の長さ, chest=胸の張り。"""
    def f(P, bone, M):
        P = np.array(P, float); x, y, z = P[:, 0].copy(), P[:, 1].copy(), P[:, 2].copy(); h = np.ones(len(P)) if bone in ('head', 'jaw') else smooth(1.7, 2.12, y) * smooth(.3, .62, z)
        w = (1 - h) * smooth(.66, 1.05, abs(x)) * smooth(.5, .72, y); b = (1 - h) * (1 - w); O = np.stack([np.sign(x) * .28, x * 0 + 1.6, x * 0], 1); P += (P - O) * ((wing - 1) * w)[:, None]
        P[:, 0] *= 1 - slim * b * smooth(.35, .8, y); P[:, 2] -= tuck * b * smooth(.15, .6, z) * np.exp(-((y - 1.08) / .24) ** 2); P[:, 2] += chest * b * smooth(.2, .6, z) * np.exp(-((y - 1.58) / .2) ** 2)
        H = V(0, 2.1, .84); P += h[:, None] * ((P - H) * (head - 1) + V(0, neck, fwd)); P[:, 1] += (tall - 1) * np.minimum(np.maximum(y, 0), 1.1); return P
    return f
def on(M, i, deg, lift=0.):
    """胴の芯の i 番目で、背骨から deg 度まわった体の表面。(点, 外向き, 尾の向き, 骨)"""
    C, T, N, bb = M.core; o, r, t, n = C[i, :3], C[i, 3], T[i], N[i]; x = norm(np.cross(t, n)); a = math.radians(deg); d = n * math.cos(a) + x * math.sin(a); b = bb(o); return o + d * (r + lift), d, t, b
def scale(M, c, d, n, L, w, tex, bone, lift=.3):
    """うろこ1枚。d=のびる向き, n=体の外向き。"""
    M.tube([c - d * L * .15, c + d * L * .45 + n * w * lift, c + d * L + n * w * (lift * 1.5)], [w * .55, w, .002], tex, bone, m=6, n=5, flat=.34, side=np.cross(d, n))
def shade2(M, key, c, tip, vein=None, w=32, h=64):
    M.tex(key, w, h, lambda p: (p.grad([(0, dark(c, .42)), (.4, c), (.8, mix(c, tip, .6)), (1, tip)]), p.poly([(.42, 0), (.5, .0), (.52, .95), (.48, .95)], light(c, .55), .6), p.poly([(0, 0), (.14, 0), (.4, 1), (0, 1)], dark(c, .5), .45, .03), vein(p) if vein else 0))
def scales(M, key='sc', k=1., rows=(28, 50, 74, 98), i0=5, i1=54, step=3, lift=.3):
    """背中から脇腹へ、ずらしながら重ねるうろこ。"""
    for j, a in enumerate(rows):
        for i in range(i0 + j % 2 * (step // 2 + 1), i1, step):
            r = M.core[0][i, 3]
            if r < .07: continue
            for s in (-1, 1): c, n, t, b = on(M, i, s * a, -.012); scale(M, c, t, n, (.10 + r * .30) * k, (.035 + r * .13) * k, key, b, lift)
def plates(M, c1, trim=None, i0=1, i1=31, step=2):
    """のどから腹へ、段々に重なる甲。"""
    M.tex('scute', 192, 48, lambda p: (p.grad([(0, light(c1, .6)), (.45, c1), (1, dark(c1, .55))]), p.grad([(0, dark(c1, .55), .8), (.18, c1, 0), (.82, c1, 0), (1, dark(c1, .55), .8)], horiz=True), p.line([(.03, .3), (.97, .3)], 0xffffff, .05, .5), p.trim(.8, .2, trim) if trim else 0))
    for i in range(i0, i1, step):
        G = []; w = 46 - 6 * abs(i - 16) / 16
        for t, l in ((-.55, .004), (0, .022), (.62, .034), (.75, .008)):
            row = []
            for a in np.linspace(-w, w, 13): c, n, T, b = on(M, i, 180 + a, l * (1 - (abs(a) / w) ** 4 * .7)); row.append(c + T * t * .115 * (1 + (0.25 if t > 0 else 0) * (1 - (a / w) ** 2)))
            G.append(row)
        M.grid(np.array(G), 'scute', on(M, i, 180)[3], flip=None, center=M.core[0][i, :3])
def limbs(M, key='sc', k=1.):
    """もも・すね・腕のうろこ。"""
    for s in (-1, 1):
        n = LR(s)
        for j, (y, z, r, L) in enumerate(((1.12, -.2, .30, .22), (.96, -.13, .305, .22), (.8, -.03, .265, .2), (.64, .02, .2, .17))):
            for q in (np.linspace(-62, 62, 4 - j // 3) if j % 2 else np.linspace(-42, 42, 3)):
                a = math.radians(90 + q); d = V(s * math.sin(a), 0, math.cos(a)); c = V(s * (.36 + .035 * j), y, z) + d * r * .97; scale(M, c, V(0, -1, .1), d, L * k, .075 * k, key, 'leg' + n if y > .7 else 'shin' + n)
        for y, z, r in ((.46, -.0, .125), (.32, -.06, .095)): scale(M, V(s * .48, y, z + r), V(0, -1, -.3), V(0, .1, 1), .16 * k, .055 * k, key, 'shin' + n)
        for t in (.25, .5, .75): c = lerp(V(s * .36, 1.52, .5), V(s * .56, 1.2, .66), t); scale(M, c + V(s * .09, .03, 0), V(s * .25, -1, .3), V(s, .3, .1), .13 * k, .05 * k, key, 'hips')
def wb_(n): return lambda p: ('arm' + n, 'fore' + n, smooth(.95, 1.22, abs(p[0]) - max(0, 1.6 - p[1]) * .35))
def arming(M, key='sc'):
    """つばさの腕のうろこ。"""
    for s in (-1, 1):
        O = curve([V(s * .28, 1.6, 0), V(s * .6, 1.78, -.1), V(s * .88, 2.08, -.1), V(s * 1.1, 2.32, -.12)], 9)
        for i in range(1, 8): t = norm(O[min(i + 1, 8)] - O[i - 1]); u = norm(np.cross(t, V(0, 0, s))); u = u if u[1] > 0 else -u; [scale(M, O[i] + (u * math.cos(a) + V(0, 0, 1) * math.sin(a)) * .085, t, u * math.cos(a) + V(0, 0, 1) * math.sin(a), .17, .055, key, wb_(LR(s))) for a in (-.7, .1, .9)]
def thorns(M, L=.16, tex='horn', n=4):
    """ほお・まぶたの上・鼻先の小さな角。"""
    for s in (-1, 1):
        for k in range(n): c = M.surf(.74 + .10 * k, s * (92 + 6 * k), -.02); M.tube([c, c + V(s * .5, -.12, -.5) * L * (1.2 - .18 * k), c + V(s * .75, .06, -1.1) * L * (1.2 - .18 * k)], [.036 - .004 * k, .026, .001], tex, 'head', m=6, n=6)
        for k in range(3): c = M.surf(.98 + .13 * k, s * 46, .02); M.tube([c, c + V(s * .05, .10 - .02 * k, -.05), c + V(s * .06, .16 - .035 * k, -.13)], [.026 - .004 * k, .018, .001], tex, 'head', m=6, n=6)
def nose(M, L=.2, tex='horn'): c = M.surf(1.6, 0, -.02); M.tube([c, c + V(0, L * .6, .01), c + V(0, L, -.06)], [.045, .03, .001], tex, 'head', m=8, n=8)
def ruff(M, key, n=13, L=.34, w=.09, i=5, a0=112, up=.25, rows=2, flat=.3, droop=0., glow=False):
    """首の後ろをかこむたてがみ・ひれ・羽。"""
    for k in range(rows):
        for q in np.linspace(-a0, a0, n - k): c, d, t, b = on(M, i + k * 3, q, -.03); l = L * (1 - .15 * k) * (1 - .25 * (abs(q) / a0) ** 2); e = norm(d * .8 + t * .7 + V(0, up, 0)); M.tube([c, c + e * l * .5 + V(0, .02, 0), c + e * l + V(0, up * l * .4 - droop, 0)], [w * .45, w, .002], key, b, m=6, n=7, flat=flat, side=np.cross(e, d), glow=glow)
def neckring(M, i, tex='gold', r=.03, g=None, lift=.02, bone=None):
    """首輪。g=前にさげる宝石。"""
    P = [on(M, i, a, lift) for a in np.linspace(0, 360, 25)]; M.tube([q[0] for q in P], r, tex, P[0][3], m=7, n=36, flat=.8, side=M.core[1][i], cap=(False, False))
    if g: c, n, t, b = on(M, i, 180, lift + r * .7); brooch(M, c, .07, g, b, n, 6, tex)
def rings(M, tex='gold', wrist=True):
    """足首・手首・つばさの金の輪。"""
    circ = lambda c, X, Y, r: [V(*c) + X * math.sin(a) * r + Y * math.cos(a) * r for a in np.linspace(0, 2 * math.pi, 15)]
    for s in (-1, 1):
        M.tube(circ((s * .48, .27, -.12), V(1, 0, 0), V(0, .25, 1), .112), .026, tex, 'shin' + LR(s), m=6, n=20, cap=(False, False)); O = V(s * .74, 1.92, -.1); t = norm(V(s * .28, .3, 0)); X = norm(np.cross(t, V(0, 0, 1))); M.tube(circ(O, X, V(0, 0, 1), .098), .026, tex, 'arm' + LR(s), m=6, n=20, cap=(False, False))
        if wrist: t = norm(V(s * -.06, .02, .2)); X = V(1, 0, 0); M.tube(circ((s * .49, 1.15, .9), X, V(0, 1, 0), .082), .02, tex, 'hips', m=6, n=18, cap=(False, False))
def hornrings(M, tex='gold'):
    for s in (-1, 1):
        d = norm(V(s * .28, .62, -.72)); X = norm(np.cross(d, V(0, 1, 0))); Y = np.cross(X, d); [M.tube([V(s * .14, 2.5, .82) + d * l + X * math.sin(a) * r + Y * math.cos(a) * r for a in np.linspace(0, 2 * math.pi, 13)], .014, tex, 'head', m=6, n=16, cap=(False, False)) for l, r in ((.10, .086), (.17, .082))]
def retex(M, key, extra, k=1):
    """もとの絵の上に描き足す。"""
    w, h, old, _ = M.rects[key]; M.rects[key] = [int(w * k), int(h * k), lambda p: (old(p), extra(p)), None]
def crystals(M, key, spots, k=1.):
    """とがった結晶の群れ。"""
    for i, (a, L) in spots:
        for q, l in ((0, 1.), (-22, .62), (22, .55)): c, n, t, b = on(M, min(i + abs(q) // 11, 58), a + q, -.04); d = norm(n + t * .45); M.tube([c, c + d * L * l * k * .55, c + d * L * l * k], [.05 * k, .062 * k * l ** .5, .002], key, b, m=5, n=4, hard=True, glow=.25)
def flames(M, key, n, i0, i1, L, a=(0,)):
    for j, i in enumerate(np.linspace(i0, i1, n).astype(int)):
        for q in a: c, d, t, b = on(M, i, q + (9 if j % 2 else -9), -.02); l = L * (.7 + .5 * M.core[0][i, 3] / .5); M.tube([c, c + d * l * .45 + t * l * .15, c + d * l * .7 + t * l * .6, c + d * l * 1.1 + t * l * .75], [l * .18, l * .27, l * .16, .002], key, b, m=6, n=9, flat=.5, side=t, glow=.6)
def flametex(M, key='flame', a=0xff4a1a, b=0xffa62a, c=0xfff2a0): M.tex(key, 32, 96, lambda p: (p.grad([(0, c), (.3, b), (.75, a), (1, dark(a, .6))]), p.poly([(.35, 0), (.65, 0), (.5, .75)], c, .8, .02)))
def common(M, tip=None, trim=None, k=1., lift=.3):
    main, sub, acc, eye = M.pal; M.res = 2; metal(M, 'gold', trim or 0xe9b44c); M.gloss.update(gold=1., gem=.8, horn=.3, nail=.35, claw=.4, scute=.25, sc=.3); shade2(M, 'sc', mix(main, dark(main, .6), .35), tip or light(mix(main, acc, .3), .2)); scales(M, 'sc', k, lift=lift); limbs(M, 'sc', k); arming(M); plates(M, sub); M.sx['wing'] = .55; gemtex(M, 'gE', eye)
def starpt(p, x, y, r, c, n=4, k=.35, a=1): p.star(x, y, r, c, n, k, a)

def vulka_(M):
    M.warp = shape(.06, .04, .10, .10, 1.10, .98, 1.02, .05); common(M, 0xff8a3a); thorns(M, .2); nose(M, .24); flametex(M)
    ruff(M, 'flame', 19, .50, .062, 3, 116, .75, 3, .6, glow=.5); flames(M, 'flame', 9, 14, 50, .2)
    for a, l in ((-.7, .75), (0, 1.1), (.7, .75), (.3, .6), (-.3, .6)): e = V(0, 1.02, -2.28); d = V(math.sin(a), .5, -math.cos(a)); M.tube([e, e + d * l * .28, e + d * l * .4 + V(0, l * .22, 0), e + d * l * .5 + V(0, l * .5, 0)], [.05, .12, .075, .002], 'flame', '~tail4', m=7, n=9, flat=.6, glow=.7)
    retex(M, 'wing', lambda p: [(p.poly([((i + .08) / 4, 1), ((i + .2) / 4, .74) + ((i + .32) / 4, .86), ((i + .5) / 4, .58) + ((i + .66) / 4, .86), ((i + .8) / 4, .72) + ((i + .92) / 4, 1)], 0xffe27a, .85, .01), p.poly([((i + .25) / 4, 1), ((i + .5) / 4, .74) + ((i + .75) / 4, 1)], 0xfffbe0, .8, .02)) for i in range(4)], 1.4)
    retex(M, 'body', lambda p: [p.line([(x, y), (x + .02, y + .03), (x - .005, y + .06)], 0xffc24a, .005, .9) for x in (.24, .76) for y in np.linspace(.12, .85, 9)]); neckring(M, 7, 'gold', .026, 'gE', .035); rings(M); hornrings(M)
def melvie_(M):
    M.warp = shape(.16, .02, .20, .12, 1.06, .95, 1.0, .02); common(M, 0x9af0ff); gemtex(M, 'pearl', 0xf4fbff); shade2(M, 'coral', 0xff9ab0, 0xffe0e4); shade2(M, 'frl', 0x2f9fe0, 0xc8fbff, lambda p: [p.line([(x, 0), (.5 + (x - .5) * .4, 1)], 0xffffff, .02, .5) for x in (.2, .5, .8)])
    ruff(M, 'frl', 11, .42, .13, 3, 118, .3, 2, .16)
    for s in (-1, 1):                                                                     # さんごの角
        o = V(s * .17, 2.5, .86); d = V(s * .24, .5, -.35); M.tube([o - d * .1, o + d * .5, o + d * 1.05 + V(0, .1, 0)], [.055, .04, .012], 'coral', 'head', m=8, n=9)
        for t, e in ((.35, V(s * .22, .1, .08)), (.6, V(-s * .03, .24, .1)), (.8, V(s * .2, .12, -.1))): q = o + d * t; M.tube([q, q + e * .6, q + e + V(0, .04, 0)], [.032, .026, .008], 'coral', 'head', m=6, n=6)
        for k in range(5): c = M.surf(.8 + k * .11, s * (100 - k * 2), .012); M.ball(c, .024 - .002 * k, 'pearl', 'head', m=8, n=6, glow=.3)
        M.tube([(s * .13, 2.18, 1.64), (s * .34, 2.12, 1.72), (s * .5, 1.9, 1.6), (s * .62, 1.92, 1.36), (s * .7, 2.06, 1.2)], [.018, .015, .012, .009, .002], 'frl', 'head', m=6, n=18)
        for i, (y, z) in enumerate(((.6, -.1), (.45, -.14))): c = V(s * .5, y, z); M.tube([c, c + V(s * .10, .08, -.12), c + V(s * .16, .2, -.3)], [.03, .085, .002], 'frl', 'shin' + LR(s), m=6, n=8, flat=.16, side=(0, 1, 1))
    retex(M, 'wing', lambda p: ([p.line([(i / 4 + .02, y), ((i + .5) / 4, y + .08) + ((i + .98) / 4, y)], 0xffffff, .014, .55) for i in range(4) for y in (.5, .66, .82)], [p.oval((i + .5 + d) / 4, y, .006, .012 * 2, 0xffffff, .8) for i in range(4) for d, y in ((-.2, .4), (.15, .55), (.05, .32))]), 1.4)
    neckring(M, 7, 'gold', .024, None, .035); [M.ball(on(M, 11, 180 + a, .06)[0], .036 - .0004 * abs(a), 'pearl', on(M, 11, 180)[3], m=9, n=7, glow=.3) for a in np.linspace(-78, 78, 13)]; c, n, t, b = on(M, 12, 180, .06); gem(M, c - V(0, .09, 0), .055, 'gE', b, long=1.6); rings(M); crystals(M, 'frl', []) 
def zephyr_(M):
    M.warp = shape(.02, .10, .16, .12, 1.16, .97, 1.06, .02); common(M, 0xd0f070); thorns(M, .15, n=3); shade2(M, 'lf', 0x4fae48, 0xd8f56a, lambda p: [p.line([(.5, y), (.5 + d * .4, y + .12)], 0x2c7a38, .012, .7) for y in np.linspace(.15, .8, 6) for d in (-1, 1)]); plain(M, 'pt', 0xffffff, bot=0xffc4d8); plain(M, 'pc', 0xffcf4a)
    ruff(M, 'lf', 13, .40, .10, 4, 112, .3, 3, .2); shade2(M, 'fz', 0xf0ffd8, 0x9fe06a)
    for s in (-1, 1):
        for k, (T, D) in enumerate((((2.0, 2.56, -.42), (.75, -.35, -.35)), ((2.3, 2.5, -.5), (.8, -.2, -.35)), ((2.6, 2.42, -.6), (.8, .05, -.35)), ((1.6, 2.58, -.3), (.6, -.5, -.3)))): c = V(s * T[0], T[1], T[2]); d = V(s * D[0], D[1], D[2]); M.tube([c, c + d * .4, c + d * .85], [.03, .09, .002], 'fz', 'fore' + LR(s), m=6, n=8, flat=.16, side=(0, 1, .4))
        c = M.surf(.86, s * 74, .02); flower(M, c, .12, 'pt', 'pc', 'head', (s * .8, .4, .4), 6); M.tube([V(s * .7, 1.9, 0), V(s * .85, 1.72, .02), V(s * .8, 1.5, .02), V(s * .92, 1.36, .02)], [.016, .014, .012, .004], 'lf', 'arm' + LR(s), m=5, n=14)
        for y in (1.72, 1.55, 1.38): M.tube([V(s * .82, y, .02), V(s * .92, y - .04, .05), V(s * 1.0, y - .12, .04)], [.008, .035, .001], 'lf', 'arm' + LR(s), m=5, n=5, flat=.25)
    for i, a in ((16, 34), (24, -30), (32, 24), (40, -20)): c, n, t, b = on(M, i, a, .03); flower(M, c, .10, 'pt', 'pc', b, n, 5)
    retex(M, 'wing', lambda p: [(p.line([((i + .5) / 4, .12), ((i + .5) / 4, .96)], 0x3f8a34, .02, .8), [p.line([((i + .5) / 4, y), ((i + .5 + d * .42) / 4, y + .16)], 0x3f8a34, .012, .7) for y in np.linspace(.2, .78, 6) for d in (-1, 1)]) for i in range(4)], 1.4)
    c, n, t, b = on(M, 9, 180, .06); brooch(M, c, .075, 'gE', b, n, 6); rings(M)
def solaris_(M):
    M.warp = shape(.14, .02, .14, .08, 1.18, .95, 1.08, .07); common(M, 0xffe9a8); gemtex(M, 'gB2', 0x4fb4ff); shade2(M, 'fea', 0xffffff, 0xffe08a, lambda p: [p.line([(.5, y), (.5 + d * .5, y + .1)], 0xd8c8a0, .01, .6) for y in np.linspace(.1, .85, 9) for d in (-1, 1)]); ruff(M, 'fea', 13, .42, .09, 4, 116, .15, 3, .2)
    for s in (-1, 1):                                                                     # 風切り羽
        A = curve([V(s * 1.1, 2.32, -.12), V(s * 1.75, 2.62, -.3), V(s * 2.65, 2.42, -.62)], 15); n = LR(s)
        for i in range(15): u = i / 14; d = norm(V(s * (.05 + .95 * u ** 1.5), -1 + .75 * u ** 1.5, -.35)); [M.tube([A[i] + V(0, -.01, .02 + .035 * k), A[i] + d * l * .5 + V(0, 0, .035 * k), A[i] + d * l], [.03, w, .003], 'fea', 'fore' + n, m=5, n=6, flat=.12, side=np.cross(d, V(0, 0, 1))) for k, l, w in ((0, .62, .085), (1, .34, .07))]
        B = curve([V(s * .35, 1.64, -.02), V(s * .6, 1.78, -.1), V(s * .88, 2.08, -.1), V(s * 1.1, 2.32, -.12)], 9)
        for i in range(9): d = norm(V(s * .15, -1, -.3)); M.tube([B[i] + V(0, 0, .05), B[i] + d * .22 + V(0, 0, .05), B[i] + d * .42], [.03, .075, .003], 'fea', wb_(n), m=5, n=6, flat=.14, side=np.cross(d, V(0, 0, 1)))
        c = M.surf(.9, s * 30, .03); M.tube([M.surf(1.5, s * 20, .01), M.surf(1.2, s * 30, .03), c, c + V(s * .12, .14, -.2)], [.012, .035, .035, .002], 'gold', 'head', m=7, n=14, flat=.5)      # 黄金の額あて
    # 背の光輪
    O = V(0, 2.62, .52); [M.tube([O + V(math.sin(a) * R, math.cos(a) * R, 0) for a in np.linspace(0, 2 * math.pi, 41)], r, 'gold', 'head', m=6, n=60, cap=(False, False), glow=.3) for R, r in ((.62, .028), (.5, .014))]
    for i in range(16): a = i * math.pi / 8; d = V(math.sin(a), math.cos(a), 0); l = .26 if i % 2 == 0 else .15; M.tube([O + d * .62, O + d * (.62 + l * .5), O + d * (.62 + l)], [.035, .032, .001], 'gold', 'head', m=5, n=4, flat=.5, side=(0, 0, 1), glow=.3)
    neckring(M, 3, 'gold', .026, None, .045); rings(M); breast(M, 0xf6e2a8); retex(M, 'wing', lambda p: [p.star((i + .5) / 4, .66, .12, 0xffffff, 8, .4, .8) for i in range(4)], 1.3); nose(M, .2, 'gold')
def miel_(M):
    """花とはちみつの竜。つばさは大きな花びら、首と尾に花。"""
    M.warp = shape(.10, .02, .18, .10, 1.14, .96, 1.06, .04); common(M, 0xff9cc0); grade = lambda k, a, b, c_, ln=None: M.tex(k, 48, 96, lambda p: (p.grad([(0, a), (.45, b), (1, c_)]), [p.line([(.5, 0), (.5 + x, 1)], ln or light(c_, .6), .016, .55) for x in (-.36, -.18, 0, .18, .36)]))
    grade('pw', 0xfff0a8, 0xffc4d8, 0xff7cae); grade('pr', 0xffffff, 0xffd8e6, 0xff94bc); grade('pwh', 0xfff4c8, 0xffffff, 0xffe4ee, 0xffc4d8); shade2(M, 'lf', 0x5cb244, 0xd0f47a, lambda p: p.line([(.5, 0), (.5, 1)], 0xf0ffc0, .05, .7)); plain(M, 'pt', 0xffffff, bot=0xffb0cc); plain(M, 'pc', 0xffcf4a); gemtex(M, 'gH', 0xffa81e); M.gloss.update(pw=.35, pr=.25, gH=1.)
    ruff(M, 'pr', 13, .46, .15, 4, 118, .3, 3, .2); ruff(M, 'pwh', 9, .30, .11, 3, 110, .5, 2, .1); neckring(M, 7, 'gold', .026, None, .05)
    for s in (-1, 1):                                                                     # 花びらを重ねたつばさ
        n = LR(s); A = curve([V(s * 1.05, 2.28, -.12), V(s * 1.75, 2.64, -.3), V(s * 2.75, 2.46, -.62)], 9)
        for k, (l, w, dz, key) in enumerate(((1.42, .27, -.03, 'pw'), (.92, .22, .05, 'pr'), (.50, .16, .11, 'pwh'))):
            for i in range(9 - k): u = (i + .5 * k) / 8; o = lerp(A[min(8, i)], A[min(8, i + 1)], .5 * k); d = norm(V(s * (-.12 + 1.02 * u ** 1.3), -1 + .95 * u ** 1.6, -.30)); L = l * (1.08 - .32 * abs(u - .45)); M.tube([o + V(0, .02, dz), o + d * L * .45 + V(0, 0, dz + .05), o + d * L * .8 + V(0, 0, dz + .03), o + d * L + V(0, 0, dz)], [.05, w, w * .82, .006], key, 'fore' + n, m=7, n=8, flat=.10, side=np.cross(d, V(0, 0, 1)))
        B = curve([V(s * .35, 1.66, -.04), V(s * .7, 1.86, -.1), V(s * 1.08, 2.28, -.12)], 5)
        for k, (l, w, dz, key) in enumerate(((.85, .24, 0, 'pw'), (.48, .18, .08, 'pr'))): [M.tube([B[i] + V(0, 0, dz), B[i] + norm(V(s * .1, -1, -.3)) * l * .5 + V(0, 0, dz + .04), B[i] + norm(V(s * .1, -1, -.3)) * l * (.8 + .05 * i)], [.05, w, .006], key, wb_(n), m=7, n=7, flat=.10, side=(1, 0, 0)) for i in range(5)]
        for T, D in ((V(s * 1.0, 2.24, .02), V(s * .5, .5, .1)), (V(s * .9, 2.12, .02), V(s * .1, .75, .15)), (V(s * .7, 1.92, .04), V(-s * .2, .6, .2)), (V(s * 1.25, 2.42, -.08), V(s * .55, .35, .1))): M.tube([T, T + D * .5, T + D], [.03, .12, .002], 'lf', 'fore' + n if abs(T[0]) > .95 else wb_(n), m=6, n=6, flat=.2, side=(0, .3, 1))
        flower(M, V(s * 1.12, 2.36, .06), .17, 'pt', 'pc', 'fore' + n, (0, .3, 1), 6); flower(M, M.surf(.86, s * 74, .02), .12, 'pt', 'pc', 'head', (s * .8, .4, .4), 6)
        for k, (zz, a, r_) in enumerate(((1.0, 26, .10), (.92, 50, .085), (.80, 72, .08))): flower(M, M.surf(zz, s * a, .03), r_, 'pr' if k % 2 else 'pt', 'pc', 'head', (s * a / 90, 1, .5), 5)
        for y, z in ((.62, -.02), (.80, -.1)): c = V(s * .52, y, z); [M.tube([c, c + V(s * .14, -.02 + .1 * q, .1 * q), c + V(s * .24, -.10 + .12 * q, .16 * q - .05)], [.03, .085, .002], 'pr', 'shin' + n if y < .7 else 'leg' + n, m=6, n=6, flat=.2, side=(0, 1, 1)) for q in (-1, 0, 1)]
    for i, a in ((15, 30), (20, -34), (27, 22), (34, -26), (40, 18)): c, n, t, b = on(M, i, a, .03); flower(M, c, .12 if i % 2 else .10, 'pt', 'pc', b, n, 5); M.tube([c, c + (t + n * .3) * .13, c + (t + n * .1) * .24], [.02, .06, .002], 'lf', b, m=6, n=5, flat=.2)
    e = V(0, 1.10, -2.42); N = norm(V(0, .45, -1)); X = V(1, 0, 0); Y = np.cross(N, X)                             # 尾の大きな花
    for n, R, h, w, o in ((6, .62, .10, .25, 0), (5, .40, .26, .19, .5)): [M.tube([e, e + (X * math.sin(a) + Y * math.cos(a)) * R * .55 + N * h, e + (X * math.sin(a) + Y * math.cos(a)) * R + N * h * .5], [.05, w, .02], 'pw' if n == 6 else 'pr', '~tail4', m=8, n=8, flat=.16, side=np.cross(N, X * math.sin(a) + Y * math.cos(a))) for a in o + np.linspace(0, 2 * math.pi, n + 1)[:-1]]
    [M.tube([e + N * .05, e + N * .28 + (X * math.sin(a) + Y * math.cos(a)) * .12], [.012, .020], 'pc', '~tail4', m=5, n=4) for a in np.linspace(0, 2 * math.pi, 7)[:-1]]; [M.tube([e - N * .05, e + V(x, .02, .1) * .6, e + V(x * 1.6, -.06, .25)], [.03, .11, .002], 'lf', '~tail4', m=6, n=6, flat=.2, side=(0, 1, 0)) for x in (-.4, .4)]
    c, n, t, b = on(M, 9, 180, .06)                                                         # 胸の、はちの巣の飾り
    X = norm(np.cross(V(0, 1, 0), n)); Y = np.cross(n, X); hexa = lambda q, r_, w: M.tube([q + (X * math.sin(a) + Y * math.cos(a)) * r_ for a in np.linspace(0, 2 * math.pi, 7)], w, 'gold', b, m=5, n=18, hard=True, cap=(False, False))
    for x, y in ((0, 0), (-.105, .06), (.105, .06), (0, -.12), (-.21, .12), (.21, .12)): q = c + X * x + Y * y - n * (abs(x) ** 2 * 1.2); hexa(q, .062, .014); M.ball(q, .045, 'gH', b, m=8, n=6, glow=.5)
    M.tube([c - Y * .17, c - Y * .22 + n * .01, c - Y * .30, c - Y * .34], [.008, .022, .034, .002], 'gH', b, m=8, n=8, glow=.6); rings(M); nose(M, .16)
def breast(M, c, g='gE', i0=6, i1=12):
    """胸の装甲板。"""
    metal(M, 'bp', c, 160, 96, 0xe9b44c, lambda p: (p.star(.5, .5, .28, 0xe9b44c, 8, .45), [p.line([(.5 + s * .12, .2), (.5 + s * .3, .5) + (.5 + s * .12, .8)], 0xe9b44c, .03) for s in (-1, 1)])); M.gloss['bp'] = .8; G = []
    for i in range(i0, i1 + 1): w = 64 - 34 * ((i - i0) / (i1 - i0)) ** 1.8; G.append([on(M, i, 180 + a, .055 + .02 * math.cos(math.radians(a)))[0] for a in np.linspace(-w, w, 15)])
    G = np.array(G); k = M.grid(G, 'bp', 'hips', flip=None, center=M.core[0][9, :3]); L = np.vstack([G[0], G[1:, -1], G[-1][::-1][1:], G[::-1, 0][1:]]); M.tube(L, .02, 'gold', 'hips', m=6, n=len(L) * 2); q = on(M, 9, 180, .085); brooch(M, q[0], .085, g, 'hips', q[1], 8)
def nidra_(M):
    M.warp = shape(.10, .06, .20, .16, 1.14, .95, 1.04, .02); common(M, 0xa070e0); thorns(M, .22); metal(M, 'silv', 0xd9d3f5); shade2(M, 'fur', 0x2c2048, 0xb98af0); ruff(M, 'fur', 15, .46, .08, 3, 122, .05, 3, .4, .05); M.gloss.update(silv=1.)
    for k in (-1, 1): M.tube([V(0, 2.52, 1.04) + V(math.sin(a) * .25 * k, .22 - math.cos(a) * .23, 0) for a in np.linspace(.0, 2.55, 14)], [.045, .04, .026, .002], 'silv', 'head', m=7, n=16, glow=.25)      # 額の三日月
    stars = lambda p: [p.star(p.r.rand(), .15 + .75 * p.r.rand(), .015 + .035 * p.r.rand(), 0xffffff if j % 2 else 0xffd8ff, 4, .3, .9) for j in range(46)]; retex(M, 'wing', lambda p: (p.grad([(0, 0x1c1238, .9), (.45, 0x3a1c70, .55), (1, 0xd070ff, .15)]), stars(p), [(p.oval((i + .5) / 4, .58, .03, .11, 0xf4ecff), p.oval((i + .57) / 4, .55, .026, .095, 0x6a34b0)) for i in range(4)]), 1.5)
    neckring(M, 7, 'silv', .024, 'gE', .035); rings(M, 'silv'); q = on(M, 12, 180, .06); [chain(M, [on(M, 9, 180 + s * 70, .06)[0], on(M, 13, 180 + s * 40, .07)[0], on(M, 15, 180, .07)[0]], 'hips', .017, 15, 'silv') for s in (-1, 1)]; gem(M, on(M, 15, 180, .10)[0] - V(0, .06, 0), .05, 'gE', 'hips', long=1.6); crystals(M, 'gE', [(18, (24, .22)), (26, (-24, .24)), (34, (22, .2)), (42, (-18, .15))])
def icedragon_(M):
    M.warp = shape(.10, .06, .0, .06, 1.12, 1.04, 1.02, .12); common(M, 0xffffff, 0xc8dcf4, 1.08, .42); shade2(M, 'ice', 0x59b8f4, 0xffffff); M.gloss.update(ice=.5); thorns(M, .26, 'ice', 5); nose(M, .32, 'ice')
    crystals(M, 'ice', [(8, (34, .42)), (8, (-34, .42)), (14, (16, .66)), (14, (-20, .6)), (20, (14, .74)), (21, (-18, .66)), (28, (12, .58)), (34, (-12, .5)), (40, (10, .4)), (46, (-8, .3)), (15, (62, .42)), (15, (-62, .42)), (24, (56, .36)), (24, (-56, .36))])
    ruff(M, 'ice', 13, .44, .075, 3, 124, .1, 2, .6)
    for k in range(9): x = (k - 4) * .04; z = 1.45 - abs(k - 4) * .09; M.tube([(x, 1.99, z), (x * 1.1, 1.88, z - .01), (x * 1.15, 1.74 + .035 * abs(k - 4), z - .03)], [.028, .022, .001], 'ice', 'jaw', m=5, n=5, hard=True)       # つららのひげ
    for s in (-1, 1):
        for k, (y, z, l) in enumerate(((.74, .0, .3), (.52, -.02, .24), (1.0, -.24, .34))): c = V(s * (.62 if y > .6 else .56), y, z); M.tube([c, c + V(s * .5, .5, -.35) * l * .6, c + V(s * .6, 1., -.6) * l], [.055, .05, .001], 'ice', ('leg' if y > .6 else 'shin') + LR(s), m=5, n=4, hard=True)
        for a, l in ((-.8, .8), (0, 1.), (.8, .8)): pass
        for t in (.0, .33, .66): c = lerp(V(s * 1.1, 2.32, -.12), V(s * 1.75, 2.62, -.3), t); M.tube([c, c + V(s * .02, .16, -.02), c + V(s * .05, .3 - .08 * t, -.05)], [.045, .036, .001], 'ice', 'fore' + LR(s), m=5, n=4, hard=True)
    retex(M, 'wing', lambda p: [p.poly([((i + a) / 4, y), ((i + a + .16) / 4, y - .12), ((i + a + .3) / 4, y + .03), ((i + a + .13) / 4, y + .16)], 0xffffff, al) for i in range(4) for a, y, al in ((.12, .55, .35), (.5, .42, .25), (.55, .72, .45), (.2, .85, .5))] + [p.star((i + .5) / 4, .6, .1, 0xffffff, 6, .25, .9) for i in range(4)], 1.5); breast(M, 0xa8d4f4); q = on(M, 8, 180, .05)
def valganos_(M):
    M.warp = shape(.20, .10, -.02, .08, 1.30, 1.06, 1.08, .20); common(M, 0xc0483a, 0xe0a03a, 1.15, .5); thorns(M, .34, n=6); nose(M, .4); flametex(M, 'flame', 0xc02a18, 0xff7a2a, 0xffe07a); M.gloss['horn'] = .5
    M.tex('horn', 48, 96, lambda p: (p.grad([(0, 0x1c141c), (.55, 0x5a3438), (.85, 0xd0563a), (1, 0xffb060)]), [p.line([(-.1, y), (.5, y + .03) + (1.1, y)], 0x0c080c, .018, .7) for y in np.linspace(.06, .72, 9)])); M.rects['horn'][2] = lambda p: (p.grad([(0, 0x1c141c), (.55, 0x5a3438), (.85, 0xd0563a), (1, 0xffb060)]), [p.line([(-.1, y), (.5, y + .03) + (1.1, y)], 0x0c080c, .018, .7) for y in np.linspace(.06, .72, 9)])
    for s in (-1, 1):                                                                     # 王冠のような二重の大角と、下へ巻く角
        M.tube([V(s * .1, 2.52, .98), V(s * .2, 2.84, .86), V(s * .34, 3.08, .6), V(s * .28, 3.36, .5)], [.07, .06, .04, .001], 'horn', 'head', m=9, n=16); M.tube([V(s * .28, 2.3, .8), V(s * .52, 2.24, .62), V(s * .62, 2.0, .7), V(s * .56, 1.86, .98), V(s * .46, 1.86, 1.18)], [.08, .075, .06, .036, .001], 'horn', 'head', m=9, n=20)
        for y, z, l in ((1.12, -.3, .42), (.9, -.24, .34), (.6, -.06, .24)): c = V(s * .58, y, z); M.tube([c, c + V(s * .5, .35, -.3) * l * .6, c + V(s * .75, 1., -.55) * l], [.07, .055, .001], 'horn', ('leg' if y > .7 else 'shin') + LR(s), m=7, n=7)
        for t in (.0, .22, .44, .66): c = lerp(V(s * 1.1, 2.32, -.12), V(s * 1.75, 2.62, -.3), t); M.tube([c, c + V(s * .02, .2, -.04), c + V(s * .1, .38 - .1 * t, -.1)], [.05, .036, .001], 'horn', 'fore' + LR(s), m=6, n=6)
        for k in range(3): c = V(s * (.34 + .13 * k), 1.72 + .05 * k, .02); M.tube([c, c + V(s * .12, .24, -.04), c + V(s * .16, .46 - .05 * k, -.18)], [.075, .055, .001], 'horn', 'arm' + LR(s), m=7, n=8)
    ruff(M, 'horn', 11, .5, .06, 4, 116, .3, 2, .8); flames(M, 'flame', 12, 8, 52, .26); breast(M, 0x4a3440); neckring(M, 3, 'gold', .034, None, .05); rings(M); hornrings(M)
    crack = lambda p: [(p.line(q, 0xff5a1a, .012, .7, .006), p.line(q, 0xffd060, .005)) for q in [[(x, y), (x + .025, y + .025), (x - .01, y + .05), (x + .02, y + .08)] for x in (.2, .27, .73, .8) for y in (.08, .3, .52, .74)]]; retex(M, 'body', crack)
    retex(M, 'wing', lambda p: (p.grad([(0, 0x2a1018, .85), (.5, 0x6a1c1c, .5), (1, 0xff7a2a, .3)]), [(p.line(q, 0xff5a1a, .022, .6, .01), p.line(q, 0xffd870, .008)) for i in range(4) for q in ([((i + .5) / 4, .15), ((i + .42) / 4, .4), ((i + .58) / 4, .6), ((i + .46) / 4, .9)], [((i + .42) / 4, .4), ((i + .2) / 4, .62), ((i + .26) / 4, .85)], [((i + .58) / 4, .6), ((i + .8) / 4, .8)])]), 1.5); [chain(M, [on(M, 7, 180 + s * 80, .07)[0], on(M, 11, 180 + s * 62, .12)[0], on(M, 14, 180 + s * 14, .12)[0]], 'hips', .022, 13) for s in (-1, 1)]
    for a, l in ((-.7, .8), (0, 1.1), (.7, .8)): e = V(0, 1.02, -2.28); d = V(math.sin(a), .4, -math.cos(a)); M.tube([e, e + d * l * .28, e + d * l * .42 + V(0, l * .2, 0), e + d * l * .5 + V(0, l * .5, 0)], [.05, .13, .08, .002], 'flame', '~tail4', m=7, n=9, flat=.6, glow=.7)

# ---------------------------------------------------------------- 騎士
def knightfin(M, lit):
    M.res = 2; t = 'trim_'; metal(M, 'gold', 0xe0b54a if lit else 0xb49ad8); M.gloss.update(gold=1., glow=.6)
    for sd in ('top', 'bottom'): pipe(M, 'plate', sd, .010); [pipe(M, 'vam', sd, .0085, which=w) for w in range(6)]
    [pipe(M, 'fauld', 'bottom', .008, which=w) for w in range(4)]; [pipe(M, 'cape', sd, .010) for sd in ('bottom', 'left', 'right')]; [pipe(M, 'tab', sd, .008, which=w) for sd in ('bottom', 'left', 'right') for w in (0, 1)]; [pipe(M, 'paul', 'bottom', .008, which=w) for w in range(3)]; [pipe(M, 'paul', 'bottom', .008, which=w) for w in (4, 5, 6)]
def vald_(M):
    knightfin(M, False); c = V(0, .985, .185); brooch(M, c, .04, 'glow', 'chest', pet=0); metal(M, 'gold', 0xe0a93e)
    for s in (-1, 1):                                                                     # 胸の金のつばさ
        for k in range(4): d = V(s * (.17 - .02 * k), .085 - .055 * k, -.05); M.tube([c + V(s * .035, .012 - .014 * k, 0), c + d * .55 + V(0, 0, .012), c + d], [.011, .015, .001], 'gold', 'chest', m=6, n=8, flat=.5, side=(0, 1, 0))
        o = V(s * .17 * 1.2, .79, .06); chain(M, [o, o + V(s * .02, -.1, .03), o + V(s * .01, -.2, .02), o + V(s * .03, -.28, .03)], '~skR' if s > 0 else '~skL', .010, 10)
        brooch(M, (s * .2 * M.w, 1.09, .125), .022, 'glow', 'arm' + LR(s), (s * .3, .2, 1), 4); M.ball((s * .087 * M.w, .385, .09), (.018, .026, .012), 'glow', 'shin' + LR(s), m=8, n=6, glow=True)
    # えりのけものの毛
    r = np.random.RandomState(2); plain(M, 'fur', 0xf2e8da, bot=0xb39c84)
    for k, (n, rx, rz, y, L) in enumerate(((27, .190, .150, 1.085, .15), (25, .165, .135, 1.125, .13), (21, .135, .115, 1.155, .10))):
        for i in range(n): a = math.radians(lerp(30, 330, i / (n - 1))); d = V(math.sin(a), 0, math.cos(a)); q = V(d[0] * rx, y, d[2] * rz - .01); lock(M, [q + V(0, .02, 0), q + d * L * .5 + V(0, .018, 0), q + d * L + V(.014 * r.randn(), -.06, 0)], .055, 'fur', 'chest', center=(0, .98, 0), n=8, prof=[.6, 1, .8, .45, 0])
    pantex(M, 'pan', 0x7a1828, lambda p: (p.star(.5, .42, .16, 0xe0a93e, 4, .4), p.poly([(.5, .62), (.6, .71), (.5, .8), (.4, .71)], 0xe0a93e))); [panel(M, 'pan', a, .06, .77, .30, (.165, .15), (.25, .24), .5, 'capeIn') for a in (-120, -62, 62, 120)]
    for d in (-1, 1): [wg(M, 1, [(d * .06, 0, z), (d * .13, 0, z + .03), (d * .15, 0, z + .12)], [.03, .024, .001], 'horn', flat=.5, side=(0, 0, 1)) for z in (.38, .62, .86)]
def guardian_(M):
    knightfin(M, True); c = V(0, .985, .185); brooch(M, c, .04, 'glow', 'chest', pet=8); gemtex(M, 'gB2', 0x4f9cff)
    for s in (-1, 1):
        for k in range(4): d = V(s * (.18 - .025 * k), .09 - .05 * k, -.05); M.tube([c + V(s * .035, .012 - .014 * k, 0), c + d * .55 + V(0, 0, .012), c + d], [.011, .019, .001], 'gold', 'chest', m=6, n=8, flat=.4, side=(0, 1, 0))
        for k in range(6): a = .35 + k * .2; L = .42 - .035 * k; d = V(s * math.sin(a), math.cos(a), -.28); o = V(s * .2 * M.w, 1.08, -.03 - .008 * k); M.tube([o, o + d * L * .5 + V(0, .015, 0), o + d * L], [.024, .05, .002], 'feather', 'arm' + LR(s), m=6, n=8, flat=.2, side=(0, 0, 1) if False else np.cross(d, V(0, 0, 1)))
        brooch(M, (s * .2 * M.w, 1.09, .125), .026, 'gB2', 'arm' + LR(s), (s * .3, .2, 1), 4); M.ball((s * .087 * M.w, .385, .09), (.018, .026, .012), 'gB2', 'shin' + LR(s), m=8, n=6, glow=True); swag(M, s * 10, s * 70, .80, .06, .08, False, r=.0085, n=14, drop=('gB2', .016))
    O = V(0, CHIN + .26, -.27)                                                             # 後光と月桂の冠
    [M.tube([O + V(math.sin(a) * R, math.cos(a) * R, 0) for a in np.linspace(0, 2 * math.pi, 37)], r, 'gold', 'head', m=6, n=54, cap=(False, False), glow=.35) for R, r in ((.36, .017), (.30, .008))]
    for i in range(20): a = i * math.pi / 10; d = V(math.sin(a), math.cos(a), 0); l = .15 if i % 2 == 0 else .08; M.tube([O + d * .36, O + d * (.36 + l * .5), O + d * (.36 + l)], [.02, .018, .001], 'gold', 'head', m=5, n=4, flat=.5, side=(0, 0, 1), glow=.35)
    pantex(M, 'pan', 0xf4f2fb, lambda p: (p.star(.5, .4, .15, 0xe0b54a, 8, .4), p.poly([(.5, .6), (.62, .7), (.5, .82), (.38, .7)], 0x3f66b8))); [panel(M, 'pan', a, .06, .77, .32, (.165, .15), (.25, .24), .4, 'capeIn') for a in (-120, -62, 62, 120)]
    # 左うでの盾
    x = -.26 * M.w; metal(M, 'shd', 0xeef0fa, 128, 160, None, lambda p: (p.poly([(.5, .1), (.62, .42), (.95, .5), (.62, .58), (.5, .92), (.38, .58), (.05, .5), (.38, .42)], 0x3f66b8), p.star(.5, .5, .2, 0xe0b54a, 8, .45))); M.gloss['shd'] = .9
    G = []
    for t in np.linspace(0, 1, 9): w = .15 * min(1, .72 + t * 1.1) * (1 - max(0, (t - .45) / .55) ** 2.2) + .002; G.append([(x - .05 * math.cos(u * 1.2) - .01, 1.0 - .46 * t + .03 * math.cos(u * 3), u * w + .01) for u in np.linspace(-1, 1, 11)])
    G = np.array(G); M.sheet(G, 'shd', 'foreL', 'gaunt', thick=.02); L = np.vstack([G[0], G[1:, -1], G[-1][::-1][1:], G[::-1, 0][1:]]); L = L[np.r_[True, np.linalg.norm(np.diff(L, axis=0), axis=1) > 1e-3]]; M.tube(L, .014, 'gold', 'foreL', m=6, n=len(L) * 2); brooch(M, (x - .075, .79, .01), .034, 'gB2', 'foreL', (-1, 0, 0), 8)
FOEFIN = {k[:-1]: v for k, v in list(globals().items()) if k.endswith('_') and callable(v) and k[:-1] in 'vulka melvie zephyr solaris nidra miel icedragon valganos vald guardian'.split()}
