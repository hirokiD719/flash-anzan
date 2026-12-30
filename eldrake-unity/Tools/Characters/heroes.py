"""冒険者27人のデザイン。 python heroes.py 出力先 [id ...]"""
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

# 仲間27人の本体は allen.py・party.py・party2.py・party3.py・party4.py・party5.py・party6.py・party7.py・party8.py
SCALE = dict(allen=1.07, mirei=1.05, fio=1.03, gald=1.2, riese=1.03, toto=.98, igna=1.02, nox=1.06, valerie=1.1, celes=1.07, luxia=1.03, shion=1.08, kai=1.1, ordo=1.12, iris=1.07, amane=1.07, shishiri=1.08, mei=1.05, sylvie=1.07, lumie=1.09, cocotte=1.05, kureha=1.09, momoha=1.09, komame=1.03, coral=1.05, rosetta=1.05, gateau=1.10)
def one(a):
    from finish import FINISH; from party import HERO2; HEROES.update(HERO2); from party2 import REST; HEROES.update(REST); from party3 import NEW; HEROES.update(NEW); from party4 import FES; HEROES.update(FES); from party5 import SNOW; HEROES.update(SNOW); from party6 import ONI; HEROES.update(ONI); from party7 import SEA2; HEROES.update(SEA2); from party8 import CARNIVAL; HEROES.update(CARNIVAL)
    i, out = a; M = HEROES[i](); FINISH[i](M) if i in FINISH else 0; M.bake(os.path.join(out, i), scale=SCALE[i])
if __name__ == '__main__':
    from party import HERO2; HEROES.update(HERO2); from party2 import REST; HEROES.update(REST); from party3 import NEW; HEROES.update(NEW); from party4 import FES; HEROES.update(FES); from party5 import SNOW; HEROES.update(SNOW); from party6 import ONI; HEROES.update(ONI); from party7 import SEA2; HEROES.update(SEA2); from party8 import CARNIVAL; HEROES.update(CARNIVAL)
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); ids = sys.argv[2:] or list(HEROES)
    from multiprocessing import Pool
    with Pool(min(4, len(ids))) as p: p.map(one, [(i, out) for i in ids])
