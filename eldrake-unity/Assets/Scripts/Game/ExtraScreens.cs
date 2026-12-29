using System;
using System.Collections.Generic;
using System.Linq;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.UI;

namespace Eldrake.Game
{
    /// <summary>探索隊・図鑑・ボス連戦の画面。</summary>
    public partial class Screens
    {
        static long Clock { get { return DateTimeOffset.UtcNow.ToUnixTimeSeconds(); } }
        static string Wait(long s) { return s >= 3600 ? "あと" + s / 3600 + "時間" + s % 3600 / 60 + "分" : s >= 60 ? "あと" + s / 60 + "分" : "あと" + s + "秒"; }

        // ---------- 探索隊 ----------
        void TripList()
        {
            var p = Open(); Sound.Music("home"); Set("party", 2, new Vector3(0, 5, -15), new Vector3(0, 1, 4), () => { }); Dim(p); Money(p); Head(p, "探索隊"); long now = Clock; int back = Trips.BackCount(S, now);
            Ui.Txt(p, "出ている隊 " + S.trips.Count + " / " + Trips.Slots(S), 36, Ui.Cream, TextAnchor.MiddleRight, true).At(1, 1, -40, -Ui.TopInset - 142, 380, 50);
            Ui.Btn(p, "もどる", C(0x46509a), Home, 40).At(0, 1, 30, -Ui.TopInset - 236, 260, 104); Ui.Txt(p, "編成していない仲間が、素材を集めてきます", 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 316, -Ui.TopInset - 262, 740, 50);
            var list = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 356), Trips.Places.Length * 238 + 20); var waits = new List<KeyValuePair<TripSave, Text>>();
            for (int i = 0; i < Trips.Places.Length; i++)
            {
                int k = i; var d = Trips.Places[i]; var trip = S.trips.FirstOrDefault(x => x.place == k); bool done = trip != null && Trips.Back(trip, now); var row = In(Ui.Img(list, "chap" + d.theme, trip == null ? Color.white : C(0xb8bce0), true).At(.5f, 1, 0, -8 - i * 238, 1040, 226), 1100, 0, i * .04f); var t = row.transform;
                Ui.Img(t, "glow", C(0x0b0924, .6f)).At(0, .5f, 0, 0, 200, 200); Ui.Img(t, d.icon, Color.white).At(0, .5f, 30, 2, 128, 128); Ui.Ttl(t, d.name, 48, Color.white, TextAnchor.MiddleLeft).At(0, 1, 182, -26, 560, 64); Ui.Txt(t, d.text, 34, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 184, -92, 300, 46);
                if (trip == null) { Ui.ElementIcon(t, d.element, 54).At(0, 0, 182, 26, 54, 54); Ui.Txt(t, Elements.Name(d.element) + "属性の仲間が得意", 29, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 0, 246, 32, 420, 42); Ui.Btn(t, "えらぶ", S.trips.Count < Trips.Slots(S) ? Ui.Orange : C(0x59628c), () => { if (S.trips.Count >= Trips.Slots(S)) Ui.Toast(Trips.Slots(S) < 3 ? "いま出せるのは2隊まで。物語が進むと3隊になります" : "出せるのは3隊までです"); else if (Trips.Free(S, k).Count == 0) Ui.Toast("行ける仲間がいません。編成中の仲間は行けません"); else { picked.Clear(); TripPick(k); } }, 40).At(1, .5f, -34, 0, 250, 118); continue; }
                for (int j = 0; j < trip.who.Count; j++) { var f = Ui.Img(t, "card" + Db.Hero(trip.who[j]).rarity, Color.white).At(0, 0, 182 + j * 84, 12, 76, 76); Ui.Pic(f.transform, Ui.Face(trip.who[j])).Fill(4, 4, 4, 4); Ui.Img(f.transform, "cardf" + Db.Hero(trip.who[j]).rarity, Color.white).Fill(); }
                if (done) Ui.Btn(t, "むかえる", Ui.Orange, () => { var r = Trips.Take(S, trip, Clock, new System.Random()); if (r == null) return; app.Save(); Sound.Play("win", .7f, 1.2f); TripList(); TripGot(trip, r); }, 42).At(1, .5f, -34, 0, 280, 124);
                else { Ui.Ttl(t, "探索中", 40, Ui.Gold).At(1, 1, -34, -46, 300, 52); waits.Add(new KeyValuePair<TripSave, Text>(trip, Ui.Txt(t, Wait(Trips.Left(trip, now)), 36, Color.white, TextAnchor.MiddleCenter, true).At(1, 1, -34, -106, 300, 50))); }
            }
            Nav(p, -1); float a = 0; tick = dt => { if ((a += dt) < 1) return; a = 0; long c = Clock; if (Trips.BackCount(S, c) != back) { TripList(); return; } foreach (var w in waits) w.Value.text = Wait(Trips.Left(w.Key, c)); };
        }
        readonly List<string> picked = new List<string>(); int tripTime = 2;
        /// <summary>行く仲間と、時間をえらぶ。</summary>
        void TripPick(int place)
        {
            var d = Trips.Places[place]; var free = Trips.Free(S, place); picked.RemoveAll(id => free.All(h => h.id != id)); var p = Open(); Set("party", 2, new Vector3(0, 5, -15), new Vector3(0, 1, 4), () => { }); Dim(p); Money(p); Head(p, d.name);
            var b = Ui.PanelBox(p).At(.5f, 1, 0, -Ui.TopInset - 236, 1040, 430); var t = b.transform; Ui.Txt(t, "仲間は3人まで。" + Elements.Name(d.element) + "属性だと、成果と大成功が増えます", 31, Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -34, 980, 44);
            for (int i = 0; i < 3; i++) { int k = i; var c = Ui.Btn(t, Trips.Hours[i] + "時間", tripTime == i ? Ui.Orange : C(0x46509a), () => { tripTime = k; TripPick(place); }, 42).At(.5f, 1, (i - 1) * 326, -90, 314, 106); if (tripTime == i) Ui.Img(c.transform, "pick", Color.white).Fill(-4, -4, -4, -4); }
            Ui.Img(t, d.icon, Color.white).At(0, 1, 54, -214, 84, 84); Ui.Txt(t, picked.Count == 0 ? "仲間をえらんでください" : "+" + Trips.Expect(S, place, tripTime, picked).ToString("#,0") + (place == 4 ? "　装備 " + new[] { "20%", "60%", "かならず" }[tripTime] : ""), picked.Count == 0 ? 36 : 46, picked.Count == 0 ? Ui.Cream : Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 156, -226, 560, 60); if (picked.Count > 0) Ui.Txt(t, "大成功 " + Mathf.RoundToInt(Trips.Great(place, picked) * 100) + "%", 36, Color.white, TextAnchor.MiddleRight, true).At(1, 1, -54, -230, 300, 52);
            Ui.Btn(t, "もどる", C(0x46509a), TripList, 40).At(0, 0, 40, 30, 270, 110); Ui.Btn(t, "おまかせ", C(0x9a5af0), () => { picked.Clear(); picked.AddRange(free.Take(3).Select(h => h.id)); Sound.Play("ok"); TripPick(place); }, 40).At(.5f, 0, -50, 30, 290, 110); Ui.Btn(t, "出発！", picked.Count > 0 ? Ui.Orange : C(0x59628c), () => { if (picked.Count == 0) { Ui.Toast("行く仲間をえらんでください"); return; } if (!Trips.Go(S, place, tripTime, picked, Clock)) return; app.Save(); Sound.Play("ok"); Sound.Voice(picked[0], "start", 2); TripList(); Ui.Toast(Trips.Hours[tripTime] + "時間後に帰ってきます"); }, 48).At(1, 0, -40, 30, 330, 110);
            var list = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 690), Mathf.CeilToInt(free.Count / 4f) * 294 + 30); for (int i = 0; i < free.Count; i++) { string id = free[i].id; bool on = picked.Contains(id); var c = HeroCard(list, id, on ? 2 : 0, () => { if (on) picked.Remove(id); else if (picked.Count >= 3) { Ui.Toast("3人までです"); return; } else picked.Add(id); TripPick(place); }).At(0, 1, 40 + i % 4 * 252, -14 - i / 4 * 294, 238, 280); if (Db.Hero(id).element == d.element) Ui.Tag(c.transform, "得意", 24, C(0x2fa868), 1, 1, 6, 0, 100, 50); }
            Nav(p, -1);
        }
        void TripGot(TripSave trip, TripReward r)
        {
            var back = Ui.Img(root, "flat", C(0x080b1c, .82f), true); back.Fill(-1200, 0, -1200, 0); var rays = Ui.Img(back.transform, "rays", C(0xffe08a, r.great ? .5f : .25f)).At(.5f, .5f, 0, 60, 1800, 1800); var t = In(Ui.PanelBox(back.transform).At(.5f, .5f, 0, 0, 960, r.charm != null ? 1010 : 820), 0, -300).transform; Ui.Ttl(t, r.great ? "大成功！" : "おかえり！", 70, Ui.Gold).At(.5f, 1, 0, -46, 860, 92); Ui.Img(t, "line", Color.white).At(.5f, 1, 0, -140, 640, 43);
            for (int i = 0; i < trip.who.Count; i++) { var d = Db.Hero(trip.who[i]); var f = Ui.Img(t, "card" + d.rarity, Color.white).At(.5f, 1, (i - (trip.who.Count - 1) / 2f) * 210, -204, 190, 190); Ui.Pic(f.transform, Ui.Face(d.id)).Fill(7, 7, 7, 7); Ui.Img(f.transform, "cardf" + d.rarity, Color.white).Fill(); }
            Ui.Img(t, r.place.icon, Color.white).At(.5f, 1, -150, -424, 96, 96); Ui.Txt(t, "+" + r.n.ToString("#,0"), 60, Color.white, TextAnchor.MiddleLeft, true).At(.5f, 1, 100, -434, 380, 76); Ui.Txt(t, r.bondUps.Count > 0 ? "親密度アップ！　" + string.Join("　", r.bondUps.ToArray()) : "行った仲間の親密度が上がりました", 31, Ui.Gold, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -536, 880, 46);
            if (r.charm != null) { var cb = Ui.Plate(t).At(.5f, 1, 0, -600, 620, 176); CharmFace(cb.transform, r.charm, 132); Ui.Txt(cb.transform, r.charmSold > 0 ? "いっぱいで売却" : "装備を発見！", 30, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 186, -24, 420, 42); Ui.Txt(cb.transform, Charms.Name(r.charm) + "\n" + (r.charmSold > 0 ? "コイン +" + r.charmSold : Charms.Effect(r.charm, 0)), 32, Color.white, TextAnchor.UpperLeft, true).Wrap(1.15f).At(0, 1, 186, -70, 420, 92); }
            Ui.Btn(t, "受けとる", Ui.Orange, () => UnityEngine.Object.Destroy(back.gameObject), 50).At(.5f, 0, 0, 50, 480, 136); Sound.Voice(trip.who[0], "win", 2); var old = tick; tick = dt => { if (old != null) old(dt); if (rays != null) Spin(rays, time * 10); };
        }

        // ---------- 図鑑 ----------
        int albumTab;
        void AlbumList(int now) { if (now == 3) App.Need(string.Join(" ", Db.Enemies.Where(e => Album.Has(S, "e_" + e.id)).Select(e => Models.File(e)).Distinct().ToArray()), () => ShowAlbum(3)); else ShowAlbum(now); }
        void ShowAlbum(int now)
        {
            albumTab = now; Album.Note(S); var p = Open(); Sound.Music("home"); Set("party", 2, new Vector3(0, 5, -15), new Vector3(0, 1, 4), () => { }); Dim(p); Money(p); Head(p, "図鑑"); string[] n = { "仲間", "竜", "装備", "敵" }, ic = { "party", "summon", "shield", "hunt" };
            for (int i = 0; i < 4; i++) { int k = i; var b = Ui.Btn(p, null, now == i ? Ui.Orange : C(0x46509a), () => AlbumList(k)).At(0, 1, 22 + i * 260, -Ui.TopInset - 236, 254, 108); Ui.Img(b.transform, ic[i], Color.white).At(0, .5f, 22, 2, 66, 66); Ui.Ttl(b.transform, n[i], 42, Color.white).Fill(76, 14, 10, 4); if (now == i) Ui.Img(b.transform, "pick", Color.white).Fill(-4, -4, -4, -4); }
            // まだの物は、名前をふせて影だけ見せる
            var all = new List<Page>(); if (now == 0) foreach (var d in Db.Heroes.OrderByDescending(d => d.rarity)) all.Add(new Page { name = d.name, face = d.id, rarity = d.rarity, own = S.Hero(d.id) != null, act = () => { if (S.Hero(d.id) != null) Look(d.id); else Ui.Toast(d.fes != null ? "期間限定のイベントで出会えます" : "召喚で出会えます"); } });
            if (now == 1) foreach (var d in Db.Dragons) all.Add(new Page { name = d.name, face = d.id, rarity = d.rarity, own = S.DragonOf(d.id) != null, act = () => Ui.Toast(S.DragonOf(d.id) != null ? Elements.Name(d.element) + "属性の竜　" + d.name : d.id == "vulka" ? "第1章で契約できます" : "召喚で契約できます") });
            if (now == 2) foreach (var key in Album.Gear) { int no = key[key.Length - 1] - '0'; string name = key.StartsWith("relic") ? Relics.Of(no).name : key.StartsWith("amu") ? Charms.KindName(no) : Charms.Name(new CharmSave { slot = key[0] == 'a' ? 1 : 2, land = key[key.IndexOf('_') > 0 ? 3 : 4] - '0', weapon = key[0] == 'a' ? no + 1 : 0 }); bool own = Album.Has(S, key); all.Add(new Page { name = name, art = key, rarity = key.StartsWith("relic") ? 5 : 4, own = own, act = () => Ui.Toast(own ? name : key.StartsWith("relic") ? "武器の召喚で手に入ります" : "クエストや強敵が落とします") }); }
            if (now == 3) foreach (var e in Db.Enemies.OrderBy(e => e.boss ? 1 : 0)) all.Add(new Page { name = e.name, face = e.id, rarity = e.boss ? 5 : 3, own = Album.Has(S, "e_" + e.id), act = () => Ui.Toast(Album.Has(S, "e_" + e.id) ? e.name + (e.boss ? "　（ボス）" : "") : "まだ、たおしていません") });
            int have = all.Count(x => x.own); Ui.Txt(p, "あつめた数 " + have + " / " + all.Count, 36, Ui.Gold, TextAnchor.MiddleRight, true).At(1, 1, -40, -Ui.TopInset - 142, 420, 50); var bar = Ui.Img(p, "bar", Color.white).At(.5f, 1, 0, -Ui.TopInset - 360, 1036, 44); if (have > 0) Ui.Bar(Ui.Img(Ui.Rect(bar.transform, "In").Fill(7, 8, 7, 8), "fill", Ui.Gold), Mathf.Max(.03f, have / (float)all.Count));
            var list = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 416), Mathf.CeilToInt(all.Count / 4f) * 284 + 30);
            for (int i = 0; i < all.Count; i++)
            {
                var g = all[i]; var b = Ui.Btn(list, null, g.own ? Color.white : C(0x3a4070), () => g.act(), 30, "card" + g.rarity).At(0, 1, 40 + i % 4 * 252, -14 - i / 4 * 284, 238, 270); var t = b.transform; if (g.own || g.face != null && now < 2) { var pic = Ui.Pic(t, g.face != null ? Ui.Face(g.face) : Ui.Illust(g.art)).At(.5f, 1, 0, -10, 196, 196); if (!g.own) pic.color = new Color(.05f, .06f, .16f, .92f); } else Ui.Img(t, "lock", C(0xa0a8d8, .7f)).At(.5f, 1, 0, -58, 84, 84);
                Ui.Img(t, "flat", C(0x0f0c30, .72f)).At(.5f, 0, 0, 10, 218, 54); Ui.Img(t, "cardf" + g.rarity, g.own ? Color.white : C(0x7a80a8)).Fill(); string s = g.own ? g.name : "？？？"; Ui.Txt(t, s, s.Length > 8 ? 22 : s.Length > 6 ? 26 : 31, g.own ? Color.white : Ui.Sub, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 16, 218, 42);
            }
            Nav(p, -1);
        }
        class Page { public string name, face, art; public int rarity; public bool own; public Action act; }

        // ---------- ボス連戦 ----------
        /// <summary>いまの隊に合う段。</summary>
        QuestDef BestRush() { int pw = S.PartyPower(); return Rush.All[!Rush.Open(S, 2) || pw < 12000 ? 0 : pw < 19000 ? 1 : 2]; }
        void RushRanks(RectTransform p, QuestDef q)
        {
            uint[] col = { 0x3a86e0, 0xe08a20, 0xd83a5a }; for (int i = 0; i < 3; i++)
            {
                int k = i + 1; bool on = q.rush == k, open = Rush.Open(S, k); var b = Ui.Btn(p, null, !open ? C(0x2c3260) : on ? C(col[i]) : Color.Lerp(C(col[i]), C(0x1c2250), .6f), () => { if (open) QuestDetail(Rush.All[k - 1], false); else Ui.Toast(Rush.GateName(k) + "をクリアすると挑戦できます"); }).At(0, 0, 18 + i * 350, NavTop + 892, 344, 124); Ui.Ttl(b.transform, Rush.RankName[i], 44, open ? Color.white : C(0x8a92c4)).At(.5f, 1, 0, -12, 300, 54);
                if (open) Ui.StarRow(b.transform, S.Quest("rush" + k).stars, 3, 44).At(.5f, 0, 0, 16, 120, 44); else Ui.Img(b.transform, "lock", Color.white).At(.5f, 0, 0, 14, 48, 48); if (on) Ui.Img(b.transform, "pick", Color.white).Fill(-4, 0, -4, -4);
            }
        }
    }
}
