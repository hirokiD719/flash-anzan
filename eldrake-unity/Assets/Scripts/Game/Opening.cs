using System;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.UI;

namespace Eldrake.Game
{
    /// <summary>入口・オープニング・タイトル。</summary>
    public partial class Screens
    {
        class Shot { public string say; public int theme; public float time, gate = 1; public Vector3 cam0, look0, cam1, look1; public Action build; public Action<float, float> act; public Action<Transform> cast; public float zoom0 = 1.12f, zoom1 = 1; public Vector2 pan0, pan1; }
        static Vector3 P3(float x, float y, float z) { return new Vector3(x, y, z); }

        /// <summary>起動してすぐ。はじめての人には、オープニングを見せる。</summary>
        public void Boot() { if (S.sawOpening) Title(); else Entrance(); }

        /// <summary>オープニングの前の、静かな入口。触れてもらうことで、ブラウザでも音が出せるようになる。</summary>
        void Entrance()
        {
            var p = Open(); Set("entrance", 5, P3(0, 1.5f, -13), P3(0, 5.4f, 4), () => { }); Ui.Img(p, "flat", C(0x0a0824, .62f)).Fill(-1200, 0, -1200, 0);
            var ring = Ui.Img(p, "magic", C(0xffe2a0, .5f)).At(.5f, .5f, 0, 120, 900, 900); var crest = Ui.Img(p, "crest", Color.white).At(.5f, .5f, 0, 120, 440, 440); Ui.Img(p, "line", Color.white).At(.5f, .5f, 0, -420, 720, 48); var tap = Ui.Ttl(p, "竜門に ふれる", 60, Ui.Cream).At(.5f, .5f, 0, -500, 1000, 90); Ui.Txt(p, "音が出ます", 30, Ui.Sub).At(.5f, .5f, 0, -580, 600, 50);
            bool gone = false; float t = 0; Ui.Btn(p, null, new Color(0, 0, 0, 0), () => { if (gone) return; gone = true; t = 0; Sound.Play("gate"); Sound.Play("summon", .6f); }, 30, "flat").Fill(-1200, 0, -1200, 0);
            tick = dt => { t += dt; Spin(ring, time * (gone ? 160 : 14)); tap.color = new Color(1, .96f, .87f, gone ? 0 : .6f + .4f * Mathf.Sin(time * 3)); crest.transform.localScale = Vector3.one * (1 + (gone ? t * t * 1.2f : .02f * Mathf.Sin(time * 2))); crest.color = new Color(1, 1, 1, gone ? Mathf.Clamp01(1.4f - t * 1.6f) : 1); ring.transform.localScale = Vector3.one * (1 + (gone ? t * .8f : 0)); if (gone && t > .95f) { tick = null; App.Need(App.Stages + " valganos", () => Play(0)); } };
        }

        static void Spin(Component c, float deg) { c.transform.localRotation = Quaternion.Euler(0, 0, -deg); }
        void Shake(float k) { camPos += new Vector3(Mathf.Sin(time * 71), Mathf.Sin(time * 83), 0) * k; }

        Shot[] Shots()
        {
            var fire = C(0xff5a30); string[] five = { "zephyr", "solaris", "vulka", "nidra", "melvie" }; string[] four = { "mirei", "allen", "fio", "gald" }; int hit = 0;
            return new[]
            {
                new Shot { theme = 5, time = 5.2f, gate = 1.5f, say = "雲より高く、竜たちの空があった。\n竜と人は、名前を呼び合って、契りをむすんだ。", cam0 = P3(0, 7.5f, -18), look0 = P3(0, 9, 6), cam1 = P3(0, 2.6f, -17.5f), look1 = P3(0, 3.7f, 3),
                    build = () => { }, zoom0 = 1.35f, pan0 = new Vector2(0, -260),
                    cast = p => { Stand(p, "zephyr", -300, 1290, 400, true); Stand(p, "melvie", 300, 1290, 400); Stand(p, "solaris", -275, 900, 480, true); Stand(p, "nidra", 275, 900, 480); Stand(p, "vulka", 0, 450, 640); } },
                new Shot { theme = 4, time = 5.4f, gate = 0, say = "「すぐ帰るね」。千年前、ひとりの人間が言った。\n竜王は、いまも待っている。", cam0 = P3(.6f, .7f, -10.5f), look0 = P3(0, 4.4f, 2), cam1 = P3(-.5f, 1.1f, -13.5f), look1 = P3(0, 3.3f, 2), build = () => { hit = 0; var r = Models.Enemy(Db.Enemy("valganos"), Element.Dark); Put(r, 0, 2.4f, 186, r.scale * 1.15f); },
                    act = (t, dt) => { if (t > 1.2f && hit == 0) { hit = 1; Sound.Play("roar"); poses[0] = UnitState.Transform; } if (t > 1.2f && t < 2.8f) { Shake(.10f * (2.8f - t)); if (UnityEngine.Random.value < dt * 9) { var at = P3(UnityEngine.Random.Range(-3.2f, 3.2f), 0, UnityEngine.Random.Range(-1f, 5f)); fx.Pillar(at, C(0xb04aff), .5f, 9, .5f); fx.Sparks(at, C(0xe0a0ff), 5, 6, .2f); } } else if (t > 2.8f) poses[0] = UnitState.Idle; } },
                new Shot { theme = 0, time = 5.0f, say = "辺境の村に、灯りの番をする少年がいた。\nある夜、森の奥から、泣き声が聞こえた。", cam0 = P3(2.2f, 1.0f, -5.2f), look0 = P3(.2f, 1.1f, 0), cam1 = P3(-.9f, 1.5f, -7.6f), look1 = P3(.2f, 1.35f, 0), build = () => { hit = 0; }, zoom0 = 1.3f, pan0 = new Vector2(-60, -120), cast = p => { Ui.Img(p, "flat", C(0x0a1246, .52f)).Fill(-1200, -1200, -1200, -1200); Stand(p, "allen", -20, 400, 1080); },
                    act = (t, dt) => { if (t > 2.2f && hit == 0) { hit = 1; Sound.Play("roar", .45f, 1.35f); figures[0].pic.texture = Ui.Illust("allen", "serious"); figures[0].pop = 1; } if (t > 2.2f) { if (UnityEngine.Random.value < dt * 5) fx.Pillar(P3(.4f, 0, 5), fire, .8f, 8, .8f); if (UnityEngine.Random.value < dt * 14) fx.Rise(P3(.4f, 0, 4), fire, 3, 1.4f); } } },
                new Shot { theme = 3, time = 6.4f, say = "千年、届かなかった手紙がある。\n四つの翼が、それを届けに行く。", cam0 = P3(-2.0f, 1.25f, -5.0f), look0 = P3(-1.1f, .95f, -1), cam1 = P3(0, 1.8f, -11.4f), look1 = P3(0, 1.75f, 0), build = () => { hit = 0; }, zoom0 = 1.25f, pan0 = new Vector2(190, -60),
                    cast = p => { Stand(p, "vulka", 0, 1010, 700); foreach (int i in new[] { 0, 3, 1, 2 }) { bool back = i == 0 || i == 3; Stand(p, four[i], (i - 1.5f) * 255, back ? 480 : 400, back ? 740 : 790, i > 1).pic.color = C(0x2a2450); } },
                    act = (t, dt) => { int n = Mathf.Min(4, (int)((t - .5f) / .75f) + 1); while (hit < n && t > .5f) { var h = Db.Hero(four[hit]); var f = figures[new[] { 1, 3, 4, 2 }[hit]]; f.pic.color = Color.white; f.pop = 1; var at = P3((hit - 1.5f) * .78f, 0, -1); var c = Models.ElementColor(h.element); fx.Pillar(at, c, .5f, 6, .5f); fx.Sparks(at + Vector3.up, c, 12, 6, .22f); fx.Ring(at, c, .3f, 2.2f, .6f); Sound.Play("skill", .6f, 1 + hit * .12f); hit++; } } },
            };
        }

        void Play(int i)
        {
            var shots = Shots(); if (i >= shots.Length) { if (!S.sawOpening) { S.sawOpening = true; app.Save(); } flash = 1; Title(); return; }
            var s = shots[i]; if (i == 0) Sound.Music("title"); gateSize = s.gate; Set("opening" + i, s.theme, s.cam0, s.look0, s.build); gateSize = 1; var p = Open(); float h = 180, low = 330; var layer = Ui.Rect(p, "Cast").Fill(); if (s.cast != null) { s.cast(layer); foreach (var q in slides) q.r.anchoredPosition = q.to; slides.Clear(); } Ui.Img(p, "vignette", C(0xffffff, .8f)).Fill(-200, 0, -200, 0);
            for (int k = 0; k < 2; k++) { var b = Ui.Img(p, "flat", C(0x05030f)); b.At(.5f, k, 0, 0, 2400, k == 0 ? low + Ui.BottomInset : h + Ui.TopInset); Ui.Img(p, "line", Color.white).At(.5f, k, 0, k == 0 ? low + Ui.BottomInset - 24 : -h - Ui.TopInset + 24, 900, 48); }
            var text = Ui.Ttl(p, s.say, 42, Ui.Cream).At(.5f, 0, 0, Ui.BottomInset + 96, 1040, 170); text.lineSpacing = 1.25f; float t = 0; bool done = false; Action next = () => { if (done) return; done = true; Play(i + 1); };
            Ui.Btn(p, null, new Color(0, 0, 0, 0), next, 30, "flat").Fill(-1200, 0, -1200, 0); Ui.Btn(p, "スキップ", C(0x3a4a9c), () => { if (!done) { done = true; Play(99); } }, 34).At(1, 1, -28, -Ui.TopInset - 40, 230, 100);
            tick = dt =>
            {
                t += dt; float k = Mathf.Clamp01(t / s.time), e = k * k * (3 - 2 * k); camPos = Vector3.Lerp(s.cam0, s.cam1, e); camLook = Vector3.Lerp(s.look0, s.look1, e); layer.localScale = Vector3.one * Mathf.Lerp(s.zoom0, s.zoom1, e); layer.anchoredPosition = Vector2.Lerp(s.pan0, s.pan1, e); if (s.act != null) s.act(t, dt); text.color = new Color(1, .96f, .87f, Mathf.Clamp01(t * 1.6f - .3f) * Mathf.Clamp01((s.time - t) * 3)); veil = Mathf.Max(veil, 1 - (s.time - t) * 3); if (t >= s.time) next();
            };
        }

        // ---------- タイトル ----------
        public void Title()
        {
            var p = Open(); Sound.Music("title"); Set("title", 5, new Vector3(0, 2.2f, -14.5f), new Vector3(0, 3.5f, 0), () => { });
            Ui.Img(p, "flat", C(0x0a0824)).Fill(-1200, 0, -1200, 0); var t0 = Ui.Illust("title"); float ph = Mathf.Max(Ui.Height, 1300f * t0.height / t0.width * .9f), pw = ph * t0.width / t0.height; var pic = Ui.Pic(p, t0).At(.5f, .5f, 0, 0, pw, ph); // 背景まで描いた1枚の絵。縦長の端末では左右が切れる
            float top = -Ui.TopInset + 60 - Spare * .16f; var ember = new Image[16]; for (int i = 0; i < ember.Length; i++) ember[i] = Ui.Img(p, "glow", C(0xffb050)).At(.5f, 0, 0, 0, 26, 26); var logo = Ui.Img(p, "logo", Color.white).At(.5f, 1, 0, top, 1000, 660);
            Ui.Img(p, "fadeup", C(0x0a0610, .8f)).At(.5f, 0, 0, 0, 2400, 560); var start = Ui.Ttl(p, "TAP TO START", 60, Color.white).At(.5f, 0, 0, Ui.BottomInset + 172, 1080, 90);
            var hit = Ui.Btn(p, null, new Color(0, 0, 0, 0), () => { Sound.Play("ok"); App.Need(App.Stages, Home); }, 30, "flat"); hit.Fill(-1200, 0, -1200, 0); var op = Ui.Btn(p, "　オープニング", C(0x3a4a9c), () => App.Need(App.Stages + " valganos", () => Play(0)), 34).At(0, 0, 40, Ui.BottomInset + 44, 380, 110); Ui.Img(op.transform, "film", Color.white).At(0, .5f, 26, 4, 56, 56); Ui.IconBtn(p, S.muted ? "sound0" : "sound1", () => { app.ToggleMute(); Title(); }, 110).At(1, 0, -40, Ui.BottomInset + 44, 110, 110);
            float t = titled ? 9 : 0; titled = true; tick = dt =>
            {
                t += dt; float q = Mathf.Clamp01(t * 2.4f), s = q < 1 ? Mathf.Lerp(2.2f, 1, q * (2 - q)) : 1 + .05f * Mathf.Exp(-(t - .42f) * 6) * Mathf.Cos((t - .42f) * 26) + .006f * Mathf.Sin(time * 1.6f); logo.transform.localScale = Vector3.one * s; logo.color = new Color(1, 1, 1, q); pic.transform.localScale = Vector3.one * (1.02f + .018f * Mathf.Sin(time * .35f)); start.color = new Color(1, 1, 1, t < 1 ? 0 : .8f + .2f * Mathf.Sin(time * 3));
                for (int i = 0; i < ember.Length; i++) { float f = Mathf.Repeat(time * (.05f + i % 5 * .012f) + i * .618f, 1); ember[i].rectTransform.anchoredPosition = new Vector2(-560 + i * 263 % 1120 + 50 * Mathf.Sin(time * .7f + i * 2), 260 + f * Ui.Height * .55f); ember[i].transform.localScale = Vector3.one * (.5f + i % 3 * .35f); ember[i].color = C(0xffb050, .9f * Mathf.Sin(f * Mathf.PI)); }
            };
        }
        bool titled;
    }
}
