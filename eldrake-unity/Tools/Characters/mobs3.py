"""イベントの敵。mochi＝鏡餅の怪物（お正月）。mobs.py から呼ばれる。小さいのも大きいのも、同じ形を使う。"""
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
