using System;
using System.Collections.Generic;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace Eldrake.Game
{
    /// <summary>uGUI の部品をコードから組み立てる。基準の画面は 1080×1920（縦持ち）。</summary>
    public static class Ui
    {
        public static Canvas Canvas; public static RectTransform Frame, Overlay; public static Font Font, HeadFont; public static float TopInset, BottomInset;
        static readonly Dictionary<string, Sprite> sprites = new Dictionary<string, Sprite>();

        public static readonly Color Navy = C(0x1b2450), Deep = C(0x111735), Panel = C(0x46569e), Line = C(0x5166b8), Gold = C(0xffd36b), Cream = C(0xfff6df), Sub = C(0xb9c4ee), Red = C(0xff5c5c), Green = C(0x5fdc8c), Orange = C(0xff8a3c), Blue = C(0x3f7cf0);
        public static Color C(uint hex, float a = 1) { Color c = MeshKit.Hex(hex); c.a = a; return c; }

        public static void Init()
        {
            Font = Resources.Load<Font>("Fonts/MPLUSRounded1c-ExtraBold");
            HeadFont = Resources.Load<Font>("Fonts/KaiseiDecol-Bold");
            var go = new GameObject("Canvas"); Canvas = go.AddComponent<Canvas>(); Canvas.renderMode = RenderMode.ScreenSpaceOverlay; var sc = go.AddComponent<CanvasScaler>(); sc.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize; sc.referenceResolution = new Vector2(1080, 1920); sc.screenMatchMode = CanvasScaler.ScreenMatchMode.Expand; go.AddComponent<GraphicRaycaster>();
            Frame = Rect(go.transform, "Frame"); Overlay = Rect(go.transform, "Overlay");
            foreach (var r in new[] { Frame, Overlay }) { r.anchorMin = new Vector2(.5f, 0); r.anchorMax = new Vector2(.5f, 1); r.pivot = new Vector2(.5f, .5f); r.sizeDelta = new Vector2(1080, 0); r.anchoredPosition = Vector2.zero; }
            if (EventSystem.current == null) { var es = new GameObject("EventSystem"); es.AddComponent<EventSystem>(); es.AddComponent<StandaloneInputModule>(); }
            UpdateInsets();
        }
        /// <summary>ノッチやホームバーをよける量（基準画面の単位）。</summary>
        public static void UpdateInsets()
        {
            float k = 1 / Mathf.Max(.0001f, Mathf.Min(Screen.width / 1080f, Screen.height / 1920f)); var s = Screen.safeArea; Height = Screen.height * k; TopInset = (Screen.height - s.yMax) * k; BottomInset = s.yMin * k;
        }

        // ---- 描いた絵（Resources/Ui。Tools/UiArt/uiart.py で作る）。数字は9分割の縁の幅 ----
        static readonly Dictionary<string, int> arts = new Dictionary<string, int> { { "panel", 78 }, { "plate", 30 }, { "btn", 46 }, { "btnrim", 46 }, { "slot", 34 }, { "pick", 34 }, { "bar", 20 }, { "fill", 14 } };
        static Sprite ArtSprite(string name)
        {
            var t = Resources.Load<Texture2D>("Ui/" + name); if (t == null) { Debug.LogError("画面の絵が見つかりません: " + name); return Sprite("round"); } int b; arts.TryGetValue(name, out b);
            return UnityEngine.Sprite.Create(t, new Rect(0, 0, t.width, t.height), new Vector2(.5f, .5f), 100, 0, SpriteMeshType.FullRect, new Vector4(b, b, b, b));
        }
        static readonly HashSet<string> drawn = new HashSet<string> { "round", "button", "frame", "circle", "ring", "glow", "fade", "fadeup" };

        // ---- 画像（丸角・円・輪・ぼかし）は起動時に描く ----
        public static Sprite Sprite(string name)
        {
            Sprite sp; if (sprites.TryGetValue(name, out sp) && sp != null) return sp;
            if (!drawn.Contains(name)) { sprites[name] = sp = ArtSprite(name); return sp; }
            const int n = 96; var tex = new Texture2D(n, n, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear, name = name }; var px = new Color32[n * n]; float c = (n - 1) / 2f;
            for (int y = 0; y < n; y++)
                for (int x = 0; x < n; x++)
                {
                    float dx = Mathf.Abs(x - c), dy = Mathf.Abs(y - c), d = Mathf.Sqrt(dx * dx + dy * dy), a = 1, v = 1;
                    float qx = Mathf.Max(0, dx - (c - 30)), qy = Mathf.Max(0, dy - (c - 30)), box = Mathf.Sqrt(qx * qx + qy * qy) - 30;     // 丸角の境界までの距離
                    switch (name)
                    {
                        case "round": a = Mathf.Clamp01(.5f - box); break;
                        case "button": a = Mathf.Clamp01(.5f - box); v = y < 13 ? .72f : Mathf.Lerp(.9f, 1.0f, y / (float)n); break;
                        case "frame": a = Mathf.Clamp01(.5f - box) * Mathf.Clamp01(box + 5.5f); break;
                        case "circle": a = Mathf.Clamp01(c - d + .5f); break;
                        case "ring": a = Mathf.Clamp01(c - d + .5f) * Mathf.Clamp01(d - c + 8.5f); break;
                        case "glow": a = Mathf.Pow(Mathf.Clamp01(1 - d / c), 1.6f); break;
                        case "fade": a = y / (float)(n - 1); break; case "fadeup": a = 1 - y / (float)(n - 1); break;
                    }
                    px[y * n + x] = new Color32((byte)(255 * v), (byte)(255 * v), (byte)(255 * v), (byte)(255 * a));
                }
            tex.SetPixels32(px); tex.Apply(false, false); var border = name == "round" || name == "button" || name == "frame" ? new Vector4(34, 34, 34, 34) : Vector4.zero;
            sp = UnityEngine.Sprite.Create(tex, new Rect(0, 0, n, n), new Vector2(.5f, .5f), 100, 0, SpriteMeshType.FullRect, border); sprites[name] = sp; return sp;
        }

        // ---- 部品 ----
        public static RectTransform Rect(Transform parent, string name) { var go = new GameObject(name, typeof(RectTransform)); var r = (RectTransform)go.transform; r.SetParent(parent, false); return r; }

        /// <summary>親の (ax, ay) に、自分の同じ位置を合わせて置く。(0,0)=左下, (1,1)=右上。</summary>
        public static T At<T>(this T c, float ax, float ay, float x, float y, float w, float h) where T : Component
        {
            var r = (RectTransform)c.transform; r.anchorMin = r.anchorMax = r.pivot = new Vector2(ax, ay); r.anchoredPosition = new Vector2(x, y); r.sizeDelta = new Vector2(w, h); return c;
        }
        public static T Fill<T>(this T c, float left = 0, float bottom = 0, float right = 0, float top = 0) where T : Component
        {
            var r = (RectTransform)c.transform; r.anchorMin = Vector2.zero; r.anchorMax = Vector2.one; r.pivot = new Vector2(.5f, .5f); r.offsetMin = new Vector2(left, bottom); r.offsetMax = new Vector2(-right, -top); return c;
        }
        public static Image Img(Transform parent, string sprite, Color color, bool block = false)
        {
            var r = Rect(parent, sprite); var i = r.gameObject.AddComponent<Image>(); i.color = color; i.raycastTarget = block; if (sprite != "flat") { i.sprite = Sprite(sprite); i.type = i.sprite.border.x > 0 ? Image.Type.Sliced : Image.Type.Simple; } return i;
        }
        public static Text Txt(Transform parent, string s, int size, Color color, TextAnchor align = TextAnchor.MiddleCenter, bool outline = false)
        {
            var r = Rect(parent, "Text"); var t = r.gameObject.AddComponent<Text>(); t.font = Font; t.text = s; t.fontSize = size; t.color = color; t.alignment = align; t.raycastTarget = false; t.horizontalOverflow = HorizontalWrapMode.Overflow; t.verticalOverflow = VerticalWrapMode.Overflow;
            if (outline) Outline(t, C(0x141a38, .95f), Mathf.Max(2, size / 18f)); return t;
        }
        public static Text Wrap(this Text t, float spacing = 1.12f) { t.horizontalOverflow = HorizontalWrapMode.Wrap; t.lineSpacing = spacing; return t; }
        public static void Outline(Text t, Color c, float w) { var o = t.gameObject.AddComponent<Outline>(); o.effectColor = c; o.effectDistance = new Vector2(w, -w); }

        /// <summary>見出しの書体の文字。</summary>
        public static Text Ttl(Transform parent, string s, int size, Color color, TextAnchor align = TextAnchor.MiddleCenter) { var t = Txt(parent, s, size, color, align); t.font = HeadFont; Outline(t, C(0x1a0f38, .95f), Mathf.Max(2.5f, size / 15f)); return t; }
        /// <summary>金の縁のボタン。sprite を渡すと、縁のない部品になる。</summary>
        public static Button Btn(Transform parent, string label, Color color, Action click, int size = 40, string sprite = "btn")
        {
            var i = Img(parent, sprite, color, true); var b = i.gameObject.AddComponent<Button>(); b.targetGraphic = i; var nav = b.navigation; nav.mode = Navigation.Mode.None; b.navigation = nav; b.onClick.AddListener(() => { Sound.Play("tap", .7f); click(); });
            if (sprite == "btn") Img(i.transform, "btnrim", Color.white).Fill(); if (label != null) (size < 40 ? Txt(i.transform, label, size, Color.white, TextAnchor.MiddleCenter, true) : Ttl(i.transform, label, size, Color.white)).Fill(8, 14, 8, 4);
            return b;
        }
        /// <summary>絵だけの丸いボタン。</summary>
        public static Button IconBtn(Transform parent, string icon, Action click, float size = 92) { var b = Btn(parent, null, C(0x3a4a9c), click, 30, "orb"); Img(b.transform, "gring", Color.white).Fill(-4, -4, -4, -4); Img(b.transform, icon, Color.white).At(.5f, .5f, 0, 0, size * .56f, size * .56f); ((RectTransform)b.transform).sizeDelta = new Vector2(size, size); return b; }
        /// <summary>アイコンつきの数や言葉。</summary>
        public static Text Tip(Transform parent, string icon, string s, int size, Color c, float x, float y, float w) { Img(parent, icon, Color.white).At(0, 1, x, y, size * 1.5f, size * 1.5f); return Txt(parent, s, size, c, TextAnchor.MiddleLeft, true).At(0, 1, x + size * 1.62f, y, w, size * 1.5f); }
        public static RectTransform StarRow(Transform parent, int n, int max, float size, bool center = false) { var r = Rect(parent, "Stars"); r.sizeDelta = new Vector2(size * max * .88f, size); for (int i = 0; i < max; i++) Img(r, i < n ? "star1" : "star0", Color.white).At(0, .5f, i * size * .88f, 0, size, size); return r; }
        /// <summary>立ち絵（Resources/Illust/(id).png）。用意されていない人物は null。</summary>
        public static Texture2D Illust(string id) { Texture2D t; if (!illust.TryGetValue(id, out t)) illust[id] = t = Resources.Load<Texture2D>("Illust/" + id); return t; }
        /// <summary>表情つきの立ち絵（(id)_(表情).png）。無ければふだんの絵。</summary>
        public static Texture2D Illust(string id, string face) { return string.IsNullOrEmpty(face) ? Illust(id) : Illust(id + "_" + face) ?? Illust(id); }
        static readonly Dictionary<string, Texture2D> illust = new Dictionary<string, Texture2D>();
        /// <summary>仲間の札に使う、顔まわりのイラスト（(id)_face.png）。無ければ3Dの顔写真。</summary>
        public static Texture Face(string id) { var t = Illust(id + "_face"); return t != null ? t : App.I.portraits.Get(id); }
        /// <summary>縦横の比を保って、枠におさまる大きさにする。</summary>
        /// <summary>会話文の改行。入りきらない行は、句読点の後ろで折り返す（無ければ「！」や「、」が行の頭に来ない所で）。</summary>
        public static string Lines(string s, float width = 18.4f)
        {
            const string noHead = "、。，．！？…」』）ーっゃゅょッャュョ ", stop = "、。！？…」 "; string o = ""; int start = 0;
            for (int i = 0; i < s.Length; i++)
            {
                float w = 0; for (int j = start; j <= i; j++) w += s[j] < 128 ? .35f : 1; if (w <= width) continue;
                int at = i; while (at > start + 6 && !(stop.IndexOf(s[at - 1]) >= 0 && noHead.IndexOf(s[at]) < 0)) at--;
                if (at <= start + 6) { at = i; while (at > start + 1 && (noHead.IndexOf(s[at]) >= 0 || s[at - 1] == '「')) at--; }
                o += s.Substring(start, at - start).TrimEnd() + "\n"; start = at; i = at;
            }
            return o + s.Substring(start);
        }
        /// <summary>画面の高さ（1080×1920 を基準にした大きさ）。縦長の端末では 1920 より大きい。</summary>
        public static float Height = 1920;
        /// <summary>大きな立ち絵の置き場所。floor より下は会話などの枠に隠れる。縦長の端末ほど大きく見せる。</summary>
        public static RawImage Bust(Transform parent, float floor = 420, float roof = 260, float under = 0)
        {
            float h = Mathf.Clamp(Height - TopInset - BottomInset - floor - roof, 1920 - floor - roof, 2180 - floor - roof);
            var box = Rect(parent, "Bust").At(.5f, 0, 0, BottomInset + floor - under, 1080, h + under); box.gameObject.AddComponent<RectMask2D>(); return Pic(box, null);
        }
        /// <summary>縦長の人物はひざ上を大きく、竜のような横に広い絵は全体を見せる。close にすると、竜も顔と胸に寄せて、人物と並ぶ大きさにする（会話用）。</summary>
        public static void Show(RawImage pic, Texture2D t, float under = 0, bool close = false)
        {
            var box = (RectTransform)pic.transform.parent; box.gameObject.SetActive(t != null); if (t == null) return; pic.texture = t; float h = box.sizeDelta.y - under;
            bool tall = t.height > t.width * 1.3f; if (!tall && close) { float ch = h * 1.35f, cw = ch * t.width / t.height; pic.At(.5f, 1, cw * .08f, 0, cw, ch); return; } /* 竜の顔は、絵の左から42%にある */ var z = tall ? Fit(t, 1300, h * 1.516f) : Fit(t, 1060, h - 10); pic.At(.5f, tall ? 1 : 0, 0, tall ? 0 : under, z.x, z.y);
        }
        public static Vector2 Fit(Texture2D t, float w, float h) { float k = Mathf.Min(w / t.width, h / t.height); return new Vector2(t.width * k, t.height * k); }
        public static RawImage Pic(Transform parent, Texture tex) { var r = Rect(parent, "Pic"); var i = r.gameObject.AddComponent<RawImage>(); i.texture = tex; i.raycastTarget = false; return i; }
        public static Image PanelBox(Transform parent, float alpha = .97f, bool block = true) { return Img(parent, "panel", new Color(1, 1, 1, alpha), block); }
        public static Image Plate(Transform parent) { return Img(parent, "plate", new Color(1, 1, 1, .95f)); }
        /// <summary>色のついた札（名前・状態）。</summary>
        public static Text Tag(Transform parent, string s, int size, Color c, float ax, float ay, float x, float y, float w, float h) { var i = Img(parent, "tag", c).At(ax, ay, x, y, w, h); Img(i.transform, "tagrim", Color.white).Fill(); return Txt(i.transform, s, size, Color.white, TextAnchor.MiddleCenter, true).Fill(0, 2, 0, 0); }

        public static RectTransform ElementIcon(Transform parent, Element e, float size) { var i = Img(parent, "el" + (int)e, Color.white); i.rectTransform.sizeDelta = new Vector2(size, size); return i.rectTransform; }
        /// <summary>縦にスクロールする領域。戻り値の中に部品を置く。</summary>
        public static RectTransform Scroll(RectTransform area, float contentHeight)
        {
            var hit = area.gameObject.AddComponent<Image>(); hit.color = new Color(0, 0, 0, 0); area.gameObject.AddComponent<RectMask2D>(); var sr = area.gameObject.AddComponent<ScrollRect>(); var c = Rect(area, "Content"); c.anchorMin = new Vector2(0, 1); c.anchorMax = new Vector2(1, 1); c.pivot = new Vector2(.5f, 1); c.anchoredPosition = Vector2.zero; c.sizeDelta = new Vector2(0, contentHeight);
            sr.content = c; sr.viewport = area; sr.horizontal = false; sr.vertical = true; sr.scrollSensitivity = 40; return c;
        }
        public static void Clear(Transform t) { for (int i = t.childCount - 1; i >= 0; i--) { var c = t.GetChild(i); c.gameObject.SetActive(false); UnityEngine.Object.Destroy(c.gameObject); } }
        public static string Stars(int n, int max) { return new string('★', n) + new string('☆', max - n); }
        public static void Bar(Image fill, float ratio) { var r = fill.rectTransform; r.anchorMin = Vector2.zero; r.anchorMax = new Vector2(Mathf.Clamp01(ratio), 1); r.offsetMin = Vector2.zero; r.offsetMax = Vector2.zero; }

        static Text toast; static float toastTime;
        public static void Toast(string s) { if (toast == null) { var p = Img(Overlay, "plate", Color.white).At(.5f, .5f, 0, 330, 900, 130); toast = Txt(p.transform, "", 38, Cream).Fill(20, 0, 20, 0); } toast.transform.parent.SetAsLastSibling(); toast.text = s; toastTime = 1.8f; toast.transform.parent.gameObject.SetActive(true); }
        public static void Tick(float dt) { if (toastTime > 0 && (toastTime -= dt) <= 0) toast.transform.parent.gameObject.SetActive(false); }
    }

    /// <summary>キャラクターの顔写真を3Dモデルから撮る。</summary>
    public class Portraits
    {
        readonly Camera cam; readonly Transform root; readonly Dictionary<string, RenderTexture> cache = new Dictionary<string, RenderTexture>(); static readonly Vector3 Place = new Vector3(0, -400, 0);
        public Portraits()
        {
            root = new GameObject("PortraitStudio").transform; root.position = Place; var go = new GameObject("PortraitCamera"); go.transform.SetParent(root, false); cam = go.AddComponent<Camera>(); cam.enabled = false; cam.clearFlags = CameraClearFlags.SolidColor; cam.backgroundColor = new Color(0, 0, 0, 0); cam.fieldOfView = 24; cam.nearClipPlane = .1f; cam.farClipPlane = 40; cam.allowHDR = false; cam.allowMSAA = true;
        }
        public Texture Get(string id)
        {
            RenderTexture rt; if (cache.TryGetValue(id, out rt) && rt != null && rt.IsCreated()) return rt;
            if (rt == null) { rt = new RenderTexture(256, 256, 16, RenderTextureFormat.ARGB32) { antiAliasing = 4, name = "portrait_" + id }; rt.Create(); cache[id] = rt; }
            if (!queue.Contains(id)) queue.Add(id); return rt;
        }
        /// <summary>写真は1コマに1枚ずつ撮る（まとめて撮ると、画面が止まって見えるため）。</summary>
        public void Tick() { if (queue.Count == 0) return; var id = queue[0]; queue.RemoveAt(0); Shoot(id, cache[id]); }
        readonly List<string> queue = new List<string>();
        // 敵の写真の高さと距離。EnemyLook の順
        static readonly float[] FoeY = { .5f, .8f, .9f, .9f, 1.4f, 1.6f, 1.4f, 1.4f, .7f, .8f, .6f, .6f, .6f, .7f, .8f, .9f }, FoeDist = { 4, 5, 5, 5, 8, 9, 4, 8, 5, 5, 5, 5, 5, 5, 5, 5 };
        static readonly Element[] FoeColor = { Element.Water, Element.Wind, Element.Dark, Element.Dark, Element.Fire, Element.Wind, Element.Dark, Element.Dark, Element.Wind, Element.Fire, Element.Light, Element.Water, Element.Fire, Element.Light, Element.Water, Element.Fire };
        void Shoot(string id, RenderTexture rt)
        {
            Rig rig; float y, dist, turn = 16;
            var hero = Array.Find(Db.Heroes, h => h.id == id); var dragon = Db.Dragon(id);
            if (hero != null) { rig = Models.Hero(hero, root); y = 1.27f; dist = 2.55f; }
            else if (dragon != null) { rig = Models.Dragon(dragon, root); y = 1.75f; dist = 8.2f; turn = 32; }
            else { var e = Db.Enemy(id); rig = Models.Enemy(e, e.id == "guardian" ? Element.Light : e.id == "icedragon" ? Element.Water : FoeColor[(int)e.look], root); rig.root.localScale = Vector3.one; y = e.look == EnemyLook.Knight ? 1.45f : e.look == EnemyLook.Dragon ? 1.4f : FoeY[(int)e.look]; dist = e.look == EnemyLook.Knight ? 3.6f : e.look == EnemyLook.Dragon ? 8 : FoeDist[(int)e.look]; }
            rig.root.localRotation = Quaternion.Euler(0, 180 + turn, 0); for (int i = 0; i < 3; i++) RigAnim.Pose(rig, UnitState.Idle, 0, .4f, 0, 0, 1); if (hero != null) y = rig.head.position.y - root.position.y + .19f; cam.transform.localPosition = new Vector3(0, y + dist * .05f, -dist); cam.transform.localRotation = Quaternion.Euler(3, 0, 0);
            var shade = Shader.GetGlobalColor("_EldrakeShade"); var fog = Shader.GetGlobalVector("_EldrakeFog"); Shader.SetGlobalColor("_EldrakeShade", new Color(.72f, .7f, .9f)); Shader.SetGlobalVector("_EldrakeFog", new Vector4(900, 1000, 0, 0));
            cam.targetTexture = rt; cam.Render(); cam.targetTexture = null; Shader.SetGlobalColor("_EldrakeShade", shade); Shader.SetGlobalVector("_EldrakeFog", fog); rig.root.gameObject.SetActive(false); rig.Destroy();
        }
    }
}
