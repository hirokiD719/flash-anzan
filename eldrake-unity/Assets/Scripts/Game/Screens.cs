using System;
using System.Collections.Generic;
using System.Linq;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.UI;

namespace Eldrake.Game
{
    /// <summary>タイトル・ホーム・クエスト・仲間・召喚・会話・結果の画面。うしろに3Dの舞台を置く。</summary>
    public class Screens
    {
        bool greeted;     // 起動して最初のホームでは、タイトルの主題歌をそのまま流す
        readonly App app; RectTransform root; Stage stage; Fx fx; readonly List<Rig> actors = new List<Rig>(); readonly List<UnitState> poses = new List<UnitState>(); float time; string setName = ""; Action<float> tick; bool hardTab; int pickSlot = -1; Vector3 camPos, camLook; bool camSnap;
        SaveData S { get { return app.save; } }
        public Screens(App app) { this.app = app; }
        static Color C(uint c, float a = 1) { return Ui.C(c, a); }

        // ---------- 画面の土台 ----------
        RectTransform Open() { if (root != null) { root.gameObject.SetActive(false); UnityEngine.Object.Destroy(root.gameObject); } tick = null; root = Ui.Rect(Ui.Frame, "Screen").Fill(); return root; }
        public void Leave() { if (root != null) { root.gameObject.SetActive(false); UnityEngine.Object.Destroy(root.gameObject); root = null; } tick = null; ClearSet(); }
        void ClearSet() { foreach (var a in actors) a.Destroy(); actors.Clear(); poses.Clear(); if (stage != null) stage.Destroy(); stage = null; if (fx != null) fx.Destroy(); fx = null; setName = ""; }
        /// <summary>うしろの3Dの舞台。同じ内容なら作りなおさない。</summary>
        void Set(string name, int theme, Vector3 cam, Vector3 look, Action build)
        {
            camPos = cam; camLook = look; camSnap = setName != name; if (setName == name) return; ClearSet(); setName = name; stage = new Stage(theme); stage.BuildIsland(7); fx = new Fx(app.cam); build(); stage.Atmosphere(app.cam, app.sun, 26, 60); app.cam.fieldOfView = 34;
        }
        Rig Put(Rig r, float x, float z, float turn, float scale = 1, UnitState pose = UnitState.Idle) { r.root.SetParent(stage.root, false); r.root.localPosition = new Vector3(x, 0, z); r.root.localRotation = Quaternion.Euler(0, turn, 0); r.root.localScale = Vector3.one * scale; actors.Add(r); poses.Add(pose); return r; }

        public void Tick(float dt)
        {
            time += dt; for (int i = 0; i < actors.Count; i++) RigAnim.Pose(actors[i], poses[i], .5f, time + i * 1.7f, 0, 0, Mathf.Min(1, dt * 12));
            if (fx != null) { fx.Tick(dt); if (UnityEngine.Random.value < dt * 5) fx.Rise(new Vector3(0, .1f, 0), C(stage.theme.glow), 1, 5); }
            float k = camSnap ? 1 : Mathf.Min(1, dt * 6); camSnap = false; var t = app.cam.transform; t.position = Vector3.Lerp(t.position, camPos + new Vector3(Mathf.Sin(time * .3f) * .15f, Mathf.Sin(time * .4f) * .08f, 0), k); t.rotation = Quaternion.Slerp(t.rotation, Quaternion.LookRotation(camLook - camPos), k); app.sun.transform.position = Vector3.zero; if (tick != null) tick(dt);
        }

        void Money(RectTransform p)
        {
            float top = -Ui.TopInset; string[] names = { "竜晶石", "コイン", "マナ" }; int[] v = { S.gems, S.coins, S.mana }; uint[] col = { 0x7fd4ff, 0xffd36b, 0xc59bff };
            for (int i = 0; i < 3; i++) { var b = Ui.Img(p, "round", C(0x141b40, .86f)).At(0, 1, 24 + i * 348, top - 20, 336, 76); var dot = Ui.Img(b.transform, "circle", C(col[i])).At(0, .5f, 18, 0, 34, 34); Ui.Img(dot.transform, "circle", C(0xffffff, .55f)).At(.5f, .5f, -5, 6, 12, 12); Ui.Txt(b.transform, names[i], 28, Ui.Sub, TextAnchor.MiddleLeft).At(0, .5f, 64, 0, 120, 60); Ui.Txt(b.transform, v[i].ToString("#,0"), 36, Color.white, TextAnchor.MiddleRight).At(1, .5f, -22, 0, 200, 60); }
        }
        void Nav(RectTransform p, int now)
        {
            float h = 150 + Ui.BottomInset; var bar = Ui.Img(p, "flat", C(0x121940, .97f), true); var r = bar.rectTransform; r.anchorMin = Vector2.zero; r.anchorMax = new Vector2(1, 0); r.pivot = new Vector2(.5f, 0); r.sizeDelta = new Vector2(2400, h); r.anchoredPosition = Vector2.zero; string[] n = { "ホーム", "クエスト", "仲間", "召喚" }; Action[] act = { Home, Quests, () => Party(), SummonGate };
            for (int i = 0; i < 4; i++) { var b = Ui.Btn(p, n[i], i == now ? Ui.Gold : C(0x2b387c), act[i], 40).At(0, 0, 24 + i * 260, Ui.BottomInset + 18, 250, 114); }
        }
        Text Head(RectTransform p, string s) { return Ui.Txt(p, s, 60, Color.white, TextAnchor.MiddleLeft, true).At(0, 1, 40, -Ui.TopInset - 116, 900, 90); }
        float NavTop { get { return 168 + Ui.BottomInset; } }

        // ---------- タイトル ----------
        public void Title()
        {
            var p = Open(); Sound.Music("title"); Set("title", 5, new Vector3(0, 2.4f, -13.5f), new Vector3(0, 2.5f, 0), () => { Put(Models.Dragon(Db.Dragons[0]), .5f, 1.2f, 198, 1.55f); Put(Models.Hero(Db.Hero("allen")), -1.35f, -1.8f, 168, 1.05f); });
            Ui.Img(p, "fade", C(0x1b1140, .75f)).At(.5f, 1, 0, 0, 2400, 720); Ui.Txt(p, "エルドレイク", 150, Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -Ui.TopInset - 170, 1080, 170); Ui.Txt(p, "竜契の四翼", 66, Ui.Gold, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -Ui.TopInset - 350, 1080, 80);
            var start = Ui.Txt(p, "画面をタップして はじめる", 50, Color.white, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, Ui.BottomInset + 260, 1080, 80); var hit = Ui.Btn(p, null, new Color(0, 0, 0, 0), Home, 30, "flat"); hit.Fill(-1200, 0, -1200, 0); tick = dt => start.color = new Color(1, 1, 1, .6f + .4f * Mathf.Sin(time * 3.5f));
        }

        // ---------- ホーム ----------
        public void Home()
        {
            var p = Open(); Sound.Music(greeted ? "home" : "title"); greeted = true; Set("home:" + string.Join(",", S.party.Select(x => x + S.Hero(x).dragon).ToArray()), 0, new Vector3(0, 3.0f, -12.6f), new Vector3(0, .72f, 0), () =>
            {
                float[] x = { -.47f, .52f, -1.36f, 1.42f }, z = { -2.4f, -2.2f, -1.3f, -1.2f }, a = { 170, 188, 160, 200 }; for (int i = 0; i < S.party.Count; i++) Put(Models.Hero(Db.Hero(S.party[i])), x[i], z[i], a[i]);
                var d = S.party.Select(q => S.Hero(q).dragon).FirstOrDefault(q => q != ""); if (d != null) Put(Models.Dragon(Db.Dragon(d)), .3f, 3.4f, 196, 1.3f);
            });
            Money(p); Ui.Txt(p, "エルドレイク", 66, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 40, -Ui.TopInset - 120, 700, 90); int next = NextQuest(); var q0 = Db.Quests[next];
            Ui.Btn(p, S.muted ? "音 なし" : "音 あり", C(0x2b387c, .9f), () => { app.ToggleMute(); Home(); }, 32).At(1, 1, -24, -Ui.TopInset - 124, 190, 84); Ui.Btn(p, "データ消去", C(0x2b387c, .9f), ConfirmReset, 28).At(1, 1, -230, -Ui.TopInset - 124, 190, 84);
            var lead = Db.Hero(S.party[0]); var say = Ui.PanelBox(p, .9f).At(.5f, 0, 0, NavTop + 262, 1000, 130); Ui.Txt(say.transform, lead.name + "「" + lead.quote + "」", 38, Ui.Cream).Fill(30, 0, 30, 0);
            var go = Ui.Btn(p, null, Ui.Orange, () => { hardTab = false; QuestDetail(next, false); }).At(.5f, 0, 0, NavTop + 30, 1000, 210); Ui.Txt(go.transform, "冒険へ", 76, Color.white, TextAnchor.MiddleLeft, true).At(0, .5f, 56, 0, 400, 100); Ui.Txt(go.transform, q0.chapter + "\n" + q0.name, 44, Ui.Cream, TextAnchor.MiddleRight, true).At(1, .5f, -56, 0, 500, 130); Nav(p, 0);
        }
        int NextQuest() { for (int i = 0; i < Db.Quests.Length; i++) if (S.Quest(Db.Quests[i].id).stars == 0) return i; return Db.Quests.Length - 1; }
        void ConfirmReset() { Dialog("データを消して最初から始めますか？", "消した仲間や竜は、元に戻せません。", "消す", () => { app.ResetSave(); setName = ""; Title(); }); }
        void Dialog(string title, string body, string ok, Action yes)
        {
            var back = Ui.Img(root, "flat", C(0x080b1c, .8f), true); back.Fill(-1200, 0, -1200, 0); var b = Ui.PanelBox(back.transform).At(.5f, .5f, 0, 0, 920, 520); Ui.Txt(b.transform, title, 44, Ui.Gold).Wrap().At(.5f, 1, 0, -40, 820, 130); Ui.Txt(b.transform, body, 36, Ui.Cream).Wrap().At(.5f, 1, 0, -190, 820, 100);
            Ui.Btn(b.transform, "やめる", Ui.Panel, () => UnityEngine.Object.Destroy(back.gameObject), 42).At(0, 0, 50, 50, 390, 120); Ui.Btn(b.transform, ok, C(0xb03a4a), yes, 42).At(1, 0, -50, 50, 390, 120);
        }

        // ---------- クエスト ----------
        public void Quests()
        {
            var p = Open(); Sound.Music("home"); Set("quests", 3, new Vector3(0, 5, -15), new Vector3(0, 0, 4), () => { }); Ui.Img(p, "flat", C(0x101637, .55f)).Fill(-1200, 0, -1200, 0); Money(p); Head(p, "クエスト");
            for (int k = 0; k < 2; k++) { bool hard = k == 1; Ui.Btn(p, hard ? "上級" : "通常", hardTab == hard ? (hard ? C(0xc8384c) : Ui.Gold) : C(0x2b387c), () => { hardTab = hard; Quests(); }, 40).At(1, 1, -24 - (1 - k) * 200, -Ui.TopInset - 118, 190, 88); }
            var area = Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 230); var list = Ui.Scroll(area, Db.Quests.Length * 226 + 20);
            for (int i = 0; i < Db.Quests.Length; i++)
            {
                int n = i; var q = Db.Quests[i]; bool open = S.Unlocked(i, hardTab); var th = Theme.All[q.theme]; var qs = S.Quest(q.id); int st = hardTab ? qs.hardStars : qs.stars; var card = Ui.Btn(list, null, open ? C(MeshKit.Shade(th.floorB, .62f)) : C(0x3a4160), () => { if (S.Unlocked(n, hardTab)) QuestDetail(n, hardTab); else Ui.Toast(hardTab ? "通常をクリアすると挑戦できます" : "前の章をクリアすると進めます"); }).At(.5f, 1, 0, -10 - i * 226, 1020, 210);
                Ui.ElementIcon(card.transform, q.enemyElement, 116).At(0, .5f, 34, 0, 116, 116); Ui.Txt(card.transform, q.chapter + "　" + q.place, 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 180, -26, 600, 44); Ui.Txt(card.transform, open ? q.name : "？？？", 58, Color.white, TextAnchor.MiddleLeft, true).At(0, 1, 178, -72, 700, 76); Ui.Txt(card.transform, "推奨 Lv." + (hardTab ? q.hardRecommended : q.recommended), 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 0, 180, 22, 400, 40); Ui.Txt(card.transform, open ? Ui.Stars(st, 3) : "未開放", 48, Ui.Gold, TextAnchor.MiddleRight, true).At(1, .5f, -34, 0, 300, 60);
            }
            Nav(p, 1);
        }
        void QuestDetail(int n, bool hard)
        {
            var q = Db.Quests[n]; var p = Open(); Set("quest" + n, q.theme, new Vector3(0, 4.4f, -14.5f), new Vector3(0, .7f, 0), () => { var last = q.rooms[q.rooms.Length - 1]; var e = Db.Enemy(last.waves[0][0]); var r = Models.Enemy(e, q.enemyElement); Put(r, 0, 1f, 184, r.scale * (e.look == EnemyLook.Knight ? 1.25f : 1.05f)); }); Money(p); Head(p, q.chapter + "　" + q.name);
            var weak = Elements.WeaknessOf(q.enemyElement); var b = Ui.PanelBox(p).At(.5f, 0, 0, NavTop + 10, 1020, 860); var t = b.transform; Row(t, -36, "敵の属性"); Ui.ElementIcon(t, q.enemyElement, 60).At(0, 1, 290, -36, 60, 60); Ui.Txt(t, "おすすめの属性", 34, Ui.Sub, TextAnchor.MiddleLeft).At(0, 1, 470, -36, 300, 60); Ui.ElementIcon(t, weak, 60).At(0, 1, 740, -36, 60, 60);
            float avg = (float)S.party.Average(x => S.Hero(x).level); int rec = hard ? q.hardRecommended : q.recommended; Row(t, -112, "推奨レベル"); Ui.Txt(t, "Lv." + rec + "　（いまの平均 Lv." + avg.ToString("0") + "）", 38, avg + 3 < rec ? Ui.Red : Color.white, TextAnchor.MiddleLeft).At(0, 1, 290, -112, 700, 60); float k = hard ? Db.HardReward : 1; var qs = S.Quest(q.id); int st = hard ? qs.hardStars : qs.stars;
            Row(t, -188, "報酬"); Ui.Txt(t, "コイン " + (int)(q.coin * k) + "　マナ " + (int)(q.mana * k) + "　経験値 " + (int)(q.exp * k), 36, Color.white, TextAnchor.MiddleLeft).At(0, 1, 290, -188, 700, 60); Ui.Txt(t, st == 0 ? "初回クリアで竜晶石 " + q.gem + "個" : "★を増やすと竜晶石 50個ずつ", 36, C(0x9fe0ff), TextAnchor.MiddleLeft).At(0, 1, 290, -244, 700, 60);
            Row(t, -318, "★の条件"); Ui.Txt(t, "クリア ／ だれも倒れない ／ 2分30秒以内", 34, Color.white, TextAnchor.MiddleLeft).At(0, 1, 290, -318, 720, 60); Ui.Txt(t, Ui.Stars(st, 3), 46, Ui.Gold, TextAnchor.MiddleRight).At(1, 1, -36, -112, 240, 60);
            for (int i = 0; i < S.party.Count; i++) HeroCard(t, S.party[i], 0, () => Party()).At(0, 1, 40 + i * 240, -400, 220, 250);
            Ui.Btn(t, "もどる", Ui.Panel, Quests, 44).At(0, 0, 40, 36, 300, 140); Ui.Btn(t, hard ? "上級に出発！" : "出発！", hard ? C(0xd8404f) : Ui.Orange, () => app.StartQuest(q, hard), 58).At(1, 0, -40, 36, 620, 140); Nav(p, 1);
        }
        static void Row(Transform t, float y, string s) { Ui.Txt(t, s, 34, Ui.Sub, TextAnchor.MiddleLeft).At(0, 1, 40, y, 240, 60); }

        Button HeroCard(Transform parent, string id, int mark, Action click)
        {
            var d = Db.Hero(id); var h = S.Hero(id); var b = Ui.Btn(parent, null, mark == 2 ? Ui.Gold : C(RarityHex(d.rarity)), click, 30, "round"); var pic = Ui.Pic(b.transform, app.portraits.Get(id)); var r = pic.rectTransform; r.anchorMin = new Vector2(.5f, 1); r.anchorMax = new Vector2(.5f, 1); r.pivot = new Vector2(.5f, 1); r.anchoredPosition = new Vector2(0, -6); r.sizeDelta = new Vector2(196, 196); Ui.ElementIcon(b.transform, d.element, 54).At(0, 1, 8, -8, 54, 54); var foot = Ui.Img(b.transform, "round", C(0x10162f, .88f)); var fr = foot.rectTransform; fr.anchorMin = Vector2.zero; fr.anchorMax = new Vector2(1, 0); fr.pivot = new Vector2(.5f, 0); fr.anchoredPosition = new Vector2(0, 5); fr.sizeDelta = new Vector2(-10, 76);
            Ui.Txt(foot.transform, d.name, d.name.Length > 5 ? 26 : 30, Color.white).At(.5f, 1, 0, -4, 210, 38); Ui.Txt(foot.transform, "Lv." + (h != null ? h.level : 1), 26, Ui.Gold).At(.5f, 0, 0, 2, 210, 34); if (mark == 1) { var m = Ui.Img(b.transform, "round", Ui.Orange).At(1, 1, -4, -6, 88, 40); Ui.Txt(m.transform, "編成中", 24, Color.white).Fill(); } return b;
        }
        static uint RarityHex(int r) { return r >= 5 ? 0xe8b84cu : r == 4 ? 0x9fb4e6u : 0xb98a68u; }

        // ---------- 仲間 ----------
        void Party()
        {
            var p = Open(); Set("party", 2, new Vector3(0, 5, -15), new Vector3(0, 0, 4), () => { }); Ui.Img(p, "flat", C(0x101637, .55f)).Fill(-1200, 0, -1200, 0); Money(p); Head(p, "仲間"); Ui.Txt(p, "戦力 " + S.PartyPower().ToString("#,0"), 42, Ui.Gold, TextAnchor.MiddleRight, true).At(1, 1, -40, -Ui.TopInset - 116, 500, 90); float top = -Ui.TopInset - 220;
            for (int i = 0; i < 4; i++)
            {
                int slot = i; Button b; Action click = () => { pickSlot = pickSlot == slot ? -1 : slot; Party(); };
                if (i < S.party.Count) b = HeroCard(p, S.party[i], pickSlot == i ? 2 : 0, click); else b = Ui.Btn(p, "＋", pickSlot == i ? Ui.Gold : C(0x2b387c), click, 80, "round"); b.At(0, 1, 40 + i * 252, top, 238, 280); if (i == 0) { var m = Ui.Img(b.transform, "round", C(0xd8404f)).At(1, 1, -4, -6, 110, 42); Ui.Txt(m.transform, "リーダー", 24, Color.white).Fill(); }
            }
            Ui.Txt(p, pickSlot >= 0 ? "ここに入れる仲間を選んでください" : "上の枠で入れかえ。下の一覧で強化・竜の装備", 32, pickSlot >= 0 ? Ui.Gold : Ui.Sub, TextAnchor.MiddleLeft).At(0, 1, 44, top - 296, 1000, 50);
            var area = Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 576); var all = S.heroes.OrderByDescending(h => Db.Hero(h.id).rarity).ThenByDescending(h => h.level).ToList(); var list = Ui.Scroll(area, Mathf.CeilToInt(all.Count / 4f) * 294 + 20);
            for (int i = 0; i < all.Count; i++) { string id = all[i].id; HeroCard(list, id, S.party.Contains(id) ? 1 : 0, () => { if (pickSlot >= 0) Assign(id); else Detail(id); }).At(0, 1, 40 + i % 4 * 252, -8 - i / 4 * 294, 238, 280); } Nav(p, 2);
        }
        void Assign(string id)
        {
            int at = S.party.IndexOf(id); if (at >= 0 && pickSlot < S.party.Count) { S.party[at] = S.party[pickSlot]; S.party[pickSlot] = id; } else if (at < 0) { if (pickSlot < S.party.Count) S.party[pickSlot] = id; else S.party.Add(id); } pickSlot = -1; app.Save(); Party();
        }

        void Detail(string id)
        {
            var d = Db.Hero(id); var h = S.Hero(id); var m = S.Member(id); var st = Growth.Stats(m); var p = Open(); Set("detail:" + id + h.dragon, 3, new Vector3(0, 2.6f, -12.2f), new Vector3(0, -.75f, 0), () => { Put(Models.Hero(d), m.dragon != null ? -.42f : 0, -1.2f, 172, 1.15f); if (m.dragon != null) Put(Models.Dragon(m.dragon), 1.5f, 2.2f, 205, 1.0f); }); Money(p);
            Ui.Btn(p, "じっくり見る", C(0x2b387c, .9f), () => Gaze(id), 32).At(0, 1, 40, -Ui.TopInset - 270, 260, 84); Ui.ElementIcon(p, d.element, 84).At(0, 1, 40, -Ui.TopInset - 124, 84, 84); Ui.Txt(p, d.title, 34, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 144, -Ui.TopInset - 116, 800, 44); Ui.Txt(p, d.name, 66, Color.white, TextAnchor.MiddleLeft, true).At(0, 1, 142, -Ui.TopInset - 156, 800, 84); Ui.Txt(p, new string('★', d.rarity), 44, Ui.Gold, TextAnchor.MiddleRight, true).At(1, 1, -40, -Ui.TopInset - 124, 400, 60); Ui.Txt(p, Db.Weapons[d.weapon].name + (h.awaken > 0 ? "　覚醒 +" + h.awaken : ""), 36, Ui.Cream, TextAnchor.MiddleRight, true).At(1, 1, -40, -Ui.TopInset - 186, 400, 50);
            var b = Ui.PanelBox(p).At(.5f, 0, 0, NavTop + 6, 1020, 1000); var t = b.transform; Ui.Txt(t, "HP " + st.hp.ToString("#,0") + "　　攻撃 " + st.atk.ToString("#,0") + "　　戦力 " + Growth.Power(m).ToString("#,0"), 42, Color.white).At(.5f, 1, 0, -26, 960, 60);
            bool maxL = h.level >= Growth.MaxLevel, maxW = h.weaponLevel >= Growth.MaxWeapon; int lc = Growth.LevelManaCost(h.level), wc = Growth.WeaponCost(h.weaponLevel);
            var l1 = Ui.Btn(t, null, maxL ? C(0x3a4160) : C(0x7a52d8), () => { if (Growth.LevelUp(S, h)) Grown(id); else Ui.Toast(maxL ? "レベルは最大です" : "マナが足りません"); }).At(0, 1, 36, -104, 466, 130); Ui.Txt(l1.transform, "レベル " + h.level + (maxL ? "（最大）" : " → " + (h.level + 1)), 40, Color.white, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -14, 440, 54); Ui.Txt(l1.transform, maxL ? "" : "マナ " + lc.ToString("#,0"), 32, S.mana >= lc ? Ui.Cream : C(0xffb0b0), TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 16, 440, 44);
            var l2 = Ui.Btn(t, null, maxW ? C(0x3a4160) : C(0xc07a2a), () => { if (Growth.WeaponUp(S, h)) Grown(id); else Ui.Toast(maxW ? "武器は最大です" : "コインが足りません"); }).At(1, 1, -36, -104, 466, 130); Ui.Txt(l2.transform, "武器 +" + h.weaponLevel + (maxW ? "（最大）" : " → +" + (h.weaponLevel + 1)), 40, Color.white, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -14, 440, 54); Ui.Txt(l2.transform, maxW ? "" : "コイン " + wc.ToString("#,0"), 32, S.coins >= wc ? Ui.Cream : C(0xffb0b0), TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 16, 440, 44);
            var sk = new[] { d.s1, d.s2 }; for (int i = 0; i < 2; i++) { Ui.Txt(t, sk[i].name, 38, Models.ElementColor(d.element), TextAnchor.MiddleLeft).At(0, 1, 44, -254 - i * 96, 900, 48); Ui.Txt(t, sk[i].desc, 32, Ui.Cream, TextAnchor.MiddleLeft).At(0, 1, 44, -300 - i * 96, 940, 42); }
            Ui.Txt(t, "契約する竜", 34, Ui.Sub, TextAnchor.MiddleLeft).At(0, 1, 44, -454, 400, 46); Ui.Txt(t, m.dragon == null ? "竜がいないと竜化できません" : AuraText(m), 30, Ui.Gold, TextAnchor.MiddleRight).At(1, 1, -40, -454, 700, 46);
            for (int i = 0; i < Db.Dragons.Length; i++)
            {
                var g = Db.Dragons[i]; bool own = S.DragonOf(g.id) != null, on = h.dragon == g.id; var owner = S.heroes.FirstOrDefault(x => x.dragon == g.id); var c = Ui.Btn(t, null, on ? Ui.Gold : own ? C(RarityHex(g.rarity)) : C(0x343b5c), () => { if (!own) { Ui.Toast("召喚で契約できます"); return; } Growth.Equip(S, h, on ? "" : g.id); app.Save(); Sound.Play("ok"); Detail(id); }, 30, "round").At(0, 1, 40 + i * 190, -508, 180, 196);
                var pic = Ui.Pic(c.transform, app.portraits.Get(g.id)).At(.5f, 1, 0, -2, 150, 150); pic.color = own ? Color.white : new Color(.08f, .1f, .2f, .9f); Ui.ElementIcon(c.transform, g.element, 42).At(0, 1, 6, -6, 42, 42); Ui.Txt(c.transform, own ? g.name : "未契約", 28, Color.white, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 8, 176, 38); if (owner != null && !on) Ui.Txt(c.transform, Db.Hero(owner.id).name, 24, Ui.Cream, TextAnchor.MiddleRight, true).At(1, 1, -6, -6, 120, 34);
            }
            Ui.Txt(t, d.profile, 32, Ui.Sub, TextAnchor.UpperLeft).Wrap(1.1f).At(.5f, 1, 0, -726, 936, 100); Ui.Btn(t, "もどる", Ui.Panel, Party, 44).At(.5f, 0, 0, 30, 500, 110); Nav(p, 2);
        }
        /// <summary>キャラクターを間近でながめる画面。指で回し、顔・全身・ポーズを切りかえる。</summary>
        void Gaze(string id, bool face = false, int pose = 0)
        {
            var d = Db.Hero(id); int[] themes = { 1, 3, 0, 5, 4 }; var p = Open(); var at = new Vector3(0, 0, -1);
            Set("gaze" + id, themes[Mathf.Clamp((int)d.element, 0, 4)], new Vector3(0, 1.3f, -6.3f), new Vector3(0, .8f, -1), () => Put(Models.Hero(d), 0, -1, 172)); if (face) { camPos = new Vector3(0, 1.42f, -3.5f); camLook = new Vector3(0, 1.22f, -1); } else { camPos = new Vector3(0, 1.3f, -6.3f); camLook = new Vector3(0, .8f, -1); }
            UnitState[] states = { UnitState.Idle, UnitState.Attack, UnitState.Charging, UnitState.Skill, UnitState.Move, UnitState.Transform }; string[] names = { "待機", "攻撃", "ため", "スキル", "走る", "竜化" }; poses[0] = states[pose];
            Ui.Img(p, "fade", C(0x10163a, .7f)).At(.5f, 1, 0, 0, 2400, 460); Ui.ElementIcon(p, d.element, 84).At(0, 1, 40, -Ui.TopInset - 34, 84, 84); Ui.Txt(p, d.title, 36, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 146, -Ui.TopInset - 22, 800, 46); Ui.Txt(p, d.name, 72, Color.white, TextAnchor.MiddleLeft, true).At(0, 1, 144, -Ui.TopInset - 66, 800, 90);
            Ui.Txt(p, "指をすべらせると回せます", 32, Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, Ui.BottomInset + 190, 900, 50);
            Ui.Btn(p, "もどる", C(0x2b387c), () => Detail(id), 42).At(0, 0, 40, Ui.BottomInset + 40, 300, 124); Ui.Btn(p, face ? "全身" : "顔を見る", Ui.Orange, () => Gaze(id, !face, pose), 42).At(.5f, 0, 0, Ui.BottomInset + 40, 340, 124); Ui.Btn(p, "ポーズ: " + names[pose], C(0x7a52d8), () => Gaze(id, face, (pose + 1) % states.Length), 36).At(1, 0, -40, Ui.BottomInset + 40, 300, 124);
            if (Ui.Illust(id) != null) Ui.Btn(p, "イラスト", Ui.Gold, () => Art(id), 38).At(1, 1, -40, -Ui.TopInset - 40, 250, 104);
            float last = 0; bool held = false; tick = dt =>
            {
                bool on = Input.touchCount > 0 || Input.GetMouseButton(0); float x = Input.touchCount > 0 ? Input.GetTouch(0).position.x : Input.mousePosition.x;
                if (on && held) actors[0].root.Rotate(0, (last - x) / Screen.width * 260, 0); held = on; last = x;
            };
        }
        void Art(string id)
        {
            var d = Db.Hero(id); var t = Ui.Illust(id); var p = Open(); var z = Ui.Fit(t, 1080, 1920 - 260); var pic = Ui.Pic(p, t).At(.5f, 0, 0, Ui.BottomInset + 180, z.x, z.y); Ui.Txt(p, d.title, 40, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 44, -Ui.TopInset - 24, 800, 50); Ui.Txt(p, d.name, 84, Color.white, TextAnchor.MiddleLeft, true).At(0, 1, 42, -Ui.TopInset - 74, 800, 100);
            Ui.Btn(p, "もどる", C(0x2b387c), () => Gaze(id), 42).At(.5f, 0, 0, Ui.BottomInset + 40, 400, 120); float a = 0; tick = dt => { a += dt; float q = Mathf.Clamp01(a * 3); pic.color = new Color(1, 1, 1, q); pic.rectTransform.anchoredPosition = new Vector2(0, Ui.BottomInset + 180 - (1 - q) * 40); };
        }
        static string AuraText(PartyMember m) { float k = m.dragon.element == m.def.element ? 1 : .4f; return "攻撃 +" + Mathf.RoundToInt(m.dragon.atkAura * k * 100) + "%　HP +" + Mathf.RoundToInt(m.dragon.hpAura * k * 100) + "%" + (k < 1 ? "（属性ちがい）" : "（属性一致）"); }
        void Grown(string id) { app.Save(); Sound.Play("buff"); Detail(id); fx.Pillar(new Vector3(actors[0].root.localPosition.x, 0, -1.2f), Ui.Gold, .8f, 4, .6f); fx.Rise(new Vector3(actors[0].root.localPosition.x, 0, -1.2f), Ui.Gold, 14, .8f); }

        // ---------- 召喚 ----------
        void SummonGate()
        {
            var p = Open(); Sound.Music("home"); Set("summon", 4, new Vector3(0, 3.8f, -14), new Vector3(0, 1.2f, 0), () => { Put(Models.Dragon(Db.Dragons[4]), -1.5f, 2.2f, 160, 1.15f); Put(Models.Dragon(Db.Dragons[3]), 1.6f, 2.2f, 200, 1.15f); Put(Models.Hero(Db.Hero("celes")), -.8f, -1.6f, 170, 1.1f); Put(Models.Hero(Db.Hero("luxia")), .8f, -1.6f, 190, 1.1f); }); Money(p); Head(p, "竜門の召喚"); float r5 = Summon.CurrentRate5(S);
            var b = Ui.PanelBox(p).At(.5f, 0, 0, NavTop + 10, 1020, 560); var t = b.transform; Ui.Txt(t, "仲間か竜が、どちらか現れます", 38, Ui.Cream).At(.5f, 1, 0, -30, 960, 50); Ui.Txt(t, "★5  " + (r5 * 100).ToString("0.0") + "%　　★4  " + (Summon.Rate4 * 100).ToString("0") + "%　　★3  " + ((1 - r5 - Summon.Rate4) * 100).ToString("0.0") + "%", 40, Ui.Gold).At(.5f, 1, 0, -90, 960, 56); Ui.Txt(t, "★5が出るまで、10回ごとに確率が0.5%上がります\n10回召喚は★4以上が1つ確定。同じ仲間は覚醒 +6%\n竜晶石はクエストで手に入ります。課金はありません", 32, Ui.Sub).Wrap(1f).At(.5f, 1, 0, -158, 960, 160);
            Ui.Btn(t, "1回召喚\n<size=32>竜晶石 150</size>", S.gems >= Summon.SingleCost ? Ui.Blue : C(0x3a4160), () => Draw(1), 48).At(0, 0, 40, 40, 440, 170); Ui.Btn(t, "10回召喚\n<size=32>竜晶石 1,500</size>", S.gems >= Summon.TenCost ? Ui.Orange : C(0x3a4160), () => Draw(10), 48).At(1, 0, -40, 40, 480, 170); Nav(p, 3);
        }
        void Draw(int n)
        {
            var res = Summon.Draw(S, n, new System.Random(unchecked(Environment.TickCount * 31 + S.summons))); if (res == null) { Ui.Toast("竜晶石が足りません"); return; } app.Save(); int best = res.Max(r => r.rarity); var col = best >= 5 ? Ui.Gold : best == 4 ? C(0x9fc4ff) : C(0xe0a070);
            var p = Open(); Sound.Play("summon"); var white = Ui.Img(p, "flat", new Color(1, 1, 1, 0), true); white.Fill(-1200, 0, -1200, 0); var skip = Ui.Txt(p, "タップでスキップ", 34, Ui.Sub, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, Ui.BottomInset + 80, 600, 50); float t = 0, beat = 0; bool shown = false; var btn = white.gameObject.AddComponent<Button>(); btn.transition = Selectable.Transition.None; Action show = () => { if (shown) return; shown = true; ShowDraw(res); }; btn.onClick.AddListener(() => show()); camPos = new Vector3(0, 5.5f, -17); camLook = new Vector3(0, 2.6f, 0);
            tick = dt => { t += dt; beat -= dt; if (beat <= 0 && t < 1.7f) { beat = .22f; fx.Ring(Vector3.zero, col, 6, .5f, .6f); fx.Pillar(Vector3.zero, col, .6f + t, 8, .5f); fx.Rise(Vector3.zero, col, 8, 4); fx.Sparks(new Vector3(0, .5f, 0), col, 6, 7, .25f); } white.color = new Color(1, 1, 1, Mathf.Clamp01((t - 1.5f) * 2.5f)); if (t > 2.0f) show(); };
        }
        void ShowDraw(List<SummonResult> res)
        {
            var p = Open(); Ui.Img(p, "flat", C(0x141a44, .82f)).Fill(-1200, 0, -1200, 0); Money(p); Head(p, "召喚結果"); bool one = res.Count == 1; var cards = new List<RectTransform>(); float w = one ? 520 : 324, h = one ? 640 : 330;
            for (int i = 0; i < res.Count; i++)
            {
                var r = res[i]; string id = r.hero != null ? r.hero.id : r.dragon.id; var c = Ui.Img(p, "round", C(RarityHex(r.rarity))); if (one) c.At(.5f, .5f, 0, 80, w, h); else c.At(0, 1, 40 + i % 3 * 338 + (i == 9 ? 338 : 0), -Ui.TopInset - 226 - i / 3 * 344, w, h); if (r.rarity >= 5) Ui.Img(c.transform, "glow", C(0xffffff, .55f)).Fill(-30, -30, -30, -30); float s = one ? 440 : 226; var art = one ? Ui.Illust(id) : null; if (art != null) { var z = Ui.Fit(art, 1000, 1000); Ui.Pic(c.transform, art).At(.5f, 0, 0, 130, z.x, z.y); } else Ui.Pic(c.transform, app.portraits.Get(id)).At(.5f, 1, 0, -10, s, s); Ui.ElementIcon(c.transform, r.hero != null ? r.hero.element : r.dragon.element, 58).At(0, 1, 10, -10, 58, 58);
                var f = Ui.Img(c.transform, "round", C(0x10162f, .9f)); var fr = f.rectTransform; fr.anchorMin = Vector2.zero; fr.anchorMax = new Vector2(1, 0); fr.pivot = new Vector2(.5f, 0); fr.anchoredPosition = new Vector2(0, 6); fr.sizeDelta = new Vector2(-12, one ? 150 : 100); Ui.Txt(f.transform, r.Name, one ? 54 : 34, Color.white).At(.5f, 1, 0, -4, w, one ? 70 : 46); Ui.Txt(f.transform, new string('★', r.rarity), one ? 42 : 30, Ui.Gold).At(.5f, 0, 0, 6, w, one ? 60 : 42);
                string tag = r.isNew ? "NEW" : r.mana > 0 ? "マナ+" + r.mana : "覚醒+1"; var m = Ui.Img(c.transform, "round", r.isNew ? C(0xe8404f) : C(0x3a4a94)).At(1, 1, -6, -8, r.isNew ? 100 : 140, 46); Ui.Txt(m.transform, tag, 26, Color.white).Fill(); cards.Add(c.rectTransform); c.transform.localScale = Vector3.zero;
            }
            Sound.Play("win", .6f, 1.2f); float t = 0; tick = dt => { t += dt; for (int i = 0; i < cards.Count; i++) { float q = Mathf.Clamp01((t - i * .07f) * 5); cards[i].localScale = Vector3.one * (q < 1 ? q * (2 - q) * 1.0f + Mathf.Sin(q * 3.14f) * .12f : 1); } }; int n = res.Count; Ui.Btn(p, "もう一度", (n >= 10 ? S.gems >= Summon.TenCost : S.gems >= Summon.SingleCost) ? Ui.Orange : C(0x3a4160), () => Draw(n), 44).At(1, 0, -40, NavTop + 10, 480, 130); Ui.Btn(p, "もどる", Ui.Panel, SummonGate, 44).At(0, 0, 40, NavTop + 10, 480, 130); Nav(p, 3);
        }

        // ---------- 会話 ----------
        public void Talk(Line[] lines, QuestDef q, Action done)
        {
            var p = Open(); Sound.MusicAfter("story"); Set("talk" + q.id, q.theme, new Vector3(0, 2.8f, -11.6f), new Vector3(0, .5f, 0), () => { float[] x = { -.48f, .48f, -1.36f, 1.36f }; for (int i = 0; i < S.party.Count; i++) Put(Models.Hero(Db.Hero(S.party[i])), x[i], -1.4f + (i > 1 ? .8f : 0), i % 2 == 0 ? 168 : 192); });
            Ui.Txt(p, q.chapter + "　" + q.name, 46, Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -Ui.TopInset - 60, 1000, 70); var pic = Ui.Pic(p, null).At(0, 0, 40, Ui.BottomInset + 470, 400, 400); var b = Ui.PanelBox(p, .95f, false).At(.5f, 0, 0, Ui.BottomInset + 120, 1020, 380); var tag = Ui.Img(p, "round", Ui.Orange).At(0, 0, 60, Ui.BottomInset + 464, 380, 76); var name = Ui.Txt(tag.transform, "", 42, Color.white).Fill(); var text = Ui.Txt(b.transform, "", 46, Ui.Cream, TextAnchor.UpperLeft).Wrap(1.2f); text.Fill(56, 40, 56, 66); var mark = Ui.Txt(b.transform, "▼", 40, Ui.Gold).At(1, 0, -36, 20, 60, 50); int at = -1; float shown = 0; string full = "";
            Action next = () =>
            {
                if (at >= 0 && shown < full.Length) { shown = 999; return; }
                if (++at >= lines.Length) { done(); return; }
                var l = lines[at]; var hero = Db.Heroes.FirstOrDefault(x => x.id == l.who); full = l.text; shown = 0; name.text = hero != null ? hero.name : l.who; string face = hero != null ? hero.id : "vald"; var art = Ui.Illust(face); var pr = pic.rectTransform; if (art != null) { var z = Ui.Fit(art, 900, 1150); pr.sizeDelta = z; pr.anchoredPosition = new Vector2(330 - z.x / 2, Ui.BottomInset + 380); } else { pr.sizeDelta = new Vector2(400, 400); pr.anchoredPosition = new Vector2(40, Ui.BottomInset + 470); } pic.texture = art != null ? (Texture)art : app.portraits.Get(face); pic.color = l.who == "???" ? new Color(.05f, .05f, .12f, 1) : Color.white;
            };
            var hit = Ui.Btn(p, null, new Color(0, 0, 0, 0), next, 30, "flat"); hit.Fill(-1200, 0, -1200, 0); Ui.Btn(p, "スキップ", C(0x2b387c, .9f), done, 34).At(1, 1, -24, -Ui.TopInset - 150, 220, 90); tick = dt => { shown += dt * 32; text.text = full.Substring(0, Mathf.Clamp((int)shown, 0, full.Length)); mark.color = C(0xffd36b, shown >= full.Length ? .6f + .4f * Mathf.Sin(time * 6) : 0); }; next();
        }

        // ---------- 結果 ----------
        public void Result(QuestDef q, bool hard, Battle b, QuestReward r)
        {
            bool win = r != null; var p = Open(); Set("result" + win, win ? 5 : 4, new Vector3(0, 3.0f, -13.5f), new Vector3(0, .3f, 0), () => { float[] x = { -.48f, .52f, -1.4f, 1.45f }; for (int i = 0; i < S.party.Count; i++) Put(Models.Hero(Db.Hero(S.party[i])), x[i], -1.6f + (i > 1 ? .7f : 0), 180, 1, win ? UnitState.Transform : UnitState.Idle); }); if (win) Sound.MusicAfter("result"); Money(p);
            Ui.Txt(p, win ? "クエスト クリア！" : "クエスト 失敗…", 92, win ? Ui.Gold : Ui.C(0xa9b6ea), TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -Ui.TopInset - 130, 1080, 120); Ui.Txt(p, q.chapter + "　" + q.name + (hard ? "（上級）" : ""), 40, Color.white, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -Ui.TopInset - 250, 1080, 50); var box = Ui.PanelBox(p).At(.5f, 0, 0, Ui.BottomInset + 40, 1020, 900); var t = box.transform;
            if (win)
            {
                string[] c = { "クリア", "だれも倒れなかった", "2分30秒以内（" + (int)b.time / 60 + "分" + (int)b.time % 60 + "秒）" }; bool[] ok = { true, r.noDown, r.fast }; for (int i = 0; i < 3; i++) { Ui.Txt(t, ok[i] ? "★" : "☆", 60, ok[i] ? Ui.Gold : Ui.Sub).At(0, 1, 50, -34 - i * 72, 70, 70); Ui.Txt(t, c[i], 40, ok[i] ? Color.white : Ui.Sub, TextAnchor.MiddleLeft).At(0, 1, 140, -34 - i * 72, 760, 70); }
                Ui.Txt(t, "竜晶石 +" + r.gem + (r.firstClear ? "（初回）" : "") + "　最大 " + b.maxCombo + " HIT", 38, C(0x9fe0ff), TextAnchor.MiddleLeft).At(0, 1, 56, -270, 920, 56); Ui.Txt(t, "コイン +" + r.coin.ToString("#,0") + "　マナ +" + r.mana.ToString("#,0") + "　経験値 +" + r.exp, 38, Ui.Cream, TextAnchor.MiddleLeft).At(0, 1, 56, -330, 920, 56); Ui.Txt(t, r.levelUps.Count > 0 ? "レベルアップ！　" + string.Join("　", r.levelUps.ToArray()) : "", 34, Ui.Gold, TextAnchor.UpperLeft).Wrap().At(0, 1, 56, -394, 920, 90);
            }
            else { Ui.Txt(t, "つよくなるヒント", 44, Ui.Gold, TextAnchor.MiddleLeft).At(0, 1, 56, -36, 900, 60); Ui.Txt(t, "・「仲間」でレベルと武器を強化する\n・" + Elements.Name(Elements.WeaknessOf(q.enemyElement)) + "属性の仲間は、この敵に1.5倍のダメージ\n・赤い範囲は、はじいて回避。回避中は無敵\n・ため攻撃でブレイクすると、敵がしばらく止まる\n・前の章をくりかえすと、マナとコインがたまる", 38, Ui.Cream, TextAnchor.UpperLeft).Wrap(1.3f).At(0, 1, 56, -120, 920, 380); }
            float total = Mathf.Max(1, b.heroes.Sum(h => h.damageDealt)); for (int i = 0; i < b.heroes.Count; i++) { var h = b.heroes[i]; float x = 50 + i * 236; Ui.Txt(t, h.name, 28, Ui.Sub, TextAnchor.MiddleLeft).At(0, 0, x, 252, 210, 36); var bg = Ui.Img(t, "round", C(0x10162f)).At(0, 0, x, 216, 210, 30); Ui.Bar(Ui.Img(bg.transform, "flat", Models.ElementColor(h.element)), h.damageDealt / total); Ui.Txt(t, "ダメージ " + Mathf.RoundToInt(h.damageDealt / total * 100) + "%", 26, Color.white, TextAnchor.MiddleLeft).At(0, 0, x, 178, 210, 34); }
            Ui.Btn(t, "もう一度", Ui.Panel, () => app.StartQuest(q, hard), 44).At(0, 0, 40, 36, 450, 124); Ui.Btn(t, win ? "つぎへ" : "仲間を強化", Ui.Orange, () => { if (win) Home(); else Party(); }, 50).At(1, 0, -40, 36, 450, 124);
        }
    }
}
