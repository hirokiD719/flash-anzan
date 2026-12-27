using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    /// <summary>護符の効果。並びはセーブに残るので、足すときは後ろへ。</summary>
    public enum CharmKind { Attack, Hp, Skill, Crit, Gain, Break, Defense }

    /// <summary>手に入れた護符。kind と value の先頭が主な効果、残りがおまけの効果（%）。</summary>
    [Serializable] public class CharmSave { public int uid, rarity; public int[] kind, value; }

    /// <summary>クエストで落ちる装備。効果の種類と強さは、落ちるたびに変わる。1人に1つ。</summary>
    public static class Charms
    {
        public const int Max = 100;
        static readonly string[] names = { "獅子の護符", "大樹の護符", "星読みの護符", "鷹の目の護符", "泉の護符", "砕岩の護符", "守人の護符" }, effects = { "攻撃", "HP", "スキル威力", "会心率", "スキルゲージ", "ブレイク力", "被ダメージ" };
        // ★3・★4・★5 の、主な効果の下限と上限
        static readonly int[][] range = { new[] { 5, 8, 8, 13, 13, 20 }, new[] { 6, 10, 10, 16, 16, 25 }, new[] { 6, 10, 10, 16, 16, 25 }, new[] { 3, 5, 5, 8, 8, 12 }, new[] { 5, 9, 9, 15, 15, 24 }, new[] { 8, 13, 13, 21, 21, 32 }, new[] { 3, 5, 5, 8, 8, 12 } };

        public static string Name(CharmSave c) { return names[c.kind[0]]; }
        public static string Effect(CharmSave c, int i) { return effects[c.kind[i]] + (c.kind[i] == (int)CharmKind.Defense ? " -" : " +") + c.value[i] + "%"; }
        public static string Effects(CharmSave c) { return string.Join("　", Enumerable.Range(0, c.kind.Length).Select(i => Effect(c, i)).ToArray()); }
        public static float Sum(CharmSave c, CharmKind k) { float v = 0; if (c != null) for (int i = 0; i < c.kind.Length; i++) if (c.kind[i] == (int)k) v += c.value[i] * .01f; return v; }
        public static int Price(CharmSave c) { return new[] { 300, 900, 2500 }[c.rarity - 3]; }
        /// <summary>上限いっぱいなら最大値の何割か。並べかえと「良品」の目安に使う。</summary>
        public static float Quality(CharmSave c) { int r = (c.rarity - 3) * 2; var g = range[c.kind[0]]; return (c.value[0] - g[r]) / (float)(g[r + 1] - g[r]); }

        public static CharmSave Make(SaveData s, int rarity, Random rng)
        {
            var kinds = Enumerable.Range(0, names.Length).OrderBy(_ => rng.Next()).Take(rarity - 2).ToArray(); int r = (rarity - 3) * 2;
            return new CharmSave { uid = ++s.charmNo, rarity = rarity, kind = kinds, value = kinds.Select((k, i) => i == 0 ? rng.Next(range[k][r], range[k][r + 1] + 1) : Math.Max(2, rng.Next(range[k][r], range[k][r + 1] + 1) / 2)).ToArray() };
        }
        /// <summary>クリアしたときの落とし物。落ちなければ null。推奨レベルが高いほど良いものが出る。</summary>
        public static CharmSave Drop(SaveData s, QuestDef q, bool hard, Random rng)
        {
            if (rng == null || !Side.Open(s)) return null; int lv = hard ? q.hardRecommended : q.recommended;
            float chance = q.floor > 0 ? (q.floor % 5 == 0 ? 1 : .4f) : q.side != null ? .5f : hard ? .6f : .35f; if (rng.NextDouble() >= chance) return null;
            float r5 = lv >= 44 ? .16f : lv >= 30 ? .08f : lv >= 15 ? .03f : 0, r4 = lv >= 30 ? .42f : lv >= 15 ? .28f : .12f; if (q.floor > 0 && q.floor % 5 == 0) { r5 += .2f; r4 += .3f; }
            double x = rng.NextDouble(); return Make(s, x < r5 ? 5 : x < r5 + r4 ? 4 : 3, rng);
        }
        public static CharmSave Of(SaveData s, int uid) { return uid == 0 ? null : s.charms.FirstOrDefault(c => c.uid == uid); }
        public static HeroSave Owner(SaveData s, CharmSave c) { return s.heroes.FirstOrDefault(h => h.charm == c.uid); }
        /// <summary>つける。ほかの人がつけていたら入れかえる。同じものなら外す。</summary>
        public static void Equip(SaveData s, HeroSave h, CharmSave c) { if (h.charm == c.uid) { h.charm = 0; return; } var o = Owner(s, c); if (o != null) o.charm = h.charm; h.charm = c.uid; }
        /// <summary>売る。つけている護符は売れない。</summary>
        public static int Sell(SaveData s, IEnumerable<CharmSave> list) { int sum = 0; foreach (var c in list.Where(c => Owner(s, c) == null).ToList()) { sum += Price(c); s.charms.Remove(c); } s.coins += sum; return sum; }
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
        static readonly string[][] news = { new[] { "gift-charm", "護符とキャラストーリーの追加記念", "gem", "300" } };
        public static void Send(SaveData s, string title, string icon, int n) { s.presents.Add(new PresentSave { title = title, icon = icon, n = n }); }
        public static void News(SaveData s) { if (s.Quest("q1").clears == 0) return; foreach (var g in news) if (!s.claimed.Contains(g[0])) { s.claimed.Add(g[0]); Send(s, g[1], g[2], int.Parse(g[3])); } }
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
