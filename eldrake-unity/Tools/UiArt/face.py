"""札に使う顔まわりの絵（_face）と、技の帯に使う横長の絵（_cut）を、立ち絵から切り出す。使い方: python face.py [id …]（id を書くと、その人だけ。立ち絵を取りこみ直したら、もう一度）"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PNG, WEB, SIZE = ROOT / 'Assets/Resources/Illust', ROOT / 'Tools/WebPreview/illust', 320
# 顔の中心の横、切り出しの上のはし、1辺。どれも立ち絵の高さを1とした割合
CUT = dict(allen=(.330, -.015, .29), mirei=(.250, -.012, .32), fio=(.232, .0, .32), gald=(.360, -.012, .335), riese=(.285, .02, .31), toto=(.242, -.005, .32),
           igna=(.295, -.005, .33), nox=(.300, .0, .345), valerie=(.330, -.012, .30), celes=(.340, -.012, .29), luxia=(.300, .0, .32), shion=(.253, -.012, .28), kai=(.308, -.01, .30), ordo=(.336, .04, .28), iris=(.317, .072, .25), amane=(.335, .115, .27), shishiri=(.325, .085, .27), mei=(.355, .055, .29), sylvie=(.322, .055, .25), lumie=(.297, .115, .25), cocotte=(.308, .02, .30), kureha=(.262, .035, .27), momoha=(.349, -.01, .27), komame=(.322, .045, .28), coral=(.318, .035, .27), nerine=(.338, .085, .26), rosetta=(.372, .065, .29), gateau=(.298, -.012, .27), vulka=(.578, -.01, .56), melvie=(.61, -.01, .56), nidra=(.63, -.01, .56), solaris=(.635, -.01, .60), zephyr=(.63, -.01, .56), miel=(.71, -.01, .52))
EYES = dict(kai=.02, ordo=.0, iris=.0, amane=.18, shishiri=.13, mei=.16, sylvie=.04, lumie=.03, cocotte=.15, kureha=.23, momoha=.08, komame=.08, coral=.16, nerine=.22, nox=.30, toto=.24, gald=.06, vulka=.10, melvie=.18, nidra=.12, solaris=.18, zephyr=.14, rosetta=.16, gateau=.16, miel=.14)  # 帯の絵の上のはし（1辺の割合）。帽子が高い人は下げる
for who, (cx, top, side) in CUT.items():
    if sys.argv[1:] and who not in sys.argv[1:]: continue
    im = Image.open(PNG / f'{who}.png').convert('RGBA'); h = im.height; s = round(side * h); x, y = round(cx * h - s / 2), round(top * h)
    im.crop((x, y, x + s, y + s)).resize((SIZE, SIZE), Image.LANCZOS).save(PNG / f'{who}_face.png', optimize=True)
    # 帯: 目元を中心に横長に切り、左右のはしは帯に溶けこませる
    ch, cw = round(s * .62), round(s * .62 * 1.8); cy = y + round(s * EYES.get(who, .14)); cut = im.crop((round(cx * h - cw / 2), cy, round(cx * h - cw / 2) + cw, cy + ch)).resize((504, 280), Image.LANCZOS)
    a = np.array(cut).astype(float); t = np.arange(504) / 504; a[..., 3] *= np.clip(np.minimum(t, 1 - t) / .14, 0, 1); cut = Image.fromarray(a.astype('uint8')); cut.save(PNG / f'{who}_cut.png', optimize=True); cut.save(WEB / f'{who}_cut.webp', quality=88, alpha_quality=95, method=6)
    Image.open(PNG / f'{who}_face.png').save(WEB / f'{who}_face.webp', quality=88, alpha_quality=95, method=6)
