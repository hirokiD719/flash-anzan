using System.Collections.Generic;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.UI;

namespace Eldrake.Game
{
    /// <summary>戦闘中の画面表示。</summary>
    public class Hud
    {
        class Card { public RectTransform root; public Image hp, sp1, sp2, frame, dim; public Text down; }
        class Float { public RectTransform r; public Text t; public float life, max; public Vector3 world; public Vector2 drift; public bool used; }
        class Mini { public RectTransform r; public Image fill; }
        readonly App app; readonly Battle b; readonly BattleView view; readonly RectTransform root, floats, minis; readonly List<Card> cards = new List<Card>(); readonly List<Float> pool = new List<Float>(); readonly List<Mini> bars = new List<Mini>();
        readonly Image bossHp, bossLag, bossGauge, pain, s1Fill, s2Fill, dragonFill, stick, knob, cutBack, autoImg, action; readonly RectTransform boss, cut, bigRoot, s1, s2, dragonBtn, chargeBar; readonly Image chargeFill; readonly RawImage cutPic, dragonPic; readonly Text cutText, big, bigSub, timer, combo, comboLabel, bossName, bossBreak, s1Name, s2Name, dragonText, actionText, roomText; readonly GameObject pauseMenu; float cutTime, bigTime, painA, actionTime, lag = 1; int shownLeader = -1; bool shownDragon;

        public Hud(App app, Battle battle, BattleView view)
        {
            this.app = app; b = battle; this.view = view; root = Ui.Rect(Ui.Frame, "Hud").Fill(); float top = -Ui.TopInset, bottom = Ui.BottomInset;
            pain = Ui.Img(root, "fade", Ui.C(0xff2030, 0)); pain.Fill(-600, 0, -600, 0); minis = Ui.Rect(root, "Bars").Fill(); floats = Ui.Rect(root, "Numbers").Fill();
            stick = Ui.Img(root, "gring", new Color(1, 1, 1, .75f)); knob = Ui.Img(root, "orb", new Color(.75f, .85f, 1, .85f)); stick.rectTransform.sizeDelta = new Vector2(230, 230); knob.rectTransform.sizeDelta = new Vector2(96, 96);
            var cb = Ui.Img(root, "bar", Color.white); chargeBar = cb.rectTransform; chargeBar.sizeDelta = new Vector2(240, 48); chargeFill = Ui.Img(Ui.Rect(chargeBar, "In").Fill(7, 8, 7, 8), "fill", Ui.Gold); chargeBar.localScale = Vector3.one * .55f;

            // 上段
            Ui.Img(root, "fade", Ui.C(0x0b0924, .55f)).At(.5f, 1, 0, 0, 2400, 260 + Ui.TopInset); Ui.IconBtn(root, "pause", () => Pause(true), 108).At(1, 1, -22, top - 18, 108, 108); var auto = Ui.Btn(root, "オート", Ui.Panel, () => { b.auto = !b.auto; app.save.auto = b.auto; app.Save(); RefreshAuto(); }, 36).At(1, 1, -142, top - 18, 200, 112); autoImg = auto.GetComponent<Image>(); autoBtn = auto.gameObject;
            var quick = Ui.Btn(root, "×2", Ui.Panel, () => { app.save.fast = !app.save.fast; app.Save(); RefreshAuto(); Ui.Toast(app.save.fast ? "2倍速 ON" : "2倍速 OFF"); }, 40).At(1, 1, -350, top - 18, 140, 112); fastImg = quick.GetComponent<Image>(); fastBtn = quick.gameObject;
            var tb = Ui.Plate(root).At(0, 1, 24, top - 24, 230, 96); timer = Ui.Ttl(tb.transform, "", 54, Color.white).Fill(0, 4, 0, 0); roomText = Ui.Txt(root, "", 34, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 276, top - 24, 380, 96);
            boss = Ui.Rect(root, "Boss").At(.5f, 1, 0, top - 146, 1040, 150); bossName = Ui.Ttl(boss, "", 42, Color.white, TextAnchor.MiddleLeft).At(0, 1, 116, 2, 700, 54); var bb = Ui.Img(boss, "bar", Color.white).At(0, 1, 96, -54, 944, 50); var bi = Ui.Rect(bb.transform, "In").Fill(8, 8, 8, 8); bossLag = Ui.Img(bi, "fill", Ui.C(0xffe0a0)); bossHp = Ui.Img(bi, "fill", Ui.C(0xff4a40));
            var gb = Ui.Img(boss, "bar", Color.white).At(0, 1, 96, -104, 944, 32); bossGauge = Ui.Img(Ui.Rect(gb.transform, "In").Fill(8, 7, 8, 7), "fill", Ui.C(0xffb92e)); bossBreak = Ui.Txt(boss, "", 36, Ui.Gold, TextAnchor.MiddleRight, true).At(1, 1, -12, 0, 400, 54); boss.gameObject.SetActive(false); bossEl = Ui.Rect(boss, "El").At(0, 1, 0, -20, 116, 116);
            action = Ui.Img(root, "tag", Ui.C(0xd02a40)).At(.5f, 1, 0, top - 300, 560, 88); Ui.Img(action.transform, "tagrim", Color.white).Fill(); actionText = Ui.Txt(action.transform, "", 38, Color.white, TextAnchor.MiddleCenter, true).Fill(0, 2, 0, 0); action.gameObject.SetActive(false);
            combo = Ui.Ttl(root, "", 120, Ui.Gold, TextAnchor.MiddleRight).At(1, .5f, -36, 300, 400, 120); comboLabel = Ui.Ttl(root, "HIT!", 46, Color.white, TextAnchor.MiddleRight).At(1, .5f, -40, 220, 300, 50);

            // 下段: 仲間4人・スキル・竜化
            for (int i = 0; i < b.heroes.Count; i++)
            {
                int slot = i; var h = b.heroes[i]; var card = new Card(); var bt = Ui.Btn(root, null, Color.white, () => { if (b.SwitchLeader(slot)) Sound.Play("ok", .5f); }, 30, "card" + h.def.rarity).At(0, 0, 20 + i * 164, bottom + 24, 156, 212); card.root = bt.GetComponent<RectTransform>();
                Ui.Pic(card.root, Ui.Face(h.def.id)).At(.5f, 1, 0, -6, 146, 146); Ui.Img(card.root, "cardf" + h.def.rarity, Color.white).Fill(); card.dim = Ui.Img(card.root, "round", Ui.C(0x0a0e22, .72f)); card.dim.Fill(); card.down = Ui.Txt(card.dim.transform, "戦闘\n不能", 34, Ui.Red, TextAnchor.MiddleCenter, true).Fill(); Ui.ElementIcon(card.root, h.element, 50).At(0, 1, -4, 4, 50, 50);
                card.hp = Track(card.root, 48, 22, Ui.Green); card.sp1 = Track(card.root, 30, 13, Ui.Gold); card.sp2 = Track(card.root, 15, 13, Ui.C(0x7fc4ff)); card.frame = Ui.Img(card.root, "pick", Color.white); card.frame.Fill(-8, -8, -8, -8); cards.Add(card);
            }
            s1 = Skill(1, 250, 60, out s1Fill, out s1Name); s2 = Skill(2, 60, 60, out s2Fill, out s2Name); s1.anchoredPosition = new Vector2(-24, bottom + 276); s2.anchoredPosition = new Vector2(-24, bottom + 494);
            var db = Ui.Btn(root, null, Ui.C(0x5a3a8a), () => view.Press(3), 30, "orb").At(1, 0, -24, bottom + 24, 234, 234); dragonBtn = db.GetComponent<RectTransform>(); dragonPic = Ui.Pic(dragonBtn, null).At(.5f, .5f, 0, 8, 190, 190); Ui.Img(dragonBtn, "gring", Color.white).Fill(-6, -6, -6, -6); dragonFill = Ui.Img(dragonBtn, "ring", Ui.Orange); dragonFill.Fill(10, 10, 10, 10); dragonFill.type = Image.Type.Filled; dragonFill.fillMethod = Image.FillMethod.Radial360; dragonFill.fillOrigin = 2; dragonText = Ui.Ttl(dragonBtn, "", 46, Color.white).At(.5f, 0, 0, 4, 220, 56);

            // カットイン・大きな文字
            cut = Ui.Rect(root, "CutIn").At(0, .5f, 0, 120, 1080, 190); cutBack = Ui.Img(cut, "tag", Color.white).At(0, .5f, -60, 0, 940, 176); Ui.Img(cut, "tagrim", Color.white).At(0, .5f, -60, 0, 940, 176); cutPic = Ui.Pic(cut, null).At(0, .5f, 4, 22, 260, 260); cutText = Ui.Ttl(cut, "", 72, Color.white, TextAnchor.MiddleLeft).At(0, .5f, 290, 0, 690, 110); cut.gameObject.SetActive(false);
            bigRoot = Ui.Rect(root, "Big").At(.5f, .5f, 0, 330, 1080, 260); var bigBand = Ui.Img(bigRoot, "flat", Ui.C(0x0d1230, .62f)); bigBand.Fill(-1200, 20, -1200, 20); Ui.Img(bigBand.transform, "line", Color.white).At(.5f, 1, 0, 28, 1060, 56); Ui.Img(bigBand.transform, "line", Color.white).At(.5f, 0, 0, -28, 1060, 56); big = Ui.Ttl(bigRoot, "", 136, Ui.Gold).At(.5f, .5f, 0, 30, 1080, 140); bigSub = Ui.Txt(bigRoot, "", 42, Color.white, TextAnchor.MiddleCenter, true).At(.5f, .5f, 0, -70, 1080, 50); bigRoot.gameObject.SetActive(false);

            // 一時停止
            var pm = Ui.Img(root, "flat", Ui.C(0x080b1c, .78f), true); pm.Fill(-1200, 0, -1200, 0); pauseMenu = pm.gameObject; var box = Ui.PanelBox(pm.transform).At(.5f, .5f, 0, 0, 940, 1240); Ui.Ttl(box.transform, "ポーズ", 70, Ui.Gold).At(.5f, 1, 0, -54, 700, 90); Ui.Img(box.transform, "line", Color.white).At(.5f, 1, 0, -146, 700, 47);
            Ui.Txt(box.transform, "スワイプ　　　移動\nタップ　　　　攻撃（連打でコンボ）\nフリック　　　回避（回避中は無敵）\n長押しで離す　ため攻撃（ブレイク特効）\nキャラの顔　　操作キャラ切り替え\n\n赤い範囲が染まりきる前に、外へ出よう。", 36, Ui.Cream, TextAnchor.UpperLeft).Wrap(1.2f).At(.5f, 1, 0, -218, 780, 430);
            Ui.Btn(box.transform, "再開", Ui.Orange, () => Pause(false), 54).At(.5f, 0, 0, 348, 640, 140); Ui.Btn(box.transform, app.save.muted ? "サウンド：OFF" : "サウンド：ON", Ui.Panel, () => { app.ToggleMute(); foreach (var t in muteText.GetComponentsInChildren<Text>()) t.text = app.save.muted ? "サウンド：OFF" : "サウンド：ON"; }, 42).At(.5f, 0, 0, 206, 640, 128); muteText = box.transform.GetChild(box.transform.childCount - 1).gameObject; Ui.Btn(box.transform, "リタイア", Ui.C(0x8f3042), () => app.Retire(), 42).At(.5f, 0, 0, 66, 640, 128); pauseMenu.SetActive(false); RefreshAuto(); BuildLesson(top);
        }
        readonly GameObject muteText; readonly RectTransform bossEl; int bossElFor;
        void Pause(bool on) { view.paused = on; pauseMenu.SetActive(on); pauseMenu.transform.SetAsLastSibling(); }
        public void RefreshAuto() { autoImg.color = b.auto ? Ui.Orange : Ui.Panel; fastImg.color = app.save.fast ? Ui.Orange : Ui.Panel; }

        static Image Track(RectTransform parent, float y, float h, Color c) { var bg = Ui.Img(parent, "flat", Ui.C(0x0a0e22, .95f)).At(.5f, 0, 0, y, 134, h); var f = Ui.Img(Ui.Rect(bg.transform, "In").Fill(2, 2, 2, 2), "fill", c); Ui.Bar(f, 1); return f; }
        RectTransform Skill(int n, float x, float y, out Image fill, out Text name)
        {
            var bt = Ui.Btn(root, null, Ui.C(0x3a4272), () => view.Press(n), 30, "orb").At(1, 0, -24, 0, 206, 206); var r = bt.GetComponent<RectTransform>(); fill = Ui.Img(r, "orb", Color.white); fill.Fill(); fill.type = Image.Type.Filled; fill.fillMethod = Image.FillMethod.Vertical; fill.fillOrigin = 0; Ui.Img(r, "gring", Color.white).Fill(-6, -6, -6, -6); name = Ui.Txt(r, "", 32, Color.white, TextAnchor.MiddleCenter, true).Wrap(.95f).Fill(8, 8, 8, 8); return r;
        }

        // ---------- 操作の練習 ----------
        readonly GameObject autoBtn, fastBtn; readonly Image fastImg; RectTransform lessonBox, demo; Text lessonHead, lessonText; Image demoDot, demoRing, mark, markArrow; Lesson lessonShown; float lessonTime, doneTime;
        void BuildLesson(float top)
        {
            demo = Ui.Rect(root, "Demo").At(.5f, .5f, 0, -230, 10, 10); demoRing = Ui.Img(demo, "gring", Color.white).At(.5f, .5f, 0, 0, 230, 230); demoDot = Ui.Img(demo, "orb", Color.white).At(.5f, .5f, 0, 0, 110, 110); demo.gameObject.SetActive(false);
            mark = Ui.Img(root, "gring", Ui.Gold).At(1, 0, 0, 0, 260, 260); markArrow = Ui.Img(mark.transform, "tag", Ui.C(0xd02a40)).At(0, .5f, -250, 0, 260, 92); Ui.Img(markArrow.transform, "tagrim", Color.white).Fill(); Ui.Txt(markArrow.transform, "タップ！", 40, Color.white, TextAnchor.MiddleCenter, true).Fill(); mark.gameObject.SetActive(false);
            var box = Ui.PanelBox(root, .95f, false).At(.5f, 1, 0, top - 150, 1000, 276); lessonBox = box.rectTransform; lessonHead = Ui.Ttl(box.transform, "", 54, Ui.Gold, TextAnchor.MiddleLeft).At(0, 1, 54, -38, 640, 66); lessonText = Ui.Txt(box.transform, "", 38, Ui.Cream, TextAnchor.UpperLeft, true).Wrap(1.15f).At(0, 1, 56, -116, 900, 120);
            Ui.Btn(box.transform, "チュートリアルをスキップ", Ui.C(0x3a4a9c), () => { b.EndLessons(); app.save.lessonsDone = true; app.Save(); }, 28).At(1, 1, -30, -26, 250, 80); lessonBox.gameObject.SetActive(false);
        }
        public void LessonDone() { doneTime = 1.1f; lessonHead.text = "できた！"; lessonText.text = ""; }
        /// <summary>光る輪で、押してほしいボタンを示す。</summary>
        void Mark(RectTransform target) { mark.gameObject.SetActive(target != null); if (target == null) return; var r = mark.rectTransform; r.anchoredPosition = target.anchoredPosition + new Vector2(26, -26); r.sizeDelta = target.sizeDelta + new Vector2(52, 52); float s = 1 + .07f * Mathf.Sin(Time.unscaledTime * 7); r.localScale = new Vector3(s, s, 1); mark.transform.SetAsLastSibling(); }
        void TickLesson(float dt)
        {
            bool ready = b.LessonReady && !Talking; autoBtn.SetActive(b.lesson == Lesson.None); fastBtn.SetActive(b.lesson == Lesson.None); doneTime -= dt; lessonTime += dt;
            if (ready && doneTime <= 0 && lessonShown != b.lesson)
            {
                lessonShown = b.lesson; lessonTime = 0; string[] h = { "", "うごく", "こうげき", "かいひ", "スキル", "ため攻撃" };
                string[] t = { "", "画面のどこでも、指をずらすと\nその方向へ走ります", "画面を軽くタップ。\nつづけて3回、剣をふってみよう", "すばやく、はじく！\n赤い範囲が出たら、これで外へ。その間は無敵です", "攻撃を当てるとたまります。\nいまは満タン。光るボタンをタップ！", "長押しして、光ったら離す。\nボスのブレイクゲージを大きくけずれます" }; lessonHead.text = h[(int)b.lesson]; lessonText.text = t[(int)b.lesson];
            }
            bool on = (ready && lessonShown == b.lesson) || doneTime > 0; lessonBox.gameObject.SetActive(on); lessonBox.localScale = Vector3.one * (doneTime > 0 ? 1 + .05f * Mathf.Sin(Mathf.Clamp01(1.1f - doneTime) * 9) : Mathf.Lerp(.9f, 1, Mathf.Clamp01(lessonTime * 6)));
            bool show = on && doneTime <= 0 && b.lesson != Lesson.Skill && b.lesson != Lesson.None; demo.gameObject.SetActive(show); Mark(on && doneTime <= 0 && b.lesson == Lesson.Skill ? s1 : b.waitDragon && !Talking ? dragonBtn : null); if (!show) return;
            // 指の動きのお手本
            float c = lessonTime; Vector2 p = Vector2.zero; float a = .85f, s = 1, ring = 0, rs = 1;
            if (b.lesson == Lesson.Move) { ring = .7f; p = new Vector2(Mathf.Cos(c * 2.2f), Mathf.Sin(c * 2.2f)) * 84; }
            else if (b.lesson == Lesson.Attack) { float q = Mathf.Repeat(c * 2.4f, 1); s = q < .3f ? .8f : 1; ring = 1 - q; rs = .5f + q * .8f; }
            else if (b.lesson == Lesson.Dodge) { float q = Mathf.Repeat(c * .9f, 1), z = Mathf.Clamp01(q * 4.5f); p = new Vector2(-190 + 380 * z * z, 0); a = q < .25f ? .9f : .9f - (q - .25f) * 2; }
            else { float q = Mathf.Repeat(c * .55f, 1); s = q < .75f ? .82f : 1.1f; ring = q < .75f ? .4f + q * .8f : 1 - (q - .75f) * 4; rs = q < .75f ? 1.25f - q * .5f : 1 + (q - .75f) * 4; }
            demoDot.rectTransform.anchoredPosition = p; demoDot.transform.localScale = Vector3.one * s; demoDot.color = new Color(1, .95f, .8f, Mathf.Clamp01(a)); demoRing.color = new Color(1, 1, 1, Mathf.Clamp01(ring)); demoRing.transform.localScale = Vector3.one * rs;
        }

        // ---------- 戦闘中の会話 ----------
        public bool Talking { get; private set; }
        /// <summary>竜の目ざめの会話。終わると、竜化ボタンが光って待つ。</summary>
        public void Awaken(Line[] lines, Color col, System.Action after)
        {
            shownLeader = -1; Talking = true; if (lines == null || lines.Length == 0) { Talking = false; return; }
            System.Action next = null; var hit = Ui.Btn(root, null, new Color(0, 0, 0, 0), () => next(), 30, "flat"); hit.Fill(-1200, 0, -1200, 0); var face = Ui.Rect(hit.transform, "Face").At(.5f, 0, -330, Ui.BottomInset + 452, 340, 396); var plate = Ui.Img(face, "card4", Color.white); plate.Fill(); var pic = Ui.Pic(face, null).At(.5f, 1, 0, -8, 326, 326); var rim = Ui.Img(face, "cardf4", Color.white); rim.Fill();
            var art = Ui.Bust(hit.transform); // イラストがある人物は、枠を外して大きく見せる
            var box = Ui.PanelBox(hit.transform, .97f, false).At(.5f, 0, 0, Ui.BottomInset + 90, 1050, 400); var name = Ui.Tag(hit.transform, "", 42, col, .5f, 0, 80, Ui.BottomInset + 448, 420, 92); var text = Ui.Txt(box.transform, "", 48, Ui.Cream, TextAnchor.UpperLeft).Wrap(1.2f); text.Fill(74, 50, 74, 78); int at = -1;
            next = () =>
            {
                if (++at >= lines.Length) { Talking = false; Object.Destroy(hit.gameObject); after(); return; }
                var l = lines[at]; var d = Db.Dragon(l.who); name.text = d != null ? d.name : Db.Hero(l.who).name; var t = Ui.Illust(l.who, l.face); face.gameObject.SetActive(t == null); Ui.Show(art, t, 0, true); if (t == null) pic.texture = app.portraits.Get(l.who); text.text = Ui.Lines(l.text); Sound.Play(d != null ? "roar" : "tap", d != null ? .25f : .5f, d != null ? 1.5f : 1);
            };
            next();
        }

        // ---------- 出来事の表示 ----------
        Float Pop(Vector3 world, string s, int size, Color c, float life)
        {
            Float f = null; foreach (var x in pool) if (!x.used) { f = x; break; }
            if (f == null) { if (pool.Count > 46) return null; f = new Float(); f.t = Ui.Txt(floats, "", 40, Color.white, TextAnchor.MiddleCenter, true); f.r = f.t.rectTransform; f.r.sizeDelta = new Vector2(400, 90); pool.Add(f); }
            f.used = true; f.t.gameObject.SetActive(true); f.t.text = s; f.t.fontSize = size; f.t.color = c; f.life = f.max = life; f.world = world; f.drift = new Vector2(Random.Range(-46f, 46f), Random.Range(60f, 120f)); f.r.SetAsLastSibling(); Place(f, 0); return f;
        }
        public void Number(Vector3 at, BattleEvent e)
        {
            string v = Mathf.RoundToInt(e.value).ToString();
            if (e.type == Ev.Heal) { if (e.value >= 5) Pop(at, "+" + v, 42, Ui.Green, .9f); }
            else if (e.type == Ev.HeroHit) Pop(at, v, 52, Ui.Red, .9f);
            else if (e.type == Ev.Ailment) Pop(at, v, 36, Ui.C(0xd6a0ff), .7f);
            else Pop(at, e.crit ? v + "!" : v, e.crit ? 66 : e.advantage > 0 ? 50 : e.advantage < 0 ? 36 : 42, e.crit ? Ui.Gold : e.advantage > 0 ? Ui.C(0xffa64a) : e.advantage < 0 ? Ui.C(0xaab4d8) : Color.white, .7f);
        }
        public void Word(Vector3 at, string s, Color c) { Pop(at, s, 50, c, 1.2f); }
        public void Pain() { painA = .4f; }
        public void Big(string s, string sub, Color c) { big.text = s; bigSub.text = sub; big.color = c; bigTime = 1.9f; bigRoot.gameObject.SetActive(true); }
        public void CutIn(string portrait, string name, Color c, bool leader) { if (!leader && cutTime > 0) return; var art = Ui.Illust(portrait + "_cut"); if (art != null) { cutPic.texture = art; cutPic.At(0, .5f, 0, 0, 286, 159); } else { cutPic.texture = app.portraits.Get(portrait); cutPic.At(0, .5f, 4, 22, 260, 260); } cutText.text = name; cutText.fontSize = Mathf.Min(72, 530 / Mathf.Max(1, name.Length)); cutBack.color = new Color(c.r * .8f, c.g * .8f, c.b * .8f, .96f); cutTime = leader ? 1.25f : 1.0f; cut.localScale = Vector3.one * (leader ? 1 : .72f); cut.gameObject.SetActive(true); }
        public void BossAction(string name, float time) { action.gameObject.SetActive(true); actionText.text = name; actionTime = time + .2f; }

        /// <summary>3Dの位置を、画面の部品の座標へ直す。</summary>
        bool ToCanvas(Vector3 world, out Vector2 p) { var s = app.cam.WorldToScreenPoint(world); return Screen2Local(s, out p) && s.z > 0; }
        bool Screen2Local(Vector2 s, out Vector2 p) { float k = Ui.Canvas.scaleFactor; p = new Vector2((s.x - Screen.width / 2f) / k, (s.y - Screen.height / 2f) / k); return true; }
        void Place(Float f, float t)
        {
            Vector2 p; bool ok = ToCanvas(f.world, out p); float e = 1 - (1 - t) * (1 - t); float edge = 540 - f.t.text.Length * f.t.fontSize * .5f; p.x = Mathf.Clamp(p.x + f.drift.x * e, -edge, edge); f.r.anchoredPosition = new Vector2(p.x, p.y + f.drift.y * e); float pop = t < .15f ? Mathf.Lerp(1.7f, 1, t / .15f) : 1; f.r.localScale = Vector3.one * pop; var c = f.t.color; c.a = ok ? Mathf.Clamp01((1 - t) * 3) : 0; f.t.color = c;
        }

        // ---------- 毎フレーム ----------
        /// <summary>丸いボタンの技の名前。長い名前は「の」のところで2行に分ける。</summary>
        static void Label(Text t, string name)
        {
            int no = name.IndexOf('の'), n = name.Length; bool two = n > 6 && no > 0; if (two) { int cut = no >= n - no - 1 ? no : no + 1; t.text = name.Substring(0, cut) + "\n" + name.Substring(cut); } else t.text = name;
            t.fontSize = two ? 26 : n > 6 ? 22 : n > 5 ? 27 : 32;
        }

        public void Tick(float dt, Gestures g)
        {
            int sec = Mathf.Max(0, Mathf.CeilToInt(b.timeLeft)); timer.text = sec / 60 + ":" + (sec % 60).ToString("00"); timer.color = sec < 30 ? Ui.Red : Color.white; roomText.text = "エリア " + Mathf.Min(b.room + 1, b.rooms.Count) + " / " + b.rooms.Count; painA = Mathf.Max(0, painA - dt); pain.color = Ui.C(0xff2030, painA); foreach (var f in pool) if (f.used) { f.life -= dt; if (f.life <= 0) { f.used = false; f.t.gameObject.SetActive(false); } else Place(f, 1 - f.life / f.max); }
            var L = b.Leader; var h0 = L.def;
            if (shownLeader != b.leader || shownDragon != L.IsDragon) { shownLeader = b.leader; shownDragon = L.IsDragon; var col = Models.ElementColor(L.IsDragon ? L.dragon.element : L.element); s1Fill.color = s2Fill.color = col; Label(s1Name, L.IsDragon ? L.dragon.breath.name : h0.s1.name); Label(s2Name, h0.s2.name); s2.gameObject.SetActive(!L.IsDragon); dragonBtn.gameObject.SetActive(L.dragon != null); if (L.dragon != null) dragonPic.texture = Ui.Face(L.dragon.id); }
            for (int i = 0; i < cards.Count; i++) { var h = b.heroes[i]; var c = cards[i]; float r = h.hp / h.maxHp; Ui.Bar(c.hp, r); c.hp.color = r < .3f ? Ui.Red : r < .55f ? Ui.Orange : Ui.Green; Ui.Bar(c.sp1, h.sp1 / h.def.s1.cost); Ui.Bar(c.sp2, h.sp2 / h.def.s2.cost); c.frame.color = i == b.leader ? Color.white : new Color(1, 1, 1, 0); c.dim.gameObject.SetActive(!h.Alive); c.root.localScale = Vector3.one * (i == b.leader ? 1.04f : 1); }
            float a1 = L.IsDragon ? (L.breathUsed ? 0 : 1) : L.sp1 / h0.s1.cost, a2 = L.sp2 / h0.s2.cost, pulse = 1 + .05f * Mathf.Sin(Time.unscaledTime * 8); s1Fill.fillAmount = a1; s2Fill.fillAmount = a2; s1.localScale = Vector3.one * (a1 >= 1 ? pulse : .94f); s2.localScale = Vector3.one * (a2 >= 1 ? pulse : .94f); float dg = L.IsDragon ? L.dragonTime / Battle.DragonDuration : b.dragonGauge / 100; dragonFill.fillAmount = dg; dragonFill.color = L.IsDragon ? Ui.C(0x9fe8ff) : Ui.Orange; dragonText.text = L.IsDragon ? Mathf.CeilToInt(L.dragonTime) + "秒" : dg >= 1 ? "竜化！" : Mathf.FloorToInt(dg * 100) + "%"; dragonPic.color = dg >= 1 || L.IsDragon ? Color.white : new Color(.45f, .45f, .6f, 1); dragonBtn.localScale = Vector3.one * (dg >= 1 && !L.IsDragon ? pulse : 1);
            TickLesson(dt); combo.text = b.comboCount > 1 ? b.comboCount.ToString() : ""; comboLabel.gameObject.SetActive(b.comboCount > 1); combo.transform.localScale = Vector3.one * (1 + Mathf.Max(0, b.comboTimer - 2.35f) * 1.6f);

            var e = b.Boss; if (boss.gameObject.activeSelf != (e != null)) { boss.gameObject.SetActive(e != null); lag = 1; }
            if (e != null)
            {
                float r = e.hp / e.maxHp; lag = Mathf.MoveTowards(lag, r, dt * .12f); if (lag < r) lag = r; Ui.Bar(bossHp, r); Ui.Bar(bossLag, lag); bossName.text = e.name; bool br = e.state == UnitState.Broken; Ui.Bar(bossGauge, br ? 1 - e.stateTime / 6.5f : e.gauge / e.gaugeMax); bossGauge.color = br ? Ui.C(0x7fd4ff) : e.enraged ? Ui.C(0xff7a3a) : Ui.C(0xffb92e); bossBreak.text = br ? "ブレイク中！" : e.enraged ? "激昂" : ""; if (bossElFor != e.id) { bossElFor = e.id; Ui.Clear(bossEl); Ui.ElementIcon(bossEl, e.element, 116).At(.5f, .5f, 0, 0, 116, 116); }
            }
            if (actionTime > 0 && ((actionTime -= dt) <= 0 || e == null || e.state == UnitState.Broken)) { actionTime = 0; action.gameObject.SetActive(false); }
            if (cutTime > 0) { cutTime -= dt; float t = Mathf.Clamp01(cutTime * 5), s = Mathf.Clamp01((1.25f - cutTime) * 7); cut.anchoredPosition = new Vector2(Mathf.Lerp(-900, 0, Mathf.Min(1, cutTime > .9f ? s : t)), 120); if (cutTime <= 0) cut.gameObject.SetActive(false); }
            if (bigTime > 0) { bigTime -= dt; float t = 1.9f - bigTime; bigRoot.localScale = new Vector3(1, Mathf.Min(Mathf.Clamp01(t * 8), Mathf.Clamp01(bigTime * 6)), 1); if (bigTime <= 0) bigRoot.gameObject.SetActive(false); }
            Vector2 p; bool on = g.StickOn && !view.paused; stick.gameObject.SetActive(on); knob.gameObject.SetActive(on); if (on) { Screen2Local(g.StickOrigin, out p); stick.rectTransform.anchoredPosition = p; Screen2Local(g.StickPos, out p); knob.rectTransform.anchoredPosition = p; }
            bool ch = L.state == UnitState.Charging && !b.auto; chargeBar.gameObject.SetActive(ch); if (ch) { ToCanvas(BattleView.P(L.pos, 2.3f), out p); chargeBar.anchoredPosition = p; float q = b.ChargeRatio(L); Ui.Bar(chargeFill, Mathf.Max(.3f, q)); chargeFill.color = q >= 1 ? Color.white : Ui.Gold; }
            int n = 0; foreach (var m in b.enemies)
            {
                if (!m.Alive || m.def.boss) continue;
                if (n >= bars.Count) { var nb = new Mini(); var bg = Ui.Img(minis, "flat", Ui.C(0x0a0e22, .8f)); nb.r = bg.rectTransform; nb.r.sizeDelta = new Vector2(112, 20); nb.fill = Ui.Img(Ui.Rect(nb.r, "In").Fill(3, 3, 3, 3), "fill", Ui.C(0xff5a4a)); bars.Add(nb); }
                var bar = bars[n++]; ToCanvas(BattleView.P(m.pos, m.def.look == EnemyLook.Bat || m.def.look == EnemyLook.Mage ? 2.15f : 1.65f), out p); bar.r.gameObject.SetActive(true); bar.r.anchoredPosition = p; Ui.Bar(bar.fill, m.hp / m.maxHp);
            }
            for (; n < bars.Count; n++) bars[n].r.gameObject.SetActive(false);
        }
        public void Destroy() { Object.Destroy(root.gameObject); }
    }
}
