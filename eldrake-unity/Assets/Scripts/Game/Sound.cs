using System.Collections.Generic;
using UnityEngine;

namespace Eldrake.Game
{
    /// <summary>効果音とBGMを、その場で波形から作って鳴らす（音声ファイルは使わない）。</summary>
    public class Sound : MonoBehaviour
    {
        public const int Rate = 22050; static Sound me; readonly Dictionary<string, AudioClip> clips = new Dictionary<string, AudioClip>(); readonly Dictionary<string, float> last = new Dictionary<string, float>();
        AudioSource music; readonly List<AudioSource> voices = new List<AudioSource>(); int next; string playing = "", building; Song song; public static bool Muted;

        void Awake()
        {
            me = this; music = gameObject.AddComponent<AudioSource>(); music.loop = true; music.volume = .34f; music.spatialBlend = 0;
            for (int i = 0; i < 10; i++) { var v = gameObject.AddComponent<AudioSource>(); v.spatialBlend = 0; v.playOnAwake = false; voices.Add(v); }
        }
        public static void Play(string name, float volume = 1, float pitch = 1)
        {
            if (me == null || Muted) return;
            float t; if (me.last.TryGetValue(name, out t) && Time.unscaledTime - t < .045f) return; me.last[name] = Time.unscaledTime;
            AudioClip c; if (!me.clips.TryGetValue(name, out c)) { var d = Make(name); c = AudioClip.Create(name, d.Length, 1, Rate, false); c.SetData(d, 0); me.clips[name] = c; }
            var v = me.voices[me.next++ % me.voices.Count]; v.pitch = pitch * Random.Range(.96f, 1.04f); v.volume = volume * .6f; v.clip = c; v.Play();
        }
        public static void Music(string name) { if (me == null || me.playing == name) return; me.playing = name; me.music.Stop(); me.building = name; me.song = null; }
        public static void SetMuted(bool m) { Muted = m; if (me != null) me.music.mute = m; }

        void Update()
        {
            // 曲づくりは重いので、毎フレーム少しずつ進める
            if (string.IsNullOrEmpty(building) || Muted) return;
            AudioClip c; string key = "bgm_" + building;
            if (!clips.TryGetValue(key, out c))
            {
                if (song == null) song = new Song(building); if (!song.Step(3)) return;
                c = AudioClip.Create(key, song.data.Length, 1, Rate, false); c.SetData(song.data, 0); clips[key] = c; song = null;
            }
            building = null; music.clip = c; music.Play();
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

        // ---- BGM ----
        class Song
        {
            public readonly float[] data; readonly int[][] chords; readonly int[] tune; readonly float beat; readonly int steps; readonly bool drums; int at; readonly float lead;
            // 音は MIDI 番号。tune は8分音符ごとで、0 は休み
            public Song(string name)
            {
                float bpm;
                if (name == "home")
                {
                    bpm = 92; drums = false; lead = .15f; chords = new[] { new[] { 48, 55, 64, 67 }, new[] { 47, 55, 62, 67 }, new[] { 45, 52, 60, 64 }, new[] { 43, 50, 59, 62 }, new[] { 41, 48, 57, 60 }, new[] { 40, 48, 55, 60 }, new[] { 38, 50, 57, 65 }, new[] { 43, 50, 59, 65 } };
                    tune = new[] { 76, 0, 79, 76, 84, 0, 83, 79, 81, 0, 79, 0, 74, 0, 0, 0, 72, 0, 76, 72, 81, 0, 79, 76, 74, 0, 71, 0, 67, 0, 0, 0, 69, 0, 72, 77, 81, 0, 79, 77, 79, 0, 76, 0, 72, 0, 74, 76, 77, 0, 76, 74, 72, 0, 69, 0, 71, 0, 74, 0, 79, 0, 0, 0 };
                }
                else if (name == "boss")
                {
                    bpm = 158; drums = true; lead = .15f; chords = new[] { new[] { 38, 50, 57, 62 }, new[] { 38, 50, 57, 62 }, new[] { 34, 46, 53, 58 }, new[] { 36, 48, 55, 60 }, new[] { 38, 50, 57, 62 }, new[] { 41, 53, 60, 65 }, new[] { 43, 55, 58, 62 }, new[] { 45, 57, 61, 64 } };
                    tune = new[] { 74, 0, 74, 77, 0, 76, 74, 0, 81, 0, 79, 77, 76, 0, 74, 0, 74, 0, 70, 74, 0, 77, 82, 0, 81, 0, 79, 0, 76, 0, 72, 0, 74, 0, 77, 81, 0, 86, 84, 81, 84, 0, 81, 0, 77, 0, 72, 0, 82, 0, 81, 79, 77, 0, 79, 0, 81, 0, 76, 0, 73, 0, 69, 73 };
                }
                else
                {
                    bpm = 138; drums = true; lead = .14f; chords = new[] { new[] { 45, 52, 60, 64 }, new[] { 41, 53, 60, 65 }, new[] { 48, 55, 64, 67 }, new[] { 43, 50, 59, 67 }, new[] { 45, 52, 60, 64 }, new[] { 41, 53, 60, 65 }, new[] { 43, 50, 59, 62 }, new[] { 40, 52, 56, 59 } };
                    tune = new[] { 69, 0, 72, 76, 0, 74, 72, 0, 77, 0, 76, 72, 69, 0, 72, 0, 76, 0, 79, 76, 0, 74, 72, 74, 71, 0, 74, 0, 67, 0, 69, 71, 72, 0, 76, 81, 0, 79, 76, 0, 77, 0, 81, 0, 84, 0, 81, 0, 83, 0, 79, 0, 74, 0, 79, 0, 80, 0, 76, 0, 71, 0, 0, 0 };
                }
                beat = 60f / bpm / 2; steps = tune.Length; data = new float[(int)(beat * steps * Rate)];
            }
            void Note(int midi, float at0, float len, float vol, int shape)
            {
                float f = 440 * Mathf.Pow(2, (midi - 69) / 12f) / Rate, ph = 0; int s = (int)(at0 * Rate), n = (int)(len * Rate);
                for (int i = 0; i < n; i++)
                {
                    ph += f; if (ph > 1) ph -= 1; float t = i / (float)n, tri = 4 * Mathf.Abs(ph - .5f) - 1, v = shape == 0 ? tri : shape == 1 ? (ph < .3f ? .6f : -.35f) * .7f + tri * .3f : tri * tri * tri;
                    float e = Mathf.Min(1, i / 90f) * (shape == 2 ? (1 - t) : Mathf.Min(1, (1 - t) * 3)) * vol; data[(s + i) % data.Length] += v * e;
                }
            }
            void Drum(float at0, int kind)
            {
                int s = (int)(at0 * Rate), n = (int)((kind == 0 ? .14f : kind == 1 ? .13f : .035f) * Rate); uint seed = 777; float ph = 0;
                for (int i = 0; i < n; i++) { float t = i / (float)n, v; if (kind == 0) { ph += (130 - 85 * t) / Rate; v = Mathf.Sin(ph * 6.2832f) * .42f; } else v = Noise(ref seed) * (kind == 1 ? .17f : .06f); data[(s + i) % data.Length] += v * (1 - t) * (1 - t); }
            }
            /// <summary>count 個ぶんの8分音符を書きこむ。全部できたら true。</summary>
            public bool Step(int count)
            {
                for (int c = 0; c < count && at < steps; c++, at++)
                {
                    float t = at * beat; var ch = chords[at / 8 % chords.Length]; int k = at % 8;
                    if (tune[at] > 0) { int len = 1; while (len < 4 && at + len < steps && tune[at + len] == 0) len++; Note(tune[at], t, beat * len * .95f, lead, 1); }
                    if (drums) { Note(ch[0] + (k % 4 == 3 ? 12 : 0), t, beat * .9f, .2f, 0); if (k % 4 == 0 || k == 3) Drum(t, 0); if (k % 4 == 2) Drum(t, 1); Drum(t, 2); if (k % 2 == 1) for (int i = 1; i < 4; i++) Note(ch[i] + 12, t, beat * .55f, .042f, 1); }
                    else { if (k == 0) Note(ch[0], t, beat * 7.5f, .17f, 0); int[] arp = { 1, 2, 3, 2, 1, 3, 2, 3 }; Note(ch[arp[k]] + 12, t, beat * 2.2f, .1f, 2); }
                }
                if (at < steps) return false;
                for (int i = 0; i < data.Length; i++) data[i] = Mathf.Clamp(data[i] * 1.25f, -1, 1); return true;
            }
        }
    }
}
