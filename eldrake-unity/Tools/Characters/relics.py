"""竜装（召喚だけで出る★5の武器）。手もとを原点に作り、ゲーム側で仲間の手の骨に重ねる。
使い方: python relics.py 書き出し先 [relic1 …]"""
import sys, os
from arms import *
from arms import _o

def model(no):
    M = Model(f'relic{no}'); M.w = 1.; M.bone('weapon', '', (0, 0, 0)); M.bone('weaponL', '', (0, 0, 0)); M.gloss.update(blade=.95, trim=1., orb=.7, axe=.95, limb=.75, dark=.8, tr2=.9); return M
def wing(M, s, z, n, reach, up, tex='trim', r=.026):
    """つばや穂先の根もとの、重なった羽。"""
    for d in (-1, 1):
        for i in range(n): k = 1 - i / (n + .6); wg(M, s, [(d * .02, 0, z + i * .02), (d * reach * k * .6, 0, z + .01 + i * .03), (d * reach * k, 0, z + up * (.55 + .45 * k) + i * .035)], [r, r * 1.1, .002], tex, flat=.45, side=(0, 0, 1))

def relic1():
    M = model(1); M.glow = 0xff8a2a; setup(M, 0xff8a2a, 0xf0f2fa, 0xf2bd4a, 0x8a1f24); L = 1.2
    def flame(p):
        p.grad([(0, 0xffffff), (.5, 0xe4e9f6), (1, 0xffffff)]); p.rect(.30, 0, .70, 1, 0x9a2a1a, .9, .02)
        for i in range(9): y = i * .115; p.poly([(.5, y - .05), (.67, y + .05), (.58, y + .07), (.62, y + .13), (.5, y + .09), (.38, y + .13), (.42, y + .07), (.33, y + .05)], 0xff7a1e if i % 2 else 0xffb52e, 1.); p.poly([(.5, y - .01), (.56, y + .06), (.5, y + .08), (.44, y + .06)], 0xfff2b0, 1.)
    M.rects.pop('blade'); M.tex('blade', 96, 256, flame); gemtex(M, 'sun', 0xff5a2a)
    rod(M, 1, -.17, .1, [.018, .021, .018], 'grip'); orb(M, 1, -.19, .034, 'trim', False); rod(M, 1, .07, .12, [.03, .036], 'trim'); wing(M, 1, .11, 3, .25, .17)
    C, b = _o(M, 1); [M.tube([C + V(math.sin(a) * .05, 0, .14 + math.cos(a) * .05), C + V(math.sin(a) * .115, 0, .14 + math.cos(a) * .115)], [.014, .001], 'trim', b, m=5, n=3) for a in np.linspace(-2.2, 2.2, 9)]
    blade(M, 1, [(.13, .05), (.19, .078), (.25, .062), (L * .55, .066), (L * .82, .074), (L * .92, .05), (L, .001)], .017, 'blade'); M.ball(C + V(0, 0, .14), (.05, .042, .05), 'sun', b, m=14, n=9, glow=True); return M

def relic2():
    M = model(2); M.glow = 0xffa52a; setup(M, 0xffa52a, 0x5a5f70, 0xc9973c, 0x4a2f22); L = 1.02; C, b = _o(M, 1); r = .36
    rod(M, 1, -.40, L, [.022, .021, .022, .025], 'grip', n=9); orb(M, 1, -.42, .042, 'trim', False); rod(M, 1, L - .36, L - .27, .037, 'trim'); rod(M, 1, L + .0, L + .06, .042, 'trim'); wg(M, 1, [(0, 0, L + .04), (0, 0, L + .24)], [.034, .001], 'trim', m=5)
    def crack(p):
        p.grad([(0, 0x3c404e), (.55, 0x5d6374), (.80, 0x8d95a8), (.92, 0xdfe5f2), (1, 0xffffff)])
        for x0 in (.12, .32, .5, .68, .88):
            q = [(x0, 0)]; [q.append((min(.98, max(.02, q[-1][0] + (p.r.rand() - .5) * .16)), q[-1][1] + .15)) for _ in range(5)]; p.line(q, 0xb84a10, .045); p.line(q, 0xffb030, .024); p.line(q, 0xfff0b0, .008)
    M.tex('axe', 256, 128, crack)
    for d in (-1, 1):
        a = np.linspace(-1, 1, 17); rows = []
        for t in (0, .25, .5, .8, 1): rad = lerp(.02, r, t); hz = lerp(.09, .30, t ** 1.4); rows.append(np.stack([d * (rad + .07 * t * (1 - a * a) - .03 * t), a * 0, L - .11 + a * hz], 1))
        rows = np.array(rows); T = np.array([.034, .029, .023, .016, .0])[:, None]
        for q in (-1, 1): X = rows.copy(); X[..., 1] = q * T; M.grid(X + C, 'axe', b, center=C + V(d * r / 2, -q * .5, L - .11))
        for z, l in ((.10, .13), (-.11, .10)): wg(M, 1, [(d * .02, 0, L - .11 + z * .4), (d * .09, 0, L - .11 + z), (d * (.09 + l * .4), 0, L - .11 + z * 1.6)], [.036, .03, .002], 'trim', m=5, flat=.8)
    M.ball(C + V(0, 0, L - .11), (.07, .066, .08), 'orb', b, m=14, n=9, glow=True); M.tube([C + V(math.sin(t) * .082, 0, L - .11 + math.cos(t) * .092) for t in np.linspace(0, 2 * math.pi, 15)], .014, 'trim', b, m=6, n=22, cap=(False, False)); return M

def relic3():
    M = model(3); M.glow = 0xb45aff; setup(M, 0xc47aff, 0x2c2142, 0xcfd6ea, 0x1f1a2a); M.rects.pop('blade'); L = .66
    M.tex('blade', 64, 160, lambda p: (p.grad([(0, 0x3a2a5c), (.5, 0x1e1634), (1, 0x3a2a5c)]), p.rect(0, 0, .13, 1, 0xd9a2ff, 1.), p.rect(.87, 0, 1, 1, 0xd9a2ff, 1.), p.rect(.45, 0, .55, .85, 0x9a4af0, .9, .02), [p.oval(.5, y, .10, .035, 0xe8c8ff) for y in (.18, .36, .54)]))
    for s in (-1, 1):
        rod(M, s, -.09, .07, [.015, .019, .016], 'grip'); orb(M, s, -.105, .025, 'trim', False); C, b = _o(M, s)
        a = np.linspace(-1.9, 1.9, 15); M.tube([C + V(math.sin(t) * .095, 0, .165 - math.cos(t) * .095) for t in a], list(np.interp(np.linspace(0, 1, 15), [0, .5, 1], [.002, .024, .002])), 'trim', b, m=6, n=24, flat=.6, side=(0, 1, 0))
        blade(M, s, [(.085, .028), (.15, .045), (L * .5, .048), (L * .78, .036), (L, .001)], .012, 'blade', .14 * s); wg(M, s, [(s * -.03, 0, .22), (s * -.075, 0, .27), (s * -.085, 0, .35)], [.018, .015, .001], 'trim', flat=.4, side=(0, 0, 1)); M.ball(C + V(0, 0, .085), (.026, .028, .026), 'orb', b, m=10, n=7, glow=True)
    return M

def relic4():
    M = model(4); M.glow = 0xffe08a; setup(M, 0xffe08a, 0xffffff, 0xf4c860, 0xe8e4f0); L = 1.72; plain(M, 'feather', 0xffffff, bot=0xc8d8f8)
    rod(M, 1, -.70, L - .5, [.02, .021, .021, .022], 'grip', n=10); wg(M, 1, [(0, 0, -.68), (0, 0, -.86)], [.036, .002], 'trim', m=6); [rod(M, 1, z, z + .05, .028, 'trim') for z in (-.70, -.16, .16)]; rod(M, 1, L - .66, L - .46, [.026, .044, .034], 'trim', n=7)
    for d in (-1, 1):
        for i in range(5): k = 1 - i * .13; wg(M, 1, [(d * .02, 0, L - .54 + i * .022), (d * .13 * k, 0, L - .53 + i * .035), (d * .24 * k, 0, L - .40 + i * .05), (d * .27 * k, 0, L - .24 + i * .035)], [.022, .034, .028, .002], 'feather', flat=.3, side=(0, 0, 1))
    blade(M, 1, [(L - .5, .03), (L - .38, .076), (L - .27, .05), (L - .12, .04), (L, .001)], .019, 'blade'); C, b = _o(M, 1); M.ball(C + V(0, 0, L - .49), (.046, .046, .05), 'orb', b, m=12, n=8, glow=True); return M

def relic5():
    M = model(5); M.glow = 0x5affb0; M.bowc = 0x2f8a5c; setup(M, 0x5affb0, 0xdbe4f2, 0xf0c45c, 0x3a2a20); s = -1; H = .74; C, b = _o(M, s); plain(M, 'leafy', 0x9af0a0, bot=0x2f9a60); plain(M, 'string', 0xd8fff0)
    wg(M, s, [(0, -.09, .02), (0, .0, .03), (0, .09, .02)], [.022, .026, .022], 'grip')
    M.tex('limb', 64, 192, lambda p: (p.grad([(0, 0x6ad89a), (.6, 0x2f8a5c), (1, 0x1c5a44)]), [p.line([(-.1, y), (.5, y - .05) + (1.1, y)], 0xf0c45c, .022) for y in np.linspace(.08, .9, 8)], p.rect(.42, 0, .58, 1, 0xc8ffe0, .9)))
    for d in (-1, 1):
        wg(M, s, [(0, d * .08, .022), (0, d * .22, .11), (0, d * .42, .07), (0, d * .60, -.08), (0, d * H, -.10), (0, d * (H + .07), .02)], [.022, .034, .031, .022, .016, .002], 'limb', n=22, flat=.62, side=(0, 0, 1)); wg(M, s, [(0, d * .63, -.092), (0, 0, -.1)], .0035, 'string', m=4, n=2, glow=True)
        for q, z, l in ((.14, .07, .17), (.24, .11, .19), (.35, .10, .17), (.46, .05, .14)): wg(M, s, [(0, d * q, z), (0, d * (q + l * .55), z + l * .62), (0, d * (q + l * 1.15), z + l * .62)], [.012, .03, .001], 'leafy', flat=.28)
        wg(M, s, [(0, d * .10, .04), (0, d * .16, .09), (0, d * .24, .10)], [.03, .026, .002], 'trim', flat=.6)
    M.ball(C + V(0, 0, .06), (.032, .045, .032), 'orb', b, m=12, n=8, glow=True); return M

def relic6():
    M = model(6); M.glow = 0x7ab8ff; setup(M, 0x7ab8ff, 0xdbe4f2, 0xe8ecff, 0x26305e); metal(M, 'tr2', 0xf2c65a); L = 1.12; C, b = _o(M, 1); z0 = L + .06
    rod(M, 1, -.66, L - .2, [.018, .021, .02, .024], 'grip', n=10); wg(M, 1, [(0, 0, -.64), (0, 0, -.78)], [.03, .002], 'tr2', m=6); [rod(M, 1, z, z + .045, .028, 'tr2') for z in (-.16, .15, L - .36)]; rod(M, 1, L - .25, L - .13, [.028, .042, .03], 'tr2')
    orb(M, 1, z0, .088, 'orb')
    th = np.linspace(.5, 2 * math.pi - .5, 30); wg(M, 1, [(.20 * math.sin(a), 0, z0 - .20 * math.cos(a)) for a in th], list(np.interp(np.linspace(0, 1, 30), [0, .5, 1], [.024, .034, .002])), 'tr2', n=44, flat=.5, side=(0, 1, 0))
    M.tube([C + V(.15 * math.cos(a), .13 * math.sin(a), z0 + .05 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 25)], .009, 'trim', b, m=6, n=34, cap=(False, False))
    for a in np.linspace(0, 2 * math.pi, 9)[:-1]: e = V(math.sin(a), 0, math.cos(a)); M.tube([C + V(0, 0, z0) + e * .21, C + V(0, 0, z0) + e * (.33 if round(a / (math.pi / 4)) % 2 == 0 else .275)], [.026, .001], 'trim', b, m=4, n=3)
    for a, R in ((.5, .15), (2.6, .15), (4.4, .15)): M.ball(C + V(R * math.cos(a), .13 * math.sin(a), z0 + .05 * math.sin(a)), .02, 'orb', b, m=8, n=6, glow=True)
    return M

def one(a): out, n = a; globals()[n]().bake(os.path.join(out, n), size=512)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); from multiprocessing import Pool
    with Pool(3) as p: p.map(one, [(out, n) for n in sys.argv[2:] or [f'relic{i}' for i in range(1, 7)]], 1)
