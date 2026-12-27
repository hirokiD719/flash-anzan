"""見出しの書体（Kaisei Decol Bold, OFL）と、本文の書体のブラウザ版（M PLUS Rounded 1c）から、ゲームで使う字だけを取り出す。 python font.py KaiseiDecol_700Bold.ttf   要 fonttools, brotli"""
import glob, os, sys
from fontTools import subset
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, '../..')
t = ''.join(open(f, encoding='utf-8').read() for f in glob.glob(os.path.join(G, 'Assets/Scripts/**/*.cs'), recursive=True) + glob.glob(os.path.join(G, 'Tools/WebPreview/wwwroot/*.js')) + glob.glob(os.path.join(G, 'Tools/WebPreview/wwwroot/index.html')))
t = ''.join(sorted({c for c in t if c >= ' '} | {chr(i) for r in ((0x20, 0x7f), (0x3041, 0x3097), (0x30a1, 0x30fd)) for i in range(*r)} | set('　、。「」『』！？ー〜…・％＋')))
for src, flavor, out in ((sys.argv[1], None, 'Assets/Resources/Fonts/KaiseiDecol-Bold.ttf'), (sys.argv[1], 'woff2', 'Tools/WebPreview/wwwroot/kaisei.woff2'), (os.path.join(G, 'Assets/Resources/Fonts/MPLUSRounded1c-ExtraBold.ttf'), 'woff2', 'Tools/WebPreview/wwwroot/font.woff2')):
    o = subset.Options(); o.flavor = flavor; o.name_IDs = ['*']; o.notdef_outline = True; f = subset.load_font(src, o); s = subset.Subsetter(o); s.populate(text=t); s.subset(f); p = os.path.join(G, out); subset.save_font(f, p, o); print(out, os.path.getsize(p) // 1024, 'KB', len(t), '字')
