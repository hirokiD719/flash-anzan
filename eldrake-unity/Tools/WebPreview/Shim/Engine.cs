using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.JavaScript;

namespace UnityEngine.Rendering { public enum ShadowCastingMode { Off, On } public enum IndexFormat { UInt16, UInt32 } }
namespace UnityEngine.SceneManagement { public struct Scene { public GameObject[] GetRootGameObjects() => new GameObject[0]; } public static class SceneManager { public static Scene GetActiveScene() => default; } }
namespace UnityEngine
{
    [AttributeUsage(AttributeTargets.Method)] public class RuntimeInitializeOnLoadMethodAttribute : Attribute { public RuntimeInitializeOnLoadMethodAttribute(RuntimeInitializeLoadType t) { } } public enum RuntimeInitializeLoadType { AfterSceneLoad }

    public class Object
    {
        public string name = ""; internal bool dead; static bool Null(Object o) => o is null || o.dead;
        public static bool operator ==(Object a, Object b) => Null(a) ? Null(b) : !Null(b) && ReferenceEquals(a, b); public static bool operator !=(Object a, Object b) => !(a == b); public override bool Equals(object o) => ReferenceEquals(this, o); public override int GetHashCode() => System.Runtime.CompilerServices.RuntimeHelpers.GetHashCode(this);
        public static void DontDestroyOnLoad(Object o) { }
        public static void Destroy(Object o) { if (o is GameObject g) g.Kill(true); else if (o is Mesh m) { if (m.id > 0) Js.Free(m.id); m.dead = true; } else if (o != null) throw new NotSupportedException("GameObject 以外の Destroy"); }
    }
    public class GameObject : Object
    {
        public Transform transform; internal readonly List<Component> comps = new(); public bool activeSelf = true; public string tag; internal static readonly List<Transform> roots = new();
        public GameObject(string n, params Type[] t) { name = n; transform = t.Contains(typeof(RectTransform)) ? new RectTransform() : new Transform(); transform.gameObject = this; comps.Add(transform); roots.Add(transform); }
        public void SetActive(bool v) => activeSelf = v; public T AddComponent<T>() where T : Component, new()
        {
            if (dead) throw new Exception("壊した GameObject に追加"); if (typeof(UI.Graphic).IsAssignableFrom(typeof(T)) && comps.Any(x => x is UI.Graphic)) throw new Exception("Graphic は1つの GameObject に1つだけ: " + name);
            if ((typeof(UI.Graphic).IsAssignableFrom(typeof(T)) || typeof(T) == typeof(Canvas)) && transform is not RectTransform) { var r = new RectTransform { gameObject = this }; r.CopyFrom(transform); comps[0] = r; transform = r; }
            var c = new T { gameObject = this }; comps.Add(c); if (c is MonoBehaviour m) Runtime.Add(m); return c;
        }
        public T GetComponent<T>() where T : Component { foreach (var c in comps) if (c is T t) return t; return null; }
        public T[] GetComponentsInChildren<T>() where T : Component { var l = new List<T>(); void W(Transform t) { if (!t.gameObject.activeSelf) return; foreach (var c in t.gameObject.comps) if (c is T x) l.Add(x); foreach (var k in t.kids) W(k); } W(transform); return l.ToArray(); }
        internal void Kill(bool top) { if (dead) return; dead = true; if (top) transform.Unlink(); foreach (var k in transform.kids.ToArray()) k.gameObject.Kill(false); foreach (var c in comps) c.dead = true; }
    }
    public class Component : Object { public GameObject gameObject; public Transform transform => gameObject.transform; public T GetComponent<T>() where T : Component => gameObject.GetComponent<T>(); public T[] GetComponentsInChildren<T>() where T : Component => gameObject.GetComponentsInChildren<T>(); }
    public class Behaviour : Component { public bool enabled = true; } public class MonoBehaviour : Behaviour { }

    public class Transform : Component
    {
        internal Vector3 wx, wy, wz, wp;
        internal List<Transform> kids = new(); Transform par; public Vector3 localPosition, localScale = Vector3.one; public Quaternion localRotation = Quaternion.identity; public Transform parent => par; public int childCount => kids.Count; public Transform GetChild(int i) => kids[i];
        internal void Unlink() { if (par is null) GameObject.roots.Remove(this); else par.kids.Remove(this); par = null; }
        internal void CopyFrom(Transform o) { var i = o.par is null ? GameObject.roots : o.par.kids; i[i.IndexOf(o)] = this; par = o.par; kids = o.kids; foreach (var k in kids) k.par = this; }
        public void SetParent(Transform p, bool keep) { if (keep) throw new NotSupportedException(); if (!(p is null) && p.dead) throw new Exception("壊した親"); Unlink(); par = p; (p is null ? GameObject.roots : p.kids).Add(this); }
        public void SetAsLastSibling() { var l = par is null ? GameObject.roots : par.kids; l.Remove(this); l.Add(this); }
        public Vector3 position { get => par is null ? localPosition : par.TransformPoint(localPosition); set => localPosition = par is null ? value : par.InvPoint(value); }
        public Quaternion rotation { get => par is null ? localRotation : par.rotation * localRotation; set => localRotation = par is null ? value : par.rotation.Inv() * value; }
        public Vector3 TransformPoint(Vector3 p) { p = localRotation * new Vector3(p.x * localScale.x, p.y * localScale.y, p.z * localScale.z) + localPosition; return par is null ? p : par.TransformPoint(p); }
        Vector3 InvPoint(Vector3 p) { if (!(par is null)) p = par.InvPoint(p); p = localRotation.Inv() * (p - localPosition); return new(p.x / localScale.x, p.y / localScale.y, p.z / localScale.z); }
        public void Rotate(float x, float y, float z) => localRotation *= Quaternion.Euler(x, y, z);
    }
    public class RectTransform : Transform
    {
        public Vector2 anchorMin = new(.5f, .5f), anchorMax = new(.5f, .5f), pivot = new(.5f, .5f), anchoredPosition, sizeDelta = new(100, 100);
        public Vector2 offsetMin { get => new(anchoredPosition.x - sizeDelta.x * pivot.x, anchoredPosition.y - sizeDelta.y * pivot.y); set { var d = value - offsetMin; sizeDelta -= d; anchoredPosition += new Vector2(d.x * (1 - pivot.x), d.y * (1 - pivot.y)); } }
        public Vector2 offsetMax { get => new(anchoredPosition.x + sizeDelta.x * (1 - pivot.x), anchoredPosition.y + sizeDelta.y * (1 - pivot.y)); set { var d = value - offsetMax; sizeDelta += d; anchoredPosition += new Vector2(d.x * pivot.x, d.y * pivot.y); } }
        internal float sx, sy, k, kx, ky, w, h;   // 画面上の中心点(px)・倍率・大きさ
    }

    // ---- 描画 ----
    public class Mesh : Object
    {
        static int next = 1; internal int id; Vector3[] v, n; Vector4[] t; Color32[] c; int[] tri; Vector2[] uv; public Rendering.IndexFormat indexFormat; public BoneWeight[] boneWeights; public Matrix4x4[] bindposes; public void SetUVs(int ch, List<Vector2> l) => uv = l.ToArray();
        public void SetVertices(List<Vector3> l) => v = l.ToArray(); public void SetNormals(List<Vector3> l) => n = l.ToArray(); public void SetTangents(List<Vector4> l) => t = l.ToArray(); public void SetColors(List<Color32> l) => c = l.ToArray(); public void SetTriangles(List<int> l, int s) => tri = l.ToArray(); public void RecalculateBounds() { }
        internal int Id() { if (id > 0) return id; if (n.Length != v.Length || t.Length != v.Length || c.Length != v.Length) throw new Exception("頂点の数が合わない " + name); if (v.Length > 65535 && indexFormat == Rendering.IndexFormat.UInt16) throw new Exception("頂点が多すぎる " + name); id = next++; Js.Mesh(id, Runtime.B(v), Runtime.B(n), Runtime.B(t), Runtime.B(c), Runtime.B(tri)); if (boneWeights != null) { var b = new byte[v.Length * 4]; for (int i = 0; i < v.Length; i++) { b[i * 4] = (byte)boneWeights[i].boneIndex0; b[i * 4 + 1] = (byte)boneWeights[i].boneIndex1; b[i * 4 + 2] = (byte)(boneWeights[i].weight1 * 255 + .5f); } Js.Skin(id, Runtime.B(uv), b); } return id; }
    }
    public class MeshFilter : Component { public Mesh sharedMesh; }
    public class MaterialPropertyBlock { internal Color color = Color.white, flash; public void SetColor(string n, Color c) { if (n == "_Color") color = c; else if (n == "_Flash") flash = c; else throw new Exception(n); } }
    public class Renderer : Component { public Material sharedMaterial; public Rendering.ShadowCastingMode shadowCastingMode = Rendering.ShadowCastingMode.On; public bool receiveShadows = true; internal Color color = Color.white, flash; public void SetPropertyBlock(MaterialPropertyBlock b) { color = b.color; flash = b.flash; } }
    public class MeshRenderer : Renderer { } public class SkinnedMeshRenderer : Renderer { public Mesh sharedMesh; public Transform[] bones; public Transform rootBone; public Bounds localBounds; }
    public class Shader : Object { internal static Color shade = Color.white, fogC; internal static Vector4 fog; public static void SetGlobalColor(string n, Color c) { if (n == "_EldrakeShade") shade = c; else fogC = c; } public static void SetGlobalVector(string n, Vector4 v) => fog = v; public static Color GetGlobalColor(string n) => n == "_EldrakeShade" ? shade : fogC; public static Vector4 GetGlobalVector(string n) => fog; }
    public class Material : Object { internal Shader shader; internal bool additive; public int renderQueue = 2000; internal Texture2D tex; public Material(Shader s) => shader = s; public Material(Material m) => shader = m.shader; public void SetTexture(string n, Texture2D t) => tex = t; public void SetFloat(string n, float v) { if (n == "_Dst") additive = v == 1; } internal int Kind => shader.name == "EldrakeToon" ? 0 : shader.name == "EldrakeStage" ? 1 : additive ? 3 : 2; }
    public enum CameraClearFlags { Skybox, SolidColor } public enum LightType { Directional } public enum LightShadows { None, Soft }
    public class Light : Behaviour { public LightType type; public LightShadows shadows; public float shadowStrength, intensity; public Color color = Color.white; internal static Light main; public Light() => main = this; }
    public class Camera : Behaviour
    {
        public CameraClearFlags clearFlags; public Color backgroundColor; public float fieldOfView = 60, nearClipPlane = .3f, farClipPlane = 1000; public bool allowHDR, allowMSAA; public RenderTexture targetTexture; public static Camera[] allCameras => new Camera[0]; public static Camera main;
        public Camera() { if (main is null) main = this; }
        public void Render() => Runtime.Draw(this, targetTexture.id);
        public Vector3 WorldToScreenPoint(Vector3 p) { var l = transform.rotation.Inv() * (p - transform.position); float f = 1 / MathF.Tan(fieldOfView * Mathf.Deg2Rad / 2), z = MathF.Max(.01f, MathF.Abs(l.z)); return new((l.x / z * f * Screen.height / Screen.width * .5f + .5f) * Screen.width, (l.y / z * f * .5f + .5f) * Screen.height, l.z); }
    }
    public class Texture : Object { static int next = 1; internal static int Next => next; internal int id = next++; } public enum RenderTextureFormat { ARGB32 } public enum TextureFormat { RGBA32 } public enum TextureWrapMode { Clamp } public enum FilterMode { Bilinear } public enum SpriteMeshType { FullRect }
    public class RenderTexture : Texture { public int antiAliasing; public RenderTexture(int w, int h, int d, RenderTextureFormat f) { } public bool Create() => true; public bool IsCreated() => true; }
    public class Texture2D : Texture { public int width, height; public TextureWrapMode wrapMode; public FilterMode filterMode; Color32[] px; public Texture2D() { } public Texture2D(int w, int h, TextureFormat f, bool m) { width = w; height = h; } public void SetPixels32(Color32[] p) => px = p; public void Apply(bool a, bool b) => Js.Tex(id, width, height, Runtime.B(px)); }
    public class Sprite : Object { internal Texture2D tex; public Vector4 border; public static Sprite Create(Texture2D t, Rect r, Vector2 p, float ppu, uint e, SpriteMeshType m, Vector4 b) => new() { tex = t, border = b }; }
    public class Font : Object { } public enum TextAnchor { UpperLeft, UpperCenter, UpperRight, MiddleLeft, MiddleCenter, MiddleRight, LowerLeft, LowerCenter, LowerRight } public enum HorizontalWrapMode { Wrap, Overflow } public enum VerticalWrapMode { Truncate, Overflow }
    public class TextAsset : Object { public byte[] bytes => Js.Asset(name); }
    public static class Resources { public static T Load<T>(string p) where T : Object, new() { if (p.StartsWith("Characters/") && typeof(T) == typeof(Texture2D)) Js.Want(p.Substring(11)); if (p.StartsWith("Illust/") || p.StartsWith("Ui/")) { int s = Js.Illust(p.StartsWith("Ui/") ? "ui/" + p.Substring(3) : p.Substring(7), Texture.Next); return s == 0 ? null : (T)(Object)new Texture2D { width = s >> 16, height = s & 65535 }; } return new T { name = p.StartsWith("Voice/") ? "voice/" + p.Substring(6) : p.Substring(p.LastIndexOf('/') + 1) }; } }

    // ---- その他 ----
    public static class Debug { public static void Log(object o) => Console.WriteLine(o); public static void LogWarning(object o) => Console.WriteLine("warn " + o); public static void LogError(object o) => Console.Error.WriteLine(o); }
    public static class Application { public static int targetFrameRate; } public static class QualitySettings { public static float shadowDistance; } public static class SleepTimeout { public const int NeverSleep = -1; }
    public static class Screen { public static int width = 1, height = 1, sleepTimeout; internal static float insetTop, insetBottom; public static Rect safeArea => new(0, insetBottom, width, height - insetTop - insetBottom); }
    public static class Time { public static float deltaTime, unscaledTime; }
    public static class PlayerPrefs { public static string GetString(string k, string d) => Js.Load(k) ?? d; public static void SetString(string k, string v) => Js.Save(k, v); public static void Save() { } }
    public static class JsonUtility { static readonly System.Text.Json.JsonSerializerOptions o = new() { IncludeFields = true }; public static string ToJson(object x) => System.Text.Json.JsonSerializer.Serialize(x, x.GetType(), o); public static T FromJson<T>(string s) => System.Text.Json.JsonSerializer.Deserialize<T>(s, o); }
    public class AudioListener : Behaviour { }
    public class AudioClip : Object { static int next = 1; internal int id = next++; int rate; internal bool made; public static AudioClip Create(string n, int len, int ch, int rate, bool stream) => new() { name = n, rate = rate }; public bool SetData(float[] d, int off) { made = true; Js.Clip(id, rate, Runtime.B(d)); return true; } }
    public class AudioSource : Behaviour { static int next = 1; readonly int id = next++; public bool loop, playOnAwake; float vol = 1; public float pitch = 1, spatialBlend; public float volume { get => vol; set { if (vol == value) return; vol = value; if (!m) Js.Volume(id, value); } } public AudioClip clip; bool m; public bool mute { get => m; set { m = value; Js.Volume(id, m ? 0 : volume); } } public void Play() { if (!clip.made) { clip.made = true; Js.Music(clip.id, clip.name); } Js.Play(id, clip.id, loop, m ? 0 : volume, pitch); } public void Stop() => Js.Stop(id); }

    public enum KeyCode { None, A, D, J, K, L, Q, S, W, LeftArrow, RightArrow, UpArrow, DownArrow, Space, Tab, Alpha1, Alpha2 } public enum TouchPhase { Began, Moved, Stationary, Ended, Canceled } public struct Touch { public int fingerId; public Vector2 position; public TouchPhase phase; }
    public static class Input
    {
        internal static readonly HashSet<KeyCode> held = new(), down = new(); internal static readonly List<Touch> touches = new(); internal static bool mDown, mUp, mHeld; public static Vector3 mousePosition; public static int touchCount => touches.Count; public static Touch GetTouch(int i) => touches[i];
        public static bool GetKey(KeyCode k) => held.Contains(k); public static bool GetKeyDown(KeyCode k) => down.Contains(k); public static bool GetMouseButton(int b) => mHeld; public static bool GetMouseButtonDown(int b) => mDown; public static bool GetMouseButtonUp(int b) => mUp;
    }

    internal static partial class Js
    {
        const string M = "main.js"; [JSImport("mesh", M)] internal static partial void Mesh(int id, [JSMarshalAs<JSType.MemoryView>] Span<byte> v, [JSMarshalAs<JSType.MemoryView>] Span<byte> n, [JSMarshalAs<JSType.MemoryView>] Span<byte> t, [JSMarshalAs<JSType.MemoryView>] Span<byte> c, [JSMarshalAs<JSType.MemoryView>] Span<byte> tri);
        [JSImport("skin", M)] internal static partial void Skin(int id, [JSMarshalAs<JSType.MemoryView>] Span<byte> uv, [JSMarshalAs<JSType.MemoryView>] Span<byte> bones); [JSImport("want", M)] internal static partial void Want(string name); [JSImport("free", M)] internal static partial void Free(int mesh); [JSImport("illust", M)] internal static partial int Illust(string name, int id); [JSImport("asset", M)] internal static partial byte[] Asset(string name); [JSImport("bones", M)] internal static partial void Bones([JSMarshalAs<JSType.MemoryView>] Span<byte> d, string tex);
        [JSImport("tex", M)] internal static partial void Tex(int id, int w, int h, [JSMarshalAs<JSType.MemoryView>] Span<byte> px); [JSImport("draw", M)] internal static partial void Draw(int target, [JSMarshalAs<JSType.MemoryView>] Span<byte> cam, [JSMarshalAs<JSType.MemoryView>] Span<byte> list, int n);
        [JSImport("ui", M)] internal static partial void Ui([JSMarshalAs<JSType.MemoryView>] Span<byte> list, int n, string[] texts); [JSImport("need", M)] internal static partial bool Need(string models); [JSImport("load", M)] internal static partial string Load(string k); [JSImport("save", M)] internal static partial void Save(string k, string v);
        [JSImport("clip", M)] internal static partial void Clip(int id, int rate, [JSMarshalAs<JSType.MemoryView>] Span<byte> d); [JSImport("music", M)] internal static partial void Music(int id, string name); [JSImport("play", M)] internal static partial void Play(int src, int clip, bool loop, float vol, float pitch); [JSImport("askGift", M)] internal static partial void AskGift(); [JSImport("stop", M)] internal static partial void Stop(int src); [JSImport("volume", M)] internal static partial void Volume(int src, float v);
    }

    public static partial class Runtime
    {
        internal static Span<byte> B<T>(T[] a) where T : struct => MemoryMarshal.AsBytes(a.AsSpan()); class Script { public MonoBehaviour m; public Action update; } static readonly List<Script> scripts = new();
        const BindingFlags F = BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public; internal static void Add(MonoBehaviour m) { var u = m.GetType().GetMethod("Update", F); if (u != null) scripts.Add(new Script { m = m, update = (Action)u.CreateDelegate(typeof(Action), m) }); m.GetType().GetMethod("Awake", F)?.Invoke(m, null); }
        public static void Main() { }

        [JSExport] public static void Start(int w, int h, float it, float ib) { Eldrake.Game.App.Loader = (m, then) => { if (Js.Need(m)) return true; pending = then; return false; }; Eldrake.Game.App.AskGift = Js.AskGift; Resize(w, h, it, ib); typeof(Eldrake.Game.App).GetMethod("Boot", BindingFlags.Static | BindingFlags.NonPublic).Invoke(null, null); }
        static Action pending; /* 待っていたデータが届いた */ [JSExport] public static void Loaded() { var f = pending; pending = null; f?.Invoke(); }
        [JSExport] public static void Gift(string id, int gems) => Eldrake.Game.App.I.Gift(id, gems);
        [JSExport] public static void Resize(int w, int h, float it, float ib) { Screen.width = w; Screen.height = h; Screen.insetTop = it; Screen.insetBottom = ib; }
        // kind: 0=指をつけた 1=動いた 2=離した
        [JSExport] public static void Pointer(int id, int kind, float x, float y, bool mouse)
        {
            var p = new Vector2(x, y); if (mouse) { Input.mousePosition = p; if (kind == 0) Input.mDown = Input.mHeld = true; if (kind == 2 && Input.mHeld) { Input.mUp = true; Input.mHeld = false; } UI.UiSystem.Pointer(-1, kind, p); return; }
            int i = Input.touches.FindIndex(t => t.fingerId == id); if (kind == 0) { if (i < 0) Input.touches.Add(new Touch { fingerId = id, position = p, phase = TouchPhase.Began }); } else if (i >= 0) { var t = Input.touches[i]; t.position = p; if (kind == 2) { if (t.phase == TouchPhase.Began) late.Add(new Touch { fingerId = id, position = p, phase = TouchPhase.Ended }); else t.phase = TouchPhase.Ended; } else if (t.phase != TouchPhase.Began) t.phase = TouchPhase.Moved; Input.touches[i] = t; }
            UI.UiSystem.Pointer(id, kind, p);
        }
        static readonly List<Touch> late = new();
        [JSExport] public static void Key(string code, bool on) { if (!Enum.TryParse<KeyCode>(code, out var k)) return; if (on) { if (Input.held.Add(k)) Input.down.Add(k); } else Input.held.Remove(k); }

        [JSExport] public static void Frame(float dt)
        {
            Time.deltaTime = MathF.Min(dt, .3f); Time.unscaledTime += dt; UI.UiSystem.Layout(); UI.UiSystem.Tick(dt); for (int i = 0; i < scripts.Count; i++) if (!scripts[i].m.dead) scripts[i].update();
            Input.down.Clear(); Input.mDown = Input.mUp = false; Input.touches.RemoveAll(t => t.phase == TouchPhase.Ended); for (int i = 0; i < Input.touches.Count; i++) { var t = Input.touches[i]; int l = late.FindIndex(x => x.fingerId == t.fingerId); if (l >= 0) { t = late[l]; late.RemoveAt(l); } else t.phase = TouchPhase.Stationary; Input.touches[i] = t; }
            if (Camera.main != null) Draw(Camera.main, 0); UI.UiSystem.Layout(); UI.UiSystem.Paint();
        }

        // ---- 3D の描画リスト（1個につき 24 個の数） ----
        const int Stride = 24; static float[] buf = new float[Stride * 256]; static int count; struct M4 { public Vector3 x, y, z, p; }
        internal static void Draw(Camera c, int target)
        {
            count = 0; nbone = 0; skinTex.Clear(); var id = new M4 { x = new(1, 0, 0), y = new(0, 1, 0), z = new(0, 0, 1) }; foreach (var t in GameObject.roots) if (t is not RectTransform) Walk(t, id); var q = c.transform.rotation; var p = c.transform.position; var s = Light.main; var sd = s.transform.rotation * Vector3.forward; var sp = s.transform.position; var b = c.backgroundColor;
            var cam = new[] { p.x, p.y, p.z, q.x, q.y, q.z, q.w, c.fieldOfView, c.nearClipPlane, c.farClipPlane, b.r, b.g, b.b, b.a, sd.x, sd.y, sd.z, sp.x, sp.y, sp.z, Shader.shade.r, Shader.shade.g, Shader.shade.b, Shader.fogC.r, Shader.fogC.g, Shader.fogC.b, Shader.fog.x, Shader.fog.y, s.color.r, s.color.g, s.color.b }; Js.Bones(MemoryMarshal.AsBytes(bone.AsSpan(0, nbone * 12)), string.Join(',', skinTex)); Js.Draw(target, B(cam), MemoryMarshal.AsBytes(buf.AsSpan(0, count * Stride)), count);
        }
        static void Walk(Transform t, in M4 m)
        {
            if (!t.gameObject.activeSelf) return; var q = t.localRotation; var s = t.localScale; Vector3 V(in M4 a, Vector3 v) => a.x * v.x + a.y * v.y + a.z * v.z; float x2 = q.x + q.x, y2 = q.y + q.y, z2 = q.z + q.z, xx = q.x * x2, xy = q.x * y2, xz = q.x * z2, yy = q.y * y2, yz = q.y * z2, zz = q.z * z2, wx = q.w * x2, wy = q.w * y2, wz = q.w * z2; M4 w;
            w.x = V(m, new Vector3((1 - yy - zz) * s.x, (xy + wz) * s.x, (xz - wy) * s.x)); w.y = V(m, new Vector3((xy - wz) * s.y, (1 - xx - zz) * s.y, (yz + wx) * s.y)); w.z = V(m, new Vector3((xz + wy) * s.z, (yz - wx) * s.z, (1 - xx - yy) * s.z)); w.p = V(m, t.localPosition) + m.p;
            t.wx = w.x; t.wy = w.y; t.wz = w.z; t.wp = w.p; Renderer r = null; Mesh mesh = null; var cs = t.gameObject.comps; if (cs.Count > 1) for (int i = 1; i < cs.Count; i++) { if (cs[i] is SkinnedMeshRenderer sk) { r = sk; mesh = sk.sharedMesh; } else if (cs[i] is MeshRenderer a) r = a; else if (cs[i] is MeshFilter f) mesh = f.sharedMesh; }
            if (r is not null && mesh is not null) { if ((count + 1) * Stride > buf.Length) Array.Resize(ref buf, buf.Length * 2); int o = count++ * Stride; buf[o] = mesh.Id(); buf[o + 1] = r.sharedMaterial.Kind; buf[o + 2] = r.shadowCastingMode == Rendering.ShadowCastingMode.On ? 1 : 0; buf[o + 3] = r is SkinnedMeshRenderer s2 ? Pose(s2) : 0; P(o + 4, w.x); P(o + 7, w.y); P(o + 10, w.z); P(o + 13, w.p); buf[o + 16] = r.color.r; buf[o + 17] = r.color.g; buf[o + 18] = r.color.b; buf[o + 19] = r.color.a; buf[o + 20] = r.flash.r; buf[o + 21] = r.flash.g; buf[o + 22] = r.flash.b; buf[o + 23] = r.flash.a; }
            var k = t.kids; for (int i = 0; i < k.Count; i++) Walk(k[i], w);
        }
        // 骨の行列。人物の mesh は骨より後に並べてあるので、このとき骨の位置は計算ずみ
        static float[] bone = new float[12 * 256]; static int nbone; static readonly List<string> skinTex = new();
        static int Pose(SkinnedMeshRenderer s)
        {
            var bs = s.bones; int at = nbone; nbone += bs.Length; if (nbone * 12 > bone.Length) Array.Resize(ref bone, Math.Max(bone.Length * 2, nbone * 12));
            for (int i = 0; i < bs.Length; i++) { var b = bs[i]; var c = s.sharedMesh.bindposes[i].t; var p = b.wx * c.x + b.wy * c.y + b.wz * c.z + b.wp; int o = (at + i) * 12; W(o, b.wx, p.x); W(o + 4, b.wy, p.y); W(o + 8, b.wz, p.z); }
            skinTex.Add(s.sharedMaterial.tex.name + ":" + at + ":" + bs.Length); return skinTex.Count;
        }
        static void W(int o, Vector3 v, float w) { bone[o] = v.x; bone[o + 1] = v.y; bone[o + 2] = v.z; bone[o + 3] = w; }
        static void P(int o, Vector3 v) { buf[o] = v.x; buf[o + 1] = v.y; buf[o + 2] = v.z; }
    }
}
