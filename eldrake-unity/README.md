# エルドレイク 〜竜契の四翼〜

スマホの縦画面で遊ぶ、3DアクションRPGの Unity プロジェクトです。片手の操作、4人の仲間、竜への変身、赤い予告範囲を避けるボス戦があります。
キャラクター・物語・絵・音はすべてオリジナルです。3Dモデルも音もコードから作るので、素材の購入や追加は不要です。

## 動かし方

1. Unity Hub で **Unity 6（6000.0 LTS）** を入れる（2022.3 LTS で開く場合は、`Packages/manifest.json` の `com.unity.ugui` を `1.0.0` にする）
2. Unity Hub の「Add → Add project from disk」で、この `eldrake-unity` フォルダを選ぶ
3. 初回に縦画面の設定とシーン `Assets/Scenes/Main.unity` が自動でできる
4. Game ビューを縦長（1080×1920）にして再生

スマホ用は、メニューの「Eldrake → ビルド」から Android / iOS / WebGL を選びます。公開するときは、アプリID `com.example.eldrake` を自分のものに変えてください。

## 操作

| 指 | キーボード | 動き |
|---|---|---|
| ずらす | WASD・矢印 | 移動 |
| タップ | J | 攻撃（連打でつながる） |
| はじく | K・スペース | 回避（0.36秒の無敵） |
| 長押しして離す | L | ため攻撃（ブレイクゲージを大きく削る） |
| 右下のボタン | 1・2・Q | スキル・竜化 |
| 左下の絵 | Tab | 操作キャラの切りかえ |

## 中身

- 冒険者28人（剣・斧・双剣・槍・弓・杖）、竜6体、ふつうの敵11種、ボス17体、全6章30話（通常・上級）
- 火→風→水→火、光⇔闇の属性。火傷・毒・凍結・気絶
- 1章は操作の練習つき（`Core/Tutorial.cs`）。ボス戦の途中で竜ヴルカが目ざめ、竜化を覚え、勝つと契約する（`QuestDef.awakenDragon`・`awakening`）。そのあとの強化と召喚は、ホームで光る印が案内する（`Screens.Guide`）
- アレン1人で始まり、1章でミレイとフィオ、2章でガルドが加わる（`QuestDef.joinBefore/joinAfter`）。4人そろうと召喚が開く（`opensSummon`）
- 2章をクリアするとサブクエストが開く。経験値・コイン・マナ・竜鱗（竜の強化）・輝石（仲間の覚醒）の5種類に、難度が4つずつ。日替わりで1種類が、1日3回まで報酬2倍
- 3章をクリアすると竜王の塔が開く。30階までは決まった階、その先は「終わりのない塔」がつづく。5階ごとにボス。報酬は階ごとに1度だけ
- 4章1話をクリアすると週替わりの強敵が開く。ボス17体と特性5種が月曜に入れかわり、3つの段がある（`Core/Side.cs` の `Hunt`）
- 毎日のミッション3つと、段階のある実績8つ。達成すると竜晶石がもらえる（データはどれも `Core/Side.cs`、画面は `Game/SideScreens.cs`）
- 親密度は、いっしょに勝つと上がる（最大6、1段ごとにHPと攻撃+1%）。2・4・6でキャラストーリーが1話ずつ開く。28人×3話（`Core/Stories.cs`）
- 装備（武具・防具・護符）は2章1話をクリアすると落ちはじめる。1人3つまで、コインで+10まで強化、同じ地方を2つ・3つそろえると追加の効果。効果7種、★3〜5、効果の強さは毎回変わる（`Core/Charm.cs`）
- ログインボーナスは7日で1周。休んでも続きから。プレゼント箱に届き、期限はない。全員へのおくりものは `Presents.news` に足す（画面は `Game/BondScreens.cs`）
- レベル・武器・覚醒・竜の装備。召喚はゲーム内の石だけを使う（課金の仕組みはない）

## キャラクターのモデル

冒険者28人・竜8体・敵・背景は `Tools/Characters`（Python）で形と絵を作り、`Assets/Resources/Characters` に骨入りモデルとして書き出してあります。Unity で遊ぶだけなら作り直しは不要です。

- 準備: `pip install numpy scipy skia-python trimesh embreex`
- 作り直し: `cd Tools/Characters && python heroes.py ../../Assets/Resources/Characters && for f in foes foes2 mobs scene; do python $f.py ../../Assets/Resources/Characters; done`（名前を付けると1体だけ。例: `python heroes.py 出力先 allen`）
- `heroes.py` 冒険者のデザイン、`foes.py` 竜と騎士、`foes2.py` ゴーレムなどのボス、`mobs.py` `mobs2.py` ふつうの敵（属性ごとの色ちがい）、`scene.py` 13の舞台の床・小物・門・空、`body.py` 顔・髪・服の部品、`arms.py` 武器、`kit.py` 形・絵・書き出しの道具
- `allen.py` 作り込み版の顔（表情4種）・髪の部品とアレン、`party.py` ミレイ・フィオ・ガルド、`party2.py` ほかの8人
- `finish.py` 仕上げ。12人それぞれに、立体の金ふち・宝石の金具・鎖・フリル・飾り布と、髪の大きな流れを足す
- `physique.py` 体形の比率表。作り込み版は約3頭身半（1=少年、F=女性、G=大柄な男性）
- 立ち絵は `python Tools/UiArt/illust.py allen=もとの画像.png` で取りこみます（ふちを整え、Web用の軽いWebPも作る）。`Assets/Resources/Illust/(id).png`（背景が透明のPNG。例: `allen.png`）に置くと、会話（ボス戦中も）・1回召喚・「じっくり見る」に出ます。竜も同じです（例: `vulka.png`）。真剣な顔は `(id)_serious.png`。`Db.cs` のセリフを `L(` でなく `S(` で書くと、その顔で話します（絵が無ければふだんの顔）。会話でイラストが出る間、後ろの3Dの人物は隠れます。無い人物は今までどおり3Dの顔で表示します
- 読みこみは `CharModel.cs`、ひじ・ひざ・まばたき・髪やマントのゆれは `RigAnim.cs` と `CharModel.cs` の `Spring`

## 画面の絵

- 枠・ボタン・アイコン・章の絵・ロゴ・魔法陣は `Tools/UiArt/uiart.py` が描き、`Assets/Resources/Ui` に入る: `cd Tools/UiArt && python uiart.py ../../Assets/Resources/Ui KaiseiDecol_700Bold.ttf`
- 見出しの書体は Kaisei Decol。**画面の文字を増やしたら** `python font.py KaiseiDecol_700Bold.ttf` で、使う文字だけのフォントを作り直す（書体は npm の `@expo-google-fonts/kaisei-decol` などから入手）

## コード

- `Assets/Scripts/Core` 戦闘・育成・召喚のルール。Unity を使わない C#
  - **`Db.cs` 冒険者・武器・竜・敵・クエスト・会話のデータ。調整や追加はまずここ**
  - `Battle.cs`（進行・ダメージ）、`BattleHero.cs`（冒険者と仲間のAI）、`BattleEnemy.cs`（敵の行動）、`Meta.cs`（セーブ・成長・召喚・報酬）
- `Assets/Scripts/Game` 表示・入力・音
  - `App.cs` 入口、`BattleView.cs` 戦闘の見た目、`Hud.cs` 戦闘中の画面、`Screens.cs` そのほかの画面、`Opening.cs` 入口・オープニング・タイトル、`Ui.cs` 画面の部品
  - `Models.cs` モデル、`RigAnim.cs` 動き、`Stage.cs` 地形、`SetKit.cs` 小物を1つの形にまとめる道具、`Fx.cs` エフェクト、`Sound.cs` 効果音とBGM、`Gestures.cs` 指の操作
- `Assets/Resources/Shaders` アニメ調シェーダー（Built-in レンダーパイプライン用。URP では動かない）
  - 人物は、肌・髪・布・金属を頂点カラーの b で見分けて塗り分ける（`EldToon`）。種類は `Tools/Characters/kit.py` の `kind()` が絵の名前から決める。同じ式が `Tools/WebPreview/wwwroot/main.js` の `toon` にもあるので、直すときは両方そろえる
- `Assets/Scripts/Game/RigAnim.cs` 動きと、28人それぞれの立ち姿（`switch (r.id)`）

## Unity なしの確認（.NET 8）

- `cd Tools/CoreTests && dotnet run -c Release` ルールのテストと、オートでの難易度測定
- `cd Tools/TypeCheck && dotnet build` 本物の Unity API の定義に対する型チェック
- `cd Tools/WebPreview && dotnet publish -c Release -o dist` 同じ C# をブラウザで動かす確認版。`dist/wwwroot` を HTTP で開く。Unity API の簡易版（`Shim`）を使うので、本物の Unity とは見た目や音が少し違う。文字を増やしたら上の `Tools/UiArt/font.py` でフォントを作り直す

### ブラウザ版（GitHub Pages）の更新

`python3 Tools/WebPreview/publish.py` を実行すると、ビルドしてリポジトリ直下の `eldrake/` に写す。それを `main` に入れる。確認も含めた手順は `Docs/HANDOFF.md`。

PWA（`wwwroot/manifest.webmanifest`・`icons/`・`sw.js`）に対応している。アイコンの紋章は `Tools/WebPreview/icon.py` が描く。最初の起動のあとに全ファイルを端末へ保存し、次からは通信なしでも遊べる。`sw.js` のファイル一覧は `publish.py` が作るので、手で `eldrake/` を書きかえないこと。新しい版は起動中に裏で取りこみ、その次の起動で切りかわる。

絵は `shrink.py` が WebP に縮めてから入れる（`python3` と `pillow` が要る）。

フォント: M PLUS Rounded 1c・Kaisei Decol（SIL Open Font License 1.1、`Assets/Resources/Fonts/OFL.txt`）

## 音楽

曲はすべてこのゲームのための書き下ろし。`Tools/Music/songs.py` が譜面、`synth.py` が演奏と仕上げ（残響・音量・つなぎ目のないループ）。

- 主題歌「竜契の歌」の旋律を、`title` `home` `story` `battle` `last` `result` で形を変えて使っている
- 使い分け: `battle`＝1・3・4章、`battle2`＝2・5・最終章、`boss`＝ボス、`last`＝最終章のボス、`victory` `defeat` `result`
- 作りなおし: `apt-get install fluidsynth musescore-general-soundfont` のあと `python songs.py 出力先 [曲名]`（numpy と scipy が必要）。`ogg` は `Assets/Resources/Music`、`mp3`（`loops.json` も）は `Tools/WebPreview/wwwroot/music` へ置く。`check.py` は譜面の検査
- 楽器の音は MuseScore General SoundFont（MIT ライセンス。S. Christian Collins、Frank Wen、Michael Cowgill ほか）で演奏した
- 効果音は `Sound.cs` がその場で波形から作る
