# フラッシュ暗算

数字が1つずつ光って出てくるフラッシュ暗算のWebアプリ（PWA）。スマホのホーム画面に追加すると、オフラインでも遊べます。

ファイルを変えたときは `sw.js` の `VERSION` を上げてください（スマホに新しい版が届きます）。

フォント: M PLUS Rounded 1c（SIL Open Font License 1.1）。fonts/LICENSE.txt 参照。

## INKROOM（インクルーム）〜ママに怒られる〜（ar-shooter/）

スマホのカメラに映る部屋にドローンが現れるARシューティング。ビルド不要で、`ar-shooter/index.html` をHTTPSで開くと遊べます（カメラと向きのセンサーはHTTPSでのみ動きます）。

- `config.js` 遊びの調整値（モード・敵・遮蔽物・アイテム）、`weapons.js` ブキの性能表
- `game.js` 入口（入力・画面表示・毎フレームの流れ）、`state.js` 共通の状態、`view.js` 描画とカメラと向き
- `fight.js` 撃つ・ぬる・敵・遮蔽物・アイテム、`rules.js` モードごとの進み方と結果、`mama.js` ママの見回り
- `menu.js` モード選択・そうび・マイページ、`progress.js` レベル・称号・今日のおだい（localStorage に保存）
- `party.js` 友だちとの部屋とやりとり、`net.js` 通信（PeerJS / WebRTC）
- `guide.html` `guide/` 説明書（遊びの数字やブキを変えたら、ここも直す）
- `dungeon.js` ダンジョン「まよなかの大そうじ」、`perks.js` ごほうびと部屋と難しさの数字、`monsters.js` 敵とドアなどのモデル、`toon.js` アニメ風の絵柄
- `squad.js` 協力ダンジョンの通信（敵と進行は部屋の主が決める。ライフ・力・コインは1人ずつ）と、仲間の表示・救助
- `match.js` チーム戦「エリアバトル」「おやつワゴン」（1人用のCPU、2チームの数え方、ワゴンやわくのモデル）
- `crew.js` ママとドローンのモデル、`qr.js` 招待QRコードの表示と読み取り
- `areas.js` ダンジョンの4つのエリアの部屋、`base.js` 貯金での「きょうか」と図鑑の画面（数字と文は `perks.js`）
- `costume.js` 着ぐるみ（体の動きに合わせて相手に重ねる衣装）
- `bgm.js` 場面に合わせたBGMの切りかえ、`tunes.js` BGMの譜面とシンセ（音声ファイルは使わない）
- `special.js` 必殺技、`tools.js` ブキの3Dモデル
- `models.js` 部屋・敵・ママなどの3Dモデル、`ink.js` インクの塗りと面積の集計、`sound.js` 効果音
- `detector.js` `detect-worker.js` `detect-core.js` カメラに映った人の検出と体の動きの読み取り（MediaPipe、端末内で処理）
- `vendor/` three.js 0.180.0（MIT）、PeerJS 1.5.5（MIT）、jsQR 1.4.0（Apache-2.0）、qrcode-generator 2.0.4（MIT）、MediaPipe Tasks Vision 0.10.21 と EfficientDet-Lite0（Apache-2.0）

ホーム画面に追加でき、一人用はオフラインでも遊べます。`ar-shooter/` の中を変えたときは `ar-shooter/sw.js` の `VERSION` を上げ、ファイルを増やしたら `FILES` にも足してください。

対戦・協力は最大4人（撃ち合いだけは2人）。部屋を作った人の端末が中心になる。引き合わせに PeerJS の無料公開サーバー（0.peerjs.com）を使い、その後は端末どうしで直接通信する。カメラの映像は送らない。

PCでは、ドラッグか矢印キーで向き、スペースで発射、Fでねらう、Bでボム、Vで必殺技、Cを押している間もぐる。

## エルドレイク 〜竜契の四翼〜（eldrake-unity/）

Unity 製の3DアクションRPG。ブラウザ版は [eldrake/](https://hirokid719.github.io/flash-anzan/eldrake/)（`eldrake/` フォルダ）。Unity での開き方は [eldrake-unity/README.md](eldrake-unity/README.md) を参照。
