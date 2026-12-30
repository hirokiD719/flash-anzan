using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    // ---- セーブデータ（JsonUtility で保存するため、公開フィールドだけで作る） ----
    [Serializable] public class HeroSave { public string id; public int level = 1, exp, weaponLevel = 1, awaken, bond, read, charm, arms, mail; public string dragon = ""; }
    [Serializable] public class DragonSave { public string id; public int awaken; }
    [Serializable] public class QuestSave { public string id; public int stars, hardStars, clears; public float best; }

    [Serializable]
    public class SaveData
    {
        public int version = 1, gems, coins, mana, pity, summons; public bool fesSure; // つぎの★5は、イベント限定の仲間
        /// <summary>いまのイベントの記録: どのイベントか、集めたもの、お年玉、今日の2倍の回数、交換した数。</summary>
        public string fes = ""; public int tama, fesLogin, fesGift, fesBoost; public List<int> bought = new List<int>();
        public string playerName = "契約者";
        /// <summary>お知らせの一覧を、どこまで見たか（News.Mark）。</summary>
        public string newsSeen = "";
        public List<HeroSave> heroes = new List<HeroSave>();
        public List<DragonSave> dragons = new List<DragonSave>();
        public List<QuestSave> quests = new List<QuestSave>();
        public List<string> party = new List<string>();
        /// <summary>登録したパーティと、いま使っている番号（Teams）。</summary>
        public List<TeamSave> teams = new List<TeamSave>(); public int team;
        /// <summary>キャラクターの声。古いセーブでも鳴るよう、「オフにした」「下げた段数（0〜4）」で持つ。</summary>
        public bool voiceOff; public int voiceDown;
        /// <summary>バトルの2倍速、装備と仲間の並べかた。</summary>
        public bool fast; public int gearSort, heroSort;
        /// <summary>探索隊、送り出した回数、連戦に勝った回数、図鑑に載った物。</summary>
        public List<TripSave> trips = new List<TripSave>(); public int tripCount, rushWins; public List<string> seen = new List<string>();
        public bool auto, muted, sawOpening, summonOpen, lessonsDone; public int guide; public long lastLogin;
        /// <summary>素材（竜鱗・輝石）、塔でクリアした階、今日の記録、受けとったミッション。</summary>
        public int scales, lights, tower, day, boost, dayWin, daySide, dayGrow, loginDay, loginCount, charmNo, huntWeek, huntDone, huntWins, forges, forgePity; public List<string> claimed = new List<string>(); public List<CharmSave> charms = new List<CharmSave>(); public List<PresentSave> presents = new List<PresentSave>();
        /// <summary>日付が変わっていたら、今日の記録を空にする。</summary>
        public bool NewDay(int today) { if (today == day) return false; day = today; boost = dayWin = daySide = dayGrow = 0; if (Hunt.Week(day) != huntWeek) { huntWeek = Hunt.Week(day); huntDone = 0; } claimed.RemoveAll(c => c.StartsWith("d_")); Festival.NewDay(this); return true; }

        public static SaveData NewGame()
        {
            var s = new SaveData { version = 3, coins = 1000, mana = 1000 }; s.Join("allen"); // はじめは1人。仲間は物語で増える
            return s;
        }
        /// <summary>物語で仲間になる。いまの隊と同じくらいの強さで加わり、空きがあれば隊に入る。</summary>
        public bool Join(string id)
        {
            if (string.IsNullOrEmpty(id) || Hero(id) != null) return false;
            var now = party.Select(Hero).ToList(); var h = new HeroSave { id = id };
            if (now.Count > 0) { h.level = Math.Max(1, (int)now.Average(x => x.level)); h.weaponLevel = Math.Max(1, (int)now.Average(x => x.weaponLevel)); }
            heroes.Add(h); if (party.Count < 4) party.Add(id); return true;
        }
        /// <summary>物語で竜と契約する。</summary>
        public bool Contract(string dragon, string hero)
        {
            if (string.IsNullOrEmpty(dragon) || DragonOf(dragon) != null) return false;
            dragons.Add(new DragonSave { id = dragon }); var h = Hero(hero); if (h != null && string.IsNullOrEmpty(h.dragon)) h.dragon = dragon; return true;
        }
        /// <summary>この章で、これから竜が目ざめるか。</summary>
        public bool WillAwaken(QuestDef q) { return q.awakenDragon != null && DragonOf(q.awakenDragon) == null; }
        public HeroSave Hero(string id) { return heroes.FirstOrDefault(h => h.id == id); }
        /// <summary>仲間か竜の、どちらかとして持っているか。</summary>
        public bool Has(string id) { return Hero(id) != null || DragonOf(id) != null; }
        public DragonSave DragonOf(string id) { return dragons.FirstOrDefault(d => d.id == id); }
        public QuestSave Quest(string id)
        {
            var q = quests.FirstOrDefault(x => x.id == id);
            if (q == null) { q = new QuestSave { id = id }; quests.Add(q); }
            return q;
        }

        /// <summary>読みこんだデータに、いまの版にない冒険者などが混ざっていても遊べるように直す。</summary>
        public void Repair()
        {
            if (version < 2) summonOpen = true; // 4人で始まっていた版のセーブは、そのまま続けられる
            if (version == 2 && Quest("q1").clears == 0) dragons.RemoveAll(d => d.id == "vulka"); // 竜を持って始まる版で、まだ1章の前なら、契約の場面から
            else if (version < 3) { lessonsDone = true; guide = 2; }
            version = Math.Max(version, 3); voiceDown = Math.Max(0, Math.Min(voiceDown, 4)); if (claimed == null) claimed = new List<string>(); if (bought == null) bought = new List<int>(); if (charms == null) charms = new List<CharmSave>(); if (presents == null) presents = new List<PresentSave>(); charms.RemoveAll(c => c.kind == null || c.value == null || c.kind.Length == 0 || c.kind.Length != c.value.Length || c.rarity < 3 || c.rarity > 5 || c.slot < 0 || c.slot > 2 || c.plus < 0 || c.plus > Charms.MaxPlus || c.land < 0 || c.land > 6 || (c.relic != 0 ? Relics.Of(c) == null || c.slot != 1 || c.rarity != 5 || c.rank < 0 || c.rank > Relics.MaxRank : c.slot > 0 && c.land == 0) || c.kind.Any(k => k < 0 || k > (int)CharmKind.Defense)); if (heroes.Any(h => Db.Heroes.Any(d => d.id == h.id))) { heroes.RemoveAll(h => Db.Heroes.All(d => d.id != h.id)); Charms.Sort(this); } foreach (var h in heroes) { Func<int, int, int> ok = (uid, slot) => { var c = Charms.Of(this, uid); return c == null || c.slot != slot || Db.Heroes.Any(d => d.id == h.id) && !Charms.Fits(c, Db.Hero(h.id)) ? 0 : uid; }; h.charm = ok(h.charm, 0); h.arms = ok(h.arms, 1); h.mail = ok(h.mail, 2); } tower = Math.Max(0, Math.Min(tower, Tower.Sky)); quests.RemoveAll(q => Tower.IsFloor(q.id));
            heroes.RemoveAll(h => Db.Heroes.All(d => d.id != h.id)); dragons.RemoveAll(h => Db.Dragons.All(d => d.id != h.id));
            if (heroes.Count == 0) { var n = NewGame(); heroes = n.heroes; dragons = n.dragons; party = n.party; }
            foreach (var h in heroes) if (h.dragon == null || DragonOf(h.dragon) == null) h.dragon = "";
            forgePity = Math.Max(0, Math.Min(forgePity, WeaponSummon.Sure - 1)); party = party.Where(p => Hero(p) != null).Distinct().Take(4).ToList();
            if (party.Count == 0) party.Add(heroes[0].id); Trips.Repair(this); Teams.Repair(this); Album.Repair(this);
        }

        public PartyMember Member(string id)
        {
            var h = Hero(id);
            return new PartyMember { bond = Bond.Level(h.bond), gear = Charms.GearOf(this, h), def = Db.Hero(id), level = h.level, weaponLevel = h.weaponLevel, awaken = h.awaken, dragon = string.IsNullOrEmpty(h.dragon) ? null : Db.Dragon(h.dragon), dragonAwaken = DragonOf(h.dragon) != null ? DragonOf(h.dragon).awaken : 0 };
        }
        public List<PartyMember> PartyMembers() { return party.Select(Member).ToList(); }
        public int PartyPower() { return PartyMembers().Sum(m => Growth.Power(m, Leaders.Of(Db.Hero(party[0])))); }
        public bool Unlocked(int questIndex, bool hard)
        {
            if (hard) return Quest(Db.Quests[questIndex].id).stars > 0;
            // 話を足す前に先まで進んでいたセーブでも、クリアした所までは全部開いている
            for (int i = Math.Max(0, questIndex - 1); i < Db.Quests.Length; i++) if (Quest(Db.Quests[i].id).stars > 0) return true; return questIndex == 0;
        }
    }

    public struct Stat { public float hp, atk; }

    public static class Growth
    {
        public const int MaxLevel = 50, MaxWeapon = 20, MaxAwaken = 5;
        public static Stat Stats(PartyMember m, LeaderSkill lead = null)
        {
            float lv = 1 + (m.level - 1) * .055f, wp = 1 + (m.weaponLevel - 1) * .045f, aw = (1 + m.awaken * .06f) * (1 + (m.bond - 1) * .01f), a = 1 + m.gear.Sum(CharmKind.Attack), h = 1 + m.gear.Sum(CharmKind.Hp);
            if (m.dragon != null) { float k = AuraRate(m); a += m.dragon.atkAura * k; h += m.dragon.hpAura * k; }
            float lh = 1, la = 1; if (lead != null) { lh += lead.Of(m.def, CharmKind.Hp); la += lead.Of(m.def, CharmKind.Attack); }
            return new Stat { hp = (float)Math.Round(m.def.hp * lv * aw * h * lh * (1 + (wp - 1) * .4f)), atk = (float)Math.Round(m.def.atk * lv * wp * aw * a * la) };
        }
        /// <summary>竜の加護の効き。属性が合うと大きく、竜を強化すると1段で15%ずつ増える。</summary>
        public static float AuraRate(PartyMember m) { return (m.dragon.element == m.def.element ? 1 : .4f) * (1 + m.dragonAwaken * .15f); }
        static readonly int[] awakenCost = { 10, 20, 35, 55, 80 }, dragonCost = { 8, 16, 30, 50, 75 };
        /// <summary>つぎの段に要る輝石・竜鱗の数。上限なら 0。</summary>
        public static int AwakenCost(HeroSave h) { return h.awaken >= MaxAwaken ? 0 : awakenCost[h.awaken]; }
        public static int DragonCost(DragonSave d) { return d.awaken >= MaxAwaken ? 0 : dragonCost[d.awaken]; }
        public static bool AwakenUp(SaveData s, HeroSave h) { int c = AwakenCost(h); if (c == 0 || s.lights < c) return false; s.lights -= c; h.awaken++; s.dayGrow++; return true; }
        public static bool DragonUp(SaveData s, DragonSave d) { int c = DragonCost(d); if (c == 0 || s.scales < c) return false; s.scales -= c; d.awaken++; s.dayGrow++; return true; }
        public static int Power(PartyMember m, LeaderSkill lead = null) { var s = Stats(m, lead); return (int)(s.hp * .35f + s.atk * 2.2f); }
        public static int ExpToNext(int level) { return 40 + level * 14; }
        public static int LevelManaCost(int level) { return 60 + level * 28; }
        public static int WeaponCost(int level) { return 150 + level * level * 22 + level * 90; }

        public static int AddExp(HeroSave h, int exp)
        {
            int up = 0; h.exp += exp;
            while (h.level < MaxLevel && h.exp >= ExpToNext(h.level)) { h.exp -= ExpToNext(h.level); h.level++; up++; }
            if (h.level >= MaxLevel) h.exp = 0;
            return up;
        }
        /// <summary>いまのマナ・コインで、何段上げられるか。</summary>
        public static int LevelsNow(SaveData s, HeroSave h) { int n = 0, m = s.mana; while (h.level + n < MaxLevel && m >= LevelManaCost(h.level + n)) m -= LevelManaCost(h.level + n++); return n; }
        public static int WeaponsNow(SaveData s, HeroSave h) { int n = 0, m = s.coins; while (h.weaponLevel + n < MaxWeapon && m >= WeaponCost(h.weaponLevel + n)) m -= WeaponCost(h.weaponLevel + n++); return n; }
        public static readonly string[] SortName = { "レア度順", "戦力順", "レベル順", "属性順", "親密度順", "新しい順" };
        /// <summary>仲間を並べかえる。</summary>
        public static List<HeroSave> Sort(SaveData s, int by)
        {
            var l = s.heroes; var q = by == 1 ? l.OrderByDescending(h => Power(s.Member(h.id))) : by == 2 ? l.OrderByDescending(h => h.level) : by == 3 ? l.OrderBy(h => (int)Db.Hero(h.id).element) : by == 4 ? l.OrderByDescending(h => h.bond) : by == 5 ? l.OrderByDescending(h => l.IndexOf(h)) : l.OrderByDescending(h => Db.Hero(h.id).rarity);
            return q.ThenByDescending(h => Db.Hero(h.id).rarity).ThenByDescending(h => h.level).ToList();
        }
        public static bool LevelUp(SaveData s, HeroSave h)
        {
            int c = LevelManaCost(h.level); if (h.level >= MaxLevel || s.mana < c) return false;
            s.mana -= c; h.level++; s.dayGrow++; return true;
        }
        public static bool WeaponUp(SaveData s, HeroSave h)
        {
            int c = WeaponCost(h.weaponLevel); if (h.weaponLevel >= MaxWeapon || s.coins < c) return false;
            s.coins -= c; h.weaponLevel++; s.dayGrow++; return true;
        }
        /// <summary>竜は1体を1人だけが装備できる。ほかの人が付けていたら入れかえる。</summary>
        public static void Equip(SaveData s, HeroSave h, string dragon)
        {
            foreach (var o in s.heroes) if (o != h && o.dragon == dragon && dragon != "") o.dragon = h.dragon;
            h.dragon = dragon;
        }
    }

    public class SummonResult { public HeroDef hero; public DragonDef dragon; public int rarity; public bool isNew; public int mana; public string Name { get { return hero != null ? hero.name : dragon.name; } } }

    /// <summary>召喚で出るものの一覧の1つ。front は、新しい仲間かイベント限定の仲間。</summary>
    public class LineupRow { public HeroDef hero; public DragonDef dragon; public int rarity; public float chance; public bool front; public string Id { get { return hero != null ? hero.id : dragon.id; } } public string Name { get { return hero != null ? hero.name : dragon.name; } } public Element Element { get { return hero != null ? hero.element : dragon.element; } } }

    /// <summary>召喚。石はゲーム内で手に入るものだけで、課金の仕組みはない。</summary>
    public static class Summon
    {
        public const int SingleCost = 150, TenCost = 1500; public const float Rate5 = .06f, Rate4 = .34f, PityStep = .005f;
        /// <summary>★5が出るまで、10回ごとに確率が0.5%ずつ上がる。</summary>
        public static float CurrentRate5(SaveData s) { return Rate5 + s.pity / 10 * PityStep; }

        public static List<SummonResult> Draw(SaveData s, int count, Random rng, Func<int, string> pick = null)
        {
            int cost = count >= 10 ? TenCost : SingleCost * count; if (s.gems < cost) return null;
            s.gems -= cost; var list = new List<SummonResult>();
            for (int i = 0; i < count; i++)
            {
                float r5 = CurrentRate5(s); double r = rng.NextDouble(); s.summons++;
                int rarity = r < r5 ? 5 : r < r5 + Rate4 ? 4 : 3;
                if (count >= 10 && i == count - 1 && rarity == 3 && list.All(x => x.rarity == 3)) rarity = 4;
                if (rarity == 5) s.pity = 0; else s.pity++;
                list.Add(Give(s, rarity, rng, pick == null ? null : pick(rarity)));
            }
            return list;
        }

        /// <summary>新しく加わった仲間。召喚の画面に大きく立ち、一覧でも先に並ぶ。仲間を足したら、ここを入れかえる。</summary>
        public static readonly string[] Newest = { "iris", "nerine", "coral" };

        /// <summary>いま1回引いたときに出る仲間と竜の全員と、その確率。Draw・Festival.Draw と同じ計算。</summary>
        public static List<LineupRow> Lineup(SaveData s, FestivalDef fes)
        {
            var list = new List<LineupRow>(); float r5 = CurrentRate5(s); var front = fes != null ? fes.Cast : Newest;
            foreach (int rarity in new[] { 5, 4, 3 })
            {
                float rate = rarity == 5 ? r5 : rarity == 4 ? Rate4 : 1 - r5 - Rate4; var rows = new List<LineupRow>();
                var pick = fes == null ? new string[0] : fes.Pick(rarity); var fresh = pick.Where(id => !s.Has(id)).ToArray(); if (fresh.Length == 0) fresh = pick;
                float share = pick.Length == 0 ? 0 : rarity == 5 && s.fesSure ? 1 : .5f; foreach (var id in pick) rows.Add(new LineupRow { hero = Db.Heroes.FirstOrDefault(h => h.id == id), dragon = Db.Dragon(id), chance = fresh.Contains(id) ? rate * share / fresh.Length : 0 });
                var hs = Db.Heroes.Where(h => h.rarity == rarity && h.fes == null).ToArray(); var ds = Db.Dragons.Where(d => d.rarity == rarity && d.fes == null).ToArray(); float each = rate * (1 - share) / (hs.Length + ds.Length);
                rows.AddRange(hs.Select(h => new LineupRow { hero = h, chance = each })); rows.AddRange(ds.Select(d => new LineupRow { dragon = d, chance = each }));
                foreach (var r in rows) { r.rarity = rarity; r.front = Array.IndexOf(front, r.Id) >= 0; } list.AddRange(rows.OrderBy(r => r.front ? 0 : 1));
            }
            return list;
        }

        /// <summary>sure は、必ず出す仲間か竜の id。なければ、その★の全員から選ぶ。イベント限定は入らない。</summary>
        static SummonResult Give(SaveData s, int rarity, Random rng, string sure)
        {
            var hs = Db.Heroes.Where(h => sure != null ? h.id == sure : h.rarity == rarity && h.fes == null).ToArray(); var ds = Db.Dragons.Where(d => sure != null ? d.id == sure : d.rarity == rarity && d.fes == null).ToArray();
            int k = rng.Next(hs.Length + ds.Length); var res = new SummonResult { rarity = rarity };
            if (k < hs.Length)
            {
                res.hero = hs[k]; var o = s.Hero(res.hero.id);
                if (o == null) { res.isNew = true; s.heroes.Add(new HeroSave { id = res.hero.id }); }
                else if (o.awaken < Growth.MaxAwaken) o.awaken++; else res.mana = rarity * 300;
            }
            else
            {
                res.dragon = ds[k - hs.Length]; var o = s.DragonOf(res.dragon.id);
                if (o == null) { res.isNew = true; s.dragons.Add(new DragonSave { id = res.dragon.id }); } else res.mana = rarity * 300;
            }
            s.mana += res.mana; return res;
        }
    }

    public class QuestReward { public string joined, contracted; public bool summonOpened, boosted; public int stars, coin, mana, gem, exp, scale, light, tama; public bool firstClear, noDown, fast, newBest; public float before; public List<string> levelUps = new List<string>(), bondUps = new List<string>(); public CharmSave charm; public int charmSold; }

    public static class Rewards
    {
        public const float FastTime = 150; public const int SummonGift = 1500;
        /// <summary>★は、クリア・だれも倒れない・2分半以内、で1つずつ。</summary>
        public static QuestReward Apply(SaveData s, QuestDef q, bool hard, Battle b, Random rng = null)
        {
            var qs = q.floor > 0 ? new QuestSave { id = q.id, stars = s.tower >= q.floor ? 1 : 0 } : s.Quest(q.id); int old = hard ? qs.hardStars : qs.stars; float k = hard ? Db.HardReward : 1;
            if (q.hunt > 0) old = (s.huntDone & 1 << q.hunt) != 0 ? 1 : 0; // 強敵の石は、週に1度だけ
            var r = new QuestReward { noDown = b.totalDowns == 0, fast = b.time <= q.Fast, firstClear = old == 0 };
            r.stars = 1 + (r.noDown ? 1 : 0) + (r.fast ? 1 : 0);
            r.boosted = Side.Boosted(s, q); bool lucky = Festival.Boosted(s, q); r.tama = q.tama * (lucky ? 2 : 1); int twice = r.boosted ? 2 : 1; float bonus = (1 + b.chestsOpened * .25f) * twice;
            r.coin = (int)(q.coin * k * bonus); r.mana = (int)(q.mana * k * bonus); r.exp = (int)(q.exp * k) * twice; r.scale = q.scale * twice; r.light = q.light * twice;
            r.gem = (r.firstClear ? q.gem : 0) + (q.floor > 0 || q.hunt > 0 ? 0 : Math.Max(0, r.stars - old) * 50 + 20); // 塔と強敵は、決まった石だけ
            if (hard) qs.hardStars = Math.Max(old, r.stars); else qs.stars = Math.Max(old, r.stars);
            qs.clears++; s.coins += r.coin; s.mana += r.mana; s.gems += r.gem; s.scales += r.scale; s.lights += r.light;
            s.tama += r.tama; if (lucky) { s.fesBoost++; r.boosted = true; }
            s.dayWin++; if (q.side != null) s.daySide++; if (r.boosted && !lucky) s.boost++; if (q.floor > 0) s.tower = Math.Max(s.tower, q.floor); if (q.hunt > 0) { s.huntDone |= 1 << q.hunt; s.huntWins++; } if (q.rush > 0) { s.rushWins++; r.before = qs.best; r.newBest = qs.best <= 0 || b.time < qs.best; if (r.newBest) qs.best = b.time; }
            foreach (var id in s.party) { int up = Growth.AddExp(s.Hero(id), r.exp); if (up > 0) r.levelUps.Add(Db.Hero(id).name + "  Lv." + s.Hero(id).level); }
            foreach (var id in s.party) { var h = s.Hero(id); int lv = Bond.Level(h.bond); h.bond += Bond.Win + (id == s.party[0] ? Bond.Leader : 0); if (Bond.Level(h.bond) > lv) r.bondUps.Add(Db.Hero(id).name + " " + Bond.Level(h.bond)); }
            r.charm = Charms.Drop(s, q, hard, rng); if (r.charm != null) { if (s.charms.Count < Charms.Max) s.charms.Add(r.charm); else s.coins += r.charmSold = Charms.Price(r.charm); } Album.Beat(s, q); Album.Note(s);
            if (b.awakened && s.Contract(q.awakenDragon, q.awakenHero)) r.contracted = q.awakenDragon; if (!hard && s.Contract(q.dragonAfter, q.dragonHero)) r.contracted = q.dragonAfter;
            if (!hard && s.Join(q.joinAfter)) r.joined = q.joinAfter;
            if (!hard && q.opensSummon && !s.summonOpen) { s.summonOpen = r.summonOpened = true; s.gems += SummonGift; }
            return r;
        }
    }
}
