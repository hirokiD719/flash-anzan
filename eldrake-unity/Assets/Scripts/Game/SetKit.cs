using System;
using System.Collections.Generic;
using UnityEngine;

namespace Eldrake.Game
{
    /// <summary>舞台の小物集（Tools/Characters/scene.py が作る set0〜5）。小物を名前で取り出して並べ、1つの大きなメッシュにまとめる。</summary>
    public class SetKit
    {
        class Part { public readonly List<int> v = new List<int>(), tri = new List<int>(); public Vector3 at; public Vector2 uv0, uv1; }
        readonly CharModel m; readonly Dictionary<string, Part> parts = new Dictionary<string, Part>(); readonly Transform root; readonly List<Mesh> made;
        List<Vector3> v = new List<Vector3>(), n = new List<Vector3>(); List<Vector4> t = new List<Vector4>(); List<Vector2> uv = new List<Vector2>(); List<Color32> c = new List<Color32>(); List<int> tri = new List<int>();

        /// <param name="made">作ったメッシュを足していく一覧（片づける時に使う）。</param>
        public SetKit(int theme, Transform root, List<Mesh> made)
        {
            m = CharModel.Load("set" + theme); this.root = root; this.made = made; var local = new int[m.rv.Count]; var all = new Part[m.names.Length];
            for (int i = 0; i < all.Length; i++) parts[m.names[i]] = all[i] = new Part { at = m.at[i], uv0 = Vector2.one * 9, uv1 = Vector2.one * -9 };
            for (int i = 0; i < local.Length; i++) { var p = all[m.rw[i].boneIndex0]; local[i] = p.v.Count; p.v.Add(i); var u = m.ruv[i]; p.uv0 = Vector2.Min(p.uv0, u); p.uv1 = Vector2.Max(p.uv1, u); }
            for (int i = 0; i < m.rtri.Count; i++) all[m.rw[m.rtri[i]].boneIndex0].tri.Add(local[m.rtri[i]]);
        }

        /// <summary>小物を1つ置く。bend を渡すと、置いたあとの形を曲げられる。</summary>
        public SetKit Add(string name, Vector3 at, float yaw = 0, float size = 1, Func<Vector3, Vector3> bend = null) { return Add(name, at, Quaternion.Euler(0, yaw, 0), Vector3.one * size, bend); }
        public SetKit Add(string name, Vector3 at, Quaternion rot, Vector3 size, Func<Vector3, Vector3> bend = null)
        {
            var p = parts[name]; if (v.Count + p.v.Count > 64000) Flush(name); int b = v.Count;
            foreach (int i in p.v)
            {
                var q = m.rv[i] - p.at; q = at + rot * new Vector3(q.x * size.x, q.y * size.y, q.z * size.z); v.Add(bend == null ? q : bend(q)); n.Add(rot * m.rn[i]); var o = m.rt[i]; var d = rot * new Vector3(o.x, o.y, o.z); t.Add(new Vector4(d.x, d.y, d.z, o.w)); uv.Add(m.ruv[i]); c.Add(m.rc[i]);
            }
            foreach (int i in p.tri) tri.Add(b + i); return this;
        }
        /// <summary>床に、大きな濃淡のむらをつける（0〜1）。同じ絵のくり返しに見えないように。</summary>
        static float Patch(Vector3 p) { float a = Mathf.Sin(p.x * .61f + p.z * .27f) + Mathf.Sin(p.z * .73f - p.x * .35f + 2) + Mathf.Sin((p.x + p.z) * 1.37f + 1) * .6f; return Mathf.Clamp01(.42f + a * .26f); }
        /// <summary>床の絵を張った四角。a から時計回り（上から見て）。uv は絵の中の 0〜1。</summary>
        public void Quad(string name, Vector3 a, Vector3 b, Vector3 d, Vector3 e, Vector2 ua, Vector2 ub, Vector2 ud, Vector2 ue, Vector3 normal)
        {
            var p = parts[name]; if (v.Count > 64000) Flush(name); int s = v.Count; v.Add(a); v.Add(b); v.Add(d); v.Add(e); foreach (var u in new[] { ua, ub, ud, ue }) uv.Add(new Vector2(Mathf.Lerp(p.uv0.x, p.uv1.x, u.x), Mathf.Lerp(p.uv0.y, p.uv1.y, u.y)));
            for (int i = 0; i < 4; i++) { n.Add(normal); t.Add(new Vector4(normal.x, normal.y, normal.z, 0)); c.Add(new Color32((byte)(normal.y > .9f ? 255 - 105 * Patch(v[s + i]) : 255), 0, 0, 255)); }
            tri.Add(s); tri.Add(s + 1); tri.Add(s + 2); tri.Add(s); tri.Add(s + 2); tri.Add(s + 3);
        }
        /// <summary>ここまでに置いた物を、1つのメッシュにして舞台へ出す。</summary>
        public Transform Flush(string name, Transform parent = null, bool shadow = true)
        {
            if (v.Count == 0) return null; var w = new BoneWeight[v.Count]; for (int i = 0; i < w.Length; i++) w[i] = new BoneWeight { weight0 = 1 };
            var mesh = new Mesh { name = name }; mesh.SetVertices(v); mesh.SetNormals(n); mesh.SetTangents(t); mesh.SetUVs(0, uv); mesh.SetColors(c); mesh.boneWeights = w; mesh.bindposes = new[] { Matrix4x4.Translate(Vector3.zero) }; mesh.SetTriangles(tri, 0); mesh.RecalculateBounds(); made.Add(mesh);
            var lo = v[0]; var hi = v[0]; foreach (var q in v) { lo = Vector3.Min(lo, q); hi = Vector3.Max(hi, q); }
            var go = new GameObject(name); go.transform.SetParent(parent ?? root, false); var r = go.AddComponent<SkinnedMeshRenderer>(); r.sharedMesh = mesh; r.bones = new[] { go.transform }; r.rootBone = go.transform; r.sharedMaterial = m.mat; r.localBounds = new Bounds((lo + hi) / 2, hi - lo + Vector3.one * .5f);
            r.shadowCastingMode = shadow ? UnityEngine.Rendering.ShadowCastingMode.On : UnityEngine.Rendering.ShadowCastingMode.Off; r.receiveShadows = true;
            v = new List<Vector3>(); n = new List<Vector3>(); t = new List<Vector4>(); uv = new List<Vector2>(); c = new List<Color32>(); tri = new List<int>(); return go.transform;
        }
    }
}
