using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.UI;
using Eldrake.Core;

namespace Eldrake.Game
{
    /// <summary>召喚で何が出るかを見せる画面: 目玉の3人、出る仲間と竜の一覧、1人ずつの紹介。</summary>
    public partial class Screens
    {
        /// <summary>召喚の画面に、目玉の3人を立たせる。名前の札を押すと紹介がひらく。右上に一覧のボタンも置く。</summary>
        void Trio(RectTransform p, string[] ids, bool fes)
        {
            int dg = Array.FindIndex(ids, x => Db.Dragon(x) != null); float y = NavTop + 640 + Spare * .3f, h = Mathf.Min(860 + Spare * .4f, Ui.Height - Ui.TopInset - 300 - y); if (dg >= 0) { Stand(p, ids[dg], 0, y + h * .3f, h * .72f); Stand(p, ids[0], -300, y, h * .82f); Stand(p, ids[1], 310, y, h * .82f, true); } else { Stand(p, ids[0], -232, y, h); Stand(p, ids[1], 238, y, h, true); Stand(p, ids[2], 0, y - 10, h * .74f); }
            int[] order = { 0, 2, 1 }; for (int k = 0; k < 3; k++)
            {
                string id = ids[order[k]]; var g = Db.Dragon(id); var d = g == null ? Db.Hero(id) : null; var e = g != null ? g.element : d.element; int star = g != null ? g.rarity : d.rarity; var b = Ui.Btn(p, null, Color.Lerp(Models.ElementColor(e), Color.black, .25f), () => Preview(id, fes, true)).At(.5f, 0, (k - 1) * 350, NavTop + 618, 338, 116); var t = b.transform;
                Ui.ElementIcon(t, e, 62).At(0, .5f, 20, 0, 62, 62); Ui.Ttl(t, g != null ? g.name : d.name, 40, Color.white).At(.5f, 1, 34, -14, 250, 50); Ui.StarRow(t, star, star, 32).At(.5f, 0, 34, 16, 32 * .88f * star, 32); Ui.Tag(t, fes ? "限定" : "新登場", 26, C(0xe8404f), 0, 1, -4, 26, 120, 50);
            }
            lineupAt = 0; Ui.Btn(p, "出る仲間と確率", C(0x9a5af0), () => Lineup(fes), 34).At(1, 1, -30, -Ui.TopInset - 236, 300, 108);
        }

        float lineupAt; // 一覧をどこまで送ったか。紹介から戻ったとき、同じ所を見せる
        static string Percent(float v) { return v <= 0 ? "まだの人が先" : (v * 100).ToString("0.00") + "%"; }

        /// <summary>出る仲間と竜の全員。まだいない人も、絵と確率が見える。</summary>
        void Lineup(bool fes)
        {
            var f = fes ? FesNow() : null; if (fes && f == null) return; var rows = Summon.Lineup(S, f);
            var p = Open(); Set("summon", 5, new Vector3(0, 3.2f, -14.4f), new Vector3(0, .9f, 0), () => { }); Paint(p, fes ? f.art : "gate"); Dim(p); Money(p); Head(p, "出る仲間と確率"); Ui.Btn(p, "もどる", C(0x46509a), fes ? (Action)FesGate : SummonGate, 40).At(0, 1, 30, -Ui.TopInset - 236, 300, 104);
            Ui.Txt(p, "1回引いたときの確率です\n絵を押すと、くわしく見られます", 31, Ui.Cream, TextAnchor.MiddleRight, true).Wrap(1.1f).At(1, 1, -40, -Ui.TopInset - 240, 680, 96);
            float high = 20; foreach (var g in rows.GroupBy(r => r.rarity)) high += 92 + Mathf.CeilToInt(g.Count() / 4f) * 336; var list = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 356), high); float y = -8;
            foreach (var g in rows.GroupBy(r => r.rarity))
            {
                var bar = Ui.Plate(list).At(.5f, 1, 0, y, 1010, 78); Ui.StarRow(bar.transform, g.Key, g.Key, 46).At(0, .5f, 30, 0, 46 * .88f * g.Key, 46); Ui.Txt(bar.transform, "合わせて " + (g.Sum(r => r.chance) * 100).ToString("0.0") + "%", 36, Ui.Gold, TextAnchor.MiddleRight, true).At(1, .5f, -34, 0, 500, 60); y -= 92; int i = 0;
                foreach (var r in g)
                {
                    string id = r.Id; var b = Ui.Btn(list, null, Color.white, () => { lineupAt = list.anchoredPosition.y; Preview(id, fes, false); }, 30, "card" + r.rarity).At(0, 1, 40 + i % 4 * 252, y - i / 4 * 336, 238, 324); var t = b.transform; Ui.Pic(t, Ui.Face(id)).At(.5f, 1, 0, -10, 226, 226); Ui.Img(t, "cardf" + r.rarity, Color.white).Fill(); Ui.ElementIcon(t, r.Element, 62).At(0, 1, 2, -2, 62, 62);
                    Ui.Txt(t, r.Name, r.Name.Length > 5 ? 28 : 33, Color.white, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 54, 214, 42); Ui.Txt(t, Percent(r.chance), r.chance <= 0 ? 26 : 32, Ui.Gold, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 14, 214, 40);
                    if (r.front) Ui.Tag(t, fes ? "限定" : "新登場", 24, C(0xe8404f), 1, 1, 6, 4, 120, 50); if (r.hero != null ? S.Hero(id) != null : S.DragonOf(id) != null) Ui.Tag(t, r.hero != null ? "仲間" : "契約中", 22, C(0x2f8a6a), 1, 0, -8, 100, 104, 44); i++;
                }
                y -= Mathf.CeilToInt(i / 4f) * 336;
            }
            list.anchoredPosition = new Vector2(list.anchoredPosition.x, lineupAt); Nav(p, 3);
        }

        /// <summary>まだいない仲間や竜の紹介。gate なら、もどる先は召喚の画面。</summary>
        void Preview(string id, bool fes, bool gate)
        {
            var f = fes ? FesNow() : null; if (fes && f == null) return; var rows = Summon.Lineup(S, f); int at = rows.FindIndex(r => r.Id == id); var me = rows[at]; var d = me.hero; var g = me.dragon; var col = Models.ElementColor(me.Element);
            var p = Open(); Set("summon", 5, new Vector3(0, 3.2f, -14.4f), new Vector3(0, .9f, 0), () => { }); Paint(p, fes ? f.art : "gate"); var halo = Ui.Img(p, "rays", new Color(col.r, col.g, col.b, .55f)).At(.5f, .5f, 0, GateMid, 1500, 1500); float y = NavTop + 720, h = Ui.Height - Ui.TopInset - 130 - y; var art = Ui.Illust(id); if (art != null) h = Mathf.Min(h, 1040f * art.height / art.width); Stand(p, id, d != null ? 60 : 0, y, h); Money(p);
            In(Ui.Img(p, "ribbon", Color.white).At(0, 1, 0, -Ui.TopInset - 116, 640, 150), -600, 0); In(Ui.ElementIcon(p, me.Element, 116).At(0, 1, 26, -Ui.TopInset - 132, 116, 116), -600, 0); In(Ui.Txt(p, d != null ? d.title : g.title, 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 160, -Ui.TopInset - 132, 800, 40), -600, 0); In(Ui.Ttl(p, me.Name, 66, Color.white, TextAnchor.MiddleLeft).At(0, 1, 158, -Ui.TopInset - 168, 800, 84), -600, 0);
            Ui.StarRow(p, me.rarity, me.rarity, 56).At(0, 1, 30, -Ui.TopInset - 280, 56 * .88f * me.rarity, 56); if (me.front) Ui.Tag(p, fes ? "限定" : "新登場", 30, C(0xe8404f), 0, 1, 30, -Ui.TopInset - 350, 150, 62);
            if (d != null) { Ui.Img(p, "weapon" + (int)d.weapon, Color.white).At(1, 1, -40, -Ui.TopInset - 270, 92, 92); Ui.Txt(p, Db.Weapons[d.weapon].name, 36, Ui.Cream, TextAnchor.MiddleRight, true).At(1, 1, -144, -Ui.TopInset - 288, 200, 56); }
            var b = In(Ui.PanelBox(p).At(.5f, 0, 0, NavTop + 6, 1050, 740), 0, -800); var t = b.transform; Ui.Txt(t, "1回引いたときの確率", 34, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 60, -42, 500, 50); Ui.Txt(t, Percent(me.chance), 44, Ui.Gold, TextAnchor.MiddleRight, true).At(1, 1, -60, -40, 500, 54); Ui.Img(t, "line", Color.white).At(.5f, 1, 0, -98, 800, 40);
            string[] name = d != null ? new[] { d.s1.name, d.s2.name, "リーダースキル　" + Leaders.Of(d).name } : new[] { g.breath.name, "竜の加護", "追加スキル　" + g.ally.name }, desc = d != null ? new[] { d.s1.desc, d.s2.desc, Leaders.Of(d).Text } : new[] { "竜化したときの技。" + g.breath.desc, "同じ属性の仲間につけると、攻撃 +" + Mathf.RoundToInt(g.atkAura * 100) + "%、HP +" + Mathf.RoundToInt(g.hpAura * 100) + "%", g.ally.desc };
            for (int i = 0; i < name.Length; i++) { float v = -138 - i * 94; var o = Ui.Img(t, "orb", col).At(0, 1, 60, v, 82, 82); Ui.Img(o.transform, "gring", Color.white).Fill(-4, -4, -4, -4); if (i == 2) Ui.Img(o.transform, "star1", Color.white).Fill(10, 10, 10, 10); else Ui.Ttl(o.transform, (i + 1).ToString(), 44, Color.white).Fill(); Ui.Ttl(t, name[i], 38, i == 2 ? Ui.Gold : Color.white, TextAnchor.MiddleLeft).At(0, 1, 166, v + 4, 840, 48); Ui.Txt(t, desc[i], 31, Ui.Cream, TextAnchor.MiddleLeft).At(0, 1, 166, v - 42, 850, 42); }
            Ui.Txt(t, d != null ? d.profile : g.profile, 32, Ui.Sub, TextAnchor.UpperLeft).Wrap(1.15f).At(.5f, 1, 0, -430, 930, 130);
            Action<int> go = n => Preview(rows[(at + n + rows.Count) % rows.Count].Id, fes, gate); Ui.Btn(t, "前へ", C(0x46509a), () => go(-1), 38).At(0, 0, 50, 46, 250, 124); Ui.Btn(t, "もどる", Ui.Orange, () => { if (!gate) Lineup(fes); else if (fes) FesGate(); else SummonGate(); }, 46).At(.5f, 0, 0, 46, 400, 124); Ui.Btn(t, "次へ", C(0x46509a), () => go(1), 38).At(1, 0, -50, 46, 250, 124);
            Nav(p, 3); tick = dt => Spin(halo, time * 6);
        }
    }
}
