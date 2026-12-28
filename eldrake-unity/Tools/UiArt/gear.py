"""ふつうの装備の絵を、もとのシート4枚から切り出す。Unity 用の PNG と Web 用の WebP（どちらも 192px の正方形）を作る。
使い方: python gear.py 剣と斧.png 双剣と槍.png 弓と杖.png 盾と護符.png
シートは 1536x1024 の透明な背景。左から地方の順（森 炎鉱 霜 白亜 黒城 天翼）に6つ、上下2段。護符だけは効果の順に7つ。
"""
import sys
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]
PNG, WEB, N = ROOT / 'Assets/Resources/Illust', ROOT / 'Tools/WebPreview/illust', 192
# 段ごとの名前、列の数、かたむき。武器の番号は WeaponType の順（剣 斧 双剣 槍 弓 杖）
rows = [('arm{0}_0', 6, 38), ('arm{0}_1', 6, 32), ('arm{0}_2', 6, 0), ('arm{0}_3', 6, 38), ('arm{0}_4', 6, 0), ('arm{0}_5', 6, 32), ('mail{0}', 6, 0), ('amu{0}', 7, 0)]
for k, (name, cols, turn) in enumerate(rows):
    sheet = Image.open(sys.argv[1 + k // 2]).convert('RGBA'); w, h = sheet.width / cols, sheet.height // 2
    for i in range(cols):
        m = sheet.crop((round(i * w), k % 2 * h, round((i + 1) * w), (k % 2 + 1) * h)); a = m.getchannel('A').point(lambda v: 0 if v < 14 else min(255, round(v * 1.01))); m.putalpha(a)
        m = m.crop(a.point(lambda v: 255 * (v > 40)).getbbox())
        if turn: m = m.rotate(-turn, Image.BICUBIC, expand=True); m = m.crop(m.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox())
        s = (N - 6) / max(m.size); m = m.resize((round(m.width * s), round(m.height * s)), Image.LANCZOS)
        o = Image.new('RGBA', (N, N)); o.paste(m, ((N - m.width) // 2, (N - m.height) // 2)); f = name.format(i + (cols == 6)); o.save(PNG / f'{f}.png', optimize=True); o.save(WEB / f'{f}.webp', quality=86, alpha_quality=90, method=6)
