# フラッシュ暗算

数字が1つずつ光って出てくるフラッシュ暗算のWebアプリ（PWA）。スマホのホーム画面に追加すると、オフラインでも遊べます。

ファイルを変えたときは `sw.js` の `VERSION` を上げてください（スマホに新しい版が届きます）。

フォント: M PLUS Rounded 1c（SIL Open Font License 1.1）。fonts/LICENSE.txt 参照。

## INKROOM（インクルーム）〜ママに怒られる〜（ar-shooter/）

スマホのカメラに映る部屋にドローンが現れるARシューティング。ビルド不要で、`ar-shooter/index.html` をHTTPSで開くと遊べます（カメラと向きのセンサーはHTTPSでのみ動きます）。

- `game.js` 進行・操作・当たり判定（先頭に難しさの調整値）
- `models.js` 部屋・ブラスター・ドローンの3Dモデル
- `sound.js` 効果音
- `weapons.js` ブキの性能表
- `ink.js` インクの塗りと面積の集計
- `net.js` 対戦の通信（PeerJS / WebRTC）
- `detector.js` `detect-worker.js` `detect-core.js` カメラに映った人の検出（MediaPipe、端末内で処理）
- `vendor/` three.js 0.180.0（MIT）、PeerJS 1.5.5（MIT）、MediaPipe Tasks Vision 0.10.21 と EfficientDet-Lite0（Apache-2.0）

ホーム画面に追加でき、一人用はオフラインでも遊べます。`ar-shooter/` の中を変えたときは `ar-shooter/sw.js` の `VERSION` を上げてください。

対戦は1対1。引き合わせに PeerJS の無料公開サーバー（0.peerjs.com）を使い、その後は端末どうしで直接通信する。カメラの映像は送らない。

PCでは、ドラッグか矢印キーで向き、スペースで発射、Fでねらう、Bでボム。
