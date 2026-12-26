using UnityEditor;
using UnityEngine;

namespace Eldrake.EditorTools
{
    /// <summary>立ち絵（Resources/Illust）は、縦横の比と透明なふちを保ったまま取りこむ。</summary>
    public class IllustImport : AssetPostprocessor
    {
        void OnPreprocessTexture()
        {
            if (!assetPath.Contains("/Resources/Illust/")) return;
            var t = (TextureImporter)assetImporter;
            t.npotScale = TextureImporterNPOTScale.None; t.mipmapEnabled = false; t.alphaIsTransparency = true; t.wrapMode = TextureWrapMode.Clamp; t.maxTextureSize = 2048;
        }
    }
}
