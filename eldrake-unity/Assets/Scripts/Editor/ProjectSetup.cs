using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace Eldrake.EditorTools
{
    /// <summary>プロジェクトを最初に開いたときに、縦画面などの設定とシーンを自動で用意する。</summary>
    [InitializeOnLoad]
    public static class ProjectSetup
    {
        const string ScenePath = "Assets/Scenes/Main.unity";
        static ProjectSetup() { EditorApplication.delayCall += () => { if (!EditorApplication.isPlayingOrWillChangePlaymode && !File.Exists(ScenePath)) Setup(); }; }

        [MenuItem("Eldrake/プロジェクト設定をやり直す")]
        public static void Setup()
        {
            PlayerSettings.companyName = "Eldrake"; PlayerSettings.productName = "エルドレイク"; PlayerSettings.colorSpace = ColorSpace.Gamma;
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.Portrait; PlayerSettings.defaultScreenWidth = 540; PlayerSettings.defaultScreenHeight = 960; PlayerSettings.fullScreenMode = FullScreenMode.Windowed;
            PlayerSettings.applicationIdentifier = "com.example.eldrake";
            Directory.CreateDirectory("Assets/Scenes"); var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single); EditorSceneManager.SaveScene(scene, ScenePath);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) }; AssetDatabase.SaveAssets(); Debug.Log("エルドレイク: 準備ができました。Game ビューを縦長（1080x1920）にして、再生ボタンを押してください。");
        }

        [MenuItem("Eldrake/セーブデータを消す")] public static void ClearSave() { PlayerPrefs.DeleteAll(); PlayerPrefs.Save(); Debug.Log("セーブデータを消しました。"); }
        [MenuItem("Eldrake/ビルド/Android (APK)")] public static void Android() { Build(BuildTarget.Android, "Build/Android/eldrake.apk"); }
        [MenuItem("Eldrake/ビルド/iOS (Xcode)")] public static void Ios() { Build(BuildTarget.iOS, "Build/iOS"); }
        [MenuItem("Eldrake/ビルド/WebGL")] public static void Web() { Build(BuildTarget.WebGL, "Build/WebGL"); }

        static void Build(BuildTarget target, string path)
        {
            if (!File.Exists(ScenePath)) Setup(); Directory.CreateDirectory(Path.GetDirectoryName(path)); var report = BuildPipeline.BuildPlayer(new[] { ScenePath }, path, target, BuildOptions.None);
            if (report.summary.result != BuildResult.Succeeded) throw new System.Exception("ビルドに失敗しました"); Debug.Log("ビルド完了: " + path);
        }
    }
}
