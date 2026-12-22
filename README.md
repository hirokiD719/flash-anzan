# フラッシュ暗算

数字が1つずつ光って出てくるフラッシュ暗算のWebアプリ（PWA）。スマホのホーム画面に追加すると、オフラインでも遊べます。

ファイルを変えたときは `sw.js` の `VERSION` を上げてください（スマホに新しい版が届きます）。

フォント: M PLUS Rounded 1c（SIL Open Font License 1.1）。fonts/LICENSE.txt 参照。

## おへやドローン防衛隊（ar-shooter/）

スマホのカメラに映る部屋にドローンが現れるARシューティング。ビルド不要で、`ar-shooter/index.html` をHTTPSで開くと遊べます（カメラと向きのセンサーはHTTPSでのみ動きます）。

- `game.js` 進行・操作・当たり判定（先頭に難しさの調整値）
- `models.js` 部屋・ブラスター・ドローンの3Dモデル
- `sound.js` 効果音
- `vendor/` three.js 0.180.0（MIT License）

PCでは、ドラッグか矢印キーで向き、スペースで発射、Fでねらう、Rで装填。
