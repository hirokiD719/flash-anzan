using System;
using System.Collections.Generic;
using System.Linq;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.UI;

namespace Eldrake.Game
{
    /// <summary>物語のほかの遊び: サブクエスト・竜王の塔・ミッションの画面。</summary>
    public partial class Screens
    {
        int cat; // クエスト画面で見ている種類。0 = 物語、1 = サブクエスト、2 = 塔、3 = 週替わりの強敵

        /// <summary>物語・サブ・塔の切りかえ。2章をクリアするまでは出さない。</summary>
        void Cats(RectTransform p)
        {
            string[] n = { "物語", "サブ", "塔", "強敵", "連戦" }, ic = { "quest", Side.Featured(S.day).icon, "tower", "hunt", "rush" };
            for (int i = 0; i < 5; i++)
            {
                int k = i; bool on = cat == i, shut = i == 2 && !Tower.Open(S) || i == 3 && !Hunt.Open(S) || i == 4 && !Rush.Open(S); var b = Ui.Btn(p, null, on ? Ui.Orange : shut ? C(0x2c3260) : C(0x46509a), () => { if (shut) { Ui.Toast(k == 4 ? Rush.GateName(1) + "をクリアすると、ボス連戦に挑めます" : k == 2 ? Tower.GateName + "をクリアすると、竜王の塔に入れます" : Hunt.GateName + "をクリアすると、週替わりの強敵に挑めます"); return; } cat = k; Quests(); }).At(0, 1, 18 + i * 210, -Ui.TopInset - 236, 204, 108);
                Ui.Img(b.transform, shut ? "lock" : ic[i], Color.white).At(0, .5f, 14, 2, 58, 58); if (i == 3 && !shut && !on && Enumerable.Range(1, 3).All(r => !Hunt.Done(S, r))) Dot(b, 2, 4); Ui.Ttl(b.transform, n[i], 38, shut ? C(0x8a92c4) : Color.white).Fill(68, 14, 6, 4);
            }
        }

        // ---------- サブクエスト ----------
        void Subs()
        {
            var p = Open(); Sound.Music("home"); Set("quests", 3, new Vector3(0, 5, -15), new Vector3(0, 1, 4), () => { }); Dim(p); Money(p); Head(p, "サブクエスト"); Cats(p); Bag(p);
            var area = Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 356); var list = Ui.Scroll(area, (Side.All.Length + 1) * 232 + 20);
            // 本日2倍の種類を、いちばん上に出す
            var today = Side.Featured(S.day); int at = 1; TrialCard(list);
            foreach (var d in Side.All.OrderBy(x => x == today ? 0 : 1))
            {
                var sd = d; bool twice = Side.Boosted(S, d.tiers[0]); var card = In(Ui.Btn(list, null, Color.white, () => QuestDetail(BestTier(sd), false), 40, "chap" + d.tiers[0].theme).At(.5f, 1, 0, -8 - at * 232, 1040, 222), 1100, 0, at * .05f); at++; var t = card.transform;
                Ui.Img(t, "glow", C(0x0b0924, .6f)).At(0, .5f, 0, 0, 200, 200); Ui.Img(t, d.icon, Color.white).At(0, .5f, 30, 2, 134, 134); Ui.Txt(t, d.place, 30, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 186, -28, 600, 42); Ui.Ttl(t, d.name, 58, Color.white, TextAnchor.MiddleLeft).At(0, 1, 184, -72, 700, 76); Ui.Txt(t, d.desc, 34, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 0, 186, 26, 620, 44);
                int st = d.tiers.Sum(q => S.Quest(q.id).stars); Ui.Img(t, "star1", Color.white).At(1, 0, -146, 24, 52, 52); Ui.Txt(t, st + "/12", 34, Color.white, TextAnchor.MiddleLeft, true).At(1, 0, -36, 26, 104, 48); if (d == today) Ui.Tag(t, twice ? "本日2倍　あと" + (Side.BoostMax - S.boost) + "回" : "本日の2倍は終了", 28, twice ? C(0xe8404f) : C(0x59628c), 1, 1, -20, -20, 340, 66);
            }
            Nav(p, 1);
        }
        // ---------- 属性の試練 ----------
        void TrialCard(Transform list)
        {
            bool open = Trials.Open(S); var card = In(Ui.Btn(list, null, open ? Color.white : C(0x8088b0), () => { if (!open) Ui.Toast(Trials.GateName + "をクリアすると挑戦できます"); else TrialList(); }, 40, "chap5").At(.5f, 1, 0, -8, 1040, 222), 1100, 0); var t = card.transform; Element[] e = { Element.Fire, Element.Water, Element.Wind, Element.Light, Element.Dark };
            Ui.Img(t, "glow", C(0x0b0924, .6f)).At(0, .5f, 0, 0, 200, 200); for (int i = 0; i < 5; i++) { float a = i * 1.2566f; Ui.ElementIcon(t, e[i], 58).At(0, .5f, 68 + Mathf.Sin(a) * 50, 2 + Mathf.Cos(a) * 50, 58, 58); } Ui.Txt(t, "属性とリーダースキルで挑む、最高難度", 30, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 186, -28, 640, 42); Ui.Ttl(t, Trials.Title, 58, Color.white, TextAnchor.MiddleLeft).At(0, 1, 184, -72, 700, 76); Ui.Txt(t, open ? "有利な属性でないと、ほとんど効かない" : Trials.GateName + "をクリアで開く", 34, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 0, 186, 26, 660, 44);
            Ui.Img(t, "star1", Color.white).At(1, 0, -146, 24, 52, 52); Ui.Txt(t, Trials.Stars(S) + "/15", 34, Color.white, TextAnchor.MiddleLeft, true).At(1, 0, -36, 26, 104, 48); Ui.Tag(t, "超高難度", 28, C(0xb02a8a), 1, 1, -20, -20, 200, 66);
        }
        void TrialList()
        {
            cat = 1; var p = Open(); Set("quests", 3, new Vector3(0, 5, -15), new Vector3(0, 1, 4), () => { }); Dim(p); Money(p); Head(p, Trials.Title); Cats(p); Bag(p); Ui.Txt(p, "隊の属性をそろえ、リーダースキルと、リーダーの竜もえらんで挑もう", 31, Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -Ui.TopInset - 354, 1040, 46);
            var list = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 408), 5 * 214 + 160); int at = 0;
            foreach (var x in Trials.All)
            {
                var q = x; var weak = Elements.WeaknessOf(q.enemyElement); int n = Trials.Ready(S, q); var t = In(Ui.Btn(list, null, Color.white, () => QuestDetail(q, false), 40, "chap" + q.theme).At(.5f, 1, 0, -8 - at * 214, 1040, 206), 1100, 0, at * .05f).transform; at++;
                Ui.Img(t, "glow", C(0x0b0924, .6f)).At(0, .5f, 0, 0, 190, 190); Ui.ElementIcon(t, q.enemyElement, 120).At(0, .5f, 34, 2, 120, 120); Ui.Ttl(t, q.name, 54, Color.white, TextAnchor.MiddleLeft).At(0, 1, 184, -22, 420, 70); Ui.StarRow(t, S.Quest(q.id).stars, 3, 60).At(1, 1, -36, -24, 159, 60); Ui.Txt(t, "「" + q.trait.name + "」" + q.trait.desc, 31, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 176, -94, 850, 44);
                Ui.Txt(t, "よく効く", 30, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 0, 186, 22, 140, 42); Ui.ElementIcon(t, weak, 50).At(0, 0, 312, 18, 50, 50); Ui.Txt(t, n > 0 ? "いまの隊に " + n + "人" : "いまの隊には、いません", 30, n >= 3 ? C(0x9ff0b0) : n > 0 ? Color.white : C(0xffb0b0), TextAnchor.MiddleLeft, true).At(0, 0, 376, 22, 420, 42);
            }
            Ui.Btn(list, "サブクエストへもどる", C(0x46509a), () => Quests(), 38).At(.5f, 1, 0, -14 - at * 214, 520, 116); Nav(p, 1);
        }
        /// <summary>出発の画面に出す、属性の結界ともう1つのきまり。</summary>
        void TrialSigns(Transform p, QuestDef q, EnemyDef foe)
        {
            int n = Trials.Ready(S, q); string w = Elements.Name(Elements.WeaknessOf(q.enemyElement)); var tag = Ui.Img(p, "flat", C(0x12123a, .55f)).At(0, 1, 0, -Ui.TopInset - 290, 760, 58); Ui.Txt(tag.transform, "結界　" + w + "属性の攻撃でないと、ほとんど通らない", 32, n > 0 ? Ui.Gold : C(0xffb0b0), TextAnchor.MiddleLeft, true).At(0, .5f, 36, 0, 720, 50);
        }
        /// <summary>リーダーにつけた竜の追加スキルの札。</summary>
        void AllyPlate(Transform p, string id, float y)
        {
            var g = Db.Dragon(S.Hero(id).dragon); var b = Ui.Plate(p).At(.5f, 1, 0, y, 1010, 92); if (g != null) Ui.ElementIcon(b.transform, g.element, 60).At(0, .5f, 25, 0, 60, 60); else Ui.Img(b.transform, "scale", C(0x8a92c4)).At(0, .5f, 26, 0, 58, 58);
            Ui.Txt(b.transform, g != null ? "竜の追加スキル　" + g.ally.name : "竜の追加スキル", 31, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 104, -7, 880, 40); Ui.Txt(b.transform, g != null ? "スキルに続いて、" + g.ally.desc : "リーダーに竜をつけると、スキルに続いて力を貸します", 30, Color.white, TextAnchor.MiddleLeft, true).At(0, 1, 104, -46, 890, 40);
        }

        /// <summary>持っている素材。見出しの右に出す。</summary>
        void Bag(RectTransform p) { string[] ic = { "scale", "light" }; int[] v = { S.scales, S.lights }; for (int i = 0; i < 2; i++) { var b = Ui.Plate(p).At(1, 1, -24 - (1 - i) * 186, -Ui.TopInset - 128, 166, 74); Ui.Img(b.transform, ic[i], Color.white).At(0, .5f, -20, 2, 76, 76); Ui.Txt(b.transform, v[i].ToString("#,0"), 34, Color.white, TextAnchor.MiddleRight, true).At(1, .5f, -22, 0, 120, 56); } }
        /// <summary>いまの隊に合う、いちばん上の難度。</summary>
        QuestDef BestTier(SideDef d) { float avg = (float)S.party.Average(x => S.Hero(x).level); int k = 0; for (int i = 1; i < d.tiers.Length; i++) if (Side.Open(S, i) && avg + 3 >= d.tiers[i].recommended) k = i; return d.tiers[k]; }
        void Tiers(RectTransform p, QuestDef q)
        {
            var d = Side.Of(q.side); uint[] col = { 0x2fa868, 0x3a86e0, 0xe08a20, 0xd83a5a };
            for (int i = 0; i < 4; i++)
            {
                int k = i; bool open = Side.Open(S, i), on = q.tier == i; var b = Ui.Btn(p, null, !open ? C(0x2c3260) : on ? C(col[i]) : Color.Lerp(C(col[i]), C(0x1c2250), .6f), () => { if (!open) Ui.Toast(Side.GateName(k) + "をクリアすると挑戦できます"); else QuestDetail(d.tiers[k], false); }).At(0, 0, 18 + i * 262, NavTop + 892, 258, 124);
                Ui.Ttl(b.transform, Side.TierName[i], 42, open ? Color.white : C(0x8a92c4)).At(.5f, 1, open ? 0 : 20, -12, 240, 54); if (!open) Ui.Img(b.transform, "lock", Color.white).At(0, .5f, 20, 4, 60, 60); Ui.Txt(b.transform, "Lv." + d.tiers[i].recommended, 28, open ? Ui.Cream : C(0x8a92c4), TextAnchor.MiddleCenter, true).At(.5f, 0, open ? -58 : 20, 22, open ? 100 : 240, 36); if (open) Ui.StarRow(b.transform, S.Quest(d.tiers[i].id).stars, 3, 42).At(.5f, 0, 48, 20, 111, 42); if (on) Ui.Img(b.transform, "pick", Color.white).Fill(-4, 0, -4, -4);
            }
        }

        // ---------- 竜王の塔 ----------
        /// <summary>いまの区切り（5階分）の進みぐあい。</summary>
        void Floors(RectTransform p, QuestDef q)
        {
            int from = (q.floor - 1) / 5 * 5 + 1; for (int i = 0; i < 5; i++)
            {
                int f = from + i; bool done = S.tower >= f, now = f == S.tower + 1; var b = Ui.Img(p, "btn", done ? C(0xc08a28) : now ? C(0xe0405a) : C(0x2c3260)).At(0, 0, 18 + i * 210, NavTop + 892, 206, 124); Ui.Img(b.transform, "btnrim", Color.white).Fill(); Ui.Ttl(b.transform, f + "階", 44, done || now ? Color.white : C(0x9aa2d4)).At(.5f, 1, 0, -12, 200, 56);
                Ui.Txt(b.transform, done ? "クリア" : i == 4 ? "BOSS" : now ? "挑戦" : "・・・", 28, i == 4 && !done ? Ui.Red : Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 22, 200, 36); if (now) Ui.Img(b.transform, "pick", Color.white).Fill(-4, 0, -4, -4);
            }
        }

        // ---------- 週替わりの強敵 ----------
        /// <summary>いまの隊に合う段。覚醒と装備がそろってきたら、上の段をすすめる。</summary>
        QuestDef BestHunt() { int pw = S.PartyPower(); return Hunt.Make(Hunt.Week(S.day), pw >= 19000 ? 3 : pw >= 12500 ? 2 : 1); }
        void Ranks(RectTransform p, QuestDef q)
        {
            uint[] col = { 0x3a86e0, 0xe08a20, 0xd83a5a }; for (int i = 0; i < 3; i++)
            {
                int k = i + 1; bool on = q.hunt == k, got = Hunt.Done(S, k); var b = Ui.Btn(p, null, on ? C(col[i]) : Color.Lerp(C(col[i]), C(0x1c2250), .6f), () => QuestDetail(Hunt.Make(Hunt.Week(S.day), k), false)).At(0, 0, 18 + i * 350, NavTop + 892, 344, 124);
                Ui.Ttl(b.transform, Hunt.RankName[i], 44, Color.white).At(.5f, 1, 0, -12, 300, 54); Ui.Img(b.transform, "gem", got ? C(0x707890) : Color.white).At(.5f, 0, -52, 18, 42, 42); Ui.Txt(b.transform, got ? "済" : Hunt.Make(0, k).gem.ToString(), 30, got ? C(0xb8c0e0) : C(0x9fe0ff), TextAnchor.MiddleLeft, true).At(.5f, 0, 36, 20, 110, 38); if (on) Ui.Img(b.transform, "pick", Color.white).Fill(-4, 0, -4, -4);
            }
        }

        // ---------- ミッション ----------
        bool feats; // 実績のほうを見ているか
        void MissionList()
        {
            var p = Open(); Set("party", 2, new Vector3(0, 5, -15), new Vector3(0, 1, 4), () => { }); Dim(p); Money(p); Head(p, "ミッション"); int ready = Missions.ReadyCount(S);
            Ui.Btn(p, "まとめて受けとる", ready > 0 ? Ui.Orange : C(0x59628c), () => { int g = 0; while (Missions.ReadyCount(S) > 0) foreach (var m in Missions.All) g += Missions.Claim(S, m); if (g > 0) Got(g); else Ui.Toast("受けとれるごほうびは、まだありません"); }, 36).At(1, 1, -24, -Ui.TopInset - 114, 340, 108);
            for (int k = 0; k < 2; k++) { bool feat = k == 1; int wait = Missions.All.Count(m => m.daily != feat && Missions.Ready(S, m)); var b = Ui.Btn(p, feat ? "実績" : "今日", feats == feat ? Ui.Orange : C(0x46509a), () => { feats = feat; MissionList(); }, 42).At(0, 1, 24 + k * 518, -Ui.TopInset - 236, 508, 108); if (feats == feat) Ui.Img(b.transform, "pick", Color.white).Fill(-4, -4, -4, -4); if (wait > 0) Dot(b, 2, 4, wait.ToString()); }
            // 受けとれるもの、進みの近いもの、済んだものの順
            var show = Missions.All.Where(m => m.daily != feats).OrderBy(m => Missions.Ready(S, m) ? 0 : Missions.Step(S, m) < 0 ? 2 : 1).ToArray(); var area = Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 356); var list = Ui.Scroll(area, show.Length * 166 + 78 + 30); float y = -8; int n = 0; if (!feats) { Ui.Txt(list, "日付が変わると、新しくなります", 30, Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, y, 900, 56); y -= 70; }
            foreach (var m in show)
            {
                var md = m; int st = Missions.Step(S, m), have = m.count(S), k = st < 0 ? m.steps.Length - 1 : st, goal = m.steps[k]; bool ok = Missions.Ready(S, m); var c = In(Ui.PanelBox(list, 1, false).At(.5f, 1, 0, y, 1040, 158), 1100, 0, Mathf.Min(n++, 8) * .03f); y -= 166; var t = c.transform;
                Ui.Txt(t, string.Format(m.text, goal), 36, st < 0 ? Ui.Sub : Color.white, TextAnchor.MiddleLeft, true).At(0, 1, 44, -26, 760, 48); var bg = Ui.Img(t, "bar", Color.white).At(0, 0, 40, 28, 440, 44); var f = Ui.Rect(bg.transform, "In").Fill(7, 8, 7, 8); if (have > 0) Ui.Bar(Ui.Img(f, "fill", ok || st < 0 ? Ui.Gold : C(0x4fb4ff)), Mathf.Max(.06f, have / (float)goal)); Ui.Txt(bg.transform, Mathf.Min(have, goal) + " / " + goal, 26, Color.white, TextAnchor.MiddleCenter, true).Fill(0, 2, 0, 0);
                Ui.Img(t, "gem", Color.white).At(0, 0, 510, 24, 52, 52); Ui.Txt(t, m.gems[k].ToString(), 34, C(0x9fe0ff), TextAnchor.MiddleLeft, true).At(0, 0, 570, 26, 120, 48); if (st < 0) Ui.Txt(t, m.daily ? "受けとり済み" : "すべて達成", 34, Ui.Sub, TextAnchor.MiddleCenter, true).At(1, .5f, -36, 0, 260, 60);
                else Ui.Btn(t, ok ? "受けとる" : "まだ", ok ? Ui.Orange : C(0x59628c), () => { int g = Missions.Claim(S, md); if (g > 0) Got(g); else Ui.Toast("目標まで、あと少し！"); }, 40).At(1, .5f, -30, 0, 250, 112);
            }
            Nav(p, 0);
        }
        void Got(int gems) { app.Save(); Sound.Play("win", .6f, 1.2f); MissionList(); Ui.Toast("竜晶石を " + gems + "個 受けとりました"); }
    }
}
