"""イベントの敵。mochi＝鏡餅の怪物（お正月）、yuki＝ゆきだるま（雪灯りの祭典）、oni＝鬼（鬼灯りの節分祭）。mobs.py から呼ばれる。小さいのも大きいのも、同じ形を使う。"""
from mobs2 import *
from foes2 import shade2

def mochi():
    """2段の鏡餅。だいだいの帽子、金のおうぎ、しめなわと紙のかざり。下の段に、むっとした顔がある。"""
    red, gold = 0xd8323a, 0xecb648; M = Model('mochi'); M.w = 1.; bodybone(M, ('hips', '', (0, 0, 0)), ('~tip1', 'hips', (0, .56, 0)), ('~tip2', '~tip1', (0, .92, 0))); M.gloss.update(rice=.35, riceb=.35, gold=1., dai=.45)
    def rice(p):
        p.grad([(0, 0xffffff), (.55, 0xfffaf2), (1, 0xe8d6cc)]); [p.oval(p.r.rand(), p.r.rand(), .02, .03, 0xffffff, .6, .01) for _ in range(30)]
    def front(p):
        rice(p)
        for s in (-1, 1):
            x = .5 + s * .125; p.oval(x, .47, .040, .085, 0x3a2030); p.oval(x, .50, .028, .045, 0xb83048); p.oval(x - .012, .435, .014, .026, 0xffffff); p.oval(x + .012, .515, .008, .013, 0xffd0d8)
            p.poly([(x - s * .075, .385), (x, .345) + (x + s * .07, .285), (x + s * .075, .315), (x, .385) + (x - s * .075, .42)], 0x3a2030)
            p.oval(.5 + s * .235, .575, .052, .042, 0xff8a94, .75, .012); [p.line([(.5 + s * (.215 + k * .02), .56), (.5 + s * (.205 + k * .02), .592)], 0xe8606e, .006) for k in range(3)]
        p.poly([(.43, .565), (.5, .60) + (.57, .565), (.565, .67), (.5, .73) + (.435, .67)], 0x6a1a2c); p.oval(.5, .685, .036, .026, 0xff8a94); [p.poly([(.5 + s * .062, .57), (.5 + s * .030, .585), (.5 + s * .046, .63)], 0xffffff) for s in (-1, 1)]
    M.tex('rice', 448, 320, front); M.tex('riceb', 192, 160, rice); metal(M, 'gold', gold); gemtex(M, 'gR', 0xff5a50)
    # 下の段。前は顔、うしろは餅だけ
    R = [(0, .52, .50), (.03, .66, .64), (.12, .76, .74), (.27, .80, .78), (.42, .75, .73), (.53, .62, .60), (.59, .44, .43), (.61, .2, .2)]; K = dict(center=(0, .28, 0), spherical=((0, .22, 0), .5), n=22, sq=2.05)
    M.loft(R, 'rice', 'hips', m=30, arc=(90, 270), flip=None, **K); M.loft(R, 'riceb', 'hips', m=20, arc=(270, 450), flip=None, **K)
    M.loft([(.56, .34, .33), (.60, .50, .49), (.70, .56, .55), (.82, .52, .51), (.92, .38, .37), (.97, .16, .16)], 'riceb', '~tip1', m=34, n=18, center=(0, .75, 0), spherical=((0, .72, 0), .5))
    # だいだいの帽子と葉
    M.tex('dai', 96, 96, lambda p: (p.grad([(0, 0xffc04a), (.5, 0xff9a2a), (1, 0xe0701a)]), [p.oval(p.r.rand(), p.r.rand(), .012, .012, 0xffd888, .7) for _ in range(60)])); shade2(M, 'leafy', 0x2f8a3e, 0x9adf5a, lambda p: p.line([(.5, 0), (.5, 1)], 0xd0f090, .06, .7), 32, 48); plain(M, 'stem', 0x7a5030); M.ball((0, 1.09, 0), (.21, .175, .21), 'dai', '~tip2', m=20, n=12); M.tube([(0, 1.24, 0), (.01, 1.30, 0), (.03, 1.35, .01)], [.03, .022, .02], 'stem', '~tip2', m=7, n=5)
    for a, L in ((-1.15, .30), (1.25, .28), (.1, .20)): d = V(math.sin(a), 0, .35 * math.cos(a)); o = V(0, 1.265, 0); M.tube([o, o + d * L * .4 + V(0, .06, 0), o + d * L * .8 + V(0, .04, .02), o + d * L + V(0, -.02, .02)], [.012, .070, .055, .002], 'leafy', '~tip2', m=8, n=10, flat=.22, side=norm(np.cross(d, V(0, 1, 0))))
    # うしろに開いた金と朱のおうぎ
    M.tex('fan', 256, 96, lambda p: (p.grad([(0, gold), (.16, gold), (.17, red), (1, 0xa8202c)]), [p.rect(x, .17, x + .035, 1, 0xffffff, .16) for x in np.linspace(0, .96, 13)], [p.oval(x, .45, .055, .15, 0xfff0d0) for x in (.2, .5, .8)], [p.oval(x, .45, .036, .10, red) for x in (.2, .5, .8)])); O = V(0, .72, -.40); A = np.linspace(-1.25, 1.25, 27); Z = lambda j: .022 * (1 if j % 2 else -1)
    M.grid(np.array([[O + V(math.sin(a) * r, math.cos(a) * r, Z(j) * r - .06) for j, a in enumerate(A)] for r in np.linspace(.84, .22, 6)]), 'fan', '~tip1', center=O + V(0, 0, -2), flip=None); M.grid(np.array([[O + V(math.sin(a) * r, math.cos(a) * r, Z(j) * r - .075) for j, a in enumerate(A)] for r in np.linspace(.84, .22, 6)]), 'fan', '~tip1', center=O + V(0, 0, 2), flip=None)
    M.tube([O + V(math.sin(a) * .85, math.cos(a) * .85, -.065) for a in A], .020, 'gold', '~tip1', m=6, n=40)
    # しめなわ。より合わせた2本と、白い紙のかざり、鈴
    plain(M, 'rope', 0xf2dc9a, bot=0xc09848); plain(M, 'paper', 0xffffff, bot=0xf4ece6); plain(M, 'verm', red); t = np.linspace(0, 2 * math.pi, 90)
    for ph in (0, math.pi): M.tube([V(math.sin(a) * (.555 + .032 * math.cos(a * 13 + ph)), .585 + .032 * math.sin(a * 13 + ph), math.cos(a) * (.545 + .032 * math.cos(a * 13 + ph))) for a in t], .040, 'rope', 'hips', m=7, n=130, cap=(False, False))
    for a in (-1.45, -.95, .95, 1.45):
        d = V(math.sin(a), 0, math.cos(a)); s = V(math.cos(a), 0, -math.sin(a)); o = d * .63 + V(0, .575, 0); q = [o]; M.tube([o, o + d * .10 + s * .035 + V(0, -.07, 0), o + d * .17 - s * .02 + V(0, -.12, 0)], .05, 'paper', 'hips', m=4, n=3, flat=.16, side=s, hard=True); M.tube([o + d * .165 + s * .01 + V(0, -.10, 0), o + d * .205 + s * .05 + V(0, -.20, 0), o + d * .20 - s * .01 + V(0, -.27, 0)], .05, 'paper', 'hips', m=4, n=3, flat=.16, side=s, hard=True)
    b = V(0, .60, .60); [M.tube([b, b + V(s * .13, .10, .015), b + V(s * .20, .0, -.01), b + V(s * .11, -.075, .02), b], .030, 'verm', 'hips', m=7, n=22) for s in (-1, 1)]; M.ball(b + V(0, -.03, .035), .066, 'gold', 'hips', m=14, n=10); M.ball(b + V(0, -.065, .085), .018, 'fan', 'hips', m=7, n=5)
    # 手足。小さなおもち
    for s in (-1, 1): M.ball((s * .80, .36, .22), (.14, .115, .13), 'riceb', 'legL' if False else 'hips', m=12, n=8); M.ball((s * .34, .055, .58), (.17, .075, .16), 'riceb', 'hips', m=12, n=7); gem(M, (s * .30, .93, .30), .03, 'gR', '~tip1')
    return M


def red(out):
    """紅いかがみもち（超級・絶級のボス）。形は同じで、絵のもちの白だけを紅に染める。mochi を作ったあとに呼ぶ。"""
    import os, shutil
    import numpy as np
    from PIL import Image, ImageDraw
    im = Image.open(os.path.join(out, 'mochi.png')).convert('RGBA'); n = im.width; a = np.array(im).astype(float); c = a[..., :3]; mx, mn = c.max(2), c.min(2)
    w = np.clip((mx - 120) / 60, 0, 1) * np.clip((.24 - (mx - mn) / (mx + 1)) / .1, 0, 1); g = Image.fromarray(((w > .05) * 255).astype('uint8')).copy()
    for x, y in ((.01, .01), (.5, .02)): ImageDraw.floodfill(g, (int(n * x), int(n * y)), 128)  # 目の光と牙は、つながっていないので白いまま残る
    w = (w * (np.array(g) == 128))[..., None]; v = np.linspace(0, 1, n)[:, None, None]; a[..., :3] = c * (1 - w) + c * w * (np.array([1., .5, .52]) * (1 - v) + np.array([.98, .30, .36]) * v)
    Image.fromarray(a.clip(0, 255).astype('uint8')).save(os.path.join(out, 'mochi2.png')); shutil.copy(os.path.join(out, 'mochi.bytes'), os.path.join(out, 'mochi2.bytes'))


def yuki(dark=False):
    """2段のゆきだるま。氷の王冠、にんじんの鼻、長いマフラー。食べた雪灯りが、おなかの中で光っている。dark は超級・絶級の黒いほう。"""
    A = dict(top=0x6a6490, mid=0x46406c, bot=0x241f40, spark=0x9a90d0, ink=0x120c20, eye=0xff3a4a, eye2=0xffc0a0, scarf=0x7a2a9c, scarf2=0xc88af0, ice=0xd07aff, core=0xff5a8a, corein=0xffd0e0, nose=0x9a3a6a, cheek=0x8a4a9a, mouth=0x6a0a2a) if dark else \
        dict(top=0xffffff, mid=0xf2f8ff, bot=0xb4cdf0, spark=0xffffff, ink=0x26304a, eye=0x3a6ae0, eye2=0xffffff, scarf=0xd0303c, scarf2=0xfff0d8, ice=0x8fe4ff, core=0xffc24a, corein=0xfff6c8, nose=0xff8a2a, cheek=0xff9aa8, mouth=0x5a2038)
    gold = 0xecb648; M = Model('yuki2' if dark else 'yuki'); M.w = 1.; bodybone(M, ('hips', '', (0, 0, 0)), ('~tip1', 'hips', (0, .74, 0)), ('~tip2', '~tip1', (0, 1.30, 0))); M.gloss.update(snow=.3, face=.3, belly=.3, gold=1., nose=.35)
    def snow(p):
        p.grad([(0, A['top']), (.5, A['mid']), (1, A['bot'])]); [p.oval(p.r.rand(), p.r.rand(), .010, .012, A['spark'], .75, .004) for _ in range(46)]
    def face(p):
        snow(p)
        for s in (-1, 1):
            x = .5 + s * .115; p.oval(x, .42, .048, .100, A['ink']); p.oval(x, .45, .032, .062, A['eye']); p.oval(x, .475, .018, .030, A['eye2'], .8); p.oval(x - .014, .37, .014, .026, 0xffffff)
            p.poly([(x - s * .080, .385), (x, .33) + (x + s * .080, .235), (x + s * .085, .275), (x, .375) + (x - s * .078, .425)], A['ink']); p.oval(.5 + s * .225, .57, .046, .048, A['cheek'], .7, .012)
        p.poly([(.385, .60), (.5, .665) + (.615, .60), (.60, .74), (.5, .83) + (.40, .74)], A['mouth']); p.oval(.5, .765, .050, .032, 0xff8a94); [p.poly([(.5 + k * .055 - .026, .625 - abs(k) * .008), (.5 + k * .055 + .026, .625 - abs(k) * .008), (.5 + k * .055, .69)], 0xffffff) for k in (-1.5, -.5, .5, 1.5)]
    def belly(p):
        snow(p); p.oval(.5, .46, .185, .33, A['core'], .55, .07); p.oval(.5, .46, .12, .22, A['corein'], .8, .05); [p.line([(.5, .46), (.5 + math.sin(q) * .085, .46 - math.cos(q) * .155)], 0xffffff, .012) for q in np.arange(6) * math.pi / 3]
    M.tex('snow', 192, 160, snow); M.tex('face', 416, 288, face); M.tex('belly', 320, 224, belly); metal(M, 'gold', gold); gemtex(M, 'ice', A['ice']); gemtex(M, 'core', A['core']); plain(M, 'nose', A['nose']); plain(M, 'coal', A['ink'])
    ball = lambda y0, h, r, f=.93: [(y0 + h * (.5 - .5 * math.cos(a)), max(.03, r * math.sin(a) ** .82), max(.03, r * f * math.sin(a) ** .82)) for a in np.linspace(.22, math.pi - .12, 11)]
    for key, bone, y0, h, r, c in (('belly', 'hips', -.06, .92, .66, .40), ('face', '~tip1', .70, .74, .53, 1.07)): K = dict(center=(0, c, 0), spherical=((0, c - .05, 0), .5), n=20); B = ball(y0, h, r); M.loft(B, key, bone, m=28, arc=(90, 270), flip=None, **K); M.loft(B, 'snow', bone, m=20, arc=(270, 450), flip=None, **K)
    # にんじんの鼻
    M.tube([(0, 1.045, .42), (.005, 1.05, .56), (-.01, 1.065, .70), (.015, 1.10, .82)], [.085, .072, .045, .004], 'nose', '~tip1', m=10, n=12)
    # おなかの雪灯りをかこむ、金の輪と氷のかざり
    c = V(0, .44, .60); a_ = np.linspace(0, 2 * math.pi, 33); M.tube([c + V(math.sin(q) * .235, math.cos(q) * .225, .03 - .055 * math.sin(q) ** 2 - (.02 if math.cos(q) > 0 else -.012) * math.cos(q) ** 2) for q in a_], .026, 'gold', 'hips', m=7, n=44, cap=(False, False)); [gem(M, c + V(math.sin(q) * .235, math.cos(q) * .225, .045 - .045 * math.sin(q) ** 2), .036, 'ice', 'hips') for q in np.arange(6) * math.pi / 3]
    # マフラー
    M.tex('scf', 192, 48, lambda p: (p.fill(A['scarf']), p.folds(A['ink'], 9, .3), [p.rect(x, 0, x + .045, 1, A['scarf2']) for x in np.linspace(.02, .94, 10)])); M.tex('scfe', 48, 128, lambda p: (p.fill(A['scarf']), [p.rect(0, y, 1, y + .08, A['scarf2']) for y in (.12, .38, .64, .86)])); t = np.linspace(0, 2 * math.pi, 40)
    M.tube([V(math.sin(q) * .47, .765 + .02 * math.sin(q * 3), math.cos(q) * .45) for q in t], .098, 'scf', '~tip1', m=10, n=56, cap=(False, False)); [M.tube(q, [.06, .115, .12, .11], 'scfe', b, m=8, n=16, flat=.28, side=sd) for q, b, sd in (([(.30, .76, .38), (.40, .64, .50), (.44, .46, .56), (.52, .30, .56)], 'hips', (.8, 0, -.5)), ([(.26, .76, -.40), (.52, .74, -.62), (.78, .84, -.72), (1.02, .76, -.86)], '~tip1', (0, 1, 0)))]
    M.ball((.30, .77, .42), .10, 'scf', '~tip1', m=12, n=8)
    # 氷の王冠
    y = 1.37; M.ring(np.array([[0, y - .045, 0], [0, y + .055, 0]]), np.array([.305, .325]), np.array([.29, .31]), 'gold', '~tip2', 40, 2, flip=None); [M.tube([V(math.sin(q) * r_, y_, math.cos(q) * r_ * .95) for q in t], .020, 'gold', '~tip2', m=6, n=44, cap=(False, False)) for r_, y_ in ((.310, y - .045), (.330, y + .055))]
    for i, q in enumerate(np.linspace(0, 2 * math.pi, 9)[:-1]): d = V(math.sin(q), 0, math.cos(q) * .95); L = .34 if i % 2 == 0 else .21; o = d * .32 + V(0, y + .03, 0); M.tube([o, o + d * .05 + V(0, L * .55, 0), o + d * .085 + V(0, L, 0)], [.055, .062, .002], 'ice', '~tip2', m=6, n=5, hard=True, glow=True); gem(M, d * .335 + V(0, y, 0), .034, 'core', '~tip2')
    # 枝のかわりに、氷の腕と、とがった手
    for s in (-1, 1):
        q = [(s * .56, .58, .10), (s * .78, .66, .16), (s * .94, .84, .24)]; M.tube(q, [.055, .050, .045], 'coal', 'hips', m=7, n=10); e = V(*q[-1]); [M.tube([e, e + V(s * dx * .5, dy * .6, .04), e + V(s * dx, dy, .10)], [.045, .036, .002], 'ice', 'hips', m=6, n=6, glow=True) for dx, dy in ((-.10, .20), (.06, .24), (.20, .14), (.20, -.02))]
        M.ball((s * .32, .045, .44), (.20, .095, .21), 'snow', 'hips', m=14, n=8)
    # 頭のつららと、背中の氷の山
    [M.tube([V(x, yy, z), V(x * 1.25, yy + L * .55, z - L * .42), V(x * 1.4, yy + L, z - L * .75)], [w, w * .95, .002], 'ice', 'hips', m=5, n=5, hard=True, glow=dark) for x, yy, z, L, w in ((0, .60, -.48, .46, .12), (-.27, .50, -.46, .34, .10), (.27, .50, -.46, .34, .10), (-.14, .30, -.56, .24, .08), (.14, .30, -.56, .24, .08))]
    return M


def oni(kind=0):
    """節分の鬼。kind 0=赤鬼の大将、1=黒鬼の大将（超級・絶級）、2=小さな青鬼（手下。飾りが少ない）。"""
    from physique import physique, PLANS
    A = (dict(skin=0xd8483c, mark=0x8a1a20, hair=0xf2c04a, tip=0xfff0b0, eye=0xe8a010, eye2=0xfff6a0, fire=0xff7a2a, cloth=0xf0b43a, stripe=0x3a2420, rope=0xf6ecd8, iron=0x5a5566, arm=0x2e4a8a),
         dict(skin=0x4e4668, mark=0xb060ff, hair=0xeeeaf8, tip=0xc890ff, eye=0xff2a4a, eye2=0xffc0b0, fire=0xa050ff, cloth=0x8a2a4a, stripe=0x1c1424, rope=0xd8b0ff, iron=0x3a3448, arm=0x9a1c34),
         dict(skin=0x5a92d8, mark=0x2a4a9a, hair=0xf4f0e8, tip=0xffffff, eye=0xd87a10, eye2=0xffe890, fire=0xff9a3a, cloth=0xf0b43a, stripe=0x3a2420, rope=0xf6ecd8, iron=0x6a6a7a, arm=0xc83a3a))[kind]
    big = kind < 2; gold = 0xecb648; skin = A['skin']; M = skeleton(('oni', 'oni2', 'kooni')[kind], 1.42 if big else 1.05, EXPR, skirt_bones() + (cape_bones(1.05) if big else [])); M.res = 1; M.warp = physique(**PLANS['G']); basics(M, False); r = np.random.RandomState(3)
    face2(M, skin, A['eye'], A['eye2'], 0x2a1418, blush=.0 if big else .5, tilt=.40 if big else .2, ew=1.05, eh=.98 if big else 1.1, shape='sharp', iris='slit', mouth='fang', brow_=(-.014, .020, 2.6, 1.15, .0), jaw=1.18 if big else 1.02, ears='none', bangs=False, ink=0x1c1014, extra=lambda p: ([p.poly([E(s * .165, y), E(s * .105, y - .006), E(s * .165, y - .016)], A['mark'], .9) for s in (-1, 1) for y in ((.085, .060) if big else (.07,))], p.poly([E(0, .33), E(.018, .275), E(0, .215), E(-.018, .275)], A['mark'], .9)))
    plain(M, 'tusk', 0xfff6dc); metal(M, 'iron', A['iron'], 64, 64, None); metal(M, 'gold', gold); M.tex('horn', 32, 96, lambda p: (p.grad([(0, 0x5a3a30 if kind != 1 else 0x2a1c34), (.45, 0xe8d0a0 if kind != 1 else 0x8a50c0), (1, 0xfff6e0 if kind != 1 else 0xf0c0ff)]), [p.rect(0, y, 1, y + .03, 0x3a2420, .45) for y in (.1, .22, .34, .46)])); M.gloss.update(iron=.9, gold=1., horn=.5)
    plain(M, 'mane', A['hair'], 5, 48, 64, bot=A['tip']); plain(M, 'mane2', dark(A['hair'], .82), 4, 48, 64, bot=A['hair'])
    # ひたいの大きな角、きば、とがった耳
    for s in (-1, 1):
        o = S(s * 34, 44, 1.02); K = 1.35 if big else .8; M.tube([o, o + V(s * .035, .07, .05) * K, o + V(s * .055, .16, .065) * K, o + V(s * .035, .26, .035) * K], [.062 * K ** .5, .052 * K ** .5, .034, .001], 'horn', 'head', m=10, n=16); M.tube([o - V(0, .004, .004), o + V(s * .008, .018, .012) * K], .068 * K ** .5, 'gold', 'head', m=10, n=2) if big else 0
        M.tube([(s * .040, CHIN + .040, .168), (s * .047, CHIN + .068, .180), (s * .050, CHIN + .108, .172)], [.017, .014, .001], 'tusk', 'head', m=6, n=6); e = V(s * .175, CHIN + .165, -.01); M.tube([e, e + V(s * .07, .03, -.02), e + V(s * .16, .09, -.06)], [.045, .048, .002], 'skin', 'head', m=8, n=8, flat=.35, side=(0, 1, 0))
    M.tube([(0, CHIN + .150, .172), (0, CHIN + .120, .205), (0, CHIN + .098, .185)], [.02, .034, .014], 'skin', 'head', m=9, n=8)
    # 逆立つたてがみ
    n_ = 0
    for j, (t, n, L, w) in enumerate(((104, 8, .20, .070), (82, 9, .22, .072), (58, 8, .22, .072), (34, 7, .20, .070), (12, 4, .18, .066))):
        for a in np.linspace(62 if t > 70 else 40, 298 if t > 70 else 320, n) if t > 20 else (0, 90, 180, 270): o = S(a + 4 * r.randn(), t, 1.05); d = norm(o - HC); L_ = L * (1.35 if big else .85) * (.85 + .3 * r.rand()); M.tube([o - d * .03, o + d * L_ * .45 + V(0, .03, -.02), o + d * L_ * .75 + V(0, .06, -.06), o + d * L_ + V(0, .11, -.11)], [w, w * .95, w * .6, .001], 'mane' if n_ % 3 else 'mane2', 'head', m=7, n=9, flat=.6, side=norm(np.cross(d, V(0, 1, .01)))); n_ += 1
    for a, t in ((-24, 40), (0, 34), (24, 40), (-46, 56), (46, 56)): o = S(a, t, 1.06); d = norm(o - HC); M.tube([o - d * .02, o + d * .07 + V(0, .05, 0), o + d * .08 + V(0, .15, -.05)], [.055, .052, .001], 'mane', 'head', m=7, n=8, flat=.6, side=norm(np.cross(d, V(0, 1, .01))))
    # 体。もようの入った胸と、太い腕
    M.tex('body', 192, 128, lambda p: (p.grad([(0, light(skin, .12)), (.6, skin), (1, dark(skin, .75))]), [p.line([(.5 + s * .02, .30), (.5 + s * .07, .36) + (.5 + s * .13, .30)], dark(skin, .6), .014) for s in (-1, 1)], p.line([(.5, .34), (.5, .80)], dark(skin, .65), .008), [p.line([(.455, y), (.545, y)], dark(skin, .68), .010) for y in (.50, .62, .74)], [p.poly([(.5 + s * .24, y), (.5 + s * .13, y + .03), (.5 + s * .24, y + .08)], A['mark'], .9) for s in (-1, 1) for y in (.42, .58)]))
    torso(M, 'body', False, 1.085, .7, .012 if big else .0); M.tube([(0, 1.02, -.005), (0, 1.09, -.005), (0, 1.17, -.01)], [.085, .066, .070], 'skin', 'chest', m=14, n=5)
    for s in (-1, 1):
        sleeve(M, s, [.072, .074, .060, .062, .054] if big else [.05, .052, .046, .044], 'skin', 1.06, .66); hand(M, s, 'skin', 1.45 if big else 1.15); M.tex('wrap', 48, 64, lambda p: (p.fill(A['arm']), p.trim(0, .14, gold), p.trim(.86, .14, gold), [p.line([(-.1, y), (1.1, y + .12)], light(A['arm'], .4), .03) for y in np.linspace(.1, .8, 4)])); sleeve(M, s, [.074, .072, .062] if big else [.052, .052, .047], 'wrap', .80, .69, bone='fore' + LR(s), n=6)
    # とらのしま模様の腰布
    M.tex('tora', 224, 96, lambda p: (p.grad([(0, light(A['cloth'], .2)), (1, dark(A['cloth'], .85))]), [p.poly([(x, y), (x + .022, y + .10), (x + .010, y + .24), (x - .012, y + .10)], A['stripe']) for i, x in enumerate(np.linspace(.03, .97, 15)) for y in ((.06, .52) if i % 2 else (.28, .72))])); plain(M, 'kin', 0x2a1c18)
    skirt(M, 'tora', .80, .50, (.142, .124), (.225, .21), 9, .05, 'kin', hem=lambda d: .045 * np.sin(np.radians(d) * 9), m=44, n=8); plain(M, 'fur', 0xfff0d0, bot=0xc89a58)
    for a in np.linspace(0, 2 * math.pi, 19)[:-1]: d = V(math.sin(a), 0, math.cos(a)); q = V(d[0] * .150 * M.w, .80, d[2] * .130); M.tube([q, q + d * .035 + V(0, .006, 0), q + d * .055 + V(0, -.055, 0)], [.028, .032, .001], 'fur', 'hips', m=6, n=6, flat=.45, side=np.cross(d, V(0, 1, 0)))
    legs(M, 'skin', (.094, .094, .086) if big else (.088, .084, .076), .42); [leg(M, s, [.080, .084, .070, .060] if big else [.062, .064, .052, .046], 'skin', .44, .1, n=8) for s in (-1, 1)]; [leg(M, s, [.092, .090, .076, .070] if big else [.070, .068, .060, .056], 'wrap', .30, .10, n=6, bone='shin' + LR(s)) for s in (-1, 1)]; [shoe(M, s, 'skin', 'sole', 0, 1.3 if big else 1.15, 1.05) for s in (-1, 1)]; [M.tube([(s * .092 * M.w + x, .045, .155), (s * .092 * M.w + x, .040, .195)], [.016, .001], 'tusk', 'shin' + LR(s), m=5, n=3) for s in (-1, 1) for x in (-.04, 0, .04)]
    if big:
        # しめなわの帯、大きな数珠、とげの肩当て、背中の火の輪
        t = np.linspace(0, 2 * math.pi, 70)
        for ph in (0, math.pi): M.tube([V(math.sin(a) * (.158 + .016 * math.cos(a * 11 + ph)) * M.w, .815 + .016 * math.sin(a * 11 + ph), math.cos(a) * (.140 + .016 * math.cos(a * 11 + ph))) for a in t], .023, 'rope', 'hips', m=6, n=80, cap=(False, False))
        plain(M, 'rope', A['rope'], bot=dark(A['rope'], .75)); plain(M, 'paper', 0xffffff if kind == 0 else 0xe8c8ff); [(lambda x: [M.tube([V(x, .80, .150), V(x + .03, .74, .175), V(x - .012, .70, .185)], .034, 'paper', '~skF', m=4, n=3, flat=.14, side=(1, 0, 0), hard=True), M.tube([V(x + .012, .71, .186), V(x + .036, .64, .195), V(x, .59, .195)], .034, 'paper', '~skF', m=4, n=3, flat=.14, side=(1, 0, 0), hard=True)])(x) for x in (-.09, .09)]
        gemtex(M, 'gF', A['fire']); C = [V(math.sin(a) * .135 * M.w, 1.055 - .135 * (.5 + .5 * math.cos(a)) ** 1.5, .010 + math.cos(a) * .165) for a in np.linspace(0, 2 * math.pi, 17)[:-1]]; [M.ball(q, .034 if i % 4 else .044, 'gF' if i % 4 == 0 else 'iron', 'chest', m=9, n=7) for i, q in enumerate(C)]
        metal(M, 'paul', A['iron'], 96, 48, gold, lambda p: p.star(.5, .5, .2, A['fire'], 6, .4))
        for s in (-1, 1): dome(M, s, 'paul', (.135, .110, .135), (.168, 1.055, 0), 20); [M.tube([(s * X * M.w, y, z), (s * (X + .05) * M.w, y + .07, z * 1.4), (s * (X + .06) * M.w, y + .16, z * 1.7)], [.030, .022, .001], 'iron', 'arm' + LR(s), m=6, n=6) for X, y, z in ((.175, 1.125, 0), (.215, 1.10, .055), (.215, 1.10, -.055))]
        M.tex('hi', 32, 96, lambda p: p.grad([(0, 0xfff6c0), (.4, light(A['fire'], .3)), (1, A['fire'])]))
        for i, a in enumerate(np.linspace(-1.9, 1.9, 9)): d = V(math.sin(a), math.cos(a), 0); q = V(0, 1.02, -.24) + d * .30; M.tube([q, q + d * .10 + V(.03, 0, -.02), q + d * .16 + V(-.02, .03, -.03), q + d * .23 + V(.02, .08, -.04)], [.040, .050, .032, .001], 'hi', 'chest', m=7, n=12, flat=.5, side=(0, 0, 1), glow=True)
        M.tube([V(0, 1.02, -.24) + V(math.sin(a), math.cos(a), 0) * .29 for a in np.linspace(-2.1, 2.1, 25)], .022, 'gold', 'chest', m=6, n=36); M.tube([(0, 1.0, -.12), (0, 1.02, -.24)], .03, 'gold', 'chest', m=6, n=3)
    else: band(M, .80, .04, 'belt', False, .03); M.tex('belt', 96, 24, lambda p: (p.fill(0xc83a3a), p.trim(0, .2, gold), p.trim(.8, .2, gold)))
    # 金棒
    M.glow = A['fire']; gemtex(M, 'gE', A['fire']); K = 1.25 if big else .85; q8 = [.030, .052, .072, .086, .090]; rod(M, 1, -.18 * K, .30, .024, 'wrap'); orb(M, 1, -.20 * K, .036, 'gold', False); rod(M, 1, .26, .98 * K, [x * K for x in q8], 'iron', m=8, n=8); rod(M, 1, .24, .30, .042 * K, 'gold', m=8, n=2); rod(M, 1, .96 * K, 1.0 * K, .094 * K, 'gold', m=8, n=2); C, b = M.pos('weapon'), 'weapon'
    for j, z in enumerate(np.linspace(.42, .90, 5) * K):
        for k in range(6): a = (k + .5 * (j % 2)) * math.pi / 3; d = V(math.sin(a), math.cos(a), 0); R_ = np.interp(z, [.26, .98 * K], [.034 * K, .088 * K]); M.tube([C + V(0, 0, z) + d * R_ * .85, C + V(0, 0, z) + d * (R_ + .042 * K)], [.022 * K, .001], 'gold', b, m=5, n=3)
    M.ball(C + V(0, 0, 1.0 * K), (.05 * K, .05 * K, .03), 'gE', b, m=9, n=6, glow=True); M.scale = .95 if big else .9; return M
