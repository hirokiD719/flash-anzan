using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    /// <summary>章の中の話。もとの6章（Db.Chapters）に4話ずつ足して、第1部を全30話にする。第2部は sea にまとめて書く。敵と部屋はここで、会話は Scenario で決める。</summary>
    public static class Episodes
    {
        /// <summary>1話ぶんの下書き。waves は部屋ごとに「/」で区切り、1部屋の中の波は「,」で区切る。</summary>
        class Ep { public string id, name, place, waves; public int lv, hard; }
        static Ep E(string id, string name, string place, int lv, int hard, string waves) { return new Ep { id = id, name = name, place = place, lv = lv, hard = hard, waves = waves }; }

        static readonly Dictionary<string, Ep[]> extra = new Dictionary<string, Ep[]>
        {
            { "q1", new[] {
                E("q1b", "毒きのこの谷", "ささやきの森・谷", 2, 17, "mushroom mushroom/slime mushroom mushroom,goblin mushroom/mushroom mushroom mushroom goblin"),
                E("q1c", "動く宝箱", "ささやきの森・古い納屋", 3, 18, "goblin goblin slime/bat bat goblin/mimic"),
                E("q1d", "風車の町の鬼火", "風車の町", 4, 19, "wisp wisp/wisp wisp bat bat,wisp wisp goblin/wisp wisp wisp mage"),
                E("q1e", "森のぬし", "ささやきの森・出口", 5, 21, "mushroom goblin goblin/wisp wisp mushroom mushroom/kingmushroom"),
            } },
            { "q2", new[] {
                E("q2b", "落石の道", "ドルガ坑道・北の口", 7, 25, "roller roller/goblin goblin roller,roller roller bat/roller roller roller mage"),
                E("q2c", "花火師の蔵", "ドルガ坑道・ふもとの村", 8, 26, "wisp wisp wisp/goblin goblin wisp wisp/wisp wisp mage mage,wisp wisp wisp"),
                E("q2d", "ヨロイムシの巣", "ドルガ坑道・地下", 9, 27, "beetle beetle/roller roller beetle/beetle beetle beetle"),
                E("q2e", "大甲虫ゴウガ", "ドルガ坑道・大空洞", 11, 29, "beetle beetle roller/wisp wisp beetle beetle/kingbeetle"),
            } },
            { "q3", new[] {
                E("q3b", "氷の湖をわたれ", "ネーヴェ湖", 13, 33, "slime slime beetle/wisp wisp slime slime,beetle beetle/beetle beetle wisp wisp"),
                E("q3c", "星読みの塔", "ネーヴェの岸", 14, 34, "mage mage bat bat/wisp wisp mage/mage mage mage wisp,wisp wisp wisp mage"),
                E("q3d", "ふぶきの宝物庫", "雪にうもれた砦", 16, 35, "beetle roller roller/slime slime mage mage,roller roller beetle/mimic mimic"),
                E("q3e", "鬼火の王", "ネーヴェの峠", 17, 36, "wisp wisp wisp/wisp wisp mage mage/kingwisp"),
            } },
            { "q4", new[] {
                E("q4b", "王都の門", "王都セラフィン", 19, 39, "goblin goblin beetle/mage mage goblin goblin,beetle beetle mage/beetle beetle goblin goblin mage"),
                E("q4c", "塔の地下牢", "セラフィン塔・地下牢", 21, 40, "wisp wisp mage mage/roller roller beetle beetle/mage mage wisp wisp wisp,beetle beetle beetle"),
                E("q4d", "赤獅子の試し", "赤獅子の野営地", 22, 41, "goblin goblin goblin/roller roller goblin goblin,goblin goblin mage mage/beetle beetle goblin goblin goblin"),
                E("q4e", "大岩ドルメン", "グラウへの山道", 24, 42, "roller roller roller/beetle beetle roller roller/kingroller"),
            } },
            { "q5", new[] {
                E("q5b", "影の追っ手", "廃城グラウ・裏門", 26, 45, "bat bat mage wisp/goblin goblin mage mage,bat bat bat wisp wisp/mage mage wisp wisp beetle"),
                E("q5c", "剣聖の庭", "雲見の庭", 27, 46, "beetle beetle wisp wisp/roller roller mage mage,beetle beetle beetle/mage mage beetle beetle wisp"),
                E("q5d", "黒い宝物庫", "天空の道・古い蔵", 28, 47, "mimic wisp wisp/beetle beetle mage mage/mimic mimic,mimic mage mage"),
                E("q5e", "宝箱の王", "天空の道・大広間", 29, 48, "mimic beetle beetle/wisp wisp wisp mage mage/kingmimic"),
            } },
            { "q6", new[] {
                E("q6b", "雲の階段", "雲海", 30, 48, "bat bat bat wisp/wisp wisp mage mage,bat bat beetle beetle/wisp wisp wisp beetle beetle"),
                E("q6c", "竜のねむる丘", "天空の墓所", 30, 48, "roller roller wisp wisp/mage mage beetle beetle,mage mage mage wisp/roller roller beetle beetle mage"),
                E("q6d", "四つの翼", "天空の回廊", 31, 49, "beetle beetle beetle/mimic wisp wisp wisp,roller roller roller mage/mage mage beetle beetle wisp wisp"),
                E("q6e", "天空の門番", "天空の祭壇・門", 31, 49, "beetle beetle mage mage/mimic mage mage wisp/guardian"),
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
            list.AddRange(Sea(chapters)); return list.ToArray();
        }

        /// <summary>第2部「海の底のメルヴィへ」。章ごとに5話で、5話目がボス。章を足すときは、ここに1つ足す。</summary>
        class Part2 { public string id, name; public Element element; public int theme; public Ep[] eps; }
        static readonly Part2[] sea =
        {
            new Part2 { id = "w1", name = "第2部 第1章", element = Element.Water, theme = 6, eps = new[] {
                E("w1a", "潮風の船長", "ポルカへの街道", 33, 50, "crab crab goblin goblin/bat bat mage mage,crab crab crab mage/crab crab goblin goblin mage"),
                E("w1b", "歌う灯台", "港町ポルカ", 33, 50, "jelly jelly crab/wisp wisp jelly jelly,crab crab jelly jelly/jelly jelly jelly mage mage"),
                E("w1c", "市場の大ガニ", "ポルカの魚市場", 34, 50, "crab crab crab/crab crab jelly jelly/kingcrab"),
                E("w1d", "手紙どろぼう", "ポルカの倉庫街", 34, 50, "bat bat goblin goblin/mage mage bat bat,mimic goblin goblin/goblin goblin mage mage bat"),
                E("w1e", "夜便局のネリネ", "ポルカの灯台", 35, 50, "jelly jelly mage mage/bat bat bat crab crab/nerine"),
            } },
            new Part2 { id = "w2", name = "第2部 第2章", element = Element.Dark, theme = 7, eps = new[] {
                E("w2a", "まっ白な海図", "霧の海", 36, 50, "jelly jelly jelly/ghost ghost jelly jelly,crab crab ghost/ghost ghost jelly jelly crab"),
                E("w2b", "沈んだ鐘", "鐘の沈む入り江", 36, 50, "ghost ghost crab crab/jelly jelly ghost ghost,wisp wisp jelly/ghost ghost ghost wisp wisp"),
                E("w2c", "幽霊船の食堂", "沈まない船", 37, 50, "ghost ghost ghost/mimic ghost ghost,ghost ghost wisp wisp/mimic mimic ghost ghost"),
                E("w2d", "船乗りの手紙", "沈まない船・甲板", 38, 50, "ghost ghost mage mage/ghost ghost ghost jelly jelly,mage mage wisp wisp/ghost ghost ghost mage mage"),
                E("w2e", "幽霊船長", "しおさい号", 39, 50, "ghost ghost jelly jelly/ghost ghost ghost mage/ghostcaptain"),
            } },
            new Part2 { id = "w3", name = "第2部 第3章", element = Element.Water, theme = 8, eps = new[] {
                E("w3a", "泡のかさ", "海の底への道", 40, 50, "jelly jelly crab crab/moray jelly jelly,crab crab moray/jelly jelly jelly moray moray"),
                E("w3b", "しゃべらない少女", "珊瑚の森", 40, 50, "moray moray/crab crab moray,moray moray jelly/moray moray moray crab"),
                E("w3c", "ミレイの筆談", "珊瑚の森・泉", 41, 50, "moray moray crab/jelly jelly moray moray,crab crab crab/moray moray moray jelly jelly"),
                E("w3d", "引き返せの石", "石のならぶ道", 42, 50, "crab crab moray moray/roller roller jelly jelly,moray moray moray/roller roller moray moray crab"),
                E("w3e", "珊瑚の門番", "シレーヌの門", 43, 50, "moray moray jelly jelly/crab crab moray moray moray/coralguard"),
            } },
            new Part2 { id = "w4", name = "第2部 第4章", element = Element.Dark, theme = 9, eps = new[] {
                E("w4a", "音のない国", "シレーヌ", 44, 50, "echofish echofish echofish/echofish echofish jelly jelly,echofish echofish wisp wisp/echofish echofish echofish echofish"),
                E("w4b", "船長の帽子", "シレーヌ・パン屋通り", 44, 50, "echofish echofish crab crab/moray moray echofish echofish,echofish echofish echofish/mimic echofish echofish echofish"),
                E("w4c", "ひび割れる空", "シレーヌ・鐘の広場", 45, 50, "echofish echofish wisp wisp/mage mage echofish echofish,wisp wisp echofish echofish/mage mage echofish echofish echofish"),
                E("w4d", "コラルの声", "シレーヌの門の外", 46, 50, "moray moray echofish echofish/echofish echofish echofish mage,moray moray moray/moray moray echofish echofish mage"),
                E("w4e", "泡をやぶる者", "シレーヌの空", 47, 50, "echofish echofish wisp wisp/echofish echofish echofish mage mage/angler"),
            } },
            new Part2 { id = "w5", name = "第2部 第5章", element = Element.Wind, theme = 10, eps = new[] {
                E("w5a", "メルヴィの決心", "シレーヌ・夜明け", 47, 50, "echofish echofish sack/sack sack echofish echofish,sack echofish echofish/sack sack echofish echofish wisp"),
                E("w5b", "夜便局", "夜便局・窓口", 47, 50, "sack sack stamp/stamp stamp sack,sack sack sack stamp/stamp stamp sack sack sack"),
                E("w5c", "ヴルカの答え", "夜便局・百年の棚", 48, 50, "stamp stamp sack/mimic sack sack,stamp stamp stamp/mimic stamp stamp sack sack"),
                E("w5d", "ネリネの一通", "夜便局・いちばん奥", 48, 50, "ghost ghost sack/stamp stamp ghost ghost,sack sack stamp stamp/ghost ghost stamp stamp sack"),
                E("w5e", "届けない係", "夜便局・閉じた目の間", 49, 50, "sack sack stamp/stamp stamp stamp sack sack/nerine2"),
            } },
            new Part2 { id = "w6", name = "第2部 最終章", element = Element.Water, theme = 11, eps = new[] {
                E("w6a", "布をとく", "シレーヌ・鐘つき通り", 49, 50, "unsaid unsaid echofish/unsaid unsaid echofish echofish,unsaid unsaid unsaid/unsaid unsaid unsaid echofish echofish"),
                E("w6b", "八さいの手紙", "シレーヌ・パン屋の前", 49, 50, "unsaid unsaid sack/unsaid unsaid moray moray,unsaid unsaid unsaid sack/unsaid unsaid unsaid moray moray"),
                E("w6c", "花火の合図", "シレーヌの空の下", 50, 50, "unsaid unsaid jelly jelly/moray moray unsaid unsaid,unsaid unsaid unsaid jelly/unsaid unsaid unsaid moray moray"),
                E("w6d", "言えなかった海", "クジラの腹の下", 50, 50, "unsaid unsaid unsaid/unsaid unsaid ghost ghost,unsaid unsaid unsaid ghost/unsaid unsaid unsaid ghost ghost"),
                E("w6e", "海がうたう日", "言わずのクジラの海", 50, 50, "unsaid unsaid unsaid/unsaid unsaid unsaid ghost ghost/whale"),
            } },
        };
        static IEnumerable<QuestDef> Sea(QuestDef[] first)
        {
            var last = first[first.Length - 1];
            for (int c = 0; c < sea.Length; c++) for (int i = 0; i < sea[c].eps.Length; i++)
                {
                    var s = sea[c]; var e = s.eps[i]; bool end = i == s.eps.Length - 1; var rooms = Rooms(e, i); bool big = Boss(e); float t = (c * 5 + i) / 9f, up = big ? 1.12f : 1.3f, pay = end ? 1.05f : .5f;
                    yield return new QuestDef
                    {
                        id = e.id, chapter = s.name + " " + (i + 1) + "話", name = e.name, place = e.place, enemyElement = e.id == "w1e" || e.id == "w5e" ? Element.Dark : s.element, theme = e.id == "w4d" ? 8 : e.id == "w5a" || e.id == "w6a" || e.id == "w6b" || e.id == "w6c" ? 9 : s.theme, rooms = rooms, before = Scenario.Of(e.id, "before"), after = Scenario.Of(e.id, "after"), recommended = e.lv, hardRecommended = e.hard, part = 6 + c, episode = i + 1,
                        power = (last.power + .1f + t * .9f) * up, hardPower = (last.hardPower + .3f + t * .5f) * up, gem = end ? 300 : 150, coin = (int)(last.coin * pay * (1 + t * .2f)), mana = (int)(last.mana * pay * (1 + t * .2f)), exp = (int)(last.exp * pay * (1 + t * .2f)),
                        joinAfter = e.id == "w1a" ? "kai" : e.id == "w4d" ? "coral" : e.id == "w5e" ? "nerine" : null, dragonAfter = e.id == "w1e" ? "melvie" : null, dragonHero = e.id == "w1e" ? "mirei" : null
                    };
                }
        }
        /// <summary>第2部を何章まで公開しているか。</summary>
        public static int SeaChapters { get { return sea.Length; } }

        // 部屋は、右・上・左とまがりながら進む。ならびは章の中の話ごとに変える
        static readonly int[][] turns = { new[] { 0, 1 }, new[] { 1, 0 }, new[] { 0, -1 }, new[] { -1, 0 } };
        static bool Boss(Ep e) { string id = e.waves.Substring(e.waves.LastIndexOf('/') + 1).Split(' ', ',')[0]; return Db.Enemies.Any(x => x.boss && x.id == id); }
        static RoomDef[] Rooms(Ep e, int k)
        {
            var rooms = e.waves.Split('/').Select(r => r.Split(',').Select(w => w.Split(' ')).ToArray()).ToArray(); var list = new List<RoomDef>(); bool big = Boss(e);
            // ボスのいない話は、手前の敵を混ぜた部屋を1つはさむ
            if (!big) { var mix = rooms[1][0].Concat(rooms[0][0].Take(2)).Take(5).ToArray(); var l = rooms.ToList(); l.Insert(2, new[] { rooms[0][0].Reverse().ToArray(), mix }); rooms = l.ToArray(); }
            for (int i = 0; i < rooms.Length; i++)
            {
                bool end = i == rooms.Length - 1, boss = end && big; var t = turns[(k + i) % 2 == 0 ? 0 : k % 4 < 2 ? 1 : 3];
                float size = boss ? 22 : end ? 18 : 16; list.Add(new RoomDef { dx = i == 0 ? 0 : t[0] * 25, dy = i == 0 ? 0 : t[1] * 27, w = size, h = size, chest = i == 1, waves = rooms[i] });
            }
            return list.ToArray();
        }
        static QuestDef Make(Ep e, QuestDef q0, QuestDef[] ch, int c)
        {
            int k = Array.IndexOf(extra[q0.id], e); var list = Rooms(e, k); bool big = Boss(e);
            // 強さと報酬は、推奨レベルから決める。報酬は、もとの話の4割くらい
            float up = big ? 1.12f : 1.4f;
            return new QuestDef
            {
                id = e.id, chapter = q0.chapter, name = e.name, place = e.place, enemyElement = q0.enemyElement, theme = q0.theme, rooms = list, before = Scenario.Of(e.id, "before"), after = Scenario.Of(e.id, "after"), recommended = e.lv, hardRecommended = e.hard,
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
