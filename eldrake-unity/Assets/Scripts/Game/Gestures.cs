using System.Collections.Generic;
using Eldrake.Core;
using UnityEngine;
using UnityEngine.EventSystems;

namespace Eldrake.Game
{
    /// <summary>
    /// 1本指の操作を読み取る。
    /// ずらす=移動 / 軽くタップ=攻撃 / はじく=回避 / 長押し=ため（離すとため攻撃）。
    /// PCではマウスのほか、WASD・J・K・L・1・2・Q も使える。
    /// </summary>
    public class Gestures
    {
        class Finger { public int id; public Vector2 start, origin, pos; public float time; public bool moved, charging; public readonly Vector2[] hist = new Vector2[6]; public readonly float[] histT = new float[6]; public int h; }
        readonly List<Finger> fingers = new List<Finger>(); bool attack, dodge; Vector2 dodgeDir; float unit = 1;
        public bool StickOn { get; private set; } public Vector2 StickOrigin { get; private set; } public Vector2 StickPos { get; private set; }
        const float MoveStart = 26, FlickDist = 62, FlickTime = .24f, TapTime = .24f, HoldTime = .26f, StickMax = 120;

        public void Reset() { fingers.Clear(); attack = dodge = false; StickOn = false; }

        public HeroInput Read(float dt)
        {
            unit = Mathf.Min(Screen.width / 1080f, Screen.height / 1920f); attack = false; dodge = false;
            if (Input.touchCount > 0) for (int i = 0; i < Input.touchCount; i++) { var t = Input.GetTouch(i); Handle(t.fingerId, t.position, t.phase == TouchPhase.Began, t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled, dt); }
            else
            {
                fingers.RemoveAll(f => f.id >= 0);
                if (Input.GetMouseButton(0) || Input.GetMouseButtonUp(0)) Handle(-1, Input.mousePosition, Input.GetMouseButtonDown(0), Input.GetMouseButtonUp(0), dt); else fingers.Clear();
            }
            var cmd = new HeroInput(); StickOn = false;
            foreach (var f in fingers)
            {
                if (f.moved) { var d = (f.pos - f.origin) / unit; var m = Vector2.ClampMagnitude(d / 70f, 1); cmd.move = new V2(m.x, m.y); StickOn = true; StickOrigin = f.origin; StickPos = f.pos; }
                if (f.charging) cmd.chargeHeld = true;
            }
            // キーボード
            float kx = (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow) ? 1 : 0) - (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow) ? 1 : 0), ky = (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.UpArrow) ? 1 : 0) - (Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow) ? 1 : 0);
            if (kx != 0 || ky != 0) cmd.move = new V2(kx, ky).Normalized;
            if (Input.GetKeyDown(KeyCode.J)) attack = true; if (Input.GetKey(KeyCode.L)) cmd.chargeHeld = true;
            if (Input.GetKeyDown(KeyCode.K) || Input.GetKeyDown(KeyCode.Space)) { dodge = true; dodgeDir = new Vector2(kx, ky); }
            cmd.skill1 = Input.GetKeyDown(KeyCode.Alpha1); cmd.skill2 = Input.GetKeyDown(KeyCode.Alpha2); cmd.dragon = Input.GetKeyDown(KeyCode.Q);
            cmd.attack = attack; cmd.dodge = dodge; cmd.dodgeDir = new V2(dodgeDir.x, dodgeDir.y); return cmd;
        }

        void Handle(int id, Vector2 pos, bool began, bool ended, float dt)
        {
            var f = fingers.Find(x => x.id == id);
            if (began)
            {
                if (EventSystem.current != null && EventSystem.current.IsPointerOverGameObject(id)) return;
                if (f != null) fingers.Remove(f); f = new Finger { id = id, start = pos, origin = pos, pos = pos }; fingers.Add(f); for (int i = 0; i < f.hist.Length; i++) f.hist[i] = pos;
            }
            if (f == null) return;
            f.time += dt; f.pos = pos; float total = (pos - f.start).magnitude / unit; f.h = (f.h + 1) % f.hist.Length; f.hist[f.h] = pos; f.histT[f.h] = f.time;
            if (!f.moved && !f.charging && total > MoveStart && f.time > .07f && !(ended && f.time < FlickTime)) f.moved = true;
            if (!f.moved && !f.charging && f.time > HoldTime) f.charging = true;
            if (f.charging && total > MoveStart * 1.5f) { f.moved = true; }        // ためながら向きを変える
            // スティックの中心は、指が遠くへ行ったら追いかける
            var off = f.pos - f.origin; if (off.magnitude > StickMax * unit) f.origin = f.pos - off.normalized * StickMax * unit;
            if (!ended) return;
            fingers.Remove(f);
            if (f.charging) return;
            if (f.time < FlickTime && total > FlickDist) { dodge = true; dodgeDir = (pos - f.start).normalized; return; }
            if (f.time < TapTime && total <= FlickDist) { attack = true; return; }
            // 移動中の指を、すばやくはじいて離したときも回避する
            int old = (f.h + 1) % f.hist.Length; float span = f.time - f.histT[old]; var v = (pos - f.hist[old]) / unit; if (f.moved && span > 0 && span < .16f && v.magnitude / span > 1500) { dodge = true; dodgeDir = v.normalized; }
        }
    }
}
