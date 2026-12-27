using UnityEditor;
using UnityEngine;

namespace Eldrake.EditorTools
{
    /// <summary>立ち絵（Resources/Illust）と画面の絵（Resources/Ui）は、縦横の比と透明なふちを保ったまま取りこむ。</summary>
    public class IllustImport : AssetPostprocessor
    {
        // 曲は長いので、メモリに広げず少しずつ読みながら鳴らす
        void OnPreprocessAudio()
        {
            var a = (AudioImporter)assetImporter; if (assetPath.Contains("/Resources/Voice/")) { a.forceToMono = true; return; } if (!assetPath.Contains("/Resources/Music/")) return;
            var q = a.defaultSampleSettings; q.loadType = AudioClipLoadType.Streaming; q.compressionFormat = AudioCompressionFormat.Vorbis; q.quality = .5f; a.defaultSampleSettings = q; a.loadInBackground = true;
        }
        void OnPreprocessTexture()
        {
            if (!assetPath.Contains("/Resources/Illust/") && !assetPath.Contains("/Resources/Ui/")) return;
            var t = (TextureImporter)assetImporter;
            t.npotScale = TextureImporterNPOTScale.None; t.mipmapEnabled = false; t.alphaIsTransparency = true; t.wrapMode = TextureWrapMode.Clamp; t.maxTextureSize = 2048;
        }
    }
}
