using System.Collections.Generic;
using Eldrake.Core;
using UnityEngine;

namespace Eldrake.Game
{
    /// <summary>使い回しのエフェクト。形は最初に1度だけ作り、色と大きさを変えて出す。</summary>
    public partial class Fx
    {
        class P
        {
            public GameObject go; public Transform t; public MeshFilter mf; public MeshRenderer mr; public bool used, billboard; public float life, max, gravity, spin, fadeIn, wait; public int zap; public bool snap; public Vector3 vel, from, to; public Color color; public float roll;
        }
        readonly List<P> pool = new List<P>(); readonly Transform root; readonly Camera cam; MaterialPropertyBlock block = new MaterialPropertyBlock();
        static readonly Dictionary<string, Mesh> meshes = new Dictionary<string, Mesh>();
        const int Max = 340;

        public Fx(Camera cam) { this.cam = cam; root = new GameObject("Fx").transform; }
        static Color32 W(byte a) { return new Color32(255, 255, 255, a); }

        public static Mesh Get(string name)
        {
            Mesh m; if (meshes.TryGetValue(name, out m) && m != null) return m;
            var k = new MeshKit(); var up = Vector3.up;
            if (!Shaped(k, name)) switch (name)
            {
                case "glow": Disc(k, 0, .3f, 255, 120); Disc(k, .3f, 1, 120, 0); break;
                case "spark": k.Quad(new Vector3(-.16f, 0, 0), new Vector3(0, 1, 0), new Vector3(.16f, 0, 0), new Vector3(0, -1, 0), W(255), W(0), W(255), W(0)).Quad(new Vector3(-1, 0, 0), new Vector3(0, .16f, 0), new Vector3(1, 0, 0), new Vector3(0, -.16f, 0), W(0), W(255), W(0), W(255)); break;
                case "shard": k.Quad(new Vector3(-.3f, 0, 0), new Vector3(0, .7f, 0), new Vector3(.3f, 0, 0), new Vector3(0, -.7f, 0), W(255), W(255), W(255), W(255)); break;
                case "ring": k.Sector(.72f, .9f, 360, W(0), W(255), 40).Sector(.9f, 1, 360, W(255), W(0), 40); break;
                case "disc": k.Sector(0, 1, 360, W(150), W(90), 40); break;
                case "slash": Slash(k, 170); break;
                case "slashWide": Slash(k, 330); break;
                case "beam": k.Quad(new Vector3(-.5f, 0, 0), new Vector3(-.5f, 0, 1), new Vector3(0, 0, 1), new Vector3(0, 0, 0), W(0), W(0), W(255), W(255)).Quad(new Vector3(0, 0, 0), new Vector3(0, 0, 1), new Vector3(.5f, 0, 1), new Vector3(.5f, 0, 0), W(255), W(255), W(0), W(0)); break;
                case "pillar": for (int i = 0; i < 24; i++) { float a = i * Mathf.PI / 12, b = (i + 1) * Mathf.PI / 12; Vector3 p = new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)), q = new Vector3(Mathf.Sin(b), 0, Mathf.Cos(b)); k.Quad(p, p + up, q + up, q, W(170), W(0), W(0), W(170)); } break;
                case "arrow": k.Quad(new Vector3(-.5f, 0, -.2f), new Vector3(0, 0, .5f), new Vector3(0, 0, .15f), new Vector3(-.5f, 0, -.55f), W(255), W(255), W(255), W(255)).Quad(new Vector3(0, 0, .15f), new Vector3(0, 0, .5f), new Vector3(.5f, 0, -.2f), new Vector3(.5f, 0, -.55f), W(255), W(255), W(255), W(255)); break;
                case "bolt": k.Tube(new Vector3(0, 0, -.9f), new Vector3(0, 0, .25f), .01f, .11f, W(110), 8).Tube(new Vector3(0, 0, .25f), new Vector3(0, 0, .5f), .11f, .01f, W(170), 8); break;
                case "orb": k.Ball(Vector3.zero, .5f, W(230)); break;
                case "shadow": k.Sector(0, .6f, 360, W(120), W(100), 24).Sector(.6f, 1, 360, W(100), W(0), 24); break;
            }
            m = k.Build("fx_" + name); meshes[name] = m; return m;
        }
        static void Disc(MeshKit k, float r0, float r1, byte a0, byte a1)
        {
            for (int i = 0; i < 20; i++) { float a = i * Mathf.PI / 10, b = (i + 1) * Mathf.PI / 10; Vector3 p = new Vector3(Mathf.Sin(a), Mathf.Cos(a), 0), q = new Vector3(Mathf.Sin(b), Mathf.Cos(b), 0); k.Quad(p * r0, p * r1, q * r1, q * r0, W(a0), W(a1), W(a1), W(a0)); }
        }
        static void Slash(MeshKit k, float deg)
        {
            const int n = 30; float half = deg * Mathf.Deg2Rad / 2;
            for (int i = 0; i < n; i++)
            {
                float t0 = i / (float)n, t1 = (i + 1f) / n, a = Mathf.Lerp(-half, half, t0), b = Mathf.Lerp(-half, half, t1), w0 = Mathf.Sin(t0 * Mathf.PI) * .42f, w1 = Mathf.Sin(t1 * Mathf.PI) * .42f; byte c0 = (byte)(255 * t0), c1 = (byte)(255 * t1);
                Vector3 p = new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)), q = new Vector3(Mathf.Sin(b), 0, Mathf.Cos(b)); k.Quad(p * (1 - w0), p, q, q * (1 - w1), W(0), W(c0), W(c1), W(0));
            }
        }

        P Spawn(string mesh, Vector3 pos, Vector3 from, Vector3 to, Color color, float life, bool add)
        {
            P p = null; foreach (var x in pool) if (!x.used) { p = x; break; }
            if (p == null)
            {
                if (pool.Count >= Max) return null;
                p = new P { go = new GameObject("fx") }; p.t = p.go.transform; p.t.SetParent(root, false); p.mf = p.go.AddComponent<MeshFilter>(); p.mr = p.go.AddComponent<MeshRenderer>(); p.mr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; p.mr.receiveShadows = false; pool.Add(p);
            }
            p.used = true; p.go.SetActive(true); p.mf.sharedMesh = Get(mesh); p.mr.sharedMaterial = add ? Mats.Add : Mats.Alpha; p.t.localPosition = pos; p.t.localRotation = Quaternion.identity; p.from = from; p.to = to; p.color = color; p.life = p.max = life; p.vel = Vector3.zero; p.gravity = 0; p.spin = 0; p.billboard = false; p.fadeIn = 0; p.roll = 0; p.wait = 0; p.zap = -1; p.snap = false; Apply(p); return p;
        }
        void Apply(P p)
        {
            float t = 1 - p.life / p.max; if (p.snap) t = Mathf.Min(1, t * 5); float e = 1 - (1 - t) * (1 - t); if (p.snap) t = 1 - p.life / p.max; p.t.localScale = Vector3.LerpUnclamped(p.from, p.to, e);
            if (p.billboard) p.t.rotation = cam.transform.rotation * Quaternion.Euler(0, 0, p.roll);
            var c = p.color; c.a *= t < p.fadeIn ? t / p.fadeIn : 1 - Mathf.Clamp01((t - .45f) / .55f); block.SetColor("_Color", c); p.mr.SetPropertyBlock(block);
        }
        public void Tick(float dt)
        {
            foreach (var p in pool)
            {
                if (!p.used) continue;
                if (p.wait > 0) { if ((p.wait -= dt) > 0) continue; p.go.SetActive(true); } p.life -= dt; if (p.life <= 0) { p.used = false; p.go.SetActive(false); continue; }
                if (p.zap >= 0 && Random.value < dt * 16) { p.mf.sharedMesh = Get("zap" + Random.Range(0, 4) + ":" + p.zap); p.from.x = -p.from.x; p.to.x = -p.to.x; } p.vel.y -= p.gravity * dt; p.t.localPosition += p.vel * dt; p.roll += p.spin * dt; if (!p.billboard && p.spin != 0) p.t.Rotate(0, p.spin * dt, 0); Apply(p);
            }
        }
        public void Clear() { foreach (var p in pool) { p.used = false; p.go.SetActive(false); } }
        public void Destroy() { if (root != null) Object.Destroy(root.gameObject); }

        // ---- 部品 ----
        static Vector3 One(float s) { return new Vector3(s, s, s); }
        public void Glow(Vector3 at, Color c, float from, float to, float life)
        {
            // 大きな光は、下の半分が地面にもぐって切れる。見た目の大きさを変えずに、カメラの方へ寄せる
            var f = cam.transform.rotation * Vector3.forward; float push = f.y < -.2f ? (to * Mathf.Sqrt(1 - f.y * f.y) - at.y) / -f.y : 0; if (push > 0) { float d = (at - cam.transform.position).magnitude; push = Mathf.Min(push, d * .5f); at -= f * push; float k = (d - push) / d; from *= k; to *= k; c.a *= .75f; }
            var p = Spawn("glow", at, One(from), One(to), c, life, true); if (p != null) p.billboard = true;
        }
        /// <summary>地割れ。まわりへ走るひびと、はね上がる岩。</summary>
        public void Crack(Vector3 at, Color c, float len, float life)
        {
            float turn = Random.Range(0, 60f); for (int i = 0; i < 8; i++)
            {
                float l = len * Random.Range(.75f, 1), w = Random.Range(.5f, .8f); var q = Quaternion.Euler(0, turn + i * 45 + Random.Range(-10, 10f), 0); var a = new Vector3(at.x, .05f, at.z);
                var p = Spawn("shard", a + q * new Vector3(0, 0, l * .5f), new Vector3(w, l * .2f, 1), new Vector3(w, l * .72f, 1), MeshKit.Hex(0x4a2208), life, false); if (p != null) p.t.localRotation = q * Quaternion.Euler(90, 0, 0);
                p = Spawn("shard", a + q * new Vector3(0, .02f, l * .5f), new Vector3(w * .5f, l * .15f, 1), new Vector3(w * .45f, l * .62f, 1), c, life * .85f, true); if (p != null) p.t.localRotation = q * Quaternion.Euler(90, 0, 0);
                p = Spawn("shard", a + q * new Vector3(0, .3f, l * .45f), One(.5f), One(.3f), MeshKit.Hex(0x6b4326), life * .9f, false); if (p != null) { p.billboard = true; p.roll = Random.Range(0, 360f); p.spin = Random.Range(-300, 300f); p.vel = q * new Vector3(0, Random.Range(4, 6.5f), 1.2f); p.gravity = 14; }
            }
        }
        /// <summary>影の斬撃。明るい草の上でも、濃い色のまま見える。</summary>
        public void Shade(Vector3 at, Color c, float range, float life)
        {
            at -= cam.transform.rotation * Vector3.forward * 2.6f; float a = Random.Range(0, 360f); for (int i = 0; i < 2; i++) // 敵の体にもぐらないよう、手前に出す
            {
                var q = cam.transform.rotation * Quaternion.Euler(0, 0, a + i * 90); var p = Spawn("spark", at, new Vector3(range * .3f, range * 1.4f, 1), new Vector3(range, range * .9f, 1), MeshKit.Hex(0x3a0a78), life, false); if (p != null) p.t.localRotation = q;
                p = Spawn("spark", at, new Vector3(range * .2f, range * .9f, 1), new Vector3(range * .7f, range * .5f, 1), c, life * .8f, true); if (p != null) p.t.localRotation = q;
            }
        }
        public void Ring(Vector3 at, Color c, float from, float to, float life) { Spawn("ring", new Vector3(at.x, .06f, at.z), new Vector3(from, 1, from), new Vector3(to, 1, to), c, life, true); }
        public void Pillar(Vector3 at, Color c, float r, float h, float life) { Spawn("pillar", new Vector3(at.x, 0, at.z), new Vector3(r, h * .3f, r), new Vector3(r * .75f, h, r * .75f), c, life, true); }
        public void Sparks(Vector3 at, Color c, int n, float speed, float size, string mesh = "shard")
        {
            for (int i = 0; i < n; i++)
            {
                var p = Spawn(mesh, at, One(size), One(size * .2f), c, Random.Range(.28f, .6f), true); if (p == null) return;
                p.billboard = true; p.roll = Random.Range(0, 360f); p.spin = Random.Range(-400f, 400f); float a = Random.Range(0, 6.28f); p.vel = new Vector3(Mathf.Sin(a), Random.Range(.3f, 1.3f), Mathf.Cos(a)) * speed * Random.Range(.5f, 1.1f); p.gravity = 9;
            }
        }
        public void Rise(Vector3 at, Color c, int n, float r)
        {
            for (int i = 0; i < n; i++) { float a = Random.Range(0, 6.28f), d = Random.Range(.2f, 1f) * r; var p = Spawn("spark", at + new Vector3(Mathf.Sin(a) * d, Random.Range(0, .8f), Mathf.Cos(a) * d), One(.26f), One(.06f), c, Random.Range(.5f, 1.0f), true); if (p == null) return; p.billboard = true; p.vel = new Vector3(0, Random.Range(1.2f, 2.6f), 0); }
        }
        public void Slash(Vector3 at, float angle, float range, Color c, int combo, bool wide)
        {
            var p = Spawn(wide ? "slashWide" : "slash", at + new Vector3(0, .8f, 0), new Vector3(range * .72f, 1, range * .72f), new Vector3(range, 1, range), c, .26f, true); if (p == null) return;
            p.t.localRotation = Quaternion.Euler(combo % 2 == 0 ? 14 : -8, angle * Mathf.Rad2Deg, combo % 2 == 0 ? 24 : -20); if (combo % 2 == 1) { p.from.x *= -1; p.to.x *= -1; }
        }
        public void Beam(Vector3 at, float angle, float len, float width, Color c, float life, float y = .7f) { var p = Spawn("beam", at + new Vector3(0, y, 0), new Vector3(width, 1, len * .4f), new Vector3(width * .5f, 1, len), c, life, true); if (p != null) p.t.localRotation = Quaternion.Euler(0, angle * Mathf.Rad2Deg, 0); }

        public void Hit(Vector3 at, Color c, bool big)
        {
            Glow(at, c, .3f, big ? 1.7f : .95f, big ? .3f : .2f); var p = Spawn("spark", at, One(big ? .7f : .4f), One(big ? 1.9f : 1.05f), Color.white, .16f, true); if (p != null) { p.billboard = true; p.roll = Random.Range(0, 90f); }
            Sparks(at, c, big ? 8 : 3, big ? 6 : 4, big ? .17f : .11f);
        }
        /// <summary>範囲の形に合わせた爆発。</summary>
        public void Burst(Vector3 at, float angle, Area a, Color c, bool heavy)
        {
            var dir = new Vector3(Mathf.Sin(angle), 0, Mathf.Cos(angle)); int n = heavy ? 9 : 5;
            if (a.shape == Shape.Circle)
            {
                Ring(at, c, a.range * .3f, a.range * 1.05f, .45f); Pillar(at, c, a.range * .85f, 2.4f, .4f); Glow(at + Vector3.up * .5f, c, a.range * .4f, a.range * 1.3f, .32f);
                for (int i = 0; i < n; i++) { float t = i * 6.28f / n; Sparks(at + new Vector3(Mathf.Sin(t), .1f, Mathf.Cos(t)) * a.range * .7f, c, 2, 4.5f, .18f); }
            }
            else if (a.shape == Shape.Cone)
            {
                float half = a.width * Mathf.Deg2Rad / 2; for (int i = 0; i < n + 3; i++) { float t = angle + Mathf.Lerp(-half, half, Random.value) * .9f, d = a.range * Random.Range(.35f, .95f); var p = at + new Vector3(Mathf.Sin(t) * d, .5f, Mathf.Cos(t) * d); Glow(p, c, .4f, Random.Range(1f, 1.7f), Random.Range(.25f, .45f)); Sparks(p, c, 1, 4, .16f); }
                for (int i = -1; i <= 1; i++) Beam(at, angle + i * half * .6f, a.range, a.range * .28f, c, .28f, .4f);
            }
            else { Beam(at, angle, a.range, a.width * 1.3f, c, .38f, .4f); for (int i = 0; i < n; i++) { var p = at + dir * (a.range * (i + .5f) / n) + Vector3.up * .3f; Glow(p, c, .3f, 1.1f, .3f); Sparks(p, c, 1, 4, .16f); } }
        }
        public void Heal(Vector3 at) { Color c = MeshKit.Hex(0x8dffb0); Rise(at, c, 7, .6f); Ring(at, c, .3f, 1, .5f); }
        public void Death(Vector3 at, Color c, bool boss)
        {
            if (!boss) { Glow(at + Vector3.up * .6f, c, .4f, 1.9f, .4f); Sparks(at + Vector3.up * .6f, c, 12, 5, .2f); Rise(at, Color.white, 5, .5f); return; }
            Glow(at + Vector3.up, Color.white, 1, 8, .7f); Ring(at, c, 1, 9, .9f); Ring(at, Color.white, .5f, 6, .7f); Pillar(at, c, 2.4f, 9, 1.1f); Sparks(at + Vector3.up, c, 40, 10, .32f); Rise(at, Color.white, 24, 3);
        }
        public void Transform(Vector3 at, Color c) { Pillar(at, c, 1.8f, 9, .9f); Pillar(at, Color.white, .9f, 9, .7f); Ring(at, c, .5f, 6, .7f); Glow(at + Vector3.up, Color.white, 1, 5.5f, .5f); Sparks(at + Vector3.up, c, 26, 8, .28f); Rise(at, c, 16, 2); }
    }

    /// <summary>敵の攻撃予告の表示。うすい範囲の中を、濃い色が満たしたら攻撃が来る。</summary>
    public class TelegraphView
    {
        readonly GameObject go; readonly Transform fill; readonly MeshRenderer baseR, fillR; readonly Shape kind; static MaterialPropertyBlock block; static readonly Dictionary<int, Mesh> cones = new Dictionary<int, Mesh>(); static Mesh line;
        static Color32 W(byte a) { return new Color32(255, 255, 255, a); }
        static Mesh MeshOf(Shape k, float width)
        {
            if (k == Shape.Line)
            {
                if (line == null) line = new MeshKit().Quad(new Vector3(-.5f, 0, 0), new Vector3(-.5f, 0, 1), new Vector3(.5f, 0, 1), new Vector3(.5f, 0, 0), W(110), W(110), W(110), W(110)).Quad(new Vector3(-.5f, .004f, 0), new Vector3(-.5f, .004f, 1), new Vector3(-.46f, .004f, 1), new Vector3(-.46f, .004f, 0), W(255), W(255), W(255), W(255)).Quad(new Vector3(.46f, .004f, 0), new Vector3(.46f, .004f, 1), new Vector3(.5f, .004f, 1), new Vector3(.5f, .004f, 0), W(255), W(255), W(255), W(255)).Build("tele_line");
                return line;
            }
            int deg = k == Shape.Circle ? 360 : Mathf.RoundToInt(width); Mesh m; if (cones.TryGetValue(deg, out m) && m != null) return m;
            m = new MeshKit().Sector(0, .965f, deg, W(80), W(125), 48).Sector(.965f, 1, deg, W(255), W(255), 48).Build("tele_" + deg); cones[deg] = m; return m;
        }
        public TelegraphView(Telegraph t, Transform parent)
        {
            kind = t.Kind; go = new GameObject("Telegraph"); go.transform.SetParent(parent, false); go.transform.localPosition = new Vector3(t.pos.x, .035f, t.pos.y); go.transform.localRotation = Quaternion.Euler(0, t.angle * Mathf.Rad2Deg, 0);
            var mesh = MeshOf(kind, t.area.width); go.transform.localScale = kind == Shape.Line ? new Vector3(t.area.width, 1, t.Range) : new Vector3(t.Range, 1, t.Range);
            baseR = Mats.Attach(go.transform, "base", mesh, Mats.Alpha, false); fillR = Mats.Attach(go.transform, "fill", mesh, Mats.Alpha, false); fill = fillR.transform; fill.localPosition = new Vector3(0, .012f, 0); Tick(t);
        }
        public void Tick(Telegraph t)
        {
            if (block == null) block = new MaterialPropertyBlock();
            float p = Mathf.Clamp01(t.time / t.duration); block.SetColor("_Color", new Color(1, .22f, .16f, .62f)); baseR.SetPropertyBlock(block); block.SetColor("_Color", new Color(1, .42f + .3f * p, .12f, .55f + .3f * p)); fillR.SetPropertyBlock(block);
            fill.localScale = kind == Shape.Line ? new Vector3(1, 1, p) : new Vector3(p, 1, p);
        }
        public void Destroy() { Object.Destroy(go); }
    }
}
