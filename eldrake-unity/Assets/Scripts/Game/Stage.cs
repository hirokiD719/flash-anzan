using System;
using System.Collections.Generic;
using Eldrake.Core;
using UnityEngine;

namespace Eldrake.Game
{
    public class Theme
    {
        public uint floorA, floorB, edge, void_, light, shade, propA, propB, glow, sky; public int kind; // 0森 1坑道 2氷 3塔 4城 5天空 6港町 7船の墓場 8珊瑚の森 9音のない国 10夜便局 11クジラの海 12お菓子の町
        public static readonly Theme[] All =
        {
            new Theme { kind = 0, sky = 0x4c9dba, floorA = 0x8fcf6a, floorB = 0x84c462, edge = 0x7a5b40, void_ = 0x3f8f74, light = 0xfff4d8, shade = 0x7f8fc0, propA = 0x4fa24a, propB = 0x8a5e3c, glow = 0xfff08a },
            new Theme { kind = 1, sky = 0x220a13, floorA = 0xa67a5c, floorB = 0x9a6f54, edge = 0x4c3234, void_ = 0x3a1a1c, light = 0xffe0b8, shade = 0x8a6078, propA = 0x6d4c46, propB = 0x4f3638, glow = 0xff8a2a },
            new Theme { kind = 2, sky = 0x234a93, floorA = 0xdcebf8, floorB = 0xcbe0f3, edge = 0x7d9cc4, void_ = 0x2f5f98, light = 0xffffff, shade = 0x8fa6d8, propA = 0x9fdcf8, propB = 0xf4faff, glow = 0x9ff0ff },
            new Theme { kind = 3, sky = 0x3b7bba, floorA = 0xf3ead6, floorB = 0xe6dac0, edge = 0xb79a68, void_ = 0x86b8e6, light = 0xfff8e6, shade = 0xa8a0c8, propA = 0xfaf6ea, propB = 0xd8b45a, glow = 0xffe88a },
            new Theme { kind = 4, sky = 0x100a26, floorA = 0x716a86, floorB = 0x665f7b, edge = 0x35304a, void_ = 0x1c1730, light = 0xe4dcff, shade = 0x66588f, propA = 0x4a4462, propB = 0x35304a, glow = 0xc06aff },
            new Theme { kind = 5, sky = 0x221253, floorA = 0xb7a6d8, floorB = 0xab99cf, edge = 0x584a86, void_ = 0x3b2a6e, light = 0xffe9f4, shade = 0x7f6cb4, propA = 0xe8def8, propB = 0xf0bd4a, glow = 0xff9ad0 },
            new Theme { kind = 6, sky = 0x3a94d8, floorA = 0xe8d8b8, floorB = 0xdcc8a4, edge = 0x8a6a4c, void_ = 0x3a9cc0, light = 0xfff4dc, shade = 0x8a9ccc, propA = 0xd86a4a, propB = 0x8a5e3c, glow = 0xffe08a },
            new Theme { kind = 7, sky = 0x1a3040, floorA = 0x7a7468, floorB = 0x6c665c, edge = 0x3a3a40, void_ = 0x24485a, light = 0xd8f0f0, shade = 0x5a7a94, propA = 0x4a4440, propB = 0x35404a, glow = 0x7affe0 },
            new Theme { kind = 8, sky = 0x1a7ab0, floorA = 0xe8dcc0, floorB = 0xdccfae, edge = 0x7a8a94, void_ = 0x1f6f98, light = 0xe8fffa, shade = 0x6a98c8, propA = 0xff8a9a, propB = 0x4a7a90, glow = 0x9affe8 },
            new Theme { kind = 9, sky = 0x2a3a78, floorA = 0xe8ecf6, floorB = 0xdce2f0, edge = 0x8a94b8, void_ = 0x3a4a8a, light = 0xf4f4ff, shade = 0x8088c0, propA = 0xf4f0ff, propB = 0x9aa8d0, glow = 0xbfe8ff },
            new Theme { kind = 10, sky = 0x1a1034, floorA = 0x8a5a68, floorB = 0x7c4e60, edge = 0x4a2c40, void_ = 0x2c2050, light = 0xffecec, shade = 0x7a5a9c, propA = 0x7a4a58, propB = 0xe0b45c, glow = 0xd89aff },
            new Theme { kind = 11, sky = 0x0c1444, floorA = 0x7c8ec4, floorB = 0x7082ba, edge = 0x46568f, void_ = 0x18225e, light = 0xe8f4ff, shade = 0x5a6cc0, propA = 0xf4f0f4, propB = 0x55608c, glow = 0x8ae8ff },
            new Theme { kind = 12, sky = 0x6cbcec, floorA = 0xfcdcc0, floorB = 0xf8ccc8, edge = 0x8a5434, void_ = 0xf0a8c4, light = 0xfff8f0, shade = 0xc09ac8, propA = 0xff9cc0, propB = 0x9a6242, glow = 0xffb0d0 },
        };
    }

    /// <summary>床・縁かざり・門・宝箱を、部屋の配置から作る。</summary>
    public class Stage
    {
        public readonly Transform root; public readonly Theme theme;
        readonly List<Transform> gates = new List<Transform>(); readonly List<float> gateDrop = new List<float>();
        readonly Dictionary<int, Transform> lids = new Dictionary<int, Transform>(); readonly Dictionary<int, float> lidAngle = new Dictionary<int, float>();
        readonly SetKit kit; readonly List<Mesh> made = new List<Mesh>();
        static Vector3 V(float x, float y, float z) { return new Vector3(x, y, z); }
        static readonly Vector3 Up = new Vector3(0, 1, 0);
        static Color32 H(uint c) { return MeshKit.Hex(c); }

        public Stage(int themeIndex) { theme = Theme.All[themeIndex]; root = new GameObject("Stage").transform; kit = new SetKit(themeIndex, root, made); }

        public void Atmosphere(Camera cam, Light sun, float fogStart, float fogEnd)
        {
            cam.backgroundColor = H(theme.void_); sun.color = H(theme.light);
            Shader.SetGlobalColor("_EldrakeShade", H(theme.shade)); Shader.SetGlobalColor("_EldrakeFogColor", H(theme.void_)); Shader.SetGlobalVector("_EldrakeFog", new Vector4(fogStart, fogEnd, 0, 0));
        }

        static uint Hash(int x, int y) { unchecked { uint h = (uint)(x * 374761393 + y * 668265263); h = (h ^ (h >> 13)) * 1274126177; return h ^ (h >> 16); } }
        static float Rnd(int x, int y) { return (Hash(x, y) & 0xffff) / 65535f; }

        public void Build(Battle b)
        {
            var areas = new List<RectArea>(b.rooms); areas.AddRange(b.corridors);
            for (int i = 0; i < b.rooms.Count; i++) { Floor(b.rooms[i], "Room" + i); Edge(b.rooms[i], areas, "RoomEdge" + i, i * 77); }
            for (int i = 0; i < b.corridors.Count; i++) { var gap = Between(b.corridors[i], b.rooms[i], b.rooms[i + 1]); Floor(gap, "Corridor" + i, -.004f); Edge(gap, areas, "CorridorEdge" + i, 900 + i * 77); Gate(b.rooms[i], b.corridors[i], b.rooms[i + 1]); }
            foreach (var c in b.chests) Chest(c); Deep(b);
        }

        /// <summary>通路のうち、部屋と重なっていない部分。</summary>
        static RectArea Between(RectArea c, RectArea a, RectArea b)
        {
            if (a.Center.x == b.Center.x) { c.y0 = Mathf.Min(a.y1, b.y1); c.y1 = Mathf.Max(a.y0, b.y0); } else { c.x0 = Mathf.Min(a.x1, b.x1); c.x1 = Mathf.Max(a.x0, b.x0); }
            return c;
        }

        /// <summary>ホームなどで使う、丸い浮島。うしろに門と遠景がつく。</summary>
        /// <param name="gate">奥に立てる門の大きさ。0 なら立てない。</param>
        public void BuildIsland(float r, float gate = 1)
        {
            const float s = 1.6f; const int cut = 4; int n = Mathf.CeilToInt(r / s); Func<float, float, Vector3> rim = (x, z) => { float d = Mathf.Sqrt(x * x + z * z); return d > r ? V(x * r / d, 0, z * r / d) : V(x, 0, z); };
            for (int x = -n; x < n; x++) for (int z = -n; z < n; z++)
                {
                    string name = Tile(x, z);
                    for (int i = 0; i < cut; i++) for (int k = 0; k < cut; k++)
                        {
                            float u0 = i / (float)cut, u1 = (i + 1f) / cut, w0 = k / (float)cut, w1 = (k + 1f) / cut, x0 = (x + u0) * s, x1 = (x + u1) * s, z0 = (z + w0) * s, z1 = (z + w1) * s; float mx = Mathf.Min(Mathf.Abs(x0), Mathf.Abs(x1)), mz = Mathf.Min(Mathf.Abs(z0), Mathf.Abs(z1)); if (mx * mx + mz * mz >= r * r) continue;
                            kit.Quad(name, rim(x0, z0), rim(x0, z1), rim(x1, z1), rim(x1, z0), new Vector2(u0, w0), new Vector2(u0, w1), new Vector2(u1, w1), new Vector2(u1, w0), Up);
                        }
                }
            const int seg = 24; for (int i = 0; i < seg; i++)
            {
                float a0 = i * 2 * Mathf.PI / seg, a1 = (i + 1) * 2 * Mathf.PI / seg; Vector3 d0 = V(Mathf.Sin(a0), 0, Mathf.Cos(a0)), d1 = V(Mathf.Sin(a1), 0, Mathf.Cos(a1)); float[] y = { 0, -1.7f, -5 }, q = { 1, .93f, .2f };
                for (int k = 0; k < 2; k++) kit.Quad("wall", d0 * (r * q[k + 1]) + Up * y[k + 1], d1 * (r * q[k + 1]) + Up * y[k + 1], d1 * (r * q[k]) + Up * y[k], d0 * (r * q[k]) + Up * y[k], new Vector2(1, k == 0 ? 0 : 0), new Vector2(0, 0), new Vector2(0, k == 0 ? 1 : .5f), new Vector2(1, k == 0 ? 1 : .5f), (d0 + d1).normalized);
            }
            kit.Flush("Island");
            if (gate > 0) kit.Add("g", V(0, 0, r * .80f), 180, gate);
            // 奥は背の高い物、手前は低い物。中央は人物のためにあけておく
            for (int i = 0; i < 17; i++)
            {
                float a = (i + .5f) * 2 * Mathf.PI / 17, c = Mathf.Cos(a), h = Rnd(i, 31 + theme.kind); if (c < -.5f || (gate > 0 && c > .93f)) continue; string name = c > -.1f && i % 2 == 0 ? "a" + (i / 2 + theme.kind) % 3 : "b" + Hash(i, 5) % 3; float k = name[0] == 'a' ? (c > .3f ? 1.25f : .95f) : c < -.1f ? .7f : 1; kit.Add(name, V(Mathf.Sin(a) * r * .88f, 0, c * r * .88f), 180 + Mathf.Sin(a) * 40 + h * 50 - 25, k * (.92f + h * .2f));
            }
            for (int i = 0; i < 26; i++) { float a = i * 2.4f, d = r * (.30f + .62f * Rnd(i, 71)); if (Mathf.Abs(Mathf.Sin(a) * d) < 1.9f && Mathf.Cos(a) * d < 1.5f) continue; kit.Add("c" + Hash(i, 9) % 3, V(Mathf.Sin(a) * d, 0, Mathf.Cos(a) * d), Rnd(i, 3) * 360, .8f + Rnd(i, 4) * .5f); }
            kit.Flush("Props"); CharModel.Load("sky" + theme.kind).Place(root, false);
        }
        /// <summary>床の絵の選び方。模様入り（1と2）は、石の床では規則正しく、土の床ではまばらに置く。</summary>
        string Tile(int x, int z)
        {
            uint h = Hash(x + 91, z + 17); if (theme.kind >= 3) return "floor" + (theme.kind != 4 && x % 3 == 0 && z % 3 == 0 ? 1 : theme.kind == 3 && (x + z) % 2 == 0 && h % 5 == 0 ? 2 : h % 4 == 0 ? 3 : 0);
            return "floor" + (h % 10 < 4 ? 0 : h % 10 < 7 ? 2 : h % 10 < 9 ? 3 : 1);
        }

        void Floor(RectArea r, string name, float y = 0)
        {
            const float s = 1.6f; int nx = Mathf.Max(1, Mathf.RoundToInt((r.x1 - r.x0) / s)), nz = Mathf.Max(1, Mathf.RoundToInt((r.y1 - r.y0) / s)); float sx = (r.x1 - r.x0) / nx, sz = (r.y1 - r.y0) / nz; int ox = Mathf.RoundToInt(r.x0 / s), oz = Mathf.RoundToInt(r.y0 / s); Vector2 a = new Vector2(0, 0), b = new Vector2(0, 1), c = new Vector2(1, 1), d = new Vector2(1, 0);
            for (int x = 0; x < nx; x++) for (int z = 0; z < nz; z++) { float x0 = r.x0 + x * sx, z0 = r.y0 + z * sz; kit.Quad(Tile(ox + x, oz + z), V(x0, y, z0), V(x0, y, z0 + sz), V(x0 + sx, y, z0 + sz), V(x0 + sx, y, z0), a, b, c, d, Up); if (Hash(ox + x, oz + z + 40) % 9 == 0) kit.Add("c" + Hash(x + ox, z) % 3, V(x0 + sx * Rnd(x, z + 5), y, z0 + sz * Rnd(x + 3, z)), Rnd(x, z) * 360, .75f + .4f * Rnd(z, x)); }
            // 側面（手前と左右だけ見える）
            const float w = 3.2f; Vector3 p0 = V(r.x0, y, r.y0), p1 = V(r.x1, y, r.y0), p2 = V(r.x1, y, r.y1), p3 = V(r.x0, y, r.y1); Vector3[] from = { p0, p1, p3 }, to = { p1, p2, p0 };
            for (int k = 0; k < 3; k++) { var dir = to[k] - from[k]; int n = Mathf.Max(1, Mathf.RoundToInt(dir.magnitude / w)); var nor = V(dir.z, 0, -dir.x).normalized; for (int i = 0; i < n; i++) { Vector3 q0 = from[k] + dir * (i / (float)n), q1 = from[k] + dir * ((i + 1f) / n); kit.Quad("wall", q0 - Up * 3, q0, q1, q1 - Up * 3, a, b, c, d, nor); } }
            kit.Flush(name);
        }

        /// <summary>はるか下に見える景色。</summary>
        void Deep(Battle b)
        {
            float x0 = 999, x1 = -999, z0 = 999, z1 = -999; foreach (var r in b.rooms) { x0 = Mathf.Min(x0, r.x0); x1 = Mathf.Max(x1, r.x1); z0 = Mathf.Min(z0, r.y0); z1 = Mathf.Max(z1, r.y1); }
            const float s = 11, m = 22, y = -9; Vector2 a = new Vector2(0, 0), e = new Vector2(0, 1), c = new Vector2(1, 1), d = new Vector2(1, 0);
            for (float x = x0 - m; x < x1 + m; x += s) for (float z = z0 - m; z < z1 + m; z += s) kit.Quad("deep0", V(x, y, z), V(x, y, z + s), V(x + s, y, z + s), V(x + s, y, z), a, e, c, d, Up); kit.Flush("Deep", null, false);
        }

        static bool Inside(List<RectArea> areas, float x, float z, float m) { foreach (var a in areas) if (x > a.x0 - m && x < a.x1 + m && z > a.y0 - m && z < a.y1 + m) return true; return false; }

        void Edge(RectArea r, List<RectArea> areas, string label, int seed)
        {
            const float s = 2.1f; int nx = Mathf.CeilToInt((r.x1 - r.x0) / s), nz = Mathf.CeilToInt((r.y1 - r.y0) / s);
            for (int side = 0; side < 4; side++)
            {
                int n = side < 2 ? nx : nz;
                for (int i = 0; i <= n; i++)
                {
                    float t = i / (float)n, x, z, ox = 0, oz = 0, q = Rnd(seed + side * 100 + i, 7);
                    if (side == 0) { x = Mathf.Lerp(r.x0, r.x1, t); z = r.y1; oz = 1; } else if (side == 1) { x = Mathf.Lerp(r.x0, r.x1, t); z = r.y0; oz = -1; } else if (side == 2) { x = r.x0; z = Mathf.Lerp(r.y0, r.y1, t); ox = -1; } else { x = r.x1; z = Mathf.Lerp(r.y0, r.y1, t); ox = 1; }
                    if (side >= 2 && (i == 0 || i == n) || Inside(areas, x + ox * .4f, z + oz * .4f, -.05f)) continue;
                    // 手前側は視界をふさがないよう低くする
                    bool tall = side != 1 && i % 2 == 0; string name = tall ? "a" + (seed + i / 2 + side) % 3 : side == 1 && q < .45f ? "c" + Hash(i, seed) % 3 : "b" + Hash(i, seed) % 3; float size = side == 1 ? .72f : tall ? (side == 0 ? 1.15f : .85f) : 1;
                    kit.Add(name, V(x + ox * .15f, 0, z + oz * .15f), 180 + (side == 2 ? -60 : side == 3 ? 60 : 0) + q * 40 - 20, size * (.9f + q * .22f));
                }
                kit.Flush(label + side);
            }
        }

        void Gate(RectArea from, RectArea c, RectArea to)
        {
            bool vertical = to.Center.x == from.Center.x; float dir = vertical ? Mathf.Sign(to.Center.y - from.Center.y) : Mathf.Sign(to.Center.x - from.Center.x); float w = Battle.CorridorWidth;
            Vector3 at = vertical ? V(c.Center.x, 0, dir > 0 ? from.y1 : from.y0) : V(dir > 0 ? from.x1 : from.x0, 0, c.Center.y); var g = new GameObject("Gate").transform; g.SetParent(root, false); g.localPosition = at; g.localRotation = Quaternion.Euler(0, vertical ? 0 : 90, 0);
            int n = Mathf.RoundToInt(w); for (int i = 0; i < n; i++) kit.Add("gate", V(-w / 2 + (i + .5f) * w / n, 0, 0)); kit.Flush("bars", g); gates.Add(g); gateDrop.Add(0);
        }

        void Chest(Chest c)
        {
            var t = new GameObject("Chest").transform; t.SetParent(root, false); t.localPosition = V(c.pos.x, 0, c.pos.y); kit.Add("chest", Vector3.zero); kit.Flush("base", t);
            var lid = new GameObject("lid").transform; lid.SetParent(t, false); lid.localPosition = V(0, .55f, .35f); kit.Add("lid", Vector3.zero); kit.Flush("mesh", lid); lids[c.id] = lid; lidAngle[c.id] = 0;
        }

        public void Tick(Battle b, float dt)
        {
            for (int i = 0; i < gates.Count; i++) if (i < b.roomsOpen - 1 && gateDrop[i] < 1) { gateDrop[i] = Mathf.Min(1, gateDrop[i] + dt * 1.6f); var p = gates[i].localPosition; p.y = -2.2f * gateDrop[i]; gates[i].localPosition = p; if (gateDrop[i] >= 1) gates[i].gameObject.SetActive(false); }
            foreach (var c in b.chests) if (c.opened && lidAngle[c.id] < 1) { lidAngle[c.id] = Mathf.Min(1, lidAngle[c.id] + dt * 3); lids[c.id].localRotation = Quaternion.Euler(105 * lidAngle[c.id], 0, 0); }
        }
        public void Destroy() { if (root != null) UnityEngine.Object.Destroy(root.gameObject); foreach (var m in made) UnityEngine.Object.Destroy(m); made.Clear(); }
    }
}
