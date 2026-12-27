using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    // ---- セーブデータ（JsonUtility で保存するため、公開フィールドだけで作る） ----
    [Serializable] public class HeroSave { public string id; public int level = 1, exp, weaponLevel = 1, awaken; public string dragon = ""; }
    [Serializable] public class DragonSave { public string id; public int awaken; }
    [Serializable] public class QuestSave { public string id; public int stars, hardStars, clears; }

    [Serializable]
    public class SaveData
    {
        public int version = 1, gems, coins, mana, pity, summons; public string playerName = "契約者";
        public List<HeroSave> heroes = new List<HeroSave>();
        public List<DragonSave> dragons = new List<DragonSave>();
        public List<QuestSave> quests = new List<QuestSave>();
        public List<string> party = new List<string>();
        public bool auto, muted, sawOpening; public long lastLogin;

        public static SaveData NewGame()
        {
            var s = new SaveData { gems = 1500, coins = 1000, mana = 1000 };
            foreach (var id in new[] { "allen", "mirei", "fio", "gald" }) { s.heroes.Add(new HeroSave { id = id }); s.party.Add(id); }
            s.dragons.Add(new DragonSave { id = "vulka" }); s.heroes[0].dragon = "vulka";
            return s;
        }
        public HeroSave Hero(string id) { return heroes.FirstOrDefault(h => h.id == id); }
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
            heroes.RemoveAll(h => Db.Heroes.All(d => d.id != h.id)); dragons.RemoveAll(h => Db.Dragons.All(d => d.id != h.id));
            if (heroes.Count == 0) { var n = NewGame(); heroes = n.heroes; dragons = n.dragons; party = n.party; }
            foreach (var h in heroes) if (h.dragon == null || DragonOf(h.dragon) == null) h.dragon = "";
            party = party.Where(p => Hero(p) != null).Distinct().Take(4).ToList();
            if (party.Count == 0) party.Add(heroes[0].id);
        }

        public PartyMember Member(string id)
        {
            var h = Hero(id);
            return new PartyMember { def = Db.Hero(id), level = h.level, weaponLevel = h.weaponLevel, awaken = h.awaken, dragon = string.IsNullOrEmpty(h.dragon) ? null : Db.Dragon(h.dragon) };
        }
        public List<PartyMember> PartyMembers() { return party.Select(Member).ToList(); }
        public int PartyPower() { return PartyMembers().Sum(m => Growth.Power(m)); }
        public bool Unlocked(int questIndex, bool hard)
        {
            if (hard) return Quest(Db.Quests[questIndex].id).stars > 0;
            return questIndex == 0 || Quest(Db.Quests[questIndex - 1].id).stars > 0;
        }
    }

    public struct Stat { public float hp, atk; }

    public static class Growth
    {
        public const int MaxLevel = 50, MaxWeapon = 20, MaxAwaken = 5;
        public static Stat Stats(PartyMember m)
        {
            float lv = 1 + (m.level - 1) * .055f, wp = 1 + (m.weaponLevel - 1) * .045f, aw = 1 + m.awaken * .06f, a = 1, h = 1;
            if (m.dragon != null) { float k = m.dragon.element == m.def.element ? 1 : .4f; a += m.dragon.atkAura * k; h += m.dragon.hpAura * k; }
            return new Stat { hp = (float)Math.Round(m.def.hp * lv * aw * h * (1 + (wp - 1) * .4f)), atk = (float)Math.Round(m.def.atk * lv * wp * aw * a) };
        }
        public static int Power(PartyMember m) { var s = Stats(m); return (int)(s.hp * .35f + s.atk * 2.2f); }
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
        public static bool LevelUp(SaveData s, HeroSave h)
        {
            int c = LevelManaCost(h.level); if (h.level >= MaxLevel || s.mana < c) return false;
            s.mana -= c; h.level++; return true;
        }
        public static bool WeaponUp(SaveData s, HeroSave h)
        {
            int c = WeaponCost(h.weaponLevel); if (h.weaponLevel >= MaxWeapon || s.coins < c) return false;
            s.coins -= c; h.weaponLevel++; return true;
        }
        /// <summary>竜は1体を1人だけが装備できる。ほかの人が付けていたら入れかえる。</summary>
        public static void Equip(SaveData s, HeroSave h, string dragon)
        {
            foreach (var o in s.heroes) if (o != h && o.dragon == dragon && dragon != "") o.dragon = h.dragon;
            h.dragon = dragon;
        }
    }

    public class SummonResult { public HeroDef hero; public DragonDef dragon; public int rarity; public bool isNew; public int mana; public string Name { get { return hero != null ? hero.name : dragon.name; } } }

    /// <summary>召喚。石はゲーム内で手に入るものだけで、課金の仕組みはない。</summary>
    public static class Summon
    {
        public const int SingleCost = 150, TenCost = 1500; public const float Rate5 = .06f, Rate4 = .34f, PityStep = .005f;
        /// <summary>★5が出るまで、10回ごとに確率が0.5%ずつ上がる。</summary>
        public static float CurrentRate5(SaveData s) { return Rate5 + s.pity / 10 * PityStep; }

        public static List<SummonResult> Draw(SaveData s, int count, Random rng)
        {
            int cost = count >= 10 ? TenCost : SingleCost * count; if (s.gems < cost) return null;
            s.gems -= cost; var list = new List<SummonResult>();
            for (int i = 0; i < count; i++)
            {
                float r5 = CurrentRate5(s); double r = rng.NextDouble(); s.summons++;
                int rarity = r < r5 ? 5 : r < r5 + Rate4 ? 4 : 3;
                if (count >= 10 && i == count - 1 && rarity == 3 && list.All(x => x.rarity == 3)) rarity = 4;
                if (rarity == 5) s.pity = 0; else s.pity++;
                list.Add(Give(s, rarity, rng));
            }
            return list;
        }

        static SummonResult Give(SaveData s, int rarity, Random rng)
        {
            var hs = Db.Heroes.Where(h => h.rarity == rarity).ToArray(); var ds = Db.Dragons.Where(d => d.rarity == rarity).ToArray();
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

    public class QuestReward { public int stars, coin, mana, gem, exp; public bool firstClear, noDown, fast; public List<string> levelUps = new List<string>(); }

    public static class Rewards
    {
        public const float FastTime = 150;
        /// <summary>★は、クリア・だれも倒れない・2分半以内、で1つずつ。</summary>
        public static QuestReward Apply(SaveData s, QuestDef q, bool hard, Battle b)
        {
            var qs = s.Quest(q.id); int old = hard ? qs.hardStars : qs.stars; float k = hard ? Db.HardReward : 1;
            var r = new QuestReward { noDown = b.totalDowns == 0, fast = b.time <= FastTime, firstClear = old == 0 };
            r.stars = 1 + (r.noDown ? 1 : 0) + (r.fast ? 1 : 0);
            float bonus = 1 + b.chestsOpened * .25f;
            r.coin = (int)(q.coin * k * bonus); r.mana = (int)(q.mana * k * bonus); r.exp = (int)(q.exp * k);
            r.gem = (r.firstClear ? q.gem : 0) + Math.Max(0, r.stars - old) * 50 + 20;
            if (hard) qs.hardStars = Math.Max(old, r.stars); else qs.stars = Math.Max(old, r.stars);
            qs.clears++; s.coins += r.coin; s.mana += r.mana; s.gems += r.gem;
            foreach (var id in s.party) { int up = Growth.AddExp(s.Hero(id), r.exp); if (up > 0) r.levelUps.Add(Db.Hero(id).name + "  Lv." + s.Hero(id).level); }
            return r;
        }
    }
}
