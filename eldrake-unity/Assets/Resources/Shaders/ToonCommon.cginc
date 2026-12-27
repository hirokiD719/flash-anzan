#ifndef ELDRAKE_TOON_INCLUDED
#define ELDRAKE_TOON_INCLUDED

#include "UnityCG.cginc"
#include "AutoLight.cginc"

sampler2D _MainTex;
fixed _Painted;             // 1=絵を貼った人物モデル（頂点カラーは r=くぼみの暗さ g=つや b=種類 a=影の強さ）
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

// 人物の質感。k: 0=布 1/3=肌 2/3=髪 1=金属。v=(くぼみの暗さ, つや, 種類, 影の強さ)
float3 EldToon(float3 b,float4 v,float3 n,float3 e,float3 l,float sh,float3 shade){
float skin=1.0-smoothstep(0.1,0.2,abs(v.z-0.333)),hair=1.0-smoothstep(0.1,0.2,abs(v.z-0.667)),metal=smoothstep(0.8,0.95,v.z),cloth=1.0-max(skin,max(hair,metal));
float ao=v.x,nl=dot(n,l)*0.5+0.5,nv=clamp(dot(n,e),0.0,1.0),f=1.0-nv,lum=dot(b,float3(0.3,0.59,0.11));
float d=min(nl,lerp(sh*0.75+0.2,sh*0.5+0.5,skin))*lerp(0.82,1.0,ao);
float r=smoothstep(0.43,0.51,d),r2=smoothstep(0.52,0.74,d);
float3 sat=b*lerp(float3(1.0,1.0,1.0),b/max(0.08,max(b.r,max(b.g,b.b))),0.45);
float3 dk=sat*lerp(shade,float3(1.0,1.0,1.0),0.3)*float3(0.98,0.9,1.0);
dk=lerp(dk,b*float3(0.97,0.77,0.74),skin);dk=lerp(dk,sat*float3(0.70,0.60,0.74),hair);
float3 c=lerp(dk,b*lerp(float3(0.95,0.94,0.97),float3(1.05,1.04,1.01),r2),r);
c+=sat*float3(0.16,0.03,0.0)*r*(1.0-r)*4.0*(0.35+0.65*skin);
c*=lerp(lerp(float3(0.86,0.84,0.95),float3(1.04,1.03,1.0),n.y*0.5+0.5),float3(1.0,1.0,1.0),skin*0.8);
c*=lerp(float3(0.55,0.42,0.56),float3(1.0,1.0,1.0),smoothstep(0.15,0.95,ao));
float3 h=normalize(e+l);float nh=dot(n,h);
float z=n.y-e.y*0.9-0.40+sin(atan2(n.x,n.z)*34.0)*0.022+sin(atan2(n.x,n.z)*13.0)*0.03;
float ring=smoothstep(0.12,0.05,abs(z))*smoothstep(0.25,0.55,nv)*(0.35+0.65*r);
c=lerp(c,min(float3(1.0,1.0,1.0),b*1.35+0.22),ring*0.6*hair);c+=b*smoothstep(0.05,0.75,n.y)*r*0.10*hair;
float3 q=reflect(-e,n);float y=q.y+q.x*0.18;
float3 env=lerp(float3(0.40,0.36,0.52),float3(0.78,0.76,0.88),smoothstep(-0.75,-0.08,y));env=lerp(env,float3(0.52,0.48,0.62),smoothstep(-0.08,0.02,y));env=lerp(env,float3(1.22,1.18,1.12),smoothstep(0.08,0.42,y));env=lerp(env,float3(0.92,0.94,1.04),smoothstep(0.55,0.95,y));
float3 m=b*env*lerp(0.80,1.06,r)*lerp(float3(0.6,0.48,0.6),float3(1.0,1.0,1.0),smoothstep(0.15,0.95,ao));m+=(b*0.6+0.4)*smoothstep(0.93,0.965,nh)*r*0.75;c=lerp(c,m,metal);
c=lerp(c,min(float3(1.0,1.0,1.0),b*1.35+0.18),smoothstep(0.90,0.97,nh)*r*v.y*0.55*cloth);
float rim=smoothstep(0.60,0.80,f)*smoothstep(-0.35,0.45,n.y+0.35*dot(n,l))*(0.4+0.6*r);
c+=(b*0.55+float3(0.42,0.40,0.36))*rim*lerp(0.34,0.16,skin)*smoothstep(1.0,0.996,n.y);
c=lerp(float3(dot(c,float3(0.3,0.59,0.11))),c,1.10);return lerp(b,c,v.w);}

fixed4 ToonFrag(ToonV2F i) : SV_Target
{
    float3 n = normalize(i.normal);
    float atten = SHADOW_ATTENUATION(i);
    if (_Painted > 0.5)
    {
        float3 p = EldToon(tex2D(_MainTex, i.uv).rgb, i.color, n, normalize(i.view), normalize(_WorldSpaceLightPos0.xyz), atten, _EldrakeShade.rgb);
        return fixed4(ApplyFog(lerp(p, _Flash.rgb, _Flash.a), i.depth), 1);
    }
    float light = dot(n, normalize(_WorldSpaceLightPos0.xyz)) * 0.5 + 0.5;
    light = min(light, atten * 0.75 + 0.2);
    fixed3 base = i.color.rgb, shade = _EldrakeShade.rgb;
    float ramp = smoothstep(0.46, 0.54, light);
    fixed3 c = base * lerp(shade, fixed3(1, 1, 1), ramp);
    float rim = pow(1 - saturate(dot(n, normalize(i.view))), 3);
    c += rim * ramp * 0.16;
    // 頂点カラーの a が 0 の部分は、影の影響を受けずに光る（溶岩など）
    c = lerp(base, c, i.color.a);
    c = lerp(c, _Flash.rgb, _Flash.a);
    return fixed4(ApplyFog(c, i.depth), 1);
}

float _Outline;
fixed4 _OutlineColor;

struct OutlineV2F { float4 pos : SV_POSITION; fixed4 color : COLOR0; float kind : TEXCOORD2; float depth : TEXCOORD0; float2 uv : TEXCOORD1; };

OutlineV2F OutlineVert(ToonIn v)
{
    OutlineV2F o;
    // tangent に「なめらかな法線」を入れてあるので、角ばった形でも線がとぎれない
    float3 world = mul(unity_ObjectToWorld, v.vertex).xyz;
    float3 dir = mul((float3x3)unity_ObjectToWorld, v.tangent.xyz);
    // 人物の線は、遠くても近くても同じくらいの細さに見せる。少し奥へ置き、内側の細かい線を減らす
    float3 away = world - _WorldSpaceCameraPos; float dist = length(away);
    world += dir / max(1e-4, length(dir)) * v.tangent.w * lerp(_Outline, clamp(dist * 0.0014, 0.0035, 0.017), _Painted);
    world += away / max(1e-3, dist) * 0.012 * _Painted;
    o.pos = mul(UNITY_MATRIX_VP, float4(world, 1));
    o.color = fixed4(v.color.rgb * _Color.rgb * _OutlineColor.rgb, 1);
    o.kind = v.color.b;
    o.uv = v.uv;
    o.depth = length(_WorldSpaceCameraPos - world);
    return o;
}

fixed4 OutlineFrag(OutlineV2F i) : SV_Target
{
    fixed3 t = tex2D(_MainTex, i.uv).rgb;
    fixed3 k = abs(i.kind - 0.333) < 0.15 ? t * fixed3(0.62, 0.33, 0.30) : t * t * fixed3(0.42, 0.27, 0.36);
    return fixed4(ApplyFog(lerp(i.color.rgb, k, _Painted), i.depth), 1);
}

#endif
