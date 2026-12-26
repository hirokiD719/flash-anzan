using System;

namespace Eldrake.Core
{
    /// <summary>地面の上の座標（x=右, y=奥）。UnityEngine に依存させないための小さなベクトル。</summary>
    public struct V2
    {
        public float x, y;
        public V2(float x, float y) { this.x = x; this.y = y; }
        public static readonly V2 Zero = new V2(0, 0);
        public float Length { get { return (float)Math.Sqrt(x * x + y * y); } }
        public V2 Normalized { get { float l = Length; return l < 1e-5f ? Zero : new V2(x / l, y / l); } }
        /// <summary>奥(+y)を0とし、右回りを正とする角度（ラジアン）。</summary>
        public float Angle { get { return (float)Math.Atan2(x, y); } }
        public static V2 FromAngle(float a) { return new V2((float)Math.Sin(a), (float)Math.Cos(a)); }
        public static float Dist(V2 a, V2 b) { return (a - b).Length; }
        public static float Dot(V2 a, V2 b) { return a.x * b.x + a.y * b.y; }
        public static V2 operator +(V2 a, V2 b) { return new V2(a.x + b.x, a.y + b.y); }
        public static V2 operator -(V2 a, V2 b) { return new V2(a.x - b.x, a.y - b.y); }
        public static V2 operator *(V2 a, float k) { return new V2(a.x * k, a.y * k); }
    }

    public static class M
    {
        public const float PI = 3.14159265f;
        public static float Clamp(float v, float lo, float hi) { return v < lo ? lo : v > hi ? hi : v; }
        public static float WrapAngle(float a)
        {
            while (a > PI) a -= 2 * PI;
            while (a < -PI) a += 2 * PI;
            return a;
        }
        public static float TurnTo(float from, float to, float maxStep)
        {
            return WrapAngle(from + Clamp(WrapAngle(to - from), -maxStep, maxStep));
        }
    }
}
