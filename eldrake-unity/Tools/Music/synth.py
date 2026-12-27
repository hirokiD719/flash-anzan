"""譜面 → 楽器ごとの演奏（fluidsynth）→ 残響と音量の調整 → つなぎ目のないループ。"""
import os, re, struct, subprocess, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
SR = 44100; SF = os.environ.get('SOUNDFONT', '/usr/share/sounds/sf3/MuseScore_General_Full.sf3')
PC = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
KIND = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'M7': (0, 4, 7, 11), 'sus4': (0, 5, 7), 'add9': (0, 4, 7, 14), 'dim': (0, 3, 6), '5': (0, 7)}

def pc(s): return (PC[s[0]] + s.count('#') - s[1:].count('b')) % 12
def midi(s): m = re.match(r'([A-G][#b]?)(-?\d)', s); return PC[m[1][0]] + (m[1][1:] == '#') - (m[1][1:] == 'b') + 12 * (int(m[2]) + 1)
def tune(text, at=0., up=0, vel=96):
    """「D5:1.5 E5:.5 -:1」→ 音の列（開始拍, 長さ, 高さ, 強さ）"""
    for b in text.split('|'): L = sum(float(w.split(':')[1]) for w in b.split()); assert abs(L % 4) < .01 or abs(L % 4 - 4) < .01 or '|' not in text, (b, L)      # 小節の長さの検査
    out = []
    for w in text.replace('|', ' ').split():
        n, d = w.split(':'); d = float(d)
        if n != '-': out.append((at, d, midi(n) + up, vel))
        at += d
    return out
def chord(s, up=0):
    b = s.split('/'); m = re.match(r'([A-G][#b]?)(.*)', b[0]); r = pc(m[1]); return [(r + k + up) % 12 for k in KIND[m[2]]], ((pc(b[1]) if len(b) > 1 else r) + up) % 12
def near(p, c): return min((p + 12 * k for k in range(11)), key=lambda n: abs(n - c))

class Song:
    def __init__(s, bpm, bars, seed=1): s.bpm, s.len, s.tr, s.r = bpm, bars * 4., {}, np.random.RandomState(seed)
    def part(s, name, prog, db, pan=0., rev=.25, drum=False, legato=1.02, swell=0, lo=0, vary=5):
        """db=仕上がりの大きさ（楽器ごとに測ってそろえる）, rev=残響, swell=長い音のふくらみ"""
        s.tr[name] = dict(prog=prog, db=db, pan=pan, rev=rev, drum=drum, legato=legato, swell=swell, lo=lo, vary=vary, notes=[]); return name
    def add(s, names, notes, up=0, vel=None, gain=1.):
        for n in names.split(): s.tr[n]['notes'] += [(a, d, p + up, int(np.clip((vel or v) * gain, 1, 127))) for a, d, p, v in notes]
    # ---- 伴奏の型。ch は1小節ごとの和音 ----
    def pad(s, name, bar, ch, center=62, up=0, vel=70, voices=4, every=4.):
        last = None
        for i, c in enumerate(ch):
            for j, c1 in enumerate(c.split(',')):
                k = len(c.split(',')); t, _ = chord(c1, up); v = sorted(near(p, center) for p in t)
                if last: v = sorted({min((p + 12 * o for o in range(11) for p in [q % 12]), key=lambda n: min(abs(n - l) for l in last) + .15 * abs(n - center)) for q in t})
                while len(v) < voices: v.append(v[len(v) - 3] + 12 if len(v) >= 3 else v[0] + 12)
                last = v[:len(t)]; L = 4. / k
                for a in np.arange(0, L, min(every, L)): s.add(name, [(bar * 4 + i * 4 + j * L + a, min(every, L), n, vel) for n in v[:voices]])
    def seq(s, name, bar, ch, pat, step=.5, center=60, up=0, vel=80, gate=.9, acc=(1.15, .85)):
        """分散和音・刻み。pat の数字は和音の何番目の音か（.=休み）。"""
        for i, c in enumerate(ch):
            k = c.split(',')
            for j in range(int(round(4 / step))):
                q = pat[(j + (i * int(round(4 / step)) if len(pat) > 4 / step else 0)) % len(pat)]
                if q == '.': continue
                t, _ = chord(k[int(j * step / 4 * len(k))], up); b = sorted(near(p, center) for p in t); n = int(q, 16); p = b[n % len(b)] + 12 * (n // len(b)); s.add(name, [(bar * 4 + i * 4 + j * step, step * gate, p, int(vel * (acc[0] if j * step % 1 == 0 else acc[1])))])
    def bass(s, name, bar, ch, rhythm, center=36, up=0, vel=95):
        """rhythm=[(拍, 長さ, 0=根音 1=五度 2=オクターブ上)]"""
        for i, c in enumerate(ch):
            k = c.split(',')
            for a, d, o in rhythm: t, b = chord(k[int(a / 4 * len(k))], up); r = near(b, center); s.add(name, [(bar * 4 + i * 4 + a, d, r + (0, 7, 12)[o] if not (o == 1 and '/' in c) else r, vel)])
    def drum(s, name, bar, bars, pats, vel=100, step=.25):
        """pats={音: 'x...x...'}  X=強い x=ふつう o=弱い"""
        for b in range(bars):
            for note, p in pats.items():
                for j in range(int(round(4 / step))):
                    q = p[(j + b * int(round(4 / step))) % len(p)]
                    if q in 'Xxo': s.add(name, [(bar * 4 + b * 4 + j * step, .2, note, int(vel * dict(X=1.15, x=.9, o=.5)[q]))])
    def hit(s, name, bar, note, vel=110, beat=0., d=2.): s.add(name, [(bar * 4 + beat, d, note, vel)])
    def roll(s, name, bar, note, beats=4., v0=40, v1=115, step=.125, off=0.): n = int(beats / step); s.add(name, [(bar * 4 + off + i * step, step, note, int(v0 + (v1 - v0) * (i / n) ** 1.6)) for i in range(n)])

    # ---- 書き出し ----
    def smf(s, t):
        """1つの楽器ぶんの MIDI。1拍=960"""
        ch = 9 if t['drum'] else 0; ev = [(0, 0, bytes([0xC0 | ch, t['prog']])), (0, 0, bytes([0xB0 | ch, 91, 0])), (0, 0, bytes([0xB0 | ch, 93, 0])), (0, 0, bytes([0xB0 | ch, 11, 110]))]; k = s.bpm / 60 * 960
        ns = sorted(t['notes']); ons = [max(0, a * 960 + (0 if a == 0 else s.r.normal() * .001 * t['vary'] * k)) for a, *_ in ns]; nxt, seen = [1e12] * len(ns), {}
        for i in range(len(ns) - 1, -1, -1): nxt[i] = seen.get(ns[i][2], 1e12); seen[ns[i][2]] = ons[i]
        for i, (a, d, p, v) in enumerate(ns):
            on = ons[i]; L = d * (t['legato'] if not t['drum'] else 1); off = min(on + max(60, L * 960), nxt[i] - 12);          # 同じ高さの次の音を消さないよう、手前で切る
            if off <= on: continue
            v = int(np.clip(v + s.r.randint(-5, 6), 1, 127)); ev += [(on, 2, bytes([0x90 | ch, p, v])), (off, 1, bytes([0x80 | ch, p, 0]))]
            if t['swell'] and d >= 1.5:                    # 長い音は、弱く入ってふくらませる
                for q in np.linspace(0, 1, int(d * 6)): ev.append((on + q * d * 940, 0, bytes([0xB0 | ch, 11, int(110 - t['swell'] * (1 - np.sin(np.pi * min(1, .18 + q * .75))))])))
            elif t['swell']: ev.append((on, 0, bytes([0xB0 | ch, 11, 110])))
        ev.sort(key=lambda e: (round(e[0]), e[1])); out = b'\0\xff\x51\x03' + struct.pack('>I', int(6e7 / s.bpm))[1:]; last = 0
        for tm, _, b in ev:
            tm = round(tm); x = tm - last; last = tm; q = [x & 127]; x >>= 7
            while x: q.append(x & 127 | 128); x >>= 7
            out += bytes(q[::-1]) + b
        out += b'\x8f\0\xff\x2f\0'; return b'MThd' + struct.pack('>IHHH', 6, 0, 1, 960) + b'MTrk' + struct.pack('>I', len(out)) + out
    def render(s, loop=True, tail=6., lufs=-16., verbose=''):
        n = int(round(s.len * 60 / s.bpm * SR)); N = n if loop else n + int(tail * SR); dry, wet = np.zeros((N, 2)), np.zeros((N, 2))
        with tempfile.TemporaryDirectory() as d:
            for name, t in s.tr.items():
                if not t['notes']: continue
                m, w = f'{d}/a.mid', f'{d}/a.wav'; open(m, 'wb').write(s.smf(t))
                subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '.5', '-r', str(SR), '-o', 'synth.dynamic-sample-loading=1', '-F', w, SF, m], check=True, capture_output=True); x = wavfile.read(w)[1].astype(float) / 32768
                if t['lo']: x = sosfilt(butter(2, t['lo'], 'high', fs=SR, output='sos'), x, axis=0)
                y = np.zeros((N, 2))                       # 余韻は頭へ回りこませる
                for a in range(0, len(x), N): q = x[a:a + N]; y[:len(q)] += q
                f = sosfilt(butter(2, 90, 'high', fs=SR, output='sos'), y, axis=0); e = np.sqrt((f[:len(f) // 4410 * 4410] ** 2).mean(1).reshape(-1, 4410).mean(1)); e = e[e > e.max() * .1]; y *= 10 ** (t['db'] / 20) / max(1e-6, np.sqrt((e ** 2).mean()))
                mid = y.mean(1); wd = .55; L, R = mid + (y[:, 0] - mid) * wd, mid + (y[:, 1] - mid) * wd; th = (t['pan'] + 1) * np.pi / 4; y = np.stack([L * np.cos(th), R * np.sin(th)], 1) * 1.414
                dry += y; wet += y * t['rev']
        # ホールの残響（ループの終わりが頭へつながるよう、円環のまま畳みこむ）
        r = np.random.RandomState(5); K = int(2.6 * SR); tt = np.arange(K) / SR; ir = r.normal(size=(K, 2)) * np.exp(-tt * 6.9 / 2.1)[:, None] * np.minimum(1, tt / .02)[:, None]; ir = sosfilt(butter(1, 4200, 'low', fs=SR, output='sos'), ir, axis=0); ir = sosfilt(butter(1, 180, 'high', fs=SR, output='sos'), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0)); ir = np.vstack([np.zeros((int(.022 * SR), 2)), ir])
        F = N if loop else N + K; F = max(F, len(ir)); w = np.fft.irfft(np.fft.rfft(wet, F, 0) * np.fft.rfft(ir, F, 0), F, 0)[:N]; x = dry + w
        x = sosfiltfilt(butter(2, 32, 'high', fs=SR, output='sos'), np.vstack([x[-SR:], x, x[:SR]]), axis=0)[SR:-SR]
        # スマホの小さなスピーカーでも聞こえるよう、重い低音を引き、輪郭の高さを足す
        x = x - .38 * sosfilt(butter(1, 95, 'low', fs=SR, output='sos'), x, axis=0) + .32 * sosfilt(butter(1, 2400, 'high', fs=SR, output='sos'), x, axis=0)
        # 全体をまとめる軽い圧縮と、頭打ちの防止
        def env(v, ms): k = int(ms * SR / 1000); c = np.concatenate([v[-k:], v, v[:k]]); c = fftconvolve(c, np.hanning(2 * k + 1) / k, 'same'); return np.maximum(0, c[k:-k])
        x *= loud(x, lufs); lv = 10 * np.log10(env((x ** 2).mean(1), 120) + 1e-9); x *= 10 ** (-np.maximum(0, lv + 17) * .4 / 20)[:, None]; x *= loud(x, lufs)
        pk = np.abs(x).max(1); from scipy.ndimage import maximum_filter1d; g = np.minimum(1, .89 / np.maximum(1e-6, maximum_filter1d(pk, 441, mode='wrap'))); g = np.minimum(g, env(g, 8)); x = np.clip(x * g[:, None], -.95, .95)
        if not loop: x[-SR * 2:] *= np.linspace(1, 0, SR * 2)[:, None] ** 2
        return x
def loud(x, lufs):
    """K特性のおよその音量をそろえる倍率"""
    f = sosfilt(butter(2, 60, 'high', fs=SR, output='sos'), x, axis=0); h = sosfilt(butter(1, 1500, 'high', fs=SR, output='sos'), x, axis=0); f = f + .58 * h; e = (f[:len(f) // 17640 * 17640] ** 2).sum(1).reshape(-1, 17640).mean(1); e = e[e > e.max() * .003]; return 10 ** ((lufs + .69) / 20) / np.sqrt(e.mean())
