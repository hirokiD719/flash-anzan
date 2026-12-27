"""譜面の検査。小節の長さは tune() が調べる。ここでは、旋律と和音のぶつかり・音域・音の切れ目を調べる。"""
import songs, numpy as np
RANGE = {48: (28, 100), 60: (34, 79), 56: (52, 88), 61: (34, 89), 73: (59, 98), 68: (57, 93), 40: (55, 100), 42: (36, 81), 52: (40, 88), 24: (38, 84), 46: (24, 103), 9: (77, 110), 0: (21, 108), 43: (24, 60), 34: (26, 62), 14: (58, 79), 30: (36, 80), 29: (36, 80), 45: (36, 100), 47: (36, 60)}
for n, f in songs.ALL.items():
    s = f(); bad = []
    for k, t in s.tr.items():
        if t['drum']: continue
        lo, hi = RANGE.get(t['prog'], (0, 127)); q = [(a, p) for a, d, p, v in t['notes'] if not lo <= p <= hi]
        if q: bad.append(f'{k} 音域外{len(q)} {sorted({p for _, p in q})}')
        if any(a + d > s.len + .01 for a, d, p, v in t['notes']): bad.append(f'{k} 曲の長さをこえる')
        if not t['notes']: bad.append(f'{k} 音なし')
    # 1拍以上のびる音どうしの半音のぶつかり
    L = [(a, d, p, k) for k, t in s.tr.items() if not t['drum'] for a, d, p, v in t['notes'] if d >= 1.4]; hit = {}
    for i, (a, d, p, k) in enumerate(L):
        for a2, d2, p2, k2 in L[i + 1:]:
            if (p - p2) % 12 in (1, 11) and min(a + d, a2 + d2) - max(a, a2) >= 1.4: hit.setdefault((int(max(a, a2) // 4), *sorted((p % 12, p2 % 12))), set()).update((k, k2))
    print(n, bad, 'ぶつかり', [(b, 'C C# D Eb E F F# G Ab A Bb B'.split()[x], 'C C# D Eb E F F# G Ab A Bb B'.split()[y], '/'.join(sorted(v))) for (b, x, y), v in sorted(hit.items())])
