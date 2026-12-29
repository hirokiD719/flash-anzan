using System.Collections.Generic;
using UnityEngine;

namespace Eldrake.Game
{
    /// <summary>効果音はその場で波形から作り、曲は Resources/Music（Tools/Music で作曲・演奏した ogg）を鳴らす。</summary>
    public class Sound : MonoBehaviour
    {
        public const int Rate = 22050; static Sound me; readonly Dictionary<string, AudioClip> clips = new Dictionary<string, AudioClip>(); readonly Dictionary<string, float> last = new Dictionary<string, float>();
        AudioSource music, old; readonly List<AudioSource> voices = new List<AudioSource>(); int next; string playing = "", waiting; float fade = 1, fadeOld, jingleEnd; public static bool Muted; const float Loud = .62f;

        AudioSource say; int sayRank; float sayEnd; readonly Dictionary<string, AudioClip> lines = new Dictionary<string, AudioClip>(); static bool voiceOff; static float voiceVol = 1;

        void Awake()
        {
            me = this; music = Player(); old = Player(); say = Player();
            for (int i = 0; i < 10; i++) { var v = gameObject.AddComponent<AudioSource>(); v.spatialBlend = 0; v.playOnAwake = false; voices.Add(v); }
        }
        AudioSource Player() { var a = gameObject.AddComponent<AudioSource>(); a.playOnAwake = false; a.spatialBlend = 0; a.volume = 0; return a; }
        public static void Play(string name, float volume = 1, float pitch = 1)
        {
            if (me == null || Muted) return;
            float t; if (me.last.TryGetValue(name, out t) && Time.unscaledTime - t < .045f) return; me.last[name] = Time.unscaledTime;
            AudioClip c; if (!me.clips.TryGetValue(name, out c)) { var d = Make(name); c = AudioClip.Create(name, d.Length, 1, Rate, false); c.SetData(d, 0); me.clips[name] = c; }
            var v = me.voices[me.next++ % me.voices.Count]; v.pitch = pitch * Random.Range(.96f, 1.04f); v.volume = volume * .6f; v.clip = c; v.Play();
        }
        /// <summary>曲を切りかえる。前の曲は消えていき、新しい曲と少し重なる。勝利と敗北の曲は1回だけ鳴る。""で止める。</summary>
        public static void Music(string name) { if (me != null) { me.waiting = null; me.Switch(name); } }
        /// <summary>勝利・敗北の曲が鳴っていたら、終わるまで待ってから切りかえる。</summary>
        public static void MusicAfter(string name) { if (me != null) me.waiting = name; }
        void Switch(string name)
        {
            if (playing == name) return; playing = name;
            var a = old; old = music; music = a; fadeOld = fade; fade = 0; music.Stop(); music.volume = 0;
            if (name == "") return;
            bool once = name == "victory" || name == "defeat"; var c = Resources.Load<AudioClip>("Music/" + name); if (c == null) { Debug.LogError("曲が見つかりません: " + name); return; }
            music.clip = c; music.loop = !once; if (once) { fade = 1; jingleEnd = Time.unscaledTime + (name == "victory" ? 8.6f : 15); } music.volume = fade * Loud; music.mute = Muted; music.Play();
        }
        public static void SetMuted(bool m) { Muted = m; if (me != null) { me.music.mute = m; me.old.mute = m; if (m) Hush(); } }

        // ---- キャラクターの声（Resources/Voice/(id)_(種類).ogg） ----
        /// <summary>声を1つ鳴らす。いつも1人分だけで、新しい声が前の声に代わる。rank: 1=かけ声 2=仲間の技など 3=大事なセリフ。大事なセリフの途中では、それより低い声は鳴らさない。</summary>
        public static bool Voice(string who, string line, int rank = 3)
        {
            if (me == null || Muted || voiceOff || !System.Array.Exists(Core.Db.Heroes, h => h.id == who) && !System.Array.Exists(Core.Db.Dragons, d => d.id == who) && who != "vald" && who != "valganos" || rank < me.sayRank && Time.unscaledTime < me.sayEnd) return false;
            string key = who + "_" + line; AudioClip c; if (!me.lines.TryGetValue(key, out c)) me.lines[key] = c = Resources.Load<AudioClip>("Voice/" + key); if (c == null) return false;
            me.sayRank = rank; me.sayEnd = Time.unscaledTime + (rank == 1 ? .7f : rank == 2 ? 1.5f : 2.4f); me.say.Stop(); me.say.clip = c; me.say.loop = false; me.say.mute = false; me.say.volume = voiceVol; me.say.Play(); return true;
        }
        public static void Hush() { if (me != null) { me.say.Stop(); me.sayEnd = 0; } }
        public static void SetVoice(bool off, int down) { voiceOff = off; voiceVol = 1 - .2f * down; if (me == null) return; me.say.volume = voiceVol; if (off) Hush(); }

        void Update()
        {
            if (waiting != null && Time.unscaledTime >= jingleEnd) { var n = waiting; waiting = null; Switch(n); }
            float dt = Time.deltaTime; if (fade < 1) { fade = Mathf.Min(1, fade + dt / .5f); music.volume = fade * Loud; }
            if (fadeOld > 0) { fadeOld = Mathf.Max(0, fadeOld - dt / .9f); old.volume = fadeOld * Loud; if (fadeOld <= 0) old.Stop(); }
        }

        // ---- 効果音 ----
        static float Noise(ref uint s) { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return (s & 0xffff) / 32768f - 1; }
        static float[] Tone(float sec, System.Func<float, float> freq, System.Func<float, float> env, float noise, float square = 0, float lp = .5f)
        {
            int n = (int)(sec * Rate); var d = new float[n]; float ph = 0, f = 0; uint s = 12345;
            for (int i = 0; i < n; i++) { float t = i / (float)n; ph += freq(t) / Rate; float w = Mathf.Sin(ph * 2 * Mathf.PI); if (square > 0) w = Mathf.Lerp(w, w > 0 ? .7f : -.7f, square); f += (Noise(ref s) - f) * lp; d[i] = Mathf.Clamp((w * (1 - noise) + f * noise) * env(t), -1, 1) * Mathf.Min(1, (n - i) / 60f); }
            return d;
        }
        static float[] Chime(float[] notes, float step, float len, float vol = .5f)
        {
            var d = new float[(int)((step * notes.Length + len) * Rate)];
            for (int k = 0; k < notes.Length; k++) { int s = (int)(k * step * Rate), n = (int)(len * Rate); for (int i = 0; i < n && s + i < d.Length; i++) { float t = i / (float)Rate, e = Mathf.Exp(-t * 6 / len) * Mathf.Min(1, i / 80f) * Mathf.Min(1, (n - i) / 200f); d[s + i] += (Mathf.Sin(t * notes[k] * 6.2832f) + .35f * Mathf.Sin(t * notes[k] * 12.566f) + .15f * Mathf.Sin(t * notes[k] * 18.85f)) * e * vol; } }
            for (int i = 0; i < d.Length; i++) d[i] = Mathf.Clamp(d[i], -1, 1); return d;
        }
        /// <summary>属性ごとの技の音の名前。</summary>
        public static string Of(Style s) { return s == Style.Flame ? "flame" : s == Style.Water ? "wave" : s == Style.Ice ? "ice" : s == Style.Holy ? "holy" : s == Style.Violet ? "thunder" : "gale"; }
        /// <summary>バリバリと細かく割れる放電の音のあとに、低い余韻。</summary>
        static float[] Thunder()
        {
            int n = (int)(.75f * Rate); var d = new float[n]; uint s = 777; float low = 0, gate = 1, ph = 0; for (int i = 0; i < n; i++) { float t = i / (float)n; if (i % 170 == 0) gate = Noise(ref s) > t * 1.5f - .55f ? 1 : .08f; float w = Noise(ref s); low += (w - low) * .05f; ph += (1500 - 1200 * t) / Rate; float buzz = ph % 1 < .5f ? .5f : -.5f; d[i] = Mathf.Clamp(((w * .6f + buzz * .5f) * gate * Mathf.Exp(-t * 7) + low * 3.2f * Mathf.Exp(-t * 3.5f)) * .95f, -1, 1) * Mathf.Min(1, (n - i) / 400f); } return d;
        }
        static float[] Make(string n)
        {
            switch (n)
            {
                case "swing": return Tone(.14f, t => 500 - 300 * t, t => Mathf.Sin(t * 3.14f) * .5f, .92f, 0, .35f);
                case "swingBig": return Tone(.26f, t => 320 - 220 * t, t => Mathf.Sin(t * 3.14f) * .8f, .88f, 0, .2f);
                case "hit": return Tone(.12f, t => 260 - 170 * t, t => (1 - t) * (1 - t) * .9f, .5f, .4f, .6f);
                case "crit": return Tone(.22f, t => 420 - 330 * t, t => (1 - t) * (1 - t), .5f, .6f, .8f);
                case "hurt": return Tone(.22f, t => 190 - 110 * t, t => (1 - t) * .9f, .4f, .7f, .3f);
                case "boom": return Tone(.6f, t => 110 - 75 * t, t => (1 - t) * (1 - t), .6f, 0, .12f);
                case "shoot": return Tone(.16f, t => 900 - 600 * t, t => (1 - t) * .5f, .3f, 0, .5f);
                case "dodge": return Tone(.2f, t => 300 + 400 * t, t => Mathf.Sin(t * 3.14f) * .45f, .85f, 0, .25f);
                case "charge": return Tone(.45f, t => 220 + 500 * t, t => t * .35f, .1f, .3f);
                case "ready": return Chime(new[] { 1318f, 1976f }, .05f, .25f, .35f);
                case "skill": return Tone(.6f, t => 330 + 900 * t * t, t => Mathf.Sin(t * 3.14f) * .6f, .35f, .3f, .4f);
                case "heal": return Chime(new[] { 784f, 988f, 1175f, 1568f }, .07f, .5f, .3f);
                case "buff": return Chime(new[] { 523f, 784f, 1047f }, .06f, .4f, .3f);
                case "break": return Tone(.8f, t => 1200 - 1100 * Mathf.Sqrt(t), t => (1 - t) * .95f, .55f, .5f, .8f);
                case "roar": return Tone(1.1f, t => 95 + 40 * Mathf.Sin(t * 9) - 40 * t, t => Mathf.Sin(Mathf.Sqrt(t) * 3.14f), .45f, .9f, .16f);
                case "dragon": return Tone(1.0f, t => 160 + 700 * t, t => Mathf.Sin(t * 3.14f) * .9f, .4f, .5f, .3f);
                case "thunder": return Thunder();
                case "flame": return Tone(.65f, t => 90 - 40 * t, t => Mathf.Min(1, t * 10) * (1 - t) * (1 - t) * 1.5f, .93f, 0, .16f);
                case "wave": return Tone(.8f, t => 180 - 90 * t, t => Mathf.Sin(Mathf.Sqrt(t) * 3.14f) * 1.1f, .94f, 0, .28f);
                case "gale": return Tone(.6f, t => 500 + 500 * Mathf.Sin(t * 3.14f), t => Mathf.Sin(t * 3.14f) * .85f, .9f, 0, .5f);
                case "ice": return Chime(new[] { 2093f, 2637f, 1760f, 3136f, 2349f }, .035f, .4f, .26f);
                case "holy": return Chime(new[] { 1047f, 1319f, 1568f, 2093f, 2637f }, .04f, .65f, .26f);
                case "tap": return Chime(new[] { 988f }, .01f, .1f, .35f);
                case "ok": return Chime(new[] { 784f, 1175f }, .06f, .22f, .35f);
                case "gate": return Tone(.7f, t => 90 + 20 * Mathf.Sin(t * 60), t => Mathf.Sin(t * 3.14f) * .7f, .6f, .4f, .1f);
                case "item": return Chime(new[] { 1175f, 1568f, 2093f }, .05f, .25f, .3f);
                case "win": return Chime(new[] { 523f, 523f, 523f, 698f, 880f, 784f, 880f, 1047f }, .13f, .9f, .32f);
                case "lose": return Chime(new[] { 440f, 392f, 349f, 262f }, .28f, .9f, .32f);
                case "summon": return Chime(new[] { 523f, 659f, 784f, 988f, 1175f, 1318f, 1568f, 1976f }, .09f, 1.1f, .28f);
                default: return Chime(new[] { 880f }, .01f, .1f, .2f);
            }
        }
    }
}
