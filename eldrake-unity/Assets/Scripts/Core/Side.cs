using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    /// <summary>サブクエスト1種類。集まるものが決まっていて、難度が4つある。</summary>
    public class SideDef { public string id, name, place, desc, icon; public QuestDef[] tiers; }

    /// <summary>物語のほかに、くり返し挑むクエスト。</summary>
    public static class Side
    {
        public static readonly string[] TierName = { "初級", "中級", "上級", "超級" };
        /// <summary>難度ごとに、クリアが必要な物語の章。</summary>
        static readonly string[] Gate = { "q2", "q3", "q5", "q6" };
        static readonly int[] Rec = { 8, 20, 34, 48 };
        /// <summary>本日2倍は、1日にこの回数まで。</summary>
        public const int BoostMax = 3;

        static readonly int[] None = { 0, 0, 0, 0 };
        public static readonly SideDef[] All =
        {
            Make("exp", "百鬼の修練場", "古戦場ガルム", "経験値がたくさん", "book", Element.Dark, 4, new[] { 1.8f, 3.4f, 5.4f, 8.2f }, new[] { 400, 1000, 2000, 3400 }, new[] { 300, 500, 800, 1200 }, new[] { 300, 500, 800, 1200 }, None, None,
                "goblin goblin bat bat", "goblin goblin goblin mage", "bat bat mage mage goblin", "goblin goblin goblin mage mage"),
            Make("coin", "黄金の宝物庫", "ドルガ坑道・最深部", "コインがたくさん", "coin", Element.Fire, 1, new[] { 1.6f, 2.9f, 4.5f, 6.6f }, new[] { 120, 250, 450, 700 }, new[] { 2800, 6000, 11000, 18000 }, new[] { 300, 500, 800, 1200 }, None, None,
                "goblin goblin goblin", "goblin mage slime slime", "golem"),
            Make("mana", "精霊の泉", "ささやきの森・奥", "マナがたくさん", "mana", Element.Wind, 0, new[] { 1.6f, 2.9f, 4.5f, 6.6f }, new[] { 120, 250, 450, 700 }, new[] { 300, 500, 800, 1200 }, new[] { 2600, 5400, 9500, 15000 }, None, None,
                "slime slime slime slime", "mage mage slime slime", "treant"),
            Make("scale", "竜の巣", "ネーヴェ氷原", "竜を強くする「竜鱗」", "scale", Element.Water, 2, new[] { 1.6f, 2.9f, 4.5f, 6.6f }, new[] { 150, 300, 550, 850 }, None, new[] { 600, 1200, 2000, 3000 }, new[] { 4, 8, 14, 22 }, None,
                "bat bat bat", "slime slime bat bat", "icedragon"),
            Make("light", "輝石の祠", "セラフィン塔・地下", "覚醒に使う「輝石」", "light", Element.Light, 3, new[] { 1.55f, 2.7f, 4.2f, 6.1f }, new[] { 150, 300, 550, 850 }, new[] { 600, 1200, 2000, 3000 }, None, None, new[] { 3, 6, 11, 18 },
                "goblin goblin mage", "mage mage bat bat", "guardian"),
        };

        static SideDef Make(string id, string name, string place, string desc, string icon, Element e, int theme, float[] power, int[] exp, int[] coin, int[] mana, int[] scale, int[] light, params string[] waves)
        {
            var d = new SideDef { id = id, name = name, place = place, desc = desc, icon = icon, tiers = new QuestDef[4] };
            Func<string, string[]> w = s => s.Split(' ');
            // 最後の部屋の前までが準備運動。coin だけは宝箱が2つある
            var rooms = waves.Length > 3
                ? new[] { new RoomDef { w = 18, h = 18, waves = new[] { w(waves[0]), w(waves[1]) } }, new RoomDef { dy = 27, w = 20, h = 20, chest = true, waves = new[] { w(waves[2]), w(waves[3]) } } }
                : new[] { new RoomDef { w = 16, h = 16, chest = id == "coin", waves = new[] { w(waves[0]) } }, new RoomDef { dx = id == "mana" || id == "light" ? -24 : 24, w = 16, h = 16, chest = true, waves = new[] { w(waves[1]) } }, new RoomDef { dy = 27, w = 22, h = 22, waves = new[] { w(waves[2]) } } };
            for (int i = 0; i < 4; i++)
                d.tiers[i] = new QuestDef { id = id + (i + 1), side = id, tier = i, chapter = name, name = TierName[i], place = place, enemyElement = e, theme = theme, power = power[i], hardPower = power[i], recommended = Rec[i], hardRecommended = Rec[i], rooms = rooms, gem = 100, exp = exp[i], coin = coin[i], mana = mana[i], scale = scale[i], light = light[i] };
            return d;
        }
        public static SideDef Of(string id) { return All.FirstOrDefault(d => d.id == id); }
        public static bool Open(SaveData s, int tier = 0) { return s.Quest(Gate[tier]).stars > 0; }
        public static string GateName(int tier) { return Db.Quest(Gate[tier]).chapter; }
        /// <summary>日替わりで、1種類だけ報酬が2倍になる。</summary>
        public static SideDef Featured(int day) { return All[((day % All.Length) + All.Length) % All.Length]; }
        public static bool Boosted(SaveData s, QuestDef q) { return q.side != null && Featured(s.day).id == q.side && s.boost < BoostMax; }
    }

    /// <summary>竜王の塔。1階ずつ上る。上るほど敵が強く、5階ごとにボスがいる。報酬は階ごとに1度だけ。</summary>
    public static class Tower
    {
        /// <summary>Top までは決まった階。その先は「終わりのない塔」で、Sky まで上れる。</summary>
        public const int Top = 30, Sky = 9999; const string Gate = "q3";
        public static readonly QuestDef[] Floors = Enumerable.Range(1, Top).Select(Make).ToArray();
        public static QuestDef Floor(int f) { return f <= Top ? Floors[f - 1] : Deep(f); }
        public static bool IsFloor(string id) { int n; return id.Length > 1 && id[0] == 't' && int.TryParse(id.Substring(1), out n); }

        // 30階から先。階の番号から決まるので、同じ階はいつも同じ敵になる。1階ごとに約2.5%ずつ強くなる
        static readonly string[] bosses = { "kingmushroom", "treant", "kingbeetle", "golem", "kingwisp", "icedragon", "kingroller", "guardian", "kingmimic", "vald", "valganos" }, mobs = { "slime", "goblin", "bat", "mage", "mushroom", "wisp", "roller", "beetle" };
        static QuestDef Deep(int f)
        {
            var r = new Random(f * 7919 + 17); bool big = f % 5 == 0; float p = Floors[Top - 1].power * (float)Math.Pow(1.025, f - Top); int k = big ? 3 : 1, up = Math.Min(f - Top, 100); var a = mobs[r.Next(mobs.Length)]; var b = mobs[r.Next(mobs.Length)]; var c = mobs[r.Next(mobs.Length)];
            Func<int, string[]> pack = n => Enumerable.Range(0, n).Select(i => i % 3 == 0 ? a : i % 3 == 1 ? b : c).ToArray(); var last = big ? new[] { bosses[(f / 5 - Top / 5 - 1) % bosses.Length] } : f % 5 == 3 ? new[] { "mimic", a, b } : pack(5);
            p *= big ? Hunt.Even(last[0]) * .85f : 1.35f; // ボスの階と、群れの階の手ごたえをそろえる
            return new QuestDef
            {
                id = "t" + f, floor = f, chapter = "終わりのない塔", name = f + "階", place = "終わりのない塔", enemyElement = (Element)r.Next(5), theme = r.Next(6), power = p, hardPower = p, recommended = 50, timeLimit = 240,
                rooms = new[] { new RoomDef { w = 17, h = 17, waves = new[] { pack(3), pack(4) } }, new RoomDef { dy = big ? 27 : 25, w = big ? 22 : 18, h = big ? 22 : 18, waves = new[] { last } } },
                gem = big ? 100 : 20, coin = (4000 + up * 120) * k, mana = (3500 + up * 100) * k, exp = 800, scale = (6 + up / 10) * k, light = (6 + up / 10) * k
            };
        }
        /// <summary>その階に挑むときの、戦力の目安。</summary>
        public static int Power(int f) { return (int)(DeepPower * Math.Pow(1.014, f - Top) * (f % 5 == 0 ? 1.35 : 1) / 100) * 100; }
        const float DeepPower = 8000;

        static QuestDef Make(int f)
        {
            string[] boss = { "treant", "golem", "icedragon", "guardian", "vald", "valganos" }; Element[] el = { Element.Wind, Element.Fire, Element.Water, Element.Light, Element.Dark, Element.Dark }; int b = (f - 1) / 5; bool big = f % 5 == 0;
            string[][] sets = { new[] { "slime slime slime", "slime goblin goblin" }, new[] { "goblin goblin bat", "goblin goblin mage" }, new[] { "bat bat bat", "bat bat mage mage" }, new[] { "mage mage goblin", "goblin goblin mage mage" }, new[] { "goblin bat mage", "goblin goblin mage bat" } }; var set = sets[(f - 1) % 5]; float x = f - 1, p = 1.7f + x * .17f + x * x * .0024f; int k = big ? 3 : 1;
            var last = big ? boss[b] : set[1] + (f > 5 ? " goblin" : "") + (f > 20 ? " mage" : "");
            return new QuestDef
            {
                id = "t" + f, floor = f, chapter = "竜王の塔", name = f + "階", place = "竜王の塔", enemyElement = big ? el[b] : (Element)((f + b) % 5), theme = new[] { 0, 1, 2, 3, 4, 5 }[b], power = p, hardPower = p, recommended = 8 + (int)Math.Round((f - 1) * 1.45), timeLimit = 240,
                rooms = new[] { new RoomDef { w = 17, h = 17, waves = (f > 10 ? new[] { set[0], set[1] } : new[] { set[0] }).Select(w => w.Split(' ')).ToArray() }, new RoomDef { dy = big ? 27 : 25, w = big ? 22 : 18, h = big ? 22 : 18, waves = new[] { last.Split(' ') } } },
                gem = big ? 300 : 80, coin = (600 + f * 120) * k, mana = (600 + f * 110) * k, exp = 100 + f * 22, scale = (2 + f / 6) * k, light = (1 + f / 6) * k
            };
        }
        public static bool Open(SaveData s) { return s.Quest(Gate).stars > 0; }
        public static string GateName { get { return Db.Quest(Gate).chapter; } }
        /// <summary>次に挑む階。のぼりきっていれば null。</summary>
        public static QuestDef Next(SaveData s) { return s.tower >= Sky ? null : Floor(s.tower + 1); }
    }

    /// <summary>週替わりの強敵が持つ特性。</summary>
    public class HuntTrait { public static readonly HuntTrait None = new HuntTrait(); public string name, desc, tip; public float atk = 1, guard = 1, regen, poison; public bool fast; /// <summary>shell: 有利な属性でない攻撃の通りやすさ。normal: 通常攻撃の通りやすさ。</summary>
        public float shell = 1, normal = 1; }

    /// <summary>週替わりの強敵。月曜に、ボスと特性が入れかわる。3つの段があり、石は段ごとに週1回だけ、装備は勝つたびに落ちる。</summary>
    public static class Hunt
    {
        const string Gate = "q4"; public static readonly string[] RankName = { "中級", "上級", "極級" }; static readonly int[] rec = { 28, 50, 50 }, gem = { 200, 300, 500 }; static readonly float[] pow = { 3.4f, 11f, 17.5f };
        static readonly string[] foes = { "kingbeetle", "icedragon", "kingwisp", "golem", "kingmimic", "guardian", "kingroller", "vald", "kingmushroom", "treant", "valganos" }; static readonly float[] even = { 1, 1.05f, .8f, 1.15f, 1, .88f, .92f, .82f, 1.15f, 1.15f, .8f };
        static readonly HuntTrait[] traits =
        {
            new HuntTrait { name = "剛力", desc = "攻撃が、とても重い", tip = "赤い範囲をよく見て回避しよう", atk = 1.35f },
            new HuntTrait { name = "堅守", desc = "ふだんは、ダメージが半分になる", tip = "ため攻撃でブレイクした所をねらおう", guard = .5f },
            new HuntTrait { name = "俊足", desc = "休まず、つぎつぎに攻撃してくる", tip = "攻撃の合間に、少しずつ当てよう", fast = true },
            new HuntTrait { name = "再生", desc = "HPが、少しずつもどる", tip = "竜化とスキルで、一気に押しきろう", regen = .0035f },
            new HuntTrait { name = "猛毒", desc = "どの攻撃にも、毒がある", tip = "回復できる仲間を連れていこう", poison = .6f },
        };
        /// <summary>何週めか。day は 2024年1月1日（月曜）から数えた日数。</summary>
        public static int Week(int day) { return day / 7; }
        public static int DaysLeft(int day) { return 7 - day % 7; }
        public static bool Open(SaveData s) { return s.Quest(Gate).stars > 0; }
        public static string GateName { get { return Db.Quest(Gate).chapter; } }
        public static HuntTrait Trait(int week) { return traits[week % traits.Length]; }
        public static bool Done(SaveData s, int rank) { return (s.huntDone & 1 << rank) != 0; }
        /// <summary>どのボスでも、同じくらいの手ごたえにそろえる倍率。</summary>
        public static float Even(string id) { return (float)Math.Pow(13000 / Db.Enemy(id).hp, .7) * even[Array.IndexOf(foes, id)]; }
        /// <summary>rank は 1〜3。</summary>
        public static QuestDef Make(int week, int rank)
        {
            var foe = Db.Enemy(foes[week % foes.Length]); int i = rank - 1; var e = (Element)(week * 3 % 5); float size = Even(foe.id);
            return new QuestDef
            {
                id = "hunt" + rank, hunt = rank, trait = Trait(week), chapter = "週替わりの強敵", name = RankName[i], place = "強敵の間", enemyElement = e, theme = week % 6, power = pow[i] * size, hardPower = pow[i] * size, recommended = rec[i], timeLimit = 240,
                rooms = new[] { new RoomDef { w = 24, h = 24, waves = new[] { new[] { foe.id } } } }, gem = gem[i], coin = new[] { 2500, 6000, 10000 }[i], mana = new[] { 2500, 6000, 10000 }[i], scale = new[] { 4, 10, 18 }[i], light = new[] { 4, 10, 18 }[i]
            };
        }
    }

    /// <summary>目標と、そのごほうび。steps が1つなら1回きり、いくつもあれば順に進む。</summary>
    public class MissionDef { public string id, text; public bool daily; public int[] steps, gems; public Func<SaveData, int> count; }

    public static class Missions
    {
        static MissionDef Day(string id, string text, int n, int gem, Func<SaveData, int> f) { return new MissionDef { id = "d_" + id, text = text, daily = true, steps = new[] { n }, gems = new[] { gem }, count = f }; }
        static MissionDef Long(string id, string text, int[] steps, Func<SaveData, int> f) { return new MissionDef { id = id, text = text, steps = steps, gems = new[] { 100, 200, 300, 500 }, count = f }; }
        public static readonly MissionDef[] All =
        {
            Day("win", "クエストを{0}回クリアする", 3, 50, s => s.dayWin),
            Day("side", "サブクエストを{0}回クリアする", 1, 50, s => s.daySide),
            Day("grow", "レベル・武器・竜などを{0}回強化する", 2, 50, s => s.dayGrow),
            Long("wins", "クエストを{0}回クリアする", new[] { 10, 30, 100, 300 }, s => s.quests.Sum(q => q.clears) + s.tower),
            Long("sides", "サブクエストを{0}回クリアする", new[] { 5, 20, 60, 150 }, s => s.quests.Where(q => Side.All.Any(d => d.tiers.Any(t => t.id == q.id))).Sum(q => q.clears)),
            Long("tower", "竜王の塔を{0}階まで上る", new[] { 5, 10, 20, 30 }, s => s.tower),
            Long("deep", "終わりのない塔を{0}階まで上る", new[] { 35, 40, 50, 70 }, s => s.tower),
            Long("hunt", "週替わりの強敵に{0}回勝つ", new[] { 1, 5, 15, 40 }, s => s.huntWins),
            Long("rush", "ボス連戦を{0}回勝ちぬく", new[] { 1, 5, 15, 40 }, s => s.rushWins),
            Long("trip", "探索隊を{0}回送り出す", new[] { 1, 10, 40, 120 }, s => s.tripCount),
            Long("album", "図鑑に装備を{0}種類のせる", new[] { 8, 16, 28, 42 }, Album.GearCount),
            Long("foes", "図鑑に敵を{0}種類のせる", new[] { 6, 12, 16, 20 }, Album.FoeCount),
            new MissionDef { id = "dragons", text = "竜を{0}体集める", steps = new[] { 2, 3, 5 }, gems = new[] { 100, 200, 500 }, count = s => s.dragons.Count },
            Long("gear", "装備の強化を、合わせて{0}にする", new[] { 3, 15, 50, 120 }, s => s.charms.Sum(c => c.plus)),
            Long("stars", "★を{0}個集める", new[] { 9, 40, 100, 200 }, s => s.quests.Where(q => !q.id.StartsWith("t")).Sum(q => q.stars + q.hardStars)),
            new MissionDef { id = "heroes", text = "仲間を{0}人集める", steps = new[] { 4, 6, 9, 12, 15 }, gems = new[] { 100, 200, 300, 500, 500 }, count = s => s.heroes.Count },
            Long("level", "だれかをレベル{0}にする", new[] { 15, 25, 40, 50 }, s => s.heroes.Max(h => h.level)),
            Long("awaken", "仲間の覚醒を、合わせて{0}にする", new[] { 1, 5, 15, 30 }, s => s.heroes.Sum(h => h.awaken)),
            Long("dragon", "竜の強化を、合わせて{0}にする", new[] { 1, 5, 12, 25 }, s => s.dragons.Sum(d => d.awaken)),
        };
        /// <summary>いま挑んでいる段（受けとった段の次）。ぜんぶ受けとっていれば -1。</summary>
        public static int Step(SaveData s, MissionDef m) { for (int i = 0; i < m.steps.Length; i++) if (!s.claimed.Contains(m.id + i)) return i; return -1; }
        public static bool Ready(SaveData s, MissionDef m) { int i = Step(s, m); return i >= 0 && m.count(s) >= m.steps[i]; }
        public static int ReadyCount(SaveData s) { return All.Count(m => Ready(s, m)); }
        /// <summary>ごほうびを受けとる。もらった石の数を返す（まだなら 0）。</summary>
        public static int Claim(SaveData s, MissionDef m) { if (!Ready(s, m)) return 0; int i = Step(s, m); s.claimed.Add(m.id + i); s.gems += m.gems[i]; return m.gems[i]; }
    }
}
