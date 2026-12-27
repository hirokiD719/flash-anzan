"""冒険者12人のデザイン。 python heroes.py 出力先 [id ...]"""
import sys, os
from arms import *
GOLD, STEEL, LEATHER, INK = 0xe9b44c, 0xc9d3e4, 0x7a4a2c, 0x2a2233
HEROES = {}
def hero(f): HEROES[f.__name__] = f; return f

def basics(M, fem):
    gemtex(M, 'gR', 0xff5a3c); gemtex(M, 'gB', 0x4fb4ff); metal(M, 'gold', GOLD); metal(M, 'steel', STEEL); plain(M, 'dark', 0x3a2f3f); plain(M, 'leather', LEATHER); plain(M, 'sole', 0x40302c)
def buckle(M, y, fem, x=0., s=.026, tex='gold', grow=.02, bone='hips'):
    rx, rz, oz = trow(M, y, fem, grow); z = oz + rz * math.sqrt(max(0, 1 - (x / rx) ** 2)); a = np.linspace(0, 2 * math.pi, 5) + math.pi / 4; C = V(x, y, z + .004)
    M.tube([C + V(math.cos(q) * s * 1.35, math.sin(q) * s * 1.1, 0) for q in np.linspace(0, 2 * math.pi, 17)], s * .24, tex, bone, m=6, n=17, sq=3, cap=(False, False)); return C
def boots(M, c, cuff, sole='sole', top=.33, heel=.01, lace=None, trim=None, R=(.062, .06, .055, .046, .044), w=1., fold=True, deco=None):
    def d(p):
        p.grad([(0, light(c, .15)), (.6, c), (1, dark(c, .7))]); p.folds(dark(c, .6), 5, .5, .5, 1)
        if lace:
            for i in range(5): y = .16 + i * .15; p.line([(.42, y), (.58, y + .09)], lace, .022); p.line([(.58, y), (.42, y + .09)], lace, .022)
        if trim: p.trim(.0, .07, trim); p.trim(.9, .07, trim)
        if deco: deco(p)
    M.tex('boot', 128, 128, d); M.tex('shoe', 64, 96, lambda p: (p.grad([(0, dark(c, .8)), (1, light(c, .12))]), p.trim(.42, .07, trim or dark(c, .6)), p.oval(.25, .85, .1, .1, light(c, .6), .5, .03)))
    M.tex('cuff', 128, 32, lambda p: (p.grad([(0, light(cuff, .3)), (1, dark(cuff, .75))]), p.trim(.72, .2, trim or light(cuff, .35))))
    for s in (-1, 1):
        leg(M, s, list(R), 'boot', top, .055, n=12, bone=leg_b(s)); shoe(M, s, 'shoe', sole, heel, w)
        if fold: leg(M, s, [R[0] * 1.06, R[0] * 1.3, R[0] * 1.27, R[0] * 1.12], 'cuff', top + .018, top - .05, n=8, bone='shin' + LR(s)); leg(M, s, [R[0] * .9, R[0] * 1.07], 'cuff', top + .012, top + .018, n=3, bone='shin' + LR(s), flip=False)

def jacket(M, tex, fem, gap, y0, y1, g0=.013, g1=.02, m=30, n=20, bone=spine, **k):
    """前の開いた上着。gap=前の開き（片側の角度）。"""
    y = np.linspace(y0, y1, n); r = table(TORSO_F if fem else TORSO_M, y); g = np.linspace(g0, g1, n); M.ring(np.stack([y * 0, y, r[2]], 1), r[0] * M.w + g, r[1] * (.5 + .5 * M.w) + g, tex, bone, m, 2.15, (180 + gap, 540 - gap) if gap else (0, 360), **k)
def lapels(M, tex, y=1.1, x=.075, drop=.99, z=.125, w=.115):
    for s in (-1, 1): M.sheet([[(s * .03, y - .005, .05), (s * x, y + .015, .02), (s * (x + .01), y + .015, -.045)], [(s * .035, y - .04, .1), (s * w, y - .025, .055), (s * (w + .015), y - .03, -.05)], [(s * .045, drop, z), (s * .1, y - .07, .1), (s * .15, y - .05, -.03)]][::(1 if s < 0 else -1)], tex, 'chest', thick=.012)
def scarf(M, tex, r=1., y=0., loose=.035):
    M.ring(np.array([(0, 1.115, -.004), (0, 1.108, 0), (0, 1.085, .006), (0, 1.058, .012), (0, 1.045, .01)]) + V(0, y, 0), np.array([.058, .082, .096, .09, .06]) * r, np.array([.052, .076, .088, .084, .055]) * r, tex, 'chest', 24, 2, (0, 360), lambda t, a: 1 + loose * np.cos(a * 5 + t * 5))
def collar(M, tex, h=.05, r=.066, y=1.07, open_=0, flare=.012):
    P = lambda k: M.ring(np.array([(0, y + h, -.004), (0, y + h * .5, -.005), (0, y, -.004)]), np.array([r + flare, r + flare * .3, r]) * k, np.array([r + flare, r + flare * .3, r]) * .94 * k, tex, 'chest', 22, 2, (180 + open_, 540 - open_) if open_ else (0, 360), flip=None if k == 1 else True)
    P(1); y_ = M.parts[-1]; Q = M.ring(np.array([(0, y + h, -.004), (0, y, -.004)]), np.array([r + flare, r]) * .93, np.array([r + flare, r]) * .87, tex, 'chest', 22, 2, (180 + open_, 540 - open_) if open_ else (0, 360), line=0.); Q.tri = Q.tri[:, ::-1]
def legs(M, tex, R=(.086, .084, .074, .068, .064), y1=.27, fem=False, hipg=.004, y0=.67, **k):
    torso(M, tex, fem, .8, .6, hipg, bone='hips'); [leg(M, s, list(R), tex, y0, y1, **k) for s in (-1, 1)]
def thigh(M, tex='skin', y1=.3): t = np.linspace(.67, y1, 14); R = np.interp(t, [.05, .1, .2, .27, .36, .42, .55, .67], [.038, .037, .05, .056, .052, .06, .076, .08]); [leg(M, s, list(R), tex, .67, y1) for s in (-1, 1)]
def cloth(M, key, c, w=192, h=128, n=9, deco=None, top=None):
    """布の絵。deco(p) で柄を足す。"""
    M.tex(key, w, h, lambda p: (p.grad([(0, top or light(c, .12)), (.5, c), (1, dark(c, .8))]), p.folds(dark(c, .55), n, .5), deco(p) if deco else 0)); return key
def flower(M, c, r, tex, ctex, bone, nrm=(0, 0, 1), n=5):
    c = V(*c); N = norm(V(*nrm)); X = norm(np.cross(V(0, 1, 0), N)) if abs(N[1]) < .9 else V(1, 0, 0); Y = np.cross(N, X)
    for i in range(n): a = i * 2 * math.pi / n; d = X * math.sin(a) + Y * math.cos(a); M.tube([c, c + d * r * .55 + N * r * .22, c + d * r + N * r * .05], [r * .12, r * .4, r * .16], tex, bone, m=8, n=7, flat=.3, side=np.cross(N, d))
    M.ball(c + N * r * .2, r * .24, ctex, bone, m=8, n=6)

@hero
def allen():
    red, cream, brown = 0xd63a2c, 0xf7ecd9, 0x6b3f28
    M = skeleton('allen', 1., [('~hairB', 'head', (0, 1.33, -.2))], skirt_bones() + [('~scarf1', 'chest', (.05, 1.08, -.1)), ('~scarf2', '~scarf1', (.12, .92, -.2)), ('~scarf3', '~scarf2', (.16, .74, -.26))])
    basics(M, False); face(M, 0xffe0c8, 0xc2501e, 0x8c3b22, fem=False, brow=.75, tilt=.12, mouth='open', extra=lambda p: p.poly([E(-.122, .088), E(-.084, .078), E(-.085, .0735), E(-.12, .081)], 0xfff6ee, .95))
    # 髪: つんつん。前髪は左右に流れる太い房
    hair_tex(M, 0x9c4024, tip=0xd8683a); scalp(M)
    B = [(-62, 88, .06, -.012), (-44, 80, .068, -.02), (-22, 72, .072, -.018), (2, 77, .066, .022), (22, 71, .07, .012), (44, 80, .066, .02), (63, 90, .058, .014)]
    for i, (a, t, w, dx) in enumerate(B): q = S(a, t, 1.17); slock(M, a * .35 + (8 if i % 2 else -6), 16, a, t, w, 1.05, 1.17, more=[q + V(dx, -.05, .008)], key='hair2' if i % 2 else 'hair')
    r = np.random.RandomState(4)
    for n, t0, t1, L, w, up in [(7, 96, 118, .1, .06, (0, -.35, -.1)), (9, 60, 98, .12, .072, (0, .0, -.3)), (9, 34, 74, .135, .08, (0, .3, -.35)), (7, 12, 50, .14, .084, (0, .6, -.35)), (5, 2, 26, .13, .08, (0, .75, -.25))]:
        for i in range(n): spike(M, lerp(78, 282, (i + .5 * (n == 9) * (t0 == 60)) / (n - 1)), t0, t1 + r.randint(-5, 6), w, L * (.85 + .3 * r.rand()), up, 'hair2' if i % 2 else 'hair', da=r.randint(-14, 15))
    for a, da, L in ((40, 22, .13), (-38, -24, .12), (8, 14, .15), (-14, -16, .11)): spike(M, a, 4, 38, .06, L, (0, .9, .1), da=da, l1=1.12)
    for s in (-1, 1): q = S(s * 74, 96, 1.08); slock(M, s * 60, 50, s * 74, 96, .042, 1.08, 1.08, more=[q + V(s * .004, -.05, .012), q + V(-s * .012, -.1, .02)])
    # 服: 生成りのシャツ → 赤い上着 → ベルト
    M.tex('shirt', 192, 128, lambda p: (p.fill(cream), p.folds(0xc9a98e, 10, .5), p.line([(.5, 0), (.5, 1)], 0xb08f72, .012), [p.line([(.48, .14 + i * .1), (.52, .2 + i * .1)], brown, .014) for i in range(4)], [p.line([(.52, .14 + i * .1), (.48, .2 + i * .1)], brown, .014) for i in range(4)]))
    torso(M, 'shirt', False, 1.09, .76, .003)
    def jk(p):
        p.grad([(0, light(red, .1)), (.55, red), (1, dark(red, .72))]); p.folds(dark(red, .5), 12, .5); p.line([(.5, 0), (.5, 1)], dark(red, .6), .008)
        for x0, x1 in ((0, .05), (.95, 1)): p.rect(x0, 0, x1, 1, GOLD); p.line([(x0 if x0 else x1, 0), (x0 if x0 else x1, 1)], dark(GOLD, .5), .01)
        for x in (.18, .82): p.rect(x - .06, .5, x + .06, .53, dark(red, .5)); p.rect(x - .06, .53, x + .06, .56, GOLD)
    M.tex('jacket', 256, 192, jk); gap = 24
    torso(M, 'jacket', False, 1.085, .75, [.014, .02, .02, .018, .02, .024], arc=(gap, 360 - gap)) if False else M.ring(*(lambda y, r: (np.stack([y * 0, y, r[2]], 1), r[0] + np.linspace(.013, .02, 20), r[1] + np.linspace(.013, .02, 20)))(np.linspace(1.085, .74, 20), table(TORSO_M, np.linspace(1.085, .74, 20))), 'jacket', spine, 30, 2.15, (180 + gap, 540 - gap))
    def tail(p):
        p.grad([(0, dark(red, .85)), (1, red)]); p.folds(dark(red, .5), 9, .5); p.trim(.86, .14, GOLD); p.rect(0, 0, .035, 1, GOLD); p.rect(.965, 0, 1, 1, GOLD)
        for i in range(12): x = (i + .5) / 12; p.poly([(x - .025, .82), (x, .7), (x + .025, .82)], GOLD, .9)
    M.tex('tail', 256, 96, tail); plain(M, 'lin', 0x7a2430); skirt(M, 'tail', .8, .5, (.128, .098), (.215, .19), 7, .035, 'lin', arc=(180 + 30, 540 - 30), hem=lambda d: -.05 * (1 - abs(((d % 360) - 180) / 180)) * -1)
    for s in (-1, 1):   # えり
        M.sheet([[(s * .03, 1.095, .055), (s * .075, 1.115, .02), (s * .085, 1.115, -.04)], [(s * .04, 1.06, .098), (s * .115, 1.075, .055), (s * .13, 1.07, -.045)], [(s * .06, .99, .125), (s * .1, 1.03, .1), (s * .15, 1.05, -.03)]][::(1 if s < 0 else -1)], 'lapel', 'chest', thick=.012)
    M.tex('lapel', 64, 48, lambda p: (p.fill(light(red, .12)), p.rect(0, .0, 1, .16, GOLD), p.rect(0, .84, 1, 1, GOLD)))
    M.tex('belt', 256, 24, lambda p: (p.grad([(0, light(brown, .3)), (1, dark(brown, .7))]), p.line([(0, .15), (1, .15)], light(brown, .5), .05), p.line([(0, .85), (1, .85)], light(brown, .4), .05), [p.oval(x, .5, .004, .12, GOLD) for x in np.linspace(.03, .97, 14)]))
    band(M, .79, .042, 'belt', False, .024); buckle(M, .79, False, grow=.03); band(M, .755, .03, 'belt', False, .034, tilt=.03)
    setup(M, 0xff7a3a); arm(M, 'sword', 0xff7a3a)
    M.box((-.135, .725, .055), (.055, .075, .045), 'leather', '~skL', bev=.25); M.box((-.137, .752, .06), (.06, .03, .05), 'belt', '~skL', bev=.25); M.ball((-.137, .742, .09), .008, 'gold', '~skL', m=8, n=5)
    # ズボンとブーツ
    M.tex('pants', 96, 128, lambda p: (p.grad([(0, 0x55525f), (1, 0x3c3947)]), p.folds(0x24222e, 9, .6)))
    torso(M, 'pants', False, .8, .6, .004, bone='hips'); [leg(M, s, [.086, .084, .074, .068, .064], 'pants', .67, .27) for s in (-1, 1)]; boots(M, brown, 0x9a6238, lace=0xe8d3a8, R=(.066, .062, .056, .05, .047), w=1.08)
    for s in (-1, 1): M.ball((s * .087, .345, .052), (.044, .05, .036), 'steel', 'shin' + LR(s), m=12, n=8); leg(M, s, [.075, .077, .075], 'belt', .4, .38, n=4, bone='shin' + LR(s))
    # 腕
    def slv(p): p.grad([(0, light(red, .1)), (1, dark(red, .85))]); p.folds(dark(red, .5), 9, .55); p.trim(.82, .1, GOLD)
    M.tex('sleeve', 96, 128, slv); M.tex('glove', 64, 64, lambda p: (p.fill(brown), p.trim(.0, .16, 0x9a6238), p.folds(dark(brown, .6), 3, .5))); plain(M, 'gloveh', 0x5a3524)
    for s in (-1, 1): sleeve(M, s, [.03, .062, .06, .056, .06, .064], 'sleeve', 1.09, .775); sleeve(M, s, [.046, .056, .052, .044, .04], 'glove', .785, .66); hand(M, s, 'gloveh', 1.1)
    # 竜のうろこの肩当て（左）
    M.tex('scale', 128, 96, lambda p: (p.grad([(0, 0xff8a4a), (1, 0xb5281e)]), [p.oval((i + (j % 2) * .5) / 8, .08 + j * .2, .062, .15, 0x7a1a1a, .55, 0, .03) for j in range(5) for i in range(9)], p.trim(.86, .14, GOLD)))
    dome(M, -1, 'scale', (.084, .078, .088), (.152, 1.05, 0), 22); dome(M, -1, 'scale', (.074, .06, .078), (.168, 1.0, 0), 28, (.2, .6))
    for i, z in enumerate((-.045, 0, .045)): M.tube([(-.18, 1.105 - abs(z) * .3, z), (-.215, 1.14, z * 1.2), (-.235, 1.19 - abs(z), z * 1.3)], [.017, .012, .001], 'claw', 'armL', m=8)
    plain(M, 'claw', 0xfff0d0, bot=0xc98a4a)
    # スカーフ
    M.tex('scarf', 192, 64, lambda p: (p.grad([(0, 0xffc255), (1, 0xe08a26)]), p.folds(0xa85a1c, 14, .5), p.rect(0, .8, 1, .9, 0xfff0c8)))
    M.ring(np.array([(0, 1.13, -.004), (0, 1.125, 0), (0, 1.1, .006), (0, 1.07, .012), (0, 1.06, .01)]), [.05, .078, .092, .088, .06], [.045, .072, .084, .082, .055], 'scarf', 'chest', 24, 2, (0, 360), lambda t, a: 1 + .035 * np.cos(a * 5 + t * 5))
    sb = lambda p: ('~scarf1', '~scarf2', smooth(.98, .86, p[1])) if p[1] > .8 else ('~scarf2', '~scarf3', smooth(.8, .68, p[1]))
    for k, (dx, l) in enumerate(((0, 0), (.05, .1))): M.tube([(.04 + dx, 1.09, -.07), (.09 + dx, 1.0, -.15), (.13 + dx, .86, -.225), (.165 + dx, .7 + l, -.27), (.2 + dx, .56 + l, -.28)], [.03, .04, .046, .052, .056], 'scarf', sb, m=10, n=16, flat=.18, side=(1, 0, .4), wave=lambda t, a: 1 + .1 * np.sin(a * 3 + t * 9))
    return M

@hero
def mirei():
    white, blue, aqua = 0xf8faff, 0x3f7fd0, 0x7cc4ee
    M = skeleton('mirei', 1., [('~hair1', 'head', (0, 1.2, -.19)), ('~hair2', '~hair1', (0, .95, -.22)), ('~sideL', 'head', (-.18, 1.2, .06)), ('~sideR', 'head', (.18, 1.2, .06))], skirt_bones() + [('~bow', 'hips', (0, .84, -.1))])
    basics(M, True); face(M, 0xffe9dc, 0x2f7fd8, 0x5a9fd0, brow=-.35, tilt=-.14, mouth='smile', lash=0x2a3f66, blush=.75, extra=lambda p: (p.poly([E(0, .262) , E(.011, .238) + E(0, .222), E(-.011, .238) + E(0, .262)], 0x4fb4ff), p.oval(*E(-.003, .24), .006, .009, 0xffffff, .9)))
    hair_tex(M, aqua, tip=0xb8e4ff); scalp(M)
    for i, a in enumerate((-34, -20, -6.5, 6.5, 20, 34)): q = S(a, 78, 1.13); slock(M, a * .5, 12, a, 78, .042, 1.05, 1.12, more=[q + V(0, -.03, .003)], prof=[.4, .9, 1, 1, 1, .95, .8], key='hair2' if i % 2 else 'hair')   # 切りそろえた前髪
    for s in (-1, 1):
        sb = lambda p, s=s: ('head', '~side' + LR(s), smooth(1.24, 1.12, p[1])); q = S(s * 60, 92, 1.1)
        slock(M, s * 34, 14, s * 58, 88, .058, 1.05, 1.1, more=[q + V(s * .004, -.08, .012), q + V(s * .0, -.2, .02), q + V(-s * .012, -.3, .012)], bone=sb, n=18, prof=[.3, .9, 1, .95, .9, .85, .7]); slock(M, s * 60, 20, s * 78, 90, .055, 1.05, 1.1, more=[q + V(s * .025, -.12, -.05), q + V(s * .03, -.3, -.05), q + V(s * .02, -.46, -.06)], bone=sb, key='hair2', n=18)
    hb = lambda p: ('head', '~hair1', smooth(1.28, 1.1, p[1])) if p[1] > 1.06 else ('~hair1', '~hair2', smooth(1.02, .85, p[1])); r = np.random.RandomState(2)
    for lay, (rr, yb) in enumerate(((1.06, .56), (1.12, .64))):
        for i, a in enumerate(np.linspace(88, 272, 11 - lay)):
            x = math.sin(math.radians(a)); q = S(a, 92, rr + .03); y = yb + .05 * r.rand() + .12 * abs(x) ** 2; slock(M, a * .92 + 14, 14, a, 92, .068, 1.02, rr + .03, more=[q + V(x * .01, -.16, -.012), q + V(x * .035, -.36, -.035), V(q[0] * 1.2 + .012 * r.randn(), y, q[2] - .05)], key='hair2' if (i + lay) % 2 else 'hair', bone=hb, n=18, prof=[.3, .9, 1, 1, .95, .8, .5, .02], line=1.)
    # 巫女の白い衣と、水の波もようの袖
    cloth(M, 'top', white, 224, 128, 9, lambda p: (p.poly([(.36, -.05), (.5, .62), (.64, -.05)], 0xffe9dc), p.line([(.35, -.05), (.52, .66)], blue, .055), p.line([(.65, -.05), (.48, .66)], blue, .055), p.line([(.33, -.05), (.5, .7)], GOLD, .014), p.line([(.67, -.05), (.5, .7)], GOLD, .014)))
    torso(M, 'top', True, 1.082, .76, .008)
    wave = lambda p, y, c, k=6: [p.line([(i / k, y), ((i + .25) / k, y - .09) + ((i + .5) / k, y), ((i + .75) / k, y + .09) + ((i + 1) / k, y)], c, .022) for i in range(k)]
    cloth(M, 'wide', white, 160, 128, 8, lambda p: (p.trim(.84, .16, blue), wave(p, .74, aqua, 5), wave(p, .66, 0xbfe2fa, 5))); plain(M, 'wideIn', aqua)
    for s in (-1, 1): sleeve(M, s, [.03, .058, .062, .072, .1, .13], 'wide', 1.08, .66, out=.02); sleeve(M, s, [.05, .07, .096, .125], 'wideIn', .85, .662, cap=(False, False), out=.02, flip=False, line=0.); sleeve(M, s, [.034, .032, .03, .028], 'skin', .85, .65); hand(M, s)
    cloth(M, 'sash', blue, 192, 32, 5, lambda p: (p.trim(0, .14, GOLD), p.trim(.84, .16, GOLD))); band(M, .845, .085, 'sash', True, .016); ribbon(M, (0, .85, -.115), .15, 'sashb', '~bow', 1.25, d=-1); cloth(M, 'sashb', blue, 48, 64, 3, lambda p: p.trim(.8, .12, white)); gem(M, (0, .85, .118), .021, 'gB', 'chest')
    cloth(M, 'sk', blue, 256, 128, 0, lambda p: ([p.grad([(0, dark(blue, .55), .0), (.7, dark(blue, .55), .6), (1, dark(blue, .55), .0)], horiz=True, box=(i / 14, 0, (i + 1) / 14, 1)) for i in range(14)], p.trim(.88, .1, white), wave(p, .79, white, 14), p.rect(0, .85, 1, .865, GOLD))); plain(M, 'skin2', 0x2a4a86)
    skirt(M, 'sk', .815, .3, (.103, .085), (.27, .25), 14, .06, 'skin2', curve_=1.25)
    cloth(M, 'over', white, 256, 96, 6, lambda p: (p.trim(.84, .12, GOLD), wave(p, .74, aqua, 9))); skirt(M, 'over', .818, .56, (.11, .092), (.222, .205), 8, .05, 'wideIn', arc=(180 + 24, 540 - 24), hem=lambda d: -.09 * (1 - abs(((d % 360) - 180) / 180)))
    thigh(M, y1=.05); M.tex('sock', 64, 64, lambda p: (p.fill(white), p.trim(0, .12, blue), p.folds(0xb8c4dd, 5, .5))); [leg(M, s, [.062, .061, .052, .044], 'sock', .3, .05, bone='shin' + LR(s)) for s in (-1, 1)]; M.tex('geta', 32, 32, lambda p: p.fill(blue)); [shoe(M, s, 'geta', 'gold', .018) for s in (-1, 1)]
    # 髪かざりとしずくの耳かざり
    for s in (-1, 1): q = S(s * 62, 66, 1.16); ribbon(M, q, .085, 'sashb', 'head', .9, rot=-s * .5, d=.6); gem(M, S(s * 78, 104, 1.06) + V(0, -.05, .0), .014, 'gB', 'head')
    M.tube([S(a, 58, 1.115) for a in np.linspace(-62, 62, 13)], .0065, 'gold', 'head', m=6, n=26); gem(M, S(0, 62, 1.15), .017, 'gB', 'head')
    setup(M, 0x5fc4ff, grip=0xf2f4ff); arm(M, 'staff', 0x5fc4ff, style='drop'); return M

@hero
def fio():
    green, cream, brown, blond = 0x3f9c5a, 0xf6edd6, 0x7a4b2a, 0xf0c266
    M = skeleton('fio', .97, [('~pony1', 'head', (0, 1.5, -.2)), ('~pony2', '~pony1', (0, 1.25, -.33))], skirt_bones() + cape_bones(1.04))
    basics(M, True); face(M, 0xffe4cd, 0x2fa05a, 0xc08a3a, brow=.2, tilt=.16, mouth='cat', ears='elf', lash=0x4a2f1c, blush=.6, extra=lambda p: [p.oval(*E(s * x, y), .0035, .0035, 0xd08a62, .7) for s in (-1, 1) for x, y in ((.05, .088), (.064, .094), (.072, .083))])
    hair_tex(M, blond, tip=0xffe39a); scalp(M)
    for i, (a, t, w, d) in enumerate(((-58, 92, .05, -.01), (-40, 82, .056, -.014), (-21, 77, .058, -.012), (-2, 74, .05, .0), (14, 80, .056, .012), (34, 80, .06, .02), (56, 92, .052, .012))): q = S(a, t, 1.14); slock(M, a * .4 - 10, 14, a, t, w, 1.05, 1.14, more=[q + V(d, -.045, .004)], key='hair2' if i % 2 else 'hair')
    for s in (-1, 1): q = S(s * 66, 98, 1.08); slock(M, s * 50, 30, s * 66, 98, .036, 1.07, 1.08, more=[q + V(s * .002, -.09, .012), q + V(-s * .014, -.17, .016)], n=15)
    updo(M, (0, 1.5, -.2), np.linspace(76, 284, 15), pull=(180, .35))   # 結い上げ
    pb = lambda p: ('head', '~pony1', smooth(1.52, 1.4, p[1])) if p[1] > 1.36 else ('~pony1', '~pony2', smooth(1.34, 1.12, p[1])); r = np.random.RandomState(6)
    for i in range(11): a = i * 2.399; k = .028 + .05 * (i / 11); x, z = math.sin(a) * k, math.cos(a) * k; lock(M, [V(0, 1.5, -.2), V(x * .7, 1.535 + z * .3, -.29 + z * .5), V(x * 1.4, 1.38, -.375 + z), V(x * 1.9, 1.16, -.385 + z * 1.2), V(x * 1.4, .92 + .1 * r.rand(), -.33 + z)], .05, 'hair2' if i % 2 else 'hair', pb, n=16, center=(0, 1.3, -.35), prof=[.4, .8, 1, 1, .85, .5, .0])
    M.ball((0, 1.505, -.215), (.05, .046, .03), 'leather', 'head', m=12, n=7); plain(M, 'leaf', 0x5cb85a, bot=0x2f7a3f)
    for a, l in ((-.7, .12), (.1, .14), (.9, .11)): M.tube([V(.045, 1.52, -.2), V(.07 + math.sin(a) * .03, 1.56 + math.cos(a) * .05, -.19), V(.08 + math.sin(a) * l, 1.56 + math.cos(a) * l, -.2)], [.008, .03, .001], 'leaf', 'head', m=8, n=8, flat=.25, side=(math.cos(a), -math.sin(a), 0))
    cloth(M, 'blouse', cream, 192, 128, 9, lambda p: (p.line([(.5, 0), (.5, .4)], 0xc9b48a, .012), [p.oval(.5, .1 + i * .1, .008, .013, GOLD) for i in range(3)])); torso(M, 'blouse', True, 1.085, .76, .004)
    cloth(M, 'puff', cream, 128, 96, 9, lambda p: p.trim(.84, .16, green)); cloth(M, 'glove', brown, 64, 96, 3, lambda p: (p.trim(0, .1, GOLD), [p.line([(.42, y), (.58, y + .1)], cream, .016) or p.line([(.58, y), (.42, y + .1)], cream, .016) for y in (.2, .35, .5, .65)]))
    for s in (-1, 1): sleeve(M, s, [.028, .07, .084, .08, .066, .046], 'puff', 1.085, .86, n=14, wave=lambda t, a: 1 + .035 * np.cos(a * 9)); sleeve(M, s, [.034, .032, .03], 'skin', .88, .7); sleeve(M, s, [.04, .044, .04, .034], 'glove', .79, .655); hand(M, s, 'glove')
    cloth(M, 'corset', brown, 224, 96, 5, lambda p: (p.trim(0, .1, light(brown, .3)), p.trim(.88, .12, light(brown, .3)), [p.line([(x, .1), (x, .88)], dark(brown, .6), .014) for x in (.3, .38, .62, .7)], [(p.line([(.45, y), (.55, y + .12)], cream, .02), p.line([(.55, y), (.45, y + .12)], cream, .02)) for y in (.16, .32, .48, .64)], p.poly([(.18, .3), (.24, .5) + (.18, .72), (.12, .5) + (.18, .3)], green, .9), p.poly([(.82, .3), (.88, .5) + (.82, .72), (.76, .5) + (.82, .3)], green, .9)))
    torso(M, 'corset', True, .955, .78, .016, n=12)
    leafhem = lambda d: .035 * np.cos(np.radians(d) * 9) 
    cloth(M, 'tunic', green, 256, 96, 8, lambda p: ([p.line([(i / 9 + .055, .25), (i / 9 + .055, .95)], light(green, .35), .014) for i in range(9)], p.trim(.9, .1, 0xcfe88a))); plain(M, 'tunicIn', dark(green, .6)); skirt(M, 'tunic', .8, .55, (.106, .086), (.235, .21), 9, .05, 'tunicIn', hem=leafhem, m=45); skirt(M, 'tunic', .805, .62, (.112, .092), (.21, .188), 9, .05, 'tunicIn', hem=lambda d: -.035 * np.cos(np.radians(d) * 9), m=45)
    M.tex('belt', 192, 24, lambda p: (p.grad([(0, light(brown, .4)), (1, dark(brown, .7))]), p.line([(0, .5), (1, .5)], GOLD, .08))); band(M, .785, .03, 'belt', True, .024, tilt=.012); buckle(M, .785, True, grow=.028, s=.02)
    thigh(M, y1=.3); cloth(M, 'short', dark(brown, .7), 64, 64, 3); torso(M, 'short', True, .78, .6, .004, bone='hips'); [leg(M, s, [.084, .086], 'short', .67, .59, n=6) for s in (-1, 1)]
    boots(M, 0x8a5a34, green, top=.42, lace=cream, R=(.068, .062, .054, .05, .044), trim=None)
    cloth(M, 'cape', green, 160, 128, 7, lambda p: (p.trim(.88, .1, 0xcfe88a), [p.poly([(x, .55), (x + .05, .67) + (x, .82), (x - .05, .67) + (x, .55)], light(green, .4), .8) for x in np.linspace(.12, .88, 6)])); cape(M, 'cape', 'tunicIn', 1.05, .6, .14, .22, 5, -.07, z0=.08, z1=.17, n=12)
    cloth(M, 'hoodc', green, 128, 48, 5, lambda p: p.trim(.82, .18, 0xcfe88a)); scarf(M, 'hoodc', 1.18, -.012); gem(M, (0, 1.05, .125), .018, 'gG', 'chest'); gemtex(M, 'gG', 0x63e08a)
    M.tube([(.11, .8, -.13), (.03, 1.12, -.17)], [.04, .046], 'corset', 'chest', m=12, n=6); [M.tube([(.03 + dx, 1.1, -.17 + dz), (.012 + dx, 1.19, -.178 + dz)], .0045, 'gold', 'chest', m=5, n=2) or M.tube([(.018 + dx, 1.16, -.176 + dz), (.006 + dx, 1.215, -.18 + dz)], [.012, .013], 'puff', 'chest', m=4, n=2, flat=.2) for dx, dz in ((0, 0), (.022, .01), (-.02, .008), (.005, -.02))]
    setup(M, 0x7ff0a0); M.bowc = 0x8a5a34; arm(M, 'bow', 0x7ff0a0, (-1,), style='leaf'); return M

@hero
def gald():
    gold, iron, navy = 0xc9a75c, 0x8993a6, 0x3f4a66
    M = skeleton('gald', 1.32, [], skirt_bones() + cape_bones(1.05)); basics(M, False); M.sx.update(plate=.5, paul=.6)
    def beard(p):
        c = 0x5b4636; o = [E(-.185, .16), E(-.15, .075) + E(-.075, .072), E(-.03, .078) + E(0, .073), E(.03, .078) + E(.075, .072), E(.15, .075) + E(.185, .16), E(.2, -.05), E(-.2, -.05)]; p.poly(o, c); [p.line([E(x, .07 - abs(x) * .05), E(x * .92, .01)], dark(c, .7), .006, .7) for x in np.linspace(-.13, .13, 15)]; p.oval(*E(0, .046), .062, .03, mix(c, 0xffd8bc, .85)); p.line([E(-.02, .046), E(0, .042) + E(.02, .046)], 0x8a3f38, .009); p.poly([E(-.045, .068), E(0, .082) + E(.045, .068), E(.0, .064) + E(-.045, .068)], c); p.line([E(.1, .22), E(.128, .13)], 0xc07860, .009, .8)
    face(M, 0xf4cfae, 0x7a5a3a, 0x5b4636, fem=False, brow=.7, tilt=.12, eh=.66, ew=.84, mouth='none', blush=.1, extra=beard, age=.7)
    hair_tex(M, 0x6a5140, tip=0x86695a, shine=.4); scalp(M, front=62)
    for i, a in enumerate((-60, -42, -24, -6, 12, 30, 48, 64)): spike(M, a * .5 + 8, 44, 68, .046, .08, (.25, .75, .55), 'hair2' if i % 2 else 'hair', da=a * .4, l1=1.07)
    for n, t0, t1, L in ((11, 60, 112, .05), (10, 34, 78, .06), (8, 10, 46, .07)): [spike(M, a, t0, t1, .062, L, (0, .1, -.3), 'hair2' if i % 2 else 'hair', l1=1.07) for i, a in enumerate(np.linspace(80, 280, n))]
    for s in (-1, 1): slock(M, s * 70, 50, s * 76, 104, .04, 1.05, 1.03, n=9)
    for i in range(9): x = (i - 4) * .027; lock(M, [V(x, CHIN + .045 - abs(x) * .1, .135 - x * x * 3), V(x * .95, CHIN + .0 + abs(x) * .28, .137 - x * x * 5), V(x * .6, CHIN - .05 + abs(x) * .35, .125)], .023, 'hair2' if i % 2 else 'hair', n=8)
    cloth(M, 'gamb', navy, 160, 128, 0, lambda p: [p.line([(i / 14, 0), ((i + 3) / 14, 1)], dark(navy, .6), .012) or p.line([(i / 14, 0), ((i - 3) / 14, 1)], dark(navy, .6), .012) for i in range(-3, 18)]); torso(M, 'gamb', False, 1.085, .7, .004); legs(M, 'gamb', (.088, .086, .078, .07, .066))
    crest = lambda p: (p.poly([(.5, .24), (.565, .32), (.565, .5), (.5, .66), (.435, .5), (.435, .32)], gold), p.poly([(.5, .28), (.55, .34), (.55, .49), (.5, .61), (.45, .49), (.45, .34)], navy), p.star(.5, .44, .1, 0xffe9a0, 8, .5))
    metal(M, 'plate', iron, 256, 160, None, lambda p: (p.trim(0, .06, gold), p.trim(.9, .1, gold), p.line([(.5, 0), (.5, 1)], dark(iron, .6), .01), p.line([(.28, .1), (.36, .6) + (.5, .8), (.64, .6) + (.72, .1)], gold, .03), crest(p), [p.oval(x, .84, .006, .012, 0xfff0c8) for x in np.linspace(.03, .97, 22)])); torso(M, 'plate', False, 1.07, .83, [.012, .03, .036, .03, .026, .02], n=16)
    metal(M, 'fauld', iron, 128, 48, None, lambda p: (p.trim(.76, .24, gold), [p.oval(x, .4, .012, .06, 0xfff0c8) for x in (.06, .5, .94)]))
    for i, y in enumerate((.83, .785, .74)): skirt(M, 'fauld', y, y - .07, (.118 + i * .012, .102 + i * .012), (.142 + i * .014, .126 + i * .014), 0, 0, 'dark', n=5, m=28, bone='hips')
    def tab(p): p.grad([(0, navy), (1, dark(navy, .8))]); p.folds(dark(navy, .5), 5, .5); p.rect(0, 0, .09, 1, gold); p.rect(.91, 0, 1, 1, gold); p.trim(.9, .1, gold); p.star(.5, .5, .15, 0xffe9a0, 8, .5)
    M.tex('tab', 96, 128, tab); skirt(M, 'tab', .77, .4, (.142, .128), (.17, .2), 0, 0, 'gamb', arc=(150, 210), n=10, m=12, bone='~skF'); skirt(M, 'tab', .77, .42, (.142, .128), (.17, .2), 0, 0, 'gamb', arc=(-30, 30), n=10, m=12, bone='~skB')
    metal(M, 'paul', iron, 160, 80, None, lambda p: (p.trim(.8, .2, gold), p.trim(.3, .06, gold), [p.oval(x, .6, .009, .02, 0xfff0c8) for x in np.linspace(.04, .96, 12)])); metal(M, 'vam', iron, 96, 96, gold, lambda p: p.line([(.5, .12), (.5, .85)], gold, .04))
    for s in (-1, 1):
        for i, (rx, y, x) in enumerate(((.112, 1.06, .158), (.098, 1.005, .17), (.086, .955, .176))): dome(M, s, 'paul', (rx, rx * .84, rx * 1.04), (x, y, 0), 16 + i * 5, (0, .54) if i == 0 else (.18, .56))
        sleeve(M, s, [.05, .058, .056, .05], 'gamb', .97, .78); M.ball((s * .186 * M.w, .85, -.012), (.056, .05, .056), 'paul', 'fore' + LR(s), m=12, n=8); sleeve(M, s, [.07, .068, .058, .05], 'vam', .83, .66, bone='fore' + LR(s)); hand(M, s, 'steel', 1.3)
        leg(M, s, [.07, .078, .072, .06, .054], 'vam', .35, .07, bone='shin' + LR(s)); M.ball((s * .087 * M.w, .38, .022), (.07, .062, .062), 'paul', 'shin' + LR(s), m=12, n=8); shoe(M, s, 'steel', 'sole', 0, 1.2, 1.05)
    collar(M, 'plate2', .055, .085, 1.055, 40); metal(M, 'plate2', iron, 96, 32, gold)
    cloth(M, 'cape', 0x7a2f35, 192, 160, 9, lambda p: (p.trim(.92, .08, gold), p.star(.5, .5, .16, gold, 8, .5))); plain(M, 'capeIn', 0x3a1a22); cape(M, 'cape', 'capeIn', 1.07, .3, .15, .24, 6, 0, z0=.105, z1=.23)
    setup(M, 0xffe066, trim=gold); arm(M, 'axe', 0xffe066, style='double', r=.27); return M

@hero
def riese():
    white, teal, orange = 0xf6f7f0, 0x2f9f80, 0xf08a3c
    M = skeleton('riese', .98, [], skirt_bones() + [('~scarf1', 'chest', (0, 1.06, -.09)), ('~scarf2', '~scarf1', (0, .92, -.2)), ('~scarf3', '~scarf2', (0, .76, -.27))]); basics(M, True)
    face(M, 0xffe0c6, 0x1f9a78, 0x2f8a70, brow=.5, tilt=.1, mouth='open', blush=.6, lash=0x1c3a34)
    hair_tex(M, 0x55bf9c, tip=0x9ff0d0); scalp(M)
    for i, (a, t, w, d) in enumerate(((-60, 94, .052, .008), (-42, 86, .058, -.01), (-24, 77, .06, -.018), (-6, 70, .052, -.02), (12, 74, .058, .012), (32, 82, .062, .018), (54, 92, .054, .002))): q = S(a, t, 1.14); slock(M, a * .4 + 6, 14, a, t, w, 1.05, 1.14, more=[q + V(d, -.05, .004)], key='hair2' if i % 2 else 'hair')
    for i, a in enumerate(np.linspace(68, 292, 14)): q = S(a, 104, 1.17); c = -norm(V(q[0], 0, q[2])); slock(M, a * .9 + 18, 14, a, 104, .072, 1.04, 1.17, more=[q + V(0, -.07, 0) - c * .006, q + V(0, -.125, 0) + c * .04], key='hair2' if i % 2 else 'hair', prof=[.3, .9, 1, 1, .95, .7, .1])   # 内巻きのボブ
    for a in (150, 200): spike(M, a, 6, 34, .04, .1, (0, .6, 0), da=20)
    # 風車のかみかざり
    c = S(52, 60, 1.2); N = norm(c - HC); X = norm(np.cross(V(0, 1, 0), N)); Y = np.cross(N, X); plain(M, 'vane', orange, bot=0xffd27a)
    for i in range(4): a = i * math.pi / 2 + .4; d = X * math.sin(a) + Y * math.cos(a); e = X * math.sin(a + .75) + Y * math.cos(a + .75); M.sheet([[c, c + d * .035 + N * .012], [c + e * .055, c + d * .07 + e * .025]], 'vane', 'head', thick=.004)
    M.ball(c + N * .008, .013, 'gold', 'head', m=8, n=6)
    cloth(M, 'vest', white, 224, 160, 9, lambda p: (p.poly([(.37, 0), (.63, 0), (.56, 1), (.44, 1)], teal), p.line([(.37, 0), (.44, 1)], GOLD, .022), p.line([(.63, 0), (.56, 1)], GOLD, .022), [(p.oval(.5, .15 + i * .17, .013, .018, GOLD), p.line([(.46, .15 + i * .17), (.54, .15 + i * .17)], GOLD, .012)) for i in range(5)], p.trim(.94, .06, GOLD))); torso(M, 'vest', True, 1.085, .765, .01); collar(M, 'colr', .045, .064, 1.066, 25); cloth(M, 'colr', teal, 96, 32, 0, lambda p: p.trim(0, .2, GOLD))
    cloth(M, 'slv', white, 96, 96, 6, lambda p: (p.trim(.8, .2, teal), p.rect(0, .76, 1, .8, GOLD))); cloth(M, 'glv', 0x6b4630, 64, 64, 3, lambda p: (p.trim(0, .16, GOLD), p.trim(.5, .1, orange)))
    for s in (-1, 1): sleeve(M, s, [.03, .068, .072, .066, .06], 'slv', 1.085, .9, n=12); sleeve(M, s, [.035, .033, .031], 'skin', .92, .7); sleeve(M, s, [.042, .045, .04, .034], 'glv', .8, .655); hand(M, s, 'glv')
    metal(M, 'spl', 0xb8c6cc, 96, 64, GOLD); dome(M, -1, 'spl', (.078, .07, .08), (.15, 1.045, 0), 20); dome(M, -1, 'spl', (.068, .056, .07), (.164, 1.0, 0), 26, (.2, .58)); M.tex('strap', 192, 24, lambda p: (p.fill(0x6b4630), p.line([(0, .5), (1, .5)], 0xb08050, .1))); band(M, .95, .026, 'strap', True, .017, tilt=.05); buckle(M, .95, True, .03, .015, grow=.022, bone='chest')
    ck = lambda p: ([p.grad([(0, dark(teal, .5), .0), (.75, dark(teal, .5), .6), (1, dark(teal, .5), 0)], horiz=True, box=(i / 14, 0, (i + 1) / 14, 1)) for i in range(14)], p.trim(.84, .1, white), p.rect(0, .78, 1, .8, orange)); cloth(M, 'sk', teal, 256, 96, 0, ck); plain(M, 'skIn', dark(teal, .55)); skirt(M, 'sk', .8, .535, (.107, .088), (.245, .225), 14, .06, 'skIn'); band(M, .795, .038, 'strap', True, .02); buckle(M, .795, True, grow=.026, s=.021); band(M, .765, .024, 'strap', True, .03, tilt=-.03)
    thigh(M, y1=.3); cloth(M, 'spats', 0x27453f, 48, 48, 2); torso(M, 'spats', True, .78, .6, .003, bone='hips'); [leg(M, s, [.082, .083, .078], 'spats', .67, .52, n=7) for s in (-1, 1)]
    boots(M, white, teal, top=.34, trim=GOLD, R=(.06, .057, .052, .046, .043)); [leg(M, s, [.064, .063, .056], 'spl', .3, .13, n=8, bone='shin' + LR(s), arc=None) if False else M.ball((s * .088, .365, .038), (.044, .05, .036), 'spl', 'shin' + LR(s), m=12, n=8) for s in (-1, 1)]
    cloth(M, 'scarf', orange, 192, 64, 12, lambda p: (p.rect(0, .78, 1, .84, 0xfff2d0), p.rect(0, .88, 1, .94, 0xfff2d0))); scarf(M, 'scarf', 1.04); sb = lambda p: ('~scarf1', '~scarf2', smooth(.98, .86, p[1])) if p[1] > .8 else ('~scarf2', '~scarf3', smooth(.8, .68, p[1]))
    for x, l in ((-.035, 0), (.05, .09)): M.tube([(x * .6, 1.07, -.07), (x, 1.0, -.15), (x * 1.4, .86, -.225), (x * 1.9, .7 + l, -.27), (x * 2.3, .54 + l, -.28)], [.026, .036, .043, .05, .054], 'scarf', sb, m=10, n=16, flat=.18, side=(1, 0, 0), wave=lambda t, a: 1 + .1 * np.sin(a * 3 + t * 9))
    setup(M, 0x7ff0b8, grip=0x8a5a34); arm(M, 'lance', 0x7ff0b8, style='plain'); return M

@hero
def toto():
    green, sand, red = 0x2f7a5a, 0xdcc692, 0xd0463a
    M = skeleton('toto', .95, [], skirt_bones() + cape_bones(1.04)); basics(M, False)
    face(M, 0xf6cba4, 0x6aa03a, 0x7d5a3a, fem=False, brow=.35, tilt=.12, mouth='smirk', blush=.45, extra=lambda p: (p.poly([E(-.022, .094), E(.022, .1), E(.022, .084), E(-.022, .078)], 0xfff1dc), p.line([E(-.01, .096), E(-.01, .08)], 0xd8b48a, .004), p.line([E(.01, .099), E(.01, .083)], 0xd8b48a, .004)))
    hair_tex(M, 0x8a6440, tip=0xc09060); scalp(M, back=.96)
    for i, (a, t, w, d) in enumerate(((-56, 92, .056, -.022), (-36, 82, .062, -.03), (-14, 74, .06, -.016), (8, 80, .058, .018), (30, 77, .064, .03), (54, 92, .056, .02))): q = S(a, t, 1.12); slock(M, a * .4 + 10, 20, a, t, w, 1.02, 1.12, more=[q + V(d, -.05, .012)], key='hair2' if i % 2 else 'hair')
    for s in (-1, 1): slock(M, s * 60, 60, s * 70, 104, .034, 1.03, 1.04, more=[S(s * 70, 112, 1.04) + V(0, -.05, .015)])
    # ねこ耳のフード
    cloth(M, 'hood', green, 224, 160, 10, lambda p: (p.trim(.93, .07, sand), p.line([(.5, 0), (.5, .92)], dark(green, .55), .012), [p.line([(.488, y), (.512, y + .02)], sand, .01) for y in np.linspace(.05, .88, 14)])); plain(M, 'hoodIn', dark(green, .5))
    th = np.linspace(0, 1, 14); A = np.linspace(-180, 180, 37); P = np.zeros((14, 37, 3))
    for j, a in enumerate(A):
        lim = lerp(50, 134, smooth(38, 92, abs(a)))
        for i, t in enumerate(th): P[i, j] = S(a, 1 + lim * t, 1.2 + .035 * math.sin(t * 3)) + V(0, .008, -.02 * (abs(a) > 90) - .05 * math.exp(-((abs(a) - 180) / 40) ** 2) * math.sin(t * math.pi))
    M.uvback = 1; k = M.grid(P, 'hood', 'head', center=HC, spherical=(HC, .4)); M.grid(HC + (P - HC) * .955, 'hoodIn', 'head', center=HC, flip=None, line=0.); M.parts[-1].tri = M.parts[-1].tri[:, ::-1]
    rim = P[-1]; M.tube(list(rim[4:33]), .015, 'hoodr', 'head', m=8, n=60, cap=(True, True)); cloth(M, 'hoodr', sand, 32, 64, 0)
    for s in (-1, 1): c = S(s * 38, 26, 1.2); M.tube([c + V(-s * .0, -.03, 0), c + V(s * .02, .055, -.005), c + V(s * .035, .135, -.012)], [.075, .056, .002], 'hoodr2', 'head', m=10, n=8, flat=.5, side=(1, -.2 * s, 0)); M.tube([c + V(s * .004, -.01, .025), c + V(s * .02, .045, .024), c + V(s * .032, .1, .006)], [.045, .034, .002], 'earin', 'head', m=8, n=7, flat=.35, side=(1, 0, 0), line=0.)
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
    M.sx.update(scf=.6); cloth(M, 'scf', red, 128, 48, 8, lambda p: [p.star(x, .5, .16, 0xffd9a0, 4, .4) for x in np.linspace(.05, .95, 9)]); scarf(M, 'scf', 1.1); cloth(M, 'cape', green, 160, 128, 8, lambda p: (p.trim(.9, .1, sand), p.rect(.62, .5, .76, .66, 0x5a9a72), [p.line([(x, .48), (x, .52)], sand, .012) for x in (.64, .69, .74)])); cape(M, 'cape', 'hoodIn', 1.04, .5, .135, .24, 5, -.05, z0=.085, z1=.2, n=13)
    setup(M, 0x7ff0a0, grip=0x3a2a22); arm(M, 'dagger', 0x7ff0a0, (-1, 1)); return M

@hero
def igna():
    wine, gold, orange = 0x8a2f55, 0xffc84a, 0xff8a3c
    M = skeleton('igna', .98, [(n, p, a) for s in (-1, 1) for n, p, a in (('~tw1' + LR(s), 'head', (s * .19, 1.5, -.06)), ('~tw2' + LR(s), '~tw1' + LR(s), (s * .31, 1.25, -.1)))], skirt_bones(.82) + [('~bow', 'hips', (0, .86, -.1)), ('~slL', 'foreL', (-.19, .72, 0)), ('~slR', 'foreR', (.19, .72, 0))]); basics(M, True)
    face(M, 0xffdfc2, 0xe8641c, 0xc05a24, brow=.35, tilt=.2, mouth='open', blush=.7, lash=0x5a2018, extra=lambda p: [p.poly([E(s * .118, .098), E(s * .128, .083) + E(s * .118, .068), E(s * .108, .083) + E(s * .118, .098)], 0xff5a3a, .85) for s in (-1, 1)])
    hair_tex(M, 0xf58a42, tip=0xffd06a); scalp(M)
    for i, (a, t, w, d) in enumerate(((-56, 92, .05, -.008), (-38, 80, .056, -.012), (-19, 75, .058, .01), (0, 80, .05, .0), (19, 75, .058, -.01), (38, 80, .056, .012), (56, 92, .05, .008))): q = S(a, t, 1.14); slock(M, a * .4, 14, a, t, w, 1.05, 1.14, more=[q + V(d, -.045, .004)], key='hair2' if i % 2 else 'hair')
    r = np.random.RandomState(3)
    for s in (-1, 1):
        q = S(s * 64, 98, 1.08); slock(M, s * 46, 30, s * 64, 98, .038, 1.07, 1.08, more=[q + V(0, -.1, .012), q + V(-s * .02, -.2, .016)], n=15); T = V(s * .185, 1.5, -.06)
        updo(M, T, [s * a for a in (76, 94, 112, 130, 148, 164, 178)], pull=(s * 100, .4))
        tb = lambda p, s=s: ('~tw1' + LR(s), '~tw2' + LR(s), smooth(1.36, 1.12, p[1]))
        for i in range(8): a = i * 2.399; k = .02 + .05 * i / 8; x, z = math.sin(a) * k, math.cos(a) * k; lock(M, [T, T + V(s * .08 + x * .6, .045 + z * .2, z * .5), T + V(s * .15 + x * 1.3, -.12, z * 1.3 - .03), T + V(s * .16 + x * 1.6, -.36, z * 1.6 - .05), T + V(s * .1 + x, -.58 + .08 * r.rand(), z - .02)], .05, 'hair2' if i % 2 else 'hair', tb, n=16, center=T + V(s * .14, -.22, -.03), prof=[.4, .9, 1, 1, .85, .5, 0])
        flower(M, T + V(s * .03, .02, .035), .062, 'petal', 'gold', 'head', (s * .5, .2, 1)); M.tube([T + V(s * .03, 0, .05), T + V(s * .035, -.06, .065), T + V(s * .038, -.13, .06)], [.004, .008, .012], 'petal2', '~tw1' + LR(s), m=6, n=6)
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
    setup(M, 0xff9a3c); M.bowc = 0xb03a3a; arm(M, 'bow', 0xff9a3c, (-1,), style='flame'); return M

@hero
def nox():
    navy, violet, gold = 0x352d62, 0x8f7fd0, 0xf5d66e
    M = skeleton('nox', .98, [('~hat', 'head', (0, 1.72, -.1))], skirt_bones(.8) + cape_bones(1.05)); basics(M, False)
    def ex(p): [p.line([E(s * .055, .098), E(s * .085, .084) + E(s * .118, .097)], 0x9a7fb0, .008, .5, .003) for s in (-1, 1)]; p.star(*E(.128, .072), .017, gold, 4, .3)
    face(M, 0xf8e2d8, 0x8a68e0, 0x57508c, fem=False, brow=-.55, tilt=-.1, eh=.82, mouth='calm', blush=.15, extra=ex, lash=0x2a2244)
    hair_tex(M, 0x6b63a8, tip=0xa89ae8); scalp(M)
    for i, (a, t, w, d) in enumerate(((-60, 98, .05, .004), (-42, 90, .058, -.004), (-23, 86, .06, .012), (-4, 78, .052, .02), (15, 84, .058, .014), (36, 90, .06, .002), (58, 98, .052, -.004))): q = S(a, t, 1.13); slock(M, a * .45 - 6, 16, a, t, w, 1.04, 1.13, more=[q + V(d, -.05, .004)], key='hair2' if i % 2 else 'hair')
    r = np.random.RandomState(9)
    for i, a in enumerate(np.linspace(68, 292, 13)): q = S(a, 104, 1.13); o = norm(V(q[0], 0, q[2])); slock(M, a * .9 + 18, 16, a, 104, .068, 1.03, 1.13, more=[q + V(0, -.06, 0) + o * .004, q + V(0, -.12 - .03 * r.rand(), 0) + o * (.03 if i % 3 == 0 else -.012)], key='hair2' if i % 2 else 'hair')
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
    cloth(M, 'cape', violet, 192, 160, 10, lambda p: (star(p, 16, .15, .8, .045), p.trim(.92, .08, gold))); cape(M, 'cape', 'hatIn', 1.05, .34, .14, .25, 6, .0, z0=.09, z1=.22); gem(M, (0, 1.045, .118), .02, 'gY', 'chest')
    setup(M, 0xb58aff, trim=gold, grip=0x4a3560); arm(M, 'staff', 0xb58aff, style='moon'); return M

@hero
def valerie():
    crim, blk, gold = 0xc8283c, 0x3a2733, 0xe0a844
    M = skeleton('valerie', 1.06, [('~hair1', 'head', (0, 1.2, -.2)), ('~hair2', '~hair1', (0, .95, -.27))], skirt_bones() + cape_bones(1.05)); basics(M, True)
    face(M, 0xf7d3b8, 0xf0a820, 0x9a1c30, brow=.85, tilt=.34, eh=.86, mouth='smirk', blush=.25, lash=0x3a1018, extra=lambda p: (p.line([E(.09, .225), E(.112, .175)], 0xc87a66, .007), p.oval(*E(-.05, .062), .0045, .0045, 0x5a2a2a)))
    hair_tex(M, crim, tip=0xff6a4a); scalp(M); r = np.random.RandomState(5)
    for i, (a, t, w, d) in enumerate(((-52, 96, .064, -.03), (-34, 78, .06, -.05), (28, 66, .06, .06), (46, 88, .07, .04), (62, 100, .06, .012), (-66, 104, .054, -.01))): q = S(a, t, 1.17); slock(M, a * .35 + 8, 12, a, t, w, 1.1, 1.17, more=[q + V(d * .5, -.045, .008), q + V(d, -.07, -.004)], key='hair2' if i % 2 else 'hair')
    q = S(-8, 80, 1.17); slock(M, 14, 12, -10, 74, .05, 1.12, 1.17, more=[q + V(-.012, -.04, .006), q + V(-.004, -.08, .0)])
    hb = lambda p: ('head', '~hair1', smooth(1.3, 1.1, p[1])) if p[1] > 1.05 else ('~hair1', '~hair2', smooth(1.02, .82, p[1]))
    for lay, (rr, yb) in enumerate(((1.08, .56), (1.2, .7), (1.24, .92))):
        for i, a in enumerate(np.linspace(80, 280, 10 - lay)):
            x = math.sin(math.radians(a)); q = S(a, 90, rr + .02); w = .03 * (1 if i % 2 else -1); y = yb + .08 * r.rand() + .1 * x * x; slock(M, a * .92 + 14, 12, a, 90, .076, 1.02 + lay * .03, rr + .02, more=[q + V(x * .035 + w, -.14, -.03), q + V(x * .05 - w, lerp(q[1], y, .62) - q[1], -.06), V(q[0] * 1.25 + w * 1.5, y, q[2] - .08)], key='hair2' if (i + lay) % 2 else 'hair', bone=hb, n=20, prof=[.3, .9, 1, 1, .9, .7, .4, 0])
    M.tube([S(a, 56, 1.18) for a in np.linspace(-80, 80, 15)], .009, 'gold', 'head', m=6, n=30); gem(M, S(0, 60, 1.21), .02, 'gR', 'head')
    for s in (-1, 1): M.tube([S(s * 80, 60, 1.18), S(s * 86, 48, 1.32), S(s * 100, 34, 1.42)], [.02, .017, .001], 'gold', 'head', m=8)                       # 獅子の角かざり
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
    M.tube([(math.sin(a) * .135, 1.072 + .018 * math.cos(a), -.01 + math.cos(a) * .1) for a in np.radians(np.linspace(62, 298, 15))], .036, 'fur', 'chest', m=9, n=26, wave=lambda t, a: 1 + .16 * np.sin(a * 4 + t * 70))
    setup(M, 0xff7040, 0x8a6a78, gold); arm(M, 'axe', 0xff7040, style='single', r=.33, L=1.02); return M

@hero
def celes():
    navy, ice, white, hair = 0x2f4fa0, 0x8fd8ff, 0xf6f9ff, 0xdcecff
    M = skeleton('celes', 1., [('~pony1', 'head', (0, 1.52, -.2)), ('~pony2', '~pony1', (0, 1.22, -.33)), ('~pony3', '~pony2', (0, .92, -.33))], skirt_bones() + cape_bones(1.05)); basics(M, True)
    face(M, 0xfdeae2, 0x38a4ea, 0x8fb0d8, brow=.45, tilt=.18, mouth='calm', blush=.35, lash=0x33466e)
    hair_tex(M, hair, tip=0xa8d4ff, shine=1.); scalp(M)
    for i, (a, t, w, d) in enumerate(((-58, 96, .046, .0), (-42, 88, .054, .004), (-25, 82, .056, .012), (-8, 74, .05, .022), (12, 70, .054, .034), (32, 80, .06, .024), (54, 94, .05, .004))): q = S(a, t, 1.14); slock(M, a * .4 - 16, 14, a, t, w, 1.05, 1.14, more=[q + V(d, -.045, .003)], key='hair2' if i % 2 else 'hair')
    for s in (-1, 1): q = S(s * 65, 98, 1.08); slock(M, s * 48, 30, s * 65, 98, .036, 1.07, 1.08, more=[q + V(0, -.12, .012), q + V(-s * .016, -.24, .012)], n=16)
    updo(M, (0, 1.52, -.2), np.linspace(76, 284, 15), pull=(180, .35))
    pb = lambda p: ('head', '~pony1', smooth(1.55, 1.42, p[1])) if p[1] > 1.38 else (('~pony1', '~pony2', smooth(1.34, 1.1, p[1])) if p[1] > 1.06 else ('~pony2', '~pony3', smooth(1.0, .8, p[1]))); r = np.random.RandomState(8)
    for i in range(13): a = i * 2.399; k = .02 + .046 * i / 13; x, z = math.sin(a) * k, math.cos(a) * k; lock(M, [V(0, 1.52, -.2), V(x * .7, 1.565 + z * .3, -.29 + z * .5), V(x * 1.4, 1.38, -.37 + z), V(x * 1.7, 1.1, -.36 + z * 1.2), V(x * 1.6 + .02, .84, -.33 + z * 1.2), V(x, .58 + .12 * r.rand(), -.33 + z)], .048, 'hair2' if i % 2 else 'hair', pb, n=20, center=(0, 1.1, -.35), prof=[.4, .8, 1, 1, .95, .75, .4, 0])
    ribbon(M, (0, 1.525, -.235), .13, 'rib', 'head', 1.3, d=-1); cloth(M, 'rib', navy, 48, 64, 3, lambda p: p.trim(.82, .12, white))
    for a, l in ((-.6, .1), (0, .14), (.6, .1)): c = S(66, 62, 1.13); N = norm(c - HC); u = norm(V(math.sin(a), math.cos(a), 0) - N * .2); M.tube([c, c + u * l * .5, c + u * l], [.008, .016, .001], 'gB', 'head', m=5, n=5, glow=True, hard=True)
    cloth(M, 'coat', navy, 224, 160, 7, lambda p: (p.poly([(.4, 0), (.6, 0), (.55, 1), (.45, 1)], white), p.line([(.4, 0), (.45, 1)], 0xd8e4f8, .035), p.line([(.6, 0), (.55, 1)], 0xd8e4f8, .035), [(p.line([(.425, .14 + i * .17), (.575, .14 + i * .17)], GOLD, .016), p.oval(.425 + i * .004, .14 + i * .17, .012, .018, GOLD), p.oval(.575 - i * .004, .14 + i * .17, .012, .018, GOLD)) for i in range(5)])); torso(M, 'coat', True, 1.085, .765, .01); cloth(M, 'jab', white, 64, 48, 5); ribbon(M, (0, 1.045, .098), .06, 'jab', 'chest', 1.2); gem(M, (0, 1.045, .118), .017, 'gB', 'chest'); collar(M, 'colr', .05, .064, 1.064, 22); cloth(M, 'colr', white, 96, 32, 0, lambda p: p.trim(0, .22, GOLD))
    cloth(M, 'slv', navy, 96, 128, 8, lambda p: (p.trim(.72, .06, GOLD), p.trim(.8, .2, white))); cloth(M, 'wgl', white, 48, 48, 2)
    for s in (-1, 1): sleeve(M, s, [.03, .06, .054, .048, .046, .05, .06], 'slv', 1.085, .7); hand(M, s, 'wgl'); sleeve(M, s, [.032, .031], 'wgl', .72, .65, n=4); dome(M, s, 'epa', (.074, .046, .08), (.148, 1.066, 0), 16); [M.tube([(s * (.15 + .062 * math.cos(q)), 1.05, .068 * math.sin(q)), (s * (.155 + .068 * math.cos(q)), .995, .074 * math.sin(q))], .0075, 'gold', 'arm' + LR(s), m=5, n=3) for q in np.linspace(-1.6, 1.6, 11)]
    M.sx.update(epa=.6, sk=.5); metal(M, 'epa', GOLD, 96, 48, None, lambda p: p.star(.5, .5, .25, 0x8fd8ff, 6, .35)); snow = lambda p, x, y, r_, c: [p.line([(x - math.sin(q) * r_ * p.h / p.w * p.sx, y - math.cos(q) * r_), (x + math.sin(q) * r_ * p.h / p.w * p.sx, y + math.cos(q) * r_)], c, .016) for q in (0, math.pi / 3, 2 * math.pi / 3)]
    cloth(M, 'sk', navy, 256, 112, 0, lambda p: ([p.grad([(0, dark(navy, .5), .0), (.75, dark(navy, .5), .65), (1, dark(navy, .5), 0)], horiz=True, box=(i / 16, 0, (i + 1) / 16, 1)) for i in range(16)], p.trim(.88, .1, white), p.rect(0, .82, 1, .84, GOLD), [snow(p, (i + .5) / 8, .64, .09, ice) for i in range(8)])); plain(M, 'skIn', 0x1c2c5c); skirt(M, 'sk', .8, .5, (.107, .088), (.25, .23), 16, .06, 'skIn'); cloth(M, 'fril', white, 192, 32, 9); skirt(M, 'fril', .6, .475, (.19, .175), (.245, .225), 16, .06, 'fril', n=5)
    M.tex('belt', 192, 24, lambda p: (p.fill(white), p.trim(0, .2, GOLD), p.trim(.8, .2, GOLD))); band(M, .8, .042, 'belt', True, .02); buckle(M, .8, True, grow=.026)
    thigh(M, y1=.35); cloth(M, 'spats', 0x1c2c5c, 32, 32, 0); torso(M, 'spats', True, .78, .6, .002, bone='hips'); boots(M, white, navy, top=.46, trim=GOLD, heel=.035, R=(.072, .066, .056, .053, .045), deco=lambda p: snow(p, .5, .25, .1, ice)); [M.ball((s * .088, .375, .045), (.03, .042, .02), 'epa', 'shin' + LR(s), m=10, n=7) for s in (-1, 1)]
    cloth(M, 'cape', white, 192, 192, 9, lambda p: (p.trim(.93, .07, GOLD), p.trim(.87, .035, navy), snow(p, .5, .5, .17, navy), snow(p, .5, .5, .09, ice), [snow(p, x, .76, .05, ice) for x in (.15, .32, .68, .85)])); plain(M, 'capeIn', ice); cape(M, 'cape', 'capeIn', 1.07, .36, .145, .26, 6, .1, z0=.095, z1=.23, tails=False)
    setup(M, 0x7fdcff, 0xe6f6ff); arm(M, 'sword', 0x7fdcff, style='ice', L=1.12, w=.05); return M

@hero
def luxia():
    white, gold, pink, blond = 0xfdfcf8, 0xe8b64c, 0xff8fae, 0xffe08a
    M = skeleton('luxia', 1., [(n, p, a) for s in (-1, 1) for n, p, a in (('~tw1' + LR(s), 'head', (s * .19, 1.47, -.07)), ('~tw2' + LR(s), '~tw1' + LR(s), (s * .3, 1.2, -.11)), ('~tw3' + LR(s), '~tw2' + LR(s), (s * .3, .92, -.11)))], skirt_bones() + cape_bones(1.05)); basics(M, True)
    face(M, 0xffe8da, 0xe89a20, 0xc89038, brow=.3, tilt=.06, mouth='smile', blush=.7, lash=0x5a3a24)
    hair_tex(M, blond, tip=0xffc2a8, shine=1.); scalp(M)
    for i, (a, t, w, d) in enumerate(((-56, 94, .05, .004), (-38, 83, .056, -.004), (-20, 78, .058, -.008), (-1, 83, .048, .004), (18, 78, .058, .008), (38, 83, .056, .006), (56, 94, .05, -.002))): q = S(a, t, 1.14); slock(M, a * .4, 14, a, t, w, 1.05, 1.14, more=[q + V(d, -.045, .003)], key='hair2' if i % 2 else 'hair')
    spike(M, 10, 4, 24, .03, .16, (.2, .9, .2), da=30); r = np.random.RandomState(3)
    for s in (-1, 1):
        q = S(s * 64, 98, 1.08); slock(M, s * 46, 30, s * 64, 98, .038, 1.07, 1.08, more=[q + V(0, -.1, .014), q + V(-s * .018, -.21, .014)], n=15); T = V(s * .187, 1.47, -.07)
        updo(M, T, [s * a for a in (76, 94, 112, 130, 148, 164, 178)], pull=(s * 100, .4))
        tb = lambda p, s=s: ('~tw1' + LR(s), '~tw2' + LR(s), smooth(1.32, 1.1, p[1])) if p[1] > 1.02 else ('~tw2' + LR(s), '~tw3' + LR(s), smooth(1.0, .8, p[1]))
        for i in range(9):
            a = i * 2.399; k = .018 + .046 * i / 9; pts = [T]
            for t in np.linspace(.12, 1, 7): ph = a + t * 5.2 * s; kk = k * (1 + 1.2 * math.sin(math.pi * min(1, t * 1.1))) * (1.05 - t * .55); pts.append(T + V(s * (.13 * math.sin(min(1, t * 2.4) * math.pi / 2)) + math.sin(ph) * kk, .05 * math.sin(min(t * 4, 1) * math.pi) - .78 * t ** 1.15 * (1 - .12 * (i % 3) / 2), math.cos(ph) * kk - .035))
            lock(M, pts, .048, 'hair2' if i % 2 else 'hair', tb, n=24, center=T + V(s * .12, -.35, -.035), prof=[.4, .9, 1, 1, .95, .75, .45, 0])          # 縦ロール
        ribbon(M, T + V(s * .03, .02, .03), .1, 'rib', 'head', 1.4, rot=-s * .25)
        for i in range(4): c = S(s * 74, 72, 1.12); M.tube([c, c + V(s * (.05 + .012 * i), .03 + .025 * i, -.02 - .012 * i), c + V(s * (.085 - .004 * i), .055 + .05 * i, -.045 - .024 * i)], [.012, .022, .001], 'feath', 'head', m=8, n=8, flat=.35, side=(0, 1, 1))     # つばさ
    cloth(M, 'rib', pink, 48, 64, 3, lambda p: p.trim(.8, .12, white)); plain(M, 'feath', 0xffffff, bot=0xf6d890); M.tube([S(a, 54, 1.15) for a in np.linspace(-72, 72, 15)], .008, 'gold', 'head', m=6, n=30); gem(M, S(0, 58, 1.18), .018, 'gP', 'head'); gemtex(M, 'gP', 0xff7fa8)
    cloth(M, 'dress', white, 224, 128, 7, lambda p: (p.line([(.5, 0), (.5, 1)], 0xe0d8d0, .01), p.trim(.0, .07, gold))); torso(M, 'dress', True, 1.085, .765, .006)
    M.sx.update(brst=.5, sk=.5, paul=.6); metal(M, 'brst', 0xf4ecdc, 224, 112, None, lambda p: (p.trim(0, .1, gold), p.trim(.86, .14, gold), p.line([(.34, .1), (.42, .55) + (.5, .84), (.58, .55) + (.66, .1)], gold, .035), p.star(.5, .4, .17, gold, 8, .4), p.star(.5, .4, .08, pink, 4, .5))); torso(M, 'brst', True, 1.03, .85, [.012, .022, .026, .018, .014], n=13); collar(M, 'colr', .045, .064, 1.064, 0); cloth(M, 'colr', white, 96, 32, 0, lambda p: (p.trim(0, .22, gold), p.trim(.8, .2, pink)))
    cloth(M, 'puff', white, 128, 64, 8, lambda p: p.trim(.84, .16, pink)); metal(M, 'vam', 0xf4ecdc, 96, 96, gold, lambda p: p.star(.5, .5, .2, gold, 4, .35)); metal(M, 'paul', 0xf4ecdc, 128, 64, None, lambda p: (p.trim(.76, .24, gold), p.star(.5, .4, .25, gold, 4, .35)))
    for s in (-1, 1): sleeve(M, s, [.03, .074, .084, .074, .05], 'puff', 1.085, .9, n=13, wave=lambda t, a: 1 + .035 * np.cos(a * 9)); sleeve(M, s, [.034, .032, .03], 'skin', .92, .7); sleeve(M, s, [.05, .052, .044, .036], 'vam', .83, .66, bone='fore' + LR(s)); hand(M, s, 'puff'); dome(M, s, 'paul', (.082, .066, .084), (.152, 1.062, 0), 18); M.tube([(s * .19, 1.11, .0), (s * .245, 1.135, -.02), (s * .285, 1.19, -.05)], [.024, .022, .001], 'feath', 'arm' + LR(s), m=8, n=7, flat=.35, side=(0, 1, 1))
    sun = lambda p, n, y: [(p.star((i + .5) / n, y, .1, gold, 8, .4), p.oval((i + .5) / n, y, .008, .02, pink)) for i in range(n)]
    cloth(M, 'sk', white, 256, 128, 0, lambda p: ([p.grad([(0, 0xcfc0d8, .0), (.75, 0xcfc0d8, .8), (1, 0xcfc0d8, 0)], horiz=True, box=(i / 14, 0, (i + 1) / 14, 1)) for i in range(14)], p.trim(.88, .11, gold), p.rect(0, .82, 1, .845, pink), sun(p, 7, .64))); plain(M, 'skIn', 0xf2b8c8); skirt(M, 'sk', .805, .44, (.107, .088), (.265, .245), 14, .06, 'skIn', arc=(180 + 26, 540 - 26), hem=lambda d: -.09 * (1 - abs(((d % 360) - 180) / 180)), n=12, m=52); cloth(M, 'sk0', pink, 192, 64, 8, lambda p: p.trim(.86, .14, white)); skirt(M, 'sk0', .8, .52, (.1, .082), (.22, .2), 12, .06, 'skIn')
    metal(M, 'fld', 0xf4ecdc, 64, 64, gold); [M.sheet([[(s * lerp(.05, .155, u), .8 - .12 * t + .03 * abs(u - .5) * t * 2, math.sqrt(max(0, 1 - (lerp(.05, .155, u) / .175) ** 2)) * (.115 + .06 * t)) for u in np.linspace(0, 1, 6)] for t in np.linspace(0, 1, 5)][::(1 if s < 0 else -1)], 'fld', '~sk' + ('R' if s > 0 else 'L'), thick=.01) for s in (-1, 1)]
    M.tex('belt', 192, 24, lambda p: (p.fill(pink), p.trim(0, .2, gold), p.trim(.8, .2, gold))); band(M, .802, .044, 'belt', True, .02); gem(M, (0, .8, .122), .02, 'gP', 'hips'); buckle(M, .8, True, grow=.024, s=.026)
    thigh(M, y1=.3); cloth(M, 'spats', white, 32, 32, 0); torso(M, 'spats', True, .78, .6, .002, bone='hips'); boots(M, white, white, top=.42, trim=gold, heel=.025, R=(.068, .063, .055, .051, .045), fold=False); [(leg(M, s, [.062, .066, .058, .05], 'vam', .34, .1, n=9, bone='shin' + LR(s)), M.ball((s * .087, .39, .026), (.046, .055, .044), 'paul', 'shin' + LR(s), m=12, n=8), ribbon(M, (s * .135, .47, .01), .045, 'rib', 'leg' + LR(s), 1.)) for s in (-1, 1)]
    cloth(M, 'cape', white, 192, 192, 9, lambda p: (p.trim(.93, .07, gold), p.trim(.88, .03, pink), p.star(.5, .5, .2, gold, 8, .4), p.oval(.5, .5, .06, .06, white), p.star(.5, .5, .05, pink, 4, .5))); cape(M, 'cape', 'skIn', 1.07, .3, .145, .27, 6, 0, z0=.1, z1=.25)
    setup(M, 0xffe27a, 0xfff6e0, gold, 0xf6f0e6); arm(M, 'lance', 0xffe27a, style='wing', L=1.55); return M

@hero
def shion():
    blk, violet, silver = 0x2c2745, 0x8a4fc8, 0xd9d3f5
    M = skeleton('shion', .98, [], skirt_bones() + [('~scarf1', 'chest', (0, 1.06, -.09)), ('~scarf2', '~scarf1', (0, .9, -.22)), ('~scarf3', '~scarf2', (0, .7, -.31)), ('~scarf4', '~scarf3', (0, .5, -.34))]); basics(M, False)
    face(M, 0xf6e2dc, 0xb45aea, 0x3a3258, fem=False, brow=.6, tilt=.3, eh=.84, mouth='calm', blush=.12, lash=0x1c1630, extra=lambda p: [p.line([E(s * .09, .083), E(s * .125, .1)], violet, .009, .9) for s in (-1, 1)])
    hair_tex(M, 0x3d3760, tip=0x9a62e0, shine=.7); scalp(M)
    for i, (a, t, w, d) in enumerate(((-62, 98, .052, -.012), (-46, 90, .06, -.02), (-30, 76, .06, -.03), (-10, 80, .058, .012), (8, 96, .062, .03), (26, 102, .066, .026), (46, 104, .062, .006), (64, 106, .054, -.006))): q = S(a, t, 1.14); slock(M, a * .35 - 18, 12, a, t, w, 1.05, 1.14, more=[q + V(d, -.05, .004)], key='hair2' if i % 2 else 'hair')   # 片目にかかる前髪
    r = np.random.RandomState(11)
    for n, t0, t1, L, w, up in ((9, 80, 116, .09, .058, (0, -.7, 0)), (9, 50, 94, .1, .068, (0, -.35, -.1)), (8, 24, 66, .11, .074, (0, -.05, -.2)), (6, 4, 36, .1, .074, (0, .25, -.2))): [spike(M, lerp(74, 286, i / (n - 1)), t0, t1 + r.randint(-5, 6), w, L, up, 'hair2' if i % 2 else 'hair', da=r.randint(-10, 11), out=.25) for i in range(n)]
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
    M.ball(S(-78, 104, 1.09) + V(0, -.03, 0), (.007, .022, .007), 'steel', 'head', m=6, n=5)
    setup(M, 0xc07fff, 0xcfc8ea, silver, 0x1f1b33); arm(M, 'dagger', 0xc07fff, (-1, 1), L=.56, curve_=.09, k=1.1); return M

SCALE = dict(allen=1.07, mirei=.98, fio=.96, gald=1.1, riese=.99, toto=.9, igna=.97, nox=1.03, valerie=1.07, celes=1.03, luxia=.98, shion=1.03)
def one(a): i, out = a; HEROES[i]().bake(os.path.join(out, i), scale=SCALE[i])
if __name__ == '__main__':
    from allen import allen; HEROES['allen'] = allen                       # アレンは作り込み版を使う
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); ids = sys.argv[2:] or list(HEROES)
    from multiprocessing import Pool
    with Pool(min(4, len(ids))) as p: p.map(one, [(i, out) for i in ids])
