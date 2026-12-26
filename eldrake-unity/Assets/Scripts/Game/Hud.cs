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
            stick = Ui.Img(root, "ring", new Color(1, 1, 1, .55f)); knob = Ui.Img(root, "circle", new Color(1, 1, 1, .6f)); stick.rectTransform.sizeDelta = new Vector2(230, 230); knob.rectTransform.sizeDelta = new Vector2(96, 96);
            var cb = Ui.Img(root, "round", Ui.C(0x10152e, .8f)); chargeBar = cb.rectTransform; chargeBar.sizeDelta = new Vector2(150, 40); chargeFill = Ui.Img(chargeBar, "round", Ui.Gold); chargeBar.localScale = Vector3.one * .55f;

            // 上段
            var pause = Ui.Btn(root, "II", Ui.Panel, () => Pause(true), 38).At(1, 1, -24, top - 24, 96, 96); var auto = Ui.Btn(root, "オート", Ui.Panel, () => { b.auto = !b.auto; app.save.auto = b.auto; app.Save(); RefreshAuto(); }, 32).At(1, 1, -136, top - 24, 170, 96); autoImg = auto.GetComponent<Image>();
            var tb = Ui.Img(root, "round", Ui.C(0x10152e, .72f)).At(0, 1, 24, top - 24, 210, 96); timer = Ui.Txt(tb.transform, "", 44, Color.white).Fill(); roomText = Ui.Txt(root, "", 32, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 1, 256, top - 24, 380, 96);
            boss = Ui.Rect(root, "Boss").At(.5f, 1, 0, top - 140, 1000, 120); var bb = Ui.Img(boss, "round", Ui.C(0x10152e, .88f)).At(.5f, 1, 0, -44, 1000, 44); bossLag = Ui.Img(bb.transform, "round", Ui.C(0xffe0a0)); bossHp = Ui.Img(bb.transform, "round", Ui.C(0xf2453d)); bossName = Ui.Txt(boss, "", 34, Color.white, TextAnchor.MiddleLeft, true).At(0, 1, 60, 2, 700, 44);
            var gb = Ui.Img(boss, "round", Ui.C(0x10152e, .88f)).At(.5f, 1, 0, -92, 1000, 24); bossGauge = Ui.Img(gb.transform, "round", Ui.C(0xffb92e)); bossBreak = Ui.Txt(boss, "", 30, Ui.Gold, TextAnchor.MiddleRight, true).At(1, 1, -8, 2, 400, 44); boss.gameObject.SetActive(false); bossEl = Ui.Rect(boss, "El").At(0, 1, 4, 2, 44, 44);
            action = Ui.Img(root, "round", Ui.C(0x8f1626, .85f)).At(.5f, 1, 0, top - 270, 460, 60); actionText = Ui.Txt(action.transform, "", 34, Color.white).Fill(); action.gameObject.SetActive(false);
            combo = Ui.Txt(root, "", 88, Ui.Gold, TextAnchor.MiddleRight, true).At(1, .5f, -30, 300, 400, 90); comboLabel = Ui.Txt(root, "HIT", 36, Color.white, TextAnchor.MiddleRight, true).At(1, .5f, -34, 240, 300, 40);

            // 下段: 仲間4人・スキル・竜化
            for (int i = 0; i < b.heroes.Count; i++)
            {
                int slot = i; var h = b.heroes[i]; var card = new Card(); var bt = Ui.Btn(root, null, Ui.C(0x1a2352, .92f), () => { if (b.SwitchLeader(slot)) Sound.Play("ok", .5f); }, 30, "round").At(0, 0, 24 + i * 158, bottom + 24, 148, 206); card.root = bt.GetComponent<RectTransform>();
                Ui.Pic(card.root, app.portraits.Get(h.def.id)).At(.5f, 1, 0, -4, 136, 136); card.dim = Ui.Img(card.root, "round", Ui.C(0x0a0e22, .72f)); card.dim.Fill(); card.down = Ui.Txt(card.dim.transform, "戦闘\n不能", 34, Ui.Red, TextAnchor.MiddleCenter, true).Fill(); Ui.ElementIcon(card.root, h.element, 40).At(0, 1, 6, -6, 40, 40);
                card.hp = Track(card.root, 48, 18, Ui.Green); card.sp1 = Track(card.root, 28, 10, Ui.Gold); card.sp2 = Track(card.root, 12, 10, Ui.C(0x7fc4ff)); card.frame = Ui.Img(card.root, "frame", Color.white); card.frame.Fill(-5, -5, -5, -5); cards.Add(card);
            }
            s1 = Skill(1, 250, 60, out s1Fill, out s1Name); s2 = Skill(2, 60, 60, out s2Fill, out s2Name); s1.anchoredPosition = new Vector2(-24, bottom + 262); s2.anchoredPosition = new Vector2(-24, bottom + 470);
            var db = Ui.Btn(root, null, Ui.C(0x2a1a44, .92f), () => view.Press(3), 30, "circle").At(1, 0, -24, bottom + 24, 214, 214); dragonBtn = db.GetComponent<RectTransform>(); dragonPic = Ui.Pic(dragonBtn, null).At(.5f, .5f, 0, 6, 176, 176); dragonFill = Ui.Img(dragonBtn, "ring", Ui.Orange); dragonFill.Fill(-6, -6, -6, -6); dragonFill.type = Image.Type.Filled; dragonFill.fillMethod = Image.FillMethod.Radial360; dragonFill.fillOrigin = 2; dragonText = Ui.Txt(dragonBtn, "", 34, Color.white, TextAnchor.MiddleCenter, true).At(.5f, 0, 0, 2, 200, 44);

            // カットイン・大きな文字
            cut = Ui.Rect(root, "CutIn").At(0, .5f, 0, 120, 1080, 190); cutBack = Ui.Img(cut, "round", Color.white).At(0, .5f, -40, 0, 800, 130); cutPic = Ui.Pic(cut, null).At(0, .5f, 10, 14, 216, 216); cutText = Ui.Txt(cut, "", 56, Color.white, TextAnchor.MiddleLeft, true).At(0, .5f, 240, 0, 700, 100); cut.gameObject.SetActive(false);
            bigRoot = Ui.Rect(root, "Big").At(.5f, .5f, 0, 330, 1080, 260); var bigBand = Ui.Img(bigRoot, "flat", Ui.C(0x0d1230, .62f)); bigBand.Fill(-1200, 20, -1200, 20); big = Ui.Txt(bigRoot, "", 128, Ui.Gold, TextAnchor.MiddleCenter, true).At(.5f, .5f, 0, 30, 1080, 140); bigSub = Ui.Txt(bigRoot, "", 42, Color.white, TextAnchor.MiddleCenter, true).At(.5f, .5f, 0, -70, 1080, 50); bigRoot.gameObject.SetActive(false);

            // 一時停止
            var pm = Ui.Img(root, "flat", Ui.C(0x080b1c, .78f), true); pm.Fill(-1200, 0, -1200, 0); pauseMenu = pm.gameObject; var box = Ui.PanelBox(pm.transform).At(.5f, .5f, 0, 0, 860, 1150); Ui.Txt(box.transform, "ポーズ", 64, Ui.Gold).At(.5f, 1, 0, -40, 700, 90);
            Ui.Txt(box.transform, "ずらす　　　　移動\nタップ　　　　攻撃（連打でつながる）\nはじく　　　　回避（その間は無敵）\n長押しで離す　ため攻撃（ブレイクに強い）\n仲間の絵　　　操作キャラの切りかえ\n\n赤い範囲が濃く染まる前に、外へ出よう。", 36, Ui.Cream, TextAnchor.UpperLeft).Wrap(1.2f).At(.5f, 1, 0, -160, 760, 430);
            Ui.Btn(box.transform, "つづける", Ui.Gold, () => Pause(false), 48).At(.5f, 0, 0, 320, 640, 120); Ui.Btn(box.transform, app.save.muted ? "音を出す" : "音を消す", Ui.Panel, () => { app.ToggleMute(); foreach (var t in muteText.GetComponentsInChildren<Text>()) t.text = app.save.muted ? "音を出す" : "音を消す"; }, 42).At(.5f, 0, 0, 182, 640, 110); muteText = box.transform.GetChild(box.transform.childCount - 1).gameObject; Ui.Btn(box.transform, "あきらめる", Ui.C(0x8f3042), () => app.Retire(), 42).At(.5f, 0, 0, 50, 640, 110); pauseMenu.SetActive(false); RefreshAuto();
        }
        readonly GameObject muteText; readonly RectTransform bossEl; int bossElFor;
        void Pause(bool on) { view.paused = on; pauseMenu.SetActive(on); pauseMenu.transform.SetAsLastSibling(); }
        public void RefreshAuto() { autoImg.color = b.auto ? Ui.Orange : Ui.Panel; }

        static Image Track(RectTransform parent, float y, float h, Color c) { var bg = Ui.Img(parent, "flat", Ui.C(0x0a0e22, .9f)).At(.5f, 0, 0, y, 132, h); var f = Ui.Img(bg.transform, "flat", c); Ui.Bar(f, 1); return f; }
        RectTransform Skill(int n, float x, float y, out Image fill, out Text name)
        {
            var bt = Ui.Btn(root, null, Ui.C(0x18204a, .92f), () => view.Press(n), 30, "circle").At(1, 0, -24, 0, 190, 190); var r = bt.GetComponent<RectTransform>(); fill = Ui.Img(r, "circle", Color.white); fill.Fill(12, 12, 12, 12); fill.type = Image.Type.Filled; fill.fillMethod = Image.FillMethod.Vertical; fill.fillOrigin = 0; Ui.Img(r, "ring", Ui.C(0xffffff, .9f)).Fill(); name = Ui.Txt(r, "", 32, Color.white, TextAnchor.MiddleCenter, true).Wrap(.95f).Fill(8, 8, 8, 8); return r;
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
        public void CutIn(string portrait, string name, Color c, bool leader) { if (!leader && cutTime > 0) return; cutPic.texture = app.portraits.Get(portrait); cutText.text = name; cutBack.color = new Color(c.r * .55f, c.g * .55f, c.b * .55f, .88f); cutTime = leader ? 1.25f : 1.0f; cut.localScale = Vector3.one * (leader ? 1 : .72f); cut.gameObject.SetActive(true); }
        public void BossAction(string name, float time) { action.gameObject.SetActive(true); actionText.text = name; actionTime = time + .2f; }

        /// <summary>3Dの位置を、画面の部品の座標へ直す。</summary>
        bool ToCanvas(Vector3 world, out Vector2 p) { var s = app.cam.WorldToScreenPoint(world); return Screen2Local(s, out p) && s.z > 0; }
        bool Screen2Local(Vector2 s, out Vector2 p) { float k = Ui.Canvas.scaleFactor; p = new Vector2((s.x - Screen.width / 2f) / k, (s.y - Screen.height / 2f) / k); return true; }
        void Place(Float f, float t)
        {
            Vector2 p; bool ok = ToCanvas(f.world, out p); float e = 1 - (1 - t) * (1 - t); float edge = 540 - f.t.text.Length * f.t.fontSize * .5f; p.x = Mathf.Clamp(p.x + f.drift.x * e, -edge, edge); f.r.anchoredPosition = new Vector2(p.x, p.y + f.drift.y * e); float pop = t < .15f ? Mathf.Lerp(1.7f, 1, t / .15f) : 1; f.r.localScale = Vector3.one * pop; var c = f.t.color; c.a = ok ? Mathf.Clamp01((1 - t) * 3) : 0; f.t.color = c;
        }

        // ---------- 毎フレーム ----------
        public void Tick(float dt, Gestures g)
        {
            int sec = Mathf.Max(0, Mathf.CeilToInt(b.timeLeft)); timer.text = sec / 60 + ":" + (sec % 60).ToString("00"); timer.color = sec < 30 ? Ui.Red : Color.white; roomText.text = "エリア " + Mathf.Min(b.room + 1, b.rooms.Count) + " / " + b.rooms.Count; painA = Mathf.Max(0, painA - dt); pain.color = Ui.C(0xff2030, painA); foreach (var f in pool) if (f.used) { f.life -= dt; if (f.life <= 0) { f.used = false; f.t.gameObject.SetActive(false); } else Place(f, 1 - f.life / f.max); }
            var L = b.Leader; var h0 = L.def;
            if (shownLeader != b.leader || shownDragon != L.IsDragon) { shownLeader = b.leader; shownDragon = L.IsDragon; var col = Models.ElementColor(L.IsDragon ? L.dragon.element : L.element); s1Fill.color = s2Fill.color = col; s1Name.text = L.IsDragon ? L.dragon.breath.name : h0.s1.name; s2Name.text = h0.s2.name; s1Name.fontSize = s1Name.text.Length > 6 ? 22 : s1Name.text.Length > 5 ? 27 : 32; s2Name.fontSize = s2Name.text.Length > 6 ? 22 : s2Name.text.Length > 5 ? 27 : 32; s2.gameObject.SetActive(!L.IsDragon); dragonBtn.gameObject.SetActive(L.dragon != null); if (L.dragon != null) dragonPic.texture = app.portraits.Get(L.dragon.id); }
            for (int i = 0; i < cards.Count; i++) { var h = b.heroes[i]; var c = cards[i]; float r = h.hp / h.maxHp; Ui.Bar(c.hp, r); c.hp.color = r < .3f ? Ui.Red : r < .55f ? Ui.Orange : Ui.Green; Ui.Bar(c.sp1, h.sp1 / h.def.s1.cost); Ui.Bar(c.sp2, h.sp2 / h.def.s2.cost); c.frame.color = i == b.leader ? Ui.Gold : Ui.C(0x5166b8, .8f); c.dim.gameObject.SetActive(!h.Alive); c.root.localScale = Vector3.one * (i == b.leader ? 1.04f : 1); }
            float a1 = L.IsDragon ? (L.breathUsed ? 0 : 1) : L.sp1 / h0.s1.cost, a2 = L.sp2 / h0.s2.cost, pulse = 1 + .05f * Mathf.Sin(Time.unscaledTime * 8); s1Fill.fillAmount = a1; s2Fill.fillAmount = a2; s1.localScale = Vector3.one * (a1 >= 1 ? pulse : .94f); s2.localScale = Vector3.one * (a2 >= 1 ? pulse : .94f); float dg = L.IsDragon ? L.dragonTime / Battle.DragonDuration : b.dragonGauge / 100; dragonFill.fillAmount = dg; dragonFill.color = L.IsDragon ? Ui.C(0x9fe8ff) : Ui.Orange; dragonText.text = L.IsDragon ? Mathf.CeilToInt(L.dragonTime) + "秒" : dg >= 1 ? "竜化！" : Mathf.FloorToInt(dg * 100) + "%"; dragonPic.color = dg >= 1 || L.IsDragon ? Color.white : new Color(.45f, .45f, .6f, 1); dragonBtn.localScale = Vector3.one * (dg >= 1 && !L.IsDragon ? pulse : 1);
            combo.text = b.comboCount > 1 ? b.comboCount.ToString() : ""; comboLabel.gameObject.SetActive(b.comboCount > 1); combo.transform.localScale = Vector3.one * (1 + Mathf.Max(0, b.comboTimer - 2.35f) * 1.6f);

            var e = b.Boss; if (boss.gameObject.activeSelf != (e != null)) { boss.gameObject.SetActive(e != null); lag = 1; }
            if (e != null)
            {
                float r = e.hp / e.maxHp; lag = Mathf.MoveTowards(lag, r, dt * .12f); if (lag < r) lag = r; Ui.Bar(bossHp, r); Ui.Bar(bossLag, lag); bossName.text = e.name; bool br = e.state == UnitState.Broken; Ui.Bar(bossGauge, br ? 1 - e.stateTime / 6.5f : e.gauge / e.gaugeMax); bossGauge.color = br ? Ui.C(0x7fd4ff) : e.enraged ? Ui.C(0xff7a3a) : Ui.C(0xffb92e); bossBreak.text = br ? "ブレイク中！" : e.enraged ? "激昂" : ""; if (bossElFor != e.id) { bossElFor = e.id; Ui.ElementIcon(bossEl, e.element, 44).At(.5f, .5f, 0, 0, 44, 44); }
            }
            if (actionTime > 0 && ((actionTime -= dt) <= 0 || e == null || e.state == UnitState.Broken)) { actionTime = 0; action.gameObject.SetActive(false); }
            if (cutTime > 0) { cutTime -= dt; float t = Mathf.Clamp01(cutTime * 5), s = Mathf.Clamp01((1.25f - cutTime) * 7); cut.anchoredPosition = new Vector2(Mathf.Lerp(-900, 0, Mathf.Min(1, cutTime > .9f ? s : t)), 120); if (cutTime <= 0) cut.gameObject.SetActive(false); }
            if (bigTime > 0) { bigTime -= dt; float t = 1.9f - bigTime; bigRoot.localScale = new Vector3(1, Mathf.Min(Mathf.Clamp01(t * 8), Mathf.Clamp01(bigTime * 6)), 1); if (bigTime <= 0) bigRoot.gameObject.SetActive(false); }
            Vector2 p; bool on = g.StickOn && !view.paused; stick.gameObject.SetActive(on); knob.gameObject.SetActive(on); if (on) { Screen2Local(g.StickOrigin, out p); stick.rectTransform.anchoredPosition = p; Screen2Local(g.StickPos, out p); knob.rectTransform.anchoredPosition = p; }
            bool ch = L.state == UnitState.Charging && !b.auto; chargeBar.gameObject.SetActive(ch); if (ch) { ToCanvas(BattleView.P(L.pos, 2.3f), out p); chargeBar.anchoredPosition = p; float q = b.ChargeRatio(L); Ui.Bar(chargeFill, Mathf.Max(.3f, q)); chargeFill.color = q >= 1 ? Color.white : Ui.Gold; }
            int n = 0; foreach (var m in b.enemies)
            {
                if (!m.Alive || m.def.boss) continue;
                if (n >= bars.Count) { var nb = new Mini(); var bg = Ui.Img(minis, "flat", Ui.C(0x0a0e22, .8f)); nb.r = bg.rectTransform; nb.r.sizeDelta = new Vector2(104, 14); nb.fill = Ui.Img(nb.r, "flat", Ui.Red); bars.Add(nb); }
                var bar = bars[n++]; ToCanvas(BattleView.P(m.pos, m.def.look == EnemyLook.Bat || m.def.look == EnemyLook.Mage ? 2.15f : 1.65f), out p); bar.r.gameObject.SetActive(true); bar.r.anchoredPosition = p; Ui.Bar(bar.fill, m.hp / m.maxHp);
            }
            for (; n < bars.Count; n++) bars[n].r.gameObject.SetActive(false);
        }
        public void Destroy() { Object.Destroy(root.gameObject); }
    }
}
