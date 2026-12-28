"""公開するフォルダの chars/ と ui/ の png を webp に直す（同じ絵は、前に直したものを使い回す）。 python3 shrink.py フォルダ   要 pillow"""
import glob, hashlib, os, shutil, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'obj', 'webp')
def one(f):
    ui = os.path.basename(os.path.dirname(f)) == 'ui'; q = 92 if ui else 88; c = os.path.join(CACHE, hashlib.sha256(open(f, 'rb').read() + bytes([q])).hexdigest() + '.webp')
    if not os.path.exists(c): m = Image.open(f); m = m if ui else m.convert('RGB'); m.save(c + '.part', 'WEBP', quality=q, method=4); os.replace(c + '.part', c)
    shutil.copyfile(c, f[:-4] + '.webp'); os.remove(f); return os.path.getsize(c)
if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True); fs = [f for d in ('chars', 'ui') for f in glob.glob(os.path.join(sys.argv[1], d, '*.png'))]
    with ProcessPoolExecutor() as p: print('webp:', len(fs), '枚', sum(p.map(one, fs)) // 1024, 'KB')
    for d in ('illust', 'ui'):  # 一覧に大きさも書く。ゲームは、絵が届く前から場所を決められる
        n = sorted(glob.glob(os.path.join(sys.argv[1], d, '*.webp'))); open(os.path.join(sys.argv[1], d, 'list.txt'), 'w').write(''.join('%s %d %d\n' % ((os.path.basename(f),) + Image.open(f).size) for f in n))
