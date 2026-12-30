using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    /// <summary>護符の効果。並びはセーブに残るので、足すときは後ろへ。</summary>
    public enum CharmKind { Attack, Hp, Skill, Crit, Gain, Break, Defense }

    /// <summary>手に入れた装備。kind と value の先頭が主な効果、残りがおまけの効果（%）。slot は 0=護符 1=武具 2=防具、plus は強化の段、land は見つけた地方（1〜6、0 は昔の護符と竜装）、relic は竜装の番号（0 はふつうの装備）、rank は重なりの段、weapon は武器の種類（WeaponType + 1。0 は決まっていない昔の物で、読みこむときに決める）。</summary>
    [Serializable] public class CharmSave { public int uid, rarity, slot, plus, land, relic, rank, weapon; public bool keep; public int[] kind, value; }

    /// <summary>1人がつけている装備を合わせた効果。</summary>
    public class Gear
    {
        public static readonly Gear None = new Gear(new CharmSave[0]); readonly float[] v = new float[7];
        /// <summary>そろえた地方と個数（2個以上のときだけ）。</summary>
        public readonly int land, same;
        /// <summary>つけている竜装の番号（なければ 0）と、専用の技の強さ。</summary>
        public readonly int relic; public readonly float relicPower;
        public Gear(IEnumerable<CharmSave> list)
        {
            var on = list.Where(c => c != null).ToArray(); foreach (var c in on) for (int i = 0; i < c.kind.Length; i++) v[c.kind[i]] += Charms.Value(c, i) * .01f;
            foreach (var c in on) if (Relics.Of(c) != null) { relic = c.relic; relicPower = Relics.Of(c).power * Relics.Rate(c.rank); }
            var g = on.Where(c => c.land > 0).GroupBy(c => c.land).OrderByDescending(x => x.Count()).FirstOrDefault(); if (g != null && g.Count() > 1) { land = g.Key; same = g.Count(); v[(int)Charms.SetKind[land]] += Charms.SetValue(land, same) * .01f; }
        }
        public float Sum(CharmKind k) { return v[(int)k]; }
    }

    /// <summary>クエストで落ちる装備。効果の種類と強さは、落ちるたびに変わる。護符・武具・防具を1つずつ、1人に3つまで。</summary>
    public static class Charms
    {
        public const int Max = 200, MaxPlus = 10;
        public static readonly string[] SlotName = { "護符", "武器", "防具" }, SlotIcon = { "charm", "weapon0", "shield" };
        static readonly string[] names = { "獅子の護符", "大樹の護符", "星読みの護符", "鷹の目の護符", "泉の護符", "砕岩の護符", "守人の護符" }, effects = { "攻撃", "HP", "スキル威力", "会心率", "スキルゲージ", "ブレイク力", "被ダメージ" };
        static readonly string[] prefix = { "", "森守り", "炎鉱", "霜夜", "白亜", "黒城", "天翼" };
        public static readonly string[] LandName = { "", "ささやきの森", "ドルガ坑道", "ネーヴェ", "セラフィン", "廃城グラウ", "天空" };
        // 同じ地方の装備を2つ・3つそろえたときの効果
        public static readonly CharmKind[] SetKind = { CharmKind.Attack, CharmKind.Hp, CharmKind.Attack, CharmKind.Defense, CharmKind.Skill, CharmKind.Crit, CharmKind.Break }; static readonly int[][] setValue = { null, new[] { 8, 20 }, new[] { 6, 15 }, new[] { 4, 10 }, new[] { 8, 20 }, new[] { 5, 12 }, new[] { 12, 30 } };
        public static string EffectName(CharmKind k) { return effects[(int)k]; }
        public static int SetValue(int land, int same) { return same < 2 ? 0 : setValue[land][Math.Min(same, 3) - 2]; }
        public static string SetText(int land, int same) { return prefix[land] + "そろえ（" + same + "）　" + effects[(int)SetKind[land]] + (SetKind[land] == CharmKind.Defense ? " -" : " +") + SetValue(land, same) + "%"; }
        // ★3・★4・★5 の、主な効果の下限と上限
        static readonly int[][] range = { new[] { 5, 8, 8, 13, 13, 20 }, new[] { 6, 10, 10, 16, 16, 25 }, new[] { 6, 10, 10, 16, 16, 25 }, new[] { 3, 5, 5, 8, 8, 12 }, new[] { 5, 9, 9, 15, 15, 24 }, new[] { 8, 13, 13, 21, 21, 32 }, new[] { 3, 5, 5, 8, 8, 12 } };
        // 主な効果に出る種類。武具は攻め、防具は守り
        static readonly int[][] mains = { new[] { 0, 1, 2, 3, 4, 5, 6 }, new[] { 0, 0, 2, 3, 5 }, new[] { 1, 1, 4, 6 } };

        /// <summary>武器の種類。武器でなければ null。</summary>
        public static WeaponType? TypeOf(CharmSave c) { return c.relic > 0 ? Relics.Of(c).type : c.slot == 1 && c.weapon > 0 ? (WeaponType)(c.weapon - 1) : (WeaponType?)null; }
        /// <summary>種類の決まっていない昔の武器に、種類をつける。つけている人がいればその人の武器、いなければ仲間のだれかが使える武器。</summary>
        public static void Sort(SaveData s) { foreach (var c in s.charms) if (c.slot == 1 && c.relic == 0 && (c.weapon < 1 || c.weapon > 6)) { var o = Owner(s, c) ?? s.heroes[c.uid % s.heroes.Count]; c.weapon = (int)Db.Hero(o.id).weapon + 1; } }
        /// <summary>同じ地方の装備を2つ・3つつけたときの効果を、1行で。</summary>
        public static string SetLine(int land) { string m = SetKind[land] == CharmKind.Defense ? " -" : " +"; return "2つで " + effects[(int)SetKind[land]] + m + SetValue(land, 2) + "%、3つで" + m + SetValue(land, 3) + "%"; }
        /// <summary>護符の名前と、上がるもの。</summary>
        public static string KindName(int k) { return names[k]; }
        public static string KindText(int k) { return effects[k]; }
        /// <summary>絵の名前。武具は地方と使う人の武器、防具は地方、護符は効果で変わる。</summary>
        public static string Art(CharmSave c, WeaponType w) { return c.slot == 0 ? "amu" + c.kind[0] : c.slot == 1 ? "arm" + Math.Max(1, c.land) + "_" + (int)(TypeOf(c) ?? w) : "mail" + Math.Max(1, c.land); }
        public static string Name(CharmSave c) { return (c.relic > 0 ? Relics.Of(c).name : c.slot == 0 ? names[c.kind[0]] : prefix[c.land] + "の" + (TypeOf(c) != null ? Db.Weapons[TypeOf(c).Value].name : SlotName[c.slot])) + (c.plus > 0 ? " +" + c.plus : ""); }
        /// <summary>強化をふくめた、いまの効果（%）。1段ごとに、もとの1割ずつ増える。</summary>
        public static int Value(CharmSave c, int i) { return (int)Math.Round(c.value[i] * (1 + c.plus * .1)); }
        public static string Effect(CharmSave c, int i) { return effects[c.kind[i]] + (c.kind[i] == (int)CharmKind.Defense ? " -" : " +") + Value(c, i) + "%"; }
        public static string Effects(CharmSave c) { return string.Join("　", Enumerable.Range(0, c.kind.Length).Select(i => Effect(c, i)).ToArray()); }
        /// <summary>つぎの段へ強化するコイン。上限なら 0。</summary>
        public static int PlusCost(CharmSave c) { return c.plus >= MaxPlus ? 0 : (c.plus + 1) * 400 * (c.rarity - 2); }
        public static bool PlusUp(SaveData s, CharmSave c) { int n = PlusCost(c); if (n == 0 || s.coins < n) return false; s.coins -= n; c.plus++; s.dayGrow++; return true; }
        /// <summary>売り値。強化に使ったコインも、半分もどる。</summary>
        public static int Price(CharmSave c) { return new[] { 300, 900, 2500 }[c.rarity - 3] + c.plus * (c.plus + 1) * 100 * (c.rarity - 2); }
        /// <summary>上限いっぱいなら最大値の何割か。並べかえと「良品」の目安に使う。</summary>
        public static float Quality(CharmSave c) { if (c.relic > 0) return 1; int r = (c.rarity - 3) * 2; var g = range[c.kind[0]]; return (c.value[0] - g[r]) / (float)(g[r + 1] - g[r]); }
        /// <summary>だれがつけるかを考えない、装備そのものの強さ。並べかえに使う。</summary>
        public static float Power(CharmSave c) { float v = c.relic > 0 ? 24 + c.rank * 6 : 0; for (int i = 0; i < c.kind.Length; i++) v += Value(c, i) * worth[c.kind[i]]; return v; }
        public static readonly string[] SortName = { "種類ごと", "強い順", "レア度順", "強化した順", "新しい順" };
        /// <summary>装備を並べかえる。0は、特別な武器・レア度・強化の段の順。</summary>
        public static List<CharmSave> Sort(IEnumerable<CharmSave> list, int by)
        {
            var q = by == 1 ? list.OrderByDescending(Power) : by == 2 ? list.OrderByDescending(c => c.rarity).ThenByDescending(c => c.relic > 0) : by == 3 ? list.OrderByDescending(c => c.plus) : by == 4 ? list.OrderByDescending(c => c.uid) : list.OrderByDescending(c => c.relic > 0);
            return q.ThenByDescending(c => c.rarity).ThenByDescending(c => c.plus).ThenByDescending(Power).ToList();
        }
        // その人に合うかの目安。剣や斧などの前に立つ人は守りも、杖の人はスキルを重く見る
        static readonly float[] worth = { 1.25f, .9f, .75f, 1.5f, .55f, .3f, 1.5f };
        public static float Score(CharmSave c, HeroDef d) { if (!Fits(c, d)) return -1; float v = c.relic > 0 ? 24 + c.rank * 6 : 0; for (int i = 0; i < c.kind.Length; i++) v += Value(c, i) * worth[c.kind[i]] * (d.weapon == WeaponType.Staff ? (c.kind[i] == 2 || c.kind[i] == 4 ? 1.5f : 1) : 1); return v; }

        public static CharmSave Make(SaveData s, int rarity, Random rng, int slot = 0, int land = 0)
        {
            int r = (rarity - 3) * 2, first = mains[slot][rng.Next(mains[slot].Length)]; var kinds = new[] { first }.Concat(Enumerable.Range(0, 7).Where(k => k != first).OrderBy(x => rng.Next())).Take(rarity - 2).ToArray();
            int weapon = slot == 1 ? (int)Db.Hero(s.heroes[rng.Next(s.heroes.Count)].id).weapon + 1 : 0; // 武器は、いる仲間のだれかが使える種類で出る
            return new CharmSave { uid = ++s.charmNo, rarity = rarity, weapon = weapon, slot = slot, land = land, kind = kinds, value = kinds.Select((k, i) => i == 0 ? rng.Next(range[k][r], range[k][r + 1] + 1) : Math.Max(2, rng.Next(range[k][r], range[k][r + 1] + 1) / 2)).ToArray() };
        }
        /// <summary>図鑑の名前（arm地方_武器、mail地方、amu効果）どおりの、★5の装備。</summary>
        public static CharmSave Of(SaveData s, string key, Random rng)
        {
            int slot = key.StartsWith("arm") ? 1 : key.StartsWith("mail") ? 2 : 0, no = key[slot == 2 ? 4 : 3] - '0'; CharmSave c; do { c = Make(s, 5, rng, slot, slot == 0 ? 1 + rng.Next(6) : no); s.charmNo--; } while (slot == 0 && c.kind[0] != no);
            s.charmNo++; if (slot == 1) c.weapon = key[5] - '0' + 1; return c;
        }
        /// <summary>宝箱の魔物が出るクエストでは、必ず落ちる。</summary>
        public static bool Sure(QuestDef q) { return q.hunt > 0 || q.rush > 0 || q.floor > 0 && q.floor % 5 == 0 || q.rooms.Any(r => r.waves.Any(w => w.Any(e => e.EndsWith("mimic")))); }
        /// <summary>クリアしたときの落とし物。落ちなければ null。推奨レベルが高いほど良いものが出る。</summary>
        public static CharmSave Drop(SaveData s, QuestDef q, bool hard, Random rng)
        {
            if (rng == null || !Side.Open(s)) return null; int lv = hard ? q.hardRecommended : q.recommended;
            float chance = Sure(q) ? 1 : q.floor > 0 ? .5f : q.side != null ? .65f : hard ? .75f : .5f; if (rng.NextDouble() >= chance) return null;
            float r5 = lv >= 44 ? .16f : lv >= 30 ? .08f : lv >= 15 ? .03f : 0, r4 = lv >= 30 ? .42f : lv >= 15 ? .28f : .12f; if (q.floor > 0 && q.floor % 5 == 0) { r5 += .2f; r4 += .3f; } if (q.floor > Tower.Top) r5 += Math.Min(.3f, (q.floor - Tower.Top) * .005f); if (q.hunt > 0) { r5 = new[] { .15f, .35f, .65f }[q.hunt - 1]; r4 = 1 - r5; }
            double x = rng.NextDouble(); return Make(s, x < r5 ? 5 : x < r5 + r4 ? 4 : 3, rng, rng.Next(3), (q.theme == 6 || q.theme == 8 ? 2 : q.theme == 7 ? 4 : q.theme == 9 || q.theme == 11 ? 5 : q.theme == 10 ? 3 : q.theme) + 1);
        }
        /// <summary>つけられる人か。武器は、その種類を使う人だけ。</summary>
        public static bool Fits(CharmSave c, HeroDef d) { var t = TypeOf(c); return t == null || t == d.weapon; }
        public static CharmSave Of(SaveData s, int uid) { return uid == 0 ? null : s.charms.FirstOrDefault(c => c.uid == uid); }
        /// <summary>その場所につけている装備の番号。</summary>
        public static int On(HeroSave h, int slot) { return slot == 0 ? h.charm : slot == 1 ? h.arms : h.mail; }
        static void Put(HeroSave h, int slot, int uid) { if (slot == 0) h.charm = uid; else if (slot == 1) h.arms = uid; else h.mail = uid; }
        public static Gear GearOf(SaveData s, HeroSave h) { return new Gear(new[] { Of(s, h.charm), Of(s, h.arms), Of(s, h.mail) }); }
        public static HeroSave Owner(SaveData s, CharmSave c) { return s.heroes.FirstOrDefault(h => On(h, c.slot) == c.uid); }
        /// <summary>つける。ほかの人がつけていたら入れかえる。同じものなら外す。</summary>
        public static void Equip(SaveData s, HeroSave h, CharmSave c) { if (!Fits(c, Db.Hero(h.id))) return; int now = On(h, c.slot); if (now == c.uid) { Put(h, c.slot, 0); return; } var o = Owner(s, c); var back = Of(s, now); if (o != null) Put(o, c.slot, back != null && Fits(back, Db.Hero(o.id)) ? now : 0); Put(h, c.slot, c.uid); }
        /// <summary>だれもつけていない物と今の物から、いちばん合う組をつける。同じ地方でそろえた効果も数える。変わったら true。</summary>
        public static bool Best(SaveData s, HeroSave h)
        {
            var d = Db.Hero(h.id); var pick = Enumerable.Range(0, 3).Select(k => s.charms.Where(c => c.slot == k && Fits(c, d) && (Owner(s, c) ?? h) == h).OrderByDescending(c => Score(c, d)).ToArray()).ToArray(); CharmSave[] best = null; float top = -1;
            for (int land = 0; land <= 6; land++)
            {
                var set = pick.Select(l => (land > 0 ? l.FirstOrDefault(c => c.land == land) : null) ?? l.FirstOrDefault()).ToArray(); int n = set.Where(c => c != null && c.land > 0).GroupBy(c => c.land).Select(g => g.Count()).DefaultIfEmpty(0).Max(), at = n < 2 ? 0 : set.Where(c => c != null && c.land > 0).GroupBy(c => c.land).OrderByDescending(g => g.Count()).First().Key;
                float v = set.Where(c => c != null).Sum(c => Score(c, d)) + (n < 2 ? 0 : SetValue(at, n) * worth[(int)SetKind[at]]); if (v > top) { top = v; best = set; }
            }
            bool change = false; for (int k = 0; k < 3; k++) { int uid = best[k] == null ? 0 : best[k].uid; if (On(h, k) != uid) { Put(h, k, uid); change = true; } } return change;
        }
        /// <summary>売る。つけている装備と竜装は売れない。</summary>
        public static int Sell(SaveData s, IEnumerable<CharmSave> list) { Album.Note(s); int sum = 0; foreach (var c in list.Where(c => Owner(s, c) == null && c.relic == 0 && !c.keep).ToList()) { sum += Price(c); s.charms.Remove(c); } s.coins += sum; return sum; }
    }

    /// <summary>親密度。いっしょに勝つと上がり、キャラストーリーが開く。1段ごとに少し強くなる。</summary>
    public static class Bond
    {
        static readonly int[] need = { 0, 30, 90, 180, 300, 450 }, gate = { 2, 4, 6 };
        public const int Win = 10, Leader = 5, StoryGems = 50, MaxLevel = 6;
        public static int Level(int point) { int l = 1; while (l < MaxLevel && point >= need[l]) l++; return l; }
        /// <summary>つぎの段までの進みぐあい（0〜1）と、のこり。</summary>
        public static float Ratio(int point) { int l = Level(point); return l >= MaxLevel ? 1 : (point - need[l - 1]) / (float)(need[l] - need[l - 1]); }
        public static int Left(int point) { int l = Level(point); return l >= MaxLevel ? 0 : need[l] - point; }
        public static int GateLevel(int story) { return gate[story]; }
        public static bool CanRead(HeroSave h, int story) { return Level(h.bond) >= gate[story]; }
        public static bool HasRead(HeroSave h, int story) { return (h.read & 1 << story) != 0; }
        public static bool Fresh(HeroSave h) { for (int i = 0; i < 3; i++) if (CanRead(h, i) && !HasRead(h, i)) return true; return false; }
        /// <summary>読みおえた。はじめてなら石をもらう。</summary>
        public static int Read(SaveData s, HeroSave h, int story) { if (!CanRead(h, story) || HasRead(h, story)) return 0; h.read |= 1 << story; s.gems += StoryGems; return StoryGems; }
    }

    /// <summary>プレゼント箱の中身。</summary>
    [Serializable] public class PresentSave { public string title, icon; public int n; }

    /// <summary>プレゼント箱。ログインボーナスや、全員へのおくりものが届く。期限はない。</summary>
    public static class Presents
    {
        // 全員へのおくりもの（1人1回）。更新のときに、ここへ足す
        static readonly string[][] news = { new[] { "gift-charm", "護符とキャラストーリーの追加記念", "gem", "300" }, new[] { "gift-story30", "物語30話と装備の追加記念", "gem", "500" }, new[] { "gift-relic", "武器の召喚の追加記念", "gem", "1500" }, new[] { "gift-heroes3", "新しい仲間3人の追加記念", "gem", "1500" } };
        public static void Send(SaveData s, string title, string icon, int n) { s.presents.Add(new PresentSave { title = title, icon = icon, n = n }); }
        public static void News(SaveData s) { if (s.Quest("q1").clears == 0) return; foreach (var g in news) if (!s.claimed.Contains(g[0])) { s.claimed.Add(g[0]); Send(s, g[1], g[2], int.Parse(g[3])); } }
        /// <summary>贈り物コード。本物かどうかは、呼ぶ前に確かめておく（ブラウザ版の main.js の askGift）。同じコードは1つのセーブで1回だけ。</summary>
        public static bool Code(SaveData s, string id, int gems) { if (string.IsNullOrEmpty(id) || gems <= 0 || s.claimed.Contains("code-" + id)) return false; s.claimed.Add("code-" + id); Send(s, "特別なおくりもの", "gem", gems); return true; }
        /// <summary>名前が all で始まるコードは、全部がそろうコード。</summary>
        public static bool IsAll(string id) { return id != null && id.StartsWith("all"); }
        /// <summary>全部がそろうコード。仲間、竜、武器の召喚の★5、図鑑の装備で、まだ無い物を足す。石と素材は1つのコードで1回だけ。もう一度使うと、あとから増えた物だけがとどく。足した数を返す。</summary>
        public static int All(SaveData s, string id, int gems, Random rng)
        {
            int n = 0; foreach (var h in Db.Heroes) if (s.Join(h.id)) n++; foreach (var d in Db.Dragons) if (s.Contract(d.id, null)) n++;
            foreach (var d in Relics.All) { var c = Relics.Have(s, d.no); if (c == null) { c = Relics.Make(s, d); s.charms.Add(c); n++; } c.rank = Relics.MaxRank; }
            Album.Note(s); foreach (var key in Album.Gear) if (!Album.Has(s, key) && s.charms.Count < Charms.Max) { s.charms.Add(Charms.Of(s, key, rng)); n++; }
            Album.Note(s); if (gems <= 0 || s.claimed.Contains("code-" + id + "-all")) return n;
            s.claimed.Add("code-" + id + "-all"); s.gems += gems; s.coins += 3000000; s.mana += 1500000; s.scales += 1500; s.lights += 6000; return n + 1;
        }
        public static void Open(SaveData s, PresentSave p)
        {
            if (!s.presents.Remove(p)) return;
            switch (p.icon) { case "gem": s.gems += p.n; break; case "coin": s.coins += p.n; break; case "mana": s.mana += p.n; break; case "scale": s.scales += p.n; break; case "light": s.lights += p.n; break; }
        }
        public static int OpenAll(SaveData s) { int n = s.presents.Count; foreach (var p in s.presents.ToList()) Open(s, p); return n; }
    }

    /// <summary>ログインボーナス。7日で1周する。休んでも、つぎに来た日に続きから受けとれる。</summary>
    public static class Login
    {
        public class Gift { public string icon; public int n; }
        static Gift G(string icon, int n) { return new Gift { icon = icon, n = n }; }
        public static readonly Gift[] Week = { G("gem", 100), G("coin", 3000), G("mana", 3000), G("gem", 150), G("scale", 8), G("light", 8), G("gem", 500) };
        public static bool Ready(SaveData s) { return s.day != 0 && s.loginDay != s.day && s.Quest("q1").clears > 0; }
        /// <summary>今日が何日目か（0〜6）。</summary>
        public static int Index(SaveData s) { return s.loginCount % Week.Length; }
        public static Gift Take(SaveData s) { if (!Ready(s)) return null; var g = Week[Index(s)]; Presents.Send(s, "ログインボーナス " + (Index(s) + 1) + "日目", g.icon, g.n); s.loginDay = s.day; s.loginCount++; return g; }
    }
}
