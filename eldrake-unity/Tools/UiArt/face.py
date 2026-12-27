"""仲間の札に使う顔まわりの絵を、立ち絵から切り出す。使い方: python face.py（立ち絵を取りこみ直したら、もう一度）"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PNG, WEB, SIZE = ROOT / 'Assets/Resources/Illust', ROOT / 'Tools/WebPreview/illust', 320
# 顔の中心の横、切り出しの上のはし、1辺。どれも立ち絵の高さを1とした割合
CUT = dict(allen=(.330, -.015, .29), mirei=(.250, -.012, .32), fio=(.232, .0, .32), gald=(.360, -.012, .335), riese=(.285, .02, .31), toto=(.242, -.005, .32),
           igna=(.295, -.005, .33), nox=(.300, .0, .345), valerie=(.330, -.012, .30), celes=(.340, -.012, .29), luxia=(.300, .0, .32), shion=(.253, -.012, .28))
for who, (cx, top, side) in CUT.items():
    im = Image.open(PNG / f'{who}.png').convert('RGBA'); h = im.height; s = round(side * h); x, y = round(cx * h - s / 2), round(top * h)
    im.crop((x, y, x + s, y + s)).resize((SIZE, SIZE), Image.LANCZOS).save(PNG / f'{who}_face.png', optimize=True)
    Image.open(PNG / f'{who}_face.png').save(WEB / f'{who}_face.webp', quality=88, alpha_quality=95, method=6)
