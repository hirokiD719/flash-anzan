using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    /// <summary>ゲームの全データ。数値の調整や、冒険者・敵・クエストの追加はここで行う。</summary>
    public static class Db
    {
        static Area Circle(float r) { return new Area(Shape.Circle, r, 0); }
        static Area Cone(float r, float deg) { return new Area(Shape.Cone, r, deg); }
        static Area Band(float len, float w) { return new Area(Shape.Line, len, w); }
        static Area Bolt(float range, float radius, int n = 1) { return new Area(Shape.Bolt, range, radius, n); }
        static Area Rain(float range, float radius, int n = 1) { return new Area(Shape.Rain, range, radius, n); }

        // ================= 武器 =================
        public static readonly Dictionary<WeaponType, WeaponDef> Weapons = new Dictionary<WeaponType, WeaponDef>
        {
            { WeaponType.Sword, new WeaponDef { type = WeaponType.Sword, name = "剣", reach = 2.0f, speed = 5.4f,
                combo = new[] {
                    new ComboStep(.34f, .13f, .75f, 1, .6f, Cone(2.6f, 130)), new ComboStep(.34f, .13f, .80f, 1, .6f, Cone(2.6f, 130)),
                    new ComboStep(.38f, .15f, .95f, 1, .7f, Cone(2.7f, 140)), new ComboStep(.38f, .15f, 1.05f, 1, .7f, Cone(2.7f, 140)),
                    new ComboStep(.62f, .24f, 1.9f, 1, 1.1f, Cone(3.1f, 170)) },
                chargeTime = .55f, chargePower = 1.15f, chargeHits = 3, chargeLunge = 3.2f, chargeArea = Band(4.2f, 2.2f), chargeBreak = 5f } },
            { WeaponType.Axe, new WeaponDef { type = WeaponType.Axe, name = "斧", reach = 2.2f, speed = 4.9f,
                combo = new[] {
                    new ComboStep(.58f, .26f, 1.6f, 1, .6f, Cone(3.0f, 150)), new ComboStep(.60f, .27f, 1.75f, 1, .6f, Cone(3.0f, 150)),
                    new ComboStep(.66f, .30f, 2.0f, 1, .7f, Cone(3.1f, 180)), new ComboStep(.95f, .42f, 3.6f, 1, .9f, Circle(3.3f)) },
                chargeTime = .8f, chargePower = 4.2f, chargeHits = 1, chargeLunge = 1.2f, chargeArea = Circle(3.9f), chargeBreak = 6f } },
            { WeaponType.Dagger, new WeaponDef { type = WeaponType.Dagger, name = "双剣", reach = 1.7f, speed = 6.1f,
                combo = new[] {
                    new ComboStep(.24f, .08f, .34f, 2, .5f, Cone(2.2f, 120)), new ComboStep(.24f, .08f, .36f, 2, .5f, Cone(2.2f, 120)),
                    new ComboStep(.26f, .09f, .40f, 2, .5f, Cone(2.2f, 120)), new ComboStep(.28f, .09f, .32f, 3, .6f, Cone(2.3f, 130)),
                    new ComboStep(.50f, .16f, .45f, 4, .9f, Cone(2.6f, 180)) },
                chargeTime = .4f, chargePower = .55f, chargeHits = 6, chargeLunge = 2.4f, chargeArea = Circle(2.7f), chargeBreak = 3.5f } },
            { WeaponType.Lance, new WeaponDef { type = WeaponType.Lance, name = "槍", reach = 3.0f, speed = 5.2f,
                combo = new[] {
                    new ComboStep(.36f, .14f, .80f, 1, .5f, Band(3.7f, 1.3f)), new ComboStep(.36f, .14f, .44f, 2, .5f, Band(3.7f, 1.3f)),
                    new ComboStep(.42f, .16f, .98f, 1, .6f, Cone(3.4f, 160)), new ComboStep(.44f, .16f, .37f, 3, .5f, Band(3.8f, 1.4f)),
                    new ComboStep(.64f, .24f, .68f, 3, 1.4f, Band(4.4f, 1.6f)) },
                chargeTime = .6f, chargePower = .8f, chargeHits = 5, chargeLunge = 4.2f, chargeArea = Band(5.2f, 2.0f), chargeBreak = 4.5f } },
            { WeaponType.Bow, new WeaponDef { type = WeaponType.Bow, name = "弓", reach = 8.5f, speed = 5.2f,
                combo = new[] {
                    new ComboStep(.44f, .18f, .72f, 1, 0, Bolt(10, .35f)), new ComboStep(.44f, .18f, .76f, 1, 0, Bolt(10, .35f)),
                    new ComboStep(.50f, .20f, .46f, 1, 0, Bolt(10, .35f, 2)), new ComboStep(.72f, .28f, .56f, 1, 0, Bolt(10, .35f, 3)) },
                chargeTime = .7f, chargePower = .75f, chargeHits = 1, chargeLunge = -1.2f, chargeArea = Bolt(11, .45f, 5), chargeBreak = 3f } },
            { WeaponType.Staff, new WeaponDef { type = WeaponType.Staff, name = "杖", reach = 7.0f, speed = 5.1f,
                combo = new[] {
                    new ComboStep(.50f, .22f, .74f, 1, 0, Bolt(8.5f, .4f)), new ComboStep(.50f, .22f, .78f, 1, 0, Bolt(8.5f, .4f)),
                    new ComboStep(.80f, .32f, .55f, 1, 0, Bolt(8.5f, .4f, 3)) },
                chargeTime = .75f, chargePower = 2.6f, chargeHits = 1, chargeLunge = 0, chargeArea = Rain(8, 2.4f), chargeBreak = 3f } },
        };

        // ================= 冒険者 =================
        static SkillDef Atk(string name, string desc, float cost, Area area, float power, int hits, Status st = Status.None, float chance = 0, float time = 0, float dash = 0)
        {
            return new SkillDef { name = name, desc = desc, cost = cost, area = area, power = power, hits = hits, status = st, statusChance = chance, statusTime = time, dash = dash };
        }
        static SkillDef Buff(string name, string desc, float cost, BuffKind kind, float value, float time, float heal = 0)
        {
            return new SkillDef { name = name, desc = desc, cost = cost, hasBuff = true, buff = kind, buffValue = value, buffTime = time, heal = heal, castTime = .8f };
        }

        // ★5 は、HP・攻撃・技のどれも、★4よりはっきり強くする（攻撃はおよそ3割増し、技の威力は2割増し）。リーダースキルは Leader.cs
        public static readonly HeroDef[] Heroes =
        {
            new HeroDef { id = "allen", name = "アレン", title = "竜契の少年", element = Element.Fire, weapon = WeaponType.Sword, rarity = 4, hp = 640, atk = 100,
                profile = "帰らない母を待ち、毎晩、村の門に灯りをつけてきた剣士。森の奥から届いた泣き声が、旅の始まりになった。", quote = "だいじょうぶ。みんなで帰ろう！",
                s1 = Atk("紅蓮斬", "前方をなぎ払い、火傷を与える", 24, Cone(4.4f, 170), 1.7f, 4, Status.Burn, .7f, 8, 1.5f),
                s2 = Buff("竜の鼓動", "味方全体の攻撃力を上げる", 38, BuffKind.Attack, .25f, 14),
                look = new Look { hair = HairStyle.Spiky, hairColor = 0x8c3b22, main = 0xd9402f, sub = 0xf5ead8, accent = 0xf2b13a, eye = 0xb8461f, cape = true } },
            new HeroDef { id = "mirei", name = "ミレイ", title = "雫の巫女", element = Element.Water, weapon = WeaponType.Staff, rarity = 4, hp = 560, atk = 84,
                profile = "水の神殿の見習い巫女。いつもにこにこ、お茶をいれてくれる。けが人を見ると、誰より早く走りだす。", quote = "お茶が入りましたよ〜！ どうぞ！",
                s1 = Buff("癒しの雫", "味方全体のHPを回復し、少しずつ回復し続ける", 26, BuffKind.Regen, .02f, 8, .26f),
                s2 = Atk("水霊の輪舞", "自分のまわりに水柱を起こす", 34, Circle(5f), 1.5f, 4),
                look = new Look { hair = HairStyle.Long, hairColor = 0x6fb7e8, main = 0xf4f7ff, sub = 0x3f7fd0, accent = 0xf0c85a, eye = 0x2f6fd0, skirt = true } },
            new HeroDef { id = "fio", name = "フィオ", title = "森の狩人", element = Element.Wind, weapon = WeaponType.Bow, rarity = 3, hp = 520, atk = 92,
                profile = "森の民の少女。狩りの腕は大人顔負けだが、キノコの見分けだけは苦手。", quote = "見えてるよ、はしっこまで！",
                s1 = Atk("疾風の矢", "風の矢を扇状に放つ", 22, Bolt(12, .5f, 7), 1.35f, 1),
                s2 = Buff("狩人の眼", "味方全体の会心率を上げる", 34, BuffKind.Crit, .2f, 14),
                look = new Look { hair = HairStyle.Pony, hairColor = 0xe9b85c, main = 0x3f9c5a, sub = 0xf1e6c8, accent = 0x7a4b2a, eye = 0x2d8a4a, ears = true, skirt = true } },
            new HeroDef { id = "gald", name = "ガルド", title = "城門の重戦士", element = Element.Light, weapon = WeaponType.Axe, rarity = 3, hp = 780, atk = 96,
                profile = "王都の門を二十年守った元門番。口数は少ないが、焼き菓子を作らせると王都一。", quote = "後ろは任せろ。前もだ。",
                s1 = Atk("轟雷撃", "地面をたたき割り、気絶させる", 27, Circle(4.2f), 5.2f, 1, Status.Stun, .45f, 3),
                s2 = Buff("鉄壁の構え", "味方全体の防御力を上げる", 32, BuffKind.Defense, .3f, 14),
                look = new Look { hair = HairStyle.Short, hairColor = 0x5b4636, main = 0xb9a067, sub = 0x5a6170, accent = 0xf4dc7a, eye = 0x5b4636, bulky = true } },
            new HeroDef { id = "riese", name = "リーゼ", title = "風車町の槍兵", element = Element.Wind, weapon = WeaponType.Lance, rarity = 3, hp = 650, atk = 90,
                profile = "風車の町の自警団員。朝のランニングを欠かさない。町の子どもたちのあこがれ。", quote = "突っ走るのは、とくいなんだ！",
                s1 = Atk("旋風突き", "風をまとって突進する", 23, Band(6.5f, 2.4f), 1.25f, 5, Status.None, 0, 0, 4.5f),
                s2 = Atk("風車陣", "槍を回して周囲を切りきざむ", 32, Circle(4.2f), .95f, 7),
                look = new Look { hair = HairStyle.Bob, hairColor = 0x4fae8f, main = 0xeef2ea, sub = 0x3a9b7c, accent = 0xe88b3c, eye = 0x2c7d64, skirt = true } },
            new HeroDef { id = "toto", name = "トト", title = "宝さがしの盗賊", element = Element.Wind, weapon = WeaponType.Dagger, rarity = 4, hp = 560, atk = 97,
                profile = "「借りてるだけ」が口ぐせの少年盗賊。盗んだ宝は、だいたい孤児院に置いてくる。", quote = "お宝の気配、びんびんだぜ！",
                s1 = Atk("影ぬい", "すばやく切りこみ、毒を与える", 21, Cone(3.6f, 140), .8f, 8, Status.Poison, .8f, 10, 2.5f),
                s2 = Buff("早わざ", "味方全体のスキルゲージが早くたまる", 36, BuffKind.SkillGain, .35f, 14),
                look = new Look { hair = HairStyle.Hood, hairColor = 0x7d5a3a, main = 0x2f7a5a, sub = 0xd8c08a, accent = 0xd04a3a, eye = 0x4a7a2a, cape = true } },
            new HeroDef { id = "igna", name = "イグナ", title = "火祭りの射手", element = Element.Fire, weapon = WeaponType.Bow, rarity = 4, hp = 540, atk = 101,
                profile = "花火師の家に生まれた射手。矢には特製の火薬が詰まっている。", quote = "派手にいこう、派手に！",
                s1 = Atk("大輪花火", "敵の頭上に花火を落とす", 25, Rain(10, 2.6f, 3), 2.7f, 1, Status.Burn, .6f, 8),
                s2 = Atk("連環火矢", "火矢を何本も放つ", 33, Bolt(12, .5f, 9), 1.4f, 1),
                look = new Look { hair = HairStyle.Twin, hairColor = 0xf0803c, main = 0x7a2f4f, sub = 0xffd9a0, accent = 0xffc02e, eye = 0xd05a1c, skirt = true } },
            new HeroDef { id = "nox", name = "ノクス", title = "星読みの魔術師", element = Element.Dark, weapon = WeaponType.Staff, rarity = 4, hp = 530, atk = 104,
                profile = "塔にこもって星を読む青年。夜型なので、朝の冒険ではほぼ寝ている。", quote = "……星が、きみの勝ちだと言っている。",
                s1 = Atk("黒星", "敵の足もとに重力の星を落とす", 26, Rain(9, 3.4f), 1.45f, 5),
                s2 = Buff("星の加護", "味方全体にダメージを防ぐ盾を張る", 34, BuffKind.Shield, .22f, 15),
                look = new Look { hair = HairStyle.Bob, hairColor = 0x57508c, main = 0x3a3163, sub = 0x8f7fd0, accent = 0xf3d66b, eye = 0x7a5ad0, cape = true } },
            new HeroDef { id = "valerie", name = "ヴァレリー", title = "紅蓮の団長", element = Element.Fire, weapon = WeaponType.Axe, rarity = 5, hp = 940, atk = 133,
                profile = "赤獅子傭兵団をひきいる女傑。戦場では先頭、酒場では最後まで立っている。", quote = "あたしの背中だけ見てな！",
                s1 = Atk("獅子王断", "大斧の一撃で敵を吹きとばす", 28, Cone(5.2f, 150), 8.16f, 1, Status.Burn, .8f, 10, 1.5f),
                s2 = Buff("赤獅子の号令", "味方全体の攻撃力を大きく上げる", 40, BuffKind.Attack, 0.44f, 14),
                look = new Look { hair = HairStyle.Long, hairColor = 0xc22a3a, main = 0x4a2430, sub = 0xd9a441, accent = 0xff6a3a, eye = 0xe0a020, cape = true } },
            new HeroDef { id = "celes", name = "セレス", title = "氷華の剣聖", element = Element.Water, weapon = WeaponType.Sword, rarity = 5, hp = 790, atk = 136,
                profile = "若くして剣聖と呼ばれる剣士。すましているつもりでも、ケーキの話になると声がはずんで、すぐにばれる。", quote = "さくっと勝って、おやつにしましょう！",
                s1 = Atk("氷華一閃", "一直線に駆けぬけ、敵を凍らせる", 25, Band(7.5f, 2.6f), 2.4f, 4, Status.Freeze, .5f, 3, 5.5f),
                s2 = Atk("千年氷河", "まわり一帯を氷で閉ざす", 36, Circle(5.6f), 1.8f, 6, Status.Freeze, .35f, 3),
                look = new Look { hair = HairStyle.Pony, hairColor = 0xdfefff, main = 0x2f4fa0, sub = 0xf2f6ff, accent = 0x8fd8ff, eye = 0x3fa0e0, cape = true, skirt = true } },
            new HeroDef { id = "luxia", name = "ルクシア", title = "暁の聖騎士", element = Element.Light, weapon = WeaponType.Lance, rarity = 5, hp = 870, atk = 129,
                profile = "夜明けの騎士団の若き団長。まっすぐすぎて、曲がり角でよく迷子になる。", quote = "光は、かならず届きます！",
                s1 = Atk("暁光槍", "光の槍で前方をつらぬく", 26, Band(8.5f, 2.6f), 2.1f, 5, Status.Stun, .3f, 2.5f, 2),
                s2 = Buff("聖騎士の誓い", "HPを回復し、味方全体の防御力を上げる", 38, BuffKind.Defense, 0.31f, 14, 0.22f),
                look = new Look { hair = HairStyle.Twin, hairColor = 0xffe28a, main = 0xffffff, sub = 0xe0b040, accent = 0xff8fa8, eye = 0xe0a030, cape = true, skirt = true } },
            new HeroDef { id = "shion", name = "シオン", title = "月影の暗殺者", element = Element.Dark, weapon = WeaponType.Dagger, rarity = 5, hp = 710, atk = 138,
                profile = "元・暗殺者。いまは「殺さない仕事」だけを受けている。猫にだけ笑顔を見せる。", quote = "……背中、見せたね。",
                s1 = Atk("月輪乱舞", "敵のふところへ飛びこみ、連続で切る", 23, Circle(3.6f), 0.98f, 10, Status.Poison, .7f, 10, 3.5f),
                s2 = Atk("朧月", "闇の刃を扇状に放つ", 31, Bolt(9, .7f, 7), 2.4f, 1),
                look = new Look { hair = HairStyle.Short, hairColor = 0x2b2740, main = 0x23203a, sub = 0x8a4fc0, accent = 0xd9d3f5, eye = 0xc060e0, cape = true } },
            new HeroDef { id = "kai", name = "カイ", title = "潮風の船長", element = Element.Water, weapon = WeaponType.Bow, rarity = 4, hp = 580, atk = 98,
                profile = "港町でいちばん若い船長。どんな嵐でも笑っているが、馬車に乗ると五分で酔う。", quote = "いい風だ！ 船出びよりだな！",
                s1 = Atk("潮流の矢", "大波をまとった矢で、一直線に押し流す", 24, Band(10f, 2.6f), 1.6f, 5),
                s2 = Buff("大漁の歌", "HPを回復し、味方全体のスキルゲージが早くたまる", 36, BuffKind.SkillGain, .25f, 14, .16f),
                look = new Look { hair = HairStyle.Spiky, hairColor = 0x2caab4, main = 0x2b4186, sub = 0xf8f8f6, accent = 0xf0b840, eye = 0x1f86e6, cape = true } },
            new HeroDef { id = "ordo", name = "オルド", title = "星霜の大賢者", element = Element.Light, weapon = WeaponType.Staff, rarity = 5, hp = 740, atk = 131,
                profile = "魔法で若い姿を保つ、数百歳の大賢者。物知りだが、眼鏡をよくなくす。たいてい、かけている。", quote = "わしの眼鏡を、見なかったかの？",
                s1 = Atk("光の書", "敵の頭上に光の雨をふらせ、気絶させる", 27, Rain(10, 2.8f, 5), 2.28f, 1, Status.Stun, .25f, 2.5f),
                s2 = Buff("古き護り", "HPを回復し、味方全体にダメージを防ぐ盾を張る", 38, BuffKind.Shield, 0.33f, 15, 0.15f),
                look = new Look { hair = HairStyle.Long, hairColor = 0xe6dccb, main = 0xfdf9ee, sub = 0x2c3672, accent = 0xe8b850, eye = 0xd8941c, cape = true } },
            new HeroDef { id = "iris", name = "イリス", title = "黒百合の騎士", element = Element.Dark, weapon = WeaponType.Lance, rarity = 5, hp = 850, atk = 135,
                profile = "黒騎士ヴァルドに仕えていた女騎士。旅の中で、仲間と笑うことをおぼえた。毎朝、みんなの朝ごはんを作る。", quote = "朝ごはん、できていますよ！",
                s1 = Atk("黒百合の槍", "闇をまとって踏みこみ、敵をつらぬく", 25, Band(8f, 2.8f), 2.22f, 5, Status.None, 0, 0, 3f),
                s2 = Buff("夜明けの誓い", "HPを回復し、味方全体の攻撃力を上げる", 39, BuffKind.Attack, 0.35f, 14, 0.18f),
                look = new Look { hair = HairStyle.Long, hairColor = 0x40303e, main = 0x33262f, sub = 0xb02444, accent = 0xd8a24c, eye = 0xc22a7c, cape = true, skirt = true } },
            new HeroDef { id = "coral", name = "コラル", title = "貝殻の語り手", element = Element.Water, weapon = WeaponType.Lance, rarity = 4, hp = 690, atk = 97,
                profile = "音のない国シレーヌの少女。声を出さずに育ったので、いまは、おしゃべりが楽しくてしかたがない。", quote = "いっしょに、いこーっ！",
                s1 = Atk("珊瑚のみつまた", "うずまく水をまとった槍で、まっすぐにつらぬく", 25, Band(8f, 2.6f), 1.62f, 5, Status.None, 0, 0, 2.5f),
                s2 = Buff("はじめての声", "HPを回復し、味方全体の防御力を上げる", 37, BuffKind.Defense, .24f, 14, .18f),
                look = new Look { hair = HairStyle.Pony, hairColor = 0xff9a86, main = 0xf8fcff, sub = 0x3cb8c0, accent = 0xffd9a0, eye = 0x28b0a8, skirt = true } },
            new HeroDef { id = "nerine", name = "ネリネ", title = "おかえりの配達人", element = Element.Dark, weapon = WeaponType.Bow, rarity = 5, hp = 730, atk = 136,
                profile = "夜便局で、悲しい手紙を止めつづけた配達人。いまは昼の空を飛び、うれしい手紙が届くと、だれよりよろこんでいる。", quote = "お手紙です！ きっと、いい知らせですよ！",
                s1 = Atk("千通の速達", "手紙の矢を、敵の頭上へ雨のように降らせる", 26, Rain(12, 2.7f, 5), 3.3f, 1, Status.Poison, .4f, 8),
                s2 = Buff("ただいまの一通", "HPを回復し、味方全体のスキルゲージが早くたまる", 38, BuffKind.SkillGain, .45f, 14, .20f),
                look = new Look { hair = HairStyle.Long, hairColor = 0xc8a8e0, main = 0x2c2f58, sub = 0x8a2850, accent = 0xd0d6ee, eye = 0x9a6ae0, cape = true, skirt = true } },
            // ここから下は、期間限定イベントの仲間（fes）。ふつうの召喚には出ない
            new HeroDef { id = "amane", fes = "newyear27", name = "アマネ", title = "お日さまの舞姫", element = Element.Light, weapon = WeaponType.Sword, rarity = 5, hp = 800, atk = 135,
                profile = "元日の朝をよびにくる、国一番の早起き娘。あいさつの声が大きすぎて、鶏がじしんをなくしている。夜は八時にねる。", quote = "おっはよー！ 今日も、いい日になるよ！",
                s1 = Atk("初日の剣", "日の出の光をまとって、前方をなぎ払う", 25, Cone(5.6f, 180), 2.34f, 4, Status.Stun, .25f, 2.5f, 2f),
                s2 = Buff("光の舞", "HPを回復し、味方全体の会心率を上げる", 38, BuffKind.Crit, 0.28f, 14, 0.19f),
                look = new Look { hair = HairStyle.Long, hairColor = 0xf08aa6, main = 0xfffaf4, sub = 0xd8323a, accent = 0xecb648, eye = 0xe85a4a, cape = true, skirt = true } },
            new HeroDef { id = "shishiri", fes = "newyear27", name = "シシリ", title = "獅子舞の踊り手", element = Element.Fire, weapon = WeaponType.Lance, rarity = 5, hp = 840, atk = 136,
                profile = "太鼓が鳴ると、どこからでも走ってくるお祭り娘。頭をひとかみして福をくばる。かまれた人は、なぜか笑いが止まらない。", quote = "わっしょい！ いい顔してるねえ！",
                s1 = Atk("紅蓮の獅子", "炎の獅子となって、敵の中を駆けぬける", 25, Band(8f, 2.8f), 2.22f, 5, Status.Burn, .6f, 8, 4f),
                s2 = Atk("厄ばらい", "まわりの敵を、炎の牙でかみ砕く", 35, Circle(5.2f), 1.8f, 6),
                look = new Look { hair = HairStyle.Bob, hairColor = 0xfaf0ea, main = 0xe8323a, sub = 0xfff8f0, accent = 0xf2b83c, eye = 0xff8a2a, cape = true } },
            new HeroDef { id = "mei", fes = "newyear27", name = "メイ", title = "餅つきの娘", element = Element.Wind, weapon = WeaponType.Axe, rarity = 4, hp = 720, atk = 96,
                profile = "おもちが大すきな、羊の里の力もち。きねは羽のように軽くふるが、つまみ食いのがまんだけは、できない。", quote = "つきたてですよ〜！ あ〜んしてくださ〜い！",
                s1 = Atk("大もちつき", "大きなきねで地面をたたき、気絶させる", 26, Circle(4.6f), 5.6f, 1, Status.Stun, .4f, 3),
                s2 = Buff("おもち配り", "味方全体のHPを回復し、少しずつ回復し続ける", 34, BuffKind.Regen, .02f, 8, .22f),
                look = new Look { hair = HairStyle.Long, hairColor = 0xf6ece6, main = 0xffb0c0, sub = 0x9ccc4a, accent = 0xfff6e2, eye = 0x86b82c, skirt = true } },
            new HeroDef { id = "sylvie", fes = "snowlight27", name = "シルヴィ", title = "氷上の踊り子", element = Element.Water, weapon = WeaponType.Dagger, rarity = 5, hp = 740, atk = 137,
                profile = "氷の上ならだれにも負けない、雪の都の花形。ただし、ふつうの地面では、なにもない所でころぶ。", quote = "ねえねえ、いっしょにすべろうよ！",
                s1 = Atk("六花のワルツ", "氷をすべって飛びこみ、まわりながら切って凍らせる", 24, Circle(3.8f), 0.96f, 10, Status.Freeze, .35f, 3, 3.5f),
                s2 = Buff("氷上のアンコール", "HPを回復し、味方全体のスキルゲージが早くたまる", 38, BuffKind.SkillGain, 0.38f, 14, 0.15f),
                look = new Look { hair = HairStyle.Long, hairColor = 0x37346e, main = 0xf8f8ff, sub = 0xc4d6fa, accent = 0xb82a5c, eye = 0x8a68d8, skirt = true } },
            new HeroDef { id = "lumie", fes = "snowlight27", name = "リュミエ", title = "極光の射手", element = Element.Light, weapon = WeaponType.Bow, rarity = 5, hp = 710, atk = 133,
                profile = "北のはての空を見守る、気のいい狩人。オーロラの矢で帰り道をてらし、会った人とは、すぐに肩を組んで歌いだす。", quote = "よし、いこう！ ねらいは、ばっちりだ！",
                s1 = Atk("極光の矢", "オーロラをまとった矢で、一直線につらぬく", 25, Band(12f, 3.2f), 2.22f, 5, Status.Stun, .25f, 2.5f),
                s2 = Buff("極光のとばり", "HPを回復し、味方全体にダメージを防ぐ盾を張る", 38, BuffKind.Shield, 0.3f, 15, 0.18f),
                look = new Look { hair = HairStyle.Long, hairColor = 0xece4d2, main = 0xfbfaf4, sub = 0x1c6c5c, accent = 0xe6bc5c, eye = 0x8ab828, skin = 0xdba47e, cape = true } },
            new HeroDef { id = "cocotte", fes = "snowlight27", name = "ココット", title = "暖炉の見習い魔女", element = Element.Fire, weapon = WeaponType.Staff, rarity = 4, hp = 560, atk = 99,
                profile = "火の魔法だけが得意な、見習い魔女。帽子のカップには、いつもあつあつのホットチョコが入っている。", quote = "ホットチョコ、いかが？　熱いよ！",
                s1 = Atk("暖炉の大炎", "暖炉の火を、前方へいっきにふき出す", 25, Cone(6f, 140), 1.5f, 5, Status.Burn, .6f, 8),
                s2 = Buff("ホットチョコの時間", "HPを回復し、味方全体の攻撃力を上げる", 36, BuffKind.Attack, .2f, 14, .16f),
                look = new Look { hair = HairStyle.Bob, hairColor = 0xa4543a, main = 0x5e3426, sub = 0xfff2de, accent = 0xb8262c, eye = 0xc07828, skirt = true } },
            new HeroDef { id = "kureha", fes = "oni27", name = "クレハ", title = "鬼灯りの姫", element = Element.Dark, weapon = WeaponType.Axe, rarity = 5, hp = 920, atk = 136,
                profile = "鬼の里をおさめる姫。いげんを出そうとがんばるが、宴がはじまると、まっさきにおどりだす。", quote = "鬼の宴じゃ！ みなのもの、さわげーっ！",
                s1 = Atk("鬼火大断", "鬼火をまとった大斧をふりおろし、まわりの敵を焼く", 27, Circle(4.8f), 7.44f, 1, Status.Burn, .6f, 9, 1.2f),
                s2 = Buff("鬼姫のほほえみ", "HPを回復し、味方全体の攻撃力を上げる", 40, BuffKind.Attack, 0.35f, 14, 0.18f),
                look = new Look { hair = HairStyle.Long, hairColor = 0xf4f0f4, main = 0x33244a, sub = 0xd83a2a, accent = 0xe6b04c, eye = 0xe0a020, skirt = true, cape = true } },
            new HeroDef { id = "momoha", fes = "oni27", name = "モモハ", title = "桃花の剣士", element = Element.Wind, weapon = WeaponType.Sword, rarity = 5, hp = 800, atk = 135,
                profile = "厄をはらう桃の木を守る、元気いっぱいの剣士。毎日じょうだんを考えてきては、言うまえに自分で笑ってしまう。", quote = "いざ、元気にまいります！",
                s1 = Atk("桃花一閃", "花びらの風をまとって踏みこみ、一直線に斬りぬける", 24, Band(8f, 3f), 1.22f, 8, Status.Stun, .25f, 2.5f, 5f),
                s2 = Buff("桃の守り", "HPを回復し、味方全体の防御力を上げる", 38, BuffKind.Defense, 0.33f, 14, 0.21f),
                look = new Look { hair = HairStyle.Bob, hairColor = 0xb07a4a, main = 0xfbfaf2, sub = 0x8cc05a, accent = 0xe8508a, eye = 0x7ab83a, cape = true } },
            new HeroDef { id = "rosetta", fes = "carnival27", name = "ロゼッタ", title = "花ひらく幸せの魔女", element = Element.Wind, weapon = WeaponType.Staff, rarity = 5, hp = 750, atk = 133,
                profile = "歩いたあとに花がさく、花の魔女。うれしいと、花が止まらない。みんなの「ありがとう」を、花にして届けている。", quote = "ほらほら、足もとに、お花がさいたよ！",
                s1 = Atk("満開カーニバル", "敵のまわりに、大きな花を次々とさかせる", 26, Rain(10, 2.9f, 6), 1.9f, 1, Status.Stun, .2f, 2.5f),
                s2 = Buff("ありがとうの花束", "HPを回復し、味方全体の攻撃力を上げる", 38, BuffKind.Attack, .3f, 14, .22f),
                look = new Look { hair = HairStyle.Twin, hairColor = 0xa8e0c0, main = 0xffffff, sub = 0xffa8c4, accent = 0x9ad06a, eye = 0xe05a9a, cape = true, skirt = true } },
            new HeroDef { id = "gateau", fes = "carnival27", name = "ガトー", title = "陽気なお菓子の魔術師", element = Element.Light, weapon = WeaponType.Staff, rarity = 4, hp = 590, atk = 98,
                profile = "泡だて器の杖で、お菓子を飛ばす菓子職人。ふしぎな味の新作を作っては、みんなに味見をたのむ。八割は、おいしい。", quote = "新作の味見、する？　からくないよ、たぶん！",
                s1 = Atk("とろけるチョコの雨", "あつあつのチョコを、敵の頭上へ降らせる", 25, Rain(9, 2.6f, 5), 1.62f, 1, Status.Burn, .35f, 8),
                s2 = Buff("おやつの時間", "HPを回復し、味方全体のスキルゲージが早くたまる", 36, BuffKind.SkillGain, .22f, 14, .16f),
                look = new Look { hair = HairStyle.Spiky, hairColor = 0xb8783c, main = 0xffffff, sub = 0xd83a50, accent = 0xf0c050, eye = 0xe0a030, cape = true } },
            new HeroDef { id = "komame", fes = "oni27", name = "コマメ", title = "豆まきの看板娘", element = Element.Light, weapon = WeaponType.Dagger, rarity = 4, hp = 560, atk = 100,
                profile = "年じゅう豆をまいている、豆屋の看板娘。まいた豆は、あとでぜんぶ自分でひろう。", quote = "福はーうち！　もひとつ、うち！",
                s1 = Atk("福豆ばらまき", "光る福豆を、まわりいちめんにまきちらす", 24, Circle(4.2f), .74f, 9, Status.Stun, .3f, 2.5f),
                s2 = Buff("福は内！", "HPを回復し、味方全体の会心率を上げる", 36, BuffKind.Crit, .18f, 14, .14f),
                look = new Look { hair = HairStyle.Bob, hairColor = 0x4a3028, main = 0xf6c83a, sub = 0xfffaf0, accent = 0x5ab8e8, eye = 0xd89020, skirt = true } },
        };

        // ================= 竜 =================
        public static readonly DragonDef[] Dragons =
        {
            new DragonDef { id = "vulka", name = "ヴルカ", title = "焔の幼竜", element = Element.Fire, rarity = 4, atkAura = .22f, hpAura = .08f, horns = 2,
                main = 0xd8432c, sub = 0xffd08a, accent = 0xff9a2e, profile = "森の奥で眠っていた竜。アレンの声で目をさました。焼きすぎた肉が好き。",
                ally = Atk("焔の加勢", "敵のまわりを焼きはらい、火傷にする", 8, Circle(3.4f), 1.5f, 2, Status.Burn, .5f, 6),
                breath = Atk("フレイムブレス", "前方に炎を吐く", 0, Cone(8f, 70), 1.9f, 6, Status.Burn, 1, 8) },
            new DragonDef { id = "melvie", name = "メルヴィ", title = "潮騒の竜", element = Element.Water, rarity = 4, atkAura = .15f, hpAura = .18f, horns = 1,
                main = 0x3f8fe0, sub = 0xe6f6ff, accent = 0x7fe0e8, profile = "歌うのが好きな水竜。その歌声は、嵐の前ぶれとも言われる。",
                ally = Buff("潮の子守歌", "味方全体のHPを回復し、防御力を上げる", 12, BuffKind.Defense, .12f, 8, .08f),
                breath = Atk("タイダルソング", "まわりに大波を起こす", 0, Circle(6.5f), 1.7f, 6) },
            new DragonDef { id = "zephyr", name = "ゼファール", title = "翠風の竜", element = Element.Wind, rarity = 4, atkAura = .20f, hpAura = .10f, horns = 2,
                main = 0x3fae6a, sub = 0xf0f5c8, accent = 0xb8e85a, profile = "世界を一周するのに三日しかかからないという、せっかちな竜。",
                ally = Buff("追い風の翼", "味方全体のスキルゲージが早くたまる", 12, BuffKind.SkillGain, .30f, 9),
                breath = Atk("テンペスト", "一直線に暴風を放つ", 0, Band(11f, 4f), 1.8f, 6) },
            new DragonDef { id = "solaris", name = "ソラリス", title = "天照の竜", element = Element.Light, rarity = 5, atkAura = .32f, hpAura = .12f, horns = 3,
                main = 0xf7f0d8, sub = 0xf2c14a, accent = 0xffe88a, profile = "太陽の化身とされる竜。日の出とともに起き、日の入りで必ず寝る。",
                ally = Buff("天照の守り", "味方全体を回復し、光の盾で守る", 12, BuffKind.Shield, .15f, 9, .06f),
                breath = Atk("サンライトレイ", "光の柱を次々に落とす", 0, Rain(9, 3f, 3), 4.2f, 1, Status.Stun, .5f, 3) },
            new DragonDef { id = "nidra", name = "ニドラ", title = "冥夜の竜", element = Element.Dark, rarity = 5, atkAura = .36f, hpAura = .06f, horns = 4,
                main = 0x3a2a5c, sub = 0xa67fe0, accent = 0xff5a8a, profile = "千年ねむっていた竜。まだ少し眠い。",
                ally = Atk("冥夜の爪あと", "闇の爪で大きく切りさき、毒にする", 8, Circle(4f), 2.9f, 2, Status.Poison, .7f, 8),
                breath = Atk("アビスブレス", "闇の炎を吐く", 0, Cone(9f, 80), 2.2f, 6, Status.Poison, 1, 10) },
            new DragonDef { id = "miel", fes = "carnival27", name = "ミエル", title = "花蜜の竜", element = Element.Wind, rarity = 5, atkAura = .30f, hpAura = .15f, horns = 2,
                main = 0xffd45c, sub = 0xfff4d8, accent = 0xff8fb8, profile = "はちみつの川で育った、花の竜。甘いものと、背中に人をのせるのが大すき。",
                ally = Buff("はちみつのおすそわけ", "味方全体を回復し、攻撃力を上げる", 12, BuffKind.Attack, .15f, 9, .07f),
                breath = Atk("花吹雪ブレス", "花びらの嵐を吐く", 0, Cone(9f, 90), 2.2f, 6, Status.Stun, .25f, 2.5f) },
        };

        // ================= 敵 =================
        static EnemyAttack EA(string name, Area area, float power, float windup, float trigger, float recover = .7f, float dash = 0, Status st = Status.None, float chance = 0, int repeat = 1, bool enraged = false, float weight = 1)
        {
            return new EnemyAttack { name = name, area = area, power = power, windup = windup, trigger = trigger, recover = recover, dash = dash, status = st, statusChance = chance, repeat = repeat, onlyEnraged = enraged, weight = weight };
        }

        public static readonly EnemyDef[] Enemies =
        {
            new EnemyDef { id = "slime", name = "スライム", look = EnemyLook.Slime, hp = 420, atk = 46, speed = 2.2f, radius = .55f, cooldown = 1.8f,
                attacks = new[] { EA("とびつき", Circle(1.7f), 1f, .85f, 1.7f) } },
            new EnemyDef { id = "goblin", name = "ゴブリン", look = EnemyLook.Goblin, hp = 560, atk = 58, speed = 3.1f, radius = .5f, cooldown = 1.7f,
                attacks = new[] { EA("こんぼう", Cone(2.4f, 110), 1f, .75f, 2.0f) } },
            new EnemyDef { id = "bat", name = "コウモリ", look = EnemyLook.Bat, hp = 340, atk = 50, speed = 3.8f, radius = .45f, cooldown = 2.2f,
                attacks = new[] { EA("急降下", Band(4.2f, 1.2f), .9f, .7f, 3.6f, .6f, 3.6f) } },
            new EnemyDef { id = "mage", name = "あやしい術士", look = EnemyLook.Mage, hp = 430, atk = 60, speed = 2.4f, radius = .5f, cooldown = 2.4f,
                attacks = new[] { EA("魔弾", Bolt(9, .45f), .9f, .8f, 7.5f), EA("落とし火", Rain(8, 1.7f), 1.1f, 1.2f, 7.5f) } },
            // 2つめの敵の組（物語の追加分）。大型は king〜 で、形は同じ
            new EnemyDef { id = "mushroom", name = "ドクキノコ", look = EnemyLook.Mushroom, hp = 520, atk = 44, speed = 1.7f, radius = .55f, cooldown = 2f,
                attacks = new[] { EA("毒の胞子", Circle(2.7f), .85f, 1.05f, 2.3f, .7f, 0, Status.Poison, .55f) } },
            new EnemyDef { id = "wisp", name = "鬼火", look = EnemyLook.Wisp, hp = 310, atk = 48, speed = 2.9f, radius = .45f, cooldown = 2.3f,
                attacks = new[] { EA("火の玉", Bolt(8.5f, .4f, 3), .65f, .95f, 7f), EA("はじける火", Circle(2.3f), 1.05f, .8f, 1.8f) } },
            new EnemyDef { id = "roller", name = "いわころ", look = EnemyLook.Roller, hp = 720, atk = 60, speed = 2f, radius = .6f, cooldown = 2.2f,
                attacks = new[] { EA("ころがり", Band(6.8f, 1.5f), 1.05f, 1f, 6f, .8f, 5.8f) } },
            new EnemyDef { id = "beetle", name = "ヨロイムシ", look = EnemyLook.Beetle, hp = 880, atk = 55, speed = 2.6f, radius = .6f, cooldown = 1.9f,
                attacks = new[] { EA("つの突き", Band(4.4f, 1.4f), 1.05f, .85f, 3.8f, .6f, 3f), EA("かち上げ", Cone(2.7f, 100), 1.1f, .8f, 2f) } },
            new EnemyDef { id = "mimic", name = "ミミック", look = EnemyLook.Mimic, hp = 1500, atk = 70, speed = 3f, radius = .7f, scale = 1.15f, cooldown = 1.6f,
                attacks = new[] { EA("がぶり", Cone(3f, 110), 1.15f, .8f, 2.4f), EA("舌のムチ", Band(6.2f, 1.2f), .95f, .9f, 5.6f) } },
            new EnemyDef { id = "kingmushroom", name = "森のぬし", look = EnemyLook.Mushroom, boss = true, hp = 9200, atk = 72, speed = 1.5f, radius = 1.4f, scale = 2.5f, breakGauge = 900, cooldown = 1.8f,
                attacks = new[] { EA("傘たたき", Cone(5f, 130), 1.1f, 1.1f, 4.2f), EA("胞子の雨", Rain(11, 2f, 4), .95f, 1.25f, 10f, .8f, 0, Status.Poison, .4f), EA("おおゆれ", Circle(5.6f), 1.35f, 1.6f, 5f), EA("満開", Circle(8f), 1.6f, 2.2f, 8f, 1.4f, 0, Status.Poison, .8f, 1, true, 2) } },
            new EnemyDef { id = "kingbeetle", name = "大甲虫ゴウガ", look = EnemyLook.Beetle, boss = true, hp = 11800, atk = 84, speed = 2.6f, radius = 1.4f, scale = 2.5f, breakGauge = 1250, cooldown = 1.6f,
                attacks = new[] { EA("つの払い", Cone(5f, 120), 1.15f, .95f, 4.2f), EA("大突進", Band(12f, 3f), 1.4f, 1.15f, 11f, .9f, 9.5f), EA("羽ばたき", Circle(5.6f), 1.2f, 1.3f, 5f), EA("つづけ突進", Band(12f, 3f), 1.2f, 1f, 12f, .8f, 9.5f, Status.None, 0, 3, true, 2) } },
            new EnemyDef { id = "kingwisp", name = "鬼火の王", look = EnemyLook.Wisp, boss = true, hp = 11000, atk = 78, speed = 2.6f, radius = 1.2f, scale = 2.5f, breakGauge = 1200, cooldown = 1.5f,
                attacks = new[] { EA("火の玉の輪", Bolt(12f, .55f, 7), .9f, 1.05f, 11f), EA("青い火柱", Rain(12, 1.9f, 5), 1f, 1.15f, 11f), EA("はじける王火", Circle(5.4f), 1.35f, 1.35f, 5f), EA("魂の嵐", Rain(13, 2.1f, 6), 1.1f, 1.1f, 13f, .9f, 0, Status.Burn, .5f, 2, true, 2) } },
            new EnemyDef { id = "kingroller", name = "大岩ドルメン", look = EnemyLook.Roller, boss = true, hp = 15000, atk = 98, speed = 1.9f, radius = 1.5f, scale = 2.6f, breakGauge = 1500, cooldown = 1.6f,
                attacks = new[] { EA("ころがり", Band(13f, 3.4f), 1.4f, 1.2f, 12f, .8f, 10.5f), EA("地ひびき", Circle(6f), 1.3f, 1.35f, 5.5f), EA("石の雨", Rain(12, 2f, 5), 1.05f, 1.2f, 11f), EA("大ころがり", Band(13f, 3.8f), 1.25f, 1f, 13f, .8f, 11f, Status.None, 0, 3, true, 2) } },
            new EnemyDef { id = "kingmimic", name = "宝箱の王", look = EnemyLook.Mimic, boss = true, hp = 15500, atk = 106, speed = 2.9f, radius = 1.4f, scale = 2.5f, breakGauge = 1500, cooldown = 1.35f,
                attacks = new[] { EA("大がぶり", Cone(5.4f, 120), 1.25f, .95f, 4.6f), EA("舌のムチ", Band(11f, 2.2f), 1.1f, .95f, 10f), EA("宝石の雨", Rain(12, 2f, 5), 1.05f, 1.15f, 11f), EA("ふみつけ", Circle(5.4f), 1.3f, 1.25f, 5f), EA("まるのみ", Cone(9f, 90), 1.9f, 1.7f, 8f, 1.2f, 0, Status.Stun, .5f, 1, true, 2) } },
            // お正月のイベントの敵
            new EnemyDef { id = "mochi", name = "ちびもち", look = EnemyLook.Mochi, hp = 480, atk = 44, speed = 2.5f, radius = .5f, scale = .6f, cooldown = 2.1f,
                attacks = new[] { EA("もちもち体当たり", Band(4.6f, 1.3f), 1f, .95f, 4f, .7f, 3.4f) } },
            new EnemyDef { id = "kagamimochi", name = "かがみもち大王", look = EnemyLook.Mochi, boss = true, hp = 11500, atk = 80, speed = 2.1f, radius = 1.5f, scale = 2.1f, breakGauge = 1200, cooldown = 1.6f,
                attacks = new[] { EA("もちプレス", Circle(5.4f), 1.3f, 1.3f, 5f), EA("のび〜るもち", Band(11f, 2.2f), 1.05f, .95f, 10f), EA("だいだい落とし", Rain(12, 2f, 5), 1.05f, 1.2f, 11f), EA("しめなわ回し", Cone(5.2f, 150), 1.15f, .95f, 4.4f), EA("初夢ころがり", Band(12.5f, 3.4f), 1.25f, 1.05f, 12f, .8f, 10f, Status.None, 0, 3, true, 2) } },
            new EnemyDef { id = "benimochi", name = "紅かがみもち大王", look = EnemyLook.Mochi, boss = true, hp = 14000, atk = 84, speed = 2.6f, radius = 1.6f, scale = 2.3f, breakGauge = 1500, cooldown = 1.2f,
                attacks = new[] { EA("大もちプレス", Circle(6.2f), 1.35f, 1.2f, 5.6f), EA("のび〜るもち三連", Band(12f, 2.3f), 1f, .85f, 11f, .7f, 0, Status.None, 0, 3), EA("大だいだい落とし", Rain(13, 2.1f, 7), 1.1f, 1.15f, 12f, .8f, 0, Status.Burn, .3f), EA("しめなわ大車輪", Cone(5.8f, 200), 1.15f, .9f, 5f), EA("初夢大ころがり", Band(13.5f, 3.6f), 1.25f, 1f, 13f, .8f, 11f, Status.None, 0, 3), EA("除夜の大花火", Rain(13, 2.3f, 9), 1.15f, 1.1f, 13f, .9f, 0, Status.Burn, .5f, 3, true, 2) } },
            // 雪灯りの祭典の敵
            new EnemyDef { id = "yuki", name = "こゆきだるま", look = EnemyLook.Yuki, hp = 480, atk = 44, speed = 2.5f, radius = .5f, scale = .55f, cooldown = 2.1f,
                attacks = new[] { EA("雪玉なげ", Bolt(7f, .45f), .8f, .95f, 6f, .7f, 0, Status.None, 0, 1, false, .4f), EA("ころりん体当たり", Band(4.6f, 1.3f), 1f, .95f, 4f, .7f, 3.4f) } },
            new EnemyDef { id = "yukiking", name = "ゆきだるま大王", look = EnemyLook.Yuki, boss = true, hp = 11500, atk = 80, speed = 2.1f, radius = 1.5f, scale = 1.8f, breakGauge = 1200, cooldown = 1.6f,
                attacks = new[] { EA("どっしりプレス", Circle(5.4f), 1.3f, 1.3f, 5f), EA("雪玉の輪", Bolt(12f, .7f, 5), 1f, 1f, 11f), EA("つらら落とし", Rain(12, 2f, 5), 1.05f, 1.2f, 11f), EA("マフラー回し", Cone(5.2f, 150), 1.15f, .95f, 4.4f), EA("大雪玉ころがし", Band(13f, 3.6f), 1.3f, 1.1f, 12f, .8f, 10f, Status.None, 0, 3, true, 2) } },
            new EnemyDef { id = "kuroyuki", name = "黒ゆきだるま大王", look = EnemyLook.Yuki, boss = true, hp = 14000, atk = 81, speed = 2.6f, radius = 1.6f, scale = 2f, breakGauge = 1500, cooldown = 1.2f,
                attacks = new[] { EA("地ひびきプレス", Circle(6.2f), 1.35f, 1.2f, 5.6f), EA("黒雪玉の輪", Bolt(13f, .75f, 9), 1f, .95f, 12f), EA("大つらら落とし", Rain(13, 2.1f, 7), 1.1f, 1.15f, 12f), EA("マフラー大車輪", Cone(5.8f, 200), 1.15f, .9f, 5f), EA("黒雪玉ころがし", Band(14f, 3.8f), 1.25f, 1f, 13f, .8f, 11f, Status.None, 0, 3), EA("真夜中の大ふぶき", Rain(13, 2.3f, 9), 1.15f, 1.1f, 13f, .9f, 0, Status.Freeze, .2f, 2, true, 2) } },
            // 鬼灯りの節分祭の敵
            new EnemyDef { id = "kooni", name = "こおに", look = EnemyLook.Oni, hp = 480, atk = 44, speed = 2.7f, radius = .5f, scale = .8f, cooldown = 2.1f,
                attacks = new[] { EA("金棒ふりおろし", Cone(2.7f, 100), 1f, .9f, 2.3f), EA("いのしし突進", Band(4.6f, 1.3f), 1f, .95f, 4f, .7f, 3.4f) } },
            new EnemyDef { id = "akaoni", name = "赤鬼の大将", look = EnemyLook.Oni, boss = true, hp = 11500, atk = 80, speed = 2.2f, radius = 1.4f, scale = 1.75f, breakGauge = 1200, cooldown = 1.6f,
                attacks = new[] { EA("金棒なぎ払い", Cone(5.2f, 150), 1.15f, 1f, 4.4f), EA("大地たたき", Circle(5.4f), 1.3f, 1.3f, 5f), EA("鬼火の輪", Bolt(12f, .7f, 5), 1f, 1f, 11f), EA("豆の大雨", Rain(12, 2f, 5), 1.05f, 1.2f, 11f), EA("大将の突進", Band(13f, 3.4f), 1.3f, 1.1f, 12f, .8f, 10f, Status.None, 0, 3, true, 2) } },
            new EnemyDef { id = "kurooni", name = "黒鬼の大将", look = EnemyLook.Oni, boss = true, hp = 14000, atk = 81, speed = 2.7f, radius = 1.5f, scale = 1.95f, breakGauge = 1500, cooldown = 1.2f,
                attacks = new[] { EA("黒金棒の大車輪", Cone(5.8f, 200), 1.15f, .9f, 5f), EA("奈落たたき", Circle(6.2f), 1.35f, 1.2f, 5.6f), EA("黒鬼火の輪", Bolt(13f, .75f, 9), 1f, .95f, 12f), EA("闇夜の突進", Band(14f, 3.6f), 1.25f, 1f, 13f, .8f, 11f, Status.None, 0, 3), EA("鬼火しぐれ", Rain(13, 2.1f, 7), 1.1f, 1.15f, 12f, .8f, 0, Status.Burn, .3f), EA("百鬼の大花火", Rain(13, 2.3f, 9), 1.15f, 1.1f, 13f, .9f, 0, Status.Burn, .5f, 3, true, 2) } },
            // チョコと花のカーニバルの敵
            new EnemyDef { id = "hitokuchi", name = "ひとくちチョコ", look = EnemyLook.Choco, hp = 480, atk = 44, speed = 2.6f, radius = .5f, scale = .8f, cooldown = 2.1f,
                attacks = new[] { EA("チョコ玉", Bolt(7f, .45f), .8f, .95f, 6f, .7f, 0, Status.None, 0, 1, false, .4f), EA("ころころアタック", Band(4.6f, 1.3f), 1f, .95f, 4f, .7f, 3.4f) } },
            new EnemyDef { id = "chocoking", name = "チョコ大王", look = EnemyLook.Choco, boss = true, hp = 11500, atk = 80, speed = 2.1f, radius = 1.5f, scale = 2.1f, breakGauge = 1200, cooldown = 1.6f,
                attacks = new[] { EA("ケーキプレス", Circle(5.4f), 1.3f, 1.3f, 5f), EA("いちごの輪", Bolt(12f, .7f, 5), 1f, 1f, 11f), EA("王さまスプーン", Cone(5.2f, 150), 1.15f, .95f, 4.4f), EA("チョコの大雨", Rain(12, 2f, 5), 1.05f, 1.2f, 11f), EA("ごちそう大行進", Band(13f, 3.5f), 1.3f, 1.1f, 12f, .8f, 10f, Status.None, 0, 3, true, 2) } },
            new EnemyDef { id = "rubyking", name = "ルビーチョコ大王", look = EnemyLook.Choco, boss = true, hp = 14000, atk = 82, speed = 2.6f, radius = 1.6f, scale = 2.3f, breakGauge = 1500, cooldown = 1.2f,
                attacks = new[] { EA("特大ケーキプレス", Circle(6.2f), 1.35f, 1.2f, 5.6f), EA("いちごの大輪", Bolt(13f, .75f, 9), 1f, .95f, 12f), EA("スプーン大車輪", Cone(5.8f, 200), 1.15f, .9f, 5f), EA("ルビーの大雨", Rain(13, 2.1f, 7), 1.1f, 1.15f, 12f, .8f, 0, Status.Burn, .3f), EA("おかわり大行進", Band(14f, 3.6f), 1.25f, 1f, 13f, .8f, 11f, Status.None, 0, 3), EA("カーニバル大花火", Rain(13, 2.3f, 9), 1.15f, 1.1f, 13f, .9f, 0, Status.Burn, .5f, 3, true, 2) } },
            // 第2部の敵
            new EnemyDef { id = "crab", name = "イソガニ", look = EnemyLook.Crab, hp = 560, atk = 64, speed = 2.6f, radius = .55f, cooldown = 1.9f,
                attacks = new[] { EA("はさみ", Cone(2.6f, 110), 1f, .8f, 2.2f), EA("横走り", Band(6f, 1.6f), 1.1f, .95f, 5f, .8f, 5f) } },
            new EnemyDef { id = "jelly", name = "ただよいクラゲ", look = EnemyLook.Jelly, hp = 400, atk = 62, speed = 1.9f, radius = .5f, cooldown = 2.3f,
                attacks = new[] { EA("しびれる足", Circle(2.6f), .95f, 1f, 2.2f, .8f, 0, Status.Stun, .2f), EA("水の玉", Bolt(8, .5f, 1), 1f, 1f, 7f) } },
            new EnemyDef { id = "ghost", name = "船乗りの幽霊", look = EnemyLook.Ghost, hp = 500, atk = 68, speed = 2.4f, radius = .5f, cooldown = 2f,
                attacks = new[] { EA("さびた剣", Cone(2.8f, 120), 1f, .8f, 2.4f), EA("いかり投げ", Band(7f, 1.5f), 1.15f, 1.1f, 6f) } },
            new EnemyDef { id = "kingcrab", name = "大ガニ チョウチョウ", look = EnemyLook.Crab, boss = true, hp = 15500, atk = 104, speed = 2.6f, radius = 1.5f, scale = 2.5f, breakGauge = 1500, cooldown = 1.45f,
                attacks = new[] { EA("大ばさみ", Cone(5.4f, 130), 1.15f, .95f, 4.6f), EA("横走り", Band(12f, 3.4f), 1.35f, 1.1f, 10f, .9f, 10f), EA("あわふぶき", Rain(12, 2f, 5), 1.05f, 1.2f, 11f), EA("ひとふみ", Circle(7f), 1.7f, 1.9f, 7f, 1.3f, 0, Status.Stun, .4f, 1, true, 2) } },
            new EnemyDef { id = "nerine", name = "夜便局のネリネ", look = EnemyLook.Archer, boss = true, hp = 14500, atk = 106, speed = 3.3f, radius = .7f, scale = 1.35f, breakGauge = 1500, cooldown = 1.2f,
                attacks = new[] { EA("封書の矢", Bolt(13, .5f, 3), 1.05f, .8f, 11f, .5f), EA("消印", Circle(4.4f), 1.2f, .9f, 4f), EA("速達", Band(13f, 2f), 1.4f, 1.05f, 11f, .8f), EA("紙ふぶき", Rain(12, 2f, 6), 1.05f, 1.15f, 11f, .8f, 0, Status.Poison, .3f), EA("宛先不明", Circle(8.5f), 1.9f, 2.1f, 9f, 1.3f, 0, Status.Stun, .4f, 1, true, 2) } },
            new EnemyDef { id = "ghostcaptain", name = "幽霊船長", look = EnemyLook.Ghost, boss = true, hp = 16500, atk = 104, speed = 2.7f, radius = 1.1f, scale = 1.75f, breakGauge = 1650, cooldown = 1.3f,
                attacks = new[] { EA("さびた大剣", Cone(5.4f, 150), 1.15f, .9f, 4.6f), EA("いかりの一撃", Band(12f, 2.8f), 1.4f, 1.15f, 10f, .8f, 7f), EA("砲撃", Rain(13, 2.2f, 5), 1.15f, 1.2f, 12f, .8f, 0, Status.Burn, .3f), EA("沈黙の渦", Circle(8.8f), 1.95f, 2.3f, 9f, 1.5f, 0, Status.Poison, .7f, 1, true, 2) } },
            new EnemyDef { id = "moray", name = "うつぼのつぼ", look = EnemyLook.Moray, hp = 600, atk = 70, speed = 2.1f, radius = .55f, cooldown = 1.9f,
                attacks = new[] { EA("かみつき", Band(4.2f, 1.4f), 1.1f, .85f, 3.8f), EA("つぼ転がし", Band(6.5f, 1.7f), 1.15f, 1f, 5.5f, .8f, 5.5f) } },
            new EnemyDef { id = "echofish", name = "こだまウオ", look = EnemyLook.Fish, hp = 430, atk = 68, speed = 3f, radius = .45f, cooldown = 1.9f,
                attacks = new[] { EA("こだま", Bolt(8, .5f, 1), 1f, .9f, 7f), EA("声食い", Cone(2.8f, 100), 1.05f, .8f, 2.5f, .8f, 0, Status.Stun, .15f) } },
            new EnemyDef { id = "coralguard", name = "珊瑚の門番", look = EnemyLook.Coral, boss = true, hp = 17500, atk = 104, speed = 2.1f, radius = 1.5f, scale = 1.35f, breakGauge = 1750, cooldown = 1.45f,
                attacks = new[] { EA("珊瑚のこぶし", Cone(5.4f, 130), 1.15f, 1f, 4.6f), EA("貝がら落とし", Rain(12, 2.1f, 5), 1.1f, 1.2f, 11f), EA("大波", Band(12f, 3.4f), 1.35f, 1.15f, 10f), EA("門番の足ぶみ", Circle(5.6f), 1.35f, 1.3f, 5f, .8f, 0, Status.Stun, .2f), EA("海底の怒り", Circle(8.8f), 1.9f, 2.3f, 9f, 1.5f, 0, Status.Stun, .4f, 1, true, 2) } },
            new EnemyDef { id = "angler", name = "深みの主", look = EnemyLook.Angler, boss = true, hp = 17500, atk = 92, speed = 2.5f, radius = 1.6f, scale = 1.5f, breakGauge = 1800, cooldown = 1.35f,
                attacks = new[] { EA("大口", Cone(5.6f, 110), 1.2f, .95f, 4.8f), EA("まよいの灯", Rain(12, 2f, 6), 1.05f, 1.15f, 11f, .8f, 0, Status.Stun, .2f), EA("深みの突進", Band(13f, 3.4f), 1.4f, 1.15f, 11f, .9f, 10f), EA("やみの玉", Bolt(12, .6f, 5), 1.05f, .95f, 11f), EA("丸のみ", Circle(9f), 1.95f, 2.3f, 9f, 1.5f, 0, Status.Poison, .7f, 1, true, 2) } },
            new EnemyDef { id = "stamp", name = "はんこ番", look = EnemyLook.Stamp, hp = 640, atk = 74, speed = 2.0f, radius = .6f, cooldown = 2f,
                attacks = new[] { EA("消印", Circle(2.8f), 1.15f, 1.05f, 2.4f), EA("とびおし", Band(6f, 1.8f), 1.2f, 1f, 5.2f, .8f, 5f, Status.Stun, .15f) } },
            new EnemyDef { id = "sack", name = "とめおき袋", look = EnemyLook.Sack, hp = 580, atk = 70, speed = 2.1f, radius = .6f, cooldown = 1.9f,
                attacks = new[] { EA("まるのみ", Cone(3.2f, 100), 1.1f, 1f, 2.8f), EA("封筒はき", Bolt(8, .45f, 3), 1.15f, .75f, 7f) } },
            new EnemyDef { id = "unsaid", name = "言いさし", look = EnemyLook.Unsaid, hp = 520, atk = 72, speed = 2.5f, radius = .5f, cooldown = 1.8f,
                attacks = new[] { EA("のみこんだ声", Bolt(9, .5f, 1), 1.05f, .95f, 7.5f), EA("ため息", Circle(2.8f), 1.2f, .9f, 2.4f, .8f, 0, Status.Poison, .25f) } },
            new EnemyDef { id = "nerine2", name = "ネリネ・閉じた目", look = EnemyLook.Archer, boss = true, hp = 16500, atk = 92, speed = 3.5f, radius = .7f, scale = 1.4f, breakGauge = 1750, cooldown = 1.2f,
                attacks = new[] { EA("黒封筒の矢", Bolt(13, .5f, 5), 1.05f, .85f, 11f, .5f), EA("消印", Circle(4.6f), 1.15f, .95f, 4f), EA("速達", Band(14f, 2.2f), 1.35f, 1.1f, 12f, .8f), EA("紙ふぶき", Rain(12, 2f, 7), 1.05f, 1.15f, 11f, .8f, 0, Status.Poison, .3f), EA("届けない翼", Circle(9f), 1.9f, 2.3f, 9f, 1.4f, 0, Status.Stun, .4f, 1, true, 2) } },
            new EnemyDef { id = "whale", name = "言わずのクジラ", look = EnemyLook.Whale, boss = true, hp = 17500, atk = 80, speed = 1.9f, radius = 1.9f, scale = 1.3f, breakGauge = 2000, cooldown = 1.4f,
                attacks = new[] { EA("ひれうち", Cone(6f, 150), 1.2f, 1f, 5f), EA("言葉の泡", Rain(13, 2.1f, 6), 1.05f, 1.15f, 12f, .8f, 0, Status.Stun, .15f), EA("三百年の突進", Band(14f, 3.8f), 1.45f, 1.2f, 12f, 1f, 10f), EA("のみこんだ声", Bolt(13, .6f, 5), 1.1f, .9f, 12f), EA("言えなかった歌", Circle(10f), 2f, 2.4f, 10f, 1.6f, 0, Status.Poison, .6f, 1, true, 2) } },
            new EnemyDef { id = "treant", name = "大樹トレント", look = EnemyLook.Treant, boss = true, hp = 9500, atk = 74, speed = 1.7f, radius = 1.35f, scale = 1.25f, breakGauge = 900, cooldown = 1.7f,
                attacks = new[] { EA("なぎ払い", Cone(5.2f, 140), 1.1f, 1.15f, 4.2f), EA("根の槍", Rain(10, 1.9f, 4), 1.05f, 1.3f, 9f), EA("地ならし", Circle(5.4f), 1.4f, 1.6f, 4.8f), EA("若葉の嵐", Rain(12, 2.1f, 4), 1.1f, 1.1f, 12f, 1f, 0, Status.None, 0, 2, true, 2) } },
            new EnemyDef { id = "golem", name = "溶岩ゴーレム", look = EnemyLook.Golem, boss = true, hp = 11500, atk = 84, speed = 1.9f, radius = 1.4f, scale = 1.3f, breakGauge = 1100, cooldown = 1.8f,
                attacks = new[] { EA("ロケットパンチ", Band(9f, 2.4f), 1.3f, 1.1f, 7.5f), EA("たたきつけ", Circle(4.6f), 1.3f, 1.3f, 4f), EA("火の雨", Rain(11, 2f, 4), 1f, 1.3f, 10f, .8f, 0, Status.Burn, .5f), EA("大噴火", Circle(7.5f), 1.8f, 2.2f, 7f, 1.4f, 0, Status.Burn, .8f, 1, true, 2) } },
            new EnemyDef { id = "icedragon", name = "氷竜グラシエ", look = EnemyLook.Dragon, boss = true, hp = 13000, atk = 92, speed = 2.3f, radius = 1.5f, scale = 1.25f, breakGauge = 1250, cooldown = 1.6f,
                attacks = new[] { EA("かみつき", Cone(4.4f, 100), 1.1f, .95f, 3.6f), EA("アイスブレス", Cone(9.5f, 60), 1.3f, 1.4f, 8f, .9f, 0, Status.Freeze, .35f), EA("氷柱落とし", Rain(12, 1.9f, 4), 1.05f, 1.2f, 11f), EA("突進", Band(11f, 3f), 1.4f, 1.2f, 10f, .9f, 9f), EA("絶対零度", Circle(8.5f), 1.9f, 2.4f, 9f, 1.6f, 0, Status.Freeze, .6f, 1, true, 2) } },
            new EnemyDef { id = "guardian", name = "白亜の番人", look = EnemyLook.Knight, boss = true, hp = 14500, atk = 100, speed = 2.6f, radius = 1.2f, scale = 1.9f, breakGauge = 1400, cooldown = 1.45f,
                attacks = new[] { EA("大剣払い", Cone(5.4f, 150), 1.15f, .95f, 4.4f), EA("聖光突き", Band(9.5f, 2.2f), 1.35f, 1.05f, 8f, .7f, 6.5f), EA("裁きの光", Rain(12, 2f, 5), 1.1f, 1.2f, 11f, .8f, 0, Status.Stun, .25f), EA("光輪", Circle(7.8f), 1.8f, 2.0f, 8f, 1.3f, 0, Status.None, 0, 1, true, 2) } },
            new EnemyDef { id = "vald", name = "黒騎士ヴァルド", look = EnemyLook.Knight, boss = true, hp = 16000, atk = 108, speed = 3.2f, radius = 1.0f, scale = 1.6f, breakGauge = 1500, cooldown = 1.2f,
                attacks = new[] { EA("黒閃", Band(8f, 2f), 1.15f, .8f, 7f, .5f, 6.5f), EA("斬月", Cone(5f, 170), 1.2f, .85f, 4.2f), EA("闇の槍", Bolt(13, .6f, 5), 1.0f, .9f, 11f), EA("奈落", Rain(12, 2.3f, 4), 1.1f, 1.05f, 11f, .8f, 0, Status.Poison, .5f), EA("終の一太刀", Band(13f, 4.2f), 2.0f, 1.6f, 11f, 1.2f, 10f, Status.None, 0, 1, true, 2) } },
            new EnemyDef { id = "valganos", name = "竜王ヴァルガノス", look = EnemyLook.Dragon, boss = true, hp = 22000, atk = 116, speed = 2.4f, radius = 1.9f, scale = 1.7f, breakGauge = 1900, cooldown = 1.35f,
                attacks = new[] { EA("竜爪", Cone(5.8f, 130), 1.2f, .95f, 4.8f), EA("滅びのブレス", Cone(12f, 55), 1.5f, 1.45f, 10f, .9f, 0, Status.Burn, .5f), EA("流星群", Rain(13, 2.1f, 6), 1.1f, 1.25f, 12f), EA("王の突進", Band(13f, 3.8f), 1.5f, 1.2f, 11f, .9f, 10f), EA("黒翼の嵐", Circle(6.8f), 1.5f, 1.5f, 6.5f), EA("終焉", Circle(10f), 2.1f, 2.6f, 12f, 1.8f, 0, Status.None, 0, 1, true, 1.6f) } },
        };

        // ================= クエスト =================
        static RoomDef Room(float dx, float dy, float w, float h, bool chest, params string[] waves)
        {
            return new RoomDef { dx = dx, dy = dy, w = w, h = h, chest = chest, waves = waves.Select(x => x.Split(' ')).ToArray() };
        }

        static readonly QuestDef[] chapters =
        {
            new QuestDef { id = "q1", chapter = "第1章", name = "はじまりの森", place = "ささやきの森", enemyElement = Element.Wind, theme = 0, power = 1f, hardPower = 2.3f, recommended = 1, hardRecommended = 16, coin = 800, mana = 700, gem = 300, exp = 120,
                rooms = new[] { Room(0, 0, 15, 15, false, "slime slime slime"), Room(0, 24, 16, 15, true, "goblin slime slime", "goblin goblin bat"), Room(23, 0, 16, 16, false, "goblin goblin bat bat"), Room(0, 27, 21, 21, false, "treant") },
                before = Scenario.Of("q1", "before"), joinBefore = "mirei", joinAfter = "fio", lessons = true,
                awakenDragon = "vulka", awakenHero = "allen", awakening = Scenario.Of("q1", "awakening"),
                after = Scenario.Of("q1", "after") },
            new QuestDef { id = "q2", chapter = "第2章", name = "炎の坑道", place = "ドルガ坑道", enemyElement = Element.Fire, theme = 1, power = 1.35f, hardPower = 3.2f, recommended = 6, hardRecommended = 24, coin = 1100, mana = 1000, gem = 300, exp = 180,
                rooms = new[] { Room(0, 0, 15, 15, false, "goblin goblin goblin"), Room(-23, 0, 16, 15, true, "bat bat bat", "mage goblin goblin"), Room(0, 24, 16, 16, false, "mage mage slime slime"), Room(0, 27, 21, 21, false, "golem") },
                joinAfter = "gald", opensSummon = true,
                before = Scenario.Of("q2", "before"),
                after = Scenario.Of("q2", "after") },
            new QuestDef { id = "q3", chapter = "第3章", name = "凍てつく神殿", place = "ネーヴェ神殿", enemyElement = Element.Water, theme = 2, power = 1.9f, hardPower = 4.2f, recommended = 12, hardRecommended = 32, coin = 1500, mana = 1400, gem = 300, exp = 260,
                rooms = new[] { Room(0, 0, 15, 15, false, "slime slime bat bat"), Room(0, 24, 16, 15, false, "mage goblin goblin", "bat bat bat mage"), Room(23, 0, 16, 16, true, "goblin goblin mage mage"), Room(0, 28, 23, 23, false, "icedragon") },
                before = Scenario.Of("q3", "before"),
                after = Scenario.Of("q3", "after") },
            new QuestDef { id = "q4", chapter = "第4章", name = "白亜の塔", place = "セラフィン塔", enemyElement = Element.Light, theme = 3, power = 2.5f, hardPower = 5.1f, recommended = 18, hardRecommended = 38, coin = 2000, mana = 1900, gem = 300, exp = 360,
                rooms = new[] { Room(0, 0, 15, 15, false, "goblin goblin mage"), Room(23, 0, 16, 15, false, "bat bat mage mage"), Room(0, 24, 16, 16, true, "goblin goblin goblin mage", "slime slime slime bat bat"), Room(-23, 0, 15, 15, false, "mage mage goblin goblin"), Room(0, 28, 23, 23, false, "guardian") },
                before = Scenario.Of("q4", "before"),
                after = Scenario.Of("q4", "after") },
            new QuestDef { id = "q5", chapter = "第5章", name = "黒騎士の城", place = "廃城グラウ", enemyElement = Element.Dark, theme = 4, power = 3.0f, hardPower = 5.4f, recommended = 25, hardRecommended = 44, coin = 2600, mana = 2500, gem = 300, exp = 480,
                rooms = new[] { Room(0, 0, 16, 15, false, "goblin goblin mage bat"), Room(0, 24, 16, 16, true, "mage mage bat bat bat"), Room(-23, 0, 16, 16, false, "goblin goblin goblin mage mage", "slime slime slime slime mage"), Room(0, 28, 23, 23, false, "vald") },
                before = Scenario.Of("q5", "before"),
                after = Scenario.Of("q5", "after") },
            new QuestDef { id = "q6", chapter = "最終章", name = "竜王の座", place = "天空の祭壇", enemyElement = Element.Dark, theme = 5, power = 3.7f, hardPower = 6.0f, recommended = 32, hardRecommended = 50, coin = 4000, mana = 3600, gem = 600, exp = 700,
                rooms = new[] { Room(0, 0, 16, 16, true, "mage mage goblin goblin", "bat bat bat mage mage"), Room(0, 30, 25, 25, false, "valganos") },
                before = Scenario.Of("q6", "before"),
                after = Scenario.Of("q6", "after") },
        };

        /// <summary>物語の全話（1〜5章は1話目、最終章は5話目が、上のもとの話）。</summary>
        public static readonly QuestDef[] Quests = Episodes.Weave(chapters);

        public static HeroDef Hero(string id) { return Heroes.First(h => h.id == id); }
        public static DragonDef Dragon(string id) { return Dragons.FirstOrDefault(d => d.id == id); }
        public static EnemyDef Enemy(string id) { return Enemies.First(e => e.id == id); }
        public static QuestDef Quest(string id) { return Quests.First(q => q.id == id); }

        /// <summary>同じクエストの「上級」。敵が強くなり、報酬も増える。</summary>
        public const float HardReward = 2.2f;
    }
}
