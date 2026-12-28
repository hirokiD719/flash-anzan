"""あとから足した小さな敵5種（毒きのこ・鬼火・いわころ・ヨロイムシ・ミミック）。mobs.py から呼ばれる。大型も同じ形を使う。"""
import mobs as B
from mobs import *
def upto(d):
    """y軸を d の向きへ向ける回転。"""
    y = norm(V(*d)); x = norm(np.cross(y, (0, .01, 1) if abs(y[2]) < .9 else (1, 0, 0))); return np.stack([x, y, np.cross(x, y)], 1)

def mushroom(e):
    c = EL[e]; stem = 0xf6e6cc; M = Model('mushroom'); M.w = 1.; bodybone(M, ('hips', '', (0, 0, 0)), ('~tip1', 'hips', (.2, 1.42, -.34)), ('~tip2', '~tip1', (.26, 1.60, -.40))); M.gloss.update(cap=.5, spot=.2)
    def face(p):
        p.grad([(0, dark(stem, .68)), (.25, stem), (.75, light(stem, .3)), (1, mix(stem, c, .35))]); p.folds(dark(stem, .8), 9, .3); eyes(p, .125, .40, .062, .10, light(c, .55), 0x2a1624, tilt=.35)
        p.poly([(.41, .60), (.5, .66) + (.59, .60), (.5, .78) + (.41, .60)], 0x4a1526); p.oval(.5, .70, .035, .022, 0xff7a8a); [p.poly([(.5 + s * .06, .615), (.5 + s * .025, .632), (.5 + s * .045, .675)], 0xffffff) for s in (-1, 1)]; [p.oval(.5 + s * .24, .56, .04, .035, mix(c, 0xff8a9a, .5), .5, .02) for s in (-1, 1)]
    M.tex('stem', 384, 256, face); plain(M, 'root', mix(stem, c, .25), 4)
    M.tex('cap', 512, 256, lambda p: (p.grad([(0, light(c, .45)), (.35, c), (.8, dark(c, .72)), (1, dark(c, .5))]), [p.oval(p.r.rand(), .2 + .75 * p.r.rand(), .01 + .02 * p.r.rand(), .02 + .03 * p.r.rand(), light(c, .35), .35, .01) for _ in range(40)]))
    M.tex('gill', 256, 64, lambda p: (p.grad([(0, dark(stem, .55)), (1, stem)]), [p.line([(x, 0), (x, 1)], dark(stem, .5), .012, .7) for x in np.linspace(.01, .99, 44)])); M.tex('spot', 32, 32, lambda p: p.grad([(0, 0xffffff), (1, 0xf3e4d4)]))
    M.loft([(.0, .32, .31), (.05, .42, .40), (.22, .435, .42), (.46, .40, .385), (.70, .345, .33), (.94, .30, .285)], 'stem', 'hips', m=30, n=16, center=(0, .4, 0), spherical=((0, .4, 0), .5)); mark = len(M.parts)
    R = [(.60 + .60 * math.sin(t) ** .9, .74 * math.cos(t) ** .62, .72 * math.cos(t) ** .62, -.02 * math.sin(t)) for t in np.linspace(.0, 1.555, 11)]; M.loft(R, 'cap', 'hips', m=32, n=18, center=(0, .6, 0), spherical=((0, .5, 0), .5))
    M.loft([(.60, .735, .715), (.56, .66, .64), (.60, .45, .43), (.66, .25, .24)][::1], 'gill', 'hips', m=32, n=6, center=(0, .9, 0), flip=None) if 0 else M.grid(np.array([[(math.sin(a) * r, y, math.cos(a) * r * .97) for a in np.linspace(0, 2 * math.pi, 33)] for r, y in ((.74, .605), (.70, .565), (.5, .585), (.26, .64))]), 'gill', 'hips', wrap=True, center=(0, .95, 0))
    for a, t, r in ((8, .62, .15), (62, .34, .12), (-48, .40, .135), (112, .72, .13), (165, .38, .15), (-112, .30, .11), (-150, .85, .12), (-8, 1.12, .10), (30, .16, .07), (-22, .20, .075), (85, 1.1, .08), (-85, .8, .09)):
        q = math.radians(a); k = math.cos(t) ** .62; o = V(math.sin(q) * .74 * k, .60 + .60 * math.sin(t) ** .9, math.cos(q) * .72 * k); n = norm(V(math.sin(q) * math.cos(t) * .8, math.sin(t) + .15, math.cos(q) * math.cos(t) * .8)); M.ball(o, (r, .035, r), 'spot', 'hips', m=12, n=6, rot=upto(n))
    # かさは高く上げ、うしろへかたむける（上から見ても、顔がかくれないように）
    t = math.radians(-24); R_ = np.array([[1, 0, 0], [0, math.cos(t), -math.sin(t)], [0, math.sin(t), math.cos(t)]]); tilt = lambda P: (P - V(0, .6, 0)) @ R_.T + V(0, .93, -.10)
    for q in M.parts[mark:]:
        q.P = tilt(q.P)
    # 手、根もとの小さなきのこ
    for s in (-1, 1): M.tube([(s * .36, .42, .06), (s * .51, .40, .12), (s * .60, .48, .19)], [.075, .08, .055], 'root', 'hips', m=9, n=8); M.ball((s * .20, .05, .24), (.13, .07, .15), 'root', 'hips', m=10, n=6)
    def baby(o, h, r, bone='hips', d=(0, 1, 0)): o = V(*o); d = norm(V(*d)); M.tube([o, o + d * h], [r * .32, r * .26], 'root', bone, m=7, n=4); M.ball(o + d * h, (r, r * .62, r), 'cap', bone, m=12, n=7, rot=upto(d), v=(0, .62)); M.ball(o + d * (h + r * .45) + V(.0, 0, r * .55), (r * .22, r * .1, r * .22), 'spot', bone, m=7, n=5)
    baby((-.40, .0, .22), .17, .12); baby((-.52, .0, .06), .11, .09); baby((.42, .0, -.22), .20, .13); baby((.2, 1.40, -.34), .22, .13, '~tip1', (.25, 1, -.35))
    return M

def wisp(e):
    c = EL[e]; a, b, d = light(c, .78), c, dark(c, .55); C0 = V(0, 1.0, 0); M = Model('wisp'); M.w = 1.; bodybone(M, ('hips', '', (0, 1.0, 0)), ('~tip1', 'hips', (0, 1.30, -.05)), ('~tip2', '~tip1', (0, 1.62, -.12)), ('~tail1', 'hips', (0, .78, -.04)), ('~tail2', '~tail1', (0, .52, -.12)), ('armL', 'hips', (-.34, .98, .05)), ('armR', 'hips', (.34, .98, .05)))
    M.tex('fl', 128, 256, lambda p: (p.grad([(0, d), (.45, b), (.8, light(c, .35)), (1, a)]), [p.poly([(x, 1), (x + .05, .6) + (x + .02, .2), (x - .04, .6) + (x, 1)], a, .55, .02) for x in np.linspace(.08, .92, 6)])); M.tex('body', 384, 320, lambda p: body(p)); plain(M, 'in', a)
    def body(p):
        p.grad([(0, b), (.45, light(b, .35)), (1, b)]); p.oval(.5, .55, .30, .36, light(c, .6), 1, .05); p.oval(.5, .56, .21, .29, 0x241628, 1, .012); eyes(p, .092, .50, .058, .085, 0xfff6c0, 0x120a16, tilt=.5, slit=False)
        p.poly([(.40, .66), (.5, .72) + (.60, .66), (.56, .74), (.53, .71), (.5, .77), (.47, .71), (.44, .74), (.40, .66)], light(c, .7))
    M.ball(C0, (.36, .35, .34), 'body', 'hips', m=26, n=15, spherical=(C0, .6), glow=.35)
    tb = lambda p: ('~tip1', '~tip2', smooth(1.35, 1.75, p[1])); lb = lambda p: ('~tail1', '~tail2', smooth(.75, .5, p[1]))
    # 上へなびく炎。後ろほど長い
    for k, (q, L, w, y) in enumerate(((0, .92, .20, .28), (45, .66, .15, .24), (-45, .72, .15, .24), (90, .55, .14, .14), (-90, .60, .14, .14), (135, .78, .17, .16), (-135, .70, .17, .16), (180, 1.0, .20, .2))):
        t = math.radians(q); o = C0 + V(math.sin(t) * .22, y, math.cos(t) * .2 - .02); z = -.10 - .05 * (k % 3); M.tube([o - V(0, .10, 0), o + V(math.sin(t) * .10, L * .3, z * .2), o + V(math.sin(t) * .02 + .05 * (-1) ** k, L * .65, z), o + V(-math.sin(t) * .06, L, z * 1.8)], [w * .8, w, w * .55, .002], 'fl', tb, m=8, n=14, flat=.75, glow=.3, line=.8)
    for q, L, w in ((0, .5, .15), (72, .38, .12), (-72, .42, .12), (144, .5, .13), (-144, .46, .13)): t = math.radians(q); o = C0 + V(math.sin(t) * .15, -.2, math.cos(t) * .14); M.tube([o + V(0, .08, 0), o + V(math.sin(t) * .03, -L * .4, -.05), o + V(-math.sin(t) * .06, -L, -.18)], [w, w * .75, .002], 'fl', lb, m=8, n=10, uvr=(0, 1, 1, 0), glow=.3, line=.8)
    # 両わきの小さな火の手と、首にかかった古い鎖・鈴
    for s in (-1, 1):
        n = 'arm' + LR(s); o = V(s * .50, .96, .14); M.ball(o, .085, 'in', n, m=10, n=7, glow=.6); [M.tube([o + V(x * .4, 0, z), o + V(x + s * .03, h * .55, z), o + V(x * .5, h, z - .04)], [.075, .06, .001], 'fl', n, m=7, n=8, glow=.6, line=.5) for x, h, z in ((0, .30, 0), (-.05, .2, .03), (.05, .22, -.03))]
    metal(M, 'iron', 0x6a6478); metal(M, 'gold', 0xe9b44c); M.gloss.update(iron=.8, gold=1.); M.tube([C0 + V(math.sin(t) * .335, -.19 - .05 * math.cos(t), math.cos(t) * .325) for t in np.linspace(0, 2 * math.pi, 25)], .022, 'iron', 'hips', m=6, n=36, cap=(False, False)); M.ball(C0 + V(0, -.31, .335), (.062, .07, .062), 'gold', 'hips', m=12, n=8); M.ball(C0 + V(0, -.385, .335), .02, 'iron', 'hips', m=7, n=5)
    for j in range(5): t = j * 2.4 + .4; o = C0 + V(math.sin(t) * (.55 + .06 * j), .1 + .2 * j, math.cos(t) * .4 - .1); M.tube([o - V(0, .04, 0), o, o + V(.01, .10, -.02)], [.002, .03, .001], 'fl', '~tip1', m=6, n=5, glow=.7, line=.3)
    return M

def roller(e):
    c = EL[e]; st = mix(0x9a8f88, c, .16); C0 = V(0, .56, 0); M = Model('roller'); M.w = 1.; bodybone(M, ('hips', '', (0, .56, 0)))
    def stone(p):
        p.grad([(0, light(st, .28)), (.5, st), (1, dark(st, .66))]); [p.oval(p.r.rand(), p.r.rand(), .02 + .05 * p.r.rand(), .02 + .05 * p.r.rand(), dark(st, .7) if i % 2 else light(st, .3), .35, .02) for i in range(26)]
        for i in range(5): x, y = p.r.rand(), p.r.rand(); p.line([(x, y), (x + .05, y + .08), (x + .02, y + .15), (x + .08, y + .22)], dark(st, .45), .008, .8)
    M.tex('st', 256, 256, stone); gemtex(M, 'cr', light(c, .2)); plain(M, 'moss', mix(0x6f9a4a, c, .25), 3); M.tex('dk', 32, 32, lambda p: p.grad([(0, 0x3a2c30), (1, 0x1c1218)])); M.tex('eye', 64, 64, lambda p: (p.grad([(0, 0xfff6c8), (1, light(c, .3))]))); M.gloss.update(cr=.6)
    rock(M, C0, (1.13, 1.08, 1.10), 'st', 'hips', 1, m=15, n=10, j=.07, k=2.25)
    # 目のくぼみ・まゆの石・口
    for s in (-1, 1):
        o = C0 + V(s * .185, .07, .50); M.ball(o, (.125, .10, .06), 'dk', 'hips', m=12, n=7); M.ball(o + V(s * -.01, -.005, .035), (.075, .062, .045), 'eye', 'hips', m=11, n=7, glow=.7); M.ball(o + V(s * -.018, -.005, .078), (.02, .045, .01), 'dk', 'hips', m=7, n=5)
        rock(M, o + V(s * .01, .12, .03), (.30, .12, .17), 'st', 'hips', 3 + s, rot=(0, 0, s * 20), m=7, n=5)
    M.ball(C0 + V(0, -.17, .50), (.20, .07, .05), 'dk', 'hips', m=12, n=6); [rock(M, C0 + V(x, -.17 + y, .535), (.085, .085, .07), 'st', 'hips', 9 + x * 5, m=5, n=4) for x, y in ((-.12, .035), (-.03, -.035), (.06, .035), (.14, -.03))]; M.tex('st2', 64, 64, lambda p: p.grad([(0, light(st, .42)), (1, dark(st, .8))]))
    r = np.random.RandomState(5)
    for a, h, sz in ((70, .35, .30), (-65, -.1, .32), (120, -.25, .34), (-125, .4, .30), (180, 0, .36), (30, -.62, .26), (-30, .75, .26), (160, .7, .28), (90, -.75, .28)): t = math.radians(a); k = math.sqrt(1 - h * h); rock(M, C0 + V(math.sin(t) * k, h, math.cos(t) * k) * .47, (sz, sz * .8, sz), 'st2', 'hips', a % 17, rot=(r.rand() * 60, a, r.rand() * 60), m=7, n=5)
    for d, L, w in (((.35, 1, -.15), .34, .085), ((.10, 1, -.35), .42, .10), ((-.25, 1, -.35), .28, .075), ((-1, .3, -.5), .26, .07), ((1, .1, -.6), .28, .075), ((.1, -.2, -1), .30, .085), ((-.3, .3, -1), .24, .07)): d = norm(V(*d)); o = C0 + d * .45; M.tube([o, o + d * L * .65, o + d * L], [w, w * .85, .002], 'cr', 'hips', m=6, n=4, hard=True, glow=.35)
    for a, h, w in ((-50, .72, .2), (75, .66, .18), (150, .3, .18), (-150, -.1, .16), (5, .93, .2)): t = math.radians(a); k = math.sqrt(1 - h * h); d = V(math.sin(t) * k, h, math.cos(t) * k); M.ball(C0 + d * .52, (w, .05, w * .8), 'moss', 'hips', m=10, n=6, rot=upto(d))
    return M

def beetle(e):
    c = EL[e]; sh, dk = c, 0x2c2433; M = Model('beetle'); M.w = 1.; bodybone(M, ('hips', '', (0, 0, 0)), ('head', 'hips', (0, .44, .40)), ('legL', 'hips', (0, .34, 0)), ('legR', 'hips', (0, .34, 0))); M.gloss.update(sh=.9, horn=.75, dk=.55, gold=1.)
    M.tex('sh', 384, 256, lambda p: (p.grad([(0, light(c, .5)), (.3, light(c, .1)), (.75, dark(c, .62)), (1, dark(c, .4))]), [p.line([(x, .1), (x, 1)], dark(c, .45), .006, .6) for x in np.linspace(.03, .97, 16)], p.rect(.0, .93, 1, 1, 0xe9b44c))); M.tex('dk', 64, 64, lambda p: p.grad([(0, light(dk, .25)), (1, dark(dk, .6))])); M.tex('horn', 32, 96, lambda p: p.grad([(0, dark(dk, .8)), (.6, mix(dk, c, .3)), (1, light(c, .4))])); plain(M, 'belly', mix(0xd9b48a, c, .15), 3); metal(M, 'gold', 0xe9b44c); gemtex(M, 'gE', c)
    C0 = V(0, .46, -.12); M.ball(C0 - V(0, .06, 0), (.44, .26, .56), 'belly', 'hips', m=18, n=9)
    # 左右の前ばね。まん中にすきま
    for s in (-1, 1):
        P = []
        for t in np.linspace(.02, 1, 13):
            z = C0[2] + .40 - 1.06 * t; w = .50 * math.sin(math.pi * min(.96, .30 + .66 * t)) ** .6; h = .44 * math.sin(math.pi * min(.93, .32 + .6 * t)) ** .7
            P.append([(s * (.012 + w * math.sin(a)), C0[1] - .06 + h * math.cos(a) * (1.02 if a < 1.5 else .6), z) for a in np.linspace(0, 1.95, 11)])
        M.grid(np.array(P), 'sh', 'hips', center=C0, spherical=(C0, .3)); M.ball((s * .27, .74, -.30), (.075, .035, .10), 'gE', 'hips', m=10, n=6, rot=upto((s * .55, 1, -.1)), glow=.3)
    M.tube([(0, C0[1] + .345, .22), (0, C0[1] + .375, -.1), (0, C0[1] + .32, -.45), (0, C0[1] + .10, -.70)], .022, 'gold', 'hips', m=6, n=14)
    # 胸の板と、つののある頭
    M.ball((0, .52, .28), (.42, .30, .23), 'sh', 'hips', m=20, n=11, spherical=((0, .4, .2), .3)); M.tube([(math.sin(a) * .425, .50 + math.cos(a) * .30, .20) for a in np.linspace(-1.9, 1.9, 17)], .024, 'gold', 'hips', m=6, n=24)
    def fc(p): p.grad([(0, light(dk, .3)), (.5, dk), (1, dark(dk, .6))]); eyes(p, .13, .52, .075, .13, light(c, .7), 0x0c0810, tilt=.6)
    M.tex('face', 320, 192, fc); H = V(0, .42, .50); M.loft([(H[1] + .17 * math.cos(t), .25 * math.sin(t) + .002, .19 * math.sin(t) + .002, H[2]) for t in np.linspace(.03, 3.1, 9)], 'face', 'head', m=24, n=12, center=H)
    M.tube([H + V(0, .10, .08), H + V(0, .16, .26), H + V(0, .32, .43), H + V(0, .55, .50)], [.10, .08, .065, .05], 'horn', 'head', m=10, n=14)
    for s in (-1, 1):
        M.tube([H + V(0, .50, .49), H + V(s * .08, .62, .50), H + V(s * .20, .70, .47), H + V(s * .22, .80, .42)], [.05, .045, .035, .002], 'horn', 'head', m=8, n=10); M.tube([H + V(s * .08, -.09, .14), H + V(s * .15, -.12, .27), H + V(s * .05, -.13, .34)], [.04, .032, .002], 'horn', 'head', m=7, n=8); M.tube([(s * .24, .74, .30), (s * .28, .88, .38), (s * .25, 1.0, .47)], [.06, .04, .002], 'horn', 'hips', m=7, n=8)
        for i, (z, dz, L) in enumerate(((.24, .22, .42), (-.05, .02, .46), (-.36, -.24, .44))): b = 'legL' if (i % 2 == 0) == (s < 0) else 'legR'; o = V(s * .30, .36, z); k = V(s * (.30 + L * .62), .50, z + dz * .6); f = V(s * (.30 + L * .95), .02, z + dz); M.tube([o, lerp(o, k, .5) + V(0, .03, 0), k], [.055, .062, .045], 'dk', b, m=8, n=7); M.tube([k, lerp(k, f, .5), f], [.052, .042, .014], 'horn', b, m=8, n=7); M.ball(k, .056, 'gold', b, m=8, n=6)
    return M

def mimic(e):
    c = EL[e]; wd = mix(0x8a5230, c, .12); M = Model('mimic'); M.w = 1.; bodybone(M, ('hips', '', (0, 0, 0)), ('jaw', 'hips', (0, .52, -.32)), ('~tip1', 'hips', (0, .50, .38)), ('~tip2', '~tip1', (.05, .36, .62))); M.gloss.update(gold=1., gE=.6, tongue=.6)
    def wood(p):
        p.grad([(0, light(wd, .22)), (1, dark(wd, .72))]); [p.rect(0, y, 1, y + .02, dark(wd, .42)) for y in (.25, .5, .75)]
        for i in range(34): x, y = p.r.rand(), p.r.rand(); p.line([(x, y), (x + .1 + .15 * p.r.rand(), y + .01)], dark(wd, .6) if i % 3 else light(wd, .3), .006, .5)
    M.tex('wood', 256, 192, wood); M.tex('dk', 32, 32, lambda p: p.grad([(0, 0x2a0f1c), (1, 0x12060e)])); metal(M, 'gold', 0xe9b44c); metal(M, 'band', mix(c, 0x40304a, .25)); M.gloss.update(band=.8); gemtex(M, 'gE', c); plain(M, 'tusk', 0xfff8e2, bot=0xe2cfa4); M.tex('tongue', 64, 128, lambda p: (p.grad([(0, 0xa82a4a), (.5, 0xe8506e), (1, 0xff8a9c)]), p.line([(.5, 0), (.5, .95)], 0xa82a4a, .05, .7, .02))); M.tex('eye', 64, 64, lambda p: p.grad([(0, 0xfffbd0), (1, 0xffc83a)]))
    W, D, H0 = .52, .34, .52; M.box((0, .29, 0), (W * 2, .46, D * 2), 'wood', 'hips', bev=.12); M.box((0, H0 - .015, 0), (W * 2 - .07, .03, D * 2 - .07), 'dk', 'hips', bev=.1, line=0.)
    # ふた（かまぼこ形）。後ろの下がちょうつがい
    A = np.linspace(0, math.pi, 15); arch = lambda x, r=0.: [(x, H0 + .02 + math.sin(a) * (.31 + r), math.cos(a) * (D + r)) for a in A]
    M.grid(np.array([arch(x) for x in np.linspace(-W, W, 9)]).transpose(1, 0, 2), 'wood', 'jaw', center=(0, H0, 0), flip=None)
    for s in (-1, 1): P = np.array(arch(s * W)); M.grid(np.array([P, P * V(1, 0, 0) + V(0, H0 + .02, 0)]), 'wood', 'jaw', center=(0, H0 + .15, 0))
    M.box((0, H0 + .035, 0), (W * 2 - .03, .03, D * 2 - .03), 'dk', 'jaw', bev=.1, line=0.)
    for x in (-W * .97, -W * .42, W * .42, W * .97):
        o = [arch(x + t, .018) for t in (-.045, .045)]; M.grid(np.array(o), 'band', 'jaw', center=(x, H0, 0)); M.box((x, .29, D + .006), (.09, .47, .03), 'band', 'hips', bev=.1); [M.ball((x, y, D + .025), .02, 'gold', 'hips', m=7, n=5) for y in (.13, .29, .44)]; [M.ball((x, H0 + .02 + math.sin(a) * .335, math.cos(a) * (D + .025)), .02, 'gold', 'jaw', m=7, n=5) for a in (.3, .8, 1.35)]
    for y, b, g in ((H0 - .005, 'hips', 0.), (H0 + .045, 'jaw', 0.), (.075, 'hips', 0.)): M.tube([(-W - .01, y, D + .01), (W + .01, y, D + .01)], .028, 'gold', b, m=6, n=6, sq=4); [M.tube([(s * (W + .01), y, D + .01), (s * (W + .01), y, -D)], .028, 'gold', b, m=6, n=6, sq=4) for s in (-1, 1)]
    # きば・目・した・宝石の錠
    for i, x in enumerate(np.linspace(-.44, .44, 8)): L = .15 if i in (1, 6) else .10; M.tube([(x, H0 + .05, D - .03), (x, H0 + .05 - L * .5, D - .005), (x, H0 + .05 - L, D - .03)], [.042, .034, .001], 'tusk', 'jaw', m=7, n=6)
    for i, x in enumerate(np.linspace(-.38, .38, 7)):
        if abs(x) > .08: L = .14 if i in (0, 6) else .09; M.tube([(x, H0 - .02, D - .05), (x, H0 + L * .5, D - .03), (x, H0 + L, D - .06)], [.04, .032, .001], 'tusk', 'hips', m=7, n=6)
    for s in (-1, 1):
        [M.tube([(s * W * .95, H0 - .02, z), (s * W * .96, H0 + .05, z), (s * W * .93, H0 + .10, z)], [.035, .028, .001], 'tusk', 'hips', m=6, n=5) for z in (.18, .02, -.14)]
        o = V(s * .20, H0 + .10, .13); M.ball(o, (.115, .10, .10), 'eye', 'hips', m=14, n=9, glow=.8); M.ball(o + V(s * -.02, 0, .09), (.022, .065, .02), 'dk', 'hips', m=8, n=6); M.tube([o + V(s * -.12, .035, .07), o + V(0, .105, .08), o + V(s * .12, .13, .04)], [.03, .042, .02], 'dk', 'hips', m=7, n=7)
        M.tube([(s * .40, .10, .26), (s * .46, .05, .38), (s * .46, .02, .50)], [.09, .08, .05], 'wood', 'hips', m=8, n=7); [M.tube([(s * .46 + t * .045, .045, .47), (s * .46 + t * .055, .05, .55), (s * .46 + t * .055, .005, .59)], [.03, .024, .001], 'tusk', 'hips', m=6, n=5) for t in (-1, 0, 1)]; M.tube([V(s * (W + .03), .30 + math.cos(a) * .075, math.sin(a) * .11) for a in np.linspace(0, 2 * math.pi, 13)], .018, 'gold', 'hips', m=6, n=18, cap=(False, False))
    tb = lambda p: ('~tip1', '~tip2', smooth(.42, .66, p[2])); M.tube([(0, H0 + .01, .10), (0, H0 + .03, .30), (.01, H0 - .03, .44), (.04, .36, .55), (.07, .24, .62), (.09, .22, .74)], [.12, .13, .125, .115, .10, .03], 'tongue', tb, m=12, n=22, flat=.32, side=(1, 0, 0))
    M.ball((0, H0 + .10, D + .035), (.085, .10, .04), 'gold', 'jaw', m=12, n=8); gem(M, (0, H0 + .11, D + .085), .04, 'gE', 'jaw')
    for x, z, r in ((-.32, -.05, .07), (.02, -.12, .09), (.33, -.08, .075)): M.ball((x, H0 + .02, z), (r, r * .5, r), 'gold', 'hips', m=9, n=5)
    return M
