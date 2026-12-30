# エルドレイク 開発の引き継ぎ書

ゲームの中身とコードの場所は `../README.md`、今の状態と担当は `STATUS.md`、声は `voice/README.md`、イラストは `illust/README.md` を見る。ここには、進め方と、これまでに分かったことを書く。

## 準備（パソコン）

- .NET 8 SDK。ブラウザ版のビルドに `dotnet workload install wasm-tools`
- Node.js。`cd Tools/WebCheck && npm install && npx playwright install chromium`
- Python 3。`python3 -m venv Tools/.venv && Tools/.venv/bin/pip install -r Tools/requirements.txt`。ビルドの途中でも `python3` と `pillow` を使うので、`. Tools/.venv/bin/activate` をしてから作業する
- 見出しの書体。作業用のフォルダで `npm pack @expo-google-fonts/kaisei-decol` を展開し、`package/700Bold/KaiseiDecol_700Bold.ttf` を使う

ここまでの手順は Linux で確かめたもの。Mac では、まだ試していない。

## 直してから公開するまで

`eldrake-unity/` で行う。

1. ルールを直したら `cd Tools/CoreTests && dotnet run -c Release`。最後に「すべて合格」と出る。難易度の表もここで見る
2. `cd Tools/TypeCheck && dotnet build`。エラー0
3. 画面の文字を増やしたら `python Tools/UiArt/font.py （KaiseiDecol_700Bold.ttf の場所）`。忘れると、その字だけ別の書体になる
4. `python3 Tools/WebPreview/publish.py --build` で確認用の `dist` だけを作り、下の画面確認をする
5. よければ `python3 Tools/WebPreview/publish.py`。`eldrake/` へ写し、オフライン保存の一覧を作る。何も消さない
6. `cd Tools/WebCheck && node pwa.js`。初回、更新、オフライン起動を確かめる（約45秒。ほかの確認と同時に回さない）
7. `STATUS.md` を更新し、コミットして `main` に入れる。1〜2分で公開される。`node live.js` で公開中のページを確かめる

遊んでいる人には、次に開いたときに新しい版が出る。

## 画面の確認（Tools/WebCheck）

`lib.js` が `dist` を開き、時間を手で進め、1080×1920 の座標で画面を押して `out/` に撮る。撮った絵は必ず目で見る。`errors []` だけでは、文字の重なりや切れは分からない。

| スクリプト | 見るところ |
|---|---|
| `tutorial.js a`（ほか s b m c d） | 操作の練習、竜の目ざめ、1章のあと |
| `join.js c`（ほか a b） | 会話と、仲間が加わる画面 |
| `side.js a`（ほか s t g） | ホーム、ミッション、サブクエスト、塔、育成 |
| `tower.js x`（ほか y z s n k m） | 塔の上の階。x と s は縦長のスマホ |
| `more.js story`（ほか foes gear hunt deep fight win、つづけて画面の種類 n t s） | 30話の一覧、ボス、装備、強敵、終わりのない塔、通しの戦闘 |
| `gear.js n riese`（ほか t s、仲間のid） | 装備の絵と、強化の表示 |
| `bond.js l`（ほか s c e r） | ログインボーナス、物語、護符、結果 |
| `sea.js 章 話`（`n` `t` `s`、`list` `fight` か、とばす行数） | 第2部の一覧、戦い、会話 |
| `trial.js`（`n` `s`、`a 竜のid`） | 属性の試練の画面、リーダーの竜が力を貸す所 |
| `story.js 章 話`（`n` `t` `s`、とばす行数） `opening.js` | 物語を「物語を読む」から読み返す、オープニングの4場面 |
| `talk.js`（`t` は縦長スマホ） | 会話で、人の次に竜が話すところ |
| `speed.js フォルダ Mbps`（`new` ははじめての人） | 遅い回線をまねた、初めて開くときの待ち時間 |
| `crew.js`（`t` は縦長、`i` は下に余白のあるiPhone） | 仲間の画面を18人分と、ホーム |
| `stand.js m`（`m t` は縦長スマホ、`o` はオープニング） | 立ち絵が立つ画面 |
| `voice.js p`（ほか v b k o c d e、`r 竜のid`） | 仲間の札、声の設定、戦闘で鳴った声の一覧、技の帯 |
| `fes.js`（`home` `gift` `hub` `shop` `gate` `quest` `fight` `end`、そのあとに `n` `t` `s` と日付の番号） | 期間限定イベント。`lib.js` の `opt.day` で、画面の中の日付を動かしている（ふだんは2026年12月21日） |
| `lineup.js`（`n` `t` `s` と、日付の番号） | 召喚の「出る仲間と確率」と、1人ずつの紹介 |
| `items.js`（`n` `t` `s`、仲間のid、`gear`） | 持ち物の画面。`gear` をつけると、外す・強化・売るまで押す |
| `summon.js` `timezone.js` | 召喚（運しだいで新しい人が出ない回もある。その時は回し直す）、日付の切りかわり |

- 並べて見る: `python montage.py まとめ 4 b_l0 b_l1 b_l2 b_l3`
- 別々の種類を3〜4本まで同時に回すと早い
- ボタンを動かすと、押す座標がずれる。画面が進まないときは、まず座標を疑う
- セーブデータは各スクリプトの中に書いてある。必要な進みぐあいを作って試せる

## 持ち主の好みと、これまでの判断

- デザインは「白猫プロジェクト」の雰囲気を参考にする。キャラ、絵、音楽は写さず、すべてオリジナルにする
- 頭身は約3.5。目を大きくしすぎない。顔、目つき、髪、体形は1人ずつ描き分ける
- 会話では3DでなくイラストをChatGPTで用意して使う。新しい絵は、完成したアレンの絵を見本に添えて頼む
- 絵や声を外で作る指示は、1回で済むように1つの文にまとめる
- はじめは1〜2人から始まり、少しずつ仲間が増える。竜の力も最初からは使えない
- やり込み要素を入れ、スマホゲームらしくする。課金はない
- アイコンは紋章
- 報告は日本語で、できたこと、確かめたこと、確かめていないことを分けて伝える

## はまりやすいところ

- `Assets/Scripts/Core` では Unity を使わない。テストとブラウザ版が同じコードを使う
- セーブは `SaveData` の public な項目だけが残る。項目を足すときは、古いセーブで 0 や null になっても動くようにし、`Repair()` で直す。項目の名前と、`CharmKind` のような並びの番号は変えない
- ブラウザ版は、タイトルに要る分だけ受け取って始まり、残りは裏で受け取る（`main.js` の jobs）。**3Dの人物・敵・舞台を新しい場面で使うときは、必ず `App.Need("モデル名 …", 続き)` を通す**（まだ届いていなければ「読みこみ中」で待つ）。絵は届く前から置ける
- `Tools/WebPreview/Shim` は Unity の一部だけをまねたもの。新しい Unity の機能を使うと、ブラウザ版で動かないことがある
- 人物の塗り方は、Unity のシェーダーと `wwwroot/main.js` の両方にある。片方だけ直さない
- `illust.py` は細い線を切ることがある。弓の弦などは `igna=絵.png+` のように、最後に `+` を付ける
- 日付は端末の時計で決まる（`App.Day()`）
- 全員へのおくりものは `Presents.news` に1行足す。先頭のIDは、前と同じものを使わない
- 会話の文は `Core/Scenario.cs` に全部ある（書き方は先頭の説明）。敵と部屋は 物語を足すときは `Core/Episodes.cs` に1行ずつ。もとの話の番号（q1〜q6）は、セーブと開放の条件に使うので変えない
- 第2部の章を足すときは、`Episodes.cs` の `sea` に1章ぶん（属性・舞台・5話の敵）を足し、`Scenario.cs` に `w3a` などの会話を書く。強さは前の章から自動で上がる。`dragonAfter` は、その話のあとに契約する竜。会話の名前の前に `?` をつけると、影絵の「???」で出る。会話だけに出る人は `Scenario.Person` に名前を足し、絵を `illust.py` で取りこむ。新しい舞台は `scene.py` の `set番号`・`sky` と `uiart.py` の `SKY`・`landscape`、ゲーム側の `Stage.cs`・`App.cs`・`main.js` の番号に足す
- 属性の試練の勝率だけを見るときは、`Tools/CoreTests` で `dotnet run -c Release -- trial`。仲間や竜の強さを変えたら見なおす
- 敵の種類（`EnemyLook`）を足したら、図鑑の写真の表（`Ui.cs` の `FoeY` `FoeDist` `FoeColor`）にも足す。忘れると図鑑の絵が出ない
- 塔は、推奨レベルで30階が約6割のクリア率。強さを変えたら CoreTests の表で見る

## 声を組みこむときの手がかり

- `Game/Sound.cs` に、声だけを鳴らす口を1つ作る。重なったら新しい声を優先し、攻撃の声は毎回鳴らさない
- Unity 用は `Assets/Resources/Voice/`（ogg）、ブラウザ用は `Tools/WebPreview/wwwroot/voice/`（mp3）。曲と同じ分け方
- ブラウザ版の音は、`Shim/Engine.cs` の `AudioClip` と `wwwroot/main.js` の `music` `tune` `play` が受けもつ。名前つきの音は曲だけを想定しているので、声の置き場所を足す
- 鳴らす合図は `BattleView.cs` のイベント（`Ev.SkillCast` など）と、`Screens.cs` のホーム、結果画面
- 設定は `SaveData` に足す。古いセーブで声が消えないように、「オフにした」を true にする
- 規約で必要なクレジットは、設定画面に出す

## 期間限定イベントの足し方

1. 仲間を作る（`Db.Heroes` に `fes = "イベントのid"`、物語、絵、声、3D、`RigAnim` の立ち姿）。ふつうの召喚には出ない
2. `Core/Festival.cs` の `Festival.All` に1つ足す: 始まる日（2024年1月1日からの日数）、限定の仲間（1人目★5・2人目★5・3人目★4 の順に画面へ並ぶ。★5の1人を竜にするときは、`heroes` を★5・★4の2人にして `dragon` に竜の id を書く）、クエスト5段、交換所、背景の絵
3. 呼び名はイベントごとに変えられる: `token` `icon`（集めるもの）、`gift`（毎日の贈り物）、`hello`（初日のあいさつ）、`tint`（入口の色）。アイコンは `Tools/UiArt/uiart.py` に足す。敵の形を足したら `EnemyLook` と `Models.Enemy`、ブラウザ版は `main.js` の `HEROES` にも足す
4. 自動では開かない。期間を重ねない。間に合わない回は、前のイベントの復刻にする
- 敵の見た目（`EnemyLook`）を足すときは、`Ui.cs` の `FoeY`・`FoeDist`・`FoeColor` にも、同じ順番の所へ1つずつ足す（図鑑の写真で使う。確認は `Tools/WebCheck/extra.js album t`）
