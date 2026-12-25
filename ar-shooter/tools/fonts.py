"""画面で使う文字だけを取り出して、軽いフォントにする。
使いかた: python3 tools/fonts.py <MochiyPopOne-Regular.ttf と PottaOne-Regular.ttf があるフォルダ>
文を足して新しい漢字を使ったら、もう一度動かす。元のフォントは Google Fonts（SIL Open Font License 1.1）。
"""
import glob, sys, re
from fontTools import subset
from fontTools.ttLib import TTFont
src = sys.argv[1]
used = set(''.join(open(f, encoding='utf8').read() for f in glob.glob('*.js') + glob.glob('*.html')))
used |= {chr(c) for r in ((0x20, 0x7f), (0x3000, 0x3100), (0xff01, 0xff5f)) for c in range(*r)}
level1 = {bytes([a, b]).decode('euc_jp', 'ignore') for a in range(0xb0, 0xd0) for b in range(0xa1, 0xff)} - {''}
def make(name, chars, out):
    f = TTFont(f'{src}/{name}-Regular.ttf'); have = set(map(chr, f.getBestCmap())); chars = {c for c in chars if len(c) == 1 and c in have and ord(c) > 31}
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'palt', 'vert']; o.name_IDs = ['*']; s = subset.Subsetter(o); s.populate(text=''.join(chars)); s.subset(f); subset.save_font(f, f'fonts/{out}.woff2', o)
    return chars
a = make('MochiyPopOne', used, 'pop'); make('PottaOne', used, 'head')
b = make('MochiyPopOne', level1 - a, 'names')     # 名前に使われそうな、残りの漢字。いる時だけ読みこむ
def ranges(cs):
    out = []
    for c in sorted(map(ord, cs)):
        if out and out[-1][1] == c - 1: out[-1][1] = c
        else: out.append([c, c])
    return ','.join(f'U+{x:X}' + (f'-{y:X}' if y > x else '') for x, y in out)
open('fonts/fonts.css', 'w').write(f"""/* tools/fonts.py で作る。Mochiy Pop One / Potta One（SIL Open Font License 1.1、LICENSE.txt） */
@font-face{{font-family:Pop;src:url(pop.woff2) format("woff2");font-weight:100 900;font-display:block}}
@font-face{{font-family:Pop;src:url(names.woff2) format("woff2");font-weight:100 900;font-display:swap;unicode-range:{ranges(b)}}}
@font-face{{font-family:Head;src:url(head.woff2) format("woff2");font-weight:100 900;font-display:block}}
""")
print(len(a), len(b))
