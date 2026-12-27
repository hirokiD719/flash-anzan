"""エルドレイクの音楽（すべて書き下ろし）。 python songs.py 出力先 [曲 ...]
主題歌「竜契の歌」（TA・TB）を、タイトル・ホーム・会話・戦闘・最終決戦・勝利で形を変えて使う。"""
import sys, os
from synth import *
# ---- 主題（ニ長調） ----
TA = 'A4:1 D5:1.5 E5:.5 F#5:1 | E5:2 C#5:1 A4:1 | D5:1.5 C#5:.5 B4:1 F#5:1 | F#5:1 E5:.5 D5:.5 C#5:2 | B4:1 D5:1.5 E5:.5 G5:1 | F#5:2 D5:1 A4:1 | E5:1.5 F#5:.5 G5:1 E5:1 | E5:3 A4:1'
TA2 = 'A4:1 D5:1.5 E5:.5 F#5:1 | E5:2 C#5:1 A4:1 | D5:1.5 C#5:.5 B4:1 F#5:1 | A5:1 G5:.5 F#5:.5 C#5:2 | G5:1.5 A5:.5 B5:1 G5:1 | A5:1.5 G5:.5 E5:1 C#5:1 | D5:3 -:1 | A4:.5 B4:.5 C#5:1 D5:1 E5:1'
TB = 'B5:1.5 A5:.5 G5:1 D5:1 | A5:1.5 B5:.5 C#6:1 A5:1 | A5:2 F#5:1 C#5:1 | D5:1 F#5:1 B5:2 | B5:1.5 A5:.5 G5:1 B5:1 | A5:1 G5:.5 F#5:.5 E5:1 C#5:1 | D5:3 A4:1'
TB3 = TB + ' | C#5:3 -:1'                                  # ホ短調の戦闘曲で、頭へもどるための終わり方
TB1, TB2 = TB + ' | D5:1 E5:1 F#5:1 A5:1', TB + ' | D5:3 -:1'
CA = 'D A/C# Bm F#m G D/F# Em7 Asus4,A'.split(); CA2 = 'D A/C# Bm F#m G A D Asus4,A'.split(); CB = 'G A F#m Bm G A D D7'.split(); CB2 = 'G A F#m Bm G A D D'.split()
BRK = 'x.......x.......'

def orch(s, k=0, rev=.3):
    """共通のオーケストラ"""
    s.part('vn', 48, -18.5 + k, -.35, rev, swell=22, legato=1.06); s.part('va', 48, -26 + k, .1, rev, swell=30, legato=1.06); s.part('vc', 48, -24 + k, .35, rev, swell=16); s.part('hn', 60, -23 + k, -.2, rev + .08, swell=26, legato=1.04); s.part('tp', 56, -21.5 + k, .22, rev, legato=.97); s.part('br', 61, -25 + k, .1, rev); s.part('timp', 47, -23 + k, .1, rev); s.part('cy', 48, -28 + k, 0, rev, drum=True)
def kit(s, k=0, prog=16): s.part('dr', prog, -19 + k, 0, .08, drum=True, vary=2); s.part('bs', 34, -23.5 + k, 0, .02, legato=.92, vary=2)

def title():
    s = Song(84, 30); orch(s); s.part('hp', 46, -26, -.4, .35, vary=8); s.part('ch', 52, -25, 0, .45, swell=30); s.part('fl', 73, -24, .25, .35, swell=14); s.part('gl', 9, -34, .4, .4); s.part('sn', 48, -30, .1, .3, drum=True)
    ci = 'Dadd9 G/D Dadd9 A7'.split(); s.pad('va', 0, ci, 57, vel=55); s.seq('hp', 0, ci, '01234543', .5, 52, vel=62); s.add('hn', tune('-:4 | D4:1.5 G4:.5 B4:2 | A4:3 F#4:1 | E4:4', 0, vel=74)); s.add('gl', tune('A6:4 | B6:4 | F#6:4 | E6:4', 0, vel=60)); s.bass('vc', 0, ci, [(0, 4, 0)], 38, vel=60)
    # 独奏 → 弦
    s.add('fl', tune(TA, 16, vel=84)); s.add('hn', tune(TA2, 48, -12, 92)); s.add('vn', tune(TA2, 48, vel=84)); s.pad('va', 4, CA, 60, vel=60); s.pad('va', 12, CA2, 60, vel=72)
    s.seq('hp', 4, CA + CA2, '01234543', .5, 50, vel=66); s.bass('vc', 4, CA, [(0, 4, 0)], 38, vel=66); s.bass('vc', 12, CA2, [(0, 2, 0), (2, 2, 1)], 38, vel=80); s.roll('timp', 11, midi('A2'), 4, 25, 85); s.hit('cy', 12, 49, 75)
    # 全奏
    s.roll('timp', 19, midi('A2'), 4, 40, 115); s.hit('cy', 20, 49, 105); s.hit('cy', 24, 49, 90); s.add('vn', tune(TB2, 80, vel=112)); s.add('vn', tune(TB2, 80, vel=92), 12); s.add('tp', tune(TB2, 80, vel=96)); s.pad('ch', 20, CB2, 64, vel=88); s.pad('hn', 20, CB2, 57, vel=90, voices=3); s.pad('va', 20, CB2, 62, vel=90, every=.5); s.bass('vc', 20, CB2, [(0, 1.5, 0), (1.5, .5, 0), (2, 2, 1)], 36, vel=104); s.bass('timp', 20, CB2, [(0, .5, 0), (2, .5, 0), (3.5, .5, 0)], 41, vel=92); s.seq('hp', 20, CB2, '0123456789876543', .25, 50, vel=72)
    s.drum('sn', 20, 8, {38: 'x..oo.x.x..oxooo'}, 60)
    s.pad('va', 28, ['Bb', 'C,A'], 60, vel=76); s.pad('ch', 28, ['Bb', 'C,A'], 62, vel=66); s.add('hn', tune('D4:2 F4:2 | G4:2 E4:2', 112, vel=84)); s.bass('vc', 28, ['Bb', 'C,A'], [(0, 2, 0), (2, 2, 0)], 36, vel=80); s.seq('hp', 28, ['Bb', 'C,A'], '01234567', .5, 50, vel=66); return s

def home():
    s = Song(104, 36); s.part('gt', 24, -24, -.35, .2, vary=7); s.part('hp', 46, -28, .4, .3, vary=7); s.part('fl', 73, -21, .1, .3, swell=12); s.part('ob', 68, -24, -.2, .3, swell=12); s.part('vn', 48, -26, -.3, .35, swell=26); s.part('va', 49, -28, .2, .35, swell=26); s.part('bs', 43, -25, 0, .15); s.part('pz', 45, -27, .3, .25); s.part('gl', 9, -33, .45, .35); s.part('pc', 0, -31, .15, .2, drum=True, vary=4); s.part('hn', 60, -28, -.1, .4, swell=26)
    c = 'G D/F# Em7 Bm7 C G/B Am7 Dsus4,D'.split(); c2 = 'G D/F# Em7 Bm7 C D G G'.split(); m = 'B4:1 D5:1 G5:1.5 F#5:.5 | E5:.5 F#5:.5 D5:2 A4:1 | G4:.5 B4:.5 E5:1.5 D5:.5 B4:1 | D5:2.5 -:.5 B4:.5 D5:.5 |'
    a = m + 'E5:1 G5:1 C6:1 B5:1 | B5:.5 A5:.5 G5:2 D5:1 | E5:1 G5:.5 E5:.5 C5:1 E5:1 | D5:3 -:1'; a2 = m + 'E5:1 G5:1 C6:1 D6:1 | A5:1.5 G5:.5 F#5:1 D5:1 | G5:3 -:1 | -:4'
    allc = c + c2 + CB_G(CB) + CB_G(CB2) + 'Em7 C Am7 Dsus4,D'.split(); s.seq('gt', 0, allc, '02132313', .5, 52, vel=74); s.bass('bs', 0, allc, [(0, 1.8, 0), (2, 1.8, 1)], 34, vel=80); s.pad('va', 0, allc, 60, vel=58, voices=3)
    s.add('fl', tune(a, 0, vel=88)); s.add('ob', tune(a2, 32, vel=88)); s.add('fl', tune('-:8 | G5:3 -:1 | F#5:3 -:1 | E5:2 G5:2 | F#5:2 A5:2 | B5:4 | D6:1 B5:1 G5:1 D5:1', 32, vel=66)); s.seq('pz', 8, c2, '0.12.1.2', .5, 60, vel=70)
    s.add('vn', tune(TB1, 64, -7, 92)); s.add('fl', tune(TB1, 64, 5, 76)); s.add('vn', tune(TB2, 96, -7, 100)); s.add('vn', tune(TB2, 96, 5, 84)); s.add('ob', tune(TB2, 96, -7, 80)); s.pad('hn', 24, CB_G(CB2), 57, vel=74, voices=3); s.seq('hp', 16, allc[16:], '01234543', .5, 55, vel=66)
    s.add('gl', tune('D6:.5 G6:.5 B6:3 | A6:4 | F#6:4 | G6:4 | E6:.5 G6:.5 C7:3 | A6:4 | B6:4 | -:4', 96, vel=66)); s.add('ob', tune('B5:2 G5:2 | E5:2 G5:2 | C5:2 E5:2 | D5:3 -:1', 128, vel=76)); s.drum('pc', 8, 28, {54: 'o.x.o.x.o.x.o.xo', 75: '......o.....o...'}, 62, .25); return s
def tr(ch, k):
    """和音の名前を k 半音ずらす"""
    N = 'C C# D Eb E F F# G Ab A Bb B'.split(); f = lambda x: re.sub(r'^([A-G][#b]?)', lambda m: N[(pc(m[1]) + k) % 12], x); return [','.join('/'.join(f(y) for y in x.split('/')) for x in c.split(',')) for c in ch]
def CB_G(ch): return tr(ch, 5)

def story():
    s = Song(76, 20); s.part('pf', 0, -20, 0, .3, vary=9); s.part('va', 49, -26, .15, .4, swell=30); s.part('vc', 42, -25, .3, .35, swell=18); s.part('vn', 40, -25, -.3, .4, swell=18); s.part('hp', 46, -30, -.4, .4)
    s.add('pf', tune(TA, 0, vel=78)); s.add('pf', tune(TB2, 32, vel=84)); s.add('pf', tune(TB2, 32, -12, 60)); al = CA + CB2 + 'Bm7 GM7 Em7 Asus4,A'.split(); s.seq('pf', 0, al, '0213', .5, 50, vel=54, gate=1.6); s.bass('pf', 0, al, [(0, 3.8, 0)], 38, vel=62); s.pad('va', 4, al[4:], 60, vel=62, voices=3); s.add('vn', tune('F#5:4 | E5:4 | C#5:2 A4:2 | B4:2 D5:2 | D5:4 | E5:2 C#5:2 | F#5:4 | F#5:4', 32, vel=74)); s.bass('vc', 8, al[8:], [(0, 4, 0)], 45, vel=70); s.seq('hp', 8, al[8:16], '01234567', .5, 62, vel=54); s.add('pf', tune('F#5:2 D5:2 | B4:2 D5:2 | G5:2 E5:2 | E5:3 -:1', 64, vel=70)); return s

ROCK = {36: 'X.....x.X.x.....', 38: '....X.......X...', 42: 'x.o.x.o.x.o.x.o.'}; ROCK2 = {36: 'X..x..x.X..x..x.', 38: '....X.......X..o', 46: 'x...x...x...x...'}; DBL = {36: 'x.x.x.x.x.x.x.x.', 38: '....X.......X...', 49: 'x...............', 51: 'x.x.x.x.x.x.x.x.'}
FILL = {38: 'x.xxx.xxxxxxXXXX', 36: 'x...x...x...x...', 47: '........xx......', 45: '..........xx....'}
def groove(s, bar, bars, pat, vel=98):
    s.drum('dr', bar, bars - 1, pat, vel); s.drum('dr', bar + bars - 1, 1, FILL, vel); s.hit('dr', bar, 49, 112)
def battle():
    s = Song(150, 52); orch(s, 0, .2); kit(s); s.part('st', 48, -25, .3, .15, legato=.7, lo=110, vary=3); s.part('gtL', 30, -29, -.75, .06, legato=.85, lo=120, vary=3); s.part('gtR', 29, -29, .75, .06, legato=.85, lo=120, vary=3); s.part('ch', 52, -28, 0, .4, swell=20)
    A = 'Em Em C D Em G Am B'.split(); A2 = 'Em Em C D Em G Am B'.split(); B = 'C D Bm Em C D B B'.split(); C = CB_G(CB); C2 = CB_G(CB[:-2]) + ['G', 'B']; I = 'Em Em C B'.split(); al = I + A + A2 + B + C + C2 + 'Em D C B'.split() + 'Em Em Am B'.split()
    s.seq('st', 0, al, '0010201020102012', .25, 52, vel=88, gate=.8); s.bass('bs', 0, al, [(i * .5, .45, 2 if i in (3, 7) else 0) for i in range(8)], 31, vel=100); s.bass('vc', 0, al, [(0, 1.5, 0), (1.5, 1.5, 0), (3, 1, 0)], 40, vel=88)
    P = [(0, .7), (.75, .7), (1.5, .45), (2, .7), (2.75, .7), (3.5, .45)]
    for g in ('gtL', 'gtR'):
        for i, c in enumerate(al):
            if 4 <= i < 12: continue
            _, r = chord(c); n = near(r, 43); [s.add(g, [(i * 4 + a, d, n, 96), (i * 4 + a, d, n + 7, 90)]) for a, d in P]
    s.add('br', tune('E4:.75 E4:.75 G4:.5 B4:2 | A4:.75 G4:.75 F#4:.5 E4:2 | E4:.75 G4:.75 C5:.5 E5:2 | D#5:2 F#5:2', 0, vel=108)); s.add('tp', tune('E5:.75 E5:.75 G5:.5 B5:2 | A5:.75 G5:.75 F#5:.5 E5:2 | -:4 | B5:4', 0, vel=100)); s.roll('timp', 3, midi('B2'), 4, 50, 118)
    a1 = 'E5:1.5 F#5:.5 G5:1 B5:1 | A5:.5 G5:.5 F#5:.5 G5:.5 E5:2 | G5:1.5 A5:.5 B5:1 C6:1 | A5:1.5 F#5:.5 D5:2 | E5:1.5 F#5:.5 G5:1 B5:1 | D6:1.5 C6:.5 B5:1 G5:1 |'
    s.add('vn', tune(a1 + 'C6:1 B5:.5 A5:.5 E5:1 A5:1 | B5:1 A5:.5 F#5:.5 D#5:2', 16, vel=104)); m = a1 + 'C6:1 B5:.5 A5:.5 C6:1 E6:1 | D#6:2 B5:2'; s.add('tp', tune(m, 48, vel=106)); s.add('vn', tune(m, 48, vel=96)); s.pad('hn', 12, A2, 57, vel=84, voices=3)
    b = 'E5:.5 G5:.5 C6:1.5 B5:.5 G5:1 | F#5:.5 A5:.5 D6:1.5 C6:.5 A5:1 | B5:1 F#5:1 D5:1 F#5:1 | G5:3 E5:.5 F#5:.5 | G5:1 C6:1 E6:1 D6:1 | C6:.5 B5:.5 A5:1 D6:2 | B5:1.5 C6:.5 B5:1 A5:1 | F#5:2 D#5:2'; s.add('vn', tune(b, 80, vel=108)); s.add('hn', tune(b, 80, -12, 100)); s.pad('va', 20, B, 62, vel=80); s.pad('ch', 20, B, 64, vel=78)
    s.add('vn', tune(TB1, 112, 5, 112)); s.add('tp', tune(TB1, 112, -7, 100)); s.add('vn', tune(TB3, 144, 5, 116)); s.add('tp', tune(TB3, 144, -7, 104)); s.add('hn', tune(TB3, 144, -19, 104)); s.pad('ch', 28, C + C2, 64, vel=88); s.pad('va', 28, C + C2, 62, vel=88)
    s.add('br', tune('E4:.75 E4:.75 G4:.5 B4:2 | D4:.75 F#4:.75 A4:.5 D5:2 | C4:.75 E4:.75 G4:.5 C5:2 | B4:2 D#5:2', 176, vel=108)); s.add('vn', tune('E5:.5 G5:.5 B5:.5 E6:.5 D6:1 B5:1 | A5:.5 F#5:.5 D5:.5 A5:.5 F#5:2 | G5:.5 E5:.5 C5:.5 G5:.5 E5:2 | D#5:.5 F#5:.5 B5:.5 D#6:.5 F#6:2', 176, vel=100)); s.pad('hn', 48, 'Em Em Am B'.split(), 57, vel=90, voices=3)
    groove(s, 0, 4, ROCK); groove(s, 4, 8, ROCK); groove(s, 12, 8, ROCK); groove(s, 20, 8, ROCK2); groove(s, 28, 8, DBL, 92); groove(s, 36, 8, DBL, 96); groove(s, 44, 4, ROCK2); s.drum('dr', 48, 3, {41: 'X..x..x.x..x..x.', 45: '....x.......x.xx'}, 100); s.drum('dr', 51, 1, FILL, 100); return s

def battle2():
    s = Song(140, 48, 2); orch(s, 0, .28); kit(s, -1); s.part('st', 48, -24, .25, .2, legato=.7, lo=100, vary=3); s.part('ch', 52, -24, 0, .45, swell=24); s.part('or', 19, -30, 0, .35); s.part('tk', 116, -24, 0, .25, vary=3); s.part('gt', 30, -30, .6, .06, legato=.85, lo=120); s.part('tb', 14, -31, -.4, .5)
    A = 'Cm Ab Fm G Cm Eb Ab G'.split(); B = 'Fm Cm Db G Fm Ab Db G'.split(); D = 'Cm Db Cm Db Fm G Ab G'.split(); al = A[:4] + A + A + B + B + D + 'Cm Ab Fm G'.split()
    s.seq('st', 0, al, '0020010200200102', .25, 48, vel=92, gate=.8); s.bass('vc', 0, al, [(0, 1.5, 0), (1.5, 1.5, 0), (3, 1, 0)], 36, vel=96); s.bass('bs', 4, al[4:], [(0, .7, 0), (.75, .7, 0), (1.5, .5, 0), (2, .7, 0), (2.75, .7, 0), (3.5, .5, 2)], 36, vel=100); s.bass('tk', 0, al, [(0, .5, 0), (1.5, .5, 0), (3, .5, 0)], 48, vel=104)
    a = 'C5:2 G5:2 | Ab5:1.5 G5:.5 Eb5:2 | F5:1 Ab5:1 C6:1 Ab5:1 | G5:1.5 F5:.5 D5:2 | C5:1 D5:.5 Eb5:.5 G5:2 | Bb5:1.5 Ab5:.5 G5:1 Eb5:1 | C6:1.5 Bb5:.5 Ab5:1 Eb5:1 | G5:3 B4:1'; s.add('hn br', tune(a, 16, -12, 104)); s.pad('va', 4, A, 62, vel=74); s.add('vn', tune(a, 48, vel=108)); s.add('vn', tune(a, 48, -12, 90)); s.pad('hn', 12, A, 55, vel=86, voices=3); s.pad('ch', 12, A, 62, vel=78)
    b = 'Ab5:1 G5:.5 F5:.5 C5:2 | G5:1 Eb5:1 C5:2 | F5:1.5 Ab5:.5 Db6:2 | B5:2 G5:2 | C6:1 Ab5:1 F5:1 Ab5:1 | C6:1.5 Eb6:.5 C6:2 | Db6:1 C6:.5 Ab5:.5 F5:1 Ab5:1 | G5:2 B5:2'; s.pad('ch', 20, B + B, 63, vel=96); s.pad('or', 20, B + B, 60, vel=80); s.add('ch', tune(b, 80, vel=104)); s.add('vn', tune(b, 112, vel=112)); s.add('tp', tune(b, 112, vel=100)); s.pad('va', 20, B + B, 58, vel=86, every=.5)
    s.pad('br', 36, D, 55, vel=96, every=2., voices=3); s.add('vn', tune('G5:2 Eb5:2 | F5:2 Ab5:2 | G5:1 Eb5:1 C6:2 | Ab5:2 Db6:2 | C6:2 Ab5:1 F5:1 | D5:1 G5:1 B5:2 | C6:2 Eb6:2 | D6:4', 144, vel=104)); [s.hit('tb', b_, midi('C4'), 90, d=4.) for b_ in (0, 4, 12, 20, 28, 36, 44)]
    for i, c in enumerate(al):
        if i >= 12: n = near(chord(c)[1], 41); [s.add('gt', [(i * 4 + q, .6, n, 94), (i * 4 + q, .6, n + 7, 88)]) for q in (0, .75, 1.5, 2, 2.75, 3.5)]
    s.roll('timp', 3, midi('G2'), 4, 40, 115); s.drum('dr', 4, 7, {36: 'X.....x...x.....', 42: 'o.o.o.o.o.o.o.o.', 38: '........X.......'}, 94); s.drum('dr', 11, 1, FILL, 96); groove(s, 12, 8, ROCK2, 96); groove(s, 20, 8, {36: 'X.....x...x.....', 38: '........X.......', 51: 'x.x.x.x.x.x.x.x.'}, 96); groove(s, 28, 8, ROCK2, 100); groove(s, 36, 8, DBL, 92); s.drum('dr', 44, 3, {41: 'X..x..x.x..x..x.'}, 100); s.drum('dr', 47, 1, FILL, 98); return s

def boss():
    s = Song(164, 52, 3); orch(s, 0, .22); kit(s); s.part('st', 48, -23, .3, .15, legato=.7, lo=100, vary=3); s.part('ch', 52, -23, 0, .4, swell=18); s.part('or', 19, -28, 0, .3); s.part('tk', 116, -25, 0, .22, vary=3); s.part('gtL', 30, -27, -.75, .05, legato=.85, lo=120, vary=3); s.part('gtR', 30, -27.5, .75, .05, legato=.85, lo=120, vary=3); s.part('tb', 14, -31, -.4, .5)
    A = 'Dm Dm Bb A Dm Gm Bb A'.split(); B = 'Gm C F Bb Gm A Dm A'.split(); D = 'Dm Eb Dm Eb Gm A Bb A'.split(); al = 'Dm Dm Eb A'.split() + A + A + B + B + D + A
    s.seq('st', 0, al, '0012001200120123', .25, 50, vel=94, gate=.8); s.bass('bs', 0, al, [(i * .5, .45, 0) for i in range(8)], 36, vel=104); s.bass('vc', 0, al, [(0, .75, 0), (.75, .75, 0), (1.5, .5, 0), (2, .75, 0), (2.75, .75, 0), (3.5, .5, 0)], 38, vel=94)
    for i, c in enumerate(al): n = near(chord(c)[1], 42); [s.add(g, [(i * 4 + q, d, n, 98), (i * 4 + q, d, n + 7, 90)]) for g in ('gtL', 'gtR') for q, d in ((0, .45), (.5, .2), (.75, .7), (1.5, .45), (2, .45), (2.5, .2), (2.75, .7), (3.5, .45))]
    s.add('br', tune('D4:.75 D4:.75 F4:.5 A4:2 | D4:.75 D4:.75 F4:.5 G4:1 F4:1 | Eb4:.75 G4:.75 Bb4:.5 Eb5:2 | C#5:4', 0, vel=112)); s.pad('or', 0, al[:4], 57, vel=92); s.pad('ch', 0, al[:4], 62, vel=100, every=2.); s.roll('timp', 3, midi('A2'), 4, 50, 120)
    a = 'D5:.75 D5:.75 F5:.5 A5:2 | G5:.75 F5:.75 E5:.5 D5:2 | F5:.75 G5:.75 Bb5:.5 D6:2 | C#6:1 A5:1 E5:1 C#5:1 | D5:.75 D5:.75 F5:.5 A5:1 D6:1 | Bb5:.75 A5:.75 G5:.5 D5:2 | F5:1 Bb5:1 D6:1 F6:1 | E6:1.5 C#6:.5 A5:2'; s.add('tp', tune(a, 16, vel=108)); s.add('hn', tune(a, 16, -12, 104)); s.add('vn', tune(a, 48, vel=112)); s.add('tp', tune(a, 48, vel=96)); s.pad('ch', 12, A, 62, vel=92, every=2.); s.pad('va', 4, A + A, 60, vel=80, every=.5)
    b = 'D5:2 G5:2 | E5:2 G5:1 C6:1 | A5:3 G5:1 | F5:2 D5:2 | G5:2 Bb5:2 | A5:2 C#6:2 | D6:3 A5:1 | C#6:2 E6:2'; s.add('ch', tune(b, 80, vel=112)); s.pad('or', 20, B + B, 58, vel=88); s.pad('ch', 28, B, 62, vel=94); s.add('vn', tune(b, 112, vel=114)); s.add('vn', tune(b, 112, 12, 96)); s.add('hn', tune(b, 112, -12, 108)); s.pad('br', 28, B, 55, vel=88, voices=3, every=2.); s.add('tp', tune('-:2 D5:.5 G5:.5 Bb5:1 | -:2 C5:.5 E5:.5 G5:1 | -:2 C5:.5 F5:.5 A5:1 | -:2 Bb4:.5 D5:.5 F5:1 | -:2 D5:.5 G5:.5 Bb5:1 | -:2 E5:.5 A5:.5 C#6:1 | -:2 F5:.5 A5:.5 D6:1 | -:2 E5:.5 A5:.5 C#6:1', 112, vel=100))
    s.add('hn br', tune('A4:2 D5:2 | Bb4:2 Eb5:2 | A4:1 D5:1 F5:2 | G5:2 Eb5:2 | Bb5:2 G5:1 D5:1 | C#5:1 E5:1 A5:2 | D6:2 Bb5:2 | A5:4', 144, -12, 108)); s.pad('va', 36, D, 64, vel=92, every=.25); s.pad('ch', 36, D, 60, vel=84); s.add('vn', tune(a, 176, vel=114)); s.add('vn', tune(a, 176, 12, 92)); s.add('br', tune(a, 176, -12, 106)); s.pad('ch', 44, A, 64, vel=100, every=2.); s.pad('or', 44, A, 58, vel=84); [s.hit('tb', q, midi('D4'), 92, d=4.) for q in (0, 4, 12, 20, 28, 36, 44)]
    s.bass('tk', 0, al, [(0, .5, 0), (.75, .5, 0), (1.5, .5, 0), (2.5, .5, 0), (3, .5, 0)], 48, vel=104); s.drum('dr', 0, 3, {49: 'X...............', 41: 'X..X..X.X..X..X.'}, 104); s.drum('dr', 3, 1, FILL, 104); groove(s, 4, 8, ROCK2); groove(s, 12, 8, DBL, 98); groove(s, 20, 8, {36: 'X.....x...x.....', 38: '........X.......', 51: 'x.x.x.x.x.x.x.x.'}, 98); groove(s, 28, 8, DBL, 102); groove(s, 36, 8, ROCK, 98); groove(s, 44, 8, DBL, 104); return s

def last():
    s = Song(156, 64, 4); orch(s, 0, .28); kit(s, -.5); s.part('st', 48, -24, .3, .18, legato=.7, lo=100, vary=3); s.part('ch', 52, -22, 0, .45, swell=18); s.part('or', 19, -26, 0, .35); s.part('tk', 116, -26, 0, .25, vary=3); s.part('gtL', 30, -28, -.75, .05, legato=.85, lo=120, vary=3); s.part('gtR', 29, -28, .75, .05, legato=.85, lo=120, vary=3); s.part('tb', 14, -30, -.4, .5); s.part('hp', 46, -29, -.4, .3)
    I = 'Bm G Em F# Bm G Em F#'.split(); A = 'Bm G A F# Bm Em G F#'.split(); M = 'Em F# Bm A Em F# G A'.split(); al = I + A + A + M + CA + CA2 + CB + CB[:-2] + ['Bm', 'F#']
    # 序: オルガンと合唱
    s.pad('or', 0, I, 59, vel=92); s.add('ch', tune('F#5:2 B4:2 | D5:3 C#5:1 | B4:2 E5:2 | C#5:4 | F#5:2 B5:2 | B5:3 A5:1 | G5:2 E5:2 | F#5:2 A#5:2', 0, vel=104)); s.pad('ch', 0, I, 60, vel=84); s.bass('tk', 0, I, [(0, .5, 0), (1.5, .5, 0), (3, .5, 0)], 47, vel=108); s.roll('timp', 7, midi('F#2'), 4, 50, 122)
    s.seq('st', 4, al[4:32], '0012001200120123', .25, 47, vel=92, gate=.8); s.seq('st', 32, al[32:], '0102010201020123', .25, 55, vel=86, gate=.8); s.bass('vc', 0, al, [(0, 1.5, 0), (1.5, 1.5, 0), (3, 1, 0)], 38, vel=98); s.bass('bs', 8, al[8:], [(i * .5, .45, 2 if i == 7 else 0) for i in range(8)], 34, vel=102)
    for i, c in enumerate(al):
        if 8 <= i < 32 or i >= 48: n = near(chord(c)[1], 41); [s.add(g, [(i * 4 + q, d, n, 96), (i * 4 + q, d, n + 7, 90)]) for g in ('gtL', 'gtR') for q, d in ((0, .7), (.75, .7), (1.5, .45), (2, .7), (2.75, .7), (3.5, .45))]
    a = 'F#5:1.5 B5:.5 D6:1 C#6:.5 B5:.5 | D6:1 B5:1 G5:2 | C#6:1.5 B5:.5 A5:1 E5:1 | A#5:2 C#6:2 | D6:1.5 C#6:.5 B5:1 F#5:1 | G5:1 B5:1 E6:2 | D6:1 B5:.5 G5:.5 D5:1 G5:1 | F#5:2 A#5:2'; s.add('vn', tune(a, 32, vel=110)); s.add('hn', tune(a, 32, -12, 98)); s.add('tp', tune(a, 64, vel=106)); s.add('vn', tune(a, 64, vel=106)); s.pad('ch', 16, A, 62, vel=96, every=2.); s.pad('va', 8, A + A, 60, vel=80, every=.5)
    s.add('br hn', tune('B4:1 E5:1 G5:2 | F#5:1 C#5:1 A#4:2 | B4:1 D5:1 F#5:2 | E5:3 C#5:1 | E5:1 G5:1 B5:2 | A#5:1 F#5:1 C#6:2 | B5:2 D6:2 | C#6:2 E6:2', 96, -12, 108)); s.pad('ch', 24, M, 63, vel=100); s.pad('va', 24, M, 62, vel=92, every=.25); s.pad('or', 24, M, 57, vel=80)
    # 主題が長調で帰ってくる
    s.add('hn', tune(TA, 128, vel=108)); s.add('vn', tune(TA, 128, vel=88)); s.add('vn', tune(TA2, 160, vel=110)); s.add('tp', tune(TA2, 160, vel=100)); s.pad('va', 32, CA + CA2, 62, vel=84); s.pad('ch', 40, CA2, 62, vel=84); s.seq('hp', 32, CA + CA2, '01234543', .5, 55, vel=72)
    s.add('vn', tune(TB1, 192, vel=116)); s.add('vn', tune(TB1, 192, 12, 98)); s.add('tp', tune(TB1, 192, vel=104)); e = TB.rsplit('|', 1)[0] + '| D6:2 C#6:1 B5:1 | A#5:2 F#5:2'; s.add('vn', tune(e, 224, vel=118)); s.add('vn', tune(e, 224, 12, 100)); s.add('tp', tune(e, 224, vel=106)); s.add('hn', tune(e, 224, -12, 108)); s.pad('ch', 48, al[48:], 66, vel=106); s.pad('or', 48, al[48:], 59, vel=80); s.pad('br', 48, al[48:], 57, vel=88, voices=3, every=2.); s.pad('va', 48, al[48:], 62, vel=92)
    [s.hit('tb', q, midi('B3' if q < 32 else 'D4'), 92, d=4.) for q in (0, 4, 8, 16, 24, 32, 48, 56)]; [s.hit('cy', q, 49, 105) for q in (0, 4)]; s.drum('dr', 7, 1, FILL, 104); groove(s, 8, 8, ROCK2); groove(s, 16, 8, DBL, 98); groove(s, 24, 8, ROCK, 98); groove(s, 32, 8, {36: 'X.......x.......', 38: '........x.......', 42: 'o.x.o.x.o.x.o.x.'}, 88); groove(s, 40, 8, ROCK2, 96); groove(s, 48, 8, DBL, 98); groove(s, 56, 8, DBL, 102); return s

def result():
    s = Song(126, 16, 5); orch(s, 0, .28); s.part('sn', 48, -27, .1, .25, drum=True, vary=3); s.part('pz', 45, -26, .3, .25); s.part('gl', 9, -31, .4, .35); s.part('hp', 46, -29, -.4, .3); al = CB + CB2
    s.add('hn', tune(TB1, 0, -12, 96)); s.add('vn', tune(TB1, 0, vel=88)); s.add('tp', tune(TB2, 32, vel=100)); s.add('vn', tune(TB2, 32, vel=100)); s.add('gl', tune(TB2, 32, 12, 70)); s.pad('va', 0, al, 61, vel=74); s.seq('pz', 0, al, '0.12.1.2', .5, 57, vel=80); s.bass('vc', 0, al, [(0, 1, 0), (2, 1, 1)], 38, vel=92); s.bass('timp', 8, CB2, [(0, .5, 0), (3, .5, 0)], 41, vel=80); s.pad('hn', 8, CB2, 57, vel=80, voices=3); s.drum('sn', 0, 16, {38: 'x..ox.ooX..ox.oo'}, 70); s.seq('hp', 0, al, '01234543', .5, 55, vel=70); s.hit('cy', 0, 49, 80); s.hit('cy', 8, 49, 95); return s
def victory():
    s = Song(132, 5, 6); orch(s, 0, .32); s.part('ch', 52, -25, 0, .45); s.part('sn', 48, -26, .1, .3, drum=True); m = 'A4:.333 A4:.333 A4:.334 D5:1 F#5:1 A5:1 | Bb5:1.5 A5:.5 F5:2 | G5:1.5 A5:.5 C6:2 | D6:4'; c = 'D Bb C D D'.split()
    s.add('tp vn', tune(m, 0, vel=112)); s.add('hn', tune(m, 0, -12, 108)); s.pad('br', 0, c[:4], 57, vel=100); s.pad('ch', 1, c[1:4], 64, vel=96); s.pad('va', 0, c[:4], 62, vel=96); s.bass('vc', 0, c[:4], [(0, 4, 0)], 38, vel=104); s.roll('timp', 2, midi('A2'), 4, 40, 120); s.hit('timp', 3, midi('D3'), 124); s.hit('cy', 0, 49, 100); s.hit('cy', 3, 49, 118); s.drum('sn', 0, 3, {38: 'x..xx.x.x..xxxxx'}, 84); return s
def defeat():
    s = Song(66, 4, 7); s.part('vc', 42, -20, .1, .4, swell=18); s.part('va', 49, -25, -.2, .45, swell=30); s.part('pf', 0, -24, 0, .4, vary=9); c = 'Dm Bb Gm A,Dm'.split(); s.add('vc', tune('F4:1 E4:1 D4:2 | D4:1 C4:1 Bb3:2 | Bb3:1 A3:1 G3:2 | E4:2 D4:2', 0, vel=92)); s.pad('va', 0, c, 58, vel=66); s.seq('pf', 0, c[:3], '0123', .5, 50, vel=58, gate=1.8); s.bass('pf', 0, c, [(0, 2, 0), (2, 2, 0)], 38, vel=60); return s

ALL = dict(title=title, home=home, story=story, battle=battle, battle2=battle2, boss=boss, last=last, result=result, victory=victory, defeat=defeat); ONCE = ('victory', 'defeat')
def one(a):
    name, out = a; s = ALL[name](); loop = name not in ONCE; x = s.render(loop, lufs=-20 if name in ('story', 'defeat') else -18 if name == 'home' else -16); n = len(x); PRE = SR // 4
    y = np.vstack([x[-PRE:], x, x[:PRE]]) if loop else x; w = f'{out}/{name}.wav'
    for z, f, o in ((x, 'ogg', ['-c:a', 'libvorbis', '-q:a', '3']), (y, 'mp3', ['-c:a', 'libmp3lame', '-b:a', '112k'])): wavfile.write(w, SR, (z * 32767).astype('<i2')); os.makedirs(f'{out}/{f}', exist_ok=True); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, *o, '-map_metadata', '-1', f'{out}/{f}/{name}.{f}'], check=True)
    wavfile.write(w, SR, (x * 32767).astype('<i2')); print(f'{name}: {n / SR:.1f}秒 最大 {np.abs(x).max():.2f}', flush=True); return name, n / SR if loop else 0
if __name__ == '__main__':
    out = sys.argv[1]; ids = sys.argv[2:] or list(ALL); os.makedirs(out, exist_ok=True)
    from multiprocessing import Pool
    with Pool(min(4, len(ids))) as p: p.map(one, [(i, out) for i in ids], 1)
    # くり返しの長さ（秒）。0 は1回だけの曲
    import json; L = {n: 0 if n in ONCE else (lambda s: int(round(s.len * 60 / s.bpm * SR)) / SR)(f()) for n, f in ALL.items()}; json.dump(L, open(f'{out}/mp3/loops.json', 'w'), indent=1)
