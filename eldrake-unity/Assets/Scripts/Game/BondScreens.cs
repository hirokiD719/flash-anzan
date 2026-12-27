using System;
using System.Collections.Generic;
using System.Linq;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.UI;

namespace Eldrake.Game
{
    /// <summary>キャラストーリー・護符・ログインボーナスの画面。</summary>
    public partial class Screens
    {
        /// <summary>知らせの赤い印。</summary>
        static void Dot(Component c, float x = 8, float y = 8, string s = "!") { var d = Ui.Img(c.transform, "circle", C(0xe8303f)).At(1, 1, x, y, 46, 46); Ui.Txt(d.transform, s, 30, Color.white, TextAnchor.MiddleCenter, true).Fill(); }

        // ---------- キャラストーリー ----------
        void StoryList(string id)
        {
            var d = Db.Hero(id); var h = S.Hero(id); int lv = Bond.Level(h.bond); int[] themes = { 1, 3, 0, 5, 4 }; var p = Open(); Sound.Music("home"); Set("stories" + id, themes[(int)d.element], new Vector3(0, 2.1f, -8.6f), new Vector3(0, .62f, 0), () => { if (Ui.Illust(id) == null) Put(Models.Hero(d), 0, -1.4f, 180, 1.1f); });
            Ui.Img(p, "vignette", Color.white).Fill(-200, 0, -200, 0); var art = Ui.Bust(p, 860, 230); Ui.Show(art, Ui.Illust(id)); In(art, 0, -80); Head(p, d.name + "の物語"); var b = In(Ui.PanelBox(p).At(.5f, 0, 0, Ui.BottomInset + 30, 1050, 900), 0, -900); var t = b.transform;
            Ui.Img(t, "heart", Color.white).At(0, 1, 50, -40, 104, 104); Ui.Ttl(t, "親密度 " + lv + (lv >= Bond.MaxLevel ? "（最大）" : ""), 48, Color.white, TextAnchor.MiddleLeft).At(0, 1, 172, -36, 500, 60); Ui.Txt(t, "HPと攻撃 +" + (lv - 1) + "%", 32, Ui.Gold, TextAnchor.MiddleRight, true).At(1, 1, -56, -40, 400, 52);
            var bar = Ui.Img(t, "bar", Color.white).At(0, 1, 170, -100, 826, 44); Ui.Bar(Ui.Img(Ui.Rect(bar.transform, "In").Fill(7, 8, 7, 8), "fill", C(0xff6a94)), Mathf.Max(.03f, Bond.Ratio(h.bond))); Ui.Txt(bar.transform, lv >= Bond.MaxLevel ? "いちばん深い絆です" : "いっしょに勝つと上がります（あと " + Bond.Left(h.bond) + "）", 26, Color.white, TextAnchor.MiddleCenter, true).Fill(0, 2, 0, 0);
            var all = Stories.Of(id); for (int i = 0; i < 3; i++)
            {
                int k = i; bool can = Bond.CanRead(h, i), read = Bond.HasRead(h, i); var st = all[i]; var c = In(Ui.Btn(t, null, can ? Color.white : C(0x6a70a0), () => { if (!can) { Ui.Toast("親密度" + Bond.GateLevel(k) + "で読めるようになります"); return; } ReadStory(id, k); }, 40, "chap" + st.theme).At(.5f, 1, 0, -170 - i * 182, 966, 174), 1100, 0, .05f + i * .05f);
                Ui.Txt(c.transform, "第" + (i + 1) + "話", 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 60, -30, 300, 44); Ui.Ttl(c.transform, can ? st.title : "？？？", 54, Color.white, TextAnchor.MiddleLeft).At(0, 1, 58, -74, 700, 72);
                if (!can) { Ui.Img(c.transform, "lock", Color.white).At(1, .5f, -52, 12, 84, 84); Ui.Txt(c.transform, "親密度" + Bond.GateLevel(i), 28, Ui.Cream, TextAnchor.MiddleCenter, true).At(1, 0, -14, 14, 160, 38); } else if (read) Ui.Txt(c.transform, "読んだ", 32, Ui.Cream, TextAnchor.MiddleRight, true).At(1, .5f, -52, 0, 200, 50); else { Ui.Tag(c.transform, "NEW", 28, C(0xe8404f), 1, 1, -22, -16, 150, 58); Ui.Tip(c.transform, "gem", "+" + Bond.StoryGems, 34, C(0x9fe0ff), 760, -96, 140); }
            }
            Ui.Btn(t, "もどる", C(0x46509a), () => Detail(id), 44).At(.5f, 0, 0, 40, 460, 116);
        }
        void ReadStory(string id, int k)
        {
            var st = Stories.Of(id)[k]; var q = new QuestDef { id = id + "-" + k, chapter = Db.Hero(id).name, name = st.title, theme = st.theme };
            Talk(st.lines, q, () => { int g = Bond.Read(S, S.Hero(id), k); app.Save(); StoryList(id); if (g > 0) { Sound.Play("win", .6f, 1.2f); Ui.Toast("竜晶石を " + g + "個 受けとりました"); } });
        }

        // ---------- 護符 ----------
        /// <summary>護符の札。効果の数だけ行が増える。</summary>
        void CharmFace(Transform t, CharmSave c, float size) { var f = Ui.Img(t, "card" + c.rarity, Color.white).At(0, .5f, 26, 0, size, size); Ui.Img(f.transform, "charm", Color.white).At(.5f, .5f, 0, 8, size * .72f, size * .72f); Ui.Img(f.transform, "cardf" + c.rarity, Color.white).Fill(); Ui.StarRow(f.transform, c.rarity, c.rarity, size * .17f).At(.5f, 0, 0, 8, size * .17f * c.rarity * .88f, size * .17f); }
        void CharmList(string id)
        {
            var h = S.Hero(id); var on = Charms.Of(S, h.charm); var p = Open(); Set("party", 2, new Vector3(0, 5, -15), new Vector3(0, 1, 4), () => { }); Dim(p); Money(p); Head(p, Db.Hero(id).name + "の護符"); Ui.Txt(p, S.charms.Count + " / " + Charms.Max, 36, Ui.Gold, TextAnchor.MiddleRight, true).At(1, 1, -40, -Ui.TopInset - 142, 260, 52);
            var junk = S.charms.Where(c => c.rarity == 3 && Charms.Owner(S, c) == null).ToList(); Ui.Btn(p, "もどる", C(0x46509a), () => Detail(id), 40).At(0, 1, 30, -Ui.TopInset - 236, 300, 108); Ui.Btn(p, "★3をまとめて売る（" + junk.Count + "）", junk.Count > 0 ? C(0xc07a28) : C(0x59628c), () => { if (junk.Count == 0) { Ui.Toast("売れる★3の護符はありません"); return; } Dialog("★3の護符を " + junk.Count + "個 売りますか？", "コイン " + junk.Sum(c => Charms.Price(c)).ToString("#,0") + " になります。元には戻せません。", "売る", () => { Sold(id, junk); }); }, 36).At(1, 1, -30, -Ui.TopInset - 236, 660, 108);
            if (S.charms.Count == 0) { var e = Ui.PanelBox(p).At(.5f, .5f, 0, 60, 960, 560); Ui.Img(e.transform, "charm", Color.white).At(.5f, 1, 0, -60, 170, 170); Ui.Txt(e.transform, "護符は、まだありません。\nクエストに勝つと、ときどき手に入ります。\n推奨レベルの高いクエストほど、\n良い護符が落ちやすくなります。", 38, Ui.Cream).Wrap(1.25f).At(.5f, 1, 0, -250, 880, 230); Nav(p, 2); return; }
            var area = Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 360); var all = S.charms.OrderBy(c => c == on ? 0 : 1).ThenByDescending(c => c.rarity).ThenByDescending(c => Charms.Quality(c)).ToList(); var list = Ui.Scroll(area, all.Count * 190 + 20);
            for (int i = 0; i < all.Count; i++)
            {
                var c = all[i]; var owner = Charms.Owner(S, c); var row = Ui.Btn(list, null, Color.white, () => { Charms.Equip(S, h, c); app.Save(); Sound.Play("ok"); CharmList(id); }, 40, "panel").At(.5f, 1, 0, -8 - i * 190, 1040, 182); if (i < 9) In(row, 1100, 0, i * .03f); var t = row.transform;
                CharmFace(t, c, 142); Ui.Ttl(t, Charms.Name(c), 42, Color.white, TextAnchor.MiddleLeft).At(0, 1, 190, -22, 520, 56); if (Charms.Quality(c) >= .8f) Ui.Tag(t, "良品", 24, C(0xc0489a), 0, 1, 520, -26, 110, 48);
                Ui.Txt(t, Charms.Effect(c, 0), 36, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 192, -80, 600, 46); if (c.kind.Length > 1) Ui.Txt(t, string.Join("　", Enumerable.Range(1, c.kind.Length - 1).Select(k => Charms.Effect(c, k)).ToArray()), 29, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 192, -126, 620, 40);
                if (owner == null) Ui.Btn(t, "売る", C(0x59628c), () => { if (c.rarity >= 4) Dialog("「" + Charms.Name(c) + "」を売りますか？", "コイン " + Charms.Price(c).ToString("#,0") + " になります。元には戻せません。", "売る", () => Sold(id, new List<CharmSave> { c })); else Sold(id, new List<CharmSave> { c }); }, 34).At(1, .5f, -30, 0, 170, 100);
                else { Ui.Pic(t, app.portraits.Get(owner.id)).At(1, .5f, -58, 16, 112, 112); Ui.Txt(t, c == on ? "装備中" : Db.Hero(owner.id).name, 26, c == on ? Ui.Gold : Ui.Cream, TextAnchor.MiddleCenter, true).At(1, 0, -18, 14, 190, 38); } if (c == on) Ui.Img(t, "pick", Color.white).Fill(-2, -2, -2, -2);
            }
            Nav(p, 2);
        }
        void Sold(string id, List<CharmSave> list) { int g = Charms.Sell(S, list); app.Save(); Sound.Play("item"); CharmList(id); Ui.Toast("コイン " + g.ToString("#,0") + " になりました"); }

        // ---------- プレゼント箱 ----------
        void PresentBox()
        {
            var p = Open(); Sound.Music("home"); Set("presents", 0, new Vector3(0, 5, -15), new Vector3(0, 1, 4), () => { }); Dim(p); Money(p); Head(p, "プレゼント箱"); var all = S.presents.AsEnumerable().Reverse().ToList();
            Ui.Btn(p, "もどる", C(0x46509a), Home, 40).At(0, 1, 30, -Ui.TopInset - 236, 300, 108); Ui.Btn(p, "まとめて受けとる", all.Count > 0 ? Ui.Orange : C(0x59628c), () => { if (all.Count == 0) { Ui.Toast("いま届いているものはありません"); return; } int n = Presents.OpenAll(S); app.Save(); Sound.Play("win", .6f, 1.2f); PresentBox(); Ui.Toast(n + "個 受けとりました"); }, 40).At(1, 1, -30, -Ui.TopInset - 236, 660, 108);
            if (all.Count == 0) { var e = Ui.PanelBox(p).At(.5f, .5f, 0, 60, 960, 420); Ui.Img(e.transform, "gift", C(0x9aa2cc)).At(.5f, 1, 0, -56, 170, 170); Ui.Txt(e.transform, "箱はからっぽです。\nまた明日、ごほうびが届きます。", 40, Ui.Cream).Wrap(1.25f).At(.5f, 1, 0, -250, 880, 120); Nav(p, 0); return; }
            var list = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 360), all.Count * 170 + 20);
            for (int i = 0; i < all.Count; i++)
            {
                var g = all[i]; var row = Ui.PanelBox(list).At(.5f, 1, 0, -8 - i * 170, 1040, 162); if (i < 9) In(row, 1100, 0, i * .03f); var t = row.transform; Ui.Img(t, g.icon, Color.white).At(0, .5f, 40, 0, 104, 104); Ui.Txt(t, g.title, 34, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 172, -30, 620, 46); Ui.Txt(t, "×" + g.n.ToString("#,0"), 44, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 172, -80, 500, 56);
                Ui.Btn(t, "受けとる", Ui.Orange, () => { Presents.Open(S, g); app.Save(); Sound.Play("item"); PresentBox(); }, 36).At(1, .5f, -34, 0, 220, 104);
            }
            Nav(p, 0);
        }

        // ---------- ログインボーナス ----------
        void LoginBonus()
        {
            int now = Login.Index(S); var back = Ui.Img(root, "flat", C(0x080b1c, .82f), true); back.Fill(-1200, 0, -1200, 0); var rays = Ui.Img(back.transform, "rays", C(0xffe08a, .35f)).At(.5f, .5f, 0, 60, 1800, 1800); var b = In(Ui.PanelBox(back.transform).At(.5f, .5f, 0, 0, 1040, 1080), 0, -300); var t = b.transform; Ui.Ttl(t, "ログインボーナス", 68, Ui.Gold).At(.5f, 1, 0, -48, 900, 90); Ui.Txt(t, (now + 1) + "日目のごほうびです。休んでも、続きから受けとれます", 31, Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -140, 960, 46); Image hot = null;
            for (int i = 0; i < 7; i++)
            {
                var g = Login.Week[i]; bool big = i == 6, got = i < now; float w = big ? 472 : 226; var c = Ui.Img(t, big ? "card5" : "card4", got ? C(0x7078a0) : Color.white).At(0, 1, 50 + i % 4 * 238, -206 - i / 4 * 318, w, 300); Ui.Img(c.transform, big ? "cardf5" : "cardf4", Color.white).Fill(); Ui.Tag(c.transform, (i + 1) + "日目", 28, i == now ? C(0xe8404f) : C(0x46509a), .5f, 1, 0, 6, 170, 58); var ic = Ui.Img(c.transform, g.icon, got ? C(0x8088a8) : Color.white).At(.5f, .5f, 0, 12, big ? 170 : 126, big ? 170 : 126); Ui.Txt(c.transform, "×" + g.n.ToString("#,0"), big ? 46 : 38, Color.white, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 18, w, 56); if (got) Ui.Txt(c.transform, "済", 80, Ui.Gold, TextAnchor.MiddleCenter, true).At(.5f, .5f, 0, 10, 200, 110); if (i == now) { hot = Ui.Img(c.transform, "pick", Color.white).Fill(-8, -8, -8, -8); }
            }
            Ui.Btn(t, "受けとる", Ui.Orange, () => { Login.Take(S); app.Save(); Sound.Play("win", .7f, 1.2f); PresentBox(); }, 60).At(.5f, 0, 0, 50, 600, 156); var old = tick; tick = dt => { if (old != null) old(dt); Spin(rays, time * 10); if (hot != null) hot.color = new Color(1, 1, 1, .6f + .4f * Mathf.Sin(time * 5)); };
        }
    }
}
