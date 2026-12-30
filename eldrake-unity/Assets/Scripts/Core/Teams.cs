using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    [Serializable] public class TeamSave { public List<string> who = new List<string>(); }

    /// <summary>登録できるパーティ。物語を進めると、1つから5つまで増える。いま使っているパーティの中身は SaveData.party が正。竜と装備はキャラについているので、どのパーティでも同じ。</summary>
    public static class Teams
    {
        public const int Max = 5;
        /// <summary>この章のボスをたおすと、その枠がひらく。</summary>
        static readonly string[] Gate = { null, "q2", "q3", "q4", "q6" };
        public static bool Open(SaveData s, int i) { return i >= 0 && i < Max && (Gate[i] == null || s.Quest(Gate[i]).stars > 0); }
        public static string Need(int i) { return Db.Quest(Gate[i]).chapter + "をクリアすると、解放されます"; }
        public static List<string> Of(SaveData s, int i) { return i == s.team ? s.party : i < s.teams.Count ? s.teams[i].who : new List<string>(); }
        /// <summary>登録したメンバーのうち、探索に出ていて使えない人。</summary>
        public static string Away(SaveData s, int i) { return i == s.team ? null : Of(s, i).FirstOrDefault(id => Trips.Away(s, id)); }
        /// <summary>切りかえる。まだ登録のない枠は、いまのパーティを写して始める。</summary>
        public static bool Use(SaveData s, int i)
        {
            if (i == s.team || !Open(s, i) || Away(s, i) != null) return false; while (s.teams.Count < Max) s.teams.Add(new TeamSave());
            s.teams[s.team].who = s.party.ToList(); if (s.teams[i].who.Count == 0) s.teams[i].who = s.party.ToList(); s.party = s.teams[i].who.ToList(); s.team = i; return true;
        }
        /// <summary>登録のあるつぎの枠（step は 1 か -1）。ほかになければ、いまの枠。</summary>
        public static int Next(SaveData s, int step) { for (int k = 1; k < Max; k++) { int i = ((s.team + step * k) % Max + Max) % Max; if (Open(s, i) && Of(s, i).Count > 0) return i; } return s.team; }
        public static void Repair(SaveData s)
        {
            if (s.teams == null) s.teams = new List<TeamSave>(); if (s.teams.Count > Max) s.teams.RemoveRange(Max, s.teams.Count - Max); if (s.team < 0 || s.team >= Max) s.team = 0;
            for (int i = 0; i < s.teams.Count; i++) { if (s.teams[i] == null) s.teams[i] = new TeamSave(); var t = s.teams[i]; t.who = (t.who ?? new List<string>()).Where(id => s.Hero(id) != null).Distinct().Take(4).ToList(); }
        }
    }
}
