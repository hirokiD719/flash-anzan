using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    /// <summary>出発している探索隊1つ。end は帰ってくる時刻（1970年からの秒）。</summary>
    [Serializable] public class TripSave { public int place, time; public long end; public List<string> who = new List<string>(); }
    /// <summary>探索の行き先。got は、8時間行ったときの目安の数。</summary>
    public class PlaceDef { public string name, icon, text; public Element element; public int theme, got; }
    public class TripReward { public PlaceDef place; public int n; public bool great; public CharmSave charm; public int charmSold; public List<string> bondUps = new List<string>(); }

    /// <summary>探索隊。編成していない仲間を1〜3人送り出すと、時間がたってから素材を持ち帰る。</summary>
    public static class Trips
    {
        public static readonly PlaceDef[] Places =
        {
            new PlaceDef { name = "ドルガの古い坑道", icon = "coin", text = "コイン", element = Element.Fire, theme = 1, got = 24000 },
            new PlaceDef { name = "ささやきの泉", icon = "mana", text = "マナ", element = Element.Wind, theme = 0, got = 22000 },
            new PlaceDef { name = "氷原の竜のあしあと", icon = "scale", text = "竜鱗", element = Element.Water, theme = 2, got = 30 },
            new PlaceDef { name = "セラフィンの書庫", icon = "light", text = "輝石", element = Element.Light, theme = 3, got = 24 },
            new PlaceDef { name = "流れ星の落ちた丘", icon = "gem", text = "竜晶石と装備", element = Element.Dark, theme = 4, got = 40 },
        };
        public static readonly int[] Hours = { 1, 4, 8 }; static readonly float[] share = { .2f, .6f, 1 }; static readonly int[] bond = { 3, 8, 15 };
        public static bool Open(SaveData s) { return Side.Open(s); }
        /// <summary>同時に送り出せる隊の数。</summary>
        public static int Slots(SaveData s) { return s.Quest("q5").stars > 0 ? 3 : 2; }
        public static bool Away(SaveData s, string id) { return s.trips.Any(t => t.who.Contains(id)); }
        public static bool Back(TripSave t, long now) { return now >= t.end; }
        public static int BackCount(SaveData s, long now) { return s.trips.Count(t => Back(t, now)); }
        /// <summary>のこりの秒。端末の時計がもどされても、もとの長さより長くは待たせない。</summary>
        public static long Left(TripSave t, long now) { return Math.Max(0, Math.Min(t.end - now, Hours[t.time] * 3600L)); }
        /// <summary>隊の成果。1人の強さと、場所の属性に合うかで決まる。3人そろって育っていれば 1 をこえる。</summary>
        public static float Rate(SaveData s, int place, IEnumerable<string> who) { return who.Sum(id => { var h = s.Hero(id); var d = Db.Hero(id); return h.level / 50f * .28f + (d.rarity - 3) * .04f + (d.element == Places[place].element ? .06f : 0); }); }
        /// <summary>大成功（1.5倍）の見こみ。</summary>
        public static float Great(int place, IEnumerable<string> who) { return .1f + .1f * who.Count(id => Db.Hero(id).element == Places[place].element); }
        public static int Expect(SaveData s, int place, int time, IEnumerable<string> who) { return Math.Max(1, (int)Math.Round(Places[place].got * share[time] * Rate(s, place, who))); }
        /// <summary>行ける仲間。編成中と、もう出ている人は行けない。成果の大きい順。</summary>
        public static List<HeroSave> Free(SaveData s, int place) { return s.heroes.Where(h => !s.party.Contains(h.id) && !Away(s, h.id)).OrderByDescending(h => Rate(s, place, new[] { h.id })).ToList(); }
        public static bool Go(SaveData s, int place, int time, List<string> who, long now)
        {
            if (!Open(s) || s.trips.Count >= Slots(s) || s.trips.Any(t => t.place == place) || who.Count < 1 || who.Count > 3 || who.Distinct().Count() != who.Count || who.Any(id => s.Hero(id) == null || s.party.Contains(id) || Away(s, id))) return false;
            s.trips.Add(new TripSave { place = place, time = time, end = now + Hours[time] * 3600L, who = who.ToList() }); s.tripCount++; return true;
        }
        /// <summary>帰ってきた隊を迎える。まだなら null。</summary>
        public static TripReward Take(SaveData s, TripSave t, long now, Random rng)
        {
            if (!s.trips.Contains(t) || !Back(t, now)) return null; var r = new TripReward { place = Places[t.place], great = rng.NextDouble() < Great(t.place, t.who) }; r.n = (int)(Expect(s, t.place, t.time, t.who) * (r.great ? 1.5f : 1)); s.trips.Remove(t);
            if (t.place == 0) s.coins += r.n; else if (t.place == 1) s.mana += r.n; else if (t.place == 2) s.scales += r.n; else if (t.place == 3) s.lights += r.n; else s.gems += r.n;
            if (t.place == 4 && rng.NextDouble() < share[t.time]) { double x = rng.NextDouble(); r.charm = Charms.Make(s, x < .08 ? 5 : x < .4 ? 4 : 3, rng, rng.Next(3), 1 + rng.Next(6)); if (s.charms.Count < Charms.Max) s.charms.Add(r.charm); else s.coins += r.charmSold = Charms.Price(r.charm); Album.Note(s); }
            foreach (var id in t.who) { var h = s.Hero(id); int lv = Bond.Level(h.bond); h.bond += bond[t.time]; if (Bond.Level(h.bond) > lv) r.bondUps.Add(Db.Hero(id).name + " " + Bond.Level(h.bond)); } return r;
        }
        public static void Repair(SaveData s)
        {
            if (s.trips == null) s.trips = new List<TripSave>(); s.trips.RemoveAll(t => t.who == null || t.place < 0 || t.place >= Places.Length || t.time < 0 || t.time >= Hours.Length); foreach (var t in s.trips) t.who.RemoveAll(id => s.Hero(id) == null || s.party.Contains(id)); s.trips.RemoveAll(t => t.who.Count == 0);
        }
    }

    /// <summary>図鑑。いちど手に入れた装備と、たおした敵をおぼえておく。仲間と竜は、持っていれば載る。</summary>
    public static class Album
    {
        public static readonly string[] Gear = Enumerable.Range(1, Relics.All.Length).Select(i => "relic" + i).Concat(Enumerable.Range(0, 6).SelectMany(w => Enumerable.Range(1, 6).Select(l => "arm" + l + "_" + w))).Concat(Enumerable.Range(1, 6).Select(l => "mail" + l)).Concat(Enumerable.Range(0, 7).Select(k => "amu" + k)).ToArray();
        public static string Key(CharmSave c) { return c.relic > 0 ? "relic" + c.relic : Charms.Art(c, WeaponType.Sword); }
        public static bool Has(SaveData s, string key) { return s.seen.Contains(key); }
        static void Add(SaveData s, string key) { if (!s.seen.Contains(key)) s.seen.Add(key); }
        /// <summary>いま持っている装備を書きとめる。売る前にも呼ぶ。</summary>
        public static void Note(SaveData s) { foreach (var c in s.charms) Add(s, Key(c)); }
        public static void Beat(SaveData s, QuestDef q) { foreach (var id in q.rooms.SelectMany(r => r.waves).SelectMany(w => w)) Add(s, "e_" + id); }
        /// <summary>図鑑がなかった版のセーブは、クリアした話から、たおした敵をうめる。</summary>
        public static void Repair(SaveData s)
        {
            if (s.seen == null) s.seen = new List<string>(); if (!s.seen.Any(k => k.StartsWith("e_"))) { foreach (var q in Db.Quests.Concat(Side.All.SelectMany(d => d.tiers))) if (s.Quest(q.id).clears > 0) Beat(s, q); foreach (var q in Tower.Floors) if (q.floor <= s.tower) Beat(s, q); } Note(s);
        }
        public static int GearCount(SaveData s) { return Gear.Count(k => Has(s, k)); }
        public static int FoeCount(SaveData s) { return Db.Enemies.Count(e => Has(s, "e_" + e.id)); }
    }

    /// <summary>連戦。ボスと休みなく続けて戦い、かかった時間をきそう。自己ベストが残る。</summary>
    public static class Rush
    {
        const string Gate1 = "q4", Gate2 = "q6"; public static readonly string[] RankName = { "中級", "上級", "極級" };
        static readonly string[][] foes = { new[] { "kingmushroom", "treant", "kingbeetle", "kingwisp", "golem" }, new[] { "kingroller", "icedragon", "guardian", "kingmimic", "vald" }, new[] { "golem", "icedragon", "kingroller", "guardian", "kingmimic", "vald", "valganos" } };
        static readonly float[] pow = { 4f, 10f, 14.5f }; static readonly int[] rec = { 30, 50, 50 }, fast = { 150, 210, 270 };
        public static readonly QuestDef[] All = Enumerable.Range(0, 3).Select(i => new QuestDef
        {
            id = "rush" + (i + 1), rush = i + 1, chapter = "ボス連戦", name = RankName[i], place = "連戦の間", enemyElement = new[] { Element.Wind, Element.Water, Element.Dark }[i], theme = new[] { 0, 2, 5 }[i], power = pow[i], hardPower = pow[i], recommended = rec[i], timeLimit = 600, fastTime = fast[i], rest = .25f,
            rooms = foes[i].Select((f, k) => new RoomDef { dy = k == 0 ? 0 : 27, w = 22, h = 22, waves = new[] { new[] { f } } }).ToArray(), gem = new[] { 300, 500, 800 }[i], coin = new[] { 4000, 10000, 18000 }[i], mana = new[] { 4000, 10000, 18000 }[i], exp = new[] { 1000, 2000, 3400 }[i], scale = new[] { 6, 14, 24 }[i], light = new[] { 6, 14, 24 }[i]
        }).ToArray();
        public static bool Open(SaveData s, int rank = 1) { return s.Quest(rank == 1 ? Gate1 : Gate2).stars > 0; }
        public static string GateName(int rank) { return Db.Quest(rank == 1 ? Gate1 : Gate2).chapter; }
        public static string Clock(float t) { return (int)t / 60 + "分" + ((int)t % 60).ToString("00") + "秒"; }
    }
}
