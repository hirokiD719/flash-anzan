using System.Collections.Generic;
using Eldrake.Core;
using UnityEngine;

namespace Eldrake.Game
{
    public class Theme
    {
        public uint floorA, floorB, edge, void_, light, shade, propA, propB, glow; public int kind; // 0森 1坑道 2氷 3塔 4城 5天空
        public static readonly Theme[] All =
        {
            new Theme { kind = 0, floorA = 0x8fcf6a, floorB = 0x84c462, edge = 0x7a5b40, void_ = 0x3f8f74, light = 0xfff4d8, shade = 0x7f8fc0, propA = 0x4fa24a, propB = 0x8a5e3c, glow = 0xfff08a },
            new Theme { kind = 1, floorA = 0xa67a5c, floorB = 0x9a6f54, edge = 0x4c3234, void_ = 0x3a1a1c, light = 0xffe0b8, shade = 0x8a6078, propA = 0x6d4c46, propB = 0x4f3638, glow = 0xff8a2a },
            new Theme { kind = 2, floorA = 0xdcebf8, floorB = 0xcbe0f3, edge = 0x7d9cc4, void_ = 0x2f5f98, light = 0xffffff, shade = 0x8fa6d8, propA = 0x9fdcf8, propB = 0xf4faff, glow = 0x9ff0ff },
            new Theme { kind = 3, floorA = 0xf3ead6, floorB = 0xe6dac0, edge = 0xb79a68, void_ = 0x86b8e6, light = 0xfff8e6, shade = 0xa8a0c8, propA = 0xfaf6ea, propB = 0xd8b45a, glow = 0xffe88a },
            new Theme { kind = 4, floorA = 0x716a86, floorB = 0x665f7b, edge = 0x35304a, void_ = 0x1c1730, light = 0xe4dcff, shade = 0x66588f, propA = 0x4a4462, propB = 0x35304a, glow = 0xc06aff },
            new Theme { kind = 5, floorA = 0xb7a6d8, floorB = 0xab99cf, edge = 0x584a86, void_ = 0x3b2a6e, light = 0xffe9f4, shade = 0x7f6cb4, propA = 0xe8def8, propB = 0xf0bd4a, glow = 0xff9ad0 },
        };
    }

    /// <summary>床・縁かざり・門・宝箱を、部屋の配置から作る。</summary>
    public class Stage
    {
        public readonly Transform root; public readonly Theme theme;
        readonly List<Transform> gates = new List<Transform>(); readonly List<float> gateDrop = new List<float>();
        readonly Dictionary<int, Transform> lids = new Dictionary<int, Transform>(); readonly Dictionary<int, float> lidAngle = new Dictionary<int, float>();
        static Mesh chestBase, chestLid;
        static Vector3 V(float x, float y, float z) { return new Vector3(x, y, z); }
        static Color32 H(uint c) { return MeshKit.Hex(c); }

        public Stage(int themeIndex) { theme = Theme.All[themeIndex]; root = new GameObject("Stage").transform; }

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
            foreach (var c in b.chests) Chest(c);
        }

        /// <summary>通路のうち、部屋と重なっていない部分。</summary>
        static RectArea Between(RectArea c, RectArea a, RectArea b)
        {
            if (a.Center.x == b.Center.x) { c.y0 = Mathf.Min(a.y1, b.y1); c.y1 = Mathf.Max(a.y0, b.y0); } else { c.x0 = Mathf.Min(a.x1, b.x1); c.x1 = Mathf.Max(a.x0, b.x0); }
            return c;
        }

        /// <summary>ホームなどで使う、丸い浮島。</summary>
        public void BuildIsland(float r)
        {
            var k = new MeshKit(); const int n = 40;
            for (int ring = 0; ring < 6; ring++)
                for (int i = 0; i < n; i++)
                {
                    float a0 = i * 2 * Mathf.PI / n, a1 = (i + 1) * 2 * Mathf.PI / n, r0 = r * ring / 6f, r1 = r * (ring + 1) / 6f; var c = H((i / 4 + ring) % 2 == 0 ? theme.floorA : theme.floorB); if (ring == 3) c = H(MeshKit.Shade(theme.floorA, 1.08f));
                    Vector3 d0 = V(Mathf.Sin(a0), 0, Mathf.Cos(a0)), d1 = V(Mathf.Sin(a1), 0, Mathf.Cos(a1)); k.Quad(d0 * r0, d0 * r1, d1 * r1, d1 * r0, c, c, c, c);
                }
            k.Tube(V(0, -.01f, 0), V(0, -.35f, 0), r * 1.0f, r * .97f, H(MeshKit.Shade(theme.edge, 1.15f)), 40).Tube(V(0, -.3f, 0), V(0, -4.5f, 0), r * .95f, r * .25f, H(theme.edge), 11, 1, true);
            for (int i = 0; i < 15; i++) { float a = i * 2 * Mathf.PI / 15 + .1f; if (Mathf.Cos(a) < -.35f) continue; Prop(k, V(Mathf.Sin(a) * r * .9f, 0, Mathf.Cos(a) * r * .9f), i * 31, Mathf.Cos(a) > .2f ? 1.15f : .6f, 1); }
            Mats.Attach(root, "Island", k.Build("Island"), Mats.Stage);
        }

        void Floor(RectArea r, string name, float y = 0)
        {
            var k = new MeshKit(); const float s = 1.5f; int nx = Mathf.Max(1, Mathf.RoundToInt((r.x1 - r.x0) / s)), nz = Mathf.Max(1, Mathf.RoundToInt((r.y1 - r.y0) / s));
            for (int x = 0; x < nx; x++)
                for (int z = 0; z < nz; z++)
                {
                    float x0 = Mathf.Lerp(r.x0, r.x1, x / (float)nx), x1 = Mathf.Lerp(r.x0, r.x1, (x + 1f) / nx), z0 = Mathf.Lerp(r.y0, r.y1, z / (float)nz), z1 = Mathf.Lerp(r.y0, r.y1, (z + 1f) / nz);
                    int hx = Mathf.FloorToInt(x0 * 3), hz = Mathf.FloorToInt(z0 * 3); uint c = (x + z) % 2 == 0 ? theme.floorA : theme.floorB; k.Tile(x0, z0, x1, z1, y, H(MeshKit.Shade(c, .96f + Rnd(hx, hz) * .07f)));
                    float q = Rnd(hx + 9, hz); var p = V(Mathf.Lerp(x0, x1, Rnd(hx, hz + 5)), y, Mathf.Lerp(z0, z1, Rnd(hx + 3, hz + 1)));
                    if (theme.kind == 0 && q < .32f) for (int g = -1; g <= 1; g++) k.Tube(p, p + V(g * .09f, .2f + .04f * g, .02f), .035f, .003f, H(MeshKit.Shade(theme.propA, 1.25f)), 4);
                    else if (theme.kind == 0 && q > .93f) k.Ball(p + V(0, .16f, 0), V(.09f, .05f, .09f), H(q > .965f ? 0xffffffu : 0xffb3c7u), default(Vector3), 7, 5).Ball(p + V(0, .19f, 0), V(.04f, .03f, .04f), H(0xffd24a), default(Vector3), 6, 4);
                    else if (theme.kind != 3 && theme.kind != 0 && q < .1f) k.Ball(p, V(.17f, .09f, .14f), H(MeshKit.Shade(theme.floorA, .82f)), V(0, q * 900, 0), 6, 4);
                    else if (theme.kind == 1 && q > .92f) k.Tile(p.x - .3f, p.z - .05f, p.x + .3f, p.z + .05f, y + .008f, MeshKit.Glow(theme.glow));
                    else if (theme.kind >= 3 && (x + z) % 4 == 0 && x % 2 == 0) k.Tile(x0 + .45f, z0 + .45f, x1 - .45f, z1 - .45f, y + .008f, H(MeshKit.Shade(theme.kind == 4 ? theme.floorB : theme.propB, theme.kind == 4 ? .82f : 1.05f)));
                }
            // 側面（崖）
            k.Box(V((r.x0 + r.x1) / 2, y - 1.27f, (r.y0 + r.y1) / 2), V(r.x1 - r.x0, 2.5f, r.y1 - r.y0), H(theme.edge));
            Mats.Attach(root, name, k.Build(name), Mats.Stage);
        }

        static bool Inside(List<RectArea> areas, float x, float z, float m) { foreach (var a in areas) if (x > a.x0 - m && x < a.x1 + m && z > a.y0 - m && z < a.y1 + m) return true; return false; }

        void Edge(RectArea r, List<RectArea> areas, string name, int seed)
        {
            var k = new MeshKit(); const float s = 1.55f; int nx = Mathf.CeilToInt((r.x1 - r.x0) / s), nz = Mathf.CeilToInt((r.y1 - r.y0) / s);
            for (int side = 0; side < 4; side++)
            {
                int n = side < 2 ? nx : nz;
                for (int i = 0; i <= n; i++)
                {
                    float t = i / (float)n, x, z, ox = 0, oz = 0;
                    if (side == 0) { x = Mathf.Lerp(r.x0, r.x1, t); z = r.y1; oz = 1; } else if (side == 1) { x = Mathf.Lerp(r.x0, r.x1, t); z = r.y0; oz = -1; } else if (side == 2) { x = r.x0; z = Mathf.Lerp(r.y0, r.y1, t); ox = -1; } else { x = r.x1; z = Mathf.Lerp(r.y0, r.y1, t); ox = 1; }
                    if (Inside(areas, x + ox * .4f, z + oz * .4f, -.05f)) continue;
                    // 手前側は視界をふさがないよう低くする
                    Prop(k, V(x + ox * .25f, 0, z + oz * .25f), seed + side * 100 + i, side == 1 ? .42f : side == 0 ? 1.15f : .8f, i % 2);
                }
            }
            if (k.VertexCount > 0) Mats.Attach(root, name, k.Build(name), Mats.Toon);
        }

        void Prop(MeshKit k, Vector3 p, int seed, float size, int parity)
        {
            float q = Rnd(seed, 7), j = .85f + Rnd(seed, 3) * .35f; var a = H(MeshKit.Shade(theme.propA, .92f + q * .16f)); var b = H(theme.propB); float s = size * j; bool low = size < .5f;
            switch (theme.kind)
            {
                case 0:
                    if (low || q < .3f) k.Ball(p + V(0, .3f * s, 0), V(.8f * s + .15f, .6f * s + .1f, .7f * s + .1f), a, default(Vector3), 9, 6);
                    else k.Tube(p + V(0, -.3f, 0), p + V(0, 1.1f * s, 0), .2f * s, .14f * s, b, 7).Ball(p + V(0, 1.65f * s, 0), V(.92f * s, .8f * s, .88f * s), a, default(Vector3), 10, 7).Ball(p + V(.12f * s, 2.3f * s, .05f), V(.62f * s, .55f * s, .6f * s), H(MeshKit.Shade(theme.propA, 1.14f)), default(Vector3), 9, 6);
                    break;
                case 1:
                    k.Tube(p + V(0, -.4f, 0), p + V(q * .4f - .2f, 1.7f * s, 0), .78f * s + .1f, .22f * s, a, 6, 1, true, q * 90); if (!low && q > .72f) k.Tube(p + V(.45f, 0, -.2f), p + V(.7f, .8f * s, -.35f), .16f, .01f, MeshKit.Glow(theme.glow), 5, 1, true); break;
                case 2:
                    if (q < .45f || low) k.Ball(p + V(0, .15f, 0), V(.85f * s + .2f, .5f * s + .12f, .7f * s + .15f), b, default(Vector3), 9, 6);
                    else for (int i = 0; i < 3; i++) k.Tube(p + V((i - 1) * .28f, -.2f, 0), p + V((i - 1) * .7f, (i == 1 ? 2.3f : 1.35f) * s, .1f), .3f * s, .02f, i == 1 ? a : H(MeshKit.Shade(theme.propA, 1.12f)), 6, 1, true, q * 60);
                    break;
                case 3:
                    if (parity == 0 && !low) k.Box(p + V(0, .1f, 0), V(.8f, .4f, .8f), b).Tube(p, p + V(0, 2.5f * s, 0), .3f, .26f, a, 12).Box(p + V(0, 2.5f * s, 0), V(.78f, .25f, .78f), b).Ball(p + V(0, 2.5f * s + .32f, 0), .2f, MeshKit.Glow(theme.glow));
                    else k.Box(p + V(0, .22f, 0), V(1.35f, .44f, .4f), a).Ball(p + V(0, .5f, 0), .14f, b);
                    break;
                case 4:
                    if (parity == 0 && !low) k.Box(p + V(0, 1.0f * s, 0), V(.85f, 2.3f * s, .85f), a, default(Vector3), .85f).Tube(p + V(0, 2.1f * s, 0), p + V(0, 2.9f * s, 0), .36f, .01f, MeshKit.Glow(theme.glow), 6, 1, true);
                    else { k.Box(p + V(0, .3f, 0), V(1.3f, .75f, .8f), H(theme.propB)); if (!low) k.Box(p + V(-.4f, .85f, 0), V(.4f, .4f, .75f), a).Box(p + V(.4f, .85f, 0), V(.4f, .4f, .75f), a); }
                    break;
                default:
                    if (parity == 0 && !low) k.Tube(p + V(0, .5f + q * .4f, 0), p + V(0, 1.6f * s + q, 0), .06f, .36f, a, 6, 1, true).Tube(p + V(0, 1.6f * s + q, 0), p + V(0, 2.3f * s + q, 0), .36f, .02f, a, 6, 1, true).Ball(p + V(0, .15f, 0), V(.34f, .1f, .34f), b, default(Vector3), 8, 5);
                    else k.Ball(p + V(0, -.05f, 0), V(1.0f, .32f, .75f), a, default(Vector3), 9, 6); break;
            }
        }

        void Gate(RectArea from, RectArea c, RectArea to)
        {
            bool vertical = to.Center.x == from.Center.x; float dir = vertical ? Mathf.Sign(to.Center.y - from.Center.y) : Mathf.Sign(to.Center.x - from.Center.x); float w = Battle.CorridorWidth;
            Vector3 at = vertical ? V(c.Center.x, 0, dir > 0 ? from.y1 : from.y0) : V(dir > 0 ? from.x1 : from.x0, 0, c.Center.y); var g = new GameObject("Gate").transform; g.SetParent(root, false); g.localPosition = at; g.localRotation = Quaternion.Euler(0, vertical ? 0 : 90, 0);
            var k = new MeshKit(); for (int i = 0; i < 7; i++) { float x = (i - 3) * w / 7.2f; k.Tube(V(x, -.2f, 0), V(x, 1.35f, 0), .11f, .1f, H(theme.edge), 6).Tube(V(x, 1.35f, 0), V(x, 1.65f, 0), .13f, .01f, MeshKit.Glow(theme.glow), 6); }
            k.Box(V(0, .4f, 0), V(w, .12f, .1f), H(theme.propB)).Box(V(0, 1.05f, 0), V(w, .12f, .1f), H(theme.propB)); Mats.Attach(g, "bars", k.Build("Gate"), Mats.Toon); gates.Add(g); gateDrop.Add(0);
        }

        void Chest(Chest c)
        {
            if (chestBase == null)
            {
                chestBase = new MeshKit().Box(V(0, .28f, 0), V(1.0f, .56f, .7f), H(0xb5483c)).Box(V(0, .5f, 0), V(1.05f, .1f, .75f), H(0xf0bd4a)).Box(V(-.42f, .28f, 0), V(.12f, .6f, .75f), H(0xf0bd4a)).Box(V(.42f, .28f, 0), V(.12f, .6f, .75f), H(0xf0bd4a)).Build("ChestBase");
                chestLid = new MeshKit().Box(V(0, .16f, -.35f), V(1.0f, .32f, .7f), H(0xc9574a), default(Vector3), .82f).Box(V(0, .1f, -.71f), V(.2f, .26f, .08f), H(0xf0bd4a)).Box(V(-.42f, .16f, -.35f), V(.12f, .35f, .74f), H(0xf0bd4a), default(Vector3), .82f).Box(V(.42f, .16f, -.35f), V(.12f, .35f, .74f), H(0xf0bd4a), default(Vector3), .82f).Build("ChestLid");
            }
            var t = new GameObject("Chest").transform; t.SetParent(root, false); t.localPosition = V(c.pos.x, 0, c.pos.y); Mats.Attach(t, "base", chestBase, Mats.Toon);
            var lid = new GameObject("lid").transform; lid.SetParent(t, false); lid.localPosition = V(0, .55f, .35f); Mats.Attach(lid, "mesh", chestLid, Mats.Toon); lids[c.id] = lid; lidAngle[c.id] = 0;
        }

        public void Tick(Battle b, float dt)
        {
            for (int i = 0; i < gates.Count; i++) if (i < b.roomsOpen - 1 && gateDrop[i] < 1) { gateDrop[i] = Mathf.Min(1, gateDrop[i] + dt * 1.6f); var p = gates[i].localPosition; p.y = -2.2f * gateDrop[i]; gates[i].localPosition = p; if (gateDrop[i] >= 1) gates[i].gameObject.SetActive(false); }
            foreach (var c in b.chests) if (c.opened && lidAngle[c.id] < 1) { lidAngle[c.id] = Mathf.Min(1, lidAngle[c.id] + dt * 3); lids[c.id].localRotation = Quaternion.Euler(105 * lidAngle[c.id], 0, 0); }
        }
        public void Destroy() { if (root != null) Object.Destroy(root.gameObject); }
    }
}
