// キャラクター用のアニメ調シェーダー（2段階の影 + 輪郭線）
Shader "Eldrake/Toon"
{
    Properties
    {
        _MainTex ("Texture", 2D) = "white" {}
        _Painted ("Painted character", Float) = 0
        _Color ("Color", Color) = (1,1,1,1)
        _Flash ("Flash", Color) = (1,1,1,0)
        _Outline ("Outline width", Float) = 0.022
        _OutlineColor ("Outline tint", Color) = (0.28,0.2,0.3,1)
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "Queue"="Geometry" }
        Pass
        {
            Tags { "LightMode"="ForwardBase" }
            CGPROGRAM
            #pragma vertex ToonVert
            #pragma fragment ToonFrag
            #pragma multi_compile_fwdbase nolightmap nodirlightmap nodynlightmap novertexlight
            #include "ToonCommon.cginc"
            ENDCG
        }
        Pass
        {
            Name "OUTLINE"
            Cull Front
            CGPROGRAM
            #pragma vertex OutlineVert
            #pragma fragment OutlineFrag
            #include "ToonCommon.cginc"
            ENDCG
        }
        UsePass "Legacy Shaders/VertexLit/SHADOWCASTER"
    }
}
