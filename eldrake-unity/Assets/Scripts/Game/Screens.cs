using System;
using System.Collections.Generic;
using System.Linq;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.UI;

namespace Eldrake.Game
{
    /// <summary>タイトル・ホーム・クエスト・仲間・召喚・会話・結果の画面。うしろに3Dの舞台を置く。</summary>
    public partial class Screens
    {
        bool greeted;     // 起動して最初のホームでは、タイトルの主題歌をそのまま流す
        readonly App app; RectTransform root; Stage stage; Fx fx; readonly List<Rig> actors = new List<Rig>(); readonly List<UnitState> poses = new List<UnitState>(); float time; string setName = ""; Action<float> tick; bool hardTab; int pickSlot = -1; Vector3 camPos, camLook; bool camSnap;
        SaveData S { get { return app.save; } }
        public Screens(App app) { this.app = app; }
        static Color C(uint c, float a = 1) { return Ui.C(c, a); }

        // ---------- 画面の土台 ----------
        RectTransform Open() { if (root != null) { root.gameObject.SetActive(false); UnityEngine.Object.Destroy(root.gameObject); } tick = null; points.Clear(); slides.Clear(); figures.Clear(); root = Ui.Rect(Ui.Frame, "Screen").Fill(); return root; }
        // 画面が変わる時の幕と、部品がすべりこむ動き
        Image veilImg; float veil = 1, flash, gateSize = 1; class Slide { public RectTransform r; public Vector2 to, from; public float wait, t; } readonly List<Slide> slides = new List<Slide>();
        /// <summary>部品を (dx, dy) だけずれた所からすべりこませる。同じ画面を作りなおしただけの時は動かさない。</summary>
        T In<T>(T c, float dx, float dy, float wait = 0) where T : Component { if (camSnap) { var r = (RectTransform)c.transform; var s = new Slide { r = r, to = r.anchoredPosition, from = r.anchoredPosition + new Vector2(dx, dy), wait = wait }; r.anchoredPosition = s.from; slides.Add(s); } return c; }
        public void Leave() { if (veilImg != null) veilImg.gameObject.SetActive(false); if (root != null) { root.gameObject.SetActive(false); UnityEngine.Object.Destroy(root.gameObject); root = null; } tick = null; ClearSet(); }
        void ClearSet() { foreach (var a in actors) a.Destroy(); actors.Clear(); poses.Clear(); if (stage != null) stage.Destroy(); stage = null; if (fx != null) fx.Destroy(); fx = null; setName = ""; }
        /// <summary>うしろの3Dの舞台。同じ内容なら作りなおさない。</summary>
        void Set(string name, int theme, Vector3 cam, Vector3 look, Action build)
        {
            camPos = cam; camLook = look; camSnap = setName != name; if (setName == name) return; veil = 1; ClearSet(); setName = name; stage = new Stage(theme); stage.BuildIsland(7, gateSize); fx = new Fx(app.cam); build(); stage.Atmosphere(app.cam, app.sun, 46, 110); app.cam.backgroundColor = C(stage.theme.sky); app.cam.fieldOfView = 34;
        }
        Rig Put(Rig r, float x, float z, float turn, float scale = 1, UnitState pose = UnitState.Idle) { r.root.SetParent(stage.root, false); r.root.localPosition = new Vector3(x, 0, z); r.root.localRotation = Quaternion.Euler(0, turn, 0); r.root.localScale = Vector3.one * scale; actors.Add(r); poses.Add(pose); return r; }

        public void Tick(float dt)
        {
            time += dt; for (int i = 0; i < actors.Count; i++) RigAnim.Pose(actors[i], poses[i], .5f, time + i * 1.7f, 0, 0, Mathf.Min(1, dt * 12));
            if (fx != null) { fx.Tick(dt); if (UnityEngine.Random.value < dt * 5) fx.Rise(new Vector3(0, .1f, 0), C(stage.theme.glow), 1, 5); }
            float k = camSnap ? 1 : Mathf.Min(1, dt * 6); camSnap = false; var t = app.cam.transform; t.position = Vector3.Lerp(t.position, camPos + new Vector3(Mathf.Sin(time * .3f) * .15f, Mathf.Sin(time * .4f) * .08f, 0), k); t.rotation = Quaternion.Slerp(t.rotation, Quaternion.LookRotation(camLook - camPos), k); app.sun.transform.position = Vector3.zero; if (tick != null) tick(dt);
            for (int i = slides.Count - 1; i >= 0; i--) { var q = slides[i]; q.t += dt; float e = 1 - Mathf.Clamp01((q.t - q.wait) / .38f); if (q.r != null) q.r.anchoredPosition = Vector2.Lerp(q.to, q.from, e * e * e); if (e <= 0) slides.RemoveAt(i); }
            TickFigures(dt); TickPoint(); if (veilImg == null) { veilImg = Ui.Img(Ui.Overlay, "flat", Color.black); veilImg.Fill(-1200, -200, -1200, -200); } veil = Mathf.Max(0, veil - Mathf.Min(dt, .05f) * 3.2f); flash = Mathf.Max(0, flash - dt * 1.3f); veilImg.color = flash > 0 ? new Color(1, .98f, .92f, flash) : C(0x0b0820, veil); veilImg.gameObject.SetActive(veil > 0 || flash > 0);
        }

        // ---------- 立ち絵を画面に立たせる ----------
        class Figure { public RawImage pic; public float side, phase, pop; } readonly List<Figure> figures = new List<Figure>();
        /// <summary>縦に長い画面で余った高さ。</summary>
        static float Spare { get { return Mathf.Max(0, Ui.Height - Ui.TopInset - Ui.BottomInset - 1920); } }
        /// <summary>背景の絵を、画面いっぱいに広げる。縦長の端末では左右が切れる。横長の画面では、左右に裏返した絵をつなげる。</summary>
        RectTransform Paint(Transform p, string id)
        {
            var o = p; var r = Ui.Rect(o, "Paint").Fill(); p = r; var t = Ui.Illust(id); float h = Mathf.Max(Ui.Height, 1300f * t.height / t.width * .9f), w = h * t.width / t.height;
            for (int i = -1; i < 2; i++) Ui.Pic(p, t).At(.5f, .5f, i * (w - 1), 0, w, h).transform.localScale = new Vector3(i == 0 ? 1 : -1, 1, 1);
            return r;
        }
        /// <summary>竜門の絵で、門のまん中がある高さ（画面の中央から）。</summary>
        static float GateMid { get { return Ui.Height * .193f; } }
        /// <summary>召喚の画面の背景。竜門の絵の上で、門の光がゆっくり明るくなったり暗くなったりし、光の粒がのぼる。戻り値を毎フレーム呼ぶ。</summary>
        Action<float> PaintGate(Transform p, float power = 1)
        {
            Paint(p, "gate"); float mid = GateMid; var halo = Ui.Img(p, "glow", C(0xfff0c8, 0)).At(.5f, .5f, 0, mid, 900, 900); var ring = Ui.Img(p, "magic", C(0xffffff, 0)).At(.5f, .5f, 0, mid, 640, 640);
            var dots = new Image[14]; var at = new Vector3[14]; for (int i = 0; i < 14; i++) { at[i] = new Vector3(UnityEngine.Random.Range(-520, 520f), UnityEngine.Random.value, UnityEngine.Random.Range(.6f, 1.4f)); dots[i] = Ui.Img(p, "glow", C(0xfff0c0, 0)).At(.5f, .5f, 0, 0, 34 * at[i].z, 34 * at[i].z); }
            return dt =>
            {
                halo.color = C(0xfff0c8, (.16f + .1f * Mathf.Sin(time * 1.3f)) * power); ring.color = C(0xfff6dc, .3f * power); Spin(ring, time * 8);
                for (int i = 0; i < 14; i++) { float q = Mathf.Repeat(at[i].y + time * .06f * at[i].z, 1); dots[i].color = C(0xfff0c0, Mathf.Sin(q * 3.14f) * .75f); dots[i].rectTransform.anchoredPosition = new Vector2(at[i].x + Mathf.Sin(time * .7f + i) * 26, (q - .45f) * 1300); }
            };
        }
        /// <summary>立ち絵を1人立たせる。x は中央からのずれ、y は足もとの高さ、h は背の高さ。flip で左右を逆にする。戦闘中のほかは、3Dの代わりにこれを使う。</summary>
        Figure Stand(Transform p, string id, float x, float y, float h, bool flip = false, string face = null, float wait = 0)
        {
            var t = Ui.Illust(id, face); float w = h * t.width / t.height; var f = new Figure { side = flip ? -1 : 1, phase = figures.Count * 1.7f };
            Ui.Img(p, "glow", new Color(.04f, .02f, .12f, .55f)).At(.5f, 0, x, y - h * .05f, w * .8f, h * .12f); f.pic = Ui.Pic(p, t).At(.5f, 0, x, y, w, h); In(f.pic, 0, -60, wait); figures.Add(f); return f;
        }
        /// <summary>隊の4人。先頭のリーダーを手前に、大きく立たせる。</summary>
        void StandParty(Transform p, float y, float h, string face = null)
        {
            int n = S.party.Count; float[] x = n == 1 ? new[] { 0f } : n == 2 ? new[] { -190f, 190f } : n == 3 ? new[] { 0f, 330f, -330f } : new[] { -138f, 142f, -378f, 384f };
            for (int i = n - 1; i >= 0; i--) { bool back = n > 2 && (n == 3 ? i > 0 : i > 1); Stand(p, S.party[i], x[i], y + (back ? h * .1f : 0), h * (Db.Hero(S.party[i]).id == "toto" ? .86f : 1) * (back ? .94f : 1), x[i] > 0, face, i * .05f); }
        }
        /// <summary>ホームのリーダーと、リーダーにつけた竜。y は足もと、roof は竜の角の上（画面の下から）。</summary>
        void StandLead(Transform p, float y, float roof)
        {
            string id = S.party[0], d = S.Hero(id).dragon; bool pet = !string.IsNullOrEmpty(d); float h = Mathf.Min((roof - y) / (pet ? 1.32f : 1.06f), 1180);
            if (pet) Stand(p, d, -40, y + h * .30f, h * 1.02f); Stand(p, id, pet ? 60 : 0, y, h * (id == "toto" ? .9f : 1), false, null, .05f);
        }
        void TickFigures(float dt) { foreach (var f in figures) if (f.pic != null) { f.pop = Mathf.Max(0, f.pop - dt * 2.5f); float b = Mathf.Sin(time * 1.9f + f.phase) * .006f, k = 1 + .08f * Mathf.Sin(f.pop * 3.14f); f.pic.transform.localScale = new Vector3(f.side * k * (1 - b * .5f), k * (1 + b), 1); } }

        void Money(RectTransform p)
        {
            float top = -Ui.TopInset; Ui.Img(p, "fade", C(0x0b0924, .7f)).At(.5f, 1, 0, 0, 2400, 210 + Ui.TopInset); string[] ic = { "gem", "coin", "mana" }; int[] v = { S.gems, S.coins, S.mana };
            for (int i = 0; i < 3; i++) { var b = Ui.Plate(p).At(0, 1, 40 + i * 344, top - 22, 312, 74); Ui.Img(b.transform, ic[i], Color.white).At(0, .5f, -26, 3, 88, 88); Ui.Txt(b.transform, v[i].ToString("#,0"), 38, Color.white, TextAnchor.MiddleRight, true).At(1, .5f, -26, 0, 220, 60); }
        }
        void Nav(RectTransform p, int now)
        {
            navs.Clear();
            float h = 172 + Ui.BottomInset; var bar = Ui.Img(p, "nav", Color.white, true); var r = bar.rectTransform; r.anchorMin = Vector2.zero; r.anchorMax = new Vector2(1, 0); r.pivot = new Vector2(.5f, 0); r.sizeDelta = new Vector2(1400, h); r.anchoredPosition = Vector2.zero; string[] n = { "ホーム", "クエスト", "パーティ", "召喚" }, ic = { "home", "quest", "party", "summon" }; Action[] act = { Home, Quests, () => Party(), () => { if (S.summonOpen && Guide != 2 && Festival.Now(S.day) != null) FesGate(); else SummonGate(); } };
            for (int i = 0; i < 4; i++)
            {
                bool on = i == now, shut = i == 3 && !S.summonOpen; var b = Ui.Btn(p, null, new Color(0, 0, 0, 0), act[i], 40, "flat").At(0, 0, 24 + i * 260, Ui.BottomInset, 250, 170); navs.Add(b.transform); if (on) Ui.Img(b.transform, "glow", C(0xffc84a, .75f)).At(.5f, 0, 0, -10, 300, 210); if (i > 0) Ui.Img(b.transform, "flat", C(0xf3cf74, .25f)).At(0, 0, -7, 24, 3, 104);
                var im = Ui.Img(b.transform, ic[i], on ? Color.white : shut ? C(0x4a5280) : C(0xb4bce4)).At(.5f, 0, 0, on ? 56 : 48, on ? 134 : 96, on ? 134 : 96); if (shut) Ui.Img(b.transform, "lock", Color.white).At(.5f, 0, 34, 50, 60, 60); if (on) In(im, 0, -30); if (i == 2 && S.heroes.Any(x => Bond.Fresh(x))) Dot(b, -56, -4); Ui.Txt(b.transform, n[i], on ? 36 : 32, on ? Ui.Gold : Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 8, 250, 48);
            }
        }
        // ---------- 案内 ----------
        readonly List<Transform> navs = new List<Transform>(); class Pt { public Image rim; public RectTransform arrow; } readonly List<Pt> points = new List<Pt>();
        /// <summary>いま案内すること。1 = 初めての強化、2 = 初めての召喚、0 = なし。</summary>
        int Guide { get { if (S.guide == 0 && S.Quest("q1").clears > 0) return 1; return S.guide == 1 && S.summonOpen ? 2 : 0; } }
        /// <summary>つぎに押すボタンを、光る枠と矢印で示す。</summary>
        void Point(Component c, bool arrow = true) { var q = new Pt { rim = Ui.Img(c.transform, "pick", Ui.Gold).Fill(-8, -8, -8, -8) }; q.arrow = Ui.Txt(c.transform, "▼", 78, C(0xff5a40), TextAnchor.MiddleCenter, true).At(.5f, 1, 0, 90, 120, 90).rectTransform; q.arrow.gameObject.SetActive(arrow); points.Add(q); }
        void TickPoint() { foreach (var q in points) if (q.rim != null) { q.rim.color = new Color(1, .85f, .4f, .65f + .35f * Mathf.Sin(time * 6)); q.arrow.anchoredPosition = new Vector2(0, 88 + 16 * Mathf.Abs(Mathf.Sin(time * 4))); } }
        void Head(RectTransform p, string s) { var r = In(Ui.Img(p, "ribbon", Color.white).At(0, 1, 0, -Ui.TopInset - 112, 720, 112), -500, 0); Ui.Ttl(r.transform, s, s.Length > 11 ? 48 : 56, Color.white, TextAnchor.MiddleLeft).At(0, .5f, 44, 0, 640, 90); }
        /// <summary>一覧の画面の下じき。うしろの景色を、少し沈めて見せる。</summary>
        void Dim(RectTransform p) { Ui.Img(p, "flat", C(0x12123a, .50f)).Fill(-1200, 0, -1200, 0); Ui.Img(p, "vignette", Color.white).Fill(-200, 0, -200, 0); }
        float NavTop { get { return 182 + Ui.BottomInset; } }

        // ---------- ホーム ----------
        float greetAt = -1; int greetNo, helloNo; string helloWho = "";
        /// <summary>ホームに来たときのあいさつ。声だけで、文字は出さない。続けて出入りしても、くり返さない。竜ヴルカを連れていれば、ときどきヴルカが話す。</summary>
        void Greet()
        {
            string lead = S.party[0]; bool pet = S.Hero(lead).dragon == "vulka"; if (Time.unscaledTime < greetAt && (helloWho == lead || helloWho == "vulka" && pet)) return;
            int n = greetNo++; helloWho = n % 3 == 2 && pet ? "vulka" : lead; helloNo = n / (helloWho == "vulka" ? 3 : 1) % 2; if (helloWho == "allen" && !pet) helloNo = 0; // アレンの2つめは、ヴルカへの言葉
            Sound.Voice(helloWho, helloNo == 0 ? "home1" : "home2", 2); greetAt = Time.unscaledTime + 25;
        }
        public void Home()
        {
            Greet(); var p = Open(); app.Day(); Sound.Music(greeted ? "home" : "title"); greeted = true; Set("home:" + S.party[0] + S.Hero(S.party[0]).dragon, 0, new Vector3(0, 2.7f, -13.2f), new Vector3(0, 1.25f, 0), () => { });
            var fes = Festival.Open(S) && Guide == 0 ? Festival.Now(S.day) : null; bool news = Guide == 0 && S.Quest("q1").clears > 0 && News.Banners(S).Count > 0; Paint(p, fes != null ? fes.art : "home"); // 背景まで描いた絵。届くまでは、うしろの3Dの景色が見える
            // 下の枠は、つぎにすることの案内があるときだけ。あいさつは声だけで、文字は出さない
            string hint = Guide == 1 ? "よくやった。次の戦いに備えて、「パーティ」で強化しよう" : Guide == 2 ? "竜門がひらいた。「召喚」で、新しい仲間を呼ぼう" : Side.Open(S) && !Side.All.Any(d => d.tiers.Any(q => S.quests.Any(x => x.id == q.id && x.clears > 0))) ? "「クエスト」に「サブ」が増えた。素材や経験値を集めよう" : null;
            float foot = NavTop + (hint != null ? 440 : 310) + (news ? BanH + 8 : 0) + Spare * .3f; StandLead(p, foot, Ui.Height - Ui.TopInset - 130); // 立たせるのは、リーダーと、その竜だけ（持ち主の希望）
            Money(p); int next = NextQuest(); var q0 = Db.Quests[next];
            In(Ui.IconBtn(p, S.muted ? "sound0" : "sound1", () => { app.ToggleMute(); Home(); }, 104).At(1, 1, -156, -Ui.TopInset - 124, 104, 104), 300, 0); In(Ui.IconBtn(p, "gear", Settings, 104).At(1, 1, -32, -Ui.TopInset - 124, 104, 104), 300, 0, .05f);
            if (S.Quest("q1").clears > 0) { int ready = Missions.ReadyCount(S); var mb = In(Ui.IconBtn(p, "mission", MissionList, 104).At(1, 1, -32, -Ui.TopInset - 244, 104, 104), 300, 0, .1f); if (ready > 0) { var dot = Ui.Img(mb.transform, "circle", C(0xe8303f)).At(1, 1, 10, 10, 50, 50); Ui.Txt(dot.transform, ready.ToString(), 30, Color.white, TextAnchor.MiddleCenter, true).Fill(); } }
            if (S.Quest("q1").clears > 0) { int had = S.claimed.Count; Presents.News(S); if (S.claimed.Count > had) app.Save(); var gb = In(Ui.IconBtn(p, "gift", PresentBox, 104).At(1, 1, -156, -Ui.TopInset - 244, 104, 104), 300, 0, .1f); if (S.presents.Count > 0) Dot(gb, 10, 10, S.presents.Count.ToString()); }
            if (S.Quest("q1").clears > 0) In(Ui.IconBtn(p, "bag", () => { tab = 0; Items(0); }, 104).At(1, 1, -280, -Ui.TopInset - 244, 104, 104), 300, 0, .1f);
            if (S.Quest("q1").clears > 0) In(Ui.IconBtn(p, "book", () => AlbumList(0), 104).At(1, 1, -404, -Ui.TopInset - 244, 104, 104), 300, 0, .1f);
            if (Trips.Open(S)) { var tb = In(Ui.IconBtn(p, "trip", TripList, 104).At(1, 1, -280, -Ui.TopInset - 124, 104, 104), 300, 0, .1f); int home = Trips.BackCount(S, Clock); if (home > 0) Dot(tb, 10, 10, home.ToString()); }
            if (hint != null) { var say = In(Ui.PanelBox(p, .95f).At(.5f, 0, 0, NavTop + 268, 1020, 158), 0, -300, .05f); Ui.Txt(say.transform, hint, 33, Ui.Gold).Fill(40, 0, 40, 18); In(Ui.Tag(p, "ヴルカ", 34, C(0xe0502a), 0, 0, 50, NavTop + 388, 300, 78).transform.parent, 0, -300, .05f); }
            var go = In(Ui.Btn(p, null, Color.white, () => { hardTab = false; QuestDetail(q0, false); }, 40, "chap" + q0.theme).At(.5f, 0, 0, NavTop + 20, 1040, 226), 0, -300, .1f); var rim = Ui.Img(go.transform, "pick", Color.white).Fill(-6, -6, -6, -6); Ui.Img(go.transform, "quest", Color.white).At(0, .5f, 40, 4, 150, 150); Ui.Ttl(go.transform, "冒険へ", 88, Color.white, TextAnchor.MiddleLeft).At(0, .5f, 214, 26, 400, 110); Ui.Ttl(go.transform, q0.chapter + "　" + q0.name, 42, Ui.Gold, TextAnchor.MiddleLeft).At(0, .5f, 218, -56, 800, 60);
            Action<float> flow = null; if (news) { float by = NavTop + (hint != null ? 474 : 256); flow = Banner(p, by); NewsButton(p, by); } Nav(p, 0); if (Guide == 1) Point(navs[2]); else if (Guide == 2) Point(navs[3]); tick = dt => { rim.color = new Color(1, 1, 1, .45f + .45f * Mathf.Sin(time * 3.2f)); if (flow != null) flow(dt); }; if (fes != null && Festival.GiftReady(S)) FesGift(fes); else if (Guide == 0 && Login.Ready(S)) LoginBonus();
        }
        void Settings()
        {
            var back = Ui.Img(root, "flat", C(0x080b1c, .8f), true); back.Fill(-1200, 0, -1200, 0); float more = App.AskGift != null ? 148 : 0; var b = Ui.PanelBox(back.transform).At(.5f, .5f, 0, 0, 860, 1270 + more); Ui.Ttl(b.transform, "設定", 64, Ui.Gold).At(.5f, 1, 0, -54, 700, 84); Ui.Img(b.transform, "line", Color.white).At(.5f, 1, 0, -146, 640, 43); Action close = () => UnityEngine.Object.Destroy(back.gameObject);
            Ui.Btn(b.transform, S.muted ? "サウンド：OFF" : "サウンド：ON", Ui.Panel, () => { app.ToggleMute(); Home(); Settings(); }, 44).At(.5f, 1, 0, -216, 640, 128);
            // 声: オン・オフと、5段階の大きさ。変えるとその大きさで話す
            Action<bool, int> voice = (off, down) => { app.SetVoice(off, down); if (!off) Sound.Voice(S.party[0], "home1"); close(); Settings(); };
            Ui.Btn(b.transform, S.voiceOff ? "ボイス：OFF" : "ボイス：ON", Ui.Panel, () => voice(!S.voiceOff, S.voiceDown), 44).At(.5f, 1, 0, -364, 640, 128); var row = Ui.Rect(b.transform, "Voice").At(.5f, 1, 0, -508, 700, 120); float dim = S.voiceOff ? .35f : 1;
            Ui.Txt(row, "ボイス音量", 38, new Color(1, 1, 1, dim), TextAnchor.MiddleLeft, true).At(0, .5f, 30, 0, 210, 60); var less = Ui.Btn(row, null, Ui.Panel, () => { if (!S.voiceOff && S.voiceDown < 4) voice(false, S.voiceDown + 1); }, 52, "btn").At(0, .5f, 246, 0, 104, 104); Ui.Img(less.transform, "flat", Color.white).At(.5f, .5f, 0, 4, 34, 7); Ui.Btn(row, "＋", Ui.Panel, () => { if (!S.voiceOff && S.voiceDown > 0) voice(false, S.voiceDown - 1); }, 52).At(1, .5f, -30, 0, 104, 104);
            for (int i = 0; i < 5; i++) { bool on = i < 5 - S.voiceDown; Ui.Img(row, "round", on ? new Color(1, .82f, .35f, dim) : new Color(1, 1, 1, .18f)).At(0, .5f, 366 + i * 39, 0, 30, 36 + i * 10); }
            Ui.Btn(b.transform, "オープニング再生", Ui.Panel, () => Play(0), 44).At(.5f, 1, 0, -652, 640, 128); if (more > 0) Ui.Btn(b.transform, "ギフトコード", Ui.Panel, () => App.AskGift(), 44).At(.5f, 1, 0, -800, 640, 128); Ui.Btn(b.transform, "データ初期化", C(0x8f3042), () => { close(); ConfirmReset(); }, 40).At(.5f, 1, 0, -800 - more, 640, 128); Ui.Txt(b.transform, "音声はAI生成（Google Gemini）", 30, Ui.Sub).At(.5f, 1, 0, -950 - more, 760, 44); Ui.Btn(b.transform, "閉じる", Ui.Orange, close, 46).At(.5f, 0, 0, 64, 500, 132);
        }
        /// <summary>コードの贈り物がとどいた。設定を閉じて、プレゼント箱に印のついたホームへ。</summary>
        public void Gifted() { Home(); }
        int NextQuest() { for (int i = 0; i < Db.Quests.Length; i++) if (S.Quest(Db.Quests[i].id).stars == 0) return i; return Db.Quests.Length - 1; }
        void ConfirmReset() { Dialog("データを初期化しますか？", "すべてのデータが消えます。\n元に戻すことはできません。", "初期化する", () => { app.ResetSave(); setName = ""; Title(); }); }
        void Dialog(string title, string body, string ok, Action yes)
        {
            var back = Ui.Img(root, "flat", C(0x080b1c, .8f), true); back.Fill(-1200, 0, -1200, 0); var b = Ui.PanelBox(back.transform).At(.5f, .5f, 0, 0, 960, 600); Ui.Ttl(b.transform, title, 44, Ui.Gold).Wrap().At(.5f, 1, 0, -60, 820, 130); Ui.Img(b.transform, "line", Color.white).At(.5f, 1, 0, -196, 640, 43); Ui.Txt(b.transform, body, 38, Ui.Cream).Wrap().At(.5f, 1, 0, -254, 820, 100);
            Ui.Btn(b.transform, "キャンセル", Ui.Panel, () => UnityEngine.Object.Destroy(back.gameObject), 44).At(0, 0, 70, 66, 390, 130); Ui.Btn(b.transform, ok, C(0xb03a4a), yes, 44).At(1, 0, -70, 66, 390, 130);
        }

        // ---------- クエスト ----------
        public void Quests()
        {
            app.Day(); bool more = Side.Open(S); if (!more) cat = 0; if (cat == 1) { Subs(); return; } if (cat == 2) { QuestDetail(Tower.Next(S) ?? Tower.Floor(Tower.Sky), false); return; } if (cat == 3) { QuestDetail(BestHunt(), false); return; } if (cat == 4) { QuestDetail(BestRush(), false); return; }
            var p = Open(); Sound.Music("home"); Set("quests", 3, new Vector3(0, 5, -15), new Vector3(0, 1, 4), () => { }); Dim(p); Money(p); Head(p, "クエスト"); if (more) Cats(p); int next = NextQuest(); if (part < 0) part = Db.Quests[next].part;
            for (int k = 0; k < 2; k++) { bool hard = k == 1, on = hardTab == hard; Ui.Btn(p, hard ? "ハード" : "ノーマル", on ? (hard ? C(0xe0405a) : Ui.Orange) : C(0x46509a), () => { hardTab = hard; Quests(); }, 36).At(1, 1, -24 - (1 - k) * 184, -Ui.TopInset - 114, 178, 108); }
            // 章をえらぶ札。下に、その章の5話がならぶ
            float top = Ui.TopInset + (more ? 356 : 238); int book = part / 6; if (S.Quest("q6").stars > 0) // 第1部を終えたら、第2部の札が出る
            {
                for (int k = 0; k < 2; k++) { int to = k; var bb = Ui.Btn(p, k == 0 ? "第1部　空の上のヴァルへ" : "第2部　海の底のメルヴィへ", book == k ? C(0x2f8fb8) : C(0x2c3260), () => { if (part / 6 == to) return; part = to == 0 ? 0 : Mathf.Max(6, Db.Quests[NextQuest()].part); Quests(); }, 34).At(0, 1, 20 + k * 522, -top, 514, 92); if (k == 1 && !hardTab && S.Quest("w1a").stars == 0) Dot(bb, 2, 4); }
                top += 102;
            }
            for (int c = 0; c < 6; c++)
            {
                int k = book * 6 + c; bool made = Db.Quests.Any(x => x.part == k); var qs = Enumerable.Range(0, Db.Quests.Length).Where(i => Db.Quests[i].part == k).ToArray(); bool open = qs.Any(i => S.Unlocked(i, hardTab)), on = part == k; int st = qs.Sum(i => { var r = S.Quest(Db.Quests[i].id); return hardTab ? r.hardStars : r.stars; });
                var b = Ui.Btn(p, null, on ? (hardTab ? C(0xe0405a) : Ui.Orange) : open ? C(0x46509a) : C(0x2c3260), () => { if (!open) { Ui.Toast(!made ? "続きは近日公開！" : hardTab ? "ノーマルをクリアで解放" : "前の章をクリアで解放"); return; } part = k; Quests(); }).At(0, 1, 20 + c * 174, -top, 170, 124); Ui.Ttl(b.transform, c == 5 ? "最終章" : (c + 1) + "章", 40, open ? Color.white : C(0x8a92c4)).At(.5f, 1, 0, -14, 166, 52);
                if (open) { Ui.Img(b.transform, "star1", Color.white).At(.5f, 0, -36, 20, 36, 36); Ui.Txt(b.transform, st + "/15", 27, Color.white, TextAnchor.MiddleLeft, true).At(.5f, 0, 36, 20, 96, 38); } else Ui.Img(b.transform, "lock", Color.white).At(.5f, 0, 0, 14, 46, 46); if (!hardTab && Db.Quests[next].part == k && S.Quest(Db.Quests[next].id).stars == 0) Dot(b, 2, 4);
            }
            var list = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, top + 134), 5 * 232 + 20);
            for (int i = 0, row = 0; i < Db.Quests.Length; i++)
            {
                if (Db.Quests[i].part != part) continue; int n = i, at = row++; var q = Db.Quests[i]; bool open = S.Unlocked(i, hardTab), boss = Db.Enemy(q.rooms[q.rooms.Length - 1].waves[0][0]).boss; var qs = S.Quest(q.id); int st = hardTab ? qs.hardStars : qs.stars; var card = In(Ui.Btn(list, null, open ? Color.white : C(0x6a70a0), () => { if (S.Unlocked(n, hardTab)) QuestDetail(q, hardTab); else Ui.Toast(hardTab ? "ノーマルをクリアで解放" : "前の話をクリアで解放"); }, 40, "chap" + q.theme).At(.5f, 1, 0, -8 - at * 232, 1040, 222), 1100, 0, at * .05f);
                if (hardTab && open) Ui.Img(card.transform, "round", C(0xff2a4a, .16f)).Fill(10, 10, 10, 10); Ui.ElementIcon(card.transform, q.enemyElement, 124).At(0, .5f, 34, 2, 124, 124); Ui.Txt(card.transform, "第" + q.episode + "話　" + q.place, 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 182, -28, 640, 44); Ui.Ttl(card.transform, open ? q.name : "？？？", open && q.name.Length > 8 ? 54 : 64, Color.white, TextAnchor.MiddleLeft).At(0, 1, 180, -76, 700, 80); Ui.Txt(card.transform, "推奨 Lv." + (hardTab ? q.hardRecommended : q.recommended), 32, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 0, 182, 24, 300, 40); if (boss && open) Ui.Tag(card.transform, "BOSS", 26, C(0xb02a44), 0, 0, 410, 18, 140, 54);
                if (open) Ui.StarRow(card.transform, st, 3, 76).At(1, 0, -34, 26, 200, 76); else Ui.Img(card.transform, "lock", Color.white).At(1, .5f, -60, 0, 120, 120); if (open && st == 0 && !hardTab) Ui.Tag(card.transform, "NEW", 30, C(0xe8404f), 1, 1, -26, -22, 160, 62);
            }
            Nav(p, 1);
        }
        int part = -1; // 見ている章。-1 なら、つぎに進む話のある章
        void QuestDetail(QuestDef q, bool hard) { App.Need(App.Foes(q), () => ShowQuest(q, hard)); }
        void ShowQuest(QuestDef q, bool hard)
        {
            bool side = q.side != null, tower = q.floor > 0, rush = q.rush > 0, hunt = q.hunt > 0 || rush, deep = q.floor > Tower.Top, done = tower && S.tower >= q.floor, fes = q.fes != null, trial = q.trial > 0, twice = Side.Boosted(S, q) || Festival.Boosted(S, q), tabs = side || tower || hunt; if (cat == 0 && !tabs && !fes && !trial) part = q.part; cat = side || trial ? 1 : tower ? 2 : rush ? 4 : hunt ? 3 : 0; var last = q.rooms[q.rooms.Length - 1]; var foe = Db.Enemy(last.waves[0][0]); var p = Open(); bool small = !foe.boss, stand = foe.id == "vald" || foe.id.StartsWith("nerine") || foe.id == "ghostcaptain" || foe.id == "whale", giant = foe.look == EnemyLook.Coral || foe.look == EnemyLook.Angler || foe.look == EnemyLook.Whale; Set("quest" + (q.side ?? q.id), q.theme, new Vector3(0, 3.4f, -15.2f), new Vector3(0, small ? -1f : foe.look >= EnemyLook.Mushroom && !giant ? (foe.look == EnemyLook.Wisp ? tabs ? -.75f : -.15f : tabs ? -1.75f : -1.1f) : tabs ? -.1f : .35f, 0), () =>
            {
                if (stand) return; if (!small) { var r = Models.Enemy(foe, q.enemyElement); Put(r, 0, 1f, 184, r.scale * (foe.look == EnemyLook.Knight ? 1.25f : foe.look == EnemyLook.Mushroom ? .82f : foe.look == EnemyLook.Yuki || foe.look == EnemyLook.Oni || foe.look == EnemyLook.Choco ? 1.45f / foe.scale : giant ? .74f : 1.05f) * (!tower && !hunt ? 1 : foe.look >= EnemyLook.Mushroom ? .62f : foe.scale > 1.5f && foe.look == EnemyLook.Dragon ? .56f : .74f)); return; }
                var kinds = last.waves.SelectMany(w => w).Distinct().Take(3).ToArray(); float[] x = { 0, -1.75f, 1.75f }; for (int i = 0; i < kinds.Length; i++) { var r = Models.Enemy(Db.Enemy(kinds[i]), q.enemyElement); Put(r, x[i], i == 0 ? .2f : 1.6f, 180 - x[i] * 6, r.scale * (kinds[i] == "slime" ? 1.9f : 1.45f)); }
            }); if (stand) Stand(p, foe.id == "nerine2" ? "nerine" : foe.id, 0, NavTop + (foe.id == "whale" ? 760 : tower || hunt ? 780 : 560) + Spare * .3f, (foe.id == "whale" ? 800 : tower || hunt ? 760 : 930) + Spare * .4f); Money(p); Head(p, side || hunt ? q.chapter : tower ? (deep ? q.chapter : "竜王の塔") + "　" + q.name : q.name); if (tower) { Cats(p); Bag(p); Floors(p, q); } if (side) Tiers(p, q); if (rush) { Cats(p); RushRanks(p, q); float best = S.Quest(q.id).best; if (best > 0) Ui.Tag(p, "自己ベスト " + Rush.Clock(best), 30, C(0xc08a28), 1, 1, -24, -Ui.TopInset - 134, 370, 66); } else if (hunt) { Cats(p); Ranks(p, q); Ui.Tag(p, "あと" + Hunt.DaysLeft(S.day) + "日で交代", 30, C(0xc02838), 1, 1, -24, -Ui.TopInset - 134, 280, 66); } if (!tabs) { string sub = q.trait != null ? "特性「" + q.trait.name + "」" + q.trait.desc : q.chapter + "　" + q.place; Ui.Img(p, "flat", C(0x12123a, .55f)).At(0, 1, 0, -Ui.TopInset - 228, 72 + sub.Length * 33, 58); Ui.Txt(p, sub, 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 36, -Ui.TopInset - 232, 900, 50); }
            if (!tabs && !fes && !hard && q.before != null && S.Quest(q.id).clears > 0) In(Ui.Btn(p, "ストーリー回想", C(0x46509a), () => Reread(q), 34).At(1, 1, -24, -Ui.TopInset - 222, 264, 96), 320, 0, .1f);
            if (!tower && !hunt) Ui.StarRow(p, hard ? S.Quest(q.id).hardStars : S.Quest(q.id).stars, 3, 84).At(1, 1, -40, -Ui.TopInset - 124, 222, 84); var weak = Elements.WeaknessOf(q.enemyElement); In(Ui.Tag(p, rush ? "ボス" + q.rooms.Length + "連戦　最後は" + foe.name : foe.boss ? "BOSS　" + foe.name : foe.name + "の群れ", rush ? 34 : 38, C(0xb02a44), .5f, 0, 0, NavTop + (tabs ? 1010 : 846), rush ? 780 : 640, 92).transform.parent, 0, -900);
            var b = In(Ui.PanelBox(p).At(.5f, 0, 0, NavTop + 6, 1050, 880), 0, -900); var t = b.transform; Row(t, -62, "敵の属性"); Ui.ElementIcon(t, q.enemyElement, 72).At(0, 1, 270, -56, 72, 72); Ui.Txt(t, "おすすめ", 34, Ui.Sub, TextAnchor.MiddleLeft).At(0, 1, 560, -62, 300, 60); Ui.ElementIcon(t, weak, 72).At(0, 1, 730, -56, 72, 72); Ui.Txt(t, "1.5倍", 34, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 816, -62, 200, 60);
            float avg = (float)S.party.Average(x => S.Hero(x).level); int rec = hard ? q.hardRecommended : q.recommended; Row(t, -138, "推奨Lv"); Ui.Txt(t, "Lv." + rec + (q.floor >= 20 || q.hunt == 2 || q.rush == 2 || trial || fes && q.tier == 3 ? "＋覚醒" : q.hunt == 3 || q.rush == 3 || fes && q.tier == 4 ? "＋覚醒と装備" : "") + "　（平均 Lv." + avg.ToString("0") + "）", q.hunt == 3 || q.rush == 3 || fes && q.tier == 4 ? 33 : 38, avg + 3 < rec ? Ui.Red : Color.white, TextAnchor.MiddleLeft, true).At(0, 1, 270, -138, 700, 60); float k = hard ? Db.HardReward : 1; var qs = S.Quest(q.id); int st = hard ? qs.hardStars : qs.stars;
            Row(t, -214, "報酬"); string token = Festival.Icon(q.fes); string[] ic = { "scale", "light", "coin", "mana", "book", token }; int[] v = { q.scale, q.light, (int)(q.coin * k), (int)(q.mana * k), (int)(q.exp * k), q.tama }; string main = side ? Side.Of(q.side).icon : fes ? token : ""; int at = 0;
            foreach (int i in Enumerable.Range(0, 6).Where(i => v[i] > 0 && !(fes && ic[i] == "book")).OrderBy(i => ic[i] == main ? 0 : 1)) { bool up = twice && (!fes || ic[i] == token); Ui.Tip(t, ic[i], (v[i] * (up ? 2 : 1)).ToString("#,0"), 38, up ? Ui.Gold : Color.white, 270 + at % 3 * 230, -214 - at / 3 * 64, 200); at++; } if (twice) Ui.Tag(t, "本日2倍", 28, C(0xe8404f), 0, 1, 74, -270, 180, 58);
            Ui.Tip(t, "gem", tower ? q.gem.ToString() : rush ? (st == 0 ? "初回 " + q.gem : st < 3 ? "★ごとに 50" : "毎回 20") : hunt ? Hunt.Done(S, q.hunt) ? "済" : q.gem.ToString() : st == 0 ? "初回クリアで " + q.gem + "個" : st < 3 ? "★を増やすと 50個ずつ" : "クリアのたびに 20個", 36, C(0x9fe0ff), tower || hunt ? 270 + at % 3 * 230 : 270, -278, 700); if (hunt && !rush) { at++; Ui.Tip(t, "weapon0", "装備（毎回）", 34, Ui.Gold, 270 + at % 3 * 230, -278, 260); }
            if (deep) { foreach (var x in t.GetComponentsInChildren<Text>()) if (x.text.StartsWith("Lv." + rec)) { x.text = "戦力 " + Tower.Power(q.floor).ToString("#,0") + "　（いま " + S.PartyPower().ToString("#,0") + "）"; x.color = S.PartyPower() < Tower.Power(q.floor) ? Ui.Red : Color.white; } }
            if (trial) TrialSigns(p, q, foe); Row(t, -350, rush ? "★の条件" : hunt ? "特性" : tower ? "ルール" : "★の条件"); Ui.Txt(t, rush ? "クリア ／ 全員生存 ／ " + Limit(q) + "以内" : hunt ? q.trait.name + "　" + q.trait.desc : tower ? deep ? "階層が上がるほど敵が強化 ／ 制限時間 4分" : "報酬は各階1回のみ ／ 制限時間 4分" : "クリア ／ 全員生存 ／ " + Limit(q) + "以内", 34, Color.white, TextAnchor.MiddleLeft).At(0, 1, 270, -350, 740, 60);
            // どのパーティで行くか。左右のボタンで、登録したパーティに切りかえる
            int fit = S.party.Count(x => Db.Hero(x).element == weak); Ui.Txt(t, "パーティ" + (S.team + 1), 32, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 84, -410, 260, 42); Ui.Txt(t, "おすすめ属性 " + fit + "人", 30, fit > 0 ? Color.white : Ui.Sub, TextAnchor.MiddleRight, true).At(1, 1, -84, -410, 400, 42);
            for (int i = 0; i < S.party.Count; i++) HeroCard(t, S.party[i], 0, () => Party()).At(0, 1, 100 + i * 217, -458, 193, 224); if (Teams.Next(S, 1) != S.team) for (int d = -1; d < 2; d += 2) { int to = Teams.Next(S, d); Ui.Btn(t, d < 0 ? "＜" : "＞", C(0x3a4aa8), () => { if (UseTeam(to)) ShowQuest(q, hard); }, 44).At(d < 0 ? 0 : 1, 1, d * 10, -494, 88, 150); } if (S.party.Count < 3 && !hard && q.before != null && (q.joinBefore ?? q.joinAfter) != null && S.Quest(q.id).clears == 0) Ui.Txt(t, "ストーリーを進めると\nキャラが加入します", 36, Ui.Sub, TextAnchor.MiddleLeft, true).Wrap(1.2f).At(0, 1, 100 + S.party.Count * 217 + 24, -458, 440, 224);
            Ui.Btn(t, "戻る", C(0x46509a), () => { if (fes) { Fes(); return; } if (tower || hunt) cat = 0; Quests(); }, 46).At(0, 0, 50, 46, 290, 146); var go = Ui.Btn(t, done ? "塔を制覇！" : tower ? q.floor + "階に挑む" : hunt ? q.name + "に挑む" : hard ? "ハードに出発！" : "出発！", done ? C(0xc08a28) : hard || hunt ? C(0xe0405a) : Ui.Orange, () => { if (done) Ui.Toast("全階層を制覇しました！"); else app.StartQuest(q, hard); }, 66).At(1, 0, -50, 46, 640, 146); Nav(p, 1); tick = dt => go.transform.localScale = Vector3.one * (1 + .015f * Mathf.Sin(time * 4));
        }
        static string Limit(QuestDef q) { return (int)q.Fast / 60 + "分" + ((int)q.Fast % 60 > 0 ? (int)q.Fast % 60 + "秒" : ""); }
        static void Row(Transform t, float y, string s) { Ui.Img(t, "twinkle", Ui.Gold).At(0, 1, 40, y - 14, 32, 32); Ui.Txt(t, s, 34, Ui.Sub, TextAnchor.MiddleLeft).At(0, 1, 82, y, 240, 60); }

        /// <summary>仲間の札。mark: 1=編成中 2=選択中</summary>
        Button HeroCard(Transform parent, string id, int mark, Action click)
        {
            var d = Db.Hero(id); var h = S.Hero(id); var b = Ui.Btn(parent, null, Color.white, click, 30, "card" + d.rarity); var t = b.transform; var r = Ui.Pic(t, Ui.Face(id)).rectTransform; r.anchorMin = new Vector2(.02f, .14f); r.anchorMax = new Vector2(.98f, .97f); r.offsetMin = r.offsetMax = Vector2.zero; Ui.Img(t, "cardf" + d.rarity, Color.white).Fill(); Ui.ElementIcon(t, d.element, 62).At(0, 1, 2, -2, 62, 62);
            for (int k = 0; k < d.rarity; k++) Ui.Img(t, "star1", Color.white).At(0, 1, 7, -56 - k * 23, 28, 28); Ui.Txt(t, d.name, d.name.Length > 5 ? 26 : 31, Color.white, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 44, 210, 38); Ui.Txt(t, "Lv." + (h != null ? h.level : 1), 27, Ui.Gold, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 14, 210, 34); if (mark == 1) Ui.Tag(t, "編成中", 24, Ui.Orange, 1, 1, 6, 0, 130, 50); if (mark == 3) Ui.Tag(t, "探索中", 24, C(0x2fa868), 1, 1, 6, 0, 130, 50); if (mark == 2) Ui.Img(t, "pick", Color.white).Fill(-10, -10, -10, -10); return b;
        }
        
        // ---------- パーティ ----------
        /// <summary>登録したパーティに切りかえる。できないときは、わけを知らせる。</summary>
        bool UseTeam(int i)
        {
            if (!Teams.Open(S, i)) { Ui.Toast(Teams.Need(i)); return false; } string away = Teams.Away(S, i); if (away != null) { Ui.Toast(Db.Hero(away).name + "が探索中のため、選べません"); return false; }
            if (!Teams.Use(S, i)) return false; pickSlot = -1; app.Save(); return true;
        }
        void Party()
        {
            var p = Open(); Set("party", 2, new Vector3(0, 5, -15), new Vector3(0, 1, 4), () => { }); Dim(p); Money(p); Head(p, "パーティ"); Ui.Ttl(p, "戦力 " + S.PartyPower().ToString("#,0"), 46, Ui.Gold, TextAnchor.MiddleRight).At(1, 1, -40, -Ui.TopInset - 122, 500, 90); float top = -Ui.TopInset - 240;
            for (int i = 0; i < Teams.Max; i++)
            {
                int to = i; bool open = Teams.Open(S, i), on = S.team == i; var who = Teams.Of(S, i); var tb = Ui.Btn(p, null, on ? Ui.Orange : open ? C(0x46509a) : C(0x2c3260), () => { if (UseTeam(to)) Party(); }, 40).At(0, 1, 40 + i * 201, top, 190, 92); var tt = tb.transform;
                if (!open) Ui.Img(tt, "lock", C(0x8a92c4)).At(.5f, .5f, 0, 2, 50, 50); else { Ui.Ttl(tt, (i + 1).ToString(), 44, Color.white).At(0, .5f, 22, 3, 50, 60); if (who.Count > 0) { var fc = Ui.Img(tt, "circle", Models.ElementColor(Db.Hero(who[0]).element)).At(1, .5f, -26, 3, 74, 74); Ui.Pic(fc.transform, Ui.Face(who[0])).At(.5f, .5f, 0, 0, 64, 64); } else Ui.Ttl(tt, "＋", 40, C(0xb8c0e8)).At(1, .5f, -36, 3, 60, 60); }
            }
            top -= 106;
            for (int i = 0; i < 4; i++)
            {
                int slot = i; Button b; Action click = () => { if (pickSlot == slot && slot < S.party.Count) { pickSlot = -1; Detail(S.party[slot]); return; } pickSlot = pickSlot == slot ? -1 : slot; Party(); }; // 2回押すと詳細
                if (i < S.party.Count) b = HeroCard(p, S.party[i], pickSlot == i ? 2 : 0, click); else { b = Ui.Btn(p, "＋", Color.white, click, 90, "slot"); if (pickSlot == i) Ui.Img(b.transform, "pick", Color.white).Fill(-10, -10, -10, -10); } b.At(0, 1, 40 + i * 252, top, 238, 280); if (i == 0) Ui.Tag(b.transform, "リーダー", 24, C(0xe0405a), 1, 1, 8, 4, 150, 54); In(b, 0, 300, i * .04f);
            }
            var ls = Leaders.Of(Db.Hero(S.party[0])); var lp = Ui.Plate(p).At(.5f, 1, 0, top - 294, 1010, 92); Ui.Img(lp.transform, "star1", Color.white).At(0, .5f, 26, 0, 58, 58); Ui.Txt(lp.transform, "リーダースキル　" + ls.name, 31, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 104, -7, 880, 40); Ui.Txt(lp.transform, ls.Text, 30, Color.white, TextAnchor.MiddleLeft, true).At(0, 1, 104, -46, 880, 40);
            AllyPlate(p, S.party[0], top - 390); top -= 96;
            SortBtn(p, Growth.SortName, S.heroSort, k => { S.heroSort = k; app.Save(); Party(); }).At(1, 1, -40, top - 396, 330, 88); Ui.Txt(p, pickSlot >= 0 ? "編成するキャラを選択" : Guide == 1 ? "強化するキャラを選択しよう" : "枠：入れ替え（2回タップで詳細）", 33, pickSlot >= 0 || Guide == 1 ? Ui.Gold : Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 44, top - 416, 660, 50);
            var area = Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 936); var all = Growth.Sort(S, S.heroSort); var list = Ui.Scroll(area, Mathf.CeilToInt(all.Count / 4f) * 294 + 30);
            for (int i = 0; i < all.Count; i++) { string id = all[i].id; var card = In(HeroCard(list, id, S.party.Contains(id) ? 1 : Trips.Away(S, id) ? 3 : 0, () => { if (pickSlot >= 0) Assign(id); else Detail(id); }).At(0, 1, 40 + i % 4 * 252, -12 - i / 4 * 294, 238, 280), 0, -900, .05f + i * .02f); if (Guide == 1 && i == 0) Point(card, false); if (Bond.Fresh(all[i])) Dot(card, 8, -66); } Nav(p, 2);
        }
        void Assign(string id)
        {
            if (Trips.Away(S, id)) { Ui.Toast("探索中のため編成できません"); return; } int at = S.party.IndexOf(id); if (at >= 0 && pickSlot < S.party.Count) { S.party[at] = S.party[pickSlot]; S.party[pickSlot] = id; } else if (at < 0) { if (pickSlot < S.party.Count) S.party[pickSlot] = id; else S.party.Add(id); } pickSlot = -1; app.Save(); Party();
        }

        void Detail(string id)
        {
            var d = Db.Hero(id); var h = S.Hero(id); var m = S.Member(id); var st = Growth.Stats(m); var p = Open(); Set("detail:" + id + h.dragon, 3, new Vector3(0, 2.6f, -12.4f), new Vector3(0, -.85f, 0), () => { }); float roof = Ui.Height - Ui.TopInset - 118, desk = NavTop + 1060; if (m.dragon != null) { float dh = Mathf.Min(560, (roof - 150 - desk) * 1.05f); Stand(p, m.dragon.id, -30, roof - 150 - dh, dh); } float hh = (roof - desk) / .62f; Stand(p, id, 225, roof - hh, hh); /* 顔が、左上の名前の帯にかからない所に立つ */ Money(p);
            In(Ui.Img(p, "ribbon", Color.white).At(0, 1, 0, -Ui.TopInset - 116, 640, 150), -600, 0); In(Ui.ElementIcon(p, d.element, 116).At(0, 1, 26, -Ui.TopInset - 132, 116, 116), -600, 0); In(Ui.Txt(p, d.title, 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 160, -Ui.TopInset - 132, 800, 40), -600, 0); In(Ui.Ttl(p, d.name, 66, Color.white, TextAnchor.MiddleLeft).At(0, 1, 158, -Ui.TopInset - 168, 800, 84), -600, 0); Ui.Plate(p).At(1, 0, -20, NavTop + 1070, 334, 176); Ui.StarRow(p, d.rarity, d.rarity, 60).At(1, 0, -40, NavTop + 1174, 60 * d.rarity * .88f, 60);
            Ui.Img(p, "weapon" + (int)d.weapon, Color.white).At(1, 0, -40, NavTop + 1080, 92, 92); Ui.Txt(p, Db.Weapons[d.weapon].name, 36, Ui.Cream, TextAnchor.MiddleRight, true).At(1, 0, -144, NavTop + 1098, 200, 56); if (h.awaken > 0) Ui.Tag(p, "覚醒 +" + h.awaken, 30, C(0x8a4ae0), 1, 0, -30, NavTop + 1254, 220, 64); Ui.Btn(p, "キャラビュー", C(0x46509a), () => Look(id), 34).At(0, 1, 32, -Ui.TopInset - 286, 290, 104);
            var sb = Ui.Btn(p, "ストーリー", C(0xc0487a), () => StoryList(id), 34).At(0, 1, 32, -Ui.TopInset - 396, 290, 104); if (Bond.Fresh(h)) Dot(sb); if (Side.Open(S) || S.charms.Count > 0) { var cb = Ui.Btn(p, null, C(0x3a4aa8), () => GearList(id, 1), 34).At(0, 1, 32, -Ui.TopInset - 506, 290, 150); Ui.Txt(cb.transform, "装備", 32, Color.white, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -12, 260, 42); int[] order = { 1, 2, 0 }; bool free = false; for (int k = 0; k < 3; k++) { int sl = order[k]; var c = Charms.Of(S, Charms.On(h, sl)); var pic = Ui.Img(cb.transform, c == null ? "slot" : c.relic > 0 ? "card4" : "card" + c.rarity, c != null && c.relic > 0 ? RelicBack : Color.white).At(0, 0, 26 + k * 82, 20, 74, 74); if (c != null && c.relic > 0) RelicArt(pic.transform, c.relic, 60, 84, -36); else if (c != null) GearArt(pic.transform, c, id, 66); else Ui.Img(pic.transform, Charms.SlotIcon[sl], C(0x8a92c4, .55f)).Fill(8, 8, 8, 8); if (c != null) PlusTag(pic.transform, c, 74); if (c == null && S.charms.Any(x => x.slot == sl && Charms.Fits(x, d) && Charms.Owner(S, x) == null)) free = true; } if (free) Dot(cb); }
            var b = In(Ui.PanelBox(p).At(.5f, 0, 0, NavTop + 2, 1050, 1058), 0, -1100); var t = b.transform; string[] sn = { "HP", "攻撃", "戦力" }; int[] sv = { Mathf.RoundToInt((float)st.hp), Mathf.RoundToInt((float)st.atk), Growth.Power(m) }; for (int i = 0; i < 3; i++) { var c = Ui.Plate(t).At(0, 1, 50 + i * 322, -48, 306, 78); Ui.Txt(c.transform, sn[i], 30, Ui.Sub, TextAnchor.MiddleLeft).At(0, .5f, 28, 0, 120, 50); Ui.Txt(c.transform, sv[i].ToString("#,0"), 42, i == 2 ? Ui.Gold : Color.white, TextAnchor.MiddleRight, true).At(1, .5f, -28, 0, 220, 60); }
            bool maxL = h.level >= Growth.MaxLevel, maxW = h.weaponLevel >= Growth.MaxWeapon; int lc = Growth.LevelManaCost(h.level), wc = Growth.WeaponCost(h.weaponLevel);
            var l1 = Ui.Btn(t, null, maxL ? C(0x59628c) : C(0x9a5af0), () => { int most = Growth.LevelsNow(S, h); if (most > 1 && Guide != 1 && S.guide > 0) Raise("レベル強化", "mana", S.mana, most, k => "レベル " + (h.level + k), k => Enumerable.Range(h.level, k).Sum(x => Growth.LevelManaCost(x)), k => { while (k-- > 0) Growth.LevelUp(S, h); Grown(id); }); else if (Growth.LevelUp(S, h)) { if (S.guide == 0) { S.guide = 1; Ui.Toast("強化成功！ マナとコインはクエストで集めよう"); } Grown(id); } else Ui.Toast(maxL ? "レベルは上限です" : "マナが不足しています"); }).At(0, 1, 44, -140, 472, 146); Ui.Ttl(l1.transform, "レベル " + h.level + (maxL ? "（MAX）" : " → " + (h.level + 1)), 42, Color.white).At(.5f, 1, 0, -18, 440, 54); if (!maxL) { Ui.Img(l1.transform, "mana", Color.white).At(.5f, 0, -84, 20, 56, 56); Ui.Txt(l1.transform, lc.ToString("#,0"), 36, S.mana >= lc ? Color.white : C(0xffb0b0), TextAnchor.MiddleLeft, true).At(.5f, 0, 60, 24, 200, 46); }
            if (Guide == 1 && !maxL && S.mana >= lc) Point(l1);
            // サブクエストが開いたら、覚醒と竜の強化も出す
            bool more = Side.Open(S) || S.lights > 0 || S.scales > 0; int ac = Growth.AwakenCost(h); if (more)
            {
                var l3 = Ui.Btn(t, null, ac == 0 ? C(0x59628c) : C(0xe0609a), () => { if (Growth.AwakenUp(S, h)) Grown(id); else Ui.Toast(ac == 0 ? "覚醒は上限です" : "輝石が不足しています（輝石の祠で入手）"); }).At(1, 1, -44, -140, 312, 146); Ui.Ttl(l3.transform, "覚醒 " + h.awaken + (ac == 0 ? "（MAX）" : " → " + (h.awaken + 1)), ac == 0 ? 31 : 36, Color.white).At(.5f, ac == 0 ? .5f : 1, 0, ac == 0 ? 2 : -20, 300, 50); if (ac > 0) { Ui.Img(l3.transform, "light", Color.white).At(.5f, 0, -64, 18, 62, 62); Ui.Txt(l3.transform, S.lights + "/" + ac, 34, S.lights >= ac ? Color.white : C(0xffb0b0), TextAnchor.MiddleLeft, true).At(.5f, 0, 54, 24, 160, 46); }
                l1.At(0, 1, 44, -140, 312, 146); foreach (var x in l1.GetComponentsInChildren<Text>()) if (x.fontSize == 42) x.fontSize = maxL ? 31 : 34;
            }
            if (maxL) foreach (var x in l1.GetComponentsInChildren<Text>()) x.At(.5f, .5f, 0, 2, 440, 54);
            var l2 = Ui.Btn(t, null, maxW ? C(0x59628c) : C(0xf0963a), () => { int most = Growth.WeaponsNow(S, h); if (most > 1) Raise("武器強化", "coin", S.coins, most, k => "武器 +" + (h.weaponLevel + k), k => Enumerable.Range(h.weaponLevel, k).Sum(x => Growth.WeaponCost(x)), k => { while (k-- > 0) Growth.WeaponUp(S, h); Grown(id); }); else if (Growth.WeaponUp(S, h)) Grown(id); else Ui.Toast(maxW ? "武器は上限です" : "コインが不足しています"); }).At(1, 1, -44, -140, 472, 146); Ui.Ttl(l2.transform, "武器 +" + h.weaponLevel + (maxW ? "（MAX）" : " → +" + (h.weaponLevel + 1)), 42, Color.white).At(.5f, 1, 0, -18, 440, 54); if (!maxW) { Ui.Img(l2.transform, "coin", Color.white).At(.5f, 0, -84, 20, 56, 56); Ui.Txt(l2.transform, wc.ToString("#,0"), 36, S.coins >= wc ? Color.white : C(0xffb0b0), TextAnchor.MiddleLeft, true).At(.5f, 0, 60, 24, 200, 46); }
            if (more) { l2.At(.5f, 1, 0, -140, 312, 146); foreach (var x in l2.GetComponentsInChildren<Text>()) if (x.fontSize == 42) x.fontSize = maxW ? 31 : 34; } if (maxW) foreach (var x in l2.GetComponentsInChildren<Text>()) x.At(.5f, .5f, 0, 2, 440, 54);
            var ls = Leaders.Of(d); string[] kn = { d.s1.name, d.s2.name, "リーダースキル　" + ls.name }, kd = { d.s1.desc, d.s2.desc, ls.Text }; for (int i = 0; i < 3; i++) { float y = -298 - i * 84; var o = Ui.Img(t, "orb", Models.ElementColor(d.element)).At(0, 1, 52, y, 74, 74); Ui.Img(o.transform, "gring", Color.white).Fill(-4, -4, -4, -4); if (i == 2) Ui.Img(o.transform, "star1", Color.white).Fill(9, 9, 9, 9); else Ui.Ttl(o.transform, (i + 1).ToString(), 40, Color.white).Fill(); Ui.Ttl(t, kn[i], 36, i == 2 ? Ui.Gold : Color.white, TextAnchor.MiddleLeft).At(0, 1, 146, y + 4, 850, 44); Ui.Txt(t, kd[i], 30, Ui.Cream, TextAnchor.MiddleLeft).At(0, 1, 146, y - 38, 870, 40); }
            Ui.Img(t, "line", Color.white).At(.5f, 1, 0, -541, 800, 40); Ui.Txt(t, "装備ドラゴン", 34, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 56, -574, 400, 46); Ui.Txt(t, m.dragon == null ? "未装備だと竜化できません" : AuraText(m), 30, Ui.Gold, TextAnchor.MiddleRight, true).At(1, 1, -56, -574, 700, 46);
            float step = Mathf.Min(191, 959f / Db.Dragons.Length); for (int i = 0; i < Db.Dragons.Length; i++)
            {
                var g = Db.Dragons[i]; bool own = S.DragonOf(g.id) != null, on = h.dragon == g.id; var owner = S.heroes.FirstOrDefault(x => x.dragon == g.id); var c = Ui.Btn(t, null, Color.white, () => { if (!own) { Ui.Toast(g.id == "vulka" ? "第1章で入手できます" : g.fes != null ? "イベント召喚で入手できます" : S.summonOpen ? "召喚で入手できます" : "召喚の解放後に入手できます"); return; } Growth.Equip(S, h, on ? "" : g.id); app.Save(); Sound.Play("ok"); Detail(id); }, 30, own ? "card" + g.rarity : "slot").At(0, 1, 50 + i * step, -622, step - 9, 176);
                var pic = Ui.Pic(c.transform, Ui.Face(g.id)).At(.5f, 1, 0, -6, Mathf.Min(138, step - 21), Mathf.Min(138, step - 21)); pic.color = own ? Color.white : new Color(.08f, .1f, .2f, .9f); if (own) Ui.Img(c.transform, "cardf" + g.rarity, Color.white).Fill(); else Ui.Img(c.transform, "lock", Color.white).At(.5f, .5f, 0, 14, 70, 70); Ui.ElementIcon(c.transform, g.element, 48).At(0, 1, 0, 0, 48, 48); Ui.Txt(c.transform, own ? g.name : "未入手", 28, Color.white, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 9, 176, 38); if (owner != null && !on) Ui.Txt(c.transform, Db.Hero(owner.id).name, 24, Ui.Cream, TextAnchor.MiddleRight, true).At(1, 1, -12, -10, 120, 34); if (on) Ui.Img(c.transform, "pick", Color.white).Fill(-8, -8, -8, -8); if (own && S.DragonOf(g.id).awaken > 0) Ui.Txt(c.transform, "+" + S.DragonOf(g.id).awaken, 32, Ui.Gold, TextAnchor.MiddleRight, true).At(1, 0, -14, 50, 80, 40);
            }
            if (more && m.dragon != null)
            {
                var ds = S.DragonOf(h.dragon); int dc = Growth.DragonCost(ds); var l4 = Ui.Btn(t, null, dc == 0 ? C(0x59628c) : C(0x1f9a90), () => { if (Growth.DragonUp(S, ds)) Grown(id); else Ui.Toast(dc == 0 ? "竜の強化は上限です" : "竜鱗が不足しています（竜の巣で入手）"); }).At(.5f, 1, 0, -810, 960, 98);
                Ui.Ttl(l4.transform, m.dragon.name + "を強化　+" + ds.awaken + (dc == 0 ? "（MAX）" : " → +" + (ds.awaken + 1)), 38, Color.white, dc == 0 ? TextAnchor.MiddleCenter : TextAnchor.MiddleLeft).Fill(dc == 0 ? 0 : 60, 12, 0, 4); if (dc > 0) { Ui.Img(l4.transform, "scale", Color.white).At(1, .5f, -190, 3, 64, 64); Ui.Txt(l4.transform, S.scales + "/" + dc, 36, S.scales >= dc ? Color.white : C(0xffb0b0), TextAnchor.MiddleLeft, true).At(1, .5f, -36, 3, 144, 50); }
            }
            else Ui.Txt(t, d.profile, 31, Ui.Sub, TextAnchor.UpperLeft).Wrap(1.1f).At(.5f, 1, 0, -814, 930, 96); Ui.Btn(t, "戻る", C(0x46509a), Party, 44).At(.5f, 0, 0, 34, 460, 112); Nav(p, 2);
        }
        /// <summary>キャラクターを間近でながめる画面。指で回し、顔・全身・ポーズを切りかえる。</summary>
        void Gaze(string id, bool face = false, int pose = 0) { App.Need(id + " " + Models.RelicFile(Charms.GearOf(S, S.Hero(id)).relic), () => ShowGaze(id, face, pose)); }
        static readonly int[] gazeThemes = { 1, 3, 0, 5, 4 };
        void ShowGaze(string id, bool face, int pose)
        {
            var d = Db.Hero(id); var p = Open(); var at = new Vector3(0, 0, -1);
            Set("gaze" + id + (S.Hero(id) == null ? 0 : S.Hero(id).arms), gazeThemes[Mathf.Clamp((int)d.element, 0, 4)], new Vector3(0, 1.3f, -6.3f), new Vector3(0, .8f, -1), () => Put(Models.Hero(d, null, S.Hero(id) == null ? 0 : Charms.GearOf(S, S.Hero(id)).relic), 0, -1, 172)); actors[0].root.gameObject.SetActive(true); if (face) { camPos = new Vector3(0, 1.42f, -3.5f); camLook = new Vector3(0, 1.22f, -1); } else { camPos = new Vector3(0, 1.3f, -6.3f); camLook = new Vector3(0, .8f, -1); }
            UnitState[] states = { UnitState.Idle, UnitState.Attack, UnitState.Charging, UnitState.Skill, UnitState.Move, UnitState.Transform }; string[] names = { "待機", "攻撃", "ため", "スキル", "走る", "竜化" }; poses[0] = states[pose];
            Ui.Img(p, "vignette", Color.white).Fill(-200, 0, -200, 0); In(Ui.Img(p, "ribbon", Color.white).At(0, 1, 0, -Ui.TopInset - 24, 680, 150), -700, 0); In(Ui.ElementIcon(p, d.element, 118).At(0, 1, 28, -Ui.TopInset - 40, 118, 118), -700, 0); In(Ui.Txt(p, d.title, 34, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 166, -Ui.TopInset - 40, 800, 46), -700, 0); In(Ui.Ttl(p, d.name, 70, Color.white, TextAnchor.MiddleLeft).At(0, 1, 164, -Ui.TopInset - 78, 800, 86), -700, 0);
            Ui.Txt(p, "スワイプで回転", 32, Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, Ui.BottomInset + 190, 900, 50);
            Ui.Btn(p, "戻る", C(0x46509a), () => Detail(id), 42).At(0, 0, 40, Ui.BottomInset + 40, 300, 124); Ui.Btn(p, face ? "全身" : "アップ", Ui.Orange, () => Gaze(id, !face, pose), 42).At(.5f, 0, 0, Ui.BottomInset + 40, 340, 124); Ui.Btn(p, "ポーズ: " + names[pose], C(0x9a5af0), () => Gaze(id, face, (pose + 1) % states.Length), 36).At(1, 0, -40, Ui.BottomInset + 40, 300, 124);
            if (Ui.Illust(id) != null) Ui.Btn(p, "イラスト", Ui.Gold, () => Art(id), 38).At(1, 1, -40, -Ui.TopInset - 40, 250, 104);
            float last = 0; bool held = false; tick = dt =>
            {
                bool on = Input.touchCount > 0 || Input.GetMouseButton(0); float x = Input.touchCount > 0 ? Input.GetTouch(0).position.x : Input.mousePosition.x;
                if (on && held) actors[0].root.Rotate(0, (last - x) / Screen.width * 260, 0); held = on; last = x;
            };
        }
        /// <summary>じっくり見る。まずイラストを見せ、そこから3Dにも切りかえられる。</summary>
        void Look(string id) { if (Ui.Illust(id) == null) { Gaze(id); return; } Set("look" + id, gazeThemes[Mathf.Clamp((int)Db.Hero(id).element, 0, 4)], new Vector3(0, 1.3f, -6.3f), new Vector3(0, .8f, -1), () => { }); Art(id); }
        void Art(string id)
        {
            var d = Db.Hero(id); var t = Ui.Illust(id); var p = Open(); if (actors.Count > 0) actors[0].root.gameObject.SetActive(false); var z = Ui.Fit(t, 1080, 1920 - 260); var pic = Ui.Pic(p, t).At(.5f, 0, 0, Ui.BottomInset + 180, z.x, z.y); Ui.Txt(p, d.title, 40, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 44, -Ui.TopInset - 24, 800, 50); Ui.Txt(p, d.name, 84, Color.white, TextAnchor.MiddleLeft, true).At(0, 1, 42, -Ui.TopInset - 74, 800, 100);
            var alt = Ui.Illust(id + "_serious"); float bx = alt == null ? 215 : 345, bw = alt == null ? 400 : 325; Ui.Btn(p, "戻る", C(0x46509a), () => Detail(id), 42).At(.5f, 0, -bx, Ui.BottomInset + 40, bw, 120); Ui.Btn(p, "3Dを見る", C(0x9a5af0), () => Gaze(id), 42).At(.5f, 0, bx, Ui.BottomInset + 40, bw, 120); if (alt != null) Ui.Btn(p, "表情", Ui.Orange, () => pic.texture = pic.texture == t ? alt : t, 42).At(.5f, 0, 0, Ui.BottomInset + 40, bw, 120); float a = 0; tick = dt => { a += dt; float q = Mathf.Clamp01(a * 3); pic.color = new Color(1, 1, 1, q); pic.rectTransform.anchoredPosition = new Vector2(0, Ui.BottomInset + 180 - (1 - q) * 40); };
        }
        static string AuraText(PartyMember m) { float k = Growth.AuraRate(m); return "攻撃 +" + Mathf.RoundToInt(m.dragon.atkAura * k * 100) + "%　HP +" + Mathf.RoundToInt(m.dragon.hpAura * k * 100) + "%" + (m.dragon.element != m.def.element ? "（属性ちがい）" : "（属性一致）"); }
        /// <summary>何段上げるかをえらぶ。1段、5段、10段、いま上げられるだけ。</summary>
        void Raise(string title, string icon, int have, int most, Func<int, string> name, Func<int, int> cost, Action<int> up)
        {
            var steps = new[] { 1, 5, 10, most }.Where(k => k <= most).Distinct().OrderBy(k => k).ToList(); var back = Ui.Img(root, "flat", C(0x080b1c, .8f), true); back.Fill(-1200, 0, -1200, 0); var t = Ui.PanelBox(back.transform).At(.5f, .5f, 0, 0, 940, 430 + steps.Count * 146).transform;
            Ui.Ttl(t, title, 54, Ui.Gold).At(.5f, 1, 0, -48, 800, 70); Ui.Img(t, icon, Color.white).At(.5f, 1, -120, -130, 56, 56); Ui.Txt(t, "所持 " + have.ToString("#,0"), 36, Ui.Cream, TextAnchor.MiddleLeft, true).At(.5f, 1, 70, -134, 300, 50);
            for (int i = 0; i < steps.Count; i++)
            {
                int k = steps[i]; bool all = k == most; var b = Ui.Btn(t, null, all ? Ui.Orange : C(0x3a4aa8), () => { UnityEngine.Object.Destroy(back.gameObject); up(k); }).At(.5f, 1, 0, -212 - i * 146, 820, 130); Ui.Ttl(b.transform, name(k), 46, Color.white, TextAnchor.MiddleLeft).At(0, .5f, 44, 4, 330, 64); Ui.Txt(b.transform, all ? "上げられるだけ" : k + "段", all ? 27 : 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, .5f, 344, 3, 250, 50);
                Ui.Img(b.transform, icon, Color.white).At(1, .5f, -186, 3, 54, 54); Ui.Txt(b.transform, cost(k).ToString("#,0"), 36, Color.white, TextAnchor.MiddleLeft, true).At(1, .5f, -26, 3, 150, 50);
            }
            Ui.Btn(t, "キャンセル", C(0x46509a), () => UnityEngine.Object.Destroy(back.gameObject), 42).At(.5f, 0, 0, 48, 400, 118);
        }
        /// <summary>並べかたのボタン。押すと、えらぶ小さな窓がひらく。</summary>
        Button SortBtn(Transform p, string[] names, int now, Action<int> done)
        {
            now = Mathf.Clamp(now, 0, names.Length - 1); var b = Ui.Btn(p, null, C(0x46509a), () =>
            {
                var back = Ui.Img(root, "flat", C(0x080b1c, .8f), true); back.Fill(-1200, 0, -1200, 0); var t = Ui.PanelBox(back.transform).At(.5f, .5f, 0, 0, 760, 330 + names.Length * 128).transform; Ui.Ttl(t, "ソート", 54, Ui.Gold).At(.5f, 1, 0, -48, 600, 70);
                for (int i = 0; i < names.Length; i++) { int k = i; var c = Ui.Btn(t, names[i], i == now ? Ui.Orange : C(0x3a4aa8), () => { UnityEngine.Object.Destroy(back.gameObject); done(k); }, 42).At(.5f, 1, 0, -144 - i * 128, 620, 114); }
                Ui.Btn(t, "閉じる", C(0x46509a), () => UnityEngine.Object.Destroy(back.gameObject), 40).At(.5f, 0, 0, 44, 340, 106);
            });
            Ui.Txt(b.transform, "ソート", 23, Ui.Cream, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -8, 300, 30); Ui.Txt(b.transform, names[now], 32, Color.white, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 10, 300, 42); return b;
        }
        void Grown(string id) { app.Save(); Sound.Play("buff"); Detail(id); fx.Pillar(new Vector3(0, 0, -1.2f), Ui.Gold, .8f, 4, .6f); fx.Rise(new Vector3(0, 0, -1.2f), Ui.Gold, 14, .8f); }

        // ---------- 召喚 ----------
        /// <summary>竜門を守る2体。向かい合わせに立つ。</summary>
        void Gate(Transform p, float y, float h) { Stand(p, "nidra", -300, y, h, true); Stand(p, "solaris", 300, y, h); }
        void SummonGate()
        {
            if (!S.summonOpen) { Ui.Toast("第2章をクリアで召喚が解放されます"); return; }
            var p = Open(); Sound.Music("home"); Set("summon", 5, new Vector3(0, 3.2f, -14.4f), new Vector3(0, .9f, 0), () => { }); tick = PaintGate(p); Trio(p, Summon.Newest, false); Money(p); Head(p, "竜門召喚"); GateTabs(p, 0); float r5 = Summon.CurrentRate5(S);
            var b = In(Ui.PanelBox(p).At(.5f, 0, 0, NavTop + 6, 1050, 600), 0, -700); var t = b.transform; Ui.Ttl(t, "キャラまたは竜が出現", 42, Ui.Cream).At(.5f, 1, 0, -44, 960, 54); Ui.Img(t, "line", Color.white).At(.5f, 1, 0, -98, 760, 40); Rates(t, r5);
            Ui.Txt(t, "★5が出るまで、10回ごとに確率が0.5%上がります\n10回召喚は★4以上が1つ確定。同じ仲間は覚醒 +6%\n竜晶石はクエストで手に入ります。課金はありません", 31, Ui.Sub).Wrap(1f).At(.5f, 1, 0, -226, 960, 150); Pulls(t, false); if (Guide == 2) Point(t.GetChild(t.childCount - 1), false); Nav(p, 3);
        }
        /// <summary>★5・4・3の確率の札。</summary>
        static void Rates(Transform t, float r5) { float[] rate = { r5, Summon.Rate4, 1 - r5 - Summon.Rate4 }; for (int i = 0; i < 3; i++) { var c = Ui.Plate(t).At(0, 1, 50 + i * 322, -142, 306, 74); Ui.Img(c.transform, "star1", i == 0 ? Color.white : i == 1 ? C(0xc8d8ff) : C(0xe0a888)).At(0, .5f, 18, 2, 58, 58); Ui.Ttl(c.transform, (5 - i).ToString(), 40, Color.white, TextAnchor.MiddleLeft).At(0, .5f, 82, 0, 60, 60); Ui.Txt(c.transform, (rate[i] * 100).ToString("0.0") + "%", 40, i == 0 ? Ui.Gold : Color.white, TextAnchor.MiddleRight, true).At(1, .5f, -26, 0, 220, 60); } }
        /// <summary>1回・10回のボタン。fes ならイベント召喚。</summary>
        void Pulls(Transform t, bool fes) { int[] num = { 1, 10 }, cost = { Summon.SingleCost, Summon.TenCost }; for (int i = 0; i < 2; i++) { int n = num[i]; var c = Ui.Btn(t, null, S.gems >= cost[i] ? (i == 0 ? Ui.Blue : Ui.Orange) : C(0x59628c), () => Draw(n, fes), 48).At(i, 0, i == 0 ? 50 : -50, 46, i == 0 ? 440 : 490, 176); Ui.Ttl(c.transform, n + "回召喚", 58, Color.white).At(.5f, 1, 0, -20, 460, 76); Ui.Img(c.transform, "gem", Color.white).At(.5f, 0, -76, 24, 58, 58); Ui.Txt(c.transform, cost[i].ToString("#,0"), 38, Color.white, TextAnchor.MiddleLeft, true).At(.5f, 0, 66, 28, 200, 48); } }
        void Draw(int n, bool fes)
        {
            if (fes && FesNow() == null) return;
            var rng = new System.Random(unchecked(Environment.TickCount * 31 + S.summons)); var res = fes ? Festival.Draw(S, n, rng) : Summon.Draw(S, n, rng); if (res == null) { Ui.Toast("竜晶石が不足しています"); return; } S.guide = Mathf.Max(S.guide, 2); app.Save(); Rite(res.Max(r => r.rarity), () => ShowDraw(res, fes));
        }
        /// <summary>召喚の光の演出。いちばん良い結果の色に変わり、終わると結果を出す。</summary>
        void Rite(int best, Action result)
        {
            var col = best >= 5 ? Ui.Gold : best == 4 ? C(0x9fc4ff) : C(0xe0a070);
            var p = Open(); Sound.Play("summon"); var back = Paint(p, "gate"); Ui.Img(p, "vignette", Color.white).Fill(-200, 0, -200, 0); var dark = Ui.Img(p, "flat", C(0x0a0628, 0)); dark.Fill(-1200, 0, -1200, 0); var rays = Ui.Img(p, "rays", new Color(1, 1, 1, 0)).At(.5f, .5f, 0, GateMid, 1900, 1900); var ring = Ui.Img(p, "magic", new Color(1, 1, 1, 0)).At(.5f, .5f, 0, GateMid, 980, 980); var ring2 = Ui.Img(p, "magic", new Color(1, 1, 1, 0)).At(.5f, .5f, 0, GateMid, 560, 560); var core = Ui.Img(p, "glow", new Color(1, 1, 1, 0)).At(.5f, .5f, 0, GateMid, 500, 500); var star = Ui.Img(p, "twinkle", new Color(1, 1, 1, 0)).At(.5f, .5f, 0, GateMid, 600, 600);
            var white = Ui.Img(p, "flat", new Color(1, 1, 1, 0), true); white.Fill(-1200, 0, -1200, 0); Ui.Txt(p, "タップでスキップ", 34, Ui.Sub, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, Ui.BottomInset + 80, 600, 50); float t = 0, beat = 0; bool shown = false, burst = false; var btn = white.gameObject.AddComponent<Button>(); btn.transition = Selectable.Transition.None; Action show = () => { if (shown) return; shown = true; result(); }; btn.onClick.AddListener(() => show()); camPos = new Vector3(0, 5.5f, -17); camLook = new Vector3(0, 2.6f, 0);
            tick = dt =>
            {
                // 白い光で始まり、いちばん良い結果の色に変わる
                t += dt; beat -= dt; float q = Mathf.Clamp01(t * 1.5f), hot = Mathf.Clamp01((t - 1.25f) * 4); var c = Color.Lerp(C(0xbfd8ff), col, hot); if (beat <= 0 && t < 2.1f) { beat = .2f; fx.Ring(Vector3.zero, c, 6, .5f, .6f); fx.Pillar(Vector3.zero, c, .6f + t, 9, .5f); fx.Rise(Vector3.zero, c, 8, 4); } if (t > 1.25f && !burst) { burst = true; Sound.Play(best >= 5 ? "dragon" : "ready"); }
                dark.color = C(0x0a0628, q * .55f); ring.color = new Color(c.r, c.g, c.b, q * .9f); ring2.color = new Color(1, 1, 1, q * .7f); Spin(ring, t * t * 150); Spin(ring2, -t * t * 230); float pull = 1.35f - .35f * q + hot * hot * .5f; ring.transform.localScale = Vector3.one * pull; ring2.transform.localScale = Vector3.one * (pull * (1 + .1f * Mathf.Sin(t * 14))); rays.color = new Color(c.r, c.g, c.b, hot * .8f); Spin(rays, t * 40); core.color = new Color(c.r, c.g, c.b, q); core.transform.localScale = Vector3.one * (.4f + t * .9f + hot * 1.6f); star.color = new Color(1, 1, 1, q); star.transform.localScale = Vector3.one * (.3f + .25f * t + hot); Spin(star, t * 60);
                float near = t * t * .09f; back.localScale = Vector3.one * (1 + near); back.anchoredPosition = new Vector2(0, -GateMid * near); // 門へ吸いこまれるように近づく
                white.color = new Color(1, 1, 1, Mathf.Clamp01((t - 1.95f) * 2.6f)); if (t > 2.4f) show();
            };
        }
        void ShowDraw(List<SummonResult> res, bool fes)
        {
            var p = Open(); flash = 1; Paint(p, "gate"); Ui.Img(p, "flat", C(0x141040, .72f)).Fill(-1200, 0, -1200, 0); Ui.Img(p, "vignette", Color.white).Fill(-200, 0, -200, 0); bool one = res.Count == 1; var big = one ? Ui.Img(p, "rays", res[0].rarity >= 5 ? C(0xffd36b, .85f) : C(0xa8c4ff, .5f)).At(.5f, .5f, 0, 80, 1700, 1700) : null; Money(p); Head(p, "召喚結果"); var cards = new List<RectTransform>(); var beams = new List<Image>(); float w = one ? 560 : 316, h = one ? 690 : 324;
            for (int i = 0; i < res.Count; i++)
            {
                var r = res[i]; string id = r.hero != null ? r.hero.id : r.dragon.id; var c = Ui.Rect(p, "Card"); if (one) c.At(.5f, .5f, 0, 80, w, h); else c.At(0, 1, 46 + i % 3 * 336 + (i == 9 ? 336 : 0), -Ui.TopInset - 236 - i / 3 * 334, w, h); if (r.rarity >= 5 && !one) beams.Add(Ui.Img(c, "rays", C(0xffe27a, .95f)).Fill(-110, -110, -110, -110)); Ui.Img(c, "card" + r.rarity, Color.white).Fill();
                float s = one ? 510 : 268; var art = one ? Ui.Illust(id) : null; if (art != null) { var z = Ui.Fit(art, 1000, 895); Ui.Pic(c, art).At(.5f, 0, 0, 130, z.x, z.y); } else Ui.Pic(c, Ui.Face(id)).At(.5f, 1, 0, -12, s, s); Ui.Img(c, "cardf" + r.rarity, Color.white).Fill(); Ui.ElementIcon(c, r.hero != null ? r.hero.element : r.dragon.element, one ? 110 : 74).At(0, 1, 2, -2, one ? 110 : 74, one ? 110 : 74);
                Ui.Ttl(c, r.Name, one ? 64 : 38, Color.white).At(.5f, 0, 0, one ? 92 : 54, w, one ? 80 : 50); float z2 = one ? 62 : 36; Ui.StarRow(c, r.rarity, r.rarity, z2).At(.5f, 0, 0, one ? 26 : 18, z2 * r.rarity * .88f, z2); string tag = r.isNew ? "NEW" : r.mana > 0 ? "マナ+" + r.mana : "覚醒+1"; Ui.Tag(c, tag, 27, r.isNew ? C(0xe8404f) : C(0x5a6ad0), 1, 1, 8, 4, r.isNew ? 126 : 170, 58); cards.Add(c); c.localScale = Vector3.zero;
            }
            Sound.Play("win", .6f, 1.2f); float t = 0; int seen = 0; tick = dt =>
            {
                t += dt; if (big != null) Spin(big, time * 12); foreach (var b in beams) Spin(b, time * 20);
                for (int i = 0; i < cards.Count; i++) { float q = Mathf.Clamp01((t - .15f - i * .13f) * 4.5f); if (q > 0 && seen <= i) { seen = i + 1; if (i > 0) Sound.Play(res[i].rarity >= 5 ? "ready" : "tap", .6f, 1 + i * .05f); } float e = 1 - (1 - q) * (1 - q); cards[i].localScale = new Vector3(e * (q < 1 ? Mathf.Abs(Mathf.Cos((1 - q) * 4.7f)) : 1), e * (1 + Mathf.Sin(q * 3.14f) * .15f), 1); }
            };
            int n = res.Count; Ui.Btn(p, n >= 10 ? "もう10回召喚" : "もう1回召喚", (n >= 10 ? S.gems >= Summon.TenCost : S.gems >= Summon.SingleCost) ? Ui.Orange : C(0x59628c), () => Draw(n, fes), 46).At(1, 0, -40, NavTop + 8, 480, 134); Ui.Btn(p, "戻る", C(0x46509a), fes ? (Action)FesGate : SummonGate, 46).At(0, 0, 40, NavTop + 8, 480, 134); Nav(p, 3);
        }

        // ---------- 会話 ----------
        /// <summary>クリアした話の会話を、はじめから読み返す。報酬はない。</summary>
        void Reread(QuestDef q)
        {
            Action back = () => QuestDetail(q, false), after = () => Talk(q.after, q, back); Talk(q.before, q, q.awakening == null ? after : () => Talk(q.awakening, q, after));
        }
        public void Talk(Line[] lines, QuestDef q, Action done)
        {
            var p = Open(); Sound.MusicAfter("story");
            var night = Ui.Img(p, "flat", C(0x0a1246, .52f)).Fill(-1200, 0, -1200, 0); bool king = false;
            Action<string> view = v =>
            {
                var w = v.Split(' '); king = w.Contains("竜王"); night.gameObject.SetActive(w.Contains("夜")); bool far = king;
                Set("talk" + q.id + v, int.Parse(w[0]), new Vector3(0, far ? 3.0f : 2.8f, far ? -19f : -11.6f), new Vector3(0, far ? 1.9f : .5f, 0), () => { if (far) { var r = Models.Enemy(Db.Enemy("valganos"), Element.Dark); Put(r, 0, 1.6f, 184, r.scale); } });
            };
            view(lines[0].who == Scenario.View ? lines[0].text : q.theme.ToString());
            Ui.Img(p, "vignette", C(0xffffff, .7f)).Fill(-200, 0, -200, 0); In(Ui.Img(p, "ribbon", Color.white).At(0, 1, 0, -Ui.TopInset - 40, 700, 108), -700, 0); In(Ui.Ttl(p, q.chapter + "　" + q.name, 46, Color.white, TextAnchor.MiddleLeft).At(0, 1, 40, -Ui.TopInset - 58, 640, 70), -700, 0);
            var bust = Ui.Bust(p); var face0 = Ui.Rect(p, "Face").At(0, 0, 46, Ui.BottomInset + 452, 340, 396); var plate = Ui.Img(face0, "card4", Color.white); plate.Fill(); var pic = Ui.Pic(face0, null); var rim = Ui.Img(face0, "cardf4", Color.white); rim.Fill(); var b = Ui.PanelBox(p, .97f, false).At(.5f, 0, 0, Ui.BottomInset + 90, 1050, 400); var name = Ui.Tag(p, "", 42, Ui.Orange, 0, 0, 400, Ui.BottomInset + 448, 420, 92); var tagImg = name.transform.parent.GetComponent<Image>(); var text = Ui.Txt(b.transform, "", 48, Ui.Cream, TextAnchor.UpperLeft).Wrap(1.2f); text.Fill(74, 50, 74, 78); var mark = Ui.Img(b.transform, "twinkle", Ui.Gold).At(1, 0, -56, 50, 54, 54); int at = -1; float shown = 0, shake = 0; string full = "";
            Action next = () =>
            {
                if (at >= 0 && shown < full.Length) { shown = 999; return; }
                if (++at >= lines.Length) { done(); return; }
                if (lines[at].who == Scenario.View) { if (at > 0) { view(lines[at].text); bust.transform.parent.gameObject.SetActive(false); } at++; } var l = lines[at]; bool tell = l.who == Scenario.Narrator; name.transform.parent.gameObject.SetActive(!tell); text.color = tell ? C(0xc9d2f5) : Ui.Cream; if (tell) { full = Ui.Lines(l.text); shown = 0; face0.gameObject.SetActive(false); bust.color = C(0x565c86); return; } face0.gameObject.SetActive(true);
                bool hid = l.who[0] == '?'; string id = hid && l.who != "???" ? l.who.Substring(1) : l.who; var hero = Db.Heroes.FirstOrDefault(x => x.id == id); full = Ui.Lines(l.text); shown = 0; name.text = hero != null ? hero.name : id; var beast = Db.Dragon(id); if (beast != null) name.text = beast.name; var foe = Db.Enemies.FirstOrDefault(x => x.id == id); if (foe != null) name.text = foe.id.StartsWith("nerine") ? "ネリネ" : foe.name; string npc = Scenario.Person(id); if (npc != null) name.text = npc; if (hid) name.text = "???"; name.fontSize = name.text.Length > 8 ? 34 : 42; string face = hero != null ? hero.id : beast != null ? beast.id : foe != null ? foe.id : npc != null ? id : "vald"; var art = Ui.Illust(face == "whale" ? "whale_talk" : face, l.face); plate.gameObject.SetActive(art == null); rim.gameObject.SetActive(art == null); Ui.Show(bust, art, 0, true); pic.gameObject.SetActive(art == null); pic.At(.5f, 1, 0, -8, 326, 326); tagImg.color = hero != null ? Models.ElementColor(hero.element) : beast != null ? Models.ElementColor(beast.element) : C(0x5a3a8a); shake = 1;
                if (foe != null && king) face0.gameObject.SetActive(false); if (art == null) pic.texture = app.portraits.Get(face); pic.color = bust.color = hid ? new Color(.05f, .05f, .12f, 1) : Color.white;
            };
            var hit = Ui.Btn(p, null, new Color(0, 0, 0, 0), next, 30, "flat"); hit.Fill(-1200, 0, -1200, 0); Ui.Btn(p, "スキップ", C(0x46509a), done, 36).At(1, 1, -24, -Ui.TopInset - 40, 240, 108); tick = dt => { shake = Mathf.Max(0, shake - dt * 5); face0.localScale = Vector3.one * (1 + .05f * Mathf.Sin(shake * 3.14f)); bust.transform.localScale = Vector3.one * (1 + .012f * Mathf.Sin(shake * 3.14f)); Spin(mark, time * 90); shown += dt * 32; text.text = full.Substring(0, Mathf.Clamp((int)shown, 0, full.Length)); mark.color = C(0xffd36b, shown >= full.Length ? .6f + .4f * Mathf.Sin(time * 6) : 0); }; next();
        }

        // ---------- 仲間が増えた ----------
        public void Joined(string id, Action done)
        {
            var d = Db.Hero(id); var col = Models.ElementColor(d.element); var p = Open(); Sound.Play("win", .8f);
            Set("join" + id, 5, new Vector3(0, 2.1f, -8.6f), new Vector3(0, .62f, 0), () => { if (Ui.Illust(id) == null) Put(Models.Hero(d), 0, -1.4f, 180, 1.1f, UnitState.Transform); }); var glow = Ui.Illust(id) == null ? null : PaintGate(p, .7f);
            var rays = Ui.Img(p, "rays", new Color(col.r, col.g, col.b, .2f)).At(.5f, .5f, 0, 120, 1700, 1700); Ui.Img(p, "vignette", Color.white).Fill(-200, 0, -200, 0); fx.Pillar(new Vector3(0, 0, -1.4f), col, 1, 7, .9f); fx.Ring(new Vector3(0, 0, -1.4f), col, 4, .5f, .7f); fx.Rise(new Vector3(0, 0, -1.4f), Ui.Gold, 24, 1.6f); var art = NoteArt(p, id);
            var b = In(Ui.PanelBox(p).At(.5f, 0, 0, Ui.BottomInset + 90, 1050, 530), 0, -670, .1f); var t = b.transform; Ui.ElementIcon(t, d.element, 120).At(0, 1, 60, -56, 120, 120); Ui.Txt(t, d.title, 38, Ui.Sub, TextAnchor.MiddleLeft, true).At(0, 1, 206, -50, 760, 50); Ui.Ttl(t, d.name, 88, Color.white, TextAnchor.MiddleLeft).At(0, 1, 204, -96, 760, 100);
            Ui.Img(t, "line", Color.white).At(.5f, 1, 0, -206, 800, 44); Ui.Txt(t, "「" + d.quote + "」", 42, Ui.Cream).At(.5f, 1, 0, -258, 960, 60); NoteEnd(p, t, d.name + "が 仲間になった！", rays, done, art); tick += glow;
        }
        public void Contracted(string id, Action done)
        {
            var d = Db.Dragon(id); var col = Models.ElementColor(d.element); var p = Open(); Sound.Play("dragon", .8f); gateSize = 1.35f; Set("contract" + id, 5, new Vector3(0, 2.6f, -12.5f), new Vector3(0, 1.1f, 0), () => { if (Ui.Illust(id) == null) Put(Models.Dragon(d), 0, 1, 188, 1.35f); }); gateSize = 1; flash = 1; var glow = Ui.Illust(id) == null ? null : PaintGate(p, .7f);
            var rays = Ui.Img(p, "rays", new Color(col.r, col.g, col.b, .2f)).At(.5f, .5f, 0, 220, 1700, 1700); Ui.Img(p, "vignette", Color.white).Fill(-200, 0, -200, 0); fx.Transform(new Vector3(0, 0, 1), col); fx.Rise(new Vector3(0, 0, 0), Ui.Gold, 24, 3); var art = NoteArt(p, id);
            var b = In(Ui.PanelBox(p).At(.5f, 0, 0, Ui.BottomInset + 90, 1050, 530), 0, -670, .1f); var t = b.transform; Ui.ElementIcon(t, d.element, 110).At(0, 1, 60, -46, 110, 110); Ui.Ttl(t, d.name, 80, Color.white, TextAnchor.MiddleLeft).At(0, 1, 196, -50, 760, 100); Ui.Img(t, "line", Color.white).At(.5f, 1, 0, -170, 800, 44);
            Ui.Txt(t, "竜とともに戦うと、オレンジのゲージがたまります。\n満タンになったら、右下のボタンで「竜化」！", 36, Ui.Cream).Wrap(1.25f).At(.5f, 1, 0, -224, 960, 110); NoteEnd(p, t, d.name + "と 契約した！", rays, done, art); tick += glow;
        }
        public void GateOpened(Action done)
        {
            var p = Open(); Sound.Play("dragon", .7f); gateSize = 1.35f; Set("gateopen", 5, new Vector3(0, 3.4f, -15.5f), new Vector3(0, 2.4f, 0), () => { }); gateSize = 1; flash = 1; Paint(p, "gate");
            var rays = Ui.Img(p, "rays", C(0xffe08a, .45f)).At(.5f, .5f, 0, 260, 1700, 1700); Ui.Img(p, "vignette", Color.white).Fill(-200, 0, -200, 0); fx.Pillar(Vector3.zero, Ui.Gold, 1.6f, 9, 1.1f); fx.Rise(Vector3.zero, Ui.Gold, 24, 4); Gate(p, Ui.BottomInset + 760 + Spare * .4f, 620 + Spare * .1f);
            var b = In(Ui.PanelBox(p).At(.5f, 0, 0, Ui.BottomInset + 90, 1050, 530), 0, -670, .1f); var t = b.transform; Ui.Txt(t, "「召喚」が解放されました！", 38, Color.white, TextAnchor.MiddleCenter, true).At(.5f, 1, 0, -60, 980, 60); Ui.Img(t, "line", Color.white).At(.5f, 1, 0, -132, 800, 44); Ui.Img(t, "gem", Color.white).At(.5f, 1, -190, -190, 110, 110); Ui.Ttl(t, "+" + Rewards.SummonGift.ToString("#,0"), 80, C(0x9fe0ff), TextAnchor.MiddleLeft).At(.5f, 1, 100, -196, 400, 100); NoteEnd(p, t, "竜門が ひらいた！", rays, done);
        }
        /// <summary>仲間・契約の画面の大きなイラスト。無い人物は null（3Dの人物が立つ）。</summary>
        RawImage NoteArt(RectTransform p, string id) { var t = Ui.Illust(id); if (t == null) return null; var i = Ui.Bust(p, 590, 270, 500); Ui.Show(i, t, 500); i.color = Color.black; return i; }
        void NoteEnd(RectTransform p, Transform box, string title, Image rays, Action done, RawImage art = null)
        {
            var band = Ui.Img(p, "flat", C(0x0d0a30, .6f)).At(.5f, 1, 0, -Ui.TopInset - 90, 2400, 150); Ui.Img(band.transform, "line", Color.white).At(.5f, 1, 0, 26, 1060, 52); Ui.Img(band.transform, "line", Color.white).At(.5f, 0, 0, -26, 1060, 52); var head = Ui.Ttl(p, title, title.Length > 12 ? 74 : 86, Ui.Gold).At(.5f, 1, 0, -Ui.TopInset - 98, 1080, 130);
            Ui.Btn(box, "進む", Ui.Orange, done, 54).At(.5f, 0, 0, 46, 560, 136); float a = 0; var up = art == null ? Vector2.zero : art.rectTransform.anchoredPosition;
            tick = dt =>
            {
                a += dt; Spin(rays, time * 9); float z = Mathf.Clamp01(a * 4); head.transform.localScale = Vector3.one * Mathf.Lerp(2f, 1, z * (2 - z)); if (art == null) return;
                float s = Mathf.Clamp01(a * 2.2f), c = Mathf.Clamp01(a * 2.4f - .7f); s = 1 - (1 - s) * (1 - s); art.rectTransform.anchoredPosition = up + new Vector2(0, -160 * (1 - s) + 5 * Mathf.Sin(time * 1.6f)); art.color = new Color(c, c, c, Mathf.Clamp01(a * 5)); // 影から色がつく
            };
        }

        // ---------- 結果 ----------
        public void Result(QuestDef q, bool hard, Battle b, QuestReward r)
        {
            bool win = r != null, tower = q.floor > 0; var p = Open(); Set("result" + win, win ? 5 : 4, new Vector3(0, 3.0f, -13.5f), new Vector3(0, .3f, 0), () => { }); Action<float> glow = null; if (win) { glow = PaintGate(p, .5f); Sound.MusicAfter("result"); Sound.Voice(S.party[0], "win"); } Money(p);
            var rays = Ui.Img(p, "rays", win ? C(0xffe08a, .6f) : C(0x6a7ad0, .25f)).At(.5f, 1, 0, -Ui.TopInset + 480, 1500, 1500); Ui.Img(p, "vignette", C(0xffffff, .7f)).Fill(-200, 0, -200, 0); var band = Ui.Img(p, "flat", C(0x0d0a30, .6f)).At(.5f, 1, 0, -Ui.TopInset - 130, 2400, 150); Ui.Img(band.transform, "line", Color.white).At(.5f, 1, 0, 26, 1060, 52); Ui.Img(band.transform, "line", Color.white).At(.5f, 0, 0, -26, 1060, 52); var title = Ui.Ttl(p, win ? "クエストクリア！" : "クエスト失敗…", 108, win ? Ui.Gold : Ui.C(0xa9b6ea)).At(.5f, 1, 0, -Ui.TopInset - 136, 1080, 140); Ui.Ttl(p, (tower ? (q.floor > Tower.Top ? q.chapter : "竜王の塔") : q.chapter) + "　" + q.name + (hard ? "（ハード）" : ""), 44, Color.white).At(.5f, 1, 0, -Ui.TopInset - 306, 1080, 60);
            StandParty(p, Ui.BottomInset + 830 + Spare * .25f, 720 + Spare * .3f, win ? null : "serious"); var box = In(Ui.PanelBox(p).At(.5f, 0, 0, Ui.BottomInset + 30, 1050, 960), 0, -1000, .25f); var t = box.transform; bool extra = tower || q.side != null || q.hunt > 0 || q.rush > 0 || q.fes != null || q.trial > 0; if (win) part = -1; else if (extra) part = -1; var stars = new List<Image>(); float a = 0; int rung = 0; if (!win) Ui.Img(box.transform, "line", Color.white).At(.5f, 1, 0, -112, 700, 47);
            tick = dt => { a += dt; Spin(rays, time * 9); float z = Mathf.Clamp01(a * 4); title.transform.localScale = Vector3.one * (Mathf.Lerp(2f, 1, z * (2 - z)) + .012f * Mathf.Sin(time * 3)); for (int i = 0; i < stars.Count; i++) { float e = Mathf.Clamp01((a - .7f - i * .32f) * 4); if (e > 0 && rung <= i) { rung = i + 1; Sound.Play("ready", .7f, 1 + i * .12f); } stars[i].transform.localScale = Vector3.one * (e <= 0 ? 0 : Mathf.Lerp(2.6f, 1, e * (2 - e))); Spin(stars[i], (1 - e) * -140); } }; tick += glow;
            if (win)
            {
                string[] c = { "クリア", "全員生存", "" + Limit(q) + "以内（" + Rush.Clock(b.time) + "）" }; bool[] ok = { true, r.noDown, r.fast }; for (int i = 0; i < 3; i++) { Ui.Img(t, "star0", Color.white).At(0, 1, 56, -44 - i * 86, 80, 80); if (ok[i]) stars.Add(Ui.Img(t, "star1", Color.white).At(0, 1, 56, -44 - i * 86, 80, 80)); Ui.Txt(t, c[i], 40, ok[i] ? Color.white : Ui.Sub, TextAnchor.MiddleLeft, true).At(0, 1, 156, -48 - i * 86, 760, 70); }
                Ui.Img(t, "line", Color.white).At(.5f, 1, 0, -306, 800, 40); Ui.Tip(t, "gem", "+" + r.gem + (r.firstClear ? "（初回）" : ""), 42, C(0x9fe0ff), 60, -350, 320); Ui.Tip(t, "coin", "+" + r.coin.ToString("#,0"), 42, Color.white, 410, -350, 300); Ui.Tip(t, "mana", "+" + r.mana.ToString("#,0"), 42, Color.white, 710, -350, 300); Ui.Txt(t, (r.exp > 0 ? "経験値 +" + r.exp : "") + (r.scale + r.light + r.tama > 0 ? "" : "　　最大 " + b.maxCombo + " HIT"), 38, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 66, -420, 920, 56); if (r.scale > 0) Ui.Tip(t, "scale", "+" + r.scale, 42, Ui.Gold, 410, -416, 200); if (r.light > 0) Ui.Tip(t, "light", "+" + r.light, 42, Ui.Gold, r.scale > 0 ? 710 : 410, -416, 200); if (r.tama > 0) Ui.Tip(t, Festival.Icon(q.fes), "+" + r.tama, 42, Ui.Gold, 410, -416, 200); if (r.boosted) Ui.Tag(t, "本日2倍！", 34, C(0xe8404f), 1, 1, -50, -40, 240, 76); Ui.Txt(t, (r.levelUps.Count > 0 ? "レベルアップ！\n" + string.Join("　", r.levelUps.ToArray()) + (r.bondUps.Count > 0 ? "\n" : "") : "") + (r.bondUps.Count > 0 ? "親密度アップ！　" + string.Join("　", r.bondUps.ToArray()) : ""), 26, Ui.Gold, TextAnchor.UpperLeft, true).Wrap().At(0, 1, 66, -474, 920, 110);
                if (q.rush > 0) Ui.Tag(t, r.newBest ? r.before > 0 ? "自己ベスト更新！" : "初回記録" : "ベスト " + Rush.Clock(r.before), 30, r.newBest ? C(0xe8404f) : C(0x59628c), 1, 1, -40, -38, 380, 72);
                if (r.charm != null) { var cb = In(Ui.Plate(t).At(1, 1, -40, -124, 396, 176), 500, 0, 1.2f); CharmFace(cb.transform, r.charm, 128); Ui.Txt(cb.transform, r.charmSold > 0 ? "所持上限のため売却" : "装備を獲得！", 28, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 168, -24, 230, 40); Ui.Txt(cb.transform, Charms.Name(r.charm) + "\n" + (r.charmSold > 0 ? "コイン +" + r.charmSold : Charms.Effect(r.charm, 0)), 25, Color.white, TextAnchor.UpperLeft, true).Wrap(1.15f).At(0, 1, 168, -68, 230, 90); }
            }
            else { Ui.Ttl(t, "攻略のヒント", 50, Ui.Gold).At(.5f, 1, 0, -44, 900, 70); Ui.Txt(t, "・「パーティ」でレベルと武器を強化\n・" + Elements.Name(Elements.WeaknessOf(q.enemyElement)) + "属性のキャラは、この敵に1.5倍ダメージ\n・赤い範囲はフリックで回避（回避中は無敵）\n・ため攻撃でブレイクすると、敵が行動不能に\n" + (Side.Open(S) ? (q.trait != null ? "・" + q.trait.name + "の敵。" + q.trait.tip : "・サブクエストで素材、強敵や塔で装備を入手") : "・周回でマナとコインを集めよう"), 38, Ui.Cream, TextAnchor.UpperLeft).Wrap(1.3f).At(0, 1, 66, -170, 920, 380); }
            float total = Mathf.Max(1, b.heroes.Sum(h => h.damageDealt)); for (int i = 0; i < b.heroes.Count; i++) { var h = b.heroes[i]; float x = 56 + i * 238; Ui.ElementIcon(t, h.element, 48).At(0, 0, x, 302, 48, 48); Ui.Txt(t, h.name, 28, Color.white, TextAnchor.MiddleLeft, true).At(0, 0, x + 54, 306, 170, 40); var bg = Ui.Img(t, "bar", Color.white).At(0, 0, x, 254, 220, 42); var f = Ui.Rect(bg.transform, "In").Fill(7, 8, 7, 8); Ui.Bar(Ui.Img(f, "fill", Models.ElementColor(h.element)), Mathf.Max(.06f, h.damageDealt / total)); Ui.Txt(t, "ダメージ " + Mathf.RoundToInt(h.damageDealt / total * 100) + "%", 26, Ui.Cream, TextAnchor.MiddleLeft).At(0, 0, x + 6, 214, 210, 36); }
            bool up = tower && win; Ui.Btn(t, up ? "塔の画面へ" : "リトライ", C(0x46509a), () => { if (up) Quests(); else app.StartQuest(q, hard); }, 46).At(0, 0, 50, 50, 450, 140); Ui.Btn(t, !win ? "キャラ強化" : up && Tower.Next(S) != null ? "次の階へ" : "次へ", Ui.Orange, () => { if (!win) Party(); else if (up && Tower.Next(S) != null) app.StartQuest(Tower.Next(S), false); else if (q.fes != null) Fes(); else if (extra) Quests(); else Home(); }, 54).At(1, 0, -50, 50, 450, 140);
        }
    }
}
