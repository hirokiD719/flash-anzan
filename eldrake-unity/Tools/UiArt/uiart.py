"""画面の絵（ロゴ・枠・ボタン・アイコン・章の風景・魔法陣）を描き、Assets/Resources/Ui に書き出す。
python uiart.py 出力先 見出し書体.ttf   要 numpy, skia-python, scipy"""
import math, os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '../Characters'), os.path.join(H, '../WebPreview')]
import numpy as np, skia
from kit import Pen, mix, dark, light, col, lerp
from icon import emblem
OUT, FONT = (sys.argv + ['out', ''])[1:3]
K = skia.Paint.kStroke_Style; J = dict(StrokeJoin=skia.Paint.kRound_Join, StrokeCap=skia.Paint.kRound_Cap)
GOLD = [(0, 0xfff6cc), (.30, 0xf5cd68), (.5, 0xc98c34), (.62, 0xf7dc8c), (1, 0x9a6224)]; SILVER = [(0, 0xffffff), (.3, 0xc9d6f2), (.5, 0x8296c4), (.62, 0xe6eeff), (1, 0x5a6c9c)]; BRONZE = [(0, 0xffe4c4), (.3, 0xd79a68), (.5, 0x995c38), (.62, 0xeab88a), (1, 0x6e3c24)]
def shader(stops, x0, y0, x1, y1): return skia.GradientShader.MakeLinear([skia.Point(x0, y0), skia.Point(x1, y1)], [col(s[1], s[2] if len(s) > 2 else 1) for s in stops], [s[0] for s in stops])
class A:
    """1枚の絵。座標はピクセル。"""
    def __init__(s, w, h): s.w, s.h = w, h; s.s = skia.Surface(w * 2, h * 2); s.c = s.s.getCanvas(); s.c.clear(0); s.c.scale(2, 2); s.pen = Pen(s.c, w, h)
    def save(s, name, colors=0):
        im = s.s.makeImageSnapshot().resize(s.w, s.h, skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)); im.save(os.path.join(OUT, name + '.png'), skia.kPNG)
    def path(s, pts, close=True):
        p = skia.Path(); p.moveTo(*pts[0])
        for q in pts[1:]: p.lineTo(*q) if len(q) == 2 else p.quadTo(*q) if len(q) == 4 else p.cubicTo(*q)
        if close: p.close()
        return p
    def fill(s, p, c, a=1, blur=0): s.c.drawPath(p, s.pen._p(c, a)) if not blur else s.c.drawPath(p, skia.Paint(AntiAlias=True, Color=col(c, a), MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur)))
    def grad(s, p, stops, box=None): b = p.computeTightBounds() if box is None else skia.Rect(*box); s.c.drawPath(p, skia.Paint(AntiAlias=True, Shader=shader(stops, 0, b.top(), 0, b.bottom())))
    def stroke(s, p, w, c, a=1, blur=0): q = skia.Paint(AntiAlias=True, Style=K, StrokeWidth=w, Color=col(c, a), **J); blur and q.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur)); s.c.drawPath(p, q)
    def rim(s, p, w=6, m=GOLD, ink=0x1a1030):
        """金属の縁どり。"""
        b = p.computeTightBounds(); s.stroke(p, w + 4, ink, .9); s.c.drawPath(p, skia.Paint(AntiAlias=True, Style=K, StrokeWidth=w, Shader=shader(m, b.left(), b.top(), b.left() + b.width() * .35, b.bottom()), **J)); s.stroke(p, max(1, w * .22), 0xffffff, .55)
    def metal(s, p, m=GOLD, ink=0x1a1030, w=4): b = p.computeTightBounds(); w and s.stroke(p, w, ink, .95); s.c.drawPath(p, skia.Paint(AntiAlias=True, Shader=shader(m, b.left(), b.top(), b.left() + b.width() * .3, b.bottom())))
    def gem(s, x, y, r, c, m=GOLD, n=4):
        q = s.poly(x, y, r * 1.45, n); s.metal(q, m); q = s.poly(x, y, r, n); s.grad(q, [(0, light(c, .75)), (.45, c), (1, dark(c, .45))]); s.fill(s.path([(x, y - r * .8), (x + r * .3, y - r * .1), (x - r * .1, y + r * .05), (x - r * .55, y - r * .1)]), 0xffffff, .75)
    def poly(s, x, y, r, n, rot=0, k=None): return s.path([(x + math.sin(i * 2 * math.pi / (n * (2 if k else 1)) + rot) * r * (k if k and i % 2 else 1), y - math.cos(i * 2 * math.pi / (n * (2 if k else 1)) + rot) * r * (k if k and i % 2 else 1)) for i in range(n * (2 if k else 1))])
    def circ(s, x, y, r): p = skia.Path(); p.addCircle(x, y, r); return p
def rr(x0, y0, x1, y1, r): p = skia.Path(); p.addRoundRect(skia.Rect(x0, y0, x1, y1), r, r); return p
def cut(x0, y0, x1, y1, r):
    """角を内へくぼませた枠。"""
    p = skia.Path(); p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0); p.quadTo(x1 - r, y0 + r, x1, y0 + r); p.lineTo(x1, y1 - r); p.quadTo(x1 - r, y1 - r, x1 - r, y1); p.lineTo(x0 + r, y1); p.quadTo(x0 + r, y1 - r, x0, y1 - r); p.lineTo(x0, y0 + r); p.quadTo(x0 + r, y0 + r, x0 + r, y0); p.close(); return p
def corners(a, f):
    for sx, sy in ((1, 1), (-1, 1), (1, -1), (-1, -1)): a.c.save(); a.c.translate(0 if sx > 0 else a.w, 0 if sy > 0 else a.h); a.c.scale(sx, sy); f(); a.c.restore()

# ---------- 枠とボタン（9分割） ----------
def frames():
    a = A(240, 240); p = cut(12, 12, 228, 228, 26); a.fill(cut(12, 16, 228, 234, 26), 0x05030f, .5, 5); a.grad(p, [(0, 0x35417f), (.10, 0x27316b), (.5, 0x1d2556), (1, 0x141a42)]); a.stroke(cut(22, 22, 218, 218, 24), 2, 0x7f96e8, .55); a.rim(p, 5)
    def f():
        a.rim(a.path([(20, 74), (18, 40, 34, 34), (40, 18, 74, 20)], False), 4); q = a.path([(30, 58), (30, 48, 40, 46), (50, 44, 48, 36), (46, 30, 40, 34)], False); a.stroke(q, 4.5, 0x1a1030); a.stroke(q, 2.6, 0xf3cf74); q = a.path([(58, 30), (48, 30, 46, 40)], False); a.stroke(q, 2.6, 0xf3cf74); a.gem(26, 26, 8, 0x4fb4ff)
    corners(a, f); a.save('panel')
    a = A(160, 96); p = rr(6, 6, 154, 88, 20); a.fill(rr(6, 10, 154, 93, 20), 0x05030f, .5, 3); a.grad(p, [(0, 0x2a3468), (.5, 0x161c44), (1, 0x0f1434)]); a.rim(p, 3.4); a.stroke(rr(12, 12, 148, 82, 15), 1.2, 0x9db0f0, .35); a.save('plate')
    # ボタン: 胴（白黒。色を掛ける）と、金の縁
    a = A(200, 132); p = cut(10, 8, 190, 120, 18); a.fill(cut(10, 15, 190, 129, 18), 0x000000, .55, 3); a.fill(cut(10, 14, 190, 127, 18), 0x6a6a6a); a.grad(p, [(0, 0xffffff), (.42, 0xe9e9e9), (.5, 0xcfcfcf), (1, 0xb4b4b4)]); a.fill(a.path([(30, 16), (170, 16), (172, 40, 100, 48), (28, 40, 30, 16)]), 0xffffff, .5, 3); a.save('btn')
    a = A(200, 132); p = cut(10, 8, 190, 120, 18); a.rim(p, 4.6); a.stroke(cut(18, 16, 182, 112, 16), 1.6, 0xfff0c0, .6); corners(a, lambda: (a.metal(a.poly(18, 16 if True else 0, 9, 4), w=3), a.fill(a.poly(18, 16, 3.6, 4), 0xffffff, .85))); a.save('btnrim')
    # 絵の枠: 地と前縁。3=銅 4=銀 5=金
    for r, m, c0, c1 in ((3, BRONZE, 0xe2b48e, 0x7a4630), (4, SILVER, 0xbfd2ff, 0x46589c), (5, GOLD, 0xffe48a, 0xb0642a)):
        a = A(240, 280); p = rr(8, 8, 232, 272, 22); a.grad(p, [(0, c0), (.55, mix(c0, c1, .55)), (1, c1)]); a.c.save(); a.c.clipPath(p, True); [a.fill(a.path([(120, 120), (120 + 330 * math.sin(k * math.pi / 8 - .09), 120 - 330 * math.cos(k * math.pi / 8 - .09)), (120 + 330 * math.sin(k * math.pi / 8 + .09), 120 - 330 * math.cos(k * math.pi / 8 + .09))]), 0xffffff, .20) for k in range(16)]; a.fill(a.circ(120, 120, 80), 0xffffff, .35, 40); a.c.restore(); a.save(f'card{r}')
        a = A(240, 280); a.c.save(); a.c.clipPath(rr(8, 8, 232, 272, 22), True); a.c.drawRect(skia.Rect(0, 176, 240, 280), skia.Paint(Shader=shader([(0, 0x0c1030, 0), (.35, 0x0c1030, .82), (1, 0x0a0c26, .96)], 0, 176, 0, 280))); a.c.restore(); a.rim(rr(8, 8, 232, 272, 22), 7 if r == 5 else 5.5, m); a.stroke(rr(16, 16, 224, 264, 16), 1.6, light(m[1][1], .4), .7)
        corners(a, lambda: a.rim(a.path([(10, 46), (24, 24), (46, 10)], False), 3.4, m) if r > 3 else 0); r == 5 and corners(a, lambda: a.gem(17, 17, 5.5, 0xff5a4a, m)); a.save(f'cardf{r}')
    a = A(240, 280); p = rr(8, 8, 232, 272, 22); a.fill(p, 0x141a42, .85); a.stroke(p, 4, 0x6d84dc, .8); a.stroke(rr(18, 18, 222, 262, 16), 2, 0x6d84dc, .35); a.save('slot')
    a = A(240, 280); p = rr(6, 6, 234, 274, 24); a.stroke(p, 16, 0xffe27a, .55, 6); a.stroke(p, 7, 0xfff4b8); a.save('pick')
    # 下の帯・見出しの帯・区切り
    a = A(256, 190); a.pen.grad([(0, 0x2b3570), (.12, 0x1a2150), (1, 0x0d1130)], box=(0, 14 / 190, 1, 1)); a.c.drawRect(skia.Rect(0, 8, 256, 20), skia.Paint(Shader=shader(GOLD, 0, 8, 0, 20))); a.pen.rect(0, 20 / 190, 1, 24 / 190, 0x05030f, .5); a.pen.rect(0, 28 / 190, 1, 29.5 / 190, 0xf3cf74, .5); a.save('nav')
    a = A(760, 120); p = a.path([(0, 14), (700, 14), (668, 60), (700, 106), (0, 106)]); a.c.drawPath(p, skia.Paint(AntiAlias=True, Shader=shader([(0, 0x1c1250, .96), (.7, 0x3a2a86, .9), (1, 0x5a42b8, .75)], 0, 0, 700, 0))); [a.c.drawRect(skia.Rect(0, y, 690 - abs(y - 60) * 0, y + 3), skia.Paint(Shader=shader([(0, 0xf5cd68), (.8, 0xf5cd68), (1, 0xf5cd68, 0)], 0, 0, 690, 0))) for y in (20, 97)]; a.rim(a.path([(700, 14), (668, 60), (700, 106)], False), 4); a.gem(690, 60, 9, 0x6fd0ff); a.save('ribbon')
    a = A(720, 48)
    for s in (-1, 1):
        a.c.save(); a.c.translate(360, 24); a.c.scale(s, 1); a.c.drawPath(a.path([(22, -1.5), (345, -.4), (345, .4), (22, 1.5)]), skia.Paint(AntiAlias=True, Shader=shader([(0, 0xf7dc8c), (.7, 0xf5cd68), (1, 0xf5cd68, 0)], 22, 0, 345, 0))); [a.stroke(a.path(q, False), 2.2, 0xf5cd68) for q in ([(24, 0), (44, -18, 66, -6), (76, 4, 62, 6), (54, 4, 60, -1)], [(24, 0), (44, 18, 66, 6)], [(80, 0), (104, -12, 128, 0), (104, 12, 80, 0)])]; a.c.restore()
    a.gem(360, 24, 9, 0x6fd0ff); a.save('line')
    a = A(320, 96); p = a.path([(16, 12), (304, 12), (290, 47), (304, 82), (16, 82), (30, 47)]); a.fill(a.path([(16, 16), (304, 16), (290, 51), (304, 87), (16, 87), (30, 51)]), 0, .5, 3); a.grad(p, [(0, 0xffffff), (.5, 0xdcdcdc), (.52, 0xc4c4c4), (1, 0xa8a8a8)]); a.save('tag'); a = A(320, 96); a.rim(a.path([(16, 12), (304, 12), (290, 47), (304, 82), (16, 82), (30, 47)]), 4); a.save('tagrim')
    # 丸ボタンの縁と胴、体力の棒
    a = A(256, 256); a.rim(a.circ(128, 128, 112), 13); a.stroke(a.circ(128, 128, 101), 2, 0xfff0c0, .6); [(a.metal(a.poly(128 + math.sin(t) * 112, 128 - math.cos(t) * 112, 15, 4, t), w=4), a.fill(a.poly(128 + math.sin(t) * 112, 128 - math.cos(t) * 112, 7, 4, t), 0xffffff, .85)) for t in np.arange(4) * math.pi / 2]; a.save('gring')
    a = A(256, 256); a.c.drawCircle(128, 128, 110, skia.Paint(AntiAlias=True, Shader=skia.GradientShader.MakeRadial(skia.Point(110, 80), 170, [col(0xffffff), col(0xcfcfcf), col(0x6c6c6c)], [0, .5, 1]))); a.fill(a.path([(46, 92), (70, 30, 128, 28), (186, 30, 210, 92), (128, 60, 46, 92)]), 0xffffff, .4); a.save('orb')
    a = A(160, 48); p = rr(4, 4, 156, 44, 16); a.fill(p, 0x0a0a24, .88); a.rim(p, 3.4); a.save('bar'); a = A(96, 40); p = rr(2, 2, 94, 38, 12); a.grad(p, [(0, 0xffffff), (.45, 0xe8e8e8), (.5, 0xc8c8c8), (1, 0x9c9c9c)]); a.fill(rr(8, 5, 88, 14, 4), 0xffffff, .5); a.save('fill')
    a = A(64, 64); [a.pen.oval(.5, .5, .5, .5, 0, 0)]; a.c.drawRect(skia.Rect(0, 0, 64, 64), skia.Paint(Shader=skia.GradientShader.MakeRadial(skia.Point(32, 32), 46, [col(0x05030f, 0), col(0x05030f, 0), col(0x05030f, .8)], [0, .45, 1]))); a.save('vignette')

# ---------- アイコン（128） ----------
def orb(a, c, r=52):
    x = y = 64; a.fill(a.circ(x, y + 4, r + 4), 0x05030f, .5, 3); a.metal(a.circ(x, y, r + 5), w=3); a.fill(a.circ(x, y, r - 1), dark(c, .35)); a.c.drawCircle(x, y, r - 3, skia.Paint(AntiAlias=True, Shader=skia.GradientShader.MakeRadial(skia.Point(x - 10, y - 18), r * 1.5, [col(light(c, .55)), col(c), col(dark(c, .42))], [0, .42, 1])))
def shine(a, r=52): a.fill(a.path([(64 - r * .72, 50), (64 - r * .5, 64 - r * .92, 64, 64 - r * .9), (64 + r * .5, 64 - r * .92, 64 + r * .72, 50), (64, 34, 64 - r * .72, 50)]), 0xffffff, .30)
def icons():
    W = 0xffffff; ink = lambda a, p, w=7: a.stroke(p, w, 0x1a1030, .55)
    def sym(a, p, c0=0xffffff, c1=0xfff0c8): ink(a, p); a.grad(p, [(0, c0), (1, c1)])
    E = [0xff5630, 0x3090ff, 0x2fbf62, 0xf5b820, 0x8c50ee]; X = lambda a, *p: a.path(p)
    S = [lambda a: (sym(a, X(a, (66, 22), (92, 50, 90, 76), (86, 102, 62, 102), (36, 100, 38, 74), (40, 60, 50, 52), (50, 62, 58, 64), (70, 48, 66, 22))), a.grad(X(a, (64, 60), (78, 76, 74, 88), (62, 100, 52, 86), (52, 78, 58, 74), (66, 72, 64, 60)), [(0, 0xffd86a), (1, 0xff7a2a)])),
         lambda a: (sym(a, X(a, (64, 22), (94, 62, 92, 76), (88, 102, 64, 102), (40, 102, 36, 76), (34, 62, 64, 22)), W, 0xd8f4ff), a.stroke(a.path([(48, 76), (50, 90, 64, 91)], False), 5, 0x3090ff, .8)),
         lambda a: (sym(a, X(a, (34, 92), (26, 40, 66, 34), (90, 32, 98, 26), (104, 84, 66, 92), (52, 94, 44, 86), (40, 94, 40, 104), (32, 104), (32, 98, 34, 92)), W, 0xe4ffd8), a.stroke(a.path([(46, 84), (58, 62, 82, 46)], False), 5, 0x2fa858, .85), [a.stroke(a.path([q, r], False), 3.5, 0x2fa858, .8) for q, r in (((58, 68), (58, 54)), ((70, 56), (84, 62)))]),
         lambda a: (sym(a, a.poly(64, 64, 43, 8, 0, .56), W, 0xfff2b8), a.fill(a.circ(64, 64, 17), 0xffb820), a.fill(a.circ(60, 59, 6), W, .9)),
         lambda a: (sym(a, X(a, (76, 26), (34, 24, 32, 64), (34, 106, 80, 102), (54, 92, 54, 64), (54, 40, 76, 26)), W, 0xecd8ff), sym(a, a.poly(82, 58, 17, 4, 0, .36)), sym(a, a.poly(70, 80, 9, 4, 0, .36)))]
    for i in range(5): a = A(128, 128); orb(a, E[i]); S[i](a); shine(a); a.save(f'el{i}')
    def coin(a): a.metal(a.circ(64, 64, 46), w=6); a.stroke(a.circ(64, 64, 35), 5, 0x9a6224); a.grad(a.circ(64, 64, 33), [(0, 0xffe9a0), (1, 0xe0a03c)]); a.fill(a.path([(64, 40), (84, 60, 78, 86), (64, 76), (50, 86), (44, 60, 64, 40)]), 0x9a5a1c); a.fill(a.circ(46, 42, 7), W, .8)
    def gemi(a):
        P = [(64, 12), (98, 44), (64, 118), (30, 44)]; ink(a, X(a, *P), 10); a.grad(X(a, *P), [(0, 0xe4fbff), (.4, 0x6fd4ff), (1, 0x1c5fd0)]); a.fill(X(a, (64, 12), (78, 46), (64, 118), (50, 46)), W, .32); a.fill(X(a, (30, 44), (98, 44), (78, 50), (50, 50)), W, .6); a.fill(X(a, (64, 12), (50, 46), (30, 44)), W, .5); a.fill(X(a, (98, 44), (78, 48), (64, 118)), 0x0c3a9a, .35); a.fill(a.poly(94, 26, 14, 4, 0, .22), W)
    def mana(a): p = X(a, (64, 12), (102, 62, 98, 80), (92, 114, 64, 114), (36, 114, 30, 80), (26, 62, 64, 12)); ink(a, p, 10); a.grad(p, [(0, 0xf4e4ff), (.4, 0xb878ff), (1, 0x5a22b8)]); a.stroke(a.path([(64, 92), (44, 88, 48, 70), (54, 54, 72, 60), (86, 70, 74, 80), (62, 86, 62, 74)], False), 6, W, .85); a.fill(a.circ(50, 50, 6), W, .8)
    def home(a): [a.metal(p, w=8) for p in (X(a, (26, 60), (26, 108), (102, 108), (102, 60)),)]; a.fill(X(a, (54, 108), (54, 82), (64, 68, 74, 82), (74, 108)), 0x3a2050); a.metal(X(a, (64, 14), (112, 60), (100, 70), (64, 38), (28, 70), (16, 60)), [(0, 0xffa07a), (.5, 0xe0503a), (1, 0x9a2430)], w=8); a.metal(X(a, (84, 18), (98, 18), (98, 44), (84, 32)), w=5); a.fill(a.circ(64, 58, 6), 0x6fd4ff)
    def sword(a, x0, y0, x1, y1, w=8):
        d = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / d, (y1 - y0) / d; q = lambda t, n: (x0 + ux * t - uy * n, y0 + uy * t + ux * n); a.metal(X(a, q(d * .3, w), q(d * .86, w), q(d, 0), q(d * .86, -w), q(d * .3, -w)), SILVER, w=7); a.fill(X(a, q(d * .3, 0), q(d, 0), q(d * .86, -w), q(d * .3, -w)), 0x40548c, .35); a.metal(X(a, q(d * .24, w * 2.6), q(d * .31, w * 2.4), q(d * .31, -w * 2.4), q(d * .24, -w * 2.6)), w=5); a.metal(X(a, q(d * .04, w * .6), q(d * .24, w * .6), q(d * .24, -w * .6), q(d * .04, -w * .6)), [(0, 0xb06a48), (1, 0x5a2c24)], w=5); a.metal(a.circ(*q(d * .02, 0), w * .95), w=4)
    def quest(a): sword(a, 16, 110, 110, 16); sword(a, 112, 110, 18, 16); a.gem(64, 64, 9, 0xff5a4a)
    def party(a):
        for x, y, k, m in ((38, 58, .78, SILVER), (90, 58, .78, SILVER), (64, 60, 1.05, GOLD)): a.metal(X(a, (x - 34 * k, y + 54 * k), (x - 32 * k, y + 22 * k, x, y + 20 * k), (x + 32 * k, y + 22 * k, x + 34 * k, y + 54 * k)), m, w=8); a.metal(a.circ(x, y - 6 * k, 22 * k), m, w=8)
        a.fill(a.path([(42, 52), (46, 26, 66, 26), (86, 28, 86, 54), (76, 42), (66, 48), (56, 42)]), 0xb8562a)
    def summon(a): a.metal(X(a, (22, 112), (34, 92), (94, 92), (106, 112)), w=8); a.metal(a.circ(64, 54, 45), w=8); a.c.drawCircle(64, 54, 37, skia.Paint(AntiAlias=True, Shader=skia.GradientShader.MakeRadial(skia.Point(52, 40), 56, [col(0xffffff), col(0xc08aff), col(0x3a1a92)], [0, .4, 1]))); a.fill(a.poly(64, 56, 25, 4, 0, .26), W); a.fill(a.poly(78, 34, 10, 4, 0, .26), W)
    def snd(on):
        def f(a): p = X(a, (18, 48), (38, 48), (66, 22), (66, 106), (38, 80), (18, 80)); a.metal(p, w=9); [a.stroke(a.path(q, False), 9, 0xfff0c8) for q in (([(82, 48), (94, 64, 82, 80)], [(94, 34), (118, 64, 94, 94)]) if on else ([(82, 48), (110, 80)], [(110, 48), (82, 80)]))]
        return f
    def book(a): a.metal(X(a, (64, 34), (40, 18, 14, 26), (14, 98), (42, 90, 64, 106), (86, 90, 114, 98), (114, 26), (88, 18, 64, 34)), [(0, 0xfffaf0), (1, 0xd8c49a)], w=9); a.stroke(a.path([(64, 34), (64, 104)], False), 5, 0x8a5a34); [a.stroke(a.path([(64 + s * 12, y), (64 + s * 26, y - 6, 64 + s * 40, y - 3)], False), 3.5, 0xa88a5c) for s in (-1, 1) for y in (50, 64, 78)]
    def gear(a): p = a.path([(64 + math.sin((i + o) * math.pi / 4) * r, 64 - math.cos((i + o) * math.pi / 4) * r) for i in range(8) for o, r in ((-.24, 40), (-.17, 53), (.17, 53), (.24, 40))]); a.metal(p, w=8); a.fill(a.circ(64, 64, 19), 0x1a2150); a.stroke(a.circ(64, 64, 19), 4, 0x7a4c1c)
    def lock(a): a.stroke(a.path([(42, 62), (40, 20, 64, 20), (88, 20, 86, 62)], False), 18, 0x1a1030); a.stroke(a.path([(42, 62), (40, 20, 64, 20), (88, 20, 86, 62)], False), 11, 0xc9d6f2); a.metal(rr(28, 56, 100, 112, 10), w=8); a.fill(a.circ(64, 78, 8), 0x3a2050); a.fill(X(a, (60, 80), (68, 80), (71, 100), (57, 100)), 0x3a2050)
    def pause(a): [a.metal(rr(x, 24, x + 26, 104, 6), w=9) for x in (30, 72)]
    def back(a): a.metal(X(a, (18, 64), (64, 20), (64, 46), (110, 46), (110, 82), (64, 82), (64, 108)), w=9)
    def film(a): a.metal(rr(14, 28, 114, 100, 10), w=9); a.fill(rr(26, 42, 102, 86, 5), 0x1a2150); a.fill(X(a, (54, 48), (82, 64), (54, 80)), W); [a.fill(rr(x, y, x + 8, y + 6, 2), 0x3a2050) for x in range(22, 104, 14) for y in (33, 90)]
    def scale(a):  # 竜鱗
        p = X(a, (64, 10), (108, 26, 104, 62), (100, 96, 64, 120), (28, 96, 24, 62), (20, 26, 64, 10)); a.metal(p, w=9); q = X(a, (64, 22), (98, 34, 94, 62), (90, 90, 64, 106), (38, 90, 34, 62), (30, 34, 64, 22)); a.grad(q, [(0, 0xb8fff0), (.45, 0x22b8a8), (1, 0x0c4a6a)]); a.fill(X(a, (64, 22), (98, 34, 94, 62), (90, 90, 64, 106)), 0x063a5a, .32); a.stroke(a.path([(64, 26), (64, 104)], False), 3, W, .55)
        [a.stroke(a.path([(64 - 26 + k * 4, 52 + k * 17), (64, 66 + k * 17, 64 + 26 - k * 4, 52 + k * 17)], False), 3, W, .4) for k in range(3)]; a.fill(a.circ(50, 42, 6), W, .8)
    def lamp(a):  # 輝石
        a.fill(a.circ(64, 64, 50), 0xffe27a, .45, 9); a.metal(a.poly(64, 64, 58, 8, 0, .52), w=8); q = a.poly(64, 64, 33, 6); a.stroke(q, 5, 0x7a4c1c); a.grad(q, [(0, 0xffffff), (.45, 0xffd0f0), (1, 0xe0509a)]); a.fill(X(a, (64, 31), (92, 48), (64, 64)), W, .5); a.fill(X(a, (64, 64), (92, 80), (64, 97)), 0x8a1a5a, .28); a.fill(X(a, (36, 48), (64, 64), (36, 80)), W, .35); a.fill(a.poly(50, 46, 9, 4, 0, .25), W)
    def tower(a):
        a.metal(X(a, (30, 114), (40, 46), (88, 46), (98, 114)), SILVER, w=9); a.metal(X(a, (32, 50), (32, 28), (44, 28), (44, 36), (58, 36), (58, 28), (70, 28), (70, 36), (84, 36), (84, 28), (96, 28), (96, 50)), w=8); a.fill(X(a, (54, 114), (54, 94), (64, 80, 74, 94), (74, 114)), 0x2a1a50); [a.fill(rr(x, y, x + 9, y + 15, 4), 0xffc84a) for x, y in ((50, 58), (69, 58))]; a.stroke(a.path([(64, 30), (64, 8)], False), 5, 0x1a1030); a.fill(X(a, (64, 6), (92, 12), (64, 22)), 0xe8404f)
    def mission(a):
        a.metal(rr(22, 18, 106, 116, 9), [(0, 0xb87048), (1, 0x6a3424)], w=9); a.metal(rr(31, 28, 97, 107, 4), [(0, 0xfffaf0), (1, 0xe0cda4)], w=0); a.metal(rr(44, 9, 84, 30, 7), w=6)
        for k, y in enumerate((46, 67, 88)): a.stroke(a.path([(58, y), (88, y)], False), 5, 0x9a7a50); a.stroke(a.path([(39, y - 1), (44, y + 5), (52, y - 7)], False), 5, 0x2fa858 if k < 2 else 0xc8b48c)
    def charm(a):  # 護符
        a.stroke(a.path([(64, 34), (44, 10, 64, 8), (84, 10, 64, 34)], False), 11, 0x1a1030); a.stroke(a.path([(64, 34), (44, 10, 64, 8), (84, 10, 64, 34)], False), 6, 0xe8404f); a.metal(X(a, (64, 26), (104, 48), (104, 92), (64, 118), (24, 92), (24, 48)), w=9); q = X(a, (64, 38), (93, 54), (93, 86), (64, 105), (35, 86), (35, 54)); a.grad(q, [(0, 0x5a6ae0), (1, 0x231a6a)]); a.stroke(q, 3, 0x7a4c1c, .8); sym(a, a.poly(64, 71, 27, 4, 0, .34)); a.fill(a.circ(64, 71, 6), 0x5ad0ff)
    def shield(a):  # 防具
        p = X(a, (64, 8), (86, 24, 110, 24), (112, 84, 64, 120), (16, 84, 18, 24), (42, 24, 64, 8)); a.metal(p, w=9); q = X(a, (64, 23), (82, 35, 98, 36), (98, 78, 64, 104), (30, 78, 30, 36), (46, 35, 64, 23)); a.grad(q, [(0, 0x8ab8ff), (.5, 0x3a6ad8), (1, 0x1c2f86)]); a.fill(X(a, (64, 23), (82, 35, 98, 36), (98, 78, 64, 104)), 0x101a5a, .35); a.metal(X(a, (58, 34), (70, 34), (70, 54), (86, 54), (86, 66), (70, 66), (70, 92), (64, 97), (58, 92), (58, 66), (42, 66), (42, 54), (58, 54)), w=4); a.gem(64, 60, 9, 0xff5a4a)
    def hunt(a):  # 強敵
        for m in (1, -1): a.metal(X(a, (64 + 20 * m, 46), (64 + 54 * m, 44, 64 + 50 * m, 8), (64 + 34 * m, 24, 64 + 8 * m, 30)), [(0, 0xffe9c0), (1, 0xa8703a)], w=8)
        a.metal(X(a, (64, 24), (106, 26, 102, 66), (100, 82, 84, 90), (82, 116), (46, 116), (44, 90), (28, 82, 26, 66), (22, 26, 64, 24)), [(0, 0xff7a6a), (.5, 0xc8283c), (1, 0x6a1030)], w=9)
        for m in (1, -1): a.fill(X(a, (64 + 8 * m, 70), (64 + 32 * m, 52), (64 + 28 * m, 74, 64 + 12 * m, 76)), 0x22081a); a.fill(a.circ(64 + 20 * m, 66, 5), 0xffe05a)
        a.fill(X(a, (64, 78), (70, 88), (58, 88)), 0x22081a); [a.fill(X(a, (x - 4, 98), (x + 4, 98), (x, 114)), W) for x in (52, 60, 68, 76)]
    def gift(a):  # 贈りもの
        b = X(a, (20, 56), (108, 56), (102, 114), (26, 114)); a.metal(b, w=8); q = X(a, (29, 62), (99, 62), (94, 106), (34, 106)); a.grad(q, [(0, 0xff7a8a), (1, 0xb01f48)]); a.fill(X(a, (55, 62), (73, 62), (72, 106), (56, 106)), 0xffe08a)
        l = X(a, (12, 38), (116, 38), (116, 62), (12, 62)); a.metal(l, w=8); q = X(a, (19, 44), (109, 44), (109, 56), (19, 56)); a.grad(q, [(0, 0xff9aa6), (1, 0xd03058)]); a.fill(X(a, (54, 44), (74, 44), (74, 56), (54, 56)), 0xffe08a)
        for m in (1, -1): p = a.path([(64, 38), (64 + 10 * m, 6, 64 + 40 * m, 8), (64 + 54 * m, 24, 64, 38)]); a.metal(p, w=7)
    def tama(a):  # 福玉（お正月のイベントで集めるもの）
        a.metal(a.circ(64, 68, 50), w=8); a.c.drawCircle(64, 68, 42, skia.Paint(AntiAlias=True, Shader=skia.GradientShader.MakeRadial(skia.Point(50, 48), 70, [col(0xffb0a0), col(0xe8344a), col(0x8a1030)], [0, .42, 1])))
        for i in range(5): t = i * math.tau / 5; a.fill(a.circ(64 + math.sin(t) * 15, 70 - math.cos(t) * 15, 12.5), W)
        a.fill(a.circ(64, 70, 8), 0xffc23a); a.fill(X(a, (32, 58), (38, 34, 62, 33), (44, 42, 42, 60)), W, .6)
        for m in (1, -1): a.metal(X(a, (64, 26), (64 + 12 * m, 0, 64 + 36 * m, 6), (64 + 44 * m, 24, 64, 26)), [(0, 0xffe9a0), (1, 0xd08a28)], w=6)
    def snowlamp(a):  # 雪灯り（雪灯りの祭典で集めるもの）。雪玉のほこらに、結晶の形の灯
        a.metal(X(a, (64, 8), (104, 14, 118, 52, 116, 84), (114, 112, 92, 120, 64, 120), (36, 120, 14, 112, 12, 84), (10, 52, 24, 14, 64, 8)), [(0, 0xf4fbff), (.55, 0x9cc8f4), (1, 0x5a7ed0)], w=8)
        a.c.drawCircle(64, 68, 38, skia.Paint(AntiAlias=True, Shader=skia.GradientShader.MakeRadial(skia.Point(64, 70), 40, [col(0xfffbe0), col(0xffd05a), col(0xe8742a)], [0, .5, 1])))
        for i in range(6):
            t = i * math.tau / 6; s, c = math.sin(t), -math.cos(t); a.stroke(a.path([(64, 68), (64 + s * 30, 68 + c * 30)], False), 6.5, W)
            for d in (-.75, .75): a.stroke(a.path([(64 + s * 17, 68 + c * 17), (64 + s * 17 + math.sin(t + d) * 11, 68 + c * 17 - math.cos(t + d) * 11)], False), 4.5, W)
        a.fill(X(a, (28, 46), (32, 26, 46, 20), (42, 30, 38, 48)), W, .7)
    def fukumame(a):  # 福豆（鬼灯りの節分祭で集めるもの）。木の升に、光る豆
        a.c.drawCircle(64, 44, 46, skia.Paint(AntiAlias=True, Shader=skia.GradientShader.MakeRadial(skia.Point(64, 44), 46, [col(0xfff0a0, .9), col(0xffc040, 0.)])))
        for x, y in ((40, 52), (64, 48), (88, 52), (50, 34), (78, 34), (64, 20)): a.metal(a.circ(x, y, 15), [(0, 0xfff6c0), (.5, 0xffc840), (1, 0xd88018)], w=6); a.fill(a.circ(x - 5, y - 5, 4), W, .8)
        a.metal(a.path([(12, 54), (116, 54), (106, 118), (22, 118)]), [(0, 0xf6d8a0), (.5, 0xdca864), (1, 0xa87038)], w=8); a.stroke(a.path([(14, 62), (114, 62)], False), 5, 0x8a5428); a.fill(a.circ(64, 90, 17), 0xd8402e)
        for i in range(5): t = i * math.tau / 5; a.fill(a.circ(64 + math.sin(t) * 8, 90 - math.cos(t) * 8, 5.5), W)
        a.fill(a.circ(64, 90, 4), 0xffc23a)
    def hchoco(a):  # ハートチョコ（チョコと花のカーニバルで集めるもの）。いちごのチョコがかかって、小さな花がのる
        a.c.drawCircle(64, 62, 62, skia.Paint(AntiAlias=True, Shader=skia.GradientShader.MakeRadial(skia.Point(64, 62), 62, [col(0xffd0e0, .8), col(0xff80a8, 0.)])))
        a.metal(X(a, (64, 116), (8, 80, 10, 46), (14, 14, 42, 14), (60, 16, 64, 32), (68, 16, 86, 14), (114, 14, 118, 46), (120, 80, 64, 116)), [(0, 0xc88850), (.5, 0x8a4c2c), (1, 0x502414)], w=8)
        a.grad(X(a, (18, 60), (10, 24, 42, 22), (60, 24, 64, 42), (68, 24, 86, 22), (118, 24, 110, 60), (104, 74, 98, 62), (90, 52, 84, 70), (76, 86, 68, 70), (60, 56, 52, 68), (42, 78, 36, 64), (26, 54, 18, 60)), [(0, 0xffc4d8), (.6, 0xff7ba4), (1, 0xe04a7c)]); a.fill(X(a, (26, 44), (28, 30, 42, 29), (36, 36, 34, 48)), W, .85)
        for i in range(5): t = i * math.tau / 5; a.fill(a.circ(84 + math.sin(t) * 10, 50 - math.cos(t) * 10, 7.5), W)
        a.fill(a.circ(84, 50, 6), 0xffc83a)
    def heart(a): p = X(a, (64, 112), (10, 78, 14, 44), (18, 14, 44, 16), (60, 18, 64, 34), (68, 18, 84, 16), (110, 14, 114, 44), (118, 78, 64, 112)); a.metal(p, w=9); q = X(a, (64, 98), (22, 72, 25, 46), (28, 26, 44, 27), (58, 28, 64, 48), (70, 28, 84, 27), (100, 26, 103, 46), (106, 72, 64, 98)); a.grad(q, [(0, 0xffb0c8), (.5, 0xf04a78), (1, 0xa01a4a)]); a.fill(a.path([(34, 46), (36, 34, 48, 35), (44, 42, 38, 54)]), W, .8)
    def star(on): return lambda a: (a.metal(a.poly(64, 70, 58, 5, 0, .5), GOLD if on else [(0, 0x59648c), (1, 0x343c62)], w=10), a.fill(a.path([(64, 12), (78, 50), (64, 70), (50, 50)]), W, .55 if on else .08), on and a.fill(a.poly(64, 70, 34, 5, 0, .5), 0xffffff, .25))
    def weapon(k):
        def f(a):
            c = a.c
            if k == 0: sword(a, 18, 110, 112, 16, 10)
            elif k == 1: a.metal(a.path([(24, 112), (88, 24), (96, 30), (34, 118)]), BRONZE, w=6); a.metal(X(a, (64, 20), (80, 4, 108, 12), (124, 38, 112, 66), (98, 56, 92, 44), (84, 40), (72, 32)), SILVER, w=8); a.gem(82, 36, 7, 0xff5a4a)
            elif k == 2: sword(a, 14, 96, 86, 24, 8); sword(a, 44, 116, 116, 44, 8)
            elif k == 3: a.metal(a.path([(14, 108), (84, 36), (92, 44), (22, 116)]), BRONZE, w=6); a.metal(X(a, (116, 10), (112, 46, 90, 54), (74, 38), (82, 16, 116, 10)), SILVER, w=8); a.metal(X(a, (64, 40), (88, 64), (80, 72), (56, 48)), w=5)
            elif k == 4: a.stroke(a.path([(28, 14), (118, 26, 112, 112)], False), 17, 0x1a1030); a.stroke(a.path([(28, 14), (118, 26, 112, 112)], False), 10, 0xe0a044); a.stroke(a.path([(28, 14), (112, 112)], False), 3, 0xf4f0ff); sword(a, 24, 108, 104, 28, 4)
            else: a.metal(a.path([(20, 112), (76, 44), (86, 52), (30, 120)]), BRONZE, w=6); a.stroke(a.circ(88, 38, 26), 14, 0x1a1030); a.rim(a.circ(88, 38, 26), 8); a.gem(88, 38, 13, 0x5ab8ff)
        return f
    def bag(a):  # 持ち物の袋
        a.stroke(a.path([(46, 34), (44, 8, 64, 8), (84, 8, 82, 34)], False), 13, 0x1a1030); a.stroke(a.path([(46, 34), (44, 8, 64, 8), (84, 8, 82, 34)], False), 7, 0xd8a04a)
        a.metal(X(a, (30, 44), (40, 26, 64, 26), (88, 26, 98, 44), (118, 84, 104, 108), (92, 120, 64, 120), (36, 120, 24, 108), (10, 84, 30, 44)), [(0, 0xd89058), (.5, 0xa85a34), (1, 0x6a3020)], w=9)
        a.metal(X(a, (28, 46), (38, 24, 64, 24), (90, 24, 100, 46), (100, 78, 64, 84), (28, 78, 28, 46)), [(0, 0xf0b070), (1, 0xb0683c)], w=7); a.gem(64, 76, 11, 0x5ab8ff); a.fill(X(a, (38, 48), (44, 34, 62, 32), (48, 38, 46, 52)), W, .4)
    def trip(a):  # 探索隊の羅針盤
        a.metal(rr(55, 4, 73, 22, 6), w=7); a.metal(a.circ(64, 68, 52), w=9); q = a.circ(64, 68, 40); a.grad(q, [(0, 0xfffaf0), (1, 0xd8c49a)]); a.stroke(q, 3, 0x7a4c1c, .8)
        for k in range(8): t = k * math.pi / 4; a.stroke(a.path([(64 + math.sin(t) * 31, 68 - math.cos(t) * 31), (64 + math.sin(t) * 36, 68 - math.cos(t) * 36)], False), 5 if k % 2 == 0 else 3, 0x8a5a34)
        a.metal(X(a, (86, 42), (72, 75), (57, 61)), [(0, 0xff7a6a), (1, 0xb81830)], w=6); a.metal(X(a, (42, 94), (56, 61), (71, 75)), [(0, 0x7ab8ff), (1, 0x2450b0)], w=6); a.gem(64, 68, 6, 0xffd45a)
    def rush(a):  # ボス連戦。燃える三つの山形
        a.metal(X(a, (64, 4), (92, 34, 82, 52), (98, 46, 98, 36), (122, 74, 106, 100), (92, 122, 64, 122), (36, 122, 22, 100), (6, 74, 30, 36), (30, 48, 46, 52), (36, 30, 64, 4)), [(0, 0xffc04a), (.5, 0xf0602a), (1, 0xa01838)], w=9)
        for k, y in enumerate((52, 72, 92)): a.metal(X(a, (64, y - 14), (92, y + 6), (92, y + 18), (64, y - 1), (36, y + 18), (36, y + 6)), w=6)
    for n, f in dict(trip=trip, rush=rush, bag=bag, shield=shield, hunt=hunt, gift=gift, tama=tama, snowlamp=snowlamp, fukumame=fukumame, hchoco=hchoco, charm=charm, heart=heart, scale=scale, light=lamp, tower=tower, mission=mission, coin=coin, gem=gemi, mana=mana, home=home, quest=quest, party=party, summon=summon, sound1=snd(1), sound0=snd(0), book=book, gear=gear, lock=lock, pause=pause, back=back, film=film, star1=star(1), star0=star(0), **{f'weapon{k}': weapon(k) for k in range(6)}).items(): a = A(128, 128); f(a); a.save(n)

# ---------- 魔法陣・光・羽 ----------
def magic():
    a = A(640, 640); c = 320; S = lambda p, w, al=1: a.stroke(p, w, 0xffffff, al)
    for r, w in ((306, 5), (292, 2), (236, 4), (226, 1.6), (128, 4), (118, 1.6)): S(a.circ(c, c, r), w)
    for k in range(2): S(a.poly(c, c, 232, 4, k * math.pi / 4), 3)
    S(a.poly(c, c, 126, 5, 0, .382), 3); r = np.random.RandomState(8)
    for i in range(32):
        t = i * math.pi / 16; a.c.save(); a.c.translate(c + math.sin(t) * 264, c - math.cos(t) * 264); a.c.rotate(math.degrees(t)); P = [(r.randint(-1, 2) * 8, y) for y in (-14, -5, 5, 14)]; S(a.path(P, False), 3.4); S(a.path([(-9, r.randint(-1, 2) * 9), (9, r.randint(-1, 2) * 9)], False), 3.4); a.c.restore()
    for i in range(8): t = i * math.pi / 4; x, y = c + math.sin(t) * 178, c - math.cos(t) * 178; a.fill(a.circ(x, y, 22), 0x000000, 0); S(a.circ(x, y, 22), 3); a.fill(a.poly(x, y, 14, 4, t, .4), 0xffffff)
    a.save('magic')
    a = A(640, 640)
    for i in range(18): t = i * math.pi / 9; w = .055 if i % 2 else .11; a.c.drawPath(a.path([(320, 320), (320 + 330 * math.sin(t - w), 320 - 330 * math.cos(t - w)), (320 + 330 * math.sin(t + w), 320 - 330 * math.cos(t + w))]), skia.Paint(AntiAlias=True, Shader=skia.GradientShader.MakeRadial(skia.Point(320, 320), 318, [col(0xffffff, .9), col(0xffffff, .35), col(0xffffff, 0)], [0, .45, 1])))
    a.save('rays')
    a = A(64, 64); a.fill(a.poly(32, 32, 30, 4, 0, .16), 0xffffff); a.fill(a.circ(32, 32, 9), 0xffffff, .8, 5); a.save('twinkle')

# ---------- 章の風景 ----------
SKY = [((0x5fc4e8, 0xc8f2e0, 0xfff4c8), 0x3f9a58), ((0x2a0c18, 0x8a2a1c, 0xff9a3a), 0x3a1c20), ((0x2c5cb8, 0x8cc8f4, 0xf0fbff), 0xd8ecfc), ((0x4a9ae8, 0xa8dcff, 0xfff0d0), 0xf4ead4), ((0x140c30, 0x4a2a78, 0xb05aa8), 0x2a2044), ((0x2a1668, 0x9a5ac8, 0xffb0c8), 0xc8b0ec), ((0x2f8fdc, 0x9adcf6, 0xfff2d4), 0xe8d8b8), ((0x122a3c, 0x2f6472, 0x9ad8c8), 0x24485a), ((0x0f6cb8, 0x3cc0d8, 0xb8f8e4), 0xe8dcc0), ((0x101c58, 0x34509c, 0xa8c4f4), 0xe8ecf8), ((0x140c2c, 0x4a2c64, 0xd8a0c8), 0x5a3a4c), ((0x060a30, 0x1c3a8c, 0x7ac0f0), 0x7c8ec4), ((0x7cc8f4, 0xf4d8f0, 0xffe4e4), 0xffc4d4)]
def landscape(p, k, r, horizon=.72):
    """章ごとの遠景。p=Pen。sky→遠い山→建物→手前。"""
    asp = p.h / p.w; (a, b, c), g = SKY[k]; p.grad([(0, a), (.55, b), (horizon + .06, c), (1, c)]); cy = lambda x, y, s, col_, al: [p.oval(x + dx * s * asp, y + dy * s, w * s * asp, h * s, col_, al, .012) for dx, dy, w, h in ((-.5, .03, .34, .10), (0, -.05, .42, .20), (.45, .02, .36, .12), (0, .06, .9, .08))]
    def ridge(y, amp, c_, n=14, sharp=0, seed=0):
        q = np.random.RandomState(seed + k * 10); xs = np.linspace(-.05, 1.05, n); ys = [y - amp * q.rand() * (1 if i % 2 else .35) for i in range(n)]; p.poly([(-.1, 1.1)] + ([(x, v) for x, v in zip(xs, ys)] if sharp else [(xs[0], ys[0])] + [((xs[i] + xs[i - 1]) / 2, ys[i - 1] if i % 2 else ys[i], xs[i], ys[i]) for i in range(1, n)]) + [(1.1, 1.1)], c_); return list(zip(xs, ys))
    def tower(x, y, w, h, c_, roof, lit=None):
        w *= asp; p.poly([(x - w, y), (x - w * .86, y - h), (x + w * .86, y - h), (x + w, y)], c_); p.poly([(x + w * .1, y), (x + w * .1, y - h), (x + w * .86, y - h), (x + w, y)], dark(c_, .7), .6); p.poly([(x - w * 1.25, y - h), (x, y - h - w * 3.4 / asp), (x + w * 1.25, y - h)], roof); p.poly([(x, y - h), (x, y - h - w * 3.4 / asp), (x + w * 1.25, y - h)], dark(roof, .6), .6)
        if lit: [p.oval(x - w * .1, y - h * t, w * .22, w * .4 / asp, lit) for t in (.3, .62, .85)]
    if k == 0:
        [p.poly([(x, -.1), (x + .10, -.1), (x + .02 - .12, 1), (x - .22, 1)], 0xfffbe0, .20, .02) for x in (.45, .62, .82)]; cy(.2, .2, .5, 0xffffff, .8); cy(.75, .14, .4, 0xffffff, .7); ridge(.62, .20, 0x8ed0b4, seed=1); ridge(.72, .16, 0x63b586, seed=2)
        for x, s in [(.03, 1.2), (.14, .9), (.24, .7), (.72, .75), (.84, 1.0), (.97, 1.25), (.40, .5), (.58, .55)]:
            w = .16 * s * asp; p.poly([(x - w * .14, .95), (x - w * .1, .6), (x + w * .1, .6), (x + w * .14, .95)], 0x6a4a34); [p.oval(x + dx * w, .62 - dy * .3 * s, w * q, .17 * s * q, c_) for dx, dy, q, c_ in ((0, 0, 1.2, 0x2f7f48), (-.6, .3, .8, 0x3f9a50), (.55, .35, .8, 0x378e4c), (0, .75, .9, 0x55b058), (-.2, .95, .5, 0x84d068))]
        ridge(.93, .05, 0x4fa84e, seed=3); [p.oval(r.rand(), .92 + .08 * r.rand(), .003, .012, [0xffffff, 0xffc4d8, 0xfff08a][i % 3], .9) for i in range(40)]
    elif k == 1:
        p.oval(.5, .74, .4, .3, 0xffb04a, .7, .08); ridge(.62, .34, 0x6a2a24, 16, 1, 1); ridge(.76, .30, 0x481c20, 18, 1, 2); [p.line([(x, .5), (x + .012, .66), (x - .006, .8), (x + .01, 1)], c2, w) for x in (.2, .47, .74) for c2, w in ((0xff5a1a, .05), (0xffe08a, .018))]
        [p.poly([(x - w, -.05), (x, h), (x + w, -.05)], 0x2a1018) for x, w, h in ((.06, .04, .5), (.17, .025, .3), (.33, .02, .24), (.62, .025, .3), (.82, .03, .36), (.94, .045, .52))]; [(p.rect(x, .5, x + .012, .95, 0x7a4a2c), p.rect(x + .16, .5, x + .172, .95, 0x7a4a2c), p.rect(x - .012, .46, x + .184, .53, 0x9a6238)) for x in (.33, .55)]; ridge(.95, .06, 0x2a1216, seed=4); [p.oval(r.rand(), r.rand(), .0016 + .002 * r.rand(), .012, 0xffc45a, .9) for _ in range(50)]
    elif k == 2:
        [p.poly([(x, .02), (x + .16, .0), (x + .10, .34), (x - .03, .36)], c2, .28, .05) for x, c2 in ((.1, 0x9affd8), (.36, 0xa8c8ff), (.66, 0xc8a8ff))]; q = ridge(.68, .44, 0xa8cdf0, 12, 1, 1); [p.poly([(x - .025, y + .1), (x, y), (x + .025, y + .1), (x + .008, y + .07), (x - .008, y + .12)], 0xffffff) for x, y in q[1::2]]
        for x, h in ((.5, .44), (.43, .30), (.57, .30), (.37, .22), (.63, .22)): tower(x, .84, .10, h, 0xc4e2fa, 0x4f8ce0, 0xeaffff)
        p.poly([(.33, .84), (.35, .66), (.65, .66), (.67, .84)], 0xd8eefc); [p.rect(.36 + i * .034, .68, .372 + i * .034, .84, 0x8fb8e4) for i in range(9)]; ridge(.88, .08, 0xeef8ff, seed=3); [p.poly([(x - .012, 1), (x + d * .02, y), (x + .016, 1)], c2) for x, y, d, c2 in ((.05, .4, 1, 0x7fd0fa), (.09, .58, -1, 0xa8e6ff), (.92, .42, -1, 0x7fd0fa), (.96, .3, 1, 0x9adcff), (.87, .66, 1, 0xb8ecff))]; [p.oval(r.rand(), r.rand(), .0018, .012, 0xffffff, .9) for _ in range(60)]
    elif k == 3:
        [cy(x, y, s, 0xffffff, .9) for x, y, s in ((.12, .3, .7), (.88, .22, .8), (.32, .5, .5), (.7, .54, .6))]
        tower(.5, .98, .22, .66, 0xfaf4e6, 0xe0b04a, 0x6fb4ee); [tower(x, .98, .12, h, 0xf0e6d0, 0x4f86d0, 0x6fb4ee) for x, h in ((.38, .46), (.62, .46), (.28, .32), (.72, .32))]; p.poly([(.22, 1), (.24, .74), (.76, .74), (.78, 1)], 0xf4ecd8); [p.poly([(.27 + i * .046, 1), (.27 + i * .046, .86), (.283 + i * .046, .78, .296 + i * .046, .86), (.296 + i * .046, 1)], 0x8aa8cc) for i in range(10)]; [cy(x, .98, s, 0xffffff, .95) for x, s in ((.04, 1.0), (.2, .8), (.8, .8), (.97, 1.0))]
    elif k == 4:
        p.oval(.72, .30, .19 * asp, .19, 0xffe8f4); p.oval(.72, .30, .3 * asp, .3, 0xe8a0e8, .4, .06); p.oval(.70, .27, .03 * asp, .03, 0xe0b8d8, .7); ridge(.72, .26, 0x3a2460, 14, 1, 1)
        for x, w, h in ((.42, .16, .56), (.34, .10, .40), (.50, .11, .44), (.27, .09, .28), (.57, .09, .30), (.63, .07, .18)): tower(x, .92, w, h, 0x2c2048, 0x1a1230, 0xff8ad8)
        p.poly([(.2, 1), (.22, .72), (.66, .72), (.68, 1)], 0x241a3e); [p.rect(.225 + i * .04, .67, .245 + i * .04, .73, 0x241a3e) for i in range(11)]; [p.poly([(x - .012, y), (x - .004, y - .035), (x, y - .01), (x + .004, y - .035), (x + .012, y), (x, y + .02)], 0x140c24) for x, y in ((.60, .2), (.64, .28), (.56, .33), (.80, .16), (.84, .36))]; ridge(.95, .12, 0x120c22, 22, 1, 5)
    elif k == 6:                                                                            # 港町ポルカ: 海、白い家なみ、灯台、帆船
        [cy(x, y, s, 0xffffff, .85) for x, y, s in ((.16, .20, .6), (.70, .14, .5), (.94, .34, .5))]; p.poly([(-.1, .60), (1.1, .60), (1.1, 1.1), (-.1, 1.1)], 0x2f9cc8); p.poly([(-.1, .78), (1.1, .78), (1.1, 1.1), (-.1, 1.1)], 0x38b8c8); [p.line([(x, y), (x + .05, y)], 0xe0fbff, .006, .7) for x, y in zip(r.rand(34), .62 + .34 * r.rand(34))]
        for x, y, s in ((.36, .70, 1.), (.62, .64, .55), (.50, .62, .4)): w = .13 * s * asp; p.line([(x, y), (x, y - .30 * s)], 0x6a4630, .010 * s); [p.poly([(x + .004, y - .30 * s * a), (x + w * e, y - .30 * s * b_ - .02 * s), (x + .004, y - .30 * s * b_)], 0xfffaf0) for a, b_, e in ((1., .56, .8), (.52, .12, 1.))]; p.poly([(x - w, y - .02 * s), (x + w, y - .02 * s), (x + w * .7, y + .06 * s), (x - w * .7, y + .06 * s)], 0x9a5a38)
        p.poly([(.70, 1.1), (.72, .66), (.80, .58), (.90, .60), (1.1, .52), (1.1, 1.1)], 0x8a7a68); tower(.86, .62, .085, .40, 0xffffff, 0xd84a3a); [p.poly([(.86 - .0425 * asp * q0, .62 - y0), (.86 + .0425 * asp * q0, .62 - y0), (.86 + .0425 * asp * q0, .56 - y0), (.86 - .0425 * asp * q0, .56 - y0)], 0xd84a3a) for y0, q0 in ((.06, 1.9), (.20, 1.8))]; p.oval(.86, .20, .035 * asp, .035, 0xfff0a0); p.poly([(.86, .19), (.30, .02), (.30, .16)], 0xfff6c0, .35, .02)
        for i, (x, w, h, c2) in enumerate(((.02, .20, .40, 0xf0645a), (.12, .15, .30, 0xf0a040), (.20, .13, .22, 0xe8584a), (.76, .11, .16, 0xf0a040), (.94, .16, .26, 0xe8584a), (.27, .10, .14, 0x4a90c8))): q = w * asp / 2; p.rect(x - q, 1 - h, x + q, 1.1, 0xfffaf0); p.rect(x + q * .5, 1 - h, x + q, 1.1, 0xd8d0dc, .8); p.poly([(x - q * 1.2, 1 - h), (x - q * .7, 1 - h - .10), (x + q * .7, 1 - h - .10), (x + q * 1.2, 1 - h)], c2); [p.rect(x + q * dx - q * .16, 1 - h + dy, x + q * dx + q * .16, 1 - h + dy + .07, 0x3a6a9a) for dx in (-.45, .15) for dy in (.05, .18)]
        [p.line([(x, y), (x + .012, y - .02), (x + .02, y), (x + .028, y - .02), (x + .04, y)], 0xffffff, .008) for x, y in ((.44, .28), (.52, .36), (.60, .22), (.40, .42))]
    elif k == 7:                                                                            # 船の墓場: 霧、かたむいた船の影、青い灯
        p.oval(.30, .26, .13 * asp, .13, 0xd8fff0, .9, .01); p.oval(.30, .26, .19 * asp, .19, 0xa8f0dc, .35, .05); [p.oval(x, y, w, .035, 0xb8e0dc, .30, .04) for x, y, w in ((.2, .36, .4), (.75, .22, .4), (.5, .50, .5))]
        def ship(x, y, s, a, c2):
            q = lambda u, v: (x + (u * math.cos(a) - v * math.sin(a)) * s * asp, y + (u * math.sin(a) + v * math.cos(a)) * s); p.poly([q(-.34, -.02), q(-.38, -.12), (q(-.2, -.02))] + [q(.22, -.02), q(.42, -.14), q(.30, .16), q(-.26, .16)], c2)
            for u, h in ((-.14, .50), (.10, .60), (.26, .36)): p.line([q(u, 0), q(u, -h)], c2, .012 * s); p.line([q(u - .12, -h * .72), q(u + .12, -h * .76)], c2, .010 * s); p.poly([q(u - .11, -h * .71), q(u + .11, -h * .75), q(u + .07, -h * .42), q(u + .02, -h * .56), q(u - .03, -h * .36), q(u - .08, -h * .50)], light(c2, .25), .75)
            [p.oval(*q(u, .06), .010 * s * asp, .014 * s, 0x8affe4) for u in (-.18, -.04, .10, .22)]
        ship(.14, .66, .55, .16, 0x3a6874); ship(.80, .60, .50, -.22, 0x3a6874); p.poly([(-.1, .72), (1.1, .72), (1.1, 1.1), (-.1, 1.1)], 0x2f5a68, .8, .02); ship(.54, .78, 1.05, -.13, 0x163040); [p.oval(x, y, w, .03, 0xa8dcd4, .32, .035) for x, y, w in ((.15, .80, .4), (.70, .86, .45), (.40, .94, .5))]
        [p.poly([(x - w, 1.1), (x - w * .3, 1 - h), (x, 1 - h * .8), (x + w * .4, 1 - h * 1.05), (x + w, 1.1)], 0x0e2230) for x, w, h in ((.04, .07, .34), (.93, .09, .42), (.30, .05, .14))]; [p.oval(r.rand(), .3 + .65 * r.rand(), .003, .009, 0x9affea, .85) for _ in range(26)]
    elif k == 12:                                                                           # お菓子の町ショコラ: 綿あめの雲、ケーキのお城、うずまきキャンディー
        [cy(x, y, s, c2, .85) for x, y, s, c2 in ((.14, .30, .7, 0xffd0e4), (.82, .27, .7, 0xffffff), (.94, .46, .5, 0xffe0ee))]; ridge(.66, .16, 0xf8c4dc, seed=1); ridge(.74, .12, 0xc4ecd8, seed=2)
        for y, w, h, c2 in ((.98, .40, .22, 0xf6d8b0), (.76, .30, .18, 0xffc4d8), (.58, .20, .15, 0xfff4ea)): q = w * asp / 2; p.rect(.5 - q, y - h, .5 + q, y, c2); p.rect(.5 + q * .5, y - h, .5 + q, y, dark(c2, .82), .7); p.poly([(.5 - q * 1.06, y - h - .02), (.5 + q * 1.06, y - h - .02), (.5 + q * 1.06, y - h + .05)] + [(.5 + q * (1.0 - .25 * i), y - h + (.10 if i % 2 else .05)) for i in range(9)] + [(.5 - q * 1.06, y - h + .05)], 0xf4709c)
        for x, y, h in ((.5, .44, .12), (.5 - .15 * asp, .60, .16), (.5 + .15 * asp, .60, .16), (.5 - .21 * asp, .80, .24), (.5 + .21 * asp, .80, .24)): tower(x, y, .06, h, 0xfff2e6, 0xf0587c, 0xffe07a)
        for x, w, h, c2 in ((.05, .22, .30, 0xc87a48), (.17, .16, .22, 0xe09a60), (.95, .24, .32, 0xd08850), (.82, .16, .22, 0xc87a48), (.30, .13, .16, 0xe0a068), (.71, .13, .17, 0xe09a60)): q = w * asp / 2; p.rect(x - q, 1 - h, x + q, 1.1, c2); p.rect(x + q * .5, 1 - h, x + q, 1.1, dark(c2, .78), .7); p.poly([(x - q * 1.3, 1 - h + .02), (x, 1 - h - .16), (x + q * 1.3, 1 - h + .02)], 0xfffaf4); p.poly([(x - q * 1.0, 1 - h), (x, 1 - h - .12), (x + q * 1.0, 1 - h)], 0xff9cc0); [p.rect(x + q * d - q * .18, 1 - h + .06, x + q * d + q * .18, 1 - h + .13, 0xfff0a8) for d in (-.45, .35)]
        for x, y, R, c2 in ((.36, .74, .075, 0xff7aa8), (.64, .76, .070, 0x7ad8bc), (.24, .60, .085, 0xffc94a), (.76, .58, .085, 0xff7aa8)): p.line([(x, y), (x, 1.1)], 0xffffff, .012); p.oval(x, y, R * asp, R, c2); p.line([(x + math.sin(t) * R * .9 * asp * t / 13, y - math.cos(t) * R * .9 * t / 13) for t in np.linspace(.5, 13, 40)], 0xffffff, .010, .95)
        ridge(.97, .03, 0xffd0dc, seed=3); [p.oval(r.rand(), r.rand(), .004, .010, [0xff9cc0, 0xffffff, 0xffe48a][i % 3], .9) for i in range(46)]
    elif k == 8:                                                                            # 珊瑚の森: 水面の光、珊瑚の影が重なる
        p.oval(.52, -.02, .42 * asp, .16, 0xf4fff8, .75, .05); [p.poly([(x, -.1), (x + .05, -.1), (x + .20 + d, 1), (x + d, 1)], 0xe8fff4, .20, .025) for x, d in ((.18, -.24), (.34, -.12), (.50, .02), (.64, .12), (.80, .22))]
        def tree(x, y, s, a, L, w, c2, n):
            q = (x + math.sin(a) * L * s * asp, y - math.cos(a) * L * s); p.line([(x, y), q], c2, w * s)
            if n: [tree(*q, s, a + e, L * .74, w * .72, c2, n - 1) for e in (-.48 + .1 * r.rand(), .42 + .1 * r.rand())]
            else: p.oval(*q, w * .62 * s * asp, w * .62 * s, light(c2, .45))
        ridge(.70, .16, 0x3aa4c4, seed=1); [tree(x, .74, s, 0, .15, .034, c2, 4) for x, s, c2 in ((.10, .8, 0x4a9cc4), (.34, .6, 0x5a94cc), (.70, .7, 0x5a94cc), (.90, .85, 0x4a9cc4))]; ridge(.82, .10, 0x6ab4b8, seed=2); [tree(x, .92, s, d, .19, .046, c2, 4) for x, s, d, c2 in ((.22, 1.0, .06, 0xf08aa0), (.80, 1.15, -.06, 0xf07a90), (.52, .7, 0, 0xb084dc), (.02, 1.05, .1, 0xf0a860))]
        [(p.poly([(x - .020 * s, y), (x, y - .022 * s) + (x + .022 * s, y), (x, y + .022 * s) + (x - .020 * s, y)], c2), p.poly([(x - .016 * s, y), (x - .034 * s, y - .020 * s), (x - .034 * s, y + .020 * s)], c2)) for x, y, s, c2 in ((.42, .34, 1.2, 0xffe08a), (.47, .39, 1., 0xffe08a), (.38, .41, .9, 0xffe08a), (.72, .26, 1.1, 0xffa8b8), (.66, .30, .9, 0xffa8b8))]; ridge(.96, .06, 0xe8d8b0, seed=3); [p.oval(r.rand(), .1 + .8 * r.rand(), .004, .004 / asp, 0xffffff, .8, 0, .002) for _ in range(40)]
    elif k == 9:                                                                            # 音のない国: 泡の空の下の、白い貝の町
        [p.oval(r.rand(), .6 * r.rand(), .003, .003 / asp, 0xc8e8ff, .7) for _ in range(40)]; p.oval(.5, .86, .60 * asp, .74, 0x8ab8f4, .22, .01); p.oval(.5, .86, .60 * asp, .74, 0xe4f6ff, .85, 0, .008); p.oval(.5, .86, .57 * asp, .70, 0xb8dcff, .35, 0, .014); [p.line([(.5 + math.sin(a) * .56 * asp * q, .86 - math.cos(a) * .70 * q) for a, q in ((-.75, 1.0), (-.62, .90), (-.66, .82), (-.50, .72))], 0xffffff, w, al) for w, al in ((.020, .35), (.007, 1.))]
        def house(x, y, w, h, c2, rf):
            q = w * asp; p.rect(x - q, y - h, x + q, 1.1, c2); p.rect(x + q * .3, y - h, x + q, 1.1, dark(c2, .82), .7); [p.oval(x + q * (.10 * (i % 2) - .05), y - h - w * (.10 + i * .52), q * (1.12 - i * .24), w * (.44 - i * .07), light(rf, .12 * i)) for i in range(5)]; p.line([(x, y - h - w * 2.3), (x, y - h - w * 3.1)], rf, w * .16); p.oval(x, y - h - w * 3.1, q * .16, w * .16, 0xfffbe0); [p.oval(x - q * .35 + dx * q, y - h * v, q * .17, w * .26, 0xffe6a0) for dx in (0, .62) for v in (.35, .72)]
        [house(x, .84, w, h, 0x98acdc, 0xb4c0ec) for x, w, h in ((.10, .045, .16), (.24, .05, .24), (.36, .04, .18), (.64, .045, .20), (.77, .05, .28), (.91, .045, .17))]; [house(x, .92, w, h, 0xe8eefc, rf) for x, w, h, rf in ((.03, .08, .16, 0xf0b8cc), (.18, .07, .14, 0xc4b8f0), (.82, .075, .15, 0xf0b8cc), (.97, .08, .20, 0xc4b8f0))]; house(.5, .92, .085, .36, 0xf8faff, 0xf4d8e4); p.poly([(-.1, .92), (.3, .88) + (.5, .90), (.7, .92) + (1.1, .89), (1.1, 1.1), (-.1, 1.1)], 0xd4dcf2); [p.oval(x, .93 + .02 * (i % 2), .012 * asp, .012, 0xfff6d0) for i, x in enumerate(np.linspace(.04, .96, 13))]
    elif k == 10:                                                                           # 夜便局: どこまでも続く手紙の棚と、つり下がる灯り
        def rack(x, w, y0, c2, n, m):
            q = w * asp; p.rect(x - q, y0, x + q, 1.1, c2); [p.rect(x - q, y, x + q, y + .008, light(c2, .35)) for y in np.arange(y0, 1.05, 1 / n)]; [p.rect(x - q + 2 * q * i / m, y0, x - q + 2 * q * i / m + .004 * asp, 1.1, light(c2, .25)) for i in range(m + 1)]
            for y in np.arange(y0, 1.0, 1 / n):
                for i in range(m): v = r.rand(); x0 = x - q + 2 * q * (i + .16) / m; [p.rect(x0, y + (1 / n) * (.86 - .17 * j), x0 + 2 * q * .70 / m, y + (1 / n) * (.95 - .17 * j), mix((0xfff0dc, 0xe0ccf4, 0xf4d0c8)[int(r.rand() * 2.99)], c2, .22)) for j in range(int(v * 4.9))]; p.poly([(x - q, y0), (x - q * .8, y0 - .05) + (x, y0 - .09), (x + q * .8, y0 - .05) + (x + q, y0)], light(c2, .2)); p.line([(x - q * 1.04, y0), (x + q * 1.04, y0)], 0xe8bc6a, .014)
        p.oval(.5, .62, .46 * asp, .50, 0xffc8e0, .35, .10); [rack(x, .10, y, 0x82505c, 7, 3) for x, y in ((.14, .10), (.33, .22), (.67, .20), (.86, .08))]; [rack(x, .16, y, 0x5c3448, 5, 4) for x, y in ((-.02, -.05), (1.02, -.05))]
        p.poly([(.44, .60), (.56, .60), (.78, 1.1), (.22, 1.1)], 0x9a2c50); p.line([(.44, .60), (.22, 1.1)], 0xe8bc6a, .012); p.line([(.56, .60), (.78, 1.1)], 0xe8bc6a, .012); p.poly([(.40, .62), (.40, .36), (.5, .24), (.60, .36), (.60, .62)], 0x24163c); p.oval(.5, .42, .07 * asp, .07, 0xf0dcc0, 1, 0, .012); p.line([(.5 + math.sin(a) * .045 * asp, .405 + .035 * math.cos(a)) for a in np.linspace(-1.25, 1.25, 13)], 0xf0dcc0, .010); [p.line([(.5 + math.sin(a) * .045 * asp, .405 + .035 * math.cos(a)), (.5 + math.sin(a) * .058 * asp, .41 + .055 * math.cos(a))], 0xf0dcc0, .007) for a in (-.8, 0, .8)]
        [(p.line([(x, 0), (x, y)], 0xc89a5c, .004), p.poly([(x - .030 * asp, y + .035), (x - .010 * asp, y), (x + .010 * asp, y), (x + .030 * asp, y + .035)], 0x4a549a), p.oval(x, y + .045, .10 * asp, .10, 0xf0b8ff, .30, .03), p.oval(x, y + .042, .018 * asp, .018, 0xfff4ff)) for x, y in ((.24, .30), (.42, .14), (.60, .10), (.77, .28))]; [(p.c.save(), p.c.translate(x * p.w, y * p.h), p.c.rotate(a), p.c.translate(-x * p.w, -y * p.h), p.rect(x - .016 * asp, y - .011, x + .016 * asp, y + .011, 0xfff4e4), p.line([(x - .016 * asp, y - .011), (x, y + .003), (x + .016 * asp, y - .011)], 0xb090a8, .003), p.c.restore()) for x, y, a in ((.30, .60, 20), (.45, .50, -25), (.55, .72, 14), (.68, .55, -12), (.38, .80, 34), (.63, .86, -30), (.52, .33, 40))]
    elif k == 11:                                                                           # クジラの海: 深い青に、大きなクジラの影と、言葉の泡
        p.oval(.5, -.05, .60 * asp, .30, 0x9adcff, .45, .10); [p.poly([(x, -.1), (x + .05, -.1), (x + .16 + d, 1), (x + d, 1)], 0xc8ecff, .12, .03) for x, d in ((.22, -.22), (.40, -.08), (.56, .06), (.74, .20))]
        w0 = 0x101a54; p.poly([(.10, .50), (.16, .30) + (.42, .24), (.70, .26) + (.88, .40), (.97, .36) + (1.04, .24), (1.03, .40) + (1.06, .54), (.98, .50) + (.90, .48), (.80, .62) + (.55, .70), (.24, .72) + (.10, .50)], w0, .92, .004); p.poly([(.11, .52), (.24, .72) + (.55, .70), (.40, .60) + (.11, .52)], 0x2c4494, .8, .004); [p.line([(.17 + i * .045, .585 + i * .014), (.24 + i * .045, .655 + i * .010)], 0x101a54, .004, .7) for i in range(7)]; p.poly([(.36, .62), (.40, .80) + (.52, .86), (.50, .72) + (.46, .62)], 0x0c1444); p.oval(.215, .50, .014 * asp, .014, 0xffe8a0); p.oval(.215, .50, .05 * asp, .05, 0xffe8a0, .25, .02); [p.line([(.125 + i * .028, .535 + i * .007), (.135 + i * .028, .562 + i * .007)], 0xd8c8f0, .005) for i in range(6)]
        for x, y, s in ((.30, .15, 1.1), (.62, .13, .8), (.84, .20, 1.), (.09, .24, .8), (.72, .82, 1.1), (.18, .84, .9), (.47, .40, .7)):
            p.oval(x, y, .060 * s * asp, .042 * s, 0xc8ecff, .75); p.poly([(x + .02 * s * asp, y + .034 * s), (x + .055 * s * asp, y + .068 * s), (x + .046 * s * asp, y + .022 * s)], 0xc8ecff, .75); [p.oval(x + d * .026 * s * asp, y, .006 * s * asp, .006 * s, 0x1c3a8c) for d in (-1, 0, 1)]
        ridge(.92, .08, 0x5a70b4, seed=3); [p.oval(r.rand(), .1 + .8 * r.rand(), .004, .004 / asp, 0xffffff, .7, 0, .002) for _ in range(40)]
    else:
        [p.star(r.rand(), .5 * r.rand(), .012 + .03 * r.rand(), 0xffffff, 4, .3, .9) for _ in range(46)]; [p.poly([(x, 0), (x + .05, 0), (.52, .5), (.49, .5)], 0xffd8f0, .16, .02) for x in (.2, .38, .6, .78)]
        for x, y, s in ((.5, .72, 1.25), (.17, .5, .5), (.84, .42, .55), (.31, .84, .4), (.71, .86, .4)): w = .34 * s * asp; p.poly([(x - w, y), (x - w * .5, y + .24 * s), (x, y + .42 * s), (x + w * .55, y + .2 * s), (x + w, y)], 0x6a4a9a); p.poly([(x, y), (x + w * .1, y + .4 * s), (x + w * .55, y + .2 * s), (x + w, y)], 0x432c74); p.oval(x, y, w, .045 * s, 0xd8c4f4)
        [tower(x, .73, w, h, 0xeadcfa, 0xe8b04a) for x, w, h in ((.44, .06, .26), (.56, .06, .26), (.47, .05, .40), (.53, .05, .40))]; p.oval(.5, .30, .13 * asp, .13, 0xffe0a0, 1, 0, .014); p.star(.5, .30, .10, 0xfff4d0, 8, .35); [cy(x, y, s, 0xffd8ec, .8) for x, y, s in ((.06, .92, .9), (.94, .95, 1.), (.5, 1.02, 1.1))]
def chapters():
    for k in range(len(SKY)):
        a = A(1020, 210); a.c.save(); a.c.clipPath(rr(8, 8, 1012, 202, 22), True); a.pen.r = np.random.RandomState(k); landscape(a.pen, k, a.pen.r); a.c.drawRect(skia.Rect(0, 0, 1020, 210), skia.Paint(Shader=shader([(0, 0x0c0c2c, .88), (.38, 0x0c0c2c, .62), (.7, 0x0c0c2c, .05), (1, 0x0c0c2c, .35)], 0, 0, 1020, 0))); a.c.restore(); p = rr(8, 8, 1012, 202, 22); a.rim(p, 5); a.stroke(rr(16, 16, 1004, 194, 15), 1.6, 0xfff0c0, .5); a.save(f'chap{k}')

# ---------- ロゴ ----------
def crest(): a = A(480, 480); a.c.translate(240, 246); a.c.scale(.47, .47); emblem(a.c); a.save('crest')
def logo():
    a = A(1060, 700); c = a.c; f = skia.Font(skia.Typeface.MakeFromFile(FONT), 100); c.save(); c.translate(530, 262); c.scale(.60, .60); c.saveLayer(None, skia.Paint(ImageFilter=skia.ImageFilters.DropShadow(0, 12, 14, 14, col(0x0a0420, .8)))); emblem(c); c.restore(); c.restore()
    def text(s, size, x, y, gap, squeeze=1, tall=1.18):
        f.setSize(size); gs = f.textToGlyphs(s); ws = f.getWidths(gs); P = skia.Path(); tot = sum(w * squeeze + gap for w in ws) - gap; at = x - tot / 2
        for g, w in zip(gs, ws): q = f.getPath(g); m = skia.Matrix.Translate(at, y); m.preScale(squeeze, tall); q.transform(m); P.addPath(q); at += w * squeeze + gap
        return P
    T = text('エルドレイク', 190, 530, 492, -14, .98); b = T.computeTightBounds()
    a.stroke(T, 50, 0x0c0628, .55, 12); a.stroke(T, 34, 0x160a3c); a.stroke(T, 22, 0x7a3a18); c.drawPath(T, skia.Paint(AntiAlias=True, Style=K, StrokeWidth=15, Shader=shader(GOLD, 0, b.top(), 0, b.bottom()), **J)); a.stroke(T, 5, 0x2a1050)
    c.drawPath(T, skia.Paint(AntiAlias=True, Shader=shader([(0, 0xffffff), (.36, 0xffe9b0), (.5, 0xf2a84a), (.53, 0xc85a2c), (.7, 0xf08a3a), (1, 0xffe07a)], 0, b.top(), 0, b.bottom()))); c.save(); c.clipPath(T, True); a.fill(a.path([(0, 0), (1060, 0), (1060, b.top() + 40), (530, b.top() + 96, 0, b.top() + 40)]), 0xffffff, .45); c.restore()
    # 副題の帯
    y = 588; [c.drawPath(a.path([(530 + s * 300, y - 26), (530 + s * 400, y - 14), (530 + s * 372, y + 14), (530 + s * 404, y + 44), (530 + s * 300, y + 34)]), skia.Paint(AntiAlias=True, Color=col(0x5a1428))) or a.rim(a.path([(530 + s * 300, y - 26), (530 + s * 400, y - 14), (530 + s * 372, y + 14), (530 + s * 404, y + 44), (530 + s * 300, y + 34)]), 3) for s in (-1, 1)]
    p = a.path([(200, y - 34), (530, y - 62, 860, y - 34), (860, y + 34), (530, y + 6, 200, y + 34)]); a.fill(p, 0x0a0420, .5, 6); a.grad(p, [(0, 0xd8404a), (.5, 0xa8243c), (1, 0x6a1430)]); a.rim(p, 5)
    f.setSize(56); s = '竜契の四翼'; gs = f.textToGlyphs(s); n = len(gs)
    for i, g in enumerate(gs): u = (i - (n - 1) / 2) / 2; q = f.getPath(g); m = skia.Matrix.Translate(530 + u * 200 - 28, y + 14 + u * u * 13 - 14); m.preRotate(u * 4); q.transform(m); a.stroke(q, 9, 0x3a0a20); a.grad(q, [(0, 0xffffff), (1, 0xffe09a)])
    for x, y, r in ((150, 330, 26), (905, 292, 30), (246, 512, 15), (820, 498, 16), (640, 316, 13)): a.fill(a.poly(x, y, r, 4, 0, .14), 0xffffff); a.fill(a.circ(x, y, r * .3), 0xffffff, .9, 4)
    a.save('logo')
if __name__ == '__main__': os.makedirs(OUT, exist_ok=True); frames(); icons(); magic(); chapters(); crest()  # 題字（logo.png）はイラストに替えたので、作り直さない
