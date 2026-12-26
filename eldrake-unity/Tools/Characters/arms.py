"""武器。手もとを原点に、+Z の方向へのびる。"""
from body import *

def _o(M, s): return M.pos('weaponL' if s < 0 else 'weapon'), 'weaponL' if s < 0 else 'weapon'
def blade_tex(M, key, base, glow, rune=True):
    def d(p):
        p.grad([(0, light(base, .5)), (.5, base), (1, light(base, .8))]); p.rect(.0, 0, .06, 1, 0xffffff, .9); p.rect(.94, 0, 1, 1, 0xffffff, .9); p.rect(.44, 0, .56, 1, dark(base, .72), .5, .01); p.rect(.49, 0, .51, .9, glow, .9)
        if rune:
            for i in range(6): y = .12 + i * .12; p.poly([(.5, y - .035), (.62, y), (.5, y + .035), (.38, y)], glow, .85); p.poly([(.5, y - .015), (.55, y), (.5, y + .015), (.45, y)], 0xffffff, .9)
    M.tex(key, 64, 160, d)
def blade(M, s, prof, th, tex, curve_=0., off=(0, 0, 0)):
    """prof=[(z, 半幅)]。curve_ でそりを付ける。"""
    C, b = _o(M, s); C = C + V(*off); z = np.array([p[0] for p in prof], float); w = np.array([p[1] for p in prof], float); L = z.max() - z.min(); P = []
    for q, h in zip(z, w): x = curve_ * ((q - z.min()) / L) ** 2; t = th * min(1, h / .02 + .1); P.append([C + V(x - h, 0, q), C + V(x - h * .35, t, q), C + V(x + h * .35, t, q), C + V(x + h, 0, q), C + V(x + h * .35, -t, q), C + V(x - h * .35, -t, q), C + V(x - h, 0, q)])
    P = np.array(P); P = P[:, [0, 1, 2, 3, 4, 5, 6]]; ctr = C + V(curve_ * .3, 0, L / 2)
    for half in (P[:, :4], P[:, 3:]): M.grid(half, tex, b, center=ctr, hard=True)
def rod(M, s, z0, z1, r, tex, m=9, n=6, off=(0, 0, 0), **k): C, b = _o(M, s); C = C + V(*off); return M.tube([C + V(0, 0, z0), C + V(0, 0, z1)], r, tex, b, m=m, n=n, **k)
def orb(M, s, z, r, tex, glow=True, off=(0, 0)): C, b = _o(M, s); M.ball(C + V(off[0], off[1], z), r, tex, b, m=14, n=9, glow=glow, spherical=None)
def wg(M, s, pts, r, tex, m=8, n=None, **k): C, b = _o(M, s); return M.tube([C + V(*p) for p in pts], r, tex, b, m=m, n=n, **k)
def setup(M, glow, blade_c=0xdbe4f2, trim=None, grip=0x5a3a2a):
    blade_tex(M, 'blade', blade_c, glow); gemtex(M, 'orb', glow); metal(M, 'trim', trim or 0xe9b44c); M.tex('grip', 32, 64, lambda p: (p.fill(grip), [p.line([(-.1, y), (1.1, y + .1)], light(grip, .35), .03) for y in np.linspace(-.1, 1, 9)]))

def sword(M, s, L=1.0, w=.055, style='wing', curve_=0.):
    rod(M, s, -.1, .1, [.017, .019, .017], 'grip'); orb(M, s, -.12, .028, 'trim', False); rod(M, s, .085, .115, [.026, .03], 'trim')
    for d in (-1, 1):
        if style == 'wing': wg(M, s, [(0, 0, .11), (d * .08, 0, .1), (d * .15, 0, .14), (d * .175, 0, .2)], [.026, .026, .02, .002], 'trim', flat=.7, side=(0, 0, 1)); wg(M, s, [(d * .03, 0, .12), (d * .08, 0, .15), (d * .095, 0, .21)], [.018, .016, .002], 'trim', flat=.7, side=(0, 0, 1))
        elif style == 'ice': wg(M, s, [(0, 0, .11), (d * .07, 0, .13), (d * .16, 0, .1)], [.024, .022, .002], 'orb', m=5, flat=.8); wg(M, s, [(0, 0, .12), (d * .06, 0, .18), (d * .1, 0, .25)], [.022, .018, .002], 'orb', m=5, flat=.8)
    blade(M, s, [(.11, w * .75), (.16, w), (.2, w * .82), (L * .72, w * .95), (L * .88, w * .72), (L, .001)], .014, 'blade', curve_); C, b = _o(M, s); M.ball(C + V(0, .0, .12), (.026, .03, .026), 'orb', b, m=10, n=7, glow=True)
def dagger(M, s, L=.5, curve_=.06, k=1.):
    rod(M, s, -.08, .07, [.014, .017, .015], 'grip'); orb(M, s, -.095, .021, 'trim', False); wg(M, s, [(-.065, 0, .1), (-.03, 0, .075), (.03, 0, .075), (.065, 0, .1)], [.004, .016, .016, .004], 'trim'); blade(M, s, [(.08, .024 * k), (.13, .036 * k), (L * .6, .034 * k), (L * .85, .024 * k), (L, .001)], .01, 'blade', curve_ * s); C, b = _o(M, s); M.ball(C + V(0, 0, .08), .018, 'orb', b, m=8, n=6, glow=True)
def axe(M, s, L=.95, r=.3, style='double'):
    C, b = _o(M, s); rod(M, s, -.32, L, [.02, .019, .02, .022], 'grip', n=8); orb(M, s, -.33, .032, 'trim', False); rod(M, s, L - .3, L - .24, .032, 'trim'); rod(M, s, L + .02, L + .06, .034, 'trim'); wg(M, s, [(0, 0, L + .04), (0, 0, L + .19)], [.024, .001], 'trim', m=6)
    M.tex('axe', 128, 64, lambda p: (p.grad([(0, 0x8d98ae), (.55, 0xb9c4d8), (.78, 0xe3eaf6), (1, 0xffffff)]), p.line([(.08, .5), (.5, .62) + (.92, .5)], dark(M.glow, .9), .1), p.line([(.08, .5), (.5, .62) + (.92, .5)], M.glow, .05), [p.star(x, .3, .11, M.glow, 4, .35) for x in (.25, .5, .75)], p.rect(0, .74, 1, .77, 0x5a6275, .5)))
    for d in ((-1, 1) if style == 'double' else (1,)):
        R = r * (1.15 if style != 'double' else 1); a = np.linspace(-1, 1, 15); rows = []
        for t in (0, .25, .5, .8, 1): rad = lerp(.02, R, t); hz = lerp(.075, .235 * R / .3, t ** 1.5); rows.append(np.stack([d * (rad + .055 * R / .3 * t * (1 - a * a) - .02 * t), a * 0, L - .11 + a * hz], 1))
        rows = np.array(rows); T = np.array([.024, .02, .016, .012, .0])[:, None]
        for q in (-1, 1): X = rows.copy(); X[..., 1] = q * T; M.grid(X + C, 'axe', b, flip=None, center=C + V(d * r / 2, -q * .5, L - .11))
    M.ball(C + V(0, 0, L - .11), (.045, .05, .055), 'orb', b, m=12, n=8, glow=True)
    if style != 'double': wg(M, s, [(0, 0, L - .11), (-.09, 0, L - .1), (-.17, 0, L - .15)], [.045, .034, .002], 'trim', flat=.6)
def lance(M, s, L=1.5, style='wing'):
    rod(M, s, -.62, L - .42, [.018, .019, .019, .02], 'grip', n=9); wg(M, s, [(0, 0, -.6), (0, 0, -.74)], [.03, .002], 'trim', m=6); rod(M, s, -.62, -.56, .027, 'trim'); rod(M, s, L - .55, L - .4, [.024, .036, .03], 'trim', n=7)
    for d in (-1, 1):
        if style == 'wing':
            for i in range(3): wg(M, s, [(d * .02, 0, L - .45 + i * .02), (d * (.1 + .02 * i), 0, L - .42 - i * .035), (d * (.19 - i * .02), 0, L - .3 - i * .075)], [.02, .022, .002], 'trim', flat=.45, side=(0, 0, 1))
        else: wg(M, s, [(0, 0, L - .42), (d * .09, 0, L - .42), (d * .12, 0, L - .3)], [.02, .022, .002], 'trim', flat=.5, side=(0, 0, 1))
    blade(M, s, [(L - .42, .025), (L - .34, .062), (L - .24, .046), (L - .1, .036), (L, .001)], .016, 'blade'); C, b = _o(M, s); M.ball(C + V(0, 0, L - .42), (.034, .034, .034), 'orb', b, m=10, n=7, glow=True)
def bow(M, s, H=.62, style='leaf'):
    C, b = _o(M, s); wg(M, s, [(0, -.08, .02), (0, .0, .026), (0, .08, .02)], [.02, .023, .02], 'grip')
    M.tex('limb', 48, 128, lambda p: (p.grad([(0, light(M.bowc, .3)), (.6, M.bowc), (1, dark(M.bowc, .7))]), [p.line([(-.1, y), (.5, y - .06) + (1.1, y)], GOLDC, .025) for y in (.12, .3, .5, .72)], p.rect(.44, 0, .56, 1, GOLDC, .8)))
    for d in (-1, 1):
        wg(M, s, [(0, d * .07, .022), (0, d * .2, .075), (0, d * .38, .04), (0, d * .52, -.08), (0, d * H, -.1), (0, d * (H + .03), -.03)], [.02, .027, .024, .018, .013, .002], 'limb', n=18, flat=.62, side=(0, 0, 1)); wg(M, s, [(0, d * .55, -.092), (0, 0, -.1)], .0028, 'string', m=4, n=2)
        if style == 'leaf': wg(M, s, [(0, d * .16, .06), (0, d * .27, .14), (0, d * .36, .15)], [.012, .024, .001], 'leafy', flat=.3)
        else: wg(M, s, [(0, d * .16, .06), (0, d * .22, .15), (0, d * .33, .19), (0, d * .36, .14)], [.014, .02, .014, .001], 'orb', glow=True)
    plain(M, 'string', 0xffffff); plain(M, 'leafy', 0x6ec05a); M.ball(C + V(0, 0, .05), (.022, .03, .022), 'orb', b, m=10, n=7, glow=True)
GOLDC = 0xf0c060
def staff(M, s, L=.95, style='drop'):
    C, b = _o(M, s); rod(M, s, -.55, L - .18, [.016, .018, .018, .021], 'grip', n=9); rod(M, s, -.57, -.51, .025, 'trim'); rod(M, s, L - .24, L - .14, [.026, .034, .028], 'trim')
    if style == 'drop':
        M.ring(*(lambda t: (np.stack([t * 0 + C[0], t * 0 + C[1], C[2] + L + .16 - t * .24], 1), .085 * np.sin(np.pi * np.minimum(t * .98 + .01, 1) ** 1.6) + .001, .085 * np.sin(np.pi * np.minimum(t * .98 + .01, 1) ** 1.6) + .001))(np.linspace(0, 1, 12)), 'orb', b, 16, axes=[(V(1, 0, 0), V(0, 1, 0))] * 12, glow=True)
        for d in (-1, 1): wg(M, s, [(0, 0, L - .15), (d * .12, 0, L - .1), (d * .155, 0, L + .05), (d * .1, 0, L + .18), (d * .035, 0, L + .22)], [.016, .02, .018, .013, .002], 'trim', n=16); wg(M, s, [(d * .13, 0, L - .06), (d * .21, 0, L - .02), (d * .23, 0, L + .06)], [.012, .012, .001], 'trim')
    else:
        orb(M, s, L + .02, .07, 'orb'); th = np.linspace(.35, 2 * math.pi - .75, 26); C2 = [(.155 * math.sin(a) , 0, L + .02 - .155 * math.cos(a)) for a in th]; wg(M, s, C2, list(np.interp(np.linspace(0, 1, 26), [0, .5, 1], [.002, .036, .002])), 'trim', n=40, flat=.45, side=(0, 1, 0))
        for a in np.linspace(0, 2 * math.pi, 6)[:-1]: M.ball(C + V(.11 * math.sin(a), .03 * math.cos(a * 2), L + .02 + .11 * math.cos(a)), .011, 'orb', b, m=6, n=5, glow=True)
def arm(M, kind, glow, sides=(1,), **k):
    M.glow = glow
    for s in sides: globals()[kind](M, s, **k)
