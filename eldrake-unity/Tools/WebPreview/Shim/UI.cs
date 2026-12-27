using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;

namespace UnityEngine
{
    public enum RenderMode { ScreenSpaceOverlay } public class Canvas : Behaviour { public RenderMode renderMode; internal static Canvas main; public Canvas() => main = this; public float scaleFactor => UI.UiSystem.Scale; }
}
namespace UnityEngine.EventSystems
{
    public class EventSystem : MonoBehaviour { public static EventSystem current; public EventSystem() => current = this; public bool IsPointerOverGameObject(int id) => UI.UiSystem.Over(id); } public class StandaloneInputModule : MonoBehaviour { }
}
namespace UnityEngine.UI
{
    public class Graphic : MonoBehaviour { public Color color = Color.white; public bool raycastTarget = true; public RectTransform rectTransform => (RectTransform)transform; }
    public class Image : Graphic { public enum Type { Simple, Sliced, Tiled, Filled } public enum FillMethod { Horizontal, Vertical, Radial90, Radial180, Radial360 } public Sprite sprite; public Type type; public FillMethod fillMethod; public float fillAmount = 1; public int fillOrigin; }
    public class RawImage : Graphic { public Texture texture; } public class Text : Graphic { public Font font; public string text = ""; public int fontSize; public TextAnchor alignment; public HorizontalWrapMode horizontalOverflow; public VerticalWrapMode verticalOverflow; public float lineSpacing = 1; }
    public class Outline : MonoBehaviour { public Color effectColor; public Vector2 effectDistance; }
    public class CanvasScaler : MonoBehaviour { public enum ScaleMode { ScaleWithScreenSize } public enum ScreenMatchMode { Expand } public ScaleMode uiScaleMode; public Vector2 referenceResolution; public ScreenMatchMode screenMatchMode; } public class GraphicRaycaster : MonoBehaviour { }
    public struct Navigation { public enum Mode { None } public Mode mode; } public class Selectable : MonoBehaviour { public enum Transition { None, ColorTint } public Transition transition = Transition.ColorTint; public Graphic targetGraphic; public Navigation navigation; }
    public class Button : Selectable { public class ClickedEvent { internal Action a; public void AddListener(Action x) => a += x; } public ClickedEvent onClick = new(); }
    public class RectMask2D : MonoBehaviour { } public class ScrollRect : MonoBehaviour { public RectTransform content, viewport; public bool horizontal = true, vertical = true; public float scrollSensitivity; internal float vel; }

    internal static class UiSystem
    {
        class Ptr { public int id; public Button btn; public ScrollRect scroll; public Vector2 start, last; public bool moved, over; } static readonly List<Ptr> ptrs = new(); internal static float Scale => MathF.Min(Screen.width / 1080f, Screen.height / 1920f); internal static bool Over(int id) => ptrs.Exists(p => p.id == id && p.over);
        internal static void Layout() { if (Canvas.main == null) return; var r = (RectTransform)Canvas.main.transform; float s = Scale; r.w = Screen.width / s; r.h = Screen.height / s; r.kx = r.ky = s; r.sx = Screen.width / 2f; r.sy = Screen.height / 2f; r.pivot = new(.5f, .5f); foreach (var k in r.kids) Lay((RectTransform)k, r); }
        static void Lay(RectTransform t, RectTransform p)
        {
            if (!t.gameObject.activeSelf) return; t.w = (t.anchorMax.x - t.anchorMin.x) * p.w + t.sizeDelta.x; t.h = (t.anchorMax.y - t.anchorMin.y) * p.h + t.sizeDelta.y; float ax = t.anchorMin.x + (t.anchorMax.x - t.anchorMin.x) * t.pivot.x, ay = t.anchorMin.y + (t.anchorMax.y - t.anchorMin.y) * t.pivot.y, lx = (ax - p.pivot.x) * p.w + t.anchoredPosition.x, ly = (ay - p.pivot.y) * p.h + t.anchoredPosition.y;
            t.sx = p.sx + lx * p.kx; t.sy = p.sy + ly * p.ky; t.kx = p.kx * t.localScale.x; t.ky = p.ky * t.localScale.y; var ks = t.kids; for (int i = 0; i < ks.Count; i++) Lay((RectTransform)ks[i], t);
        }
        static void Box(RectTransform t, out float x0, out float y0, out float x1, out float y1) { x0 = t.sx - t.pivot.x * t.w * t.kx; y0 = t.sy - t.pivot.y * t.h * t.ky; x1 = x0 + t.w * t.kx; y1 = y0 + t.h * t.ky; }
        static bool In(RectTransform t, Vector2 p) { Box(t, out var a, out var b, out var c, out var d); return p.x >= a && p.x <= c && p.y >= b && p.y <= d; }
        static Graphic Hit(Transform t, Vector2 p) { if (!t.gameObject.activeSelf) return null; var r = (RectTransform)t; if (t.GetComponent<RectMask2D>() is { } && !In(r, p)) return null; for (int i = t.kids.Count - 1; i >= 0; i--) { var h = Hit(t.kids[i], p); if (h is not null) return h; } var g = t.GetComponent<Graphic>(); return g is not null && g.raycastTarget && In(r, p) ? g : null; }
        static T Up<T>(Transform t) where T : Component { for (; t is not null; t = t.parent) { var c = t.GetComponent<T>(); if (c is not null) return c; } return null; }
        internal static void Pointer(int id, int kind, Vector2 p)
        {
            var q = ptrs.Find(x => x.id == id); if (Canvas.main == null) return;
            if (kind == 0) { ptrs.RemoveAll(x => x.id == id); Layout(); var g = Hit(Canvas.main.transform, p); q = new Ptr { id = id, start = p, last = p, over = g is not null }; if (g is not null) { q.btn = Up<Button>(g.transform); q.scroll = Up<ScrollRect>(g.transform); } ptrs.Add(q); return; }
            if (q == null) return; if ((p - q.start).magnitude > 14 * Scale * 1.6f && q.scroll is not null) q.moved = true;
            if (q.moved && q.scroll is not null && !q.scroll.dead) { float d = (p.y - q.last.y) / Scale; q.scroll.content.anchoredPosition += new Vector2(0, d); q.scroll.vel = d * 60; Clamp(q.scroll); } q.last = p; if (kind != 2) return; ptrs.Remove(q);
            if (q.btn is not null && !q.btn.dead && !q.moved && In((RectTransform)q.btn.transform, p)) pending.Add(q.btn);
        }
        static readonly List<Button> pending = new(); static void Clamp(ScrollRect s) { var c = s.content; var v = (RectTransform)s.transform; c.anchoredPosition = new(0, Mathf.Clamp(c.anchoredPosition.y, 0, Mathf.Max(0, c.sizeDelta.y - v.h))); }
        internal static void Tick(float dt) { foreach (var b in pending.ToArray()) if (!b.dead) b.onClick.a?.Invoke(); pending.Clear(); }

        const int S = 24; static float[] buf = new float[S * 256]; static int n; static readonly List<string> texts = new();
        internal static void Paint() { if (Canvas.main == null) return; n = 0; texts.Clear(); Walk(Canvas.main.transform, 0, 0, Screen.width, Screen.height); Js.Ui(MemoryMarshal.AsBytes(buf.AsSpan(0, n * S)), n, texts.ToArray()); }
        static float Turn(RectTransform r) { var q = r.localRotation; return -2 * MathF.Atan2(q.z, q.w); }      // 画像だけ、中心で回せる
        static void Walk(Transform t, float cx0, float cy0, float cx1, float cy1)
        {
            if (!t.gameObject.activeSelf) return; var r = (RectTransform)t; var cs = t.gameObject.comps; Graphic g = null; Outline o = null; bool mask = false; for (int i = 1; i < cs.Count; i++) { if (cs[i] is Graphic x) g = x; else if (cs[i] is Outline y) o = y; else if (cs[i] is RectMask2D) mask = true; }
            Box(r, out var x0, out var y0, out var x1, out var y1); if (mask) { cx0 = MathF.Max(cx0, x0); cy0 = MathF.Max(cy0, y0); cx1 = MathF.Min(cx1, x1); cy1 = MathF.Min(cy1, y1); }
            bool any = MathF.Max(x0, x1) > cx0 && MathF.Min(x0, x1) < cx1 && y1 > cy0 && y0 < cy1 || g is Text;
            if (g is not null && g.color.a > .003f && any && r.kx != 0 && r.ky != 0)
            {
                var c = g.color; float dim = 1; foreach (var p in ptrs) if (p.btn is not null && ReferenceEquals(p.btn.gameObject, t.gameObject) && p.btn.transition != Selectable.Transition.None) dim = .78f; if ((n + 1) * S > buf.Length) Array.Resize(ref buf, buf.Length * 2); int k = n * S; Array.Clear(buf, k, S); buf[k + 1] = x0; buf[k + 2] = y0; buf[k + 3] = x1; buf[k + 4] = y1; buf[k + 5] = c.r * dim; buf[k + 6] = c.g * dim; buf[k + 7] = c.b * dim; buf[k + 8] = c.a; buf[k + 9] = cx0; buf[k + 10] = cy0; buf[k + 11] = cx1; buf[k + 12] = cy1;
                if (g is Text tx) { if (tx.text != "") { buf[k] = 2; buf[k + 13] = tx.fontSize * r.kx; buf[k + 14] = (int)tx.alignment; buf[k + 15] = (tx.horizontalOverflow == HorizontalWrapMode.Wrap ? 1 : 0) + (tx.font is not null && tx.font.name.StartsWith("Kaisei") ? 2 : 0); buf[k + 16] = tx.lineSpacing; buf[k + 17] = texts.Count; if (o is not null) { buf[k + 18] = o.effectDistance.x * r.kx; buf[k + 19] = o.effectColor.r; buf[k + 20] = o.effectColor.g; buf[k + 21] = o.effectColor.b; buf[k + 22] = o.effectColor.a; } buf[k + 23] = r.ky / r.kx; texts.Add(tx.text); n++; } }
                else if (g is Image im) { buf[k] = 1; buf[k + 13] = im.sprite is null ? 0 : im.sprite.tex.id; buf[k + 14] = im.type == Image.Type.Sliced && im.sprite is not null ? im.sprite.border.x : 0; buf[k + 15] = im.type == Image.Type.Filled ? (im.fillMethod == Image.FillMethod.Vertical ? 1 : 2) : 0; buf[k + 16] = im.fillAmount; buf[k + 17] = Scale * (r.kx / Scale); buf[k + 18] = Turn(r); n++; }
                else if (g is RawImage ri && ri.texture is not null) { buf[k] = 3; buf[k + 13] = ri.texture.id; buf[k + 18] = Turn(r); n++; }
            }
            var ks = t.kids; for (int i = 0; i < ks.Count; i++) Walk(ks[i], cx0, cy0, cx1, cy1);
        }
    }
}
