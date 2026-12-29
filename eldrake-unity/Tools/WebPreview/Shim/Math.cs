using System;
namespace UnityEngine
{
    public struct Vector2
    { public static Vector2 Lerp(Vector2 a, Vector2 b, float t) { t = Mathf.Clamp01(t); return new(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t); } public static Vector2 Min(Vector2 a, Vector2 b) => new(MathF.Min(a.x, b.x), MathF.Min(a.y, b.y)); public static Vector2 Max(Vector2 a, Vector2 b) => new(MathF.Max(a.x, b.x), MathF.Max(a.y, b.y));
        public float x, y; public Vector2(float x, float y) { this.x = x; this.y = y; }
        public static Vector2 zero => new(0, 0); public static Vector2 one => new(1, 1);
        public float magnitude => MathF.Sqrt(x * x + y * y); public Vector2 normalized { get { float m = magnitude; return m < 1e-5f ? zero : new(x / m, y / m); } }
        public static Vector2 ClampMagnitude(Vector2 v, float m) => v.magnitude > m ? v.normalized * m : v;
        public static Vector2 operator +(Vector2 a, Vector2 b) => new(a.x + b.x, a.y + b.y); public static Vector2 operator -(Vector2 a, Vector2 b) => new(a.x - b.x, a.y - b.y);
        public static Vector2 operator *(Vector2 a, float k) => new(a.x * k, a.y * k); public static Vector2 operator /(Vector2 a, float k) => new(a.x / k, a.y / k);
        public static implicit operator Vector2(Vector3 v) => new(v.x, v.y); public static implicit operator Vector3(Vector2 v) => new(v.x, v.y, 0);
    }
    public struct Vector3
    { public static Vector3 Min(Vector3 a, Vector3 b) => new(MathF.Min(a.x, b.x), MathF.Min(a.y, b.y), MathF.Min(a.z, b.z)); public static Vector3 Max(Vector3 a, Vector3 b) => new(MathF.Max(a.x, b.x), MathF.Max(a.y, b.y), MathF.Max(a.z, b.z));
        public float x, y, z; public Vector3(float x, float y, float z) { this.x = x; this.y = y; this.z = z; }
        public static Vector3 zero => new(0, 0, 0); public static Vector3 one => new(1, 1, 1); public static Vector3 up => new(0, 1, 0); public static Vector3 down => new(0, -1, 0); public static Vector3 forward => new(0, 0, 1);
        public float sqrMagnitude => x * x + y * y + z * z; public float magnitude => MathF.Sqrt(sqrMagnitude); public Vector3 normalized { get { float m = magnitude; return m < 1e-5f ? zero : this / m; } }
        public static float Dot(Vector3 a, Vector3 b) => a.x * b.x + a.y * b.y + a.z * b.z; public static Vector3 Cross(Vector3 a, Vector3 b) => new(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
        public static Vector3 Lerp(Vector3 a, Vector3 b, float t) => LerpUnclamped(a, b, Mathf.Clamp01(t)); public static Vector3 LerpUnclamped(Vector3 a, Vector3 b, float t) => a + (b - a) * t;
        public static Vector3 operator +(Vector3 a, Vector3 b) => new(a.x + b.x, a.y + b.y, a.z + b.z); public static Vector3 operator -(Vector3 a, Vector3 b) => new(a.x - b.x, a.y - b.y, a.z - b.z); public static Vector3 operator -(Vector3 a) => new(-a.x, -a.y, -a.z);
        public static Vector3 operator *(Vector3 a, float k) => new(a.x * k, a.y * k, a.z * k); public static Vector3 operator *(float k, Vector3 a) => a * k; public static Vector3 operator /(Vector3 a, float k) => new(a.x / k, a.y / k, a.z / k);
    }
    public struct Vector4 { public float x, y, z, w; public Vector4(float x, float y, float z, float w) { this.x = x; this.y = y; this.z = z; this.w = w; } public static Vector4 zero => default; }
    public struct Quaternion
    {
        public float x, y, z, w; public Quaternion(float x, float y, float z, float w) { this.x = x; this.y = y; this.z = z; this.w = w; } public static Quaternion identity => new(0, 0, 0, 1);
        public static Quaternion AngleAxis(float deg, Vector3 a) { float h = deg * Mathf.Deg2Rad / 2, s = MathF.Sin(h); a = a.normalized; return new(a.x * s, a.y * s, a.z * s, MathF.Cos(h)); }
        // Unity の順番: Z → X → Y
        public static Quaternion Euler(float x, float y, float z) { float r = Mathf.Deg2Rad / 2; float sx = MathF.Sin(x * r), cx = MathF.Cos(x * r), sy = MathF.Sin(y * r), cy = MathF.Cos(y * r), sz = MathF.Sin(z * r), cz = MathF.Cos(z * r); return new Quaternion(0, sy, 0, cy) * new Quaternion(sx, 0, 0, cx) * new Quaternion(0, 0, sz, cz); }
        public static Quaternion Euler(Vector3 e) => Euler(e.x, e.y, e.z);
        public static Quaternion operator *(Quaternion a, Quaternion b) => new(a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, a.w * b.y + a.y * b.w + a.z * b.x - a.x * b.z, a.w * b.z + a.z * b.w + a.x * b.y - a.y * b.x, a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z);
        public static Vector3 operator *(Quaternion q, Vector3 v) { var u = new Vector3(q.x, q.y, q.z); var t = Vector3.Cross(u, v) * 2; return v + t * q.w + Vector3.Cross(u, t); }
        Quaternion Norm() { float m = MathF.Sqrt(x * x + y * y + z * z + w * w); return m < 1e-9f ? identity : new(x / m, y / m, z / m, w / m); } public Quaternion Inv() => new(-x, -y, -z, w); public static Quaternion Inverse(Quaternion q) => q.Inv(); public static float Angle(Quaternion a, Quaternion b) => 2 * MathF.Acos(MathF.Min(1, MathF.Abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w))) * Mathf.Rad2Deg;
        public static Quaternion Slerp(Quaternion a, Quaternion b, float t)
        {
            t = Mathf.Clamp01(t); if (t >= 1) return b; if (t <= 0) return a; float d = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w; if (d < 0) { b = new(-b.x, -b.y, -b.z, -b.w); d = -d; } float ka = 1 - t, kb = t; if (d < .9995f) { float th = MathF.Acos(d), s = MathF.Sin(th); ka = MathF.Sin(ka * th) / s; kb = MathF.Sin(kb * th) / s; }
            return new Quaternion(a.x * ka + b.x * kb, a.y * ka + b.y * kb, a.z * ka + b.z * kb, a.w * ka + b.w * kb).Norm();
        }
        public static Quaternion FromToRotation(Vector3 a, Vector3 b) { a = a.normalized; b = b.normalized; float d = Vector3.Dot(a, b); if (d < -.99999f) { var ax = Vector3.Cross(a, MathF.Abs(a.x) < .9f ? new Vector3(1, 0, 0) : Vector3.up); return AngleAxis(180, ax); } var c = Vector3.Cross(a, b); return new Quaternion(c.x, c.y, c.z, 1 + d).Norm(); }
        public static Quaternion LookRotation(Vector3 f) { f = f.normalized; float yaw = MathF.Atan2(f.x, f.z) * Mathf.Rad2Deg, pitch = -MathF.Asin(Mathf.Clamp(f.y, -1, 1)) * Mathf.Rad2Deg; return Euler(pitch, yaw, 0); }
    }
    public struct Matrix4x4 { internal Vector3 t; public static Matrix4x4 Translate(Vector3 v) => new() { t = v }; } public struct Bounds { public Bounds(Vector3 c, Vector3 s) { } } public struct BoneWeight { public int boneIndex0, boneIndex1; public float weight0, weight1; }
    public struct Color
    { public static Color black => new(0, 0, 0, 1);
        public float r, g, b, a; public Color(float r, float g, float b, float a = 1) { this.r = r; this.g = g; this.b = b; this.a = a; } public static Color white => new(1, 1, 1, 1);
        public static Color Lerp(Color x, Color y, float t) { t = Mathf.Clamp01(t); return new(x.r + (y.r - x.r) * t, x.g + (y.g - x.g) * t, x.b + (y.b - x.b) * t, x.a + (y.a - x.a) * t); }
        public static bool operator ==(Color x, Color y) => MathF.Abs(x.r - y.r) + MathF.Abs(x.g - y.g) + MathF.Abs(x.b - y.b) + MathF.Abs(x.a - y.a) < 1e-4f; public static bool operator !=(Color x, Color y) => !(x == y);
    }
    public struct Color32
    {
        public byte r, g, b, a; public Color32(byte r, byte g, byte b, byte a) { this.r = r; this.g = g; this.b = b; this.a = a; }
        public static implicit operator Color(Color32 c) => new(c.r / 255f, c.g / 255f, c.b / 255f, c.a / 255f); public static implicit operator Color32(Color c) => new((byte)(Mathf.Clamp01(c.r) * 255), (byte)(Mathf.Clamp01(c.g) * 255), (byte)(Mathf.Clamp01(c.b) * 255), (byte)(Mathf.Clamp01(c.a) * 255));
    }
    public struct Rect { public float x, y, width, height; public Rect(float x, float y, float w, float h) { this.x = x; this.y = y; width = w; height = h; } public float yMin => y; public float yMax => y + height; }
    public static class Mathf
    { public static float Repeat(float t, float l) => t - MathF.Floor(t / l) * l;
        public const float PI = MathF.PI, Deg2Rad = PI / 180, Rad2Deg = 180 / PI; public static float Sin(float v) => MathF.Sin(v); public static float Cos(float v) => MathF.Cos(v); public static float Sqrt(float v) => MathF.Sqrt(v); public static float Pow(float a, float b) => MathF.Pow(a, b); public static float Exp(float v) => MathF.Exp(v); public static float Atan2(float y, float x) => MathF.Atan2(y, x);
        public static float Abs(float v) => MathF.Abs(v); public static int Abs(int v) => Math.Abs(v); public static float Sign(float v) => v >= 0 ? 1 : -1; public static float Min(float a, float b) => a < b ? a : b; public static float Max(float a, float b) => a > b ? a : b; public static int Min(int a, int b) => a < b ? a : b; public static int Max(int a, int b) => a > b ? a : b;
        public static float Clamp(float v, float a, float b) => v < a ? a : v > b ? b : v; public static int Clamp(int v, int a, int b) => v < a ? a : v > b ? b : v; public static float Clamp01(float v) => Clamp(v, 0, 1); public static float Lerp(float a, float b, float t) => a + (b - a) * Clamp01(t); public static float MoveTowards(float a, float b, float d) => Abs(b - a) <= d ? b : a + Sign(b - a) * d;
        public static int RoundToInt(float v) => (int)MathF.Round(v); public static int FloorToInt(float v) => (int)MathF.Floor(v); public static int CeilToInt(float v) => (int)MathF.Ceiling(v);
    }
    public static class Random { static readonly System.Random r = new(1); public static float value => (float)r.NextDouble(); public static int Range(int a, int b) => b <= a ? a : a + (int)Mathf.Min(b - a - 1, value * (b - a)); public static float Range(float a, float b) => a + (b - a) * value; }
}
