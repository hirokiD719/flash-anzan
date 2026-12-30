using System;
using System.Collections.Generic;
using System.Linq;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.UI;

namespace Eldrake.Game
{
    /// <summary>武器の召喚と、★5の武器（竜装）の一覧。</summary>
    public partial class Screens
    {
        /// <summary>召喚の画面の上で、仲間と武器を切りかえる。
        /// 0 = 仲間と竜、1 = 武器、2 = イベント（開いている間だけ、いちばん左に出る）。</summary>
        void GateTabs(RectTransform p, int now)
        {
            var f = Festival.Now(S.day); string[] n = { "キャラ・竜", "武器", f != null ? f.tab : "" }; Action[] go = { SummonGate, ArmsGate, FesGate }; int[] order = f != null ? new[] { 2, 0, 1 } : new[] { 0, 1 }; float w = f != null ? 240 : 330;
            for (int k = 0; k < order.Length; k++) { int i = order[k]; bool on = now == i; var b = Ui.Btn(p, n[i], on ? Ui.Orange : i == 2 ? C(0xc02838) : C(0x46509a), go[i], f != null ? 38 : 42).At(0, 1, (f != null ? 20 : 30) + k * w, -Ui.TopInset - 236, w - 12, 108); if (on) Ui.Img(b.transform, "pick", Color.white).Fill(-4, -4, -4, -4); else if (i == 1 && S.forges == 0) Ui.Tag(b.transform, "NEW", 26, C(0xe8404f), 1, 1, 10, 14, 120, 52); }
        }
        /// <summary>武器の絵。わくの中に、少しかたむけて置く。</summary>
        static readonly Color RelicBack = C(0x6a74d8);
        static RawImage RelicArt(Transform t, int no, float w, float h, float turn = 0) { var x = Ui.Illust("relic" + no); if (x == null) return Ui.Pic(t, null); var z = Ui.Fit(x, w, h); var r = Ui.Pic(t, x); r.At(.5f, .5f, 0, 0, z.x, z.y); if (turn != 0) r.transform.localRotation = Quaternion.Euler(0, 0, turn); return r; }

        void ArmsGate()
        {
            if (!S.summonOpen) { Ui.Toast("第2章をクリアで召喚が解放されます"); return; }
            var p = Open(); Sound.Music("home"); Set("summon", 5, new Vector3(0, 3.2f, -14.4f), new Vector3(0, .9f, 0), () => { });
            var glow = PaintGate(p, .6f); var halo = Ui.Img(p, "rays", C(0xffd98a, .5f)).At(.5f, .5f, 0, GateMid, 1300, 1300); var ring = Ui.Img(p, "magic", C(0xbfd8ff, .55f)).At(.5f, .5f, 0, GateMid, 880, 880);
            // 6本を扇のように並べる。まん中の2本が手前
            int[] order = { 4, 5, 6, 3, 2, 1 }; float[] x = { -370, 372, 232, -240, 92, -92 }, up = { 0, 0, 40, 40, 90, 90 }, turn = { 24, -24, -13, 13, -5, 5 }; var arts = new RectTransform[6]; float h = 620 + Spare * .35f;
            for (int i = 0; i < 6; i++) { var c = Ui.Rect(p, "Relic").At(.5f, 0, x[i], NavTop + 690 + up[i] + Spare * .3f, 330, h); RelicArt(c, order[i], 330, order[i] == 3 ? h * .8f : h, turn[i]); arts[i] = c; In(c, 0, 500, i * .05f); }
            Money(p); Head(p, "武器召喚"); GateTabs(p, 1); Ui.Btn(p, "武器の一覧", C(0x9a5af0), RelicList, 36).At(1, 1, -30, -Ui.TopInset - 236, 300, 108);
            var b = In(Ui.PanelBox(p).At(.5f, 0, 0, NavTop + 6, 1050, 600), 0, -700); var t = b.transform; Ui.Ttl(t, "★5は、召喚だけで出る特別な武器", 42, Ui.Cream).At(.5f, 1, 0, -44, 960, 54); Ui.Img(t, "line", Color.white).At(.5f, 1, 0, -98, 760, 40);
            float[] rate = { WeaponSummon.Rate5, WeaponSummon.Rate4, 1 - WeaponSummon.Rate5 - WeaponSummon.Rate4 }; for (int i = 0; i < 3; i++) { var c = Ui.Plate(t).At(0, 1, 50 + i * 322, -142, 306, 74); Ui.Img(c.transform, "star1", i == 0 ? Color.white : i == 1 ? C(0xc8d8ff) : C(0xe0a888)).At(0, .5f, 18, 2, 58, 58); Ui.Ttl(c.transform, (5 - i).ToString(), 40, Color.white, TextAnchor.MiddleLeft).At(0, .5f, 82, 0, 60, 60); Ui.Txt(c.transform, (rate[i] * 100).ToString("0.0") + "%", 40, i == 0 ? Ui.Gold : Color.white, TextAnchor.MiddleRight, true).At(1, .5f, -26, 0, 220, 60); }
            Ui.Txt(t, "あと " + WeaponSummon.Left(S) + "回で、★5が必ず出ます", 36, Ui.Gold, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -226, 960, 50); Ui.Txt(t, "必ず出る回は、持っていない★5が優先。★4・★3は、ふつうの武器です\n同じ★5が重なると、専用の技が強くなります。課金はありません", 28, Ui.Sub).Wrap(1.1f).At(.5f, 1, 0, -282, 980, 90);
            int[] num = { 1, 10 }, cost = { WeaponSummon.SingleCost, WeaponSummon.TenCost }; for (int i = 0; i < 2; i++) { int n = num[i]; var c = Ui.Btn(t, null, S.gems >= cost[i] ? (i == 0 ? Ui.Blue : Ui.Orange) : C(0x59628c), () => DrawArms(n), 48).At(i, 0, i == 0 ? 50 : -50, 46, i == 0 ? 440 : 490, 176); Ui.Ttl(c.transform, n + "回召喚", 58, Color.white).At(.5f, 1, 0, -20, 460, 76); Ui.Img(c.transform, "gem", Color.white).At(.5f, 0, -76, 24, 58, 58); Ui.Txt(c.transform, cost[i].ToString("#,0"), 38, Color.white, TextAnchor.MiddleLeft, true).At(.5f, 0, 66, 28, 200, 48); }
            Nav(p, 3); tick = dt => { glow(dt); Spin(halo, time * 6); Spin(ring, -time * 9); };
        }

        void DrawArms(int n)
        {
            var res = WeaponSummon.Draw(S, n, new System.Random(unchecked(Environment.TickCount * 31 + S.forges))); if (res == null) { Ui.Toast("竜晶石が不足しています"); return; }
            app.Save(); Rite(res.Max(r => r.Rarity), () => ShowArms(res));
        }

        void ShowArms(List<ForgeResult> res)
        {
            var p = Open(); flash = 1; Paint(p, "gate"); Ui.Img(p, "flat", C(0x141040, .72f)).Fill(-1200, 0, -1200, 0); Ui.Img(p, "vignette", Color.white).Fill(-200, 0, -200, 0); bool one = res.Count == 1; var spin = new List<Image>(); if (one) spin.Add(Ui.Img(p, "rays", res[0].Rarity >= 5 ? C(0xffd36b, .85f) : C(0xa8c4ff, .5f)).At(.5f, .5f, 0, 120, 1700, 1700)); Money(p); Head(p, "召喚結果"); var cards = new List<RectTransform>(); float w = one ? 560 : 316, h = one ? 690 : 324;
            for (int i = 0; i < res.Count; i++)
            {
                var r = res[i]; var d = r.relic; var c = Ui.Rect(p, "Card"); if (one) c.At(.5f, .5f, 0, d != null ? 210 : 120, w, h); else c.At(0, 1, 46 + i % 3 * 336 + (i == 9 ? 336 : 0), -Ui.TopInset - 236 - i / 3 * 334, w, h); if (d != null && !one) spin.Add(Ui.Img(c, "rays", C(0xffe27a, .95f)).Fill(-110, -110, -110, -110)); Ui.Img(c, d != null ? "card4" : "card" + r.Rarity, d != null ? RelicBack : Color.white).Fill();
                if (d != null) { var a = Ui.Rect(c, "Art").At(.5f, 1, 0, one ? -34 : -6, one ? 480 : 250, one ? 500 : 230); RelicArt(a, d.no, one ? 400 : 230, one ? 520 : 285, one ? -8 : -32); } else { float z0 = one ? 440 : 236; GearArt(c, r.charm, null, z0).At(.5f, 1, 0, one ? -50 : -14, z0, z0); }
                Ui.Img(c, "cardf" + r.Rarity, Color.white).Fill(); string name = Charms.Name(new CharmSave { slot = 1, land = r.charm.land, relic = r.charm.relic, kind = r.charm.kind, weapon = r.charm.weapon }); Ui.Ttl(c, name, one ? 48 : name.Length > 8 ? 27 : 34, Color.white).At(.5f, 0, 0, one ? 96 : 56, w + (one ? 60 : 0), one ? 70 : 48); float z = one ? 62 : 36; Ui.StarRow(c, r.Rarity, r.Rarity, z).At(.5f, 0, 0, one ? 26 : 18, z * r.Rarity * .88f, z);
                string tag = d == null ? (r.coin > 0 ? "売却" : null) : r.isNew ? "NEW" : r.coin > 0 ? "コイン+" + r.coin : "重なり+1"; if (tag != null) Ui.Tag(c, tag, 27, r.isNew ? C(0xe8404f) : C(0x5a6ad0), 1, 1, 8, 4, r.isNew ? 126 : r.coin > 0 && d != null ? 220 : 176, 58); cards.Add(c); c.localScale = Vector3.zero;
            }
            var hit = res.FirstOrDefault(r => r.relic != null); if (one) { var b = In(Ui.PanelBox(p).At(.5f, 0, 0, NavTop + 170, 1000, hit != null ? 300 : 170), 0, -500, .5f); if (hit != null) { Ui.Ttl(b.transform, hit.relic.skill, 44, Ui.Gold).At(.5f, 1, 0, -36, 900, 58); Ui.Txt(b.transform, hit.relic.Text(hit.charm.rank), 34, Color.white).Wrap(1.15f).At(.5f, 1, 0, -106, 940, 150); } else Ui.Txt(b.transform, Charms.Effects(res[0].charm), 36, Ui.Gold, TextAnchor.MiddleCenter, true).Fill(20, 0, 20, 0); }
            Sound.Play("win", .6f, 1.2f); float t = 0; int seen = 0; tick = dt =>
            {
                t += dt; foreach (var b in spin) Spin(b, time * 16);
                for (int i = 0; i < cards.Count; i++) { float q = Mathf.Clamp01((t - .15f - i * .13f) * 4.5f); if (q > 0 && seen <= i) { seen = i + 1; if (i > 0) Sound.Play(res[i].Rarity >= 5 ? "ready" : "tap", .6f, 1 + i * .05f); } float e = 1 - (1 - q) * (1 - q); cards[i].localScale = new Vector3(e * (q < 1 ? Mathf.Abs(Mathf.Cos((1 - q) * 4.7f)) : 1), e * (1 + Mathf.Sin(q * 3.14f) * .15f), 1); }
            };
            int n = res.Count; Ui.Btn(p, n >= 10 ? "もう10回召喚" : "もう1回召喚", (n >= 10 ? S.gems >= WeaponSummon.TenCost : S.gems >= WeaponSummon.SingleCost) ? Ui.Orange : C(0x59628c), () => DrawArms(n), 46).At(1, 0, -40, NavTop + 8, 480, 134); Ui.Btn(p, "戻る", C(0x46509a), ArmsGate, 46).At(0, 0, 40, NavTop + 8, 480, 134); Nav(p, 3);
        }

        /// <summary>★5の武器6本の一覧。持っていない物も、効果を見られる。</summary>
        void RelicList()
        {
            var p = Open(); Set("summon", 5, new Vector3(0, 3.2f, -14.4f), new Vector3(0, .9f, 0), () => { }); Paint(p, "gate"); Dim(p); Money(p); Head(p, "★5の武器"); Ui.Btn(p, "戻る", C(0x46509a), ArmsGate, 40).At(0, 1, 30, -Ui.TopInset - 236, 300, 104); Ui.Txt(p, "所持数 " + Relics.All.Count(d => Relics.Have(S, d.no) != null) + " / " + Relics.All.Length, 34, Ui.Cream, TextAnchor.MiddleRight, true).At(1, 1, -40, -Ui.TopInset - 262, 600, 50);
            var list = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 356), Relics.All.Length * 364 + 20);
            for (int i = 0; i < Relics.All.Length; i++)
            {
                var d = Relics.All[i]; var c = Relics.Have(S, d.no); var row = In(Ui.PanelBox(list).At(.5f, 1, 0, -8 - i * 364, 1040, 354), 1100, 0, i * .04f); var t = row.transform; var f = Ui.Img(t, "card4", c != null ? RelicBack : C(0x505a80)).At(0, .5f, 30, 0, 214, 290); var a = Ui.Rect(f.transform, "Art").Fill(8, 8, 8, 8); RelicArt(a, d.no, 200, 286, -10).color = c != null ? Color.white : C(0x9098b8); Ui.Img(f.transform, "cardf5", Color.white).Fill();
                Ui.Ttl(t, d.name, 42, c != null ? Ui.Gold : Ui.Cream, TextAnchor.MiddleLeft).At(0, 1, 268, -26, 560, 56); Ui.Tag(t, c == null ? "まだない" : c.rank >= Relics.MaxRank ? "凸MAX" : c.rank == 0 ? "所持" : "重なり +" + c.rank, 26, c == null ? C(0x59628c) : C(0x8a4ae0), 1, 1, -26, -26, 186, 54);
                string who = string.Join("・", Db.Heroes.Where(h => h.weapon == d.type && (h.fes == null || S.Hero(h.id) != null)).Select(h => h.name).ToArray()); Ui.Img(t, "weapon" + (int)d.type, Color.white).At(0, 1, 266, -84, 50, 50); Ui.Txt(t, who + " 用", 30, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 324, -88, 640, 42);
                Ui.Txt(t, d.skill, 34, C(0xffb870), TextAnchor.MiddleLeft, true).At(0, 1, 270, -138, 700, 46); Ui.Txt(t, d.Text(c != null ? c.rank : 0), 28, Color.white, TextAnchor.UpperLeft).Wrap(1.05f).At(0, 1, 270, -188, 750, 90); Ui.Txt(t, Charms.Effects(new CharmSave { kind = d.kind, value = d.value }), 27, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 270, -290, 750, 38);
            }
            Nav(p, 3);
        }
    }
}
