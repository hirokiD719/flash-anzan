# 効果音を作る。音の部品（破裂・水の泡・しぶき・金属・声・楽器）を重ねて1つずつ作り、
# 短い音（モノラル）と大きな音（ステレオ）の2つの mp3 にまとめる。
#   python3 tools/sounds.py            … sounds/*.mp3 と soundmap.js を書き出す
#   python3 tools/sounds.py demo.mp3   … 全部を順に鳴らす試聴用も書き出す
# 要るもの: numpy scipy ffmpeg
import sys, os, json, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, istft, stft, lfilter
SR = 44100; R = np.random.default_rng(7); TAU = 2 * np.pi
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N = lambda s: max(1, int(s * SR)); T = lambda s: np.arange(N(s)) / SR
u = lambda a, b: R.uniform(a, b)

# ---- 部品 --------------------------------------------------------------
def noise(s): return R.normal(0, 0.35, N(s))
def flt(x, kind, f, order=2): return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x)
def lp(x, f, o=2): return flt(x, 'low', f, o)
def hp(x, f, o=2): return flt(x, 'high', f, o)
def bp(x, a, b, o=2): return flt(x, 'band', [a, b], o)
def dec(s, tau, att=0.001): t = T(s); return np.minimum(1, t / att) * np.exp(-t / tau) * np.minimum(1, (s - t) / 0.004)
def glide(f0, f1, s, tau): return f1 + (f0 - f1) * np.exp(-T(s) / tau)
def osc(f, shape='sin'):
    p = np.cumsum(f) / SR
    if shape == 'sin': return np.sin(TAU * p)
    if shape == 'saw': return sum(np.sin(TAU * p * k) / k * (f * k < 15000) for k in range(1, 28)) * 0.6
    if shape == 'sq': return sum(np.sin(TAU * p * k) / k * (f * k < 15000) for k in range(1, 28, 2)) * 0.9
def sat(x, k=2.0): return np.tanh(x * k) / np.tanh(k)
def moving(x, centre, width, keep=0.0):            # 通す高さが動くフィルター。centre は秒→Hz
    f, t, Z = stft(x, SR, nperseg=512, noverlap=384); c = np.interp(t, np.arange(len(centre)) / SR, centre)
    m = np.exp(-(np.log2((f[:, None] + 20) / c[None]) / width) ** 2) + keep; y = istft(Z * m, SR, nperseg=512, noverlap=384)[1]
    return np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]
def mix(s, *parts):                                 # (始まる秒, 音, 大きさ)
    o = np.zeros(N(s))
    for at, x, v in parts:
        i = N(at) if at > 0 else 0; x = x[:max(0, len(o) - i)]; o[i:i + len(x)] += x * v
    return o
def bubble(f, s=0.05, rise=1.2, wob=0): t = T(s); return osc(f * (1 + rise * (t / s) ** 1.6) * (1 + wob * np.sin(TAU * 31 * t))) * dec(s, s * 0.35, 0.002)      # 水の泡。音が上がりながら消える
def thump(f0, f1, s, tau=0.03): return sat(osc(glide(f0, f1, s, tau)) * dec(s, s * 0.33), 1.8)
def click(s=0.004, f=3000): return hp(noise(s + 0.004), f) * dec(s + 0.004, s * 0.4, 0.0002)
def drops(s, n, lo, hi, a=0.0, late=1.6):           # しずくが飛びちる
    o = np.zeros(N(s + 0.1))
    for _ in range(n):
        at = a + (s - a) * R.random() ** late; b = bubble(np.exp(u(np.log(lo), np.log(hi))), u(0.018, 0.055), u(0.4, 1.8)); i = N(at); b = b[:len(o) - i]; o[i:i + len(b)] += b * u(0.25, 1) * (1 - 0.6 * at / s)
    return o
def wet(s, f0, f1, tau, grain=70):                  # ぬれた「ベチャッ」。ノイズをつぶつぶに揺らす
    x = noise(s); g = np.interp(T(s), np.linspace(0, s, max(4, int(s * grain))), R.uniform(0.25, 1, max(4, int(s * grain))))
    return moving(x, glide(f0, f1, s, tau * 0.8), 1.1) * g * dec(s, tau, 0.002) * 2.2
def metal(f, s, ratios=(1, 1.51, 2.31, 3.17, 4.43, 5.9)): return sum(osc(np.full(N(s), f * r * u(0.99, 1.01))) * dec(s, s * 0.3 / (1 + i * 0.55), 0.0005) / (1 + i * 0.4) for i, r in enumerate(ratios)) * 0.4
def verb(x, s=0.7, v=0.25, bright=5000, pre=0.012, stereo=True):
    out = []
    for c in range(2 if stereo else 1):
        ir = hp(lp(R.normal(0, 1, N(s)) * np.exp(-T(s) * 6.0 / s), bright, 1), 180, 1); ir /= np.sqrt(np.sum(ir ** 2)); w = fftconvolve(x if x.ndim == 1 else x[:, c], ir)
        d = x if x.ndim == 1 else x[:, c]; y = np.zeros(len(w) + N(pre)); y[:len(d)] += d; y[N(pre):] += w * v; out.append(y)
    return np.stack(out, 1) if stereo else out[0]

# ---- 楽器 --------------------------------------------------------------
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def brass(m, s, v=1):
    t = T(s + 0.09); f = hz(m) * (1 - 0.025 * np.exp(-t / 0.02)) * (1 + 0.004 * np.sin(TAU * 5.5 * t) * np.clip(t * 4 - 0.6, 0, 1)); x = sum(osc(f * d, 'saw') for d in (0.996, 1, 1.0045)) / 3
    e = np.minimum(1, t / 0.018) * (0.72 + 0.28 * np.exp(-t / 0.09)) * np.clip((s + 0.09 - t) / 0.09, 0, 1)
    return sat(moving(x, 900 + hz(m) * 1.2 + 2600 * v * np.exp(-t / 0.16), 1.9, 0.02) * e, 1.5)
def bass(m, s): t = T(s); x = osc(np.full(N(s), hz(m)), 'saw') * 0.6 + osc(np.full(N(s), hz(m))) ; return sat(moving(x, 220 + 2200 * np.exp(-t / 0.05), 1.7, 0.03) * dec(s, s * 0.6, 0.003), 2)
def pluck(m, s, damp=0.5):
    n = int(SR / hz(m)); b = np.zeros(N(s)); b[:n] = R.uniform(-1, 1, n) * 0.8; a = np.zeros(n + 2); a[0] = 1; a[n] = -(1 - damp) * 0.995; a[n + 1] = -damp * 0.995; return lfilter([1], a, b) * dec(s, s, 0.0005)
def mar(m, s=0.4): f = hz(m); return (osc(np.full(N(s), f)) * dec(s, s * 0.32) + 0.35 * osc(np.full(N(s), f * 3.93)) * dec(s, s * 0.09) + 0.14 * osc(np.full(N(s), f * 9.6)) * dec(s, 0.018)) + mix(s, (0, click(0.004, 1500), 0.25))
def bell(m, s=0.9): f = hz(m); return sum(a * osc(np.full(N(s), f * r)) * dec(s, s * d) for r, a, d in ((1, 1, .3), (2.0, .55, .22), (3.01, .3, .14), (4.17, .22, .1), (5.43, .14, .06))) * 0.55
def kick(): return mix(0.32, (0, thump(170, 46, 0.3, 0.028), 1), (0, click(0.004, 1200), 0.4))
def snare(): return mix(0.24, (0, thump(260, 170, 0.12, 0.02), 0.5), (0, bp(noise(0.22), 1200, 9000) * dec(0.22, 0.055), 1.5))
def clap(): return mix(0.26, *[(k * 0.011, bp(noise(0.2), 900, 5000) * dec(0.2, 0.012 if k < 3 else 0.06), 1.5) for k in range(4)])
def crash(s=1.6): return (hp(noise(s), 3800) * dec(s, s * 0.26, 0.001) + metal(1830, s, (1, 1.34, 1.79, 2.41, 3.3)) * 0.12) * 1.2
def band(s, notes, wetness=0.22, size=1.0):         # [(秒, 音, 大きさ, 左右)]
    o = np.zeros((N(s), 2))
    for at, x, v, p in notes:
        i = N(at) if at > 0 else 0; x = x[:max(0, len(o) - i)]; o[i:i + len(x), 0] += x * v * np.cos((p + 1) * np.pi / 4) * 1.2; o[i:i + len(x), 1] += x * v * np.sin((p + 1) * np.pi / 4) * 1.2
    return verb(sat(o * 0.55, 1.4), size, wetness, 6500)
def voice(pitch, vowels, s, rough=0.0, breath=0.05):    # 声。のどの音に、口の形（フォルマント）をかける
    t = T(s); f0 = np.interp(t, *zip(*pitch)) * (1 + 0.012 * np.sin(TAU * 6.3 * t)) * (1 + rough * lp(noise(s), 70) * 6); g = osc(f0, 'saw') * (1 + rough * 2 * np.sin(np.cumsum(f0) / SR * np.pi)) + noise(s) * breath; o = np.zeros(N(s))
    for k, (w, a) in enumerate(((0.16, 1), (0.15, 0.8), (0.13, 0.5), (0.12, 0.28))): o += moving(g, np.interp(t, [v[0] for v in vowels], [v[1][k] for v in vowels]), w) * a
    return o * 2
A, O, U, E_, I = (880, 1420, 2900, 4100), (520, 920, 2700, 3900), (380, 1250, 2500, 3800), (560, 2050, 2900, 4100), (320, 2500, 3300, 4300)

# ---- 1つずつの音 --------------------------------------------------------
S, B = {}, {}                                       # 短い音 / 大きな音
def reg(d, name, loud, *xs): d[name] = [(x, loud) for x in xs]
many = lambda n, f: [f(i) for i in range(n)]

# ブキ
def shot(i): return sat(mix(0.2, (0, click(0.004, 2500), 0.7), (0, moving(noise(0.13), glide(5200, 900, 0.13, 0.03), 0.8) * dec(0.13, 0.03), 3.0), (0, thump(u(270, 310), 88, 0.09, 0.016), 0.95), (0.012, bubble(u(430, 560), 0.04, 1.6), 0.5), (0.04, bubble(u(800, 1100), 0.03, 1.2), 0.25)), 1.7)
def spray(i): return sat(mix(0.12, (0, click(0.003, 3500), 0.8), (0, moving(noise(0.07), glide(7000, 1700, 0.07, 0.018), 0.7) * dec(0.07, 0.017), 2.8), (0, thump(u(360, 420), 130, 0.05, 0.01), 0.8), (0.01, bubble(u(700, 950), 0.022, 1.2), 0.35)), 1.6)
def slosh(i): return sat(mix(0.6, (0, moving(noise(0.34), np.interp(T(0.34), [0, .09, .34], [350, 2300, 500]), 1.0) * np.interp(T(0.34), [0, .07, .14, .34], [0, 1, .5, 0]), 2.4), (0.03, thump(170, 62, 0.2, 0.05), 0.8), (0.07, wet(0.3, 2600, 500, 0.09), 1.0), (0.06, drops(0.42, 15, 260, 1500), 0.55)), 1.5)
def snipe(k): s = 0.42 + k * 0.22; return verb(sat(mix(s, (0, click(0.005, 2000), 1.1), (0, moving(noise(0.3), glide(8500, 700, 0.3, 0.05 + k * .03), 0.7) * dec(0.3, 0.05 + k * 0.04), 2.6), (0, osc(glide(1900, 210, 0.22, 0.04), 'saw') * dec(0.22, 0.05), 0.4 + k * .2), (0, thump(230, 50, 0.3, 0.04), 0.7 + k * 0.5), (0.09, drops(0.25, 7, 600, 2200), 0.3)), 2.0), 0.5, 0.14 + 0.12 * k, stereo=False)
def pump(i): return verb(sat(mix(0.5, (0, click(0.007, 1500), 1.3), (0, moving(noise(0.26), glide(4600, 380, 0.26, 0.05), 1.2) * dec(0.26, 0.055), 3.0), (0, thump(210, 48, 0.24, 0.035), 1.3), (0.03, drops(0.24, 12, 350, 1700), 0.5), (0.27, metal(u(900, 960), 0.06), 0.18), (0.36, metal(u(1180, 1250), 0.07), 0.22)), 2.3), 0.4, 0.14, stereo=False)
def pop(i): return sat(mix(0.36, (0, thump(420, 120, 0.1, 0.02), 1.1), (0, moving(noise(0.16), glide(3300, 700, 0.16, 0.035), 1.0) * dec(0.16, 0.04), 2.3), (0.02, bp(noise(0.12), 300, 1500) * np.abs(np.sin(TAU * 21 * T(0.12))) * dec(0.12, 0.05), 0.9), (0.03, drops(0.2, 7, 500, 2000), 0.45)), 1.8)
def thunk(i): return verb(sat(mix(0.5, (0, thump(150, 58, 0.24, 0.045), 1.3), (0, bp(noise(0.12), 200, 900) * dec(0.12, 0.03), 1.8), (0.01, osc(np.interp(T(0.4), [0, .4], [520, 1150])) * dec(0.4, 0.16, 0.02), 0.13), (0.02, moving(noise(0.3), glide(2200, 600, 0.3, 0.08), 0.6) * dec(0.3, 0.08, 0.01), 0.8)), 1.7), 0.35, 0.12, stereo=False)
def vshot(i): return verb(sat(mix(0.6, (0, thump(260, 44, 0.32, 0.05), 1.3), (0, moving(noise(0.34), glide(3800, 330, 0.34, 0.07), 1.2) * dec(0.34, 0.08), 2.6), (0.04, drops(0.4, 20, 240, 1600), 0.6)), 2.1), 0.45, 0.15, stereo=False)
def roll(i): return mix(0.16, (0, moving(noise(0.15), np.full(N(0.15), u(650, 1000)), 0.9) * np.sin(np.pi * T(0.15) / 0.15) ** 0.7 * (0.6 + 0.4 * np.sin(TAU * 38 * T(0.15))), 1.6), (0, drops(0.12, 6, 300, 900, late=1), 0.5))
def suck(i): e = np.sin(np.pi * T(0.16) / 0.16) ** 0.6; return mix(0.18, (0, moving(noise(0.16), np.interp(T(0.16), [0, .16], [1100, 2300]) * u(.95, 1.05), 0.6) * e, 1.7), (0, osc(np.full(N(0.16), u(172, 182)), 'saw') * e, 0.13), (0.02, drops(0.12, 4, 500, 1500, late=1), 0.45))
def toss(i): return mix(0.26, (0, moving(noise(0.24), np.interp(T(0.24), [0, .1, .24], [500, 1700, 700]), 0.6) * np.sin(np.pi * T(0.24) / 0.24), 1.8), (0.02, bubble(340, 0.09, 0.9), 0.3))
def empty(i): return mix(0.13, (0, click(0.004, 1800), 0.8), (0, thump(320, 210, 0.04, 0.01), 0.4), (0.045, click(0.004, 2600), 0.5), (0.02, moving(noise(0.1), np.full(N(0.1), 3600), 0.4) * dec(0.1, 0.03), 0.5))
reg(S, 'shot', -15, *many(4, shot)); reg(S, 'spray', -17, *many(4, spray)); reg(S, 'slosh', -13, *many(3, slosh)); reg(S, 'snipe', -11, snipe(0.15), snipe(0.55), snipe(1)); reg(S, 'pump', -11, *many(2, pump)); reg(S, 'pop', -13, *many(2, pop)); reg(S, 'thunk', -12, *many(2, thunk)); reg(S, 'vshot', -11, *many(2, vshot)); reg(S, 'roll', -20, *many(4, roll)); reg(S, 'suck', -20, *many(3, suck)); reg(S, 'toss', -17, toss(0)); reg(S, 'empty', -18, *many(2, empty))
# 当たる・はじける
def splat(i): return sat(mix(0.34, (0, thump(u(170, 230), 70, 0.07, 0.015), 0.7), (0, wet(0.22, u(2400, 3600), 480, 0.05), 1.5), (0.008, drops(0.26, 9, 320, 2100), 0.6)), 1.5)
def hit(i): return mix(0.13, (0, click(0.003, 2500), 0.7), (0, osc(glide(u(1500, 1650), 980, 0.07, 0.014)) * dec(0.07, 0.02), 0.8), (0, thump(420, 180, 0.05, 0.012), 0.6), (0.012, bubble(u(1000, 1300), 0.035, 0.9), 0.4))
def boom(i): return verb(sat(mix(0.75, (0, click(0.008, 1200), 1.2), (0, moving(noise(0.42), glide(4200, 260, 0.42, 0.06), 1.4) * dec(0.42, 0.09), 3.0), (0, thump(190, 42, 0.36, 0.05), 1.4), (0.03, drops(0.5, 20, 280, 2000), 0.55), (0.05, wet(0.4, 1900, 350, 0.12), 0.8)), 2.2), 0.5, 0.16, stereo=False)
def bang(i): s = 1.5; return verb(sat(mix(s, (0, click(0.012, 800), 1.4), (0, moving(noise(0.8), glide(5200, 180, 0.8, 0.09), 1.6) * dec(0.8, 0.19), 3.2), (0, thump(160, 30, 0.8, 0.09), 1.7), (0.02, lp(noise(1.3), 190) * dec(1.3, 0.4, 0.02), 2.6), (0.05, drops(1.0, 42, 220, 2400), 0.6), (0.08, wet(0.7, 1700, 280, 0.2), 0.9)), 2.4), 1.1, 0.3, 4000)
def clank(i): return mix(0.4, (0, click(0.004, 3000), 0.8), (0, metal(u(1150, 1300), 0.38), 1), (0, thump(600, 300, 0.04, 0.01), 0.4))
def crack(i): return sat(mix(0.5, (0, click(0.008, 900), 1.3), (0, thump(240, 85, 0.13, 0.025), 1), *[(R.random() ** 1.7 * 0.32, bp(noise(0.05), u(500, 1100), u(2500, 6000)) * dec(0.05, u(0.006, 0.016)), u(0.7, 2)) for _ in range(12)], *[(u(.05, .35), mar(u(68, 84), 0.09), 0.16) for _ in range(5)]), 1.7)
def guard(i): return mix(0.24, (0, thump(300, 130, 0.12, 0.03), 0.9), (0, bp(noise(0.14), 500, 2600) * dec(0.14, 0.028), 1.5), (0, metal(u(480, 540), 0.2), 0.35), (0.02, drops(0.16, 5, 500, 1800), 0.4))
def squeal(i): s = (0.2, 0.24, 0.22, 0.27)[i]; f = (620, 540, 760, 480)[i]; return voice([(0, f), (s * .3, f * 1.7), (s, f * 0.55)], [(0, U), (s * .35, E_), (s, O)], s, 0.25, 0.1) * dec(s, s * 0.6, 0.01)
def spawn(i): return verb(mix(0.4, (0, osc(np.interp(T(0.3), [0, .3], [210, 640]) * (1 + .05 * np.sin(TAU * 24 * T(0.3)))) * np.sin(np.pi * T(0.3) / 0.3), 0.5), (0, moving(noise(0.3), np.interp(T(0.3), [0, .3], [500, 2600]), 0.5) * np.sin(np.pi * T(0.3) / 0.3), 0.8), (0.24, bubble(u(520, 700), 0.09, 1.1), 0.8)), 0.4, 0.2, stereo=False)
def orb(i): return verb(mix(0.4, (0, osc(glide(980, 190, 0.3, 0.07), 'sq') * dec(0.3, 0.09), 0.3), (0, moving(noise(0.3), glide(3200, 500, 0.3, 0.07), 0.6) * dec(0.3, 0.09), 1.5), (0, thump(320, 90, 0.1, 0.02), 0.6)), 0.35, 0.16, stereo=False)
def beam(i): t = T(0.24); return mix(0.26, (0, sat(osc(glide(1500, 620, 0.24, 0.09) * (1 + 0.03 * np.sin(TAU * 60 * t)), 'saw') * dec(0.24, 0.08), 2), 0.35), (0, moving(noise(0.24), glide(7500, 2500, 0.24, 0.08), 0.5) * dec(0.24, 0.08), 1.6), (0, thump(260, 80, 0.12, 0.02), 0.6))
def hurt(i): return sat(mix(0.5, (0, click(0.006, 900), 0.9), (0, thump(190, 48, 0.28, 0.05), 1.4), (0, wet(0.3, 2200, 320, 0.09), 1.5), (0.02, osc(glide(420, 120, 0.22, 0.07), 'saw') * dec(0.22, 0.07), 0.25), (0.05, drops(0.35, 10, 220, 900), 0.5)), 2)
reg(S, 'splat', -16, *many(6, splat)); reg(S, 'hit', -14, *many(4, hit)); reg(S, 'boom', -10, *many(3, boom)); reg(B, 'bang', -7, *many(3, bang)); reg(S, 'clank', -16, *many(3, clank)); reg(S, 'crack', -12, *many(3, crack)); reg(S, 'guard', -14, *many(3, guard)); reg(S, 'squeal', -16, *many(4, squeal)); reg(S, 'spawn', -20, *many(2, spawn)); reg(S, 'orb', -17, *many(2, orb)); reg(S, 'beam', -16, *many(2, beam)); reg(S, 'hurt', -10, *many(3, hurt))
# もぐる・道具
def dive(i): return verb(mix(0.62, (0, thump(200, 60, 0.16, 0.03), 0.9), (0, moving(noise(0.5), glide(3400, 260, 0.5, 0.1), 0.9) * dec(0.5, 0.15, 0.006), 2.4), (0.06, drops(0.5, 26, 180, 800, late=1.1), 0.7)), 0.4, 0.14, 1800, stereo=False)
def rise(i): return verb(mix(0.5, (0, moving(noise(0.26), np.interp(T(0.26), [0, .13, .26], [400, 3800, 1800]), 0.9) * np.interp(T(0.26), [0, .1, .26], [0, 1, 0]), 2.2), (0, osc(np.interp(T(0.17), [0, .17], [170, 620])) * np.sin(np.pi * T(0.17) / 0.17), 0.5), (0.1, drops(0.34, 14, 600, 2600), 0.6)), 0.4, 0.14, stereo=False)
reg(S, 'dive', -14, *many(2, dive)); reg(S, 'rise', -14, *many(2, rise))
reg(S, 'coin', -17, *many(3, lambda i: mix(0.5, (0, metal(2093 * (1, 1.06, .95)[i], 0.12, (1, 2.4, 3.9)), 0.8), (0.055, bell(100 + (0, 1, -1)[i], 0.42), 0.8), (0, click(0.003, 4000), 0.4))))
reg(S, 'ready', -18, verb(mix(0.4, (0, mar(84, 0.2), 0.8), (0.06, bell(91, 0.34), 0.7)), 0.4, 0.16, stereo=False)); reg(S, 'tap', -20, *many(2, lambda i: mix(0.12, (0, mar(76 + i, 0.1), 0.8), (0, bubble(720 + i * 60, 0.045, 0.7), 0.6)))); reg(S, 'tick', -19, *many(2, lambda i: mix(0.09, (0, mar((96, 93)[i], 0.07), 0.8), (0, click(0.003, 3000), 0.8))))
reg(S, 'count', -11, verb(sat(mix(0.42, (0, kick(), 0.9), (0, mar(72, 0.35), 0.8), (0, mar(60, 0.35), 0.6), (0, clap(), 0.35)), 1.5), 0.45, 0.2, stereo=False)); reg(S, 'combo', -17, verb(mix(0.42, (0, mar(76, 0.25), 0.8), (0.05, bell(83, 0.36), 0.7), (0, bubble(900, 0.05, 1), 0.4)), 0.4, 0.16, stereo=False))
# ママ
reg(S, 'step', -11, *many(4, lambda i: verb(sat(mix(0.4, (0, thump(u(105, 120), 38, 0.26, 0.03), 1.5), (0, bp(noise(0.09), 180, 900) * dec(0.09, 0.02), 1.8), (0.07, bp(noise(0.16), 700, 2300) * np.abs(np.sin(TAU * u(26, 34) * T(0.16))) * dec(0.16, 0.05, 0.02), 0.25)), 1.8), 0.6, 0.3, 1200, stereo=False)))
t = T(0.55); reg(S, 'door', -13, verb(mix(0.95, (0, thump(260, 120, 0.05, 0.01), 0.6), (0.02, metal(700, 0.08), 0.25), (0.06, moving(osc(np.interp(t, [0, .3, .55], [95, 170, 130]) * (1 + 0.06 * lp(noise(0.55), 18) * 8), 'saw'), np.interp(t, [0, .55], [900, 1900]), 0.5) * np.sin(np.pi * t / 0.55) ** 0.5, 0.9), (0.6, thump(140, 48, 0.25, 0.03), 1.6), (0.6, bp(noise(0.15), 200, 1800) * dec(0.15, 0.03), 1.8)), 0.6, 0.25, 2500, stereo=False))
K = mix(0.05, (0, bp(noise(0.05), 900, 3000) * dec(0.05, 0.012), 2.4))
def kora(): s = 1.15; v = voice([(0, 330), (.13, 400), (.19, 400), (.3, 590), (.85, 520), (1.15, 330)], [(0, O), (.12, O), (.17, I), (.21, A), (.9, A), (1.15, O)], s, 0.35, 0.1) * np.interp(T(s), [0, .03, .13, .165, .2, .9, 1.15], [0, .8, .8, .2, 1, .9, 0]); return v
def gami(k): f = 430 + k * 25; return voice([(0, f), (.06, f * 1.25), (.14, f * .8)], [(0, (O, A, E_, A)[k % 4]), (.14, (A, E_, O, I)[k % 4])], 0.14, 0.3, 0.1) * dec(0.14, 0.12, 0.01)
reg(B, 'scold', -7, verb(sat(mix(2.0, (0, K, 1), (0.02, kora(), 1.3), (0, thump(140, 36, 0.5, 0.05), 1.2), *[(1.2 + k * 0.155, gami(k), 1) for k in range(5)]), 1.9), 0.7, 0.24, 4500))
def snore(i): a = T(1.0); inh = moving(noise(1.0) + osc(np.full(N(1.0), 62), 'saw') * .5, np.interp(a, [0, 1], [420, 760]), 0.8) * (0.35 + 0.65 * (np.sin(TAU * np.cumsum(np.interp(a, [0, 1], [21, 29])) / SR) > 0)) * np.sin(np.pi * a) ** 0.8; b = T(1.0); ex = (moving(noise(1.0), np.interp(b, [0, 1], [1500, 900]), 0.5) * 0.7 + osc(np.interp(b, [0, .5, 1], [900, 1120, 700]) * (1 + .02 * np.sin(TAU * 7 * b))) * 0.09) * np.sin(np.pi * b) ** 1.3; return mix(2.3, (0, lp(inh, 2400), 1.5), (1.15, ex, 0.8))
reg(S, 'snore', -15, snore(0), snore(1))
star = lambda ms, gap=0.07, s=1.2: verb(mix(s, *[(i * gap, bell(m, 0.6), 0.6) for i, m in enumerate(ms)], *[(i * gap, mar(m - 12, 0.3), 0.45) for i, m in enumerate(ms)]), 0.8, 0.28)
reg(S, 'safe', -15, star((79, 84), 0.1, 0.8)[:, 0]); reg(S, 'charged', -15, star((76, 81, 88), 0.065, 0.9)[:, 0]); reg(B, 'gift', -12, star((72, 76, 79, 84, 88, 91), 0.05, 1.3))
# 必殺技
reg(B, 'spready', -13, verb(mix(1.3, (0, moving(noise(0.5), np.interp(T(0.5), [0, .5], [400, 6000]), 0.7) * np.interp(T(0.5), [0, .45, .5], [0, 1, 0]), 1.6), (0.02, drops(0.45, 14, 300, 1300, late=1), 0.5), *[(0.12 * i, brass(m, 0.1), 0.5) for i, m in enumerate((67, 72, 76))], *[(0.42, brass(m, 0.42), 0.42) for m in (72, 79, 84)], (0.42, bell(96, 0.8), 0.35)), 0.8, 0.25))
reg(B, 'special', -7, verb(sat(mix(1.6, (0, moving(noise(0.16), np.interp(T(0.16), [0, .16], [300, 7000]), 0.8) * np.interp(T(0.16), [0, .14, .16], [0, 1, 0]), 2), (0.14, bang(0)[:, 0], 0.9), *[(0.14, brass(m, 0.55), 0.6) for m in (48, 60, 67, 72, 76)], (0.14, crash(1.2), 0.5)), 1.6), 0.8, 0.22))
# 決着・ボス
reg(B, 'impact', -6, verb(sat(mix(1.7, (0, click(0.014, 700), 1.5), (0, thump(130, 27, 1.2, 0.12), 2), (0, moving(noise(0.7), glide(3600, 160, 0.7, 0.08), 1.4) * dec(0.7, 0.14), 2.8), (0, metal(196, 1.2), 0.45), (0, crash(1.1), 0.45)), 2.2), 1.3, 0.35, 4000))
reg(B, 'blast', -5, verb(sat(mix(3.0, (0, bang(0)[:, 0], 1.1), (0.18, bang(1)[:, 0], 0.7), (0.42, bang(2)[:, 0], 0.55), (0, thump(110, 22, 1.8, 0.2), 1.6), (0, crash(2.2), 0.6), (0.2, drops(2.0, 110, 240, 3200), 0.5), *[(0.45 + i * 0.07, bell(m, 0.9), 0.3) for i, m in enumerate((84, 88, 91, 96, 100))]), 2.0), 1.5, 0.35, 4500))
def wail(): t = T(0.44); f = np.interp(t, [0, .3, .44], [380, 760, 720]); return sat(moving(osc(f, 'saw') + osc(f * 1.007, 'saw') + osc(f / 2, 'sq') * .6, 700 + f * 2, 1.4) * np.interp(t, [0, .03, .4, .44], [0, 1, 1, 0]), 1.8)
reg(B, 'siren', -9, verb(mix(1.75, *[(i * 0.46, wail(), 0.8) for i in range(3)], *[(i * 0.46, kick(), 1.3) for i in range(3)], *[(i * 0.46, bass(29, 0.42), 0.6) for i in range(3)]), 0.9, 0.26))
def trill(s): t = T(s); return (osc(2650 + 190 * np.sign(np.sin(TAU * 33 * t))) * (0.65 + 0.35 * np.sin(TAU * 33 * t)) + bp(noise(s), 2200, 3400) * 0.7) * np.interp(t, [0, .012, s - .03, s], [0, 1, 1, 0])
reg(B, 'whistle', -12, verb(mix(1.1, (0, trill(0.13), 0.8), (0.2, trill(0.72), 0.9)), 0.8, 0.25))
reg(B, 'down', -9, verb(sat(mix(1.7, (0, osc(np.interp(T(0.75), [0, .75], [620, 85]) * (1 + .04 * np.sin(TAU * 9 * T(0.75))), 'saw') * np.interp(T(0.75), [0, .02, .6, .75], [0, .7, .5, 0]), 0.5), (0, wet(0.4, 2400, 300, 0.12), 1), (0.72, thump(125, 30, 0.7, 0.06), 1.8), (0.72, wet(0.5, 1500, 250, 0.14), 1.6), (0.76, drops(0.7, 22, 180, 900), 0.6)), 1.8), 0.9, 0.28, 3500))
reg(B, 'drum', -10, verb(mix(1.75, *[(k * 0.052, snare(), 0.18 + k * 0.022) for k in range(24)], (1.27, kick(), 1.6), (1.27, crash(0.5), 0.8), (1.27, snare(), 1)), 0.6, 0.2))
# 音楽の出る場面
C = lambda at, ms, s, v=0.4: [(at, brass(m, s), v, (-.5, .5, -.2, .3, 0)[i % 5]) for i, m in enumerate(ms)]
reg(B, 'go', -7, band(1.0, [*C(0, (60, 67, 72, 76, 84), 0.42, 0.42), (0, kick(), 1.3, 0), (0, clap(), .8, 0), (0, crash(0.9), .5, 0), (0, bass(36, 0.4), .8, 0), (0.0, bubble(500, 0.12, 2), .5, 0)]))
reg(B, 'clear', -10, band(1.4, [*[(a, mar(m, 0.4), .8, p) for a, m, p in ((0, 72, -.4), (.09, 76, -.1), (.18, 79, .1), (.27, 84, .4))], *C(0.36, (60, 72, 76, 79, 84), 0.42, 0.34), (0.36, kick(), 1.1, 0), (0.36, clap(), .6, 0), (0.36, crash(0.8), .35, 0), (0.36, bass(36, .45), .7, 0), (0.18, clap(), .4, 0)]))
b = 60 / 168                                        # 勝ち：ホーンとドラムのはずむファンファーレ
mel = [(0, 67, .5), (.5, 67, .5), (1, 72, .9), (2, 71, .5), (2.5, 72, .5), (3, 74, .9), (4, 76, .45), (4.5, 74, .45), (5, 76, .45), (5.5, 79, 1.2), (7, 77, .45), (7.5, 79, .45), (8, 84, 3.2)]
ch = [(1, (60, 64, 67)), (1.5, (60, 64, 67)), (3, (62, 65, 71)), (3.5, (62, 65, 71)), (5, (64, 67, 72)), (5.5, (65, 69, 74)), (7, (65, 71, 74)), (8, (60, 64, 67, 72))]
reg(B, 'win', -8, band(13.5 * b, [*[(a * b, brass(m, l * b), .62, -.1) for a, m, l in mel], *[(a * b, brass(m - 12, l * b), .26, .3) for a, m, l in mel], *[(a * b, brass(m, (3 if a == 8 else .22) * b, .7), .22, (-.6, .6, -.3, .3)[i]) for a, c in ch for i, m in enumerate(c)],
    *[(a * b, bass(m, .45 * b if a < 8 else 1.1), .75, 0) for a, m in ((0, 43), (1, 36), (1.5, 48), (2, 43), (3, 38), (3.5, 50), (4, 43), (5, 40), (5.5, 41), (6, 53), (7, 43), (7.5, 47), (8, 36))], *[(a * b, kick(), 1.1, 0) for a in (0, 1, 2.5, 3, 4, 5, 5.5, 7, 8)], *[(a * b, snare(), .7, 0) for a in (2, 4, 6, 7, 7.25, 7.5, 7.75)], *[(a * b, clap(), .4, .2) for a in (2, 4, 6, 8)], *[(k * b / 2, hp(noise(0.05), 7000) * dec(0.05, 0.012), .5, .4) for k in range(16)], (0, crash(1), .4, -.3), (8 * b, crash(1.8), .7, 0), *[((8 + k * .25) * b, bell(m, .8), .22, (-.6, .6)[k % 2]) for k, m in enumerate((84, 88, 91, 96, 91, 96, 100, 103))]], 0.24, 1.1))
q = 0.34                                            # 負け：しょんぼりホーンと、最後の「ペチャ」
def sad(m, s, bend): t = T(s); n = N(s); f = hz(m) * 2 ** (bend * (t / s) ** 2 / 12) * (1 + 0.012 * np.sin(TAU * 5 * t)); return moving(osc(f, 'saw'), 700 + 900 * (0.5 + 0.5 * np.sin(TAU * 2.2 * t - 1.5)), 1.2) * np.interp(t, [0, .04, s - .1, s], [0, 1, .8, 0])
reg(B, 'lose', -11, band(2.9, [*[(i * q, sad(m, l, bd), .9, 0) for i, (m, l, bd) in enumerate(((63, q, -.3), (62, q, -.3), (61, q, -.3), (60, 1.25, -2.5)))], *[(i * q, sad(m - 9, l, bd), .45, .4) for i, (m, l, bd) in enumerate(((63, q, -.3), (62, q, -.3), (61, q, -.3), (60, 1.25, -2.5)))], *[(i * q, bass(m, .32), .7, 0) for i, m in enumerate((44, 43, 42, 36))], (3 * q, kick(), 1, 0), (2.32, splat(0), 1.4, 0), (2.36, drops(0.4, 9, 200, 700), .6, 0)], 0.25, 0.9))
reg(B, 'level', -9, band(2.2, [*[(i * .06, mar(m, .4), .7, -.6 + i * .15) for i, m in enumerate((60, 64, 67, 72, 76, 79, 84, 88))], *C(.5, (60, 67, 72, 76, 79), .16, .34), *C(.72, (62, 69, 74, 78, 81), .85, .36), (.5, kick(), 1.1, 0), (.72, kick(), 1.2, 0), (.5, clap(), .6, 0), (.72, crash(1.3), .5, 0), (.5, bass(36, .2), .7, 0), (.72, bass(38, .8), .8, 0), *[(.8 + k * .06, bell(m, .7), .25, (-.6, .6)[k % 2]) for k, m in enumerate((86, 90, 93, 98, 102))]], 0.26, 1.0))

# ---- まとめる ----------------------------------------------------------
def phone(m):                                       # スマホのスピーカーは低い音が出ないので、低音を弱めて、かわりに倍音（200〜900Hz）で重さを出す
    m = np.concatenate([np.zeros(200), m]); low = lp(m, 190); p = np.abs(low).max() + 1e-9; g = np.sign(low) * np.abs(low / p) ** 0.6; g = np.tanh(g * 3 + 0.5) - np.tanh(0.5); return (hp(m - low * 0.62, 45) + bp(g, 210, 850) * p * 0.75)[200:]
def level(x, db):                                   # いちばん大きい60ミリ秒を、耳の感じ方に近い重みではかって、そろえる
    x = phone(x) if x.ndim == 1 else np.stack([phone(x[:, 0]), phone(x[:, 1])], 1); m = x if x.ndim == 1 else x.mean(1); w = hp(m, 260, 2) + 0.6 * hp(m, 1800, 1); n = N(0.06); e = np.sqrt(np.max(np.convolve(w ** 2, np.ones(n) / n, 'same'))) + 1e-9
    x = x * 10 ** (db / 20) / e; p = np.abs(x).max(); return x if p < 0.7 else np.where(np.abs(x) < 0.7, x, np.sign(x) * (0.7 + 0.27 * np.tanh((np.abs(x) - 0.7) / 0.27)))
def trim(x):
    m = np.abs(x) if x.ndim == 1 else np.abs(x).max(1); p = m.max(); i = max(0, np.argmax(m > p * 0.01) - 20); j = len(m) - np.argmax(m[::-1] > p * 0.004); y = x[i:j].copy(); k = min(N(0.03), len(y) // 4); f = np.linspace(1, 0, k) ** 1.5; y[-k:] *= f if y.ndim == 1 else f[:, None]; return y
def sheet(d, ch):                                   # 先頭の目印は、mp3で前にずれた分を端末ではかるためのもの
    head = np.zeros((N(0.5), ch)); head[N(0.1)] = 0.95; out, at, where = [head], len(head), {}
    for k, l in d.items():
        where[k] = []
        for x, db in l:
            y = level(trim(x), db); y = (y[:, None] if y.ndim == 1 else y) * np.ones((1, ch)); where[k].append([round((at / SR) - 0.1, 4), round(len(y) / SR, 3)]); g = np.zeros((N(0.08), ch)); out += [y, g]; at += len(y) + len(g)
    return np.concatenate(out), where
def enc(x, path, rate): subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-b:a', rate, '-map_metadata', '-1', path], input=x.astype('<f4').tobytes(), check=True)
if __name__ == '__main__':
    os.makedirs(HERE + '/sounds', exist_ok=True); a, wa = sheet(S, 1); b_, wb = sheet(B, 2); enc(a, HERE + '/sounds/short.mp3', '112k'); enc(b_, HERE + '/sounds/big.mp3', '160k')
    open(HERE + '/soundmap.js', 'w').write('// tools/sounds.py が書き出したもの。[目印からの秒, 長さ]\nexport const SHORT = ' + json.dumps(wa).replace(' ', '') + ';\nexport const BIG = ' + json.dumps(wb).replace(' ', '') + ';\n')
    print('short %.1fs big %.1fs' % (len(a) / SR, len(b_) / SR), {f: os.path.getsize(HERE + '/sounds/' + f) for f in os.listdir(HERE + '/sounds')})
    np.savez(os.environ.get('RAW', '/tmp/raw.npz'), a=a, b=b_)
