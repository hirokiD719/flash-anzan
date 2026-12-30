using System;
using System.Collections.Generic;
using System.Linq;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.UI;

namespace Eldrake.Game
{
    /// <summary>ホームで入れ替わるバナーと、お知らせの一覧。中身は Core/News.cs。</summary>
    public partial class Screens
    {
        const float BanW = 1040, BanH = 196, BanStay = 5; int banAt; // banAt: いま見せている番号

        /// <summary>バナー。5秒ごとに左へ流れる。指ではじいても送れる。戻り値を毎フレーム呼ぶ。</summary>
        Action<float> Banner(RectTransform p, float y)
        {
            var all = News.Banners(S); int n = all.Count; if (n == 0) return dt => { }; banAt %= n; float pos = banAt, drag = 0, from = 0, wait = BanStay, w = BanW - 12, h = BanH - 12; bool held = false, mine = false, moved = false;
            var frame = In(Ui.Img(p, "round", C(0xe2b45a)).At(.5f, 0, 0, y, BanW, BanH), 0, -300, .05f); var win = Ui.Rect(frame.transform, "Window").Fill(6, 6, 6, 6); win.gameObject.AddComponent<RectMask2D>();
            var pages = new RectTransform[n]; for (int i = 0; i < n; i++) { var item = all[i]; var b = Ui.Btn(win, null, C(0x1a1746), () => { if (!moved) NewsGo(item); }, 40, "flat").At(.5f, .5f, 0, 0, w, h); pages[i] = (RectTransform)b.transform; BannerPage(b.transform, item, w, h); }
            var dots = new Image[n]; if (n > 1) for (int i = 0; i < n; i++) dots[i] = Ui.Img(frame.transform, "circle", Color.white).At(.5f, 0, (i - (n - 1) / 2f) * 28, 13, 15, 15);
            // いまの場所から、近いほうの向きで測った、i 枚目までの枚数（端と端はつながっている）
            Func<float, float> away = i => n == 1 ? 0 : Mathf.Repeat(i - pos + n / 2f, n) - n / 2f;
            Action lay = () => { for (int i = 0; i < n; i++) { float x = away(i) + drag / w; if (n == 2 && x > 1) x -= 2; else if (n == 2 && x < -1) x += 2; pages[i].gameObject.SetActive(Mathf.Abs(x) < 1); pages[i].anchoredPosition = new Vector2(x * w, 0); if (n > 1) dots[i].color = i == banAt ? Ui.Gold : new Color(1, 1, 1, .5f); } };
            lay(); return dt =>
            {
                float k = Mathf.Min(Screen.width / 1080f, Screen.height / 1920f); bool touch = Input.touchCount > 0; var ph = touch ? Input.GetTouch(0).phase : TouchPhase.Ended; bool now = touch ? ph != TouchPhase.Ended && ph != TouchPhase.Canceled : Input.GetMouseButton(0); Vector2 at = touch ? Input.GetTouch(0).position : (Vector2)Input.mousePosition;
                if (now && !held) { mine = n > 1 && at.y / k > y && at.y / k < y + BanH; moved = false; from = at.x; }
                if (now && mine) { drag = Mathf.Clamp((at.x - from) / k, -w, w); if (Mathf.Abs(drag) > 24) moved = true; wait = BanStay; }
                if (!now && held && mine) { int to = drag < -90 ? 1 : drag > 90 ? -1 : 0; pos -= drag / w; drag = 0; mine = false; banAt = (banAt + to + n) % n; }
                held = now; if (now && mine) { lay(); return; }
                if (n > 1 && (wait -= dt) < 0) { wait = BanStay; banAt = (banAt + 1) % n; }
                float gap = away(banAt); if (gap == 0) return; pos = Mathf.Abs(gap) < .002f ? banAt : pos + gap * Mathf.Min(1, dt * 7); lay();
            };
        }
        /// <summary>バナー1枚。左に文字、右に仲間の絵。</summary>
        void BannerPage(Transform t, NewsItem n, float w, float h)
        {
            if (n.art.StartsWith("chap")) Ui.Img(t, n.art, Color.white).Fill(-14, -14, -14, -14);
            else { var tex = Ui.Illust(n.art); float ph = w * tex.height / tex.width; Ui.Pic(t, tex).At(.5f, .5f, 0, (n.mid - .5f) * ph, w, ph); }
            Ui.Img(t, "glow", C(0x0c0a2c, .95f)).At(0, .5f, -420, 0, 1300, 620); int c = Mathf.Min(3, n.cast.Length); float cw = h * 1.8f, step = c > 2 ? 168 : 230;
            for (int i = c - 1; i >= 0; i--) Ui.Pic(t, Ui.Illust(n.cast[i] + "_cut")).At(1, .5f, 40 - (c - 1 - i) * step, 0, cw, h);
            bool fes = n.go == "fes"; Ui.Tag(t, n.tag, 28, fes ? C(0xe0323c) : n.tag == "予告" ? C(0x7a4fc0) : C(0x2f8fb8), 0, 1, 20, -14, 190, 48); if (fes && S.fesBoost < Festival.BoostMax) Ui.Txt(t, "本日" + (Festival.BoostMax - S.fesBoost) + "回 2倍", 28, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 226, -14, 300, 48);
            Ui.Ttl(t, n.title, n.title.Length > 10 ? 46 : 56, Color.white, TextAnchor.MiddleLeft).At(0, .5f, 28, -4, 640, 70); Ui.Txt(t, n.sub, 30, Ui.Cream, TextAnchor.MiddleLeft, true).At(0, 0, 32, 20, 640, 42);
        }
        /// <summary>お知らせの行き先へ。行き先のないものは一覧をひらく。</summary>
        void NewsGo(NewsItem n)
        {
            switch (n.go)
            {
                case "fes": Fes(); break; case "fesgate": FesGate(); break; case "summon": SummonGate(); break; case "trial": cat = 1; Subs(); break;
                case "sea": cat = 0; hardTab = false; part = Mathf.Max(6, Db.Quests[NextQuest()].part); Quests(); break; default: NewsList(); break;
            }
        }
        /// <summary>ホームのバナーの上に置く、一覧への入口。</summary>
        void NewsButton(RectTransform p, float y) { var b = In(Ui.Btn(p, "お知らせ", C(0x3a4a9c), NewsList, 32).At(1, 0, -20, y + BanH + 8, 230, 88), 300, 0, .1f); if (News.Unread(S)) Dot(b, 8, 8); }

        void NewsList()
        {
            app.Day(); var p = Open(); Sound.Music("home"); Set("news", 0, new Vector3(0, 5, -15), new Vector3(0, 1, 4), () => { }); Dim(p); Money(p); Head(p, "お知らせ"); if (News.Unread(S)) { News.Read(S); app.Save(); }
            Ui.Btn(p, "戻る", C(0x46509a), Home, 40).At(0, 1, 30, -Ui.TopInset - 236, 300, 108); var all = News.List(S); var text = all.Select(n => Ui.Lines(n.text, 27)).ToArray(); var high = all.Select((n, i) => 176 + (text[i].Split('\n').Length) * 58f + (n.go != null ? 116 : 18)).ToArray();
            var list = Ui.Scroll(Ui.Rect(p, "List").Fill(0, NavTop, 0, Ui.TopInset + 360), high.Sum() + all.Count * 12 + 20); float y = -8;
            for (int i = 0; i < all.Count; i++)
            {
                var n = all[i]; var row = Ui.PanelBox(list, 1, false).At(.5f, 1, 0, y, 1040, high[i]); y -= high[i] + 12; if (i < 6) In(row, 1100, 0, i * .03f); var t = row.transform;
                Ui.Tag(t, n.tag, 28, n.tag == "開催中" ? C(0xe0323c) : n.tag == "予告" ? C(0x7a4fc0) : C(0x2f8fb8), 0, 1, 40, -34, 190, 50); if (n.cast == null || n.go == "sea" || n.go == "trial") Ui.Txt(t, News.Date(n.day), 28, Ui.Sub, TextAnchor.MiddleRight).At(1, 1, -48, -36, 240, 46);
                Ui.Txt(t, n.title, 40, Ui.Gold, TextAnchor.MiddleLeft, true).At(0, 1, 46, -92, 940, 54); Ui.Txt(t, text[i], 34, Ui.Cream, TextAnchor.UpperLeft).At(0, 1, 48, -152, 950, high[i] - 160).lineSpacing = 1.2f;
                if (n.go != null) Ui.Btn(t, "詳細へ", Ui.Orange, () => NewsGo(n), 38).At(1, 0, -36, 24, 300, 96);
            }
            Nav(p, 0);
        }
    }
}
