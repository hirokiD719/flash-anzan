using System;
using System.Collections.Generic;
using System.Linq;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.UI;

namespace Eldrake.Game
{
    /// <summary>期間限定イベントの画面: 入口・交換所・イベント召喚・毎日の贈り物。中身は Festival.All を見るので、つぎのイベントでもそのまま使える。</summary>
    public partial class Screens
    {
        /// <summary>いまのイベント。終わっていたら知らせて、ホームへもどる。</summary>
        FestivalDef FesNow() { app.Day(); var f = Festival.Now(S.day); if (f == null) { Home(); Ui.Toast("イベントは終わりました"); } return f; }
        static string FesLeft(FestivalDef f, int day) { int n = f.DaysLeft(day); return n <= 1 ? "今日まで" : "あと" + n + "日"; }
        void FesHead(RectTransform p, FestivalDef f, string s) { Money(p); Head(p, s); Ui.Tag(p, FesLeft(f, S.day), 36, C(0xd8323a), 1, 1, -24, -Ui.TopInset - 126, 236, 80); }
        /// <summary>集めたものの数。</summary>
        void Tama(Transform p, float x, float y) { var b = Ui.Plate(p).At(1, 1, x, y, 236, 78); Ui.Img(b.transform, Festival.Icon(S.fes), Color.white).At(0, .5f, -22, 3, 92, 92); Ui.Txt(b.transform, S.tama.ToString("#,0"), 40, Color.white, TextAnchor.MiddleRight, true).At(1, .5f, -26, 0, 150, 60); }

        /// <summary>ホームに出す、イベントの入口。</summary>
        void FesBanner(RectTransform p, FestivalDef f, float y)
        {
            var b = In(Ui.Btn(p, null, Color.white, Fes, 40, "chap" + f.quests[0].theme).At(.5f, 0, 0, y, 1040, 150), 0, -300, .05f); var t = b.transform; Ui.Img(t, "round", C(f.tint, .55f)).Fill(10, 10, 10, 10);
            var cast = f.Cast; for (int i = 0; i < cast.Length; i++) { var c = Ui.Img(t, "circle", C(0xf3cf74)).At(1, .5f, -30 - (cast.Length - 1 - i) * 118, 0, 122, 122); var m = Ui.Img(c.transform, "circle", Color.Lerp(C(f.tint), C(0x140a20), .5f)).Fill(5, 5, 5, 5); Ui.Pic(m.transform, Ui.Face(cast[i])).At(.5f, .5f, 0, 0, 108, 108); }
            Ui.Ttl(t, f.name, f.name.Length > 9 ? 50 : 62, Color.white, TextAnchor.MiddleLeft).At(0, .5f, 44, 20, 600, 80); Ui.Txt(t, f.tab + "のイベント　" + FesLeft(f, S.day), 30, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, .5f, 48, -42, 560, 42); if (S.fesBoost < Festival.BoostMax) Dot(b, 4, 6);
        }

        /// <summary>イベントの入口。5段のクエストと、交換所・召喚への道。</summary>
        public void Fes()
        {
            var f = FesNow(); if (f == null) return; if (!Festival.Open(S)) { Ui.Toast("第1章の1話をクリアすると、参加できます"); return; }
            var p = Open(); Sound.Music("home"); Set("fes", 5, new Vector3(0, 3.2f, -14.4f), new Vector3(0, .9f, 0), () => { }); Paint(p, f.art); float foot = NavTop + 900 + Spare * .3f, h = Mathf.Min(760 + Spare * .4f, Ui.Height - Ui.TopInset - 330 - foot + 60);
            if (f.dragon != null) Stand(p, f.dragon, 0, foot + 60, h * .86f); Stand(p, f.heroes[0], f.dragon != null ? -300 : -250, foot - 30, f.dragon != null ? h * .84f : h); Stand(p, f.heroes[1], f.dragon != null ? 310 : 250, foot - 30, f.dragon != null ? h * .84f : h, true); if (f.heroes.Length > 2) Stand(p, f.heroes[2], 0, foot - 90, h * .9f); FesHead(p, f, f.name); Tama(p, -24, -Ui.TopInset - 222);
            var b = In(Ui.PanelBox(p).At(.5f, 0, 0, NavTop + 6, 1050, 960), 0, -960); var t = b.transform; Ui.Ttl(t, f.quests[0].chapter, 46, Ui.Gold, TextAnchor.MiddleLeft).At(0, 1, 56, -40, 520, 60); int left = Festival.BoostMax - S.fesBoost; Ui.Tag(t, left > 0 ? "本日" + f.token + "2倍　あと" + left + "回" : "本日の2倍は終了", f.token.Length > 4 ? 26 : 30, left > 0 ? C(0xe8404f) : C(0x59628c), 1, 1, -44, -38, 420, 66);
            for (int i = 0; i < f.quests.Length; i++)
            {
                var q = f.quests[i]; bool open = Festival.TierOpen(S, f, i); string need = i > 0 ? f.quests[i - 1].name : ""; var c = In(Ui.Btn(t, null, open ? Color.white : C(0x767c9a), () => { if (open) QuestDetail(q, false); else Ui.Toast(need + "をクリアすると、挑めます"); }, 40, "chap" + (i > 2 ? 4 : q.theme)).At(.5f, 1, 0, -114 - i * 126, 966, 120), 1100, 0, .05f + i * .04f); var k = c.transform; if (i > 2) Ui.Img(k, "round", C(0xc01830, open ? .38f : .15f)).Fill(8, 8, 8, 8);
                Ui.ElementIcon(k, q.enemyElement, 84).At(0, .5f, 28, 2, 84, 84); Ui.Ttl(k, q.name, 48, Color.white, TextAnchor.MiddleLeft).At(0, .5f, 128, 0, 130, 62); Ui.Txt(k, open ? "Lv." + q.recommended + (i == 3 ? "\n＋覚醒" : i == 4 ? "\n＋覚醒と装備" : "") : need + "クリア\nで開く", 27, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, .5f, 262, 0, 200, 84);
                Ui.Img(k, f.icon, Color.white).At(0, .5f, 462, 0, 76, 76); Ui.Txt(k, "×" + q.tama * (left > 0 ? 2 : 1), 42, left > 0 ? Ui.Gold : Color.white, TextAnchor.MiddleLeft, true).At(0, .5f, 546, 0, 160, 60); Ui.StarRow(k, S.Quest(q.id).stars, 3, 60).At(1, .5f, -34, 0, 164, 60); if (open && S.Quest(q.id).stars == 0) Ui.Tag(k, "NEW", 24, C(0xe8404f), 1, 1, -20, -4, 120, 44);
            }
            bool can = Enumerable.Range(0, f.shop.Length).Any(i => Festival.CanBuy(S, i)); var sb = Ui.Btn(t, f.token + "の交換所", C(0xc07a20), FesShop, f.token.Length > 4 ? 38 : 44).At(0, 0, 44, 46, 470, 150); if (can) Dot(sb); Ui.Btn(t, "イベント召喚", S.summonOpen ? Ui.Orange : C(0x59628c), FesGate, 44).At(1, 0, -44, 46, 470, 150); Nav(p, -1);
        }

        void FesShop()
        {
            var f = FesNow(); if (f == null) return; var p = Open(); Set("fes", 5, new Vector3(0, 3.2f, -14.4f), new Vector3(0, .9f, 0), () => { }); Paint(p, f.art); Dim(p); FesHead(p, f, f.token + "の交換所"); Tama(p, -24, -Ui.TopInset - 242); Ui.Btn(p, "もどる", C(0x46509a), Fes, 40).At(0, 1, 30, -Ui.TopInset - 236, 300, 104);
            var list = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 356), f.shop.Length * 196 + 90);
            for (int i = 0; i < f.shop.Length; i++)
            {
                int no = i; var x = f.shop[i]; int left = x.limit - Festival.Bought(S, i); bool ok = Festival.CanBuy(S, i); var row = In(Ui.PanelBox(list).At(.5f, 1, 0, -8 - i * 196, 1040, 188), 1100, 0, i * .04f); var t = row.transform; var me = x.hero != null ? S.Hero(x.hero) : null;
                if (x.hero != null) { var d = Db.Hero(x.hero); var c = Ui.Img(t, "card" + d.rarity, Color.white).At(0, .5f, 32, 0, 140, 140); Ui.Pic(c.transform, Ui.Face(x.hero)).Fill(5, 5, 5, 5); Ui.Img(c.transform, "cardf" + d.rarity, Color.white).Fill(); } else Ui.Img(t, x.icon, Color.white).At(0, .5f, 44, 0, 116, 116);
                Ui.Ttl(t, x.hero == null ? x.name + " ×" + x.n.ToString("#,0") : me == null ? x.name + "が仲間になる" : me.awaken < Growth.MaxAwaken ? x.name + "の覚醒 +1" : x.name + "（覚醒は最大。マナになる）", x.hero != null && me != null && me.awaken >= Growth.MaxAwaken ? 28 : 42, x.hero != null ? Ui.Gold : Color.white, TextAnchor.MiddleLeft).At(0, 1, 202, -40, 560, 58);
                Ui.Txt(t, left > 0 ? "のこり " + left + "回" : "ぜんぶ交換しました", 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 204, -106, 500, 46);
                var b = Ui.Btn(t, null, ok ? Ui.Orange : C(0x59628c), () => { if (!Festival.Buy(S, no)) { Ui.Toast(left <= 0 ? "ぜんぶ交換しました" : f.token + "が足りません"); return; } bool met = x.hero != null && me == null; app.Save(); Sound.Play("win", .6f, 1.2f); if (met) Joined(x.hero, FesShop); else { FesShop(); Ui.Toast(x.hero != null ? "メイが強くなりました".Replace("メイ", x.name) : x.name + "を受けとりました"); } }).At(1, .5f, -32, 0, 236, 124); Ui.Img(b.transform, f.icon, Color.white).At(0, .5f, 26, 2, 76, 76); Ui.Txt(b.transform, x.cost.ToString(), 44, S.tama >= x.cost || left <= 0 ? Color.white : C(0xffb0b0), TextAnchor.MiddleLeft, true).At(0, .5f, 114, 2, 110, 60);
            }
            Ui.Txt(list, "あまった" + f.token + "は、イベントが終わるとコインになって届きます", 29, Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -20 - f.shop.Length * 196, 1000, 44); Nav(p, -1);
        }

        /// <summary>イベント召喚。背景と、立っている仲間のほかは、ふつうの召喚と同じ。</summary>
        void FesGate()
        {
            if (!S.summonOpen) { Ui.Toast("第2章をクリアすると、竜門がひらきます"); return; } var f = FesNow(); if (f == null) return;
            var p = Open(); Sound.Music("home"); Set("summon", 5, new Vector3(0, 3.2f, -14.4f), new Vector3(0, .9f, 0), () => { }); Paint(p, f.art); var halo = Ui.Img(p, "rays", C(0xffe8a8, .55f)).At(.5f, .5f, 0, GateMid, 1500, 1500);
            Trio(p, f.Cast, true); FesHead(p, f, (f.name.Length > 9 ? f.tab : f.name) + "の召喚"); GateTabs(p, 2); float r5 = Summon.CurrentRate5(S);
            var b = In(Ui.PanelBox(p).At(.5f, 0, 0, NavTop + 6, 1050, 600), 0, -700); var t = b.transform; var star = f.Names(5); Ui.Ttl(t, f.dragon != null ? "いまだけ会える仲間と竜が、出やすい召喚" : "いまだけ会える仲間が、出やすい召喚", 42, Ui.Cream).At(.5f, 1, 0, -44, 960, 54); Ui.Img(t, "line", Color.white).At(.5f, 1, 0, -98, 760, 40); Rates(t, r5);
            Ui.Txt(t, S.fesSure ? "つぎの★5は、かならず" + string.Join("か", star) + "です" : "★5の半分は、" + string.Join("か", star) + "。ちがったら、つぎの★5で必ず", 33, Ui.Gold, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -226, 980, 48); Ui.Txt(t, "★4の半分は、" + string.Join("・", f.Names(4)) + "。同じ仲間は覚醒 +6%\n★5の確率は、ふつうの召喚と共通。課金はありません", 30, Ui.Sub).Wrap(1.1f).At(.5f, 1, 0, -282, 980, 90);
            Pulls(t, true); Nav(p, 3); tick = dt => Spin(halo, time * 6);
        }

        /// <summary>その日はじめてホームに来たときの、贈り物（お年玉など）。</summary>
        void FesGift(FestivalDef f)
        {
            int n = Festival.GiftSize(S); bool first = S.fesLogin == 0; var back = Ui.Img(root, "flat", C(0x080b1c, .8f), true); back.Fill(-1200, 0, -1200, 0); var rays = Ui.Img(back.transform, "rays", C(0xffd98a, .5f)).At(.5f, .5f, 0, 300, 1800, 1800); float foot = 40; Stand(back.rectTransform, f.heroes[0], -190, Ui.Height * .5f + foot, 860); Stand(back.rectTransform, f.heroes[f.heroes.Length - 1], 220, Ui.Height * .5f + foot, 760, true);
            var b = In(Ui.PanelBox(back.transform).At(.5f, .5f, 0, -240, 980, 640), 0, -300); var t = b.transform; Ui.Ttl(t, first ? f.hello : "今日の" + f.gift, f.hello.Length > 11 ? 58 : 66, Ui.Gold).At(.5f, 1, 0, -50, 900, 88); Ui.Img(t, "line", Color.white).At(.5f, 1, 0, -146, 700, 43); Ui.Img(t, "gem", Color.white).At(.5f, 1, -170, -206, 150, 150); Ui.Ttl(t, "×" + n.ToString("#,0"), 84, C(0x9fe0ff), TextAnchor.MiddleLeft).At(.5f, 1, 120, -224, 400, 110);
            Ui.Txt(t, first ? "10回召喚1回ぶんの、" + f.gift + "です" : "イベントの間、毎日とどきます（" + FesLeft(f, S.day) + "）", 34, Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -374, 900, 50); Ui.Btn(t, "受けとる", Ui.Orange, () => { var g = S.presents.Count; Festival.TakeGift(S); if (S.presents.Count > g) Presents.Open(S, S.presents[S.presents.Count - 1]); app.Save(); Sound.Play("win", .7f, 1.2f); Home(); Ui.Toast("竜晶石を " + n.ToString("#,0") + "個 受けとりました"); }, 56).At(.5f, 0, 0, 50, 560, 146);
            var old = tick; tick = dt => { if (old != null) old(dt); Spin(rays, time * 10); };
        }
    }
}
