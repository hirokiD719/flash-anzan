"""PWA のアイコン（四枚の翼と竜の紋章）を描く。絵を変えるときはファイル名も変える（端末が古い絵を使い続けるため）。python icon.py [確認用画像]  要 skia-python"""
import math, os, sys
import skia
N = 1024; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wwwroot/icons/')
def C(h, a=1.): return skia.Color(h >> 16, h >> 8 & 255, h & 255, int(a * 255))
def P(pts, s=1, close=True):
    """点列。(x,y)=直線、(cx,cy,x,y)=曲線。s=-1 で左右反転。"""
    p = skia.Path(); p.moveTo(pts[0][0] * s, pts[0][1])
    for q in pts[1:]: p.lineTo(q[0] * s, q[1]) if len(q) == 2 else p.quadTo(q[0] * s, q[1], q[2] * s, q[3])
    if close: p.close()
    return p
def grad(c, y0, y1): return skia.GradientShader.MakeLinear([skia.Point(0, y0), skia.Point(0, y1)], [C(x) for x in c])
GOLD, SHADE, DEEP = (0xfff3bf, 0xf4c65a, 0xc98a2c), (0xe2ac48, 0xb87626, 0x8a4f1c), 0x1a1038

def emblem(c):
    def fill(p, cols, y0, y1, line=9):
        if line: c.drawPath(p, skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=line * 2, StrokeJoin=skia.Paint.kRound_Join, Color=C(DEEP)))
        c.drawPath(p, skia.Paint(AntiAlias=True, Shader=grad(cols, y0, y1)))
    def line(p, w, col, a=1.): c.drawPath(p, skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=w, StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join, Color=C(col, a)))
    # 輪
    for r, w, col in ((352, 34, DEEP), (352, 18, 0xe0a844), (352, 5, 0xfff0b8)): c.drawCircle(0, 10, r, skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=w, Color=C(col)))
    # 翼: 下の二枚、上の二枚。根もとから指の骨が広がり、間に膜を張る
    low = dict(root=(40, 90), wrist=(196, 96), tips=[(424, 176), (376, 290), (262, 372), (128, 372)], k=.24)
    up = dict(root=(46, 60), wrist=(206, -196), tips=[(330, -440), (448, -232), (456, -46), (360, 96), (206, 142)], k=.26)
    for w, mem, dk in ((low, (0xc8503a, 0x9c2c34, 0x5e1a34), (0x9c3034, 0x74202e, 0x44122a)), (up, (0xf0743e, 0xd0402f, 0x8a2433), (0xc44c34, 0xa02c30, 0x641a2e))):
        for s in (-1, 1):
            r, a, t, k = w['root'], w['wrist'], w['tips'], w['k']; pts = [r, ((r[0] + a[0]) / 2 - 14, (r[1] + a[1]) / 2 - 34, *a), t[0]]
            for p, q in zip(t, t[1:]): m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); pts.append((m[0] + (a[0] - m[0]) * k * 1.5, m[1] + (a[1] - m[1]) * k * 1.5, *q))
            pts.append(((t[-1][0] + r[0]) / 2, t[-1][1] - 50, *r)); p = P(pts, s); ys = [q[1] for q in t]; fill(p, mem if s < 0 else dk, min(ys), max(ys), 11)
            for i, q in enumerate(t):                                                       # 指の骨
                n = (q[1] - a[1], a[0] - q[0]); L = math.hypot(*n); n = (n[0] / L, n[1] / L); b = 17 if i == 0 else 12; fill(P([(a[0] + n[0] * b, a[1] + n[1] * b), q, (a[0] - n[0] * b, a[1] - n[1] * b)], s), GOLD if s < 0 else SHADE, min(ys), max(ys), 0)
            n = (a[1] - r[1], r[0] - a[0]); L = math.hypot(*n); n = (n[0] / L, n[1] / L); g = lambda q, v: (q[0] + n[0] * v, q[1] + n[1] * v)
            fill(P([g(r, 30), (*[(x + y) / 2 for x, y in zip(g(r, 14), g(a, 14))], *g(a, 25)), (a[0] + 6, a[1] - 62), g(a, -25), g(r, -34)], s), GOLD if s < 0 else SHADE, a[1] - 60, r[1] + 40, 7)
    # 竜の頭（正面）。左右で明るさを変えて、打ち出しの金属に見せる
    for s in (-1, 1):
        G = GOLD if s < 0 else SHADE
        fill(P([(40, -120), (150, -190, 118, -392), (214, -250, 150, -92), (104, -40)], s), (0xffffff, 0xf3e2bd, 0xc79f68) if s < 0 else (0xe9d7b4, 0xc7a273, 0x8d6238), -392, -60)      # 角
        [fill(P([(100, y), (x, y - 26), (100, y + 58)], s), G, y - 30, y + 60) for x, y in ((214, -44), (196, 26), (166, 92))]                                       # ほおの棘
    for s in (-1, 1):
        G = GOLD if s < 0 else SHADE
        fill(P([(0, -178), (62, -150), (132, -96), (128, 10), (92, 96), (74, 196, 58, 246), (30, 286), (0, 296)], s), G, -178, 296)
    for s in (-1, 1):
        fill(P([(0, -178), (62, -150), (132, -96), (128, 10), (92, 96), (74, 196, 58, 246), (30, 286), (0, 296)], s), GOLD if s < 0 else SHADE, -178, 296, 0)
        fill(P([(0, -120), (38, -70), (30, 60), (44, 196), (0, 226)], s), (0xffffff, 0xffdf8a, 0xe2a63e) if s < 0 else (0xf6cf74, 0xd09436, 0xa4641f), -120, 226, 0)      # 鼻すじ
        c.drawPath(P([(30, 14), (124, -52), (116, 2), (72, 36)], s), skia.Paint(AntiAlias=True, Color=C(DEEP))); fill(P([(48, 14), (112, -34), (106, 0), (74, 22)], s), (0xffffff, 0x9af0ff, 0x2f9fe8), -34, 24, 0)      # 目
        line(P([(26, 4), (138, -74)], s, False), 20, 0xfff0b8 if s < 0 else 0xe0a844); c.drawPath(P([(14, 232), (40, 206), (44, 230)], s), skia.Paint(AntiAlias=True, Color=C(DEEP)))      # まゆ、鼻の穴
    fill(P([(0, -214), (40, -150), (0, -84), (-40, -150)]), (0xffd0c0, 0xff4a3c, 0xa01830), -214, -84); fill(P([(0, -202), (0, -150), (-30, -150)]), (0xffffff, 0xff9a84), -202, -150, 0)      # 額の宝石

def icon(k):
    s = skia.Surface(N, N); c = s.getCanvas()
    c.drawPaint(skia.Paint(Shader=skia.GradientShader.MakeRadial(skia.Point(N / 2, N * .46), N * .74, [C(0x4a4ab8), C(0x2a2468), C(0x120c30)])))
    c.translate(N / 2, N / 2 + 18 * k); c.scale(k, k); c.saveLayer(None, skia.Paint(ImageFilter=skia.ImageFilters.DropShadow(0, 14, 16, 16, C(0x05020f, .75)))); emblem(c); c.restore()
    return s.makeImageSnapshot()
def save(im, n, z): im.resize(z, z, skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)).save(n, skia.kPNG)
if __name__ == '__main__':
    A, M = icon(1.04), icon(.80)
    for im, n, z in ((A, 'crest-192', 192), (A, 'crest-512', 512), (M, 'crest-maskable-512', 512), (A, 'crest-180', 180)): save(im, OUT + n + '.png', z)
