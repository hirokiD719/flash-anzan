using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    /// <summary>竜装。武器の召喚だけで出る★5の武器。その武器を使う仲間だけが、武具の場所につけられる。</summary>
    public class RelicDef
    {
        public int no; public WeaponType type; public string name, skill, text, lore; public int[] kind, value; /// <summary>専用の技の強さ（重なりなしのとき）。</summary>
        public float power;
        /// <summary>重なりの段を入れた説明。{0} に強さ（%）が入る。</summary>
        public string Text(int rank) { return string.Format(text, (int)Math.Round(power * Relics.Rate(rank) * 100)); }
    }

    public static class Relics
    {
        public const int MaxRank = 4;
        /// <summary>重なり1つごとに、専用の技が25%ずつ強くなる。</summary>
        public static float Rate(int rank) { return 1 + rank * .25f; }
        // 並びはセーブに残るので、足すときは後ろへ
        public static readonly RelicDef[] All =
        {
            new RelicDef { no = 1, type = WeaponType.Sword, name = "暁炎剣アウロラ", skill = "暁の斬撃", power = 4.2f, text = "ため攻撃のとき、炎の斬撃が飛ぶ。\n攻撃の{0}%のダメージで、敵をつらぬき、やけどにする。", lore = "夜明けの火を打ちこんで鍛えた剣。", kind = new[] { 0, 2, 3 }, value = new[] { 28, 12, 6 } },
            new RelicDef { no = 2, type = WeaponType.Axe, name = "地鳴りの斧グランドル", skill = "大地の怒り", power = 4.8f, text = "ため攻撃のとき、まわりに地割れが起きる。\n攻撃の{0}%のダメージで、ブレイクさせやすい。", lore = "ひとふりで山が目をさますという。", kind = new[] { 0, 5, 1 }, value = new[] { 30, 16, 12 } },
            new RelicDef { no = 3, type = WeaponType.Dagger, name = "宵闇の双牙", skill = "影の追撃", power = .6f, text = "会心が出ると、影がもう一度切りつける。\n追撃は、攻撃の{0}%のダメージ。", lore = "二本は、同じ影から生まれた。", kind = new[] { 0, 3, 5 }, value = new[] { 22, 10, 14 } },
            new RelicDef { no = 4, type = WeaponType.Lance, name = "白翼槍ルミエラ", skill = "光の守り", power = .08f, text = "スキルを使うと、味方みんなを光の盾が包む。\n盾は、それぞれのHPの{0}%まで防ぐ。", lore = "守ると決めた者の手で、羽が開く。", kind = new[] { 0, 2, 1 }, value = new[] { 28, 14, 14 } },
            new RelicDef { no = 5, type = WeaponType.Bow, name = "翠嵐の弓ハヤテ", skill = "嵐の三矢", power = .2f, text = "ふつうの攻撃3回ごとに、風の矢を3本放つ。\n1本につき攻撃の{0}%のダメージで、敵をつらぬく。", lore = "弦を引くと、森じゅうの風が集まる。", kind = new[] { 0, 3, 4 }, value = new[] { 24, 6, 12 } },
            new RelicDef { no = 6, type = WeaponType.Staff, name = "星詠みの杖ステラ", skill = "星の導き", power = .1f, text = "スキルを使うと、8秒のあいだ、\n味方みんなの攻撃が{0}%上がる。", lore = "先の星は、持ち主の願いを覚えている。", kind = new[] { 2, 0, 4 }, value = new[] { 28, 14, 14 } },
        };
        public static RelicDef Of(int no) { return no < 1 || no > All.Length ? null : All[no - 1]; }
        public static RelicDef Of(CharmSave c) { return c == null ? null : Of(c.relic); }
        public static CharmSave Have(SaveData s, int no) { return s.charms.FirstOrDefault(c => c.relic == no); }
        public static CharmSave Make(SaveData s, RelicDef d) { return new CharmSave { uid = ++s.charmNo, relic = d.no, rarity = 5, slot = 1, kind = d.kind.ToArray(), value = d.value.ToArray() }; }
    }

    /// <summary>武器の召喚で出た物。relic が null なら、ふつうの武具。</summary>
    public class ForgeResult { public CharmSave charm; public RelicDef relic; public bool isNew; public int coin; public int Rarity { get { return charm.rarity; } } }

    /// <summary>武器の召喚。仲間の召喚とは、確率も回数も別に数える。石はゲーム内で手に入るものだけ。</summary>
    public static class WeaponSummon
    {
        public const int SingleCost = 150, TenCost = 1500, Sure = 40; public const float Rate5 = .05f, Rate4 = .40f; const int FullCoin = 8000;
        /// <summary>あと何回で★5が必ず出るか。</summary>
        public static int Left(SaveData s) { return Math.Max(1, Sure - s.forgePity); }
        public static List<ForgeResult> Draw(SaveData s, int count, Random rng)
        {
            int cost = count >= 10 ? TenCost : SingleCost * count; if (s.gems < cost) return null; s.gems -= cost; var list = new List<ForgeResult>();
            for (int i = 0; i < count; i++)
            {
                bool sure = Left(s) <= 1; double r = rng.NextDouble(); s.forges++; int rarity = sure || r < Rate5 ? 5 : r < Rate5 + Rate4 ? 4 : 3;
                if (count >= 10 && i == count - 1 && rarity == 3 && list.All(x => x.Rarity == 3)) rarity = 4;
                if (rarity == 5) s.forgePity = 0; else s.forgePity++;
                list.Add(rarity == 5 ? Give(s, sure, rng) : Plain(s, rarity, rng));
            }
            return list;
        }
        static ForgeResult Give(SaveData s, bool sure, Random rng)
        {
            // 必ず出る回では、まだ持っていない物からえらぶ
            var pool = Relics.All; if (sure) { var left = pool.Where(d => Relics.Have(s, d.no) == null).ToArray(); if (left.Length > 0) pool = left; }
            var def = pool[rng.Next(pool.Length)]; var have = Relics.Have(s, def.no); var res = new ForgeResult { relic = def };
            if (have == null) { have = Relics.Make(s, def); s.charms.Add(have); res.isNew = true; } else if (have.rank < Relics.MaxRank) have.rank++; else s.coins += res.coin = FullCoin;
            res.charm = have; return res;
        }
        static ForgeResult Plain(SaveData s, int rarity, Random rng)
        {
            var c = Charms.Make(s, rarity, rng, 1, rng.Next(1, 7)); var res = new ForgeResult { charm = c }; if (s.charms.Count < Charms.Max) s.charms.Add(c); else s.coins += res.coin = Charms.Price(c); return res;
        }
    }
}
