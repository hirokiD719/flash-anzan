# ブラウザ版をビルドし、リポジトリ直下の eldrake/ へ写し、オフライン保存の一覧を作る（何も消さない）
import hashlib, json, os, shutil, subprocess, sys
W = os.path.dirname(os.path.abspath(__file__)); R = os.path.normpath(os.path.join(W, '../../..')); out = os.path.join(R, 'eldrake')
r = subprocess.run(['dotnet', 'publish', '-c', 'Release', '-o', 'dist'], cwd=W, capture_output=True, text=True)
if r.returncode: sys.exit('\n'.join(sorted({l for l in r.stdout.split('\n') if 'error' in l})) or r.stdout + r.stderr)
if '--build' in sys.argv: sys.exit()  # 確認用の dist だけ作る
shutil.copytree(os.path.join(W, 'dist/wwwroot'), out, dirs_exist_ok=True)
shutil.copy(os.path.join(W, '../../Assets/Resources/Fonts/OFL.txt'), out)
files = {}
for d, _, fs in os.walk(out):
    for f in fs:
        p = os.path.join(d, f); n = os.path.relpath(p, out).replace(os.sep, '/')
        if f == '.DS_Store' or n in ('sw.js', 'OFL.txt') or n.startswith('illust/') and n.endswith('.png'): continue
        files[n] = hashlib.sha256(open(p, 'rb').read()).hexdigest()
p = os.path.join(out, 'sw.js'); s = open(p, encoding='utf-8').read(); assert '{/*FILES*/}' in s
open(p, 'w', encoding='utf-8').write(s.replace('{/*FILES*/}', json.dumps(dict(sorted(files.items())), indent=1)))
print('オフライン保存:', len(files), 'ファイル')
