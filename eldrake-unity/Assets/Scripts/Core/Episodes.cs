using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    /// <summary>章の中の話。もとの6章（Db.Chapters）に4話ずつ足して、全30話にする。会話・敵・部屋はここで決める。</summary>
    public static class Episodes
    {
        /// <summary>1話ぶんの下書き。waves は部屋ごとに「/」で区切り、1部屋の中の波は「,」で区切る。</summary>
        class Ep { public string id, name, place, waves; public int lv, hard; public Line[] before, after; }
        static Line L(string who, string text) { return new Line(who, text); }
        static Line S(string who, string text) { return new Line(who, text, "serious"); }
        static Ep E(string id, string name, string place, int lv, int hard, string waves, Line[] before, Line[] after) { return new Ep { id = id, name = name, place = place, lv = lv, hard = hard, waves = waves, before = before, after = after }; }

        static readonly Dictionary<string, Ep[]> extra = new Dictionary<string, Ep[]>
        {
            { "q1", new[] {
                E("q1b", "毒きのこの谷", "ささやきの森・谷", 2, 17, "mushroom mushroom/slime mushroom mushroom,goblin mushroom/mushroom mushroom mushroom goblin",
                    new[] { L("fio", "東の坑道へ行くなら、きのこ谷をぬけるのが近道だよ。"), L("allen", "名前からして、あやしいけど……。"), L("fio", "だいじょうぶ！ 毒があるのは赤いほう。……あれ、青いほうだっけ。"), L("mirei", "お薬を、多めに用意しますね。") },
                    new[] { L("fio", "おかしいな。ここのきのこ、前は歩いたりしなかったのに。"), S("mirei", "根もとに、黒い粉が……。くだけた鱗です。"), L("allen", "風にのって、森じゅうに広がったんだ。急ごう。") }),
                E("q1c", "動く宝箱", "ささやきの森・古い納屋", 3, 18, "goblin goblin slime/bat bat goblin/mimic",
                    new[] { L("toto", "おっと。その宝箱は、おれが先に見つけたんだぜ。"), L("fio", "えっ、だれ？"), L("toto", "宝さがしのトト。じゃ、いただき……。"), S("allen", "待って。いま、その箱……動かなかった？"), L("toto", "……え？") },
                    new[] { L("toto", "た、助かった……。宝箱が人を食うなんて、聞いてねえよ！"), L("mirei", "おけがは、ありませんか？"), L("toto", "……礼にひとつ教えてやる。坑道のほうの空、夜になると赤いんだ。気をつけな。"), L("vulka", "火のにおいだ。近いな。") }),
                E("q1d", "風車の町の鬼火", "風車の町", 4, 19, "wisp wisp/wisp wisp bat bat,wisp wisp goblin/wisp wisp wisp mage",
                    new[] { L("riese", "止まって！ 夜の町は、鬼火が出るんだ。"), L("allen", "きみひとりで、見はってるの？"), L("riese", "自警団だからね。走るのは、とくいなんだ！"), L("mirei", "わたしたちも、お手伝いします。") },
                    new[] { L("riese", "すごい、町が静かになった！"), L("allen", "鬼火も、黒い粉に引きよせられてたみたいだ。"), L("riese", "町は、わたしが守る。きみたちは、もとを断ってきて！") }),
                E("q1e", "森のぬし", "ささやきの森・出口", 5, 21, "mushroom goblin goblin/wisp wisp mushroom mushroom/kingmushroom",
                    new[] { S("fio", "地面がゆれてる……。森のぬしが、起きちゃった！"), L("allen", "あの大きな山、ぜんぶきのこ！？"), L("vulka", "傘のうらに、黒い鱗が見える。あれを落とせ。") },
                    new[] { L("fio", "ぬしさま、おやすみなさい。もう、だいじょうぶだよ。"), L("mirei", "傘から、いい香り……。森が、お礼を言っているみたいです。"), L("allen", "よし。つぎは、炎の坑道だ！") }),
            } },
            { "q2", new[] {
                E("q2b", "落石の道", "ドルガ坑道・北の口", 7, 25, "roller roller/goblin goblin roller,roller roller bat/roller roller roller mage",
                    new[] { L("gald", "北へ出るには、この古い道しかない。"), L("fio", "ねえ、あの岩……こっちを見てない？"), S("gald", "岩に化ける魔物だ。転がってくるぞ。横へよけろ。") },
                    new[] { L("allen", "ガルドがいてくれて、よかった。"), L("gald", "二十年、門の前に立っていれば、岩の顔も覚える。"), L("fio", "それ、ほんと？"), L("gald", "……冗談だ。") }),
                E("q2c", "花火師の蔵", "ドルガ坑道・ふもとの村", 8, 26, "wisp wisp wisp/goblin goblin wisp wisp/wisp wisp mage mage,wisp wisp wisp",
                    new[] { L("igna", "ちょっとちょっと！ うちの蔵に、鬼火が入っちゃったの！"), L("gald", "蔵の中身は、何だ。"), L("igna", "火薬！ 花火、千発ぶん！"), S("mirei", "い、急ぎましょう！") },
                    new[] { L("igna", "たすかったあ！ お礼に、とっておきを上げちゃう！"), L("fio", "わあ……！ 昼なのに、きれい！"), L("igna", "あんたたちが北から帰ってくるころには、夜空いっぱいに上げてあげる！") }),
                E("q2d", "ヨロイムシの巣", "ドルガ坑道・地下", 9, 27, "beetle beetle/roller roller beetle/beetle beetle beetle",
                    new[] { L("fio", "うう……この穴、虫のにおいがする。"), L("gald", "ヨロイムシだ。殻はかたい。力をためて、たたき割れ。"), L("allen", "わかった。あわてず、よく見て、だね。") },
                    new[] { L("mirei", "虫さんたち、何かにおびえていたようです。"), S("gald", "この下に、もっと大きいのがいる。鱗の気配もな。") }),
                E("q2e", "大甲虫ゴウガ", "ドルガ坑道・大空洞", 11, 29, "beetle beetle roller/wisp wisp beetle beetle/kingbeetle",
                    new[] { S("allen", "角に、黒い鱗が……！"), L("gald", "突進は、まっすぐだ。横へ抜けろ。おれが前に立つ。"), L("fio", "ガルドさん、かっこいい！") },
                    new[] { L("gald", "眠れ。もう、だれもおまえを使わせん。"), L("allen", "出口だ！ ……わっ、まぶしい。"), L("fio", "ひゃっ、さむい！ 雪だ！"), L("mirei", "この風……。神殿は、もうすぐです。") }),
            } },
            { "q3", new[] {
                E("q3b", "氷の湖をわたれ", "ネーヴェ湖", 13, 33, "slime slime beetle/wisp wisp slime slime,beetle beetle/beetle beetle wisp wisp",
                    new[] { L("mirei", "グラシエさまが、湖をこおらせて道を作ってくれました。"), L("fio", "すごい！ つるつるだ！"), S("gald", "走るな。氷の下に、何かいるぞ。") },
                    new[] { L("fio", "わたれた！ 一回しか、ころばなかったよ！"), L("gald", "三回だ。"), L("allen", "見て。岸に、灯りのついた塔がある。") }),
                E("q3c", "星読みの塔", "ネーヴェの岸", 14, 34, "mage mage bat bat/wisp wisp mage/mage mage mage wisp,wisp wisp wisp mage",
                    new[] { L("nox", "……だれ。まだ、昼だよ。"), L("allen", "起こしてごめん。白い塔への道を、知りたいんだ。"), L("nox", "……教えるけど。先に、屋根裏の術士を追い出してくれる？ うるさくて、眠れない。") },
                    new[] { L("nox", "……静かだ。ありがとう。"), L("nox", "星が言っている。白い塔の鎖は、竜だけじゃなく、人の心もしばっている。"), S("gald", "人の心……。まさかな。"), L("allen", "ガルド？"), L("gald", "……いや。先へ進もう。") }),
                E("q3d", "ふぶきの宝物庫", "雪にうもれた砦", 16, 35, "beetle roller roller/slime slime mage mage,roller roller beetle/mimic mimic",
                    new[] { L("fio", "ふぶきがひどいよ。あの砦に入ろう！"), L("mirei", "宝箱が、ふたつ……。"), L("allen", "……ねえ。前にも、こんなことなかった？") },
                    new[] { L("allen", "やっぱり！ 両方とも、口があった！"), L("fio", "でも中に、あったかい毛布が入ってたよ。"), L("mirei", "……すこし、よだれのにおいがしますね。") }),
                E("q3e", "鬼火の王", "ネーヴェの峠", 17, 36, "wisp wisp wisp/wisp wisp mage mage/kingwisp",
                    new[] { L("mirei", "峠に、青い火が……。いくつも、集まっていきます。"), S("vulka", "鬼火の王だ。まよった魂を食って、大きくなる。"), L("allen", "返してもらおう。みんなの、帰る道を！") },
                    new[] { L("mirei", "小さな灯りが、空へのぼっていきます……。"), L("fio", "きれい……。みんな、帰れたんだね。"), L("allen", "見えた！ あれが、白い塔だ！") }),
            } },
            { "q4", new[] {
                E("q4b", "王都の門", "王都セラフィン", 19, 39, "goblin goblin beetle/mage mage goblin goblin,beetle beetle mage/beetle beetle goblin goblin mage",
                    new[] { L("luxia", "止まりなさい！ 夜明けの騎士団です！ 塔をこわしたのは、あなたたちですね！"), L("allen", "鎖につながれた竜を、助けたんだ。"), S("luxia", "竜を……？ そんな話、聞いていません。"), L("gald", "話はあとだ。魔物が門へ来る！") },
                    new[] { L("luxia", "あなたたちは、町を守ってくれました。……わたしは、何を信じれば。"), L("gald", "自分の目で見たものを信じろ。昔、部下にもそう言った。"), L("luxia", "……廃城グラウへ向かう道を、お教えします！ たぶん、こっちです！"), L("fio", "たぶん！？") }),
                E("q4c", "塔の地下牢", "セラフィン塔・地下牢", 21, 40, "wisp wisp mage mage/roller roller beetle beetle/mage mage wisp wisp wisp,beetle beetle beetle",
                    new[] { S("mirei", "まだ、地下に竜の声がします。"), L("vulka", "おさない竜だ。鎖の番をする魔物が、うろついている。"), L("allen", "ひとりも、のこさない。行こう！") },
                    new[] { L("mirei", "もう、だいじょうぶ。お空へ、おかえり。"), S("gald", "牢の壁に、名前がほってある。……ヴァルド。あいつも、ここにいたのか。"), L("allen", "どうして、竜を守る塔に人が……。") }),
                E("q4d", "赤獅子の試し", "赤獅子の野営地", 22, 41, "goblin goblin goblin/roller roller goblin goblin,goblin goblin mage mage/beetle beetle goblin goblin goblin",
                    new[] { L("valerie", "廃城へ行きたい？ 死にに行くなら、通せないね。"), L("allen", "死ぬつもりはないよ。話をしに行くんだ。"), L("valerie", "はっ、いい目だ。なら、この先の魔物をかたづけてみせな！") },
                    new[] { L("valerie", "合格だ！ 飯を食っていきな。全員そろってからだよ！"), L("fio", "やったあ！"), L("valerie", "……ヴァルドの城には、昔うちの若いのが行って、帰ってきた。あいつ、とどめは刺さないのさ。"), L("allen", "……うん。やっぱり、話せる気がする。") }),
                E("q4e", "大岩ドルメン", "グラウへの山道", 24, 42, "roller roller roller/beetle beetle roller roller/kingroller",
                    new[] { L("fio", "山道が、ふさがってる……。"), S("gald", "ちがう。道に、すわっているんだ。"), L("vulka", "千年動かなかった大岩だ。鱗に、たたき起こされたらしい。") },
                    new[] { L("allen", "すわり直して、道をあけてくれた！"), L("gald", "岩にも、礼儀というものがある。"), L("mirei", "見てください。山のむこうに、黒いお城が……。"), S("allen", "ヴァルド。いま、行くよ。") }),
            } },
            { "q5", new[] {
                E("q5b", "影の追っ手", "廃城グラウ・裏門", 26, 45, "bat bat mage wisp/goblin goblin mage mage,bat bat bat wisp wisp/mage mage wisp wisp beetle",
                    new[] { S("mirei", "空がわれて、黒い光が……。竜王が、目をさましたのですね。"), L("shion", "……動くな。囲まれている。"), L("fio", "いつのまに後ろに！？"), L("shion", "敵じゃない。……ここの猫に、恩があるだけだ。") },
                    new[] { L("shion", "……天空への道は、この山の上。古い剣士が番をしている。"), L("allen", "ありがとう。きみの名前は？"), L("shion", "……シオン。猫には、内緒だ。"), L("fio", "なにを！？") }),
                E("q5c", "剣聖の庭", "雲見の庭", 27, 46, "beetle beetle wisp wisp/roller roller mage mage,beetle beetle beetle/mage mage beetle beetle wisp",
                    new[] { L("celes", "ここより先は、天空の道。心の乱れた者は、落ちます。"), L("allen", "乱れてるよ。こわいし、急いでる。でも、行きたいんだ。"), L("celes", "……正直ですね。では、その足で示してください。") },
                    new[] { L("celes", "よい足はこびでした。道を開きます。"), L("celes", "……その前に。その包みは、焼き菓子では？"), L("gald", "食うか。"), L("celes", "……いただきます。") }),
                E("q5d", "黒い宝物庫", "天空の道・古い蔵", 28, 47, "mimic wisp wisp/beetle beetle mage mage/mimic mimic,mimic mage mage",
                    new[] { L("toto", "よう！ 見ろよ、竜王の宝物庫だぜ！"), L("fio", "トト！ なんでここに？"), L("toto", "宝の気配がしたから……って、おい。箱が、ぜんぶこっち向いたぞ。") },
                    new[] { L("toto", "はあ、はあ……。もう宝箱は、しばらく見たくねえ。"), L("mirei", "でも、箱のおくに古い絵が。竜と人が、ならんで笑っています。"), S("vulka", "……千年前だ。竜王にも、契約した人間がいた。"), S("allen", "その人は……。"), L("vulka", "帰らなかった。竜王は、いまも待っている。") }),
                E("q5e", "宝箱の王", "天空の道・大広間", 29, 48, "mimic beetle beetle/wisp wisp wisp mage mage/kingmimic",
                    new[] { L("toto", "なあ……あの広間、ゆかも壁も、歯じゃねえか？"), S("gald", "広間ごと、口だったか。"), L("allen", "みんな、食べられる前に飛びこめ！") },
                    new[] { L("fio", "おなかの中から、絵本や手紙が出てきたよ。"), L("mirei", "竜王さまにあてた、お手紙です。……ぜんぶ、とどいていなかったのですね。"), S("allen", "とどけよう。ぼくたちの手で。") }),
            } },
            { "q6", new[] {
                E("q6b", "雲の階段", "雲海", 30, 48, "bat bat bat wisp/wisp wisp mage mage,bat bat beetle beetle/wisp wisp wisp beetle beetle",
                    new[] { L("fio", "雲の上を歩いてる！ 下は、見ないほうがいいよね？"), L("gald", "……もう見た。"), L("mirei", "ガルドさん、手をつなぎましょうか。"), L("gald", "……たのむ。") },
                    new[] { L("allen", "ずいぶん高くまで来たね。"), L("vulka", "このあたりは、竜たちが空の道にしていた所だ。……なつかしいな。") }),
                E("q6c", "竜のねむる丘", "天空の墓所", 30, 48, "roller roller wisp wisp/mage mage beetle beetle,mage mage mage wisp/roller roller beetle beetle mage",
                    new[] { L("mirei", "ここは……竜たちの、お墓ですね。"), S("vulka", "しずかに通ろう。だが、眠りをじゃまする者がいる。"), S("allen", "ほうっておけないよ。") },
                    new[] { L("fio", "お花、そなえておいたよ。"), L("vulka", "……礼を言う。竜は、花の名を忘れない。"), L("allen", "帰りにも、みんなで寄ろう。") }),
                E("q6d", "四つの翼", "天空の回廊", 31, 49, "beetle beetle beetle/mimic wisp wisp wisp,roller roller roller mage/mage mage beetle beetle wisp wisp",
                    new[] { L("gald", "回廊の扉に、くぼみが四つ。手をあわせる場所か。"), L("mirei", "言い伝えの「四翼」……。竜と、三人のなかま。"), L("fio", "翼って、わたしたちのことだったの！？"), L("allen", "みんなで、いっせいに行くよ。せーの！") },
                    new[] { L("allen", "開いた！"), L("vulka", "千年ひらかなかった扉だ。……よい顔をしているな、おまえたち。") }),
                E("q6e", "天空の門番", "天空の祭壇・門", 31, 49, "beetle beetle mage mage/mimic mage mage wisp/guardian",
                    new[] { L("gald", "白亜の番人……。ここにも、いたのか。"), S("vulka", "竜王の約束の門番だ。来るはずの人間を、千年待っている。"), L("allen", "ごめん、待たせたね。通してもらうよ！") },
                    new[] { L("mirei", "番人さんが、ひざをついて……道を、ゆずってくれました。"), L("fio", "「おかえり」って、言ったように聞こえた。"), S("allen", "……うん。行こう。竜王のところへ。") }),
            } },
        };

        /// <summary>もとの章に話を足して、順番にならべる。1〜5章は、もとの話が1話目。最終章だけは、もとの話が5話目になる。</summary>
        public static QuestDef[] Weave(QuestDef[] chapters)
        {
            var list = new List<QuestDef>();
            for (int c = 0; c < chapters.Length; c++)
            {
                var q0 = chapters[c]; string ch = q0.chapter; bool last = c == chapters.Length - 1; var made = extra[q0.id].Select((e, i) => Make(e, q0, chapters, c)).ToList(); made.Insert(last ? made.Count : 0, q0);
                for (int i = 0; i < made.Count; i++) { made[i].chapter = ch + " " + (i + 1) + "話"; made[i].part = c; made[i].episode = i + 1; } list.AddRange(made);
            }
            return list.ToArray();
        }

        // 部屋は、右・上・左とまがりながら進む。ならびは章の中の話ごとに変える
        static readonly int[][] turns = { new[] { 0, 1 }, new[] { 1, 0 }, new[] { 0, -1 }, new[] { -1, 0 } };
        static QuestDef Make(Ep e, QuestDef q0, QuestDef[] ch, int c)
        {
            int k = Array.IndexOf(extra[q0.id], e); var rooms = e.waves.Split('/').Select(r => r.Split(',').Select(w => w.Split(' ')).ToArray()).ToArray(); var list = new List<RoomDef>(); bool big = Db.Enemies.Any(x => x.boss && x.id == rooms[rooms.Length - 1][0][0]);
            // ボスのいない話は、手前の敵を混ぜた部屋を1つはさむ
            if (!big) { var mix = rooms[1][0].Concat(rooms[0][0].Take(2)).Take(5).ToArray(); var l = rooms.ToList(); l.Insert(2, new[] { rooms[0][0].Reverse().ToArray(), mix }); rooms = l.ToArray(); }
            for (int i = 0; i < rooms.Length; i++)
            {
                bool end = i == rooms.Length - 1, boss = end && big; var t = turns[(k + i) % 2 == 0 ? 0 : k % 4 < 2 ? 1 : 3];
                float size = boss ? 22 : end ? 18 : 16; list.Add(new RoomDef { dx = i == 0 ? 0 : t[0] * 25, dy = i == 0 ? 0 : t[1] * 27, w = size, h = size, chest = i == 1, waves = rooms[i] });
            }
            // 強さと報酬は、推奨レベルから決める。報酬は、もとの話の4割くらい
            float up = big ? 1.12f : 1.4f;
            return new QuestDef
            {
                id = e.id, chapter = q0.chapter, name = e.name, place = e.place, enemyElement = q0.enemyElement, theme = q0.theme, rooms = list.ToArray(), before = e.before, after = e.after, recommended = e.lv, hardRecommended = e.hard,
                power = At(ch, e.lv, x => x.recommended, x => x.power) * up, hardPower = At(ch, e.hard, x => x.hardRecommended, x => x.hardPower) * up, gem = 150,
                coin = (int)(At(ch, e.lv, x => x.recommended, x => x.coin) * .04f) * 10, mana = (int)(At(ch, e.lv, x => x.recommended, x => x.mana) * .04f) * 10, exp = (int)(At(ch, e.lv, x => x.recommended, x => x.exp) * .035f) * 10
            };
        }
        /// <summary>もとの章どうしの間を、推奨レベルでなめらかにつなぐ。</summary>
        static float At(QuestDef[] ch, int lv, Func<QuestDef, float> x, Func<QuestDef, float> y)
        {
            for (int i = 1; i < ch.Length; i++) if (lv <= x(ch[i]) || i == ch.Length - 1) { float t = Math.Max(0, Math.Min(1.1f, (lv - x(ch[i - 1])) / (x(ch[i]) - x(ch[i - 1])))); return y(ch[i - 1]) + (y(ch[i]) - y(ch[i - 1])) * t; }
            return 1;
        }
    }
}
