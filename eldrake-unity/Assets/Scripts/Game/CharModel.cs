using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using UnityEngine;

namespace Eldrake.Game
{
    /// <summary>作り込んだ人物モデル。Tools/Characters で書き出した Resources/Characters/(id).bytes と .png を読む。</summary>
    public class CharModel
    {
        static readonly Dictionary<string, CharModel> cache = new Dictionary<string, CharModel>();
        internal string[] names; int[] parents; internal Vector3[] at; Mesh mesh; internal Material mat;
        // 舞台の小物集（set〜）は、SetKit が切り分けて使うので、元の数字を残しておく
        internal List<Vector3> rv, rn; internal List<Vector4> rt; internal List<Vector2> ruv; internal List<Color32> rc; internal BoneWeight[] rw; internal List<int> rtri;

        /// <param name="skin">絵だけを替える時の、絵の名前の末尾（例 "_2"）。形は id のものを使う。</param>
        public static CharModel Load(string id, string skin = "")
        {
            CharModel m; string key = id + skin; if (cache.TryGetValue(key, out m) && (m == null || m.mesh != null)) return m;
            CharModel twin = null; if (skin != "") foreach (var kv in cache) if (kv.Value != null && kv.Value.mesh != null && kv.Value.mesh.name == id) twin = kv.Value;
            var data = twin == null ? Resources.Load<TextAsset>("Characters/" + id) : null; var tex = Resources.Load<Texture2D>("Characters/" + key);
            m = (twin == null && data == null) || tex == null ? null : twin != null ? (CharModel)twin.MemberwiseClone() : new CharModel(id, data.bytes); if (m == null) Debug.LogError("人物モデルが見つかりません: " + key); else m.Paint(key, tex); cache[key] = m; return m;
        }
        void Paint(string name, Texture2D tex) { mat = new Material(Mats.Toon) { name = name }; mat.SetTexture("_MainTex", tex); mat.SetFloat("_Painted", 1); }

        CharModel(string id, byte[] d)
        {
            if (Encoding.ASCII.GetString(d, 0, 4) != "ELD1" && Encoding.ASCII.GetString(d, 0, 4) != "ELD2" && Encoding.ASCII.GetString(d, 0, 4) != "ELD3") throw new Exception("人物モデルの形式が違います: " + id);
            bool kinds = d[3] == (byte)'3', gloss = kinds || d[3] == (byte)'2'; int p = 4, nv = I(d, ref p), ni = I(d, ref p), nb = I(d, ref p); var lo = new Vector3(F(d, ref p), F(d, ref p), F(d, ref p)); float k = F(d, ref p) / 65535;
            names = new string[nb]; parents = new int[nb]; at = new Vector3[nb]; var bind = new Matrix4x4[nb];
            for (int i = 0; i < nb; i++) { int len = d[p++]; parents[i] = I(d, ref p); at[i] = new Vector3(F(d, ref p), F(d, ref p), F(d, ref p)); names[i] = Encoding.UTF8.GetString(d, p, len); p += len; bind[i] = Matrix4x4.Translate(-at[i]); }
            var v = new List<Vector3>(nv); var n = new List<Vector3>(nv); var t = new List<Vector4>(nv); var uv = new List<Vector2>(nv); var c = new List<Color32>(nv); var w = new BoneWeight[nv]; var tri = new List<int>(ni);
            for (int i = 0; i < nv; i++, p += 6) v.Add(new Vector3(U(d, p) * k + lo.x, U(d, p + 2) * k + lo.y, U(d, p + 4) * k + lo.z));
            for (int i = 0; i < nv; i++, p += 3) n.Add(S(d, p));
            // 輪郭線の向きと太さ（w）。太さ0は線なし
            for (int i = 0; i < nv; i++, p += 3) { var o = S(d, p); float m = Mathf.Min(1, o.magnitude); var q = m > .05f ? o.normalized : n[i]; t.Add(new Vector4(q.x, q.y, q.z, m > .05f ? m : 0)); }
            for (int i = 0; i < nv; i++, p += 4) uv.Add(new Vector2(U(d, p) / 65535f, U(d, p + 2) / 65535f));
            for (int i = 0; i < nv; i++) { byte ao = d[p + i], g = gloss ? d[p + nv * 2 + i] : (byte)0; c.Add(kinds ? new Color32(ao, (byte)((g & 63) * 4), (byte)((g >> 6) * 85), d[p + nv + i]) : new Color32(ao, g, 0, d[p + nv + i])); } p += nv * (gloss ? 3 : 2);     // r=くぼみの暗さ g=つや b=種類（布・肌・髪・金属） a=影の強さ
            for (int i = 0; i < nv; i++) { float b = d[p + nv * 2 + i] / 255f; w[i] = new BoneWeight { boneIndex0 = d[p + i * 2], boneIndex1 = d[p + i * 2 + 1], weight0 = 1 - b, weight1 = b }; } p += nv * 3;
            for (int i = 0; i < ni; i++, p += 2) tri.Add(U(d, p));
            if (id.StartsWith("set")) { rv = v; rn = n; rt = t; ruv = uv; rc = c; rw = w; rtri = tri; }
            mesh = new Mesh { name = id }; mesh.SetVertices(v); mesh.SetNormals(n); mesh.SetTangents(t); mesh.SetUVs(0, uv); mesh.SetColors(c); mesh.boneWeights = w; mesh.bindposes = bind; mesh.SetTriangles(tri, 0); mesh.RecalculateBounds();
        }
        static int U(byte[] d, int p) { return d[p] | d[p + 1] << 8; }
        static int I(byte[] d, ref int p) { p += 4; return BitConverter.ToInt32(d, p - 4); }
        static float F(byte[] d, ref int p) { p += 4; return BitConverter.ToSingle(d, p - 4); }
        static Vector3 S(byte[] d, int p) { return new Vector3((sbyte)d[p] / 127f, (sbyte)d[p + 1] / 127f, (sbyte)d[p + 2] / 127f); }

        /// <summary>動かない物（遠景など）を、そのまま1つ置く。</summary>
        public void Place(Transform parent, bool shadow)
        {
            var go = new GameObject(mesh.name); go.transform.SetParent(parent, false); var r = go.AddComponent<SkinnedMeshRenderer>(); r.sharedMesh = mesh; r.bones = new[] { go.transform }; r.rootBone = go.transform; r.sharedMaterial = mat; r.localBounds = new Bounds(Vector3.zero, Vector3.one * 60); r.shadowCastingMode = shadow ? UnityEngine.Rendering.ShadowCastingMode.On : UnityEngine.Rendering.ShadowCastingMode.Off; r.receiveShadows = shadow;
        }

        public void Build(Rig rig, Transform parent, string name)
        {
            rig.id = mesh.name; rig.root = Joint(parent, name, Vector3.zero); var b = new Transform[names.Length];
            for (int i = 0; i < b.Length; i++) { bool top = parents[i] < 0; b[i] = Joint(top ? rig.root : b[parents[i]], names[i], top ? at[i] : at[i] - at[parents[i]]); }
            Func<string, Transform> find = s => { int i = Array.IndexOf(names, s); return i < 0 ? null : b[i]; };
            rig.hips = find("hips"); rig.chest = find("chest"); rig.head = find("head"); rig.blink = find("blink"); rig.weapon = find("weapon"); rig.faces = new[] { rig.blink, find("joy"), find("fierce"), find("shout"), find("grit") }; rig.weaponL = find("weaponL");
            rig.armL = find("armL"); rig.armR = find("armR"); rig.foreL = find("foreL"); rig.foreR = find("foreR"); rig.legL = find("legL"); rig.legR = find("legR"); rig.shinL = find("shinL"); rig.shinR = find("shinR"); rig.tail = find("tail"); rig.jaw = find("jaw");
            for (int i = 0; i < b.Length; i++)
                if (names[i][0] == '~')
                {
                    // 子の骨があればそこまで、なければ下へ伸ばした先をゆらす
                    int kid = Array.IndexOf(parents, i); var tip = kid >= 0 ? at[kid] - at[i] : parents[i] >= 0 && names[parents[i]][0] == '~' ? (at[i] - at[parents[i]]).normalized * .22f : new Vector3(0, -.22f, 0);
                    rig.springs.Add(new Spring(b[i], tip, names[i]));
                }
            var go = new GameObject("mesh"); go.transform.SetParent(rig.root, false); var r = go.AddComponent<SkinnedMeshRenderer>(); r.sharedMesh = mesh; r.bones = b; r.rootBone = rig.root; r.sharedMaterial = mat; r.localBounds = new Bounds(new Vector3(0, 1, 0), new Vector3(4, 4, 4));
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.On; r.receiveShadows = true; rig.renderers.Add(r);
        }
        /// <summary>竜装を持たせる。もとの武器は、手の中で見えない大きさに縮める。</summary>
        public void Hold(Rig rig, float size)
        {
            var old = rig.renderers[0] as SkinnedMeshRenderer; var b = old.bones; for (int i = 0; i < b.Length; i++) if (b[i] == rig.weapon || b[i] == rig.weaponL) { var none = Joint(b[i], "none", Vector3.zero); none.localScale = Vector3.one * .001f; b[i] = none; } old.bones = b;
            var go = new GameObject("relic"); go.transform.SetParent(rig.root, false); var r = go.AddComponent<SkinnedMeshRenderer>(); r.sharedMesh = mesh; r.bones = names.Select(n => { var j = Joint(n == "weapon" ? rig.weapon : rig.weaponL, "relic", Vector3.zero); j.localScale = Vector3.one * size; return j; }).ToArray(); r.rootBone = rig.root; r.sharedMaterial = mat; r.localBounds = old.localBounds; r.shadowCastingMode = old.shadowCastingMode; r.receiveShadows = true; rig.renderers.Add(r);
        }
        static Transform Joint(Transform parent, string name, Vector3 at) { var t = new GameObject(name).transform; t.SetParent(parent, false); t.localPosition = at; return t; }
    }

    /// <summary>髪・マント・スカートのゆれ。先端を軽いばねで追いかけさせる。</summary>
    public class Spring
    {
        readonly Transform t; readonly Vector3 tip; readonly float limit, stiff; readonly int leg; Vector3 pos, vel; bool ready;
        public Spring(Transform t, Vector3 tip, string name)
        {
            this.t = t; this.tip = tip; bool skirt = name.StartsWith("~sk"), hard = name == "~hat" || name == "~bow" || name.StartsWith("~sl"); limit = skirt ? 26 : hard ? 16 : 48; stiff = skirt ? 190 : hard ? 260 : 95; leg = name == "~skF" ? -1 : name == "~skB" ? 1 : 0;
        }
        public void Tick(Rig rig, float dt)
        {
            var pr = t.parent.rotation; var rest = Quaternion.identity;
            // スカートの前後は、足が上がったぶんだけ持ち上げる
            if (leg != 0) { float l = Pitch(rig.legL), r = Pitch(rig.legR); rest = Quaternion.Euler(leg < 0 ? Mathf.Min(0, Mathf.Min(l, r)) * .62f : Mathf.Max(0, Mathf.Max(l, r)) * .55f, 0, 0); }
            var dir = pr * (rest * tip); var o = t.position; var goal = o + dir;
            if (!ready || (goal - pos).sqrMagnitude > 2.2f) { pos = goal; vel = Vector3.zero; ready = true; }
            for (float left = Mathf.Min(dt, .1f); left > 1e-4f; left -= .017f) { float h = Mathf.Min(left, .017f); vel += (goal - pos) * (stiff * h); vel *= Mathf.Exp(-9 * h); pos += vel * h; }
            var to = pos - o; var turn = Quaternion.FromToRotation(dir, to); float a = Quaternion.Angle(Quaternion.identity, turn); if (a > limit) turn = Quaternion.Slerp(Quaternion.identity, turn, limit / a);
            t.localRotation = Quaternion.Inverse(pr) * turn * pr * rest;
        }
        static float Pitch(Transform t) { var f = t.localRotation * Vector3.up; return Mathf.Atan2(f.z, f.y) * Mathf.Rad2Deg; }
    }
}
