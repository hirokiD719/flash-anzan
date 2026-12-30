using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    /// <summary>イベントの交換所にならぶ品。hero なら仲間（2回目からは覚醒）、それ以外は icon の素材を n 個。</summary>
    public class FestivalItem { public string icon, name, hero; public int n, cost, limit; }

    /// <summary>期間限定のイベント1回分。from は 2024年1月1日から数えた日数（SaveData.day と同じ）。</summary>
    public class FestivalDef
    {
        /// <summary>tab は召喚の札、token は集めるもの、icon はその絵、art は背景の絵、gift は毎日の贈り物の呼び名、hello は初日のあいさつ、tint は入口の色。</summary>
        public string id, name, tab, token, art, icon = "tama", gift = "お年玉", hello = "あけましておめでとう！"; public uint tint = 0xd0202c; public int from, days = Festival.Span; public string[] heroes; /// <summary>限定の竜。いないイベントもある。</summary>
        public string dragon; public QuestDef[] quests = new QuestDef[0]; public FestivalItem[] shop = new FestivalItem[0];
        /// <summary>イベント召喚で会える、限定の仲間と竜。</summary>
        public string[] Cast { get { return dragon == null ? heroes : heroes.Concat(new[] { dragon }).ToArray(); } }
        static int Rarity(string id) { var d = Db.Dragon(id); return d != null ? d.rarity : Db.Hero(id).rarity; }
        public string[] Pick(int rarity) { return Cast.Where(id => Rarity(id) == rarity).ToArray(); }
        public string[] Names(int rarity) { return Pick(rarity).Select(id => { var d = Db.Dragon(id); return d != null ? d.name : Db.Hero(id).name; }).ToArray(); }
        public bool On(int day) { return day >= from && day < from + days; }
        public int DaysLeft(int day) { return from + days - day; }
    }

    /// <summary>2週間ごとのイベント。限定の仲間（HeroDef.fes）は、イベント召喚か交換所だけで会える。一度仲間になれば、終わったあともずっと使える。</summary>
    public static class Festival
    {
        public const int Span = 14, BoostMax = 3, FirstGift = 1500, DayGift = 150, LeftCoin = 100;
        public static readonly string[] TierName = { "初級", "中級", "上級", "超級", "絶級" };
        // All より前に置く（上から順に用意されるため）
        static readonly int[] Rec = { 5, 25, 50, 50, 50 };
        /// <summary>いちばん上の段のボスの特性。強くて速い。</summary>
        static readonly HuntTrait Rage = new HuntTrait { name = "怒り", desc = "休まず、重い攻撃をくり出す", tip = "赤い範囲をよく見て回避し、ブレイクした所をねらおう", atk = 1.15f, fast = true };
        static Line L(string who, string text) { return new Line(who, text); }
        static Line S(string who, string text) { return new Line(who, text, "serious"); }

        // 新しいイベントは、ここへ足す。期間は重ねない
        public static FestivalDef[] All =
        {
            new FestivalDef
            {
                id = "newyear27", name = "謹賀新年", tab = "お正月", token = "福玉", art = "newyear", from = 1096, heroes = new[] { "amane", "shishiri", "mei" },
                quests = Make("newyear27", "天空の初詣", "初日の参道", "kagamimochi", "benimochi", "mochi", 3, new[] { Element.Water, Element.Wind, Element.Dark, Element.Fire, Element.Light }, new[] { 1.05f, 3.3f, 9.2f, 13f, 17f },
                    new[] { L("mei", "たいへんです〜！ かがみもちが、福玉をぜんぶ食べちゃいました〜！ メイも食べたかったのに〜！"), L("allen", "福玉？"), L("amane", "一年ぶんの「いいこと」が、ぎゅーっとつまった玉だよ！ みんなにくばって、バンザイするの！"), L("shishiri", "わっはっは！ 食いすぎて、山みたいにふくれてるよ！ かみごたえ、ありそうだねえ！"), S("amane", "よーし、みんなで、つっついちゃおう！ 今年さいしょの、大さわぎだよ！"), L("allen", "もちろん！ みんなで、おもちつきだ！") },
                    new[] { L("mei", "しぼみました〜！ 福玉が、ころころ出てきます〜！"), L("shishiri", "おっ、またふくらんできた！ いいねえ、おかわり自由の祭りだよ！"), L("amane", "あつめた福玉は、いいものと、とりかえっこ！ はい、バンザーイ！"), L("allen", "あけましておめでとう！ 今年も、いっしょに冒険しよう！") },
                    new[] { L("mei", "あわわ〜！ こんどは、赤いおもちが来ました〜！"), L("shishiri", "紅白そろって、めでたいねえ！ ……って、でっか！"), S("amane", "あれはね、紅かがみもち大王！ 白いほうのお兄ちゃん！ すっごく強いよ、わくわくするね！"), L("allen", "なら、しっかり育てた全力の隊で行こう！") }),
                shop = new[]
                {
                    new FestivalItem { icon = "party", name = "メイ", hero = "mei", n = 1, cost = 200, limit = 6 }, new FestivalItem { icon = "gem", name = "竜晶石", n = 300, cost = 100, limit = 10 },
                    new FestivalItem { icon = "scale", name = "竜鱗", n = 10, cost = 60, limit = 10 }, new FestivalItem { icon = "light", name = "輝石", n = 10, cost = 60, limit = 10 },
                    new FestivalItem { icon = "coin", name = "コイン", n = 5000, cost = 40, limit = 10 }, new FestivalItem { icon = "mana", name = "マナ", n = 5000, cost = 40, limit = 10 }
                }
            },
            new FestivalDef
            {
                id = "snowlight27", name = "雪灯りの祭典", tab = "雪まつり", token = "雪灯り", icon = "snowlamp", art = "snowfest", gift = "雪の贈り物", hello = "雪灯りの祭典へようこそ！", tint = 0x2a5ac8, from = 1110, heroes = new[] { "sylvie", "lumie", "cocotte" },
                quests = Make("snowlight27", "雪灯りの都", "まっくらな雪の広場", "yukiking", "kuroyuki", "yuki", 2, new[] { Element.Wind, Element.Water, Element.Light, Element.Dark, Element.Dark }, new[] { 1.05f, 3.3f, 9.2f, 13f, 17f },
                    new[] { L("cocotte", "うわーん、まっくら！ ゆきだるまが、町の雪灯りを、ぜんぶ食べちゃったの！"), L("allen", "ゆきだるまが、食べた！？"), L("sylvie", "広場のみんなで作った、大きいやつ。王冠をのせたら、その気になっちゃった。"), L("lumie", "あはは、いい食べっぷりだ！ でも、あれは旅人の目印だからな。返してもらおう！"), L("allen", "それは大変だ。取りかえしに行こう！"), L("sylvie", "うん！ 氷の上なら、わたしにまかせ……わっ！ ……ここ、まだ地面だった。") },
                    new[] { L("cocotte", "やったあ！ おなかから、雪灯りが、ぽろぽろ出てきたよ！"), L("lumie", "見ろ、町に灯がもどっていくぞ！ きれいだなあ！"), L("sylvie", "でもあの子、また起きあがってる。まだまだ、おどり足りないみたい！"), L("cocotte", "集めた雪灯りは、あたしたちが、いいものと交換するね！") },
                    new[] { L("cocotte", "た、たいへん！ こんどは、まっ黒なのが来たあ！"), L("sylvie", "うわ、大きい。あんな子、だれも作ってないよ？"), L("lumie", "消えた灯の影が、集まったやつだな。さっきのより、ずっと手ごわいぞ！"), L("allen", "それなら、いちばん強い隊で行こう。みんな、気をつけて！") }),
                shop = new[]
                {
                    new FestivalItem { icon = "party", name = "ココット", hero = "cocotte", n = 1, cost = 200, limit = 6 }, new FestivalItem { icon = "gem", name = "竜晶石", n = 300, cost = 100, limit = 10 },
                    new FestivalItem { icon = "scale", name = "竜鱗", n = 10, cost = 60, limit = 10 }, new FestivalItem { icon = "light", name = "輝石", n = 10, cost = 60, limit = 10 },
                    new FestivalItem { icon = "coin", name = "コイン", n = 5000, cost = 40, limit = 10 }, new FestivalItem { icon = "mana", name = "マナ", n = 5000, cost = 40, limit = 10 }
                }
            },
            new FestivalDef
            {
                id = "oni27", name = "鬼灯りの節分祭", tab = "節分祭", token = "福豆", icon = "fukumame", art = "onifest", gift = "福の贈り物", hello = "鬼灯りの節分祭へようこそ！", tint = 0xb8381c, from = 1124, heroes = new[] { "kureha", "momoha", "komame" },
                quests = Make("oni27", "鬼灯りの社", "鬼火のゆれる境内", "akaoni", "kurooni", "kooni", 5, new[] { Element.Water, Element.Fire, Element.Wind, Element.Light, Element.Dark }, new[] { 1.05f, 3.3f, 9.2f, 13f, 17f },
                    new[] { L("komame", "たいへんだーっ！ 赤鬼の大将が、福豆を、升ごと持ってっちゃった！"), L("allen", "豆を！？ 鬼って、豆がきらいなんじゃないの？"), L("kureha", "ほほほ、すまぬのう！ あれは、わらわの里の大将じゃ。「鬼は外」と言われすぎて、すねてしもうた！"), L("allen", "すねちゃったんだ……。"), L("momoha", "豆がないと、豆まきが、まめにできません！ ……ふふっ、いまのは、じょうだんです！"), L("kureha", "すねた子は、遊んでやれば、すぐ笑うわ！ みなのもの、ついてまいれーっ！") },
                    new[] { L("komame", "やったー！ 福豆、ざっくざく出てきたよ！"), L("kureha", "これ、大将。泣くでない。おぬしの分の席も、ちゃんとあるわ。"), L("momoha", "わあ、また立ちあがりました！ まだ、あばれ足りないみたいです！"), L("komame", "集めた福豆は、うちの店で、いいものと交換するよ！") },
                    new[] { L("komame", "ひゃあ！ こ、こんどは、まっ黒な鬼！"), L("kureha", "なんと、「鬼は外」が、つもりつもって形になりおった！ これは、大物じゃぞ！"), L("momoha", "強そうですね……うでが、鳴ります！"), L("allen", "それなら、いちばん強い隊で行こう。……あの鬼にも、「内」って言ってあげたいな。") }),
                shop = new[]
                {
                    new FestivalItem { icon = "party", name = "コマメ", hero = "komame", n = 1, cost = 200, limit = 6 }, new FestivalItem { icon = "gem", name = "竜晶石", n = 300, cost = 100, limit = 10 },
                    new FestivalItem { icon = "scale", name = "竜鱗", n = 10, cost = 60, limit = 10 }, new FestivalItem { icon = "light", name = "輝石", n = 10, cost = 60, limit = 10 },
                    new FestivalItem { icon = "coin", name = "コイン", n = 5000, cost = 40, limit = 10 }, new FestivalItem { icon = "mana", name = "マナ", n = 5000, cost = 40, limit = 10 }
                }
            },
            new FestivalDef
            {
                id = "carnival27", name = "チョコと花のカーニバル", tab = "カーニバル", token = "ハートチョコ", icon = "hchoco", art = "carnival", gift = "お菓子の贈り物", hello = "カーニバルへようこそ！", tint = 0xd84a86, from = 1138, heroes = new[] { "rosetta", "gateau" }, dragon = "miel",
                quests = Make("carnival27", "お菓子の町ショコラ", "あまい香りの大通り", "chocoking", "rubyking", "hitokuchi", 12, new[] { Element.Water, Element.Wind, Element.Fire, Element.Water, Element.Dark }, new[] { 1.05f, 3.3f, 9.2f, 11.6f, 17f },
                    new[] { L("gateau", "いらっしゃい！ ……って言いたいんだけどさ。きのう焼いた特大ケーキが、歩いて出ていっちゃった！"), L("allen", "ケーキが、歩いて！？"), L("rosetta", "ごめーん！ わたしが、ケーキに『おいしくなあれ』ってお花の魔法をかけたら、元気になりすぎちゃった！"), L("miel", "ぼく、見たよ！ 町じゅうのハートチョコを、ぱくぱく食べてた！ いいなあ、ぼくも食べたい！"), L("gateau", "今日は、みんなが『ありがとう』をわたす日なんだ。チョコがないと始まらない！"), L("allen", "よし、取りかえしに行こう！ ……ケーキって、切っていいんだよね？") },
                    new[] { L("rosetta", "やったあ！ チョコが、ぽんぽん飛びだしてきたよ！"), L("gateau", "見てくれよ、王さまのあの顔！ おなかがすっきりして、にっこにこだ！"), L("miel", "あっ、また食べはじめた！ ねえねえ、ぼくも、となりで食べていい？"), L("gateau", "食いしんぼうは大かんげい！ 集めたハートチョコは、おれの店で、いいものと交換するよ！") },
                    new[] { L("gateau", "大ニュース！ 王さまが、ルビーチョコをかぶって、まっかになって帰ってきた！"), L("rosetta", "わあ、かわいいーっ！ ……あれ？ なんだか、ものすごーく大きくない？"), S("gateau", "かくし味に、三日ねかせた強火のシロップを使ったからな。強いぞ、あれは。"), L("miel", "おなかいっぱいにしてから行こうね！ いちばん強いみんなで、しゅっぱーつ！") }),
                shop = new[]
                {
                    new FestivalItem { icon = "party", name = "ガトー", hero = "gateau", n = 1, cost = 200, limit = 6 }, new FestivalItem { icon = "gem", name = "竜晶石", n = 300, cost = 100, limit = 10 },
                    new FestivalItem { icon = "scale", name = "竜鱗", n = 10, cost = 60, limit = 10 }, new FestivalItem { icon = "light", name = "輝石", n = 10, cost = 60, limit = 10 },
                    new FestivalItem { icon = "coin", name = "コイン", n = 5000, cost = 40, limit = 10 }, new FestivalItem { icon = "mana", name = "マナ", n = 5000, cost = 40, limit = 10 }
                }
            }
        };

        /// <summary>イベントのクエスト5段。小さい敵の群れのあと、ボス。超級と絶級は、強いほうのボス（ace）。絶級は手下を連れ、特性もつく。会話は、初めての初級と超級だけ。</summary>
        static QuestDef[] Make(string id, string name, string place, string boss, string ace, string mob, int theme, Element[] e, float[] power, Line[] before, Line[] after, Line[] deep)
        {
            var small = new[] { new[] { mob, mob, mob }, new[] { mob, mob, mob, mob } };
            return Enumerable.Range(0, 5).Select(i => new QuestDef
            {
                id = id + "-" + (i + 1), fes = id, tier = i, chapter = name, name = TierName[i], place = place, enemyElement = e[i], theme = theme, power = power[i], hardPower = power[i], recommended = Rec[i], hardRecommended = Rec[i], timeLimit = 240, trait = i == 4 ? Rage : null,
                rooms = new[] { new RoomDef { w = 17, h = 17, waves = i == 0 ? new[] { small[0] } : small }, new RoomDef { dy = 27, w = 23, h = 23, waves = new[] { i == 4 ? new[] { ace, mob, mob, mob } : new[] { i == 3 ? ace : boss } } } },
                tama = new[] { 10, 25, 45, 70, 110 }[i], gem = new[] { 200, 300, 500, 700, 1000 }[i], coin = new[] { 800, 2500, 6000, 9000, 14000 }[i], mana = new[] { 800, 2500, 6000, 9000, 14000 }[i], exp = new[] { 180, 700, 1500, 2000, 2600 }[i], before = i == 0 ? before : i == 3 ? deep : null, after = i == 0 ? after : null
            }).ToArray();
        }

        /// <summary>超級と絶級は、1つ下の段をクリアすると開く。</summary>
        public static bool TierOpen(SaveData s, FestivalDef f, int i) { return i < 3 || s.Quest(f.quests[i - 1].id).clears > 0; }
        /// <summary>いま開いているイベント。なければ null。</summary>
        public static FestivalDef Now(int day) { return All.FirstOrDefault(f => f.On(day)); }
        /// <summary>集めるものの絵。</summary>
        public static string Icon(string id) { var f = All.FirstOrDefault(x => x.id == id); return f != null ? f.icon : "tama"; }
        /// <summary>イベントのクエストに行けるか。1章の1話をクリアしてから。</summary>
        public static bool Open(SaveData s) { return Now(s.day) != null && s.Quest("q1").clears > 0; }

        /// <summary>日が変わったときに呼ぶ。終わったイベントの残りをコインにして届け、新しいイベントの記録を始める。</summary>
        public static void NewDay(SaveData s)
        {
            var old = All.FirstOrDefault(f => f.id == s.fes); s.fesBoost = 0;
            if (s.tama > 0 && (old == null || !old.On(s.day))) { Presents.Send(s, "あまった" + (old != null ? old.token : "イベントの品") + "のお礼", "coin", s.tama * LeftCoin); s.tama = 0; }
            var f0 = Now(s.day); if (f0 == null || f0.id == s.fes) return; s.fes = f0.id; s.tama = s.fesLogin = s.fesGift = 0; s.fesSure = false; s.bought.Clear();
        }

        // ---------- 毎日の贈り物（お年玉など。期間中のログイン） ----------
        public static bool GiftReady(SaveData s) { return Open(s) && s.fesGift != s.day; }
        public static int GiftSize(SaveData s) { return s.fesLogin == 0 ? FirstGift : DayGift; }
        /// <summary>その日の分を、プレゼント箱へ届ける。もらった数を返す。</summary>
        public static int TakeGift(SaveData s) { if (!GiftReady(s)) return 0; int n = GiftSize(s); s.fesGift = s.day; s.fesLogin++; Presents.Send(s, Now(s.day).gift + " " + s.fesLogin + "回目", "gem", n); return n; }

        // ---------- 集めたものと、交換所 ----------
        /// <summary>1日に3回まで、集まる数が2倍になる。</summary>
        public static bool Boosted(SaveData s, QuestDef q) { return q.fes != null && s.fesBoost < BoostMax; }
        public static int Bought(SaveData s, int i) { return i < s.bought.Count ? s.bought[i] : 0; }
        public static bool CanBuy(SaveData s, int i) { var f = Now(s.day); return f != null && i < f.shop.Length && s.tama >= f.shop[i].cost && Bought(s, i) < f.shop[i].limit; }
        /// <summary>1つ交換する。仲間なら、1人目は加わり、2回目からは覚醒する（最大ならマナ）。</summary>
        public static bool Buy(SaveData s, int i)
        {
            if (!CanBuy(s, i)) return false; var x = Now(s.day).shop[i]; s.tama -= x.cost; while (s.bought.Count <= i) s.bought.Add(0); s.bought[i]++;
            if (x.hero != null) { var h = s.Hero(x.hero); if (h == null) s.heroes.Add(new HeroSave { id = x.hero }); else if (h.awaken < Growth.MaxAwaken) h.awaken++; else s.mana += Db.Hero(x.hero).rarity * 300; return true; }
            switch (x.icon) { case "gem": s.gems += x.n; break; case "coin": s.coins += x.n; break; case "mana": s.mana += x.n; break; case "scale": s.scales += x.n; break; case "light": s.lights += x.n; break; } return true;
        }

        /// <summary>イベント召喚。確率・石・★5までの回数は、ふつうの召喚と同じ。
        /// ★5・★4が出たとき、半分は限定の仲間になる。★5で限定が出なければ、つぎの★5は必ず限定。まだいない人が先。</summary>
        public static List<SummonResult> Draw(SaveData s, int count, Random rng)
        {
            var f = Now(s.day); if (f == null) return null;
            return Summon.Draw(s, count, rng, rarity =>
            {
                var pick = f.Pick(rarity); if (pick.Length == 0) return null;
                bool hit = rarity == 5 && s.fesSure || rng.NextDouble() < .5; if (rarity == 5) s.fesSure = !hit; if (!hit) return null;
                var fresh = pick.Where(id => !s.Has(id)).ToArray(); if (fresh.Length > 0) pick = fresh;
                return pick[rng.Next(pick.Length)];
            });
        }
    }
}
