using System;
using System.Collections.Generic;
using System.Linq;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.UI;

namespace Eldrake.Game
{
    /// <summary>キャラストーリー・装備・ログインボーナスの画面。</summary>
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

        // ---------- 装備 ----------
        /// <summary>装備の札。</summary>
        /// <summary>ふつうの装備の絵。武器は、剣・斧などの種類の形で見せる。</summary>
        RawImage GearArt(Transform t, CharmSave c, string id, float size) { var o = Charms.Owner(S, c); return Ui.Pic(t, Ui.Illust(Charms.Art(c, Db.Hero(o != null ? o.id : id ?? S.party[0]).weapon))).At(.5f, .5f, 0, 0, size, size); }
        /// <summary>強化の段の札。絵の左上に重ねる。</summary>
        static void PlusTag(Transform f, CharmSave c, float size) { if (c.plus > 0) Ui.Tag(f, "+" + c.plus, Mathf.RoundToInt(size * .26f), c.plus >= Charms.MaxPlus ? C(0xe8404f) : C(0xe07a10), 0, 1, -size * .1f, size * .08f, size * (c.plus > 9 ? .66f : .54f), size * .37f); }
        void CharmFace(Transform t, CharmSave c, float size, string id = null) { var f = Ui.Img(t, c.relic > 0 ? "card4" : "card" + c.rarity, c.relic > 0 ? RelicBack : Color.white).At(0, .5f, 26, 0, size, size); if (c.relic > 0) RelicArt(Ui.Rect(f.transform, "Art").At(.5f, .5f, 0, size * .06f, size * .8f, size * .8f), c.relic, size * .74f, size * 1.08f, -36); else GearArt(f.transform, c, id, size * .86f).At(.5f, .5f, 0, size * .05f, size * .86f, size * .86f); Ui.Img(f.transform, "cardf" + c.rarity, Color.white).Fill(); Ui.StarRow(f.transform, c.rarity, c.rarity, size * .17f).At(.5f, 0, 0, 8, size * .17f * c.rarity * .88f, size * .17f); PlusTag(f.transform, c, size); }
        static string Subs(CharmSave c) { return string.Join("　", Enumerable.Range(1, c.kind.Length - 1).Select(k => Charms.Effect(c, k)).ToArray()); }
        /// <summary>仲間1人の装備。上で場所（武具・防具・護符）をえらび、下の一覧からつける。</summary>
        void GearList(string id, int slot)
        {
            var h = S.Hero(id); var on = Charms.Of(S, Charms.On(h, slot)); var gear = Charms.GearOf(S, h); var p = Open(); Set("party", 2, new Vector3(0, 5, -15), new Vector3(0, 1, 4), () => { }); Dim(p); Money(p); Head(p, Db.Hero(id).name + "の装備"); Ui.Txt(p, "戦力 " + Growth.Power(S.Member(id)).ToString("#,0"), 38, Ui.Gold, TextAnchor.MiddleRight, true).At(1, 1, -36, -Ui.TopInset - 124, 330, 50); Ui.Txt(p, slot == 1 ? "使える武器：" + Db.Weapons[Db.Hero(id).weapon].name : "所持 " + S.charms.Count + " / " + Charms.Max, 28, Ui.Cream, TextAnchor.MiddleRight, true).At(1, 1, -36, -Ui.TopInset - 176, 330, 40);
            int[] order = { 1, 2, 0 }; for (int k = 0; k < 3; k++)
            {
                int sl = order[k]; var c = Charms.Of(S, Charms.On(h, sl)); var b = Ui.Btn(p, null, sl == slot ? Ui.Orange : C(0x46509a), () => GearList(id, sl)).At(0, 1, 20 + k * 348, -Ui.TopInset - 236, 342, 172); Ui.Txt(b.transform, Charms.SlotName[sl], 32, Color.white, TextAnchor.MiddleLeft, true).At(0, 1, 158, -22, 170, 44);
                if (c != null) { CharmFace(b.transform, c, 122, id); Ui.Txt(b.transform, Charms.Effect(c, 0).Replace(" ", "\n"), 29, Color.white, TextAnchor.UpperLeft, true).At(0, 1, 158, -68, 180, 84); } else { Ui.Img(b.transform, "slot", Color.white).At(0, .5f, 26, 2, 122, 122); Ui.Img(b.transform, Charms.SlotIcon[sl], C(0x8a92c4, .55f)).At(0, .5f, 46, 2, 82, 82); Ui.Txt(b.transform, "なし", 30, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 158, -76, 170, 44); } if (sl == slot) Ui.Img(b.transform, "pick", Color.white).Fill(-4, -4, -4, -4);
            }
            Ui.Txt(p, gear.same > 1 ? Charms.SetText(gear.land, gear.same) : "同じ地方の装備を2つ・3つとそろえると、効果が増えます", gear.same > 1 ? 36 : 30, gear.same > 1 ? Ui.Gold : Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -Ui.TopInset - 420, 1040, 52);
            var junk = S.charms.Where(c => c.rarity == 3 && c.plus == 0 && !c.keep && Charms.Owner(S, c) == null).ToList(); Ui.Btn(p, "もどる", C(0x46509a), () => Detail(id), 38).At(0, 1, 20, -Ui.TopInset - 484, 230, 104); Ui.Btn(p, "★3をまとめて売る（" + junk.Count + "）", junk.Count > 0 ? C(0xc07a28) : C(0x59628c), () => { if (junk.Count == 0) { Ui.Toast("売れる★3の装備はありません"); return; } Dialog("★3の装備を " + junk.Count + "個 売りますか？", "コイン " + junk.Sum(c => Charms.Price(c)).ToString("#,0") + " になります。元には戻せません。", "売る", () => { Sold(id, slot, junk); }); }, 31).At(0, 1, 258, -Ui.TopInset - 484, 440, 104);
            Ui.Btn(p, "おすすめ装備", S.charms.Count > 0 ? Ui.Orange : C(0x59628c), () => { bool did = Charms.Best(S, h); app.Save(); Sound.Play("ok"); GearList(id, slot); Ui.Toast(did ? "いちばん合う組にしました" : "いまの組が、いちばん合っています"); }, 38).At(1, 1, -20, -Ui.TopInset - 484, 352, 104);
            var names = Charms.SortName.ToArray(); names[0] = "この人に合う順"; var fit = S.charms.Where(c => c.slot == slot && Charms.Fits(c, Db.Hero(id))); var all = (S.gearSort == 0 ? fit.OrderByDescending(c => Charms.Score(c, Db.Hero(id))).ToList() : Charms.Sort(fit, S.gearSort)).OrderBy(c => c == on ? 0 : 1).ToList();
            Ui.Txt(p, all.Count + "個　札を押すと、つけかえます", 31, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 36, -Ui.TopInset - 612, 660, 50); SortBtn(p, names, S.gearSort, k => { S.gearSort = k; app.Save(); GearList(id, slot); }).At(1, 1, -20, -Ui.TopInset - 594, 352, 88);
            if (all.Count == 0) { var e = Ui.PanelBox(p).At(.5f, 1, 0, -Ui.TopInset - 710, 960, 500); Ui.Img(e.transform, Charms.SlotIcon[slot], Color.white).At(.5f, 1, 0, -50, 150, 150); Ui.Txt(e.transform, (slot == 1 ? "この人が使える" + Db.Weapons[Db.Hero(id).weapon].name : Charms.SlotName[slot]) + "は、まだありません。\nクエストに勝つと、ときどき手に入ります。\n宝箱の魔物・塔のボス・週替わりの強敵は、\n必ず装備を落とします。", 38, Ui.Cream).Wrap(1.25f).At(.5f, 1, 0, -220, 880, 230); Nav(p, 2); return; }
            var list = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 690), all.Count * 190 + 20);
            for (int i = 0; i < all.Count; i++)
            {
                var c = all[i]; var owner = Charms.Owner(S, c); var row = Ui.Btn(list, null, Color.white, () => { Charms.Equip(S, h, c); app.Save(); Sound.Play("ok"); GearList(id, slot); }, 40, "panel").At(.5f, 1, 0, -8 - i * 190, 1040, 182); if (i < 9) In(row, 1100, 0, i * .03f); var t = row.transform;
                if (c.plus > 0) Ui.Img(t, "flat", C(0xffa030, .2f)).Fill(16, 14, 16, 14); CharmFace(t, c, 142, id); Ui.Ttl(t, Charms.Name(c), c.relic > 0 ? 34 : 40, c.relic > 0 || c.plus > 0 ? Ui.Gold : Color.white, TextAnchor.MiddleLeft).At(0, 1, 188, -22, 440, 54); if (c.relic > 0) Ui.Tag(t, c.rank > 0 ? "特別 +" + c.rank : "特別", 22, C(0xd08a1c), 0, 1, 530, -84, 130, 44); else if (Charms.Quality(c) >= .8f) Ui.Tag(t, "良品", 22, C(0xc0489a), 0, 1, 556, -84, 100, 44); string sub = Subs(c);
                Ui.Txt(t, Charms.Effect(c, 0), 36, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 190, -80, 370, 46); if (sub != "") Ui.Txt(t, sub, sub.Length > 19 ? 24 : 27, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 190, -126, 480, 40);
                Ui.Btn(t, c.plus >= Charms.MaxPlus ? "最大" : "強化", c.plus >= Charms.MaxPlus ? C(0x59628c) : C(0xf0963a), () => Forge(id, slot, c), 34).At(1, .5f, -30, c.plus > 0 ? 20 : 0, 160, c.plus > 0 ? 96 : 104); if (c.plus > 0) Ui.Txt(t, "強化 " + c.plus + "/" + Charms.MaxPlus, 24, Ui.Gold, TextAnchor.MiddleCenter, true).At(1, 0, -44, 25, 132, 32);
                if (owner == null && c.relic == 0 && c.keep) Ui.Img(t, "lock", Color.white).At(1, .5f, -234, 0, 72, 72); else if (owner == null && c.relic == 0) Ui.Btn(t, "売る", C(0x59628c), () => { if (c.rarity >= 4 || c.plus > 0) Dialog("「" + Charms.Name(c) + "」を売りますか？", "コイン " + Charms.Price(c).ToString("#,0") + " になります。元には戻せません。", "売る", () => Sold(id, slot, new List<CharmSave> { c })); else Sold(id, slot, new List<CharmSave> { c }); }, 32).At(1, .5f, -196, 0, 148, 104);
                else if (owner != null) { Ui.Pic(t, Ui.Face(owner.id)).At(1, .5f, -216, 16, 108, 108); Ui.Txt(t, c == on ? "装備中" : Db.Hero(owner.id).name, 25, c == on ? Ui.Gold : Ui.Cream, TextAnchor.MiddleCenter, true).At(1, 0, -180, 14, 180, 38); } if (c == on) Ui.Img(t, "pick", Color.white).Fill(-2, -2, -2, -2);
            }
            Nav(p, 2);
        }
        void Sold(string id, int slot, List<CharmSave> list) { int g = Charms.Sell(S, list); app.Save(); Sound.Play("item"); if (id == null) Items(tab); else GearList(id, slot); Ui.Toast("コイン " + g.ToString("#,0") + " になりました"); }
        /// <summary>装備の強化。コインで+10まで上がる。</summary>
        void Forge(string id, int slot, CharmSave c)
        {
            var back = Ui.Img(root, "flat", C(0x080b1c, .8f), true); back.Fill(-1200, 0, -1200, 0); int cost = Charms.PlusCost(c); bool can = cost > 0 && S.coins >= cost; var rd = Relics.Of(c); var b = Ui.PanelBox(back.transform).At(.5f, .5f, 0, 0, 980, rd != null ? 1080 : 860); var t = b.transform; var f = Ui.Rect(t, "Face").At(.5f, 1, -13, -52, 250, 200); CharmFace(f, c, 200, id); Ui.Ttl(t, Charms.Name(c), 52, Ui.Gold).At(.5f, 1, 0, -264, 900, 66); if (rd != null) { Ui.Txt(t, rd.skill + (c.rank > 0 ? "（重なり +" + c.rank + "）" : ""), 38, C(0xffb870), TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -594, 900, 50); Ui.Txt(t, rd.Text(c.rank), 32, Color.white).Wrap(1.12f).At(.5f, 1, 0, -650, 920, 130); } Ui.Img(t, "line", Color.white).At(.5f, 1, 0, -336, 640, 43);
            for (int i = 0; i < c.kind.Length; i++) { var up = new CharmSave { kind = c.kind, value = c.value, plus = c.plus + 1 }; string now = Charms.Effect(c, i), next = Charms.Effect(up, i); Ui.Txt(t, now + (cost > 0 ? "　→　" + next.Substring(next.LastIndexOf(' ') + 1) : ""), i == 0 ? 42 : 36, i == 0 ? Color.white : Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -396 - i * 62, 900, 56); }
            if (cost > 0) { Ui.Img(t, "coin", Color.white).At(.5f, 0, -190, 226, 60, 60); Ui.Txt(t, cost.ToString("#,0") + "　（所持 " + S.coins.ToString("#,0") + "）", 36, can ? Color.white : C(0xffb0b0), TextAnchor.MiddleLeft, true).At(.5f, 0, 100, 230, 500, 52); } else Ui.Txt(t, "強化は最大です", 38, Ui.Gold, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 230, 700, 52);
            Ui.Btn(t, "とじる", C(0x46509a), () => { UnityEngine.Object.Destroy(back.gameObject); if (id == null) { Items(tab); ItemInfo(c); } else GearList(id, slot); }, 42).At(0, 0, 44, 60, 280, 136); int most = 0; for (int m = S.coins, u = c.plus; u < Charms.MaxPlus && m >= (u + 1) * 400 * (c.rarity - 2); u++) { m -= (u + 1) * 400 * (c.rarity - 2); most++; } Ui.Btn(t, "まとめて", most > 1 ? C(0x9a5af0) : C(0x59628c), () => { if (most < 2) { Ui.Toast(cost == 0 ? "強化は最大です" : "まとめて上げるには、コインが足りません"); return; } Raise("まとめて強化", "coin", S.coins, most, k => "強化 +" + (c.plus + k), k => Enumerable.Range(c.plus + 1, k).Sum() * 400 * (c.rarity - 2), k => { while (k-- > 0) Charms.PlusUp(S, c); app.Save(); Sound.Play("buff"); UnityEngine.Object.Destroy(back.gameObject); Forge(id, slot, c); }); }, 42).At(.5f, 0, 0, 60, 280, 136); Ui.Btn(t, cost == 0 ? "最大" : "+" + (c.plus + 1) + " にする", can ? Ui.Orange : C(0x59628c), () => { if (!Charms.PlusUp(S, c)) { Ui.Toast(cost == 0 ? "強化は最大です" : "コインが足りません。「黄金の宝物庫」などで集まります"); return; } app.Save(); Sound.Play("buff"); UnityEngine.Object.Destroy(back.gameObject); Forge(id, slot, c); }, 42).At(1, 0, -44, 60, 280, 136);
        }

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
