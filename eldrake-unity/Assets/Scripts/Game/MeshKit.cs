using System.Collections.Generic;
using UnityEngine;

namespace Eldrake.Game
{
    /// <summary>色つきの形を足していって、1つのメッシュにまとめる道具。外部の3Dモデルは使わない。</summary>
    public class MeshKit
    {
        readonly List<Vector3> pos = new List<Vector3>(), nor = new List<Vector3>();
        readonly List<Vector4> tan = new List<Vector4>();
        readonly List<Color32> col = new List<Color32>();
        readonly List<int> tri = new List<int>();
        /// <summary>false の間に足した形には、輪郭線を付けない（顔の小さな部品など）。</summary>
        public bool Line = true;
        public MeshKit NoLine() { Line = false; return this; }
        public MeshKit WithLine() { Line = true; return this; }
        public int VertexCount { get { return pos.Count; } }

        public static Color32 Hex(uint c, byte a = 255) { return new Color32((byte)(c >> 16), (byte)(c >> 8), (byte)c, a); }
        /// <summary>影の影響を受けずに光る色。</summary>
        public static Color32 Glow(uint c) { return Hex(c, 0); }
        public static uint Shade(uint c, float k)
        {
            uint r = (uint)Mathf.Clamp((c >> 16 & 255) * k, 0, 255), g = (uint)Mathf.Clamp((c >> 8 & 255) * k, 0, 255), b = (uint)Mathf.Clamp((c & 255) * k, 0, 255);
            return r << 16 | g << 8 | b;
        }

        int Add(Vector3 p, Vector3 n, Vector3 outline, Color32 c)
        {
            pos.Add(p); nor.Add(n.normalized); var o = Line ? outline.normalized : Vector3.zero; tan.Add(new Vector4(o.x, o.y, o.z, 1)); col.Add(c); return pos.Count - 1;
        }
        void Tri(int a, int b, int c) { tri.Add(a); tri.Add(b); tri.Add(c); }

        // ---- 基本の形 ----
        public MeshKit Ball(Vector3 center, Vector3 r, Color32 c, Vector3 euler = default(Vector3), int seg = 14, int rings = 9, float from = 0, float to = 1)
        {
            var q = Quaternion.Euler(euler); int start = pos.Count;
            for (int y = 0; y <= rings; y++)
            {
                float a = Mathf.PI * Mathf.Lerp(from, to, y / (float)rings), sy = Mathf.Sin(a), cy = Mathf.Cos(a);
                for (int x = 0; x <= seg; x++)
                {
                    float b = 2 * Mathf.PI * x / seg; var d = new Vector3(Mathf.Sin(b) * sy, cy, Mathf.Cos(b) * sy);
                    var n = q * new Vector3(d.x / r.x, d.y / r.y, d.z / r.z); Add(center + q * new Vector3(d.x * r.x, d.y * r.y, d.z * r.z), n, n, c);
                }
            }
            for (int y = 0; y < rings; y++)
                for (int x = 0; x < seg; x++)
                {
                    int i = start + y * (seg + 1) + x, j = i + seg + 1;
                    Tri(i, j, i + 1); Tri(i + 1, j, j + 1);
                }
            return this;
        }
        public MeshKit Ball(Vector3 center, float r, Color32 c) { return Ball(center, new Vector3(r, r, r), c); }

        /// <summary>2点をつなぐ、太さの変わる柱。flat で平たくできる（剣の刃など）。</summary>
        public MeshKit Tube(Vector3 a, Vector3 b, float ra, float rb, Color32 c, int sides = 10, float flat = 1, bool hard = false, float roll = 0)
        {
            var axis = b - a; if (axis.sqrMagnitude < 1e-8f) return this;
            var q = Quaternion.FromToRotation(Vector3.up, axis.normalized) * Quaternion.Euler(0, roll, 0); float len = axis.magnitude, slope = (ra - rb) / len;
            for (int i = 0; i < sides; i++)
            {
                float t0 = 2 * Mathf.PI * i / sides, t1 = 2 * Mathf.PI * (i + 1) / sides, tm = (t0 + t1) / 2;
                Vector3 d0 = new Vector3(Mathf.Sin(t0), 0, Mathf.Cos(t0) * flat), d1 = new Vector3(Mathf.Sin(t1), 0, Mathf.Cos(t1) * flat);
                Vector3 n0 = new Vector3(Mathf.Sin(t0) * flat, slope, Mathf.Cos(t0)), n1 = new Vector3(Mathf.Sin(t1) * flat, slope, Mathf.Cos(t1)), nm = new Vector3(Mathf.Sin(tm) * flat, slope, Mathf.Cos(tm));
                Vector3 up = new Vector3(0, .6f, 0);
                int i0 = Add(a + q * (d0 * ra), q * (hard ? nm : n0), q * (d0.normalized - up), c), i1 = Add(a + q * (d1 * ra), q * (hard ? nm : n1), q * (d1.normalized - up), c);
                int j0 = Add(b + q * (d0 * rb), q * (hard ? nm : n0), q * (d0.normalized + up), c), j1 = Add(b + q * (d1 * rb), q * (hard ? nm : n1), q * (d1.normalized + up), c);
                Tri(i0, i1, j0); Tri(j0, i1, j1);
                if (rb > .001f)
                {
                    int k0 = Add(b, q * Vector3.up, q * Vector3.up, c), k1 = Add(b + q * (d0 * rb), q * Vector3.up, q * (d0.normalized + up), c), k2 = Add(b + q * (d1 * rb), q * Vector3.up, q * (d1.normalized + up), c); Tri(k0, k1, k2);
                }
                if (ra > .001f)
                {
                    int k0 = Add(a, q * Vector3.down, q * Vector3.down, c), k1 = Add(a + q * (d0 * ra), q * Vector3.down, q * (d0.normalized - up), c), k2 = Add(a + q * (d1 * ra), q * Vector3.down, q * (d1.normalized - up), c); Tri(k0, k2, k1);
                }
            }
            return this;
        }

        /// <summary>箱。top で上の面を細くできる。</summary>
        public MeshKit Box(Vector3 center, Vector3 size, Color32 c, Vector3 euler = default(Vector3), float top = 1)
        {
            var q = Quaternion.Euler(euler); var h = size / 2; var p = new Vector3[8];
            for (int i = 0; i < 8; i++)
            {
                float k = (i & 2) != 0 ? top : 1;
                p[i] = new Vector3((i & 1) != 0 ? h.x * k : -h.x * k, (i & 2) != 0 ? h.y : -h.y, (i & 4) != 0 ? h.z * k : -h.z * k);
            }
            Face(center, q, c, p[4], p[5], p[7], p[6]); Face(center, q, c, p[1], p[0], p[2], p[3]);
            Face(center, q, c, p[5], p[1], p[3], p[7]); Face(center, q, c, p[0], p[4], p[6], p[2]);
            Face(center, q, c, p[6], p[7], p[3], p[2]); Face(center, q, c, p[0], p[1], p[5], p[4]);
            return this;
        }
        void Face(Vector3 center, Quaternion q, Color32 col, Vector3 a, Vector3 b, Vector3 c, Vector3 d)
        {
            var n = q * Vector3.Cross(b - a, d - a).normalized;
            int i = Add(center + q * a, n, q * a, col), j = Add(center + q * b, n, q * b, col), k = Add(center + q * c, n, q * c, col), l = Add(center + q * d, n, q * d, col);
            Tri(i, j, k); Tri(i, k, l);
        }

        /// <summary>両面の薄い板。凸の多角形を、最初の点からの三角形に分ける（翼・マント・旗）。</summary>
        public MeshKit Plate(Color32 c, params Vector3[] pts)
        {
            var n = Vector3.Cross(pts[1] - pts[0], pts[2] - pts[0]).normalized;
            for (int side = 0; side < 2; side++)
            {
                var m = side == 0 ? n : -n; int s = pos.Count; var mid = Vector3.zero; foreach (var p in pts) mid += p / pts.Length;
                foreach (var p in pts) Add(p + m * .012f, m, (p - mid).normalized + m * .5f, c);
                for (int i = 1; i < pts.Length - 1; i++) if (side == 0) Tri(s, s + i, s + i + 1); else Tri(s, s + i + 1, s + i);
            }
            return this;
        }

        /// <summary>上向きの四角（床のタイル）。</summary>
        public MeshKit Tile(float x0, float z0, float x1, float z1, float y, Color32 c)
        {
            int s = pos.Count; foreach (var p in new[] { new Vector3(x0, y, z0), new Vector3(x0, y, z1), new Vector3(x1, y, z1), new Vector3(x1, y, z0) }) Add(p, Vector3.up, Vector3.up, c);
            Tri(s, s + 1, s + 2); Tri(s, s + 2, s + 3); return this;
        }

        // ---- 地面のエフェクト用（XZ平面, 半径1） ----
        /// <summary>扇やドーナツ。内側と外側の色（透明度）をなめらかにつなぐ。</summary>
        public MeshKit Sector(float r0, float r1, float degrees, Color32 inner, Color32 outer, int seg = 40, float y = 0)
        {
            int s = pos.Count; float half = degrees * Mathf.Deg2Rad / 2;
            for (int i = 0; i <= seg; i++)
            {
                float a = Mathf.Lerp(-half, half, i / (float)seg); var d = new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)); var up = new Vector3(0, y, 0);
                Add(d * r0 + up, Vector3.up, Vector3.up, inner); Add(d * r1 + up, Vector3.up, Vector3.up, outer);
            }
            for (int i = 0; i < seg; i++) { int k = s + i * 2; Tri(k, k + 1, k + 2); Tri(k + 2, k + 1, k + 3); }
            return this;
        }
        /// <summary>頂点ごとに色を指定する四角（XY平面。ビルボードや光の柱に使う）。</summary>
        public MeshKit Quad(Vector3 a, Vector3 b, Vector3 c, Vector3 d, Color32 ca, Color32 cb, Color32 cc, Color32 cd)
        {
            var n = Vector3.Cross(b - a, d - a).normalized; int i = Add(a, n, n, ca); Add(b, n, n, cb); Add(c, n, n, cc); Add(d, n, n, cd); Tri(i, i + 1, i + 2); Tri(i, i + 2, i + 3); return this;
        }

        public Mesh Build(string name)
        {
            var m = new Mesh { name = name };
            if (pos.Count > 65000) m.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;
            m.SetVertices(pos); m.SetNormals(nor); m.SetTangents(tan); m.SetColors(col); m.SetTriangles(tri, 0); m.RecalculateBounds();
            return m;
        }
    }

    public static class Mats
    {
        static Material toon, stage, add, alpha;
        static Material Make(string shader)
        {
            var s = Resources.Load<Shader>("Shaders/" + shader); if (s == null) Debug.LogError("シェーダーが見つかりません: " + shader);
            return new Material(s);
        }
        public static Material Toon { get { if (toon == null) toon = Make("EldrakeToon"); return toon; } }
        public static Material Stage { get { if (stage == null) stage = Make("EldrakeStage"); return stage; } }
        public static Material Add { get { if (add == null) { add = Make("EldrakeFx"); add.SetFloat("_Dst", 1); add.renderQueue = 3100; } return add; } }
        public static Material Alpha { get { if (alpha == null) { alpha = Make("EldrakeFx"); alpha.SetFloat("_Dst", 10); alpha.renderQueue = 3000; } return alpha; } }

        public static MeshRenderer Attach(Transform parent, string name, Mesh mesh, Material mat, bool shadow = true)
        {
            var go = new GameObject(name); go.transform.SetParent(parent, false);
            go.AddComponent<MeshFilter>().sharedMesh = mesh; var r = go.AddComponent<MeshRenderer>(); r.sharedMaterial = mat;
            r.shadowCastingMode = shadow ? UnityEngine.Rendering.ShadowCastingMode.On : UnityEngine.Rendering.ShadowCastingMode.Off; r.receiveShadows = shadow;
            return r;
        }
    }
}
