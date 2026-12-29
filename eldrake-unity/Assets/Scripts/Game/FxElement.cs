using System.Collections.Generic;
using Eldrake.Core;
using UnityEngine;

namespace Eldrake.Game
{
    /// <summary>技の見た目の種類。属性ごとの5つと、凍らせる技の氷、花びらの技。</summary>
    public enum Style { Flame, Water, Wind, Holy, Violet, Ice, Petal }

    /// <summary>属性ごとの派手な形。紫電・炎・しぶき・風の刃・光の柱・氷柱・花びら。色は形に塗りこみ、明るい草の上でも消えないように重ねる。</summary>
    public partial class Fx
    {
        // 濃い色 / 主な色 / 芯の色
        static readonly uint[] Deep = { 0xc81e00, 0x0a4fd0, 0x0a8a50, 0xe08a00, 0x4a0ac8, 0x1a7ad0, 0xe0408a };
        static readonly uint[] Main = { 0xff7a14, 0x3aa8ff, 0x5af0a0, 0xffd23a, 0xa03cff, 0x7adcff, 0xff9ac4 };
        static readonly uint[] Core = { 0xfff0a0, 0xe6faff, 0xf4fff4, 0xfffff0, 0xf6e6ff, 0xffffff, 0xfff2f8 };

        public static Style StyleOf(Element e, SkillDef s = null)
        {
            if (s != null && s.name != null) { if (s.status == Status.Freeze) return Style.Ice; if (s.name.Contains("桃") || s.name.Contains("花びら")) return Style.Petal; }
            return e == Element.Fire ? Style.Flame : e == Element.Water ? Style.Water : e == Element.Wind ? Style.Wind : e == Element.Light ? Style.Holy : Style.Violet;
        }

        // ---- 形 ----
        static Color32 T(uint c, int a) { return MeshKit.Hex(c, (byte)a); }
        static Color32 Mix(Color32 a, Color32 b, float t) { return new Color32((byte)(a.r + (b.r - a.r) * t), (byte)(a.g + (b.g - a.g) * t), (byte)(a.b + (b.b - a.b) * t), (byte)(a.a + (b.a - a.a) * t)); }
        /// <summary>名前は「形:種類」。例 zap2:4 = いなずまの3つめの形、紫。</summary>
        static bool Shaped(MeshKit k, string name)
        {
            int at = name.IndexOf(':'); if (at < 0) return false; int s = int.Parse(name.Substring(at + 1)); uint d = Deep[s], m = Main[s], w = Core[s]; string kind = name.Substring(0, at);
            if (kind.StartsWith("zap")) { Zap(k, kind[3] - '0', d, m, w); return true; }
            switch (kind)
            {
                case "flame": // 根もとが丸く、先のとがった炎
                    Leaf(k, 1, 0, T(d, 0), T(d, 215)); Leaf(k, .68f, .04f, T(m, 220), T(m, 235)); Leaf(k, .34f, .08f, T(w, 235), T(w, 255)); break;
                case "drop": Leaf(k, .8f, 0, T(m, 170), T(d, 235)); Leaf(k, .34f, .12f, T(w, 200), T(w, 255)); break;
                case "petal": Leaf(k, .9f, 0, T(d, 225), T(m, 255)); Leaf(k, .4f, .15f, T(m, 200), T(w, 255)); break;
                case "spike": // 氷柱（六角の柱）
                    for (int i = 0; i < 6; i++) { float a = i * Mathf.PI / 3, b = a + Mathf.PI / 3; Vector3 p = new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)) * .3f, q = new Vector3(Mathf.Sin(b), 0, Mathf.Cos(b)) * .3f, h = new Vector3(0, .62f, 0), tip = new Vector3(0, 1, 0); uint c = i % 3 == 0 ? w : i % 3 == 1 ? m : d; k.Quad(p, p * .8f + h, q * .8f + h, q, T(d, 210), T(c, 235), T(c, 235), T(d, 210)).Quad(p * .8f + h, tip, tip, q * .8f + h, T(c, 235), T(w, 255), T(w, 255), T(c, 235)); } break;
                case "crown": // まわりへはね上がる水の王冠
                    for (int i = 0; i < 28; i++) { float a = i * Mathf.PI / 14, b = (i + 1) * Mathf.PI / 14, ha = i % 2 == 0 ? 1 : .5f, hb = i % 2 == 0 ? .5f : 1; Vector3 p = new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)), q = new Vector3(Mathf.Sin(b), 0, Mathf.Cos(b)), u = Vector3.up; k.Quad(p * .8f, p * .92f + u * ha * .5f, q * .92f + u * hb * .5f, q * .8f, T(d, 130), T(m, 190), T(m, 190), T(d, 130)).Quad(p * .92f + u * ha * .5f, p * 1.08f + u * ha, q * 1.08f + u * hb, q * .92f + u * hb * .5f, T(m, 190), T(w, 235), T(w, 235), T(m, 190)); } break;
                case "gust": // 風の刃。地面と平らな三日月が2枚
                    Blade(k, 0, d, m, w); Blade(k, Mathf.PI, d, m, w); break;
                case "edge": Blade(k, 0, d, m, w); break;
                case "cross": // 十字の光
                    Quad4(k, .16f, 1, T(w, 255), T(m, 0)); Quad4(k, 1, .16f, T(w, 255), T(m, 0)); break;
                case "dark": // 明るい場所でも色が見えるよう、下に敷く濃い光
                    for (int i = 0; i < 20; i++) { float a = i * Mathf.PI / 10, b = (i + 1) * Mathf.PI / 10; Vector3 p = new Vector3(Mathf.Sin(a), Mathf.Cos(a), 0), q = new Vector3(Mathf.Sin(b), Mathf.Cos(b), 0); k.Quad(p * 0, p * .5f, q * .5f, q * 0, T(m, 200), T(d, 130), T(d, 130), T(m, 200)).Quad(p * .5f, p, q, q * .5f, T(d, 130), T(d, 0), T(d, 0), T(d, 130)); } break;
                case "circle": Circle(k, d, m, w); break;
            }
            return true;
        }
        static void Quad4(MeshKit k, float x, float y, Color32 mid, Color32 end)
        {
            Vector3 o = Vector3.zero; Vector3[] p = { new Vector3(0, y, 0), new Vector3(x, 0, 0), new Vector3(0, -y, 0), new Vector3(-x, 0, 0) }; for (int i = 0; i < 4; i++) k.Quad(o, p[i], p[(i + 1) % 4], o, mid, end, end, mid);
        }
        /// <summary>下がふくらみ、上がとがった葉の形。高さ1、足もとが0。</summary>
        static void Leaf(MeshKit k, float s, float y, Color32 low, Color32 high)
        {
            const int n = 8; for (int i = 0; i < n; i++)
            {
                float a = i / (float)n, b = (i + 1f) / n, wa = Mathf.Sin(Mathf.Pow(a, .55f) * Mathf.PI) * .36f * s, wb = Mathf.Sin(Mathf.Pow(b, .55f) * Mathf.PI) * .36f * s; var ca = Mix(low, high, Mathf.Min(1, a * 2)); var cb = Mix(low, high, Mathf.Min(1, b * 2));
                k.Quad(new Vector3(-wa, y + a * s, 0), new Vector3(-wb, y + b * s, 0), new Vector3(wb, y + b * s, 0), new Vector3(wa, y + a * s, 0), ca, cb, cb, ca);
            }
        }
        static void Blade(MeshKit k, float turn, uint d, uint m, uint w)
        {
            const int n = 18; for (int i = 0; i < n; i++)
            {
                float t0 = i / (float)n, t1 = (i + 1f) / n, a = turn + t0 * 2.5f, b = turn + t1 * 2.5f, w0 = Mathf.Sin(t0 * Mathf.PI) * .3f, w1 = Mathf.Sin(t1 * Mathf.PI) * .3f; Vector3 p = new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)), q = new Vector3(Mathf.Sin(b), 0, Mathf.Cos(b));
                k.Quad(p * (1 - w0), p * (1 - w0 * .4f), q * (1 - w1 * .4f), q * (1 - w1), T(d, 0), T(m, 200), T(m, 200), T(d, 0)).Quad(p * (1 - w0 * .4f), p, q, q * (1 - w1 * .4f), T(m, 200), T(w, 255), T(w, 255), T(m, 200));
            }
        }
        /// <summary>いなずま。足もとが0、先が1。濃い色のふちの中に、主な色と白い芯。</summary>
        static void Zap(MeshKit k, int no, uint d, uint m, uint w)
        {
            var r = new System.Random(no * 977 + 13); const int n = 9; var x = new float[n + 1]; for (int i = 1; i < n; i++) x[i] = ((float)r.NextDouble() - .5f) * (i % 2 == 0 ? 1.1f : .7f) + (i % 2 == 0 ? .16f : -.16f);
            for (int i = 0; i < n; i++) Bolt(k, x[i], i / (float)n, x[i + 1], (i + 1f) / n, 1, 1, d, m, w);
            for (int b = 0; b < 3; b++) { int i = 2 + b * 2 + r.Next(2); float s = b % 2 == 0 ? 1 : -1, px = x[i], py = i / (float)n; for (int j = 0; j < 3; j++) { float qx = px + s * (.28f + (float)r.NextDouble() * .4f) * (j == 1 ? .35f : 1), qy = py - .035f - (float)r.NextDouble() * .06f; Bolt(k, px, py, qx, qy, .6f - j * .18f, .42f - j * .18f, d, m, w); px = qx; py = qy; } }
        }
        static void Bolt(MeshKit k, float x0, float y0, float x1, float y1, float s0, float s1, uint d, uint m, uint w)
        {
            // 横むきの枝は、上下に太さをつける
            bool flat = Mathf.Abs(y1 - y0) < .1f && s0 < .9f; Vector3 a = new Vector3(x0, y0, 0), b = new Vector3(x1, y1, 0), u = flat ? new Vector3(0, .1f, 0) : new Vector3(1, 0, 0); float[] e = { -.34f, -.13f, -.045f, .045f, .13f, .34f }; Color32[] c = { T(d, 0), T(d, 200), T(w, 255), T(w, 255), T(d, 200), T(d, 0) };
            c[1] = c[4] = Mix(T(d, 225), T(m, 225), .5f); for (int i = 0; i < 5; i++) k.Quad(a + u * e[i] * s0, b + u * e[i] * s1, b + u * e[i + 1] * s1, a + u * e[i + 1] * s0, c[i], c[i], c[i + 1], c[i + 1]);
        }
        /// <summary>地面に出る魔法陣。二重の輪、六つの角の星、まわりの目もり。</summary>
        static void Circle(MeshKit k, uint d, uint m, uint w)
        {
            k.Sector(0, .9f, 360, T(d, 30), T(d, 120), 40).Sector(.9f, 1, 360, T(m, 240), T(w, 255), 48).Sector(.66f, .7f, 360, T(w, 235), T(w, 235), 40).Sector(.24f, .28f, 360, T(w, 235), T(w, 235), 24);
            for (int i = 0; i < 6; i++) { float a = i * Mathf.PI / 3, b = a + Mathf.PI * 2 / 3; Stroke(k, On(a, .68f), On(b, .68f), .022f, T(w, 235)); }
            for (int i = 0; i < 18; i++) { float a = i * Mathf.PI / 9; Stroke(k, On(a, i % 3 == 0 ? .7f : .76f), On(a + (i % 2 == 0 ? .07f : -.07f), .86f), .02f, T(m, 255)); }
        }
        static Vector3 On(float a, float r) { return new Vector3(Mathf.Sin(a) * r, .01f, Mathf.Cos(a) * r); }
        static void Stroke(MeshKit k, Vector3 a, Vector3 b, float w, Color32 c) { var v = (b - a).normalized; var s = new Vector3(v.z, 0, -v.x) * w; k.Quad(a - s, b - s, b + s, a + s, c, c, c, c); }

        // ---- 1つずつ出す ----
        static float R(float a, float b) { return Random.Range(a, b); }
        P Put(string kind, Style s, Vector3 at, Vector3 from, Vector3 to, float life, float wait = 0) { var p = Spawn(kind + ":" + (int)s, at, from, to, Color.white, life, false); if (p == null) return null; p.wait = wait; if (wait > 0) p.go.SetActive(false); return p; }
        /// <summary>天から落ちるいなずま。ちらちらと形が変わる。</summary>
        public void Thunder(Vector3 at, Style s, float h, float w, float wait = 0, float life = .34f)
        {
            var p = Put("zap" + Random.Range(0, 4), s, at, new Vector3(w * 1.25f, h, 1), new Vector3(w * .8f, h, 1), life, wait); if (p == null) return; p.billboard = true; p.zap = (int)s; p.roll = R(-9, 9);
            p = Put("dark", s, at + Vector3.up * .3f, One(w * .5f), One(w * 1.5f), life, wait); if (p != null) p.billboard = true; p = Spawn("spark", at + Vector3.up * .3f, One(w * .7f), One(w * 1.5f), Color.white, life * .7f, true); if (p != null) { p.billboard = true; p.wait = wait; if (wait > 0) p.go.SetActive(false); }
        }
        /// <summary>地面をはう、または体のまわりを走る放電。</summary>
        public void Arc(Vector3 at, float deg, Style s, float len, float w, float wait = 0, float life = .26f, bool face = false)
        {
            var p = Put("zap" + Random.Range(0, 4), s, at, new Vector3(w, len * .7f, 1), new Vector3(w, len, 1), life, wait); if (p == null) return; p.zap = (int)s; if (face) { p.billboard = true; p.roll = deg; } else p.t.localRotation = Quaternion.Euler(90, deg, 0);
        }
        void Flame(Vector3 at, float size, float up, float life, float wait = 0) { var p = Put("flame", Style.Flame, at, new Vector3(size * .7f, size * .6f, 1), new Vector3(size * .35f, size * 1.25f, 1), life, wait); if (p != null) { p.billboard = true; p.roll = R(-16, 16); p.vel = new Vector3(R(-.4f, .4f), up, R(-.3f, .3f)); } }
        void Fling(string kind, Style s, Vector3 at, float size, float speed, float life, float fall = 11) { var p = Put(kind, s, at, One(size), One(size * .45f), life); if (p == null) return; float a = R(0, 6.28f); p.billboard = true; p.roll = R(0, 360); p.spin = R(-420, 420); p.vel = new Vector3(Mathf.Sin(a), R(.7f, 1.6f), Mathf.Cos(a)) * speed; p.gravity = fall; }
        void Spike(Vector3 at, float yaw, float lean, float size, float life, float wait = 0) { var p = Put("spike", Style.Ice, new Vector3(at.x, 0, at.z), new Vector3(size * .7f, size * .1f, size * .7f), new Vector3(size * .8f, size, size * .8f), life, wait); if (p != null) { p.snap = true; p.t.localRotation = Quaternion.Euler(0, yaw, 0) * Quaternion.Euler(lean, 0, 0); } }
        void Gust(Vector3 at, Style s, float r, float spin, float life, float up = 0, float wait = 0) { var p = Put("gust", s, at, new Vector3(r * .6f, 1, r * .6f), new Vector3(r, 1, r), life, wait); if (p != null) { p.t.localRotation = Quaternion.Euler(0, R(0, 360), 0); p.spin = spin; p.vel = Vector3.up * up; } }
        void Ray(Vector3 at, float r, float h, float life, float wait = 0) { var c = MeshKit.Hex(Main[3]); var p = Spawn("pillar", new Vector3(at.x, 0, at.z), new Vector3(r, h, r), new Vector3(r * .35f, h, r * .35f), c, life, true); if (p != null) { p.wait = wait; if (wait > 0) p.go.SetActive(false); } p = Spawn("pillar", new Vector3(at.x, 0, at.z), new Vector3(r * .5f, h, r * .5f), new Vector3(r * .15f, h, r * .15f), Color.white, life, true); if (p != null) { p.wait = wait; if (wait > 0) p.go.SetActive(false); } }
        void Star(Vector3 at, Style s, float size, float life, float wait = 0) { var p = Put("cross", s, at, One(size * .3f), One(size), life, wait); if (p != null) { p.billboard = true; p.spin = R(-90, 90); } }

        // ---- 攻撃・技に合わせて出す ----
        /// <summary>当たった所。power: 0=ふつう 1=会心・技</summary>
        public void Spatter(Vector3 at, Style s, int power)
        {
            int n = power > 0 ? 3 : 1; var q = Put("dark", s, at, One(.3f), One(power > 0 ? 1.15f : .7f), .22f); if (q != null) q.billboard = true;
            switch (s)
            {
                case Style.Flame: for (int i = 0; i < n + 1; i++) Flame(at + new Vector3(R(-.4f, .4f), R(-.4f, .1f), 0), R(.55f, .8f) + power * .3f, R(1, 2.4f), R(.26f, .42f)); break;
                case Style.Water: for (int i = 0; i < n + 2; i++) Fling("drop", s, at, R(.3f, .45f) + power * .1f, R(2.6f, 4), .42f); break;
                case Style.Ice: for (int i = 0; i < n + 2; i++) Fling("spike", s, at, R(.35f, .55f), R(2.6f, 4.2f), .42f); break;
                case Style.Wind: Gust(at, s, .8f + power * .5f, 900, .26f); if (power > 0) Gust(at + Vector3.up * .3f, s, .9f, -900, .3f); break;
                case Style.Petal: for (int i = 0; i < n + 2; i++) Fling("petal", s, at, R(.28f, .42f), R(1.8f, 3.2f), .6f, 5); break;
                case Style.Holy: Star(at, s, 1.1f + power * .8f, .24f); if (power > 0) Arc(at, R(0, 360), s, 1.6f, .7f, 0, .2f, true); break;
                default: { float a = R(0, 360); for (int i = 0; i < n; i++) Arc(at, a + i * 360f / n + R(-25, 25), s, 1.3f + power * .7f, .65f, 0, .2f + i * .03f, true); break; }
            }
        }
        /// <summary>剣などの軌道にのせる。</summary>
        public void Trail(Vector3 at, float angle, float range, Style s, int combo, bool wide)
        {
            float half = wide ? 2.6f : 1.2f; int n = s == Style.Wind ? 2 : 4; bool back = combo % 2 == 1;
            var g = Put("edge", s, at + new Vector3(0, .75f, 0), new Vector3(range * .7f, 1, range * .7f), new Vector3(range * 1.15f, 1, range * 1.15f), .3f); if (g != null) { g.t.localRotation = Quaternion.Euler(0, angle * Mathf.Rad2Deg - 72, 0); g.spin = back ? -260 : 260; } if (s == Style.Wind) return;
            for (int i = 0; i < n; i++)
            {
                float t = (i + .5f) / n, a = angle + Mathf.Lerp(-half, half, back ? 1 - t : t); var p = at + new Vector3(Mathf.Sin(a) * range * .85f, .75f, Mathf.Cos(a) * range * .85f); float w = t * .1f;
                if (s == Style.Flame) Flame(p - Vector3.up * .4f, R(.6f, .95f), 1.1f, .34f, w); else if (s == Style.Holy) Star(p, s, .8f, .24f, w); else if (s == Style.Violet) { if (i < 3) Arc(p, a * Mathf.Rad2Deg + (back ? -90 : 90) + R(-20, 20), s, range * .7f, .75f, w, .22f); } else Fling(s == Style.Ice ? "spike" : s == Style.Petal ? "petal" : "drop", s, p, .34f, 1.8f, .36f, 8);
            }
        }
        /// <summary>まっすぐな攻撃（槍・風の帯・矢の技）にのせる。</summary>
        public void Lance(Vector3 at, float angle, float len, float width, Style s, bool heavy)
        {
            var dir = new Vector3(Mathf.Sin(angle), 0, Mathf.Cos(angle)); var side = new Vector3(dir.z, 0, -dir.x); float deg = angle * Mathf.Rad2Deg; int n = heavy ? Mathf.Clamp((int)len, 4, 8) : 2;
            if (s == Style.Violet || s == Style.Holy && heavy) for (int i = 0; i < (heavy ? 3 : 1); i++) Arc(at + side * (heavy ? (i - 1) * width * .3f : 0) + Vector3.up * (.4f + i * .2f), deg + R(-3, 3), s, len, heavy ? 1.7f : .9f, i * .06f, heavy ? .4f : .2f);
            for (int i = 0; i < n; i++)
            {
                float t = (i + .7f) / n, wait = heavy ? t * .22f : 0; var p = at + dir * (len * t) + side * (R(-.35f, .35f) * width);
                switch (s)
                {
                    case Style.Flame: Flame(p, heavy ? R(2.1f, 3.2f) : .7f, 1, heavy ? .6f : .28f, wait); if (heavy) Flame(p + side * R(-.5f, .5f) * width, R(1.3f, 2), 1.6f, .5f, wait + .06f); break;
                    case Style.Water: if (heavy) Crown(p, s, width * .5f, 1.5f, .45f, wait); else Fling("drop", s, p + Vector3.up * .7f, .36f, 2.4f, .36f); break;
                    case Style.Ice: if (heavy) { Spike(p, R(0, 360), R(0, 18), R(1.5f, 2.4f), .75f, wait); Spike(p + side * R(-.5f, .5f) * width, R(0, 360), R(10, 30), R(.8f, 1.3f), .7f, wait + .04f); } else Fling("spike", s, p + Vector3.up * .7f, .4f, 2.4f, .36f); break;
                    case Style.Wind: Gust(p + Vector3.up * R(.3f, 1), s, heavy ? width * .75f : .6f, 1000, heavy ? .45f : .24f, .6f, wait); break;
                    case Style.Petal: Fling("petal", s, p + Vector3.up * .6f, .42f, 2.4f, .8f, 4); if (heavy) { Fling("petal", s, p + Vector3.up, .36f, 3, .9f, 3); Gust(p + Vector3.up * .6f, s, width * .6f, 900, .4f, .4f, wait); } break;
                    case Style.Holy: if (heavy) { if (i % 2 == 0) Ray(p, .55f, 5, .4f, wait); } Star(p + Vector3.up * .8f, s, heavy ? 1.7f : .8f, .3f, wait); break;
                    default: if (heavy && i % 2 == 1) Thunder(p, s, R(4, 6), 1.5f, wait, .3f); break;
                }
            }
        }
        void Crown(Vector3 at, Style s, float r, float h, float life, float wait = 0) { var p = Put("crown", s, new Vector3(at.x, .03f, at.z), new Vector3(r * .4f, h * .3f, r * .4f), new Vector3(r, h, r), life, wait); if (p != null) p.t.localRotation = Quaternion.Euler(0, R(0, 360), 0); }
        /// <summary>まるい範囲・扇の範囲いっぱいに出す。</summary>
        public void Storm(Vector3 at, float angle, Area a, Style s, bool heavy)
        {
            if (a.shape == Shape.Line) { Lance(at, angle, a.range, a.width, s, heavy); return; }
            bool cone = a.shape == Shape.Cone; float half = cone ? a.width * Mathf.Deg2Rad / 2 : Mathf.PI, r = a.range; int n = heavy ? Mathf.Clamp((int)(r * 2.2f), 6, 11) : 4; var mid = cone ? at + new Vector3(Mathf.Sin(angle), 0, Mathf.Cos(angle)) * r * .55f : at;
            if (s == Style.Water) { Crown(mid, s, cone ? r * .5f : r, heavy ? 2.4f : 1.2f, .5f); if (heavy) Crown(mid, s, cone ? r * .3f : r * .55f, 3.2f, .55f, .1f); }
            if (s == Style.Wind || s == Style.Petal) for (int i = 0; i < (heavy ? 5 : 2); i++) Gust(mid + Vector3.up * (.2f + i * .5f), s, (cone ? r * .55f : r) * (.55f + i * .13f), i % 2 == 0 ? 900 : 700, .42f + i * .05f, 1, i * .04f);
            if (s == Style.Violet) for (int i = 0; i < (heavy ? 6 : 3); i++) { float q = cone ? angle + Mathf.Lerp(-half, half, (i + .5f) / (heavy ? 6 : 3)) : i * 6.283f / (heavy ? 6 : 3) + R(-.2f, .2f); Arc(at + Vector3.up * .25f, q * Mathf.Rad2Deg, s, r, heavy ? 1.7f : 1, i % 2 * .08f, heavy ? .42f : .25f); }
            for (int i = 0; i < n; i++)
            {
                float q = cone ? angle + Mathf.Lerp(-half, half, (i + R(.2f, .8f)) / n) * .92f : (i + R(0, .6f)) * 6.283f / n, d = r * (i % 2 == 0 ? R(.6f, .95f) : R(.2f, .6f)), wait = heavy ? d / r * .16f : 0; var p = at + new Vector3(Mathf.Sin(q) * d, 0, Mathf.Cos(q) * d);
                switch (s)
                {
                    case Style.Flame: Flame(p, heavy ? R(2, 3.3f) : R(.8f, 1.1f), 1.2f, heavy ? R(.5f, .75f) : .34f, wait); if (heavy) Flame(p + Vector3.up * .4f, R(.7f, 1.1f), 3, .6f, wait + .08f); break;
                    case Style.Water: for (int j = 0; j < (heavy ? 2 : 1); j++) Fling("drop", s, p + Vector3.up * .3f, R(.4f, .6f), R(3.4f, 5.4f), .6f); break;
                    case Style.Ice: Spike(p, q * Mathf.Rad2Deg, R(8, 30), heavy ? R(1.5f, 2.7f) : R(.8f, 1.1f), heavy ? .85f : .5f, wait); break;
                    case Style.Petal: Fling("petal", s, p + Vector3.up * .5f, R(.34f, .5f), R(2, 4), 1, 3.5f); break;
                    case Style.Holy: if (heavy && i % 2 == 0) Ray(p, .7f, 6, .45f, wait); Star(p + Vector3.up * R(.4f, 1.3f), s, heavy ? R(1.3f, 2.1f) : .9f, .34f, wait); break;
                    case Style.Violet: if (heavy && i % 2 == 0) Thunder(p, s, R(5, 7), 1.5f, R(0, .22f), .32f); break;
                }
            }
            if (s == Style.Holy && heavy && !cone) Thunder(at, s, 8, 1.9f, 0, .4f);
        }
        /// <summary>技の出だし。足もとの魔法陣と、集まってくる力。</summary>
        public void Cast(Vector3 at, Style s, float r)
        {
            var p = Put("circle", s, new Vector3(at.x, .07f, at.z), new Vector3(r * .3f, 1, r * .3f), new Vector3(r, 1, r), .8f); if (p != null) { p.snap = true; p.spin = 90; }
            for (int i = 0; i < 3; i++) switch (s)
                {
                    case Style.Flame: Flame(at + new Vector3(R(-.7f, .7f), 0, R(-.5f, .5f)), R(1, 1.5f), 1.8f, .5f, i * .07f); break;
                    case Style.Violet: case Style.Holy: Arc(at + Vector3.up * .9f, i * 120 + R(-30, 30), s, R(1.6f, 2.3f), .95f, i * .06f, .3f, true); break;
                    case Style.Ice: Spike(at + new Vector3(Mathf.Sin(i * 2.1f), 0, Mathf.Cos(i * 2.1f)) * 1.1f, i * 120, 24, R(.8f, 1.2f), .55f, i * .05f); break;
                    case Style.Water: Fling("drop", s, at + Vector3.up * .5f, .42f, 3.4f, .5f); if (i == 0) Crown(at, s, 1.1f, 1.3f, .45f); break;
                    default: Gust(at + Vector3.up * (.2f + i * .5f), s, 1.1f + i * .15f, 900, .5f, 1, i * .05f); break;
                }
        }
        /// <summary>力をためている間、体のまわりに少しずつ出す。</summary>
        public void Aura(Vector3 at, Style s)
        {
            var p = at + new Vector3(R(-.6f, .6f), R(.1f, 1.1f), R(-.3f, .3f)); if (s == Style.Flame) Flame(p - Vector3.up * .2f, R(.4f, .7f), 1.8f, .32f); else if (s == Style.Violet || s == Style.Holy) Arc(p, R(0, 360), s, R(.8f, 1.3f), .55f, 0, .14f, true); else if (s == Style.Wind || s == Style.Petal) Gust(p, s, .9f, 900, .24f, 1); else Fling(s == Style.Ice ? "spike" : "drop", s, p, .26f, 1.6f, .4f, 6);
        }
        /// <summary>飛んでいる弾のうしろに残す。</summary>
        public void Wake(Vector3 at, Style s, float size)
        {
            if (s == Style.Flame) Flame(at - Vector3.up * .25f, size * .8f, .7f, .26f); else if (s == Style.Violet) Arc(at, R(0, 360), s, size * 1.1f, .5f, 0, .16f, true); else if (s == Style.Holy) Star(at, s, size * .8f, .22f); else if (s == Style.Wind) Gust(at, s, size * .55f, 900, .2f); else { var p = Put(s == Style.Ice ? "spike" : s == Style.Petal ? "petal" : "drop", s, at, One(size * .45f), One(size * .15f), .3f); if (p != null) { p.billboard = true; p.roll = R(0, 360); p.vel = new Vector3(R(-.6f, .6f), R(0, 1), R(-.6f, .6f)); p.gravity = 4; } }
        }
    }
}
