"""立ち絵の取りこみ。背景が透明の PNG のふちを整え、Unity 用の PNG と Web 用の WebP を作る。
使い方: python illust.py allen=もとの画像.png mirei=…   ふちに光が残るときは mirei=絵.png@110 のように強める。弓の弦が途切れるときは igna=絵.png+ のように + をつける。（引数なしなら、今の PNG から WebP だけ作り直す）
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
PNG, WEB = ROOT / 'Assets/Resources/Illust', ROOT / 'Tools/WebPreview/illust'


def clean(path, low, fine=False):
    a = np.array(Image.open(path).convert('RGBA')).astype(float)
    al = np.clip((a[..., 3] - low) / (246 - low), 0, 1) * 255  # うすい光のにじみを消し、体は完全に不透明にする
    big = Image.fromarray(((al > 128) * 255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(9))
    keep = np.array(big) > 0
    if fine:  # 弓の弦のような細い線を残す。体から細くつながっている所をたどる
        line = al > 24
        while True:
            more = line & (np.array(Image.fromarray(keep).convert('L').filter(ImageFilter.MaxFilter(3))) > 0) | keep
            if (more == keep).all(): break
            keep = more
    al[~keep] = 0  # 離れたごみ
    a[al == 0, :3] = a[al > 250, :3].mean(0)
    a[..., 3] = al
    return Image.fromarray(a.astype('uint8')).crop(Image.fromarray(((al > 40) * 255).astype('uint8')).getbbox())


PNG.mkdir(parents=True, exist_ok=True)
WEB.mkdir(parents=True, exist_ok=True)
for arg in sys.argv[1:]:
    who, src = arg.split('=', 1)
    src, _, low = src.partition('@')
    clean(src.rstrip('+'), int(low or 14), src.endswith('+')).save(PNG / f'{who}.png', optimize=True)
for p in [PNG / (a.split('=')[0] + '.png') for a in sys.argv[1:]] or sorted(PNG.glob('*.png')):
    out = WEB / f'{p.stem}.webp'
    Image.open(p).save(out, quality=88, alpha_quality=95, method=6)
    print(p.stem, Image.open(p).size, f'{p.stat().st_size >> 10}KB -> {out.stat().st_size >> 10}KB')
