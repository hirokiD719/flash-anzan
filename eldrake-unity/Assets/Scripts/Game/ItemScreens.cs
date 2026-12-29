using System;
using System.Collections.Generic;
using System.Linq;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.UI;

namespace Eldrake.Game
{
    /// <summary>持ち物の画面。素材・武器・防具・護符を札で切りかえる。武器は種類ごと、防具は地方ごと、護符は効果ごとに並ぶ。</summary>
    public partial class Screens
    {
        bool idle; int tab, armTab = -1; float itemsAt; // いま見ている札、えらんだ武器の種類（-1 はすべて）、一覧をどこまで送ったか
        static readonly string[] armText = { "ふつうに切るのも、ためて突進するのも得意", "1発が重い。ためると、敵をくずしやすい", "手数が多い。すばやく何度も切る", "すこしはなれた所から、まっすぐ突く", "はなれた所から、何本も射る", "はなれた所から、魔法の玉を放つ" };

        void Items(int now, bool top = false)
        {
            if (top || now != tab) itemsAt = 0; tab = now; var p = Open(); Sound.Music("home"); Set("party", 2, new Vector3(0, 5, -15), new Vector3(0, 1, 4), () => { }); Dim(p); Money(p); Head(p, "持ち物"); if (now > 0) Ui.Txt(p, "装備 " + S.charms.Count + " / " + Charms.Max, 34, Ui.Cream, TextAnchor.MiddleRight, true).At(1, 1, -40, -Ui.TopInset - 142, 330, 50);
            string[] n = { "素材", "武器", "防具", "護符" }, ic = { "scale", "weapon0", "shield", "charm" }; int[] slot = { -1, 1, 2, 0 };
            for (int i = 0; i < 4; i++) { int k = i; var b = Ui.Btn(p, null, now == i ? Ui.Orange : C(0x46509a), () => Items(k, true)).At(0, 1, 22 + i * 260, -Ui.TopInset - 236, 254, 108); Ui.Img(b.transform, ic[i], Color.white).At(0, .5f, 22, 2, 66, 66); Ui.Ttl(b.transform, n[i], 42, Color.white).Fill(76, 14, 10, 4); if (now == i) Ui.Img(b.transform, "pick", Color.white).Fill(-4, -4, -4, -4); }
            if (now == 0) Goods(p); else Gears(p, slot[now]); Nav(p, -1);
        }

        class Good { public string icon, name, use, get, go; public int n; public Action act; }
        /// <summary>素材。何に使い、どこで集まるかも見せる。</summary>
        void Goods(RectTransform p)
        {
            Func<string, Action> side = icon => () => { var d = Side.All.FirstOrDefault(x => x.icon == icon); if (d == null || !Side.Open(S)) { cat = 0; Quests(); return; } cat = 1; QuestDetail(BestTier(d), false); }; Func<string, string> place = icon => { var d = Side.All.FirstOrDefault(x => x.icon == icon); return Side.Open(S) && d != null ? "サブクエスト「" + d.name + "」" : "クエストに勝つ"; }; var f = Festival.Open(S) ? Festival.Now(S.day) : null;
            var all = new List<Good> {
                new Good { icon = "gem", name = "竜晶石", n = S.gems, use = "仲間・竜・武器の召喚", get = "クエストの★、ミッション、毎日の贈り物", go = "召喚へ", act = SummonGate },
                new Good { icon = "coin", name = "コイン", n = S.coins, use = "仲間の「武器」と、装備の強化", get = place("coin"), go = "集める", act = side("coin") },
                new Good { icon = "mana", name = "マナ", n = S.mana, use = "仲間の「レベル」を上げる", get = place("mana"), go = "集める", act = side("mana") },
                new Good { icon = "light", name = "輝石", n = S.lights, use = "仲間の「覚醒」", get = place("light"), go = "集める", act = side("light") },
                new Good { icon = "scale", name = "竜鱗", n = S.scales, use = "契約した竜の強化", get = place("scale"), go = "集める", act = side("scale") } };
            if (f != null) all.Insert(0, new Good { icon = f.icon, name = f.token, n = S.tama, use = f.token + "の交換所", get = "イベント「" + f.name + "」", go = "イベントへ", act = Fes });
            var list = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 356), all.Count * 234 + 20);
            for (int i = 0; i < all.Count; i++)
            {
                var g = all[i]; var row = In(Ui.PanelBox(list).At(.5f, 1, 0, -8 - i * 234, 1040, 224), 1100, 0, i * .03f); var t = row.transform; Ui.Img(t, g.icon, Color.white).At(0, .5f, 34, 0, 128, 128); Ui.Ttl(t, g.name, 46, Color.white, TextAnchor.MiddleLeft).At(0, 1, 188, -26, 300, 60); Ui.Txt(t, g.n.ToString("#,0"), 50, Ui.Gold, TextAnchor.MiddleRight, true).At(1, 1, -40, -26, 420, 62);
                Ui.Txt(t, "使う", 27, Ui.Sub, TextAnchor.MiddleLeft, true).At(0, 1, 190, -100, 90, 40); Ui.Txt(t, g.use, 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 276, -100, 540, 42); Ui.Txt(t, "集まる", 27, Ui.Sub, TextAnchor.MiddleLeft, true).At(0, 1, 190, -152, 90, 40); Ui.Txt(t, g.get, g.get.Length > 16 ? 27 : 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 276, -152, 540, 42); Ui.Btn(t, g.go, i == 0 && f != null ? C(0xc02838) : C(0x46509a), g.act, 32).At(1, 0, -32, 28, 200, 104);
            }
        }

        /// <summary>武器・防具・護符。まとまりごとに見出しをつけて並べる。</summary>
        void Gears(RectTransform p, int slot)
        {
            var all = Charms.Sort(S.charms.Where(c => c.slot == slot && (!idle || Charms.Owner(S, c) == null)), S.gearSort); float roof = 356;
            if (slot == 1)
            {
                for (int i = -1; i < 6; i++) { int k = i, m = i < 0 ? all.Count : all.Count(c => (int)Charms.TypeOf(c).Value == k); bool on = armTab == i; var b = Ui.Btn(p, null, on ? Ui.Orange : m == 0 ? C(0x2c3260) : C(0x3a4aa8), () => { armTab = k; Items(1, true); }).At(0, 1, 22 + (i + 1) * 149, -Ui.TopInset - 356, 143, 132); if (i < 0) Ui.Ttl(b.transform, "全部", 40, Color.white).At(.5f, 1, 0, -18, 140, 58); else { Ui.Img(b.transform, "weapon" + i, m == 0 ? C(0x8a92c4) : Color.white).At(0, 1, 12, -16, 62, 62); Ui.Ttl(b.transform, Db.Weapons[(WeaponType)i].name, i == 2 ? 30 : 40, Color.white).At(0, 1, 70, -18, 70, 58); } Ui.Txt(b.transform, m + "本", 28, on ? Color.white : Ui.Gold, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 14, 140, 38); if (on) Ui.Img(b.transform, "pick", Color.white).Fill(-4, -4, -4, -4); }
                roof = 500; if (armTab >= 0) all = all.Where(c => (int)Charms.TypeOf(c).Value == armTab).ToList();
            }
            Ui.Btn(p, "あいている物だけ", idle ? Ui.Orange : C(0x46509a), () => { idle = !idle; Items(tab, true); }, 31).At(0, 1, 22, -Ui.TopInset - roof, 440, 88); SortBtn(p, Charms.SortName, S.gearSort, k => { S.gearSort = k; app.Save(); Items(tab, true); }).At(1, 1, -22, -Ui.TopInset - roof, 352, 88); roof += 98;
            var groups = all.GroupBy(c => slot == 1 ? (int)Charms.TypeOf(c).Value : slot == 2 ? c.land : c.kind[0]).OrderBy(g => g.Key).ToList();
            if (groups.Count == 0) { var e = Ui.PanelBox(p).At(.5f, 1, 0, -Ui.TopInset - roof - 40, 960, 440); Ui.Img(e.transform, slot == 1 && armTab >= 0 ? "weapon" + armTab : Charms.SlotIcon[slot], Color.white).At(.5f, 1, 0, -50, 150, 150); Ui.Txt(e.transform, (slot == 1 && armTab >= 0 ? Db.Weapons[(WeaponType)armTab].name : Charms.SlotName[slot]) + (idle ? "で、あいている物はありません。" : "は、まだありません。") + "\nクエストに勝つと、ときどき手に入ります。", 38, Ui.Cream).Wrap(1.25f).At(.5f, 1, 0, -230, 880, 130); return; }
            if (S.gearSort > 0) // 種類で分けず、えらんだ順に並べる
            {
                var flat = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + roof), Mathf.CeilToInt(all.Count / 4f) * 344 + 30); for (int k = 0; k < all.Count; k++) { var c = all[k]; GearCard(flat, c, () => { itemsAt = flat.anchoredPosition.y; ItemInfo(c); }).At(0, 1, 40 + k % 4 * 252, -14 - k / 4 * 344, 238, 332); }
                flat.anchoredPosition = new Vector2(flat.anchoredPosition.x, itemsAt); return;
            }
            float high = 20; foreach (var g in groups) high += 128 + Mathf.CeilToInt(g.Count() / 4f) * 344; var list = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + roof), high); float y = -8;
            foreach (var g in groups)
            {
                var bar = Ui.Plate(list).At(.5f, 1, 0, y, 1020, 112); var t = bar.transform; string icon = slot == 1 ? "weapon" + g.Key : Charms.SlotIcon[slot], name = slot == 1 ? Db.Weapons[(WeaponType)g.Key].name : slot == 2 ? Charms.LandName[g.Key] : Charms.KindText(g.Key), text = slot == 1 ? armText[g.Key] : slot == 2 ? "そろえると　" + Charms.SetLine(g.Key) : g.Key == (int)CharmKind.Defense ? "受けるダメージがへる護符" : Charms.KindText(g.Key) + "が上がる護符";
                Ui.Img(t, icon, Color.white).At(0, .5f, 26, 2, 84, 84); Ui.Ttl(t, name, 42, Color.white, TextAnchor.MiddleLeft).At(0, 1, 128, -10, 380, 54); Ui.Txt(t, text, 27, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 0, 130, 12, 860, 38);
                if (slot == 1) { var who = S.heroes.Where(h => (int)Db.Hero(h.id).weapon == g.Key).OrderByDescending(h => S.party.Contains(h.id)).ThenByDescending(h => h.level).Take(5).ToList(); if (who.Count == 0) Ui.Txt(t, "使える仲間が、まだいません", 27, C(0xffb0b0), TextAnchor.MiddleRight, true).At(1, 1, -30, -16, 480, 42); else Ui.Txt(t, "使う人　" + string.Join("・", who.Take(4).Select(h => Db.Hero(h.id).name).ToArray()) + (who.Count > 4 ? "ほか" : ""), 27, Ui.Gold, TextAnchor.MiddleRight, true).At(1, 1, -30, -16, 720, 42); }
                y -= 128; int i = 0; foreach (var c0 in g) { var c = c0; var b = GearCard(list, c, () => { itemsAt = list.anchoredPosition.y; ItemInfo(c); }).At(0, 1, 40 + i % 4 * 252, y - i / 4 * 344, 238, 332); i++; } y -= Mathf.CeilToInt(i / 4f) * 344;
            }
            list.anchoredPosition = new Vector2(list.anchoredPosition.x, itemsAt);
        }
        /// <summary>持ち物の札。絵、種類、強化の段、名前、いちばんの効果。つけている人がいれば顔も出す。</summary>
        Button GearCard(Transform parent, CharmSave c, Action click)
        {
            var b = Ui.Btn(parent, null, c.relic > 0 ? RelicBack : Color.white, click, 30, c.relic > 0 ? "card4" : "card" + c.rarity); var t = b.transform; if (c.relic > 0) RelicArt(Ui.Rect(t, "Art").At(.5f, 1, 0, -14, 190, 190), c.relic, 180, 240, -32); else GearArt(t, c, null, 196).At(.5f, 1, 0, -12, 196, 196); Ui.Img(t, "flat", C(0x0f0c30, .72f)).At(.5f, 0, 0, 10, 218, 114); Ui.Img(t, "cardf" + c.rarity, Color.white).Fill();
            Ui.StarRow(t, c.rarity, c.rarity, 28).At(.5f, 0, 0, 122, 28 * .88f * c.rarity, 28); string name = c.slot == 0 ? Charms.KindName(c.kind[0]) : c.relic > 0 ? Relics.Of(c).name : Charms.Name(new CharmSave { slot = c.slot, land = c.land, weapon = c.weapon }); Ui.Txt(t, name, name.Length > 7 ? name.Length > 8 ? 21 : 25 : 30, c.relic > 0 ? Ui.Gold : Color.white, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 72, 218, 42); string v = Charms.Effect(c, 0); Ui.Txt(t, v, v.Length > 9 ? 25 : 30, Ui.Gold, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 24, 218, 42);
            if (c.plus > 0) Ui.Tag(t, "+" + c.plus, 32, c.plus >= Charms.MaxPlus ? C(0xe8404f) : C(0xe07a10), 0, 1, -8, 6, c.plus > 9 ? 100 : 84, 54); var o = Charms.Owner(S, c); if (o != null) { var q = Ui.Img(t, "card4", Color.white).At(1, 1, 8, 8, 86, 86); Ui.Pic(q.transform, Ui.Face(o.id)).Fill(4, 4, 4, 4); Ui.Img(q.transform, "cardf4", Color.white).Fill(); } else if (c.relic > 0) Ui.Tag(t, "特別", 24, C(0xd08a1c), 1, 1, 6, 6, 92, 48); if (c.keep) Ui.Img(t, "lock", Color.white).At(1, 0, -10, 134, 52, 52); return b;
        }

        /// <summary>1つの装備のくわしい説明。つける人もここでえらべる。</summary>
        void ItemInfo(CharmSave c)
        {
            var back = Ui.Img(root, "flat", C(0x080b1c, .84f), true); back.Fill(-1200, 0, -1200, 0); Action shut = () => UnityEngine.Object.Destroy(back.gameObject); var owner = Charms.Owner(S, c); var rd = Relics.Of(c); var type = Charms.TypeOf(c);
            var who = S.heroes.Where(h => Charms.Fits(c, Db.Hero(h.id))).OrderByDescending(h => h == owner).ThenByDescending(h => S.party.Contains(h.id)).ThenByDescending(h => h.level).Take(21).ToList(); int rows = Mathf.Max(1, Mathf.CeilToInt(who.Count / 7f)); float note = rd != null ? 240 : c.land > 0 ? 110 : 20, high = 372 + note + 80 + rows * 142 + 220;
            var box = Ui.PanelBox(back.transform).At(.5f, .5f, 0, 0, 1040, high); var t = box.transform; var f = Ui.Rect(t, "Face").At(0, 1, 30, -50, 290, 270); CharmFace(f, c, 250); string name = Charms.Name(c); Ui.Ttl(t, name, name.Length > 10 ? 42 : 50, Ui.Gold, TextAnchor.MiddleLeft).At(0, 1, 340, -52, 670, 64);
            if (type != null) Ui.Img(t, "weapon" + (int)type.Value, Color.white).At(0, 1, 338, -120, 60, 60); else Ui.Img(t, Charms.SlotIcon[c.slot], Color.white).At(0, 1, 338, -120, 60, 60); Ui.Txt(t, type != null ? Db.Weapons[type.Value].name + "を使う仲間だけ" : "だれでもつけられる" + Charms.SlotName[c.slot], 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 410, -126, 600, 48);
            for (int i = 0; i < c.kind.Length; i++) Ui.Txt(t, Charms.Effect(c, i), i == 0 ? 44 : 33, i == 0 ? Ui.Gold : Color.white, TextAnchor.MiddleLeft, true).At(0, 1, 340, i == 0 ? -190 : -200 - i * 48, 650, i == 0 ? 56 : 44); float y = -346; Ui.Img(t, "line", Color.white).At(.5f, 1, 0, y, 760, 40); y -= 46;
            if (rd != null) { Ui.Ttl(t, rd.skill + (c.rank > 0 ? "（重なり +" + c.rank + "）" : ""), 40, C(0xffb870)).At(.5f, 1, 0, y, 940, 54); Ui.Txt(t, rd.Text(c.rank), 32, Color.white).Wrap(1.12f).At(.5f, 1, 0, y - 62, 960, 130); }
            else if (c.land > 0) Ui.Txt(t, Charms.LandName[c.land] + "の装備をそろえると、さらに\n" + Charms.SetLine(c.land), 30, Ui.Cream).Wrap(1.2f).At(.5f, 1, 0, y, 960, 90);
            y -= note; Ui.Txt(t, who.Count == 0 ? "この武器を使う仲間が、まだいません" : owner != null ? "いま " + Db.Hero(owner.id).name + " がつけています" : "つける人をえらぶ", 34, Ui.Gold, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, y, 900, 48); y -= 66;
            for (int i = 0; i < who.Count; i++)
            {
                var h = who[i]; bool on = h == owner; int row = i / 7, wide = Mathf.Min(7, who.Count - row * 7); var d = Db.Hero(h.id); var b = Ui.Btn(t, null, Color.white, () => { Charms.Equip(S, h, c); app.Save(); Sound.Play("ok"); shut(); Items(tab); ItemInfo(c); Ui.Toast(on ? d.name + "から外しました" : d.name + "につけました"); }, 30, "card" + d.rarity).At(.5f, 1, (i % 7 - (wide - 1) / 2f) * 138, y - row * 142, 130, 134);
                Ui.Pic(b.transform, Ui.Face(h.id)).Fill(5, 5, 5, 5); Ui.Img(b.transform, "cardf" + d.rarity, Color.white).Fill(); if (on) { Ui.Img(b.transform, "pick", Color.white).Fill(-6, -6, -6, -6); Ui.Tag(b.transform, "外す", 24, C(0xe0405a), .5f, 0, 0, -8, 90, 44); }
            }
            bool sell = owner == null && rd == null && !c.keep; if (rd == null) Ui.Btn(t, c.keep ? "保護中" : "保護する", c.keep ? Ui.Orange : C(0x46509a), () => { c.keep = !c.keep; app.Save(); Sound.Play("ok"); shut(); Items(tab); ItemInfo(c); Ui.Toast(c.keep ? "売れないように保護しました" : "保護を外しました"); }, 28).At(1, 1, -36, -122, 190, 84); Ui.Btn(t, "とじる", C(0x46509a), shut, 42).At(0, 0, 44, 52, 300, 128); Ui.Btn(t, "売る", sell ? C(0xc07a28) : C(0x59628c), () => { if (!sell) { Ui.Toast(rd != null ? "特別な武器は売れません" : c.keep ? "保護している装備は売れません" : "つけている装備は売れません"); return; } shut(); Dialog("「" + name + "」を売りますか？", "コイン " + Charms.Price(c).ToString("#,0") + " になります。元には戻せません。", "売る", () => Sold(null, 0, new List<CharmSave> { c })); }, 42).At(.5f, 0, 0, 52, 300, 128);
            Ui.Btn(t, c.plus >= Charms.MaxPlus ? "強化は最大" : "強化する", c.plus >= Charms.MaxPlus ? C(0x59628c) : Ui.Orange, () => { shut(); Forge(null, c.slot, c); }, c.plus >= Charms.MaxPlus ? 34 : 42).At(1, 0, -44, 52, 300, 128);
        }
    }
}
