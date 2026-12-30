using System;
using System.Linq;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace Eldrake.Game
{
    /// <summary>ゲームの入口。どのシーンで再生しても、ここから全部が作られる。</summary>
    public class App : MonoBehaviour
    {
        const string SaveKey = "eldrake.save";
        public static App I; public SaveData save; public Camera cam; public Light sun; public Portraits portraits; public BattleView battle; Screens screens; QuestDef quest; bool hard; int lastW, lastH;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Boot() { if (I != null) return; var go = new GameObject("Eldrake"); DontDestroyOnLoad(go); go.AddComponent<App>(); }

        void Awake()
        {
            I = this; Application.targetFrameRate = 60; Screen.sleepTimeout = SleepTimeout.NeverSleep; QualitySettings.shadowDistance = 60; Load();
            // シーンにもともとあるカメラとライトは使わない
            foreach (var c in Camera.allCameras) c.gameObject.SetActive(false); foreach (var g in SceneManager.GetActiveScene().GetRootGameObjects()) foreach (var l in g.GetComponentsInChildren<Light>()) l.gameObject.SetActive(false);
            var cg = new GameObject("Main Camera"); cg.tag = "MainCamera"; cam = cg.AddComponent<Camera>(); cam.clearFlags = CameraClearFlags.SolidColor; cam.nearClipPlane = .3f; cam.farClipPlane = 90; cam.allowHDR = false; cam.allowMSAA = true; cg.AddComponent<AudioListener>();
            var lg = new GameObject("Sun"); sun = lg.AddComponent<Light>(); sun.type = LightType.Directional; sun.shadows = LightShadows.Soft; sun.shadowStrength = 1; sun.transform.rotation = Quaternion.Euler(50, 28, 0); sun.intensity = 1;
            gameObject.AddComponent<Sound>(); Sound.SetMuted(save.muted); Sound.SetVoice(save.voiceOff, save.voiceDown); Ui.Init(); portraits = new Portraits(); screens = new Screens(this); Day(); screens.Boot();
        }

        void Load()
        {
            try { var s = PlayerPrefs.GetString(SaveKey, ""); if (s != "") save = JsonUtility.FromJson<SaveData>(s); } catch (Exception e) { Debug.LogWarning("セーブを読めませんでした: " + e.Message); }
            if (save == null) save = SaveData.NewGame(); save.Repair();
        }
        public void Save() { PlayerPrefs.SetString(SaveKey, JsonUtility.ToJson(save)); PlayerPrefs.Save(); }
        /// <summary>日付が変わっていたら、今日のミッションと本日2倍を新しくする。</summary>
        public void Day() { if (save.NewDay((DateTime.Now.Date - new DateTime(2024, 1, 1)).Days)) Save(); }
        public void ResetSave() { save = SaveData.NewGame(); Sound.SetMuted(save.muted); Sound.SetVoice(false, 0); Day(); Save(); }
        public void ToggleMute() { save.muted = !save.muted; Sound.SetMuted(save.muted); Save(); }

        public void SetVoice(bool off, int down) { save.voiceOff = off; save.voiceDown = Mathf.Clamp(down, 0, 4); Sound.SetVoice(save.voiceOff, save.voiceDown); Save(); }

        void Update()
        {
            float dt = Mathf.Min(Time.deltaTime, .1f); if (Screen.width != lastW || Screen.height != lastH) { lastW = Screen.width; lastH = Screen.height; Ui.UpdateInsets(); }
            if (battle != null) { battle.Tick(dt); if (battle != null) battle.TickLater(dt); } else screens.Tick(dt);
            portraits.Tick(); Ui.Tick(dt);
        }

        /// <summary>ブラウザ版だけが使う。人物や舞台のデータがまだ届いていなければ、届いてから続きをする。Unity では、いつもすぐに続ける。</summary>
        public static Func<string, Action, bool> Loader;
        /// <summary>贈り物コードの入力をひらく。入れられない端末では null で、設定にボタンも出ない。</summary>
        public static Action AskGift;
        /// <summary>本物と確かめられたコードの贈り物を、プレゼント箱に入れる。</summary>
        public void Gift(string id, int gems) { if (Presents.IsAll(id)) { int n = Presents.All(save, id, gems, new System.Random()); if (n > 0) { Save(); screens.Gifted(); } Ui.Toast(n > 0 ? "仲間と竜と装備が、全部そろいました" : "もう、全部そろっています"); return; } bool ok = Presents.Code(save, id, gems); if (ok) { Save(); screens.Gifted(); } Ui.Toast(ok ? "プレゼント箱に、竜晶石" + gems.ToString("#,0") + "個がとどきました" : "このコードは、もう使っています"); }
        public static void Need(string models, Action then) { if (Loader == null || Loader(models, then)) then(); }
        public const string Stages = "set0 sky0 set1 sky1 set2 sky2 set3 sky3 set4 sky4 set5 sky5 set6 sky6 set7 sky7 set8 sky8 set9 sky9 set10 sky10 set11 sky11 set12 sky12";
        public static string Foes(QuestDef q) { return string.Join(" ", q.rooms.SelectMany(r => r.waves).SelectMany(w => w).Distinct().Select(id => Models.File(Db.Enemy(id))).ToArray()); }
        string Fighters(QuestDef q) { return Foes(q) + " " + string.Join(" ", save.party.SelectMany(id => new[] { id, save.Hero(id).dragon, Models.RelicFile(Charms.GearOf(save, save.Hero(id)).relic) }).Concat(new[] { q.awakenDragon ?? "" }).ToArray()); }

        public void StartQuest(QuestDef q, bool isHard)
        {
            Day(); if (q.fes != null && !Festival.Open(save)) { screens.Fes(); return; }
            quest = q; hard = isHard; bool story = !hard && q.before != null && save.Quest(q.id).clears == 0, met = save.Join(q.joinBefore); if (met) Save();
            Action go = () => Need(Fighters(q), () => { screens.Leave(); battle = new BattleView(this, q, hard, Environment.TickCount); }); if (story) screens.Talk(q.before, q, () => { if (met) screens.Joined(q.joinBefore, go); else go(); }); else go();
        }
        public void BattleEnded(Battle b)
        {
            Day(); bool win = b.result == BattleResult.Victory, first = win && !hard && quest.after != null && save.Quest(quest.id).clears == 0; var r = win ? Rewards.Apply(save, quest, hard, b, new System.Random()) : null; Save(); CloseBattle();
            Action result = () => screens.Result(quest, hard, b, r); if (r != null && r.summonOpened) { var after = result; result = () => screens.GateOpened(after); } if (r != null && r.joined != null) { var after = result; result = () => screens.Joined(r.joined, after); } if (r != null && r.contracted != null) { var after = result; result = () => screens.Contracted(r.contracted, after); } if (first) screens.Talk(quest.after, quest, result); else result();
        }
        public void Retire() { bool fes = quest.fes != null; CloseBattle(); if (fes) screens.Fes(); else screens.Quests(); }
        void CloseBattle() { battle.Destroy(); battle = null; }
        void OnApplicationPause(bool paused) { if (paused && save != null) Save(); }
    }
}
