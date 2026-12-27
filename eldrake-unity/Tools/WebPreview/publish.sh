#!/bin/sh
# ブラウザ版をビルドし、リポジトリ直下の eldrake/ を置きかえる（オフライン保存の一覧もここで作る）
set -e
cd "$(dirname "$0")"
rm -rf dist
dotnet publish -c Release -o dist
OUT=../../../eldrake
rm -rf "$OUT"
cp -r dist/wwwroot "$OUT"
cp ../../Assets/Resources/Fonts/OFL.txt "$OUT/"
python3 - "$OUT" <<'PY'
import hashlib, json, os, sys
out = sys.argv[1]; files = {}
for d, _, fs in os.walk(out):
    for f in fs:
        p = os.path.join(d, f); n = os.path.relpath(p, out).replace(os.sep, '/')
        if n not in ('sw.js', 'OFL.txt'): files[n] = hashlib.sha256(open(p, 'rb').read()).hexdigest()
p = os.path.join(out, 'sw.js'); s = open(p, encoding='utf-8').read(); assert '{/*FILES*/}' in s
open(p, 'w', encoding='utf-8').write(s.replace('{/*FILES*/}', json.dumps(dict(sorted(files.items())), indent=1)))
print('オフライン保存:', len(files), 'ファイル')
PY
