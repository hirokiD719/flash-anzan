using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    /// <summary>期間限定のイベント1回分。from は 2024年1月1日から数えた日数（SaveData.day と同じ）。</summary>
    public class FestivalDef
    {
        public string id, name; public int from, days = Festival.Span; public string[] heroes;
        public bool On(int day) { return day >= from && day < from + days; }
        public int DaysLeft(int day) { return from + days - day; }
    }

    /// <summary>2週間ごとのイベント。限定の仲間（HeroDef.fes）は、開いている間のイベント召喚だけで出る。一度仲間になれば、終わったあともずっと使える。</summary>
    public static class Festival
    {
        public const int Span = 14;
        // 新しいイベントは、ここへ足す。期間は重ねない
        public static FestivalDef[] All = { new FestivalDef { id = "newyear27", name = "謹賀新年", from = 1096, heroes = new string[0] } };

        /// <summary>いま開いているイベント。なければ null。</summary>
        public static FestivalDef Now(int day) { return All.FirstOrDefault(f => f.On(day)); }

        /// <summary>イベント召喚。確率・石・★5までの回数は、ふつうの召喚と同じ。
        /// ★5・★4が出たとき、半分は限定の仲間になる。★5で限定が出なければ、つぎの★5は必ず限定。まだいない人が先。</summary>
        public static List<SummonResult> Draw(SaveData s, int count, Random rng)
        {
            var f = Now(s.day); if (f == null) return null;
            return Summon.Draw(s, count, rng, rarity =>
            {
                var pick = f.heroes.Select(Db.Hero).Where(h => h.rarity == rarity).ToArray(); if (pick.Length == 0) return null;
                bool hit = rarity == 5 && s.fesSure || rng.NextDouble() < .5; if (rarity == 5) s.fesSure = !hit; if (!hit) return null;
                var fresh = pick.Where(h => s.Hero(h.id) == null).ToArray(); if (fresh.Length > 0) pick = fresh;
                return pick[rng.Next(pick.Length)];
            });
        }
    }
}
