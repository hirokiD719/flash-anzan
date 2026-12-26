#ifndef ELDRAKE_TOON_INCLUDED
#define ELDRAKE_TOON_INCLUDED

#include "UnityCG.cginc"
#include "AutoLight.cginc"

sampler2D _MainTex;
fixed _Painted;             // 1=絵を貼った人物モデル（頂点カラーの rgb は、くぼみの暗さ）
fixed4 _Color;
fixed4 _Flash;              // rgb=色, a=強さ（被弾のときに光らせる）
fixed4 _EldrakeShade;       // 影の色（ステージごとに全体で設定）
fixed4 _EldrakeFogColor;
float4 _EldrakeFog;         // x=始まり, y=終わり

struct ToonIn { float4 vertex : POSITION; float3 normal : NORMAL; float4 tangent : TANGENT; fixed4 color : COLOR; float2 uv : TEXCOORD0; };

struct ToonV2F
{
    float4 pos : SV_POSITION;
    fixed4 color : COLOR0;
    float3 normal : TEXCOORD0;
    float3 view : TEXCOORD1;
    float depth : TEXCOORD2;
    SHADOW_COORDS(3)
    float2 uv : TEXCOORD4;
};

ToonV2F ToonVert(ToonIn v)
{
    ToonV2F o;
    UNITY_INITIALIZE_OUTPUT(ToonV2F, o);
    o.pos = UnityObjectToClipPos(v.vertex);
    o.color = v.color * _Color;
    o.uv = v.uv;
    o.normal = UnityObjectToWorldNormal(v.normal);
    float3 world = mul(unity_ObjectToWorld, v.vertex).xyz;
    o.view = _WorldSpaceCameraPos - world;
    o.depth = length(o.view);
    TRANSFER_SHADOW(o);
    return o;
}

fixed3 ApplyFog(fixed3 c, float depth)
{
    return lerp(c, _EldrakeFogColor.rgb, saturate((depth - _EldrakeFog.x) / max(0.01, _EldrakeFog.y - _EldrakeFog.x)));
}

fixed4 ToonFrag(ToonV2F i) : SV_Target
{
    float3 n = normalize(i.normal);
    float light = dot(n, normalize(_WorldSpaceLightPos0.xyz)) * 0.5 + 0.5;
    light = min(light, SHADOW_ATTENUATION(i) * 0.75 + 0.2);
    fixed3 base = i.color.rgb, shade = _EldrakeShade.rgb;
    if (_Painted > 0.5)
    {
        float ao = i.color.r;
        base = tex2D(_MainTex, i.uv).rgb * lerp(fixed3(0.62, 0.5, 0.62), fixed3(1, 1, 1), smoothstep(0.2, 1, ao));
        light *= lerp(0.8, 1, ao);
        shade = lerp(shade, fixed3(1, 0.93, 0.95), 0.22);
    }
    float ramp = smoothstep(0.46, 0.54, light);
    fixed3 c = base * lerp(shade, fixed3(1, 1, 1), ramp);
    float rim = pow(1 - saturate(dot(n, normalize(i.view))), 3);
    c += rim * ramp * 0.16;
    // 頂点カラーの a が 0 の部分は、影の影響を受けずに光る（目のハイライト・溶岩など）
    if (_Painted > 0.5 && i.color.g > 0.01)
    {
        // 金属や革のつや: くっきりした光の帯
        float s = smoothstep(0.955, 0.975, dot(normalize(i.normal), normalize(normalize(i.view) + _WorldSpaceLightPos0.xyz))) * ramp * i.color.g;
        c = lerp(c, min(fixed3(1, 1, 1), base * 1.5 + 0.35), s * 0.7);
    }
    c = lerp(base, c, i.color.a);
    c = lerp(c, _Flash.rgb, _Flash.a);
    return fixed4(ApplyFog(c, i.depth), 1);
}

float _Outline;
fixed4 _OutlineColor;

struct OutlineV2F { float4 pos : SV_POSITION; fixed4 color : COLOR0; float depth : TEXCOORD0; float2 uv : TEXCOORD1; };

OutlineV2F OutlineVert(ToonIn v)
{
    OutlineV2F o;
    // tangent に「なめらかな法線」を入れてあるので、角ばった形でも線がとぎれない
    float3 world = mul(unity_ObjectToWorld, v.vertex).xyz;
    float3 dir = mul((float3x3)unity_ObjectToWorld, v.tangent.xyz);
    world += dir / max(1e-4, length(dir)) * _Outline * v.tangent.w * lerp(1, 0.5, _Painted);
    o.pos = mul(UNITY_MATRIX_VP, float4(world, 1));
    o.color = fixed4(lerp(v.color.rgb * _Color.rgb, fixed3(1, 1, 1), _Painted) * _OutlineColor.rgb, 1);
    o.uv = v.uv;
    o.depth = length(_WorldSpaceCameraPos - world);
    return o;
}

fixed4 OutlineFrag(OutlineV2F i) : SV_Target
{
    fixed3 t = tex2D(_MainTex, i.uv).rgb;
    return fixed4(ApplyFog(i.color.rgb * lerp(fixed3(1, 1, 1), t * t * 1.4, _Painted), i.depth), 1);
}

#endif
