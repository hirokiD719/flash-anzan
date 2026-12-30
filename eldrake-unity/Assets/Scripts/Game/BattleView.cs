using System;
using System.Collections.Generic;
using Eldrake.Core;
using UnityEngine;

namespace Eldrake.Game
{
    /// <summary>Battle（計算）の状態を毎フレーム読んで、3Dの見た目と音にする。</summary>
    public class BattleView
    {
        class Actor { public Rig rig, dragon; public Transform shadow; public float flash; public Color flashColor; public MeshRenderer shadowR; }
        public readonly Battle battle; public readonly Hud hud; readonly App app; readonly Stage stage; readonly Fx fx; readonly Transform root; readonly Gestures gestures = new Gestures();
        readonly Dictionary<int, Actor> actors = new Dictionary<int, Actor>(); readonly Dictionary<int, Transform> shots = new Dictionary<int, Transform>(), orbs = new Dictionary<int, Transform>(); readonly Dictionary<int, TelegraphView> teles = new Dictionary<int, TelegraphView>(); readonly List<int> gone = new List<int>();
        Vector3 focus; float shake, acc, stop, slow, time, zoom = 1, buffer; int tapped; public bool paused; bool finished, called; float shoutAt, heavyAt, painAt, bossAt; string bossId; Transform arrow, leaderRing; HeroInput pending; static MaterialPropertyBlock block;

        /// <summary>第5章の2話から5話、はじめて遊ぶときは、ヴルカが口をきかない（声も鳴らさない）。</summary>
        bool Hush(string dragon) { var q = battle.quest; return dragon == "vulka" && q.side == null && q.fes == null && q.id.Length == 3 && q.id.StartsWith("q5") && app.save.Quest(q.id).clears == 0; }
        public BattleView(App app, QuestDef quest, bool hard, int seed)
        {
            this.app = app; battle = new Battle(quest, hard, app.save.PartyMembers(), seed, app.save.WillAwaken(quest)) { auto = app.save.auto }; if (quest.lessons && !hard && !app.save.lessonsDone) battle.StartLessons(); root = new GameObject("Battle").transform; stage = new Stage(quest.theme); stage.Build(battle); stage.Atmosphere(app.cam, app.sun, 27, 52); fx = new Fx(app.cam);
            foreach (var h in battle.heroes) { var a = new Actor { rig = Models.Hero(h.def, root, h.gear.relic, h.def.weapon == WeaponType.Dagger ? 1.5f : 1.28f) }; if (h.dragon != null) { a.dragon = Models.Dragon(h.dragon, root); a.dragon.root.gameObject.SetActive(false); } Shadow(a, .55f); actors[h.id] = a; }
            arrow = Mats.Attach(root, "Arrow", Fx.Get("arrow"), Mats.Alpha, false).transform; leaderRing = Mats.Attach(root, "LeaderRing", Fx.Get("ring"), Mats.Alpha, false).transform; Tint(leaderRing.GetComponent<MeshRenderer>(), Ui.C(0x7fd4ff, .85f)); leaderRing.localScale = new Vector3(.62f, 1, .62f);
            hud = new Hud(app, battle, this); focus = P(battle.Leader.pos); Camera(1); Sound.Music(quest.theme == 1 || quest.theme >= 4 && quest.theme != 6 && quest.theme != 8 && quest.theme != 12 ? "battle2" : "battle");
        }
        public static Vector3 P(V2 v, float y = 0) { return new Vector3(v.x, y, v.y); }
        static void Tint(MeshRenderer r, Color c) { if (block == null) block = new MaterialPropertyBlock(); block.SetColor("_Color", c); r.SetPropertyBlock(block); }
        void Shadow(Actor a, float r) { a.shadowR = Mats.Attach(root, "Shadow", Fx.Get("shadow"), Mats.Alpha, false); a.shadow = a.shadowR.transform; a.shadow.localScale = new Vector3(r, 1, r); Tint(a.shadowR, new Color(0, 0, .12f, .6f)); }

        public void Press(int what) { tapped = what; }
        /// <summary>2倍速。はじめての練習と、会話のあいだは、ふつうの速さ。</summary>
        bool Fast { get { return app.save.fast && battle.lesson == Lesson.None && !hud.Talking; } }

        public void Tick(float dt)
        {
            time += dt; if (Input.GetKeyDown(KeyCode.Tab)) for (int i = 1; i < 4; i++) if (battle.SwitchLeader((battle.leader + i) % battle.heroes.Count)) break;
            var cmd = gestures.Read(dt); float real = dt; if (Fast) dt *= 2; if (paused || hud.Talking) { tapped = 0; if (!paused) { Sync(dt); stage.Tick(battle, dt); fx.Tick(dt); Camera(Mathf.Min(1, dt * 5)); } hud.Tick(real, gestures); return; }
            if (!called && time > .5f) { called = true; Sound.Voice(battle.Leader.def.id, "start", 2); } cmd.skill1 |= tapped == 1; cmd.skill2 |= tapped == 2; cmd.dragon |= tapped == 3; tapped = 0;
            // 指で操作したら、その場でオートを切る
            if (battle.auto && (cmd.attack || cmd.dodge || cmd.chargeHeld || cmd.move.Length > .3f)) { battle.auto = false; hud.RefreshAuto(); }
            stop -= dt; slow -= dt; float speed = stop > 0 ? .04f : slow > 0 ? .28f : 1; acc = Mathf.Min(acc + dt * speed, Fast ? .2f : .1f); bool stepped = false;
            // スキルは、攻撃や回避の途中で押しても、少しの間おぼえておく
            buffer -= dt; if (cmd.skill1 || cmd.skill2 || cmd.dragon) buffer = .7f;
            // 1度きりの入力（攻撃など）は、最初の1コマにだけ渡す
            pending.attack |= cmd.attack; if (cmd.dodge) { pending.dodge = true; pending.dodgeDir = cmd.dodgeDir; } pending.skill1 |= cmd.skill1; pending.skill2 |= cmd.skill2; pending.dragon |= cmd.dragon;
            while (acc >= Battle.Dt) { acc -= Battle.Dt; pending.move = cmd.move; pending.chargeHeld = cmd.chargeHeld; bool held = battle.waitDragon; battle.Step(pending); if (!held && battle.waitDragon) acc = 0; var L = battle.Leader; bool busy = buffer > 0 && L.Alive && !L.Free; pending = new HeroInput { skill1 = busy && pending.skill1, skill2 = busy && pending.skill2, dragon = busy && pending.dragon }; stepped = true; }
            if (stepped) { for (int i = 0; i < battle.events.Count; i++) Handle(battle.events[i]); battle.events.Clear(); }
            Sync(dt * speed); stage.Tick(battle, dt); fx.Tick(dt * (stop > 0 ? .35f : 1)); shake = Mathf.Max(0, shake - dt * 2.4f); Camera(Mathf.Min(1, dt * 5)); hud.Tick(dt, gestures);
            if (battle.result != BattleResult.Playing && battle.endTimer > 2.6f && !finished) { finished = true; app.BattleEnded(battle); }
        }

        // ---------- 位置とポーズ ----------
        void Sync(float dt)
        {
            foreach (var h in battle.heroes)
            {
                var a = actors[h.id]; bool d = h.IsDragon && a.dragon != null; if (a.rig.root.gameObject.activeSelf == d) a.rig.root.gameObject.SetActive(!d); if (a.dragon != null && a.dragon.root.gameObject.activeSelf != d) a.dragon.root.gameObject.SetActive(d);
                var r = d ? a.dragon : a.rig; r.root.localPosition = P(h.pos); r.root.localRotation = Quaternion.Euler(0, h.angle * Mathf.Rad2Deg, 0); float p = h.stateTime;
                switch (h.state)
                {
                    case UnitState.Attack: p /= d ? .5f : h.weapon.combo[Mathf.Min(h.combo, h.weapon.combo.Length - 1)].duration; break;
                    case UnitState.ChargeAttack: p /= .45f; break; case UnitState.Dodge: p /= Battle.DodgeTime; break; case UnitState.Skill: p /= h.casting != null ? h.casting.castTime : 1; break;
                }
                RigAnim.Pose(r, h.state, Mathf.Clamp01(p), time + h.slot * 1.3f, h.combo, 1, Mathf.Min(1, dt * 16)); float s = d ? 2.1f : .55f; a.shadow.localPosition = P(h.pos, .022f); a.shadow.localScale = new Vector3(s, 1, s); Flash(a, r, h, dt);
                if (h.state == UnitState.Charging && UnityEngine.Random.value < dt * 14) fx.Aura(P(h.pos), Fx.StyleOf(h.element));
                if (h.gear.relic > 0 && !d && h.Alive && UnityEngine.Random.value < dt * 13) { var hand = h.def.weapon == WeaponType.Bow || h.def.weapon == WeaponType.Dagger && UnityEngine.Random.value < .5f ? r.weaponL : r.weapon; bool bow = h.def.weapon == WeaponType.Bow; float at = UnityEngine.Random.Range(bow ? -.6f : .25f, h.def.weapon == WeaponType.Dagger ? .9f : 1.4f); fx.Glow(hand.TransformPoint(bow ? new Vector3(0, at, 0) : new Vector3(0, 0, at)), Models.RelicColor(h.gear.relic), .6f, .08f, .5f); }
                foreach (var s2 in h.ailments) if (UnityEngine.Random.value < dt * 5) fx.Rise(P(h.pos), StatusColor(s2.kind), 1, .4f);
            }
            foreach (var e in battle.enemies)
            {
                Actor a; if (!actors.TryGetValue(e.id, out a)) { a = new Actor { rig = Models.Enemy(e.def, e.element, root) }; Shadow(a, e.radius * 1.25f); actors[e.id] = a; }
                var r = a.rig; r.root.localPosition = P(e.pos); r.root.localRotation = Quaternion.Euler(0, e.angle * Mathf.Rad2Deg, 0); float p = e.stateTime / (e.state == UnitState.Strike ? (e.attack != null && e.attack.dash > 0 ? .3f : .2f) : 1.1f); var st = e.state == UnitState.Recover ? (e.stateTime < .25f ? UnitState.Strike : UnitState.Idle) : e.state; if (e.state == UnitState.Recover && st == UnitState.Strike) p = 1;
                if (e.Disabled && st != UnitState.Dead) dt = 0; RigAnim.Pose(r, st, Mathf.Clamp01(p), e.Disabled ? 0 : time + e.id * .7f, e.lastAttack, 1, Mathf.Min(1, Time.deltaTime * 14)); a.shadow.localPosition = P(e.pos, .022f);
                if (e.state == UnitState.Dead) { float k = Mathf.Clamp01((e.stateTime - .5f) / .6f); r.root.localScale = Vector3.one * r.scale * (1 - k); a.shadow.localScale = Vector3.one * (1 - k) * e.radius; }
                Flash(a, r, e, Time.deltaTime); foreach (var s2 in e.ailments) if (UnityEngine.Random.value < Time.deltaTime * 7) fx.Rise(P(e.pos, e.def.boss ? 1 : 0), StatusColor(s2.kind), 1, e.radius + .3f);
            }
            gone.Clear(); foreach (var kv in actors) { bool alive = false; foreach (var h in battle.heroes) if (h.id == kv.Key) alive = true; foreach (var e in battle.enemies) if (e.id == kv.Key) alive = true; if (!alive) gone.Add(kv.Key); }
            foreach (int id in gone) { actors[id].rig.Destroy(); UnityEngine.Object.Destroy(actors[id].shadow.gameObject); actors.Remove(id); }

            Match(shots, battle.shots, s => s.id, s => { var r = Mats.Attach(root, "Shot", Fx.Get("bolt"), Mats.Add, false); Tint(r, s.relic ? Models.RelicColor(((HeroUnit)s.owner).gear.relic) : s.fromHero ? Models.ElementColor(s.owner.element) : new Color(1, .35f, .3f, 1)); float k = (s.fromHero ? 1.5f : 2f) * Mathf.Max(.55f, s.radius * 2); r.transform.localScale = new Vector3(k, k, k); return r.transform; }, (s, t) => { if (s.fromHero && UnityEngine.Random.value < dt * 24) fx.Wake(P(s.pos, .85f), s.skill ? StyleBy(s.owner.id, s.owner.element) : Fx.StyleOf(s.owner.element), s.skill ? 1.3f : .8f); t.localPosition = P(s.pos, .85f); t.localRotation = Quaternion.Euler(0, s.dir.Angle * Mathf.Rad2Deg, 0); });
            Match(orbs, battle.orbs, o => o.id, o => { var r = Mats.Attach(root, "Orb", Fx.Get("orb"), Mats.Alpha, false); Tint(r, o.kind == 0 ? Ui.C(0xffb23a) : Ui.C(0x6dff9a)); return r.transform; }, (o, t) => { float k = .42f + Mathf.Sin(time * 6 + o.id) * .05f; t.localPosition = P(o.pos, .5f + Mathf.Sin(time * 3 + o.id) * .1f); t.localScale = new Vector3(k, k, k); });
            gone.Clear(); foreach (var id in teles.Keys) gone.Add(id); foreach (var t in battle.telegraphs) { TelegraphView v; if (!teles.TryGetValue(t.id, out v)) { v = new TelegraphView(t, root); teles[t.id] = v; } v.Tick(t); gone.Remove(t.id); } foreach (int id in gone) { teles[id].Destroy(); teles.Remove(id); }

            var L = battle.Leader; leaderRing.gameObject.SetActive(L.Alive); leaderRing.localPosition = P(L.pos, .03f); bool guide = !battle.roomActive && !battle.AllCleared && battle.result == BattleResult.Playing && battle.room > 0; arrow.gameObject.SetActive(guide);
            if (guide)
            {
                // いまの部屋の出口まで戻ってから、次の部屋へ案内する
                var from = battle.rooms[battle.room - 1].Center; var next = battle.rooms[battle.room].Center; var dir = (next - from).Normalized; var rel = L.pos - from; float side = rel.x * dir.y - rel.y * dir.x; if (Mathf.Abs(side) > 2.2f) dir = (from + dir * Mathf.Max(3, V2.Dot(rel, dir)) - L.pos).Normalized;
                float k = 1.7f + Mathf.Sin(time * 6) * .25f; arrow.localPosition = P(L.pos + dir * k, .05f); arrow.localRotation = Quaternion.Euler(0, dir.Angle * Mathf.Rad2Deg, 0); arrow.localScale = new Vector3(1.1f, 1, 1.1f); Tint(arrow.GetComponent<MeshRenderer>(), Ui.C(0xffe27a, .95f));
            }
        }
        static Color StatusColor(Status s) { return s == Status.Burn ? Ui.C(0xff7a2a) : s == Status.Poison ? Ui.C(0xb45aff) : s == Status.Freeze ? Ui.C(0x9fe8ff) : Ui.C(0xffe85a); }
        void Flash(Actor a, Rig r, Unit u, float dt)
        {
            a.flash = Mathf.Max(0, a.flash - Time.deltaTime * 6); var c = a.flashColor; c.a = a.flash * .7f; var h = u as HeroUnit; var e = u as EnemyUnit;
            if (c.a < .02f) { c = new Color(0, 0, 0, 0); if (u.Has(Status.Freeze)) c = Ui.C(0x9fe8ff, .55f); else if (h != null && h.state == UnitState.Charging) { bool ready = battle.ChargeRatio(h) >= 1; c = ready ? new Color(1, 1, 1, .22f + .16f * Mathf.Sin(time * 30)) : new Color(1, .8f, .3f, battle.ChargeRatio(h) * .22f); } else if (e != null && e.enraged && e.Alive) c = new Color(1, .1f, 0, .13f + .06f * Mathf.Sin(time * 8)); else if (e != null && e.state == UnitState.Windup) c = new Color(1, .25f, .1f, .12f + .12f * Mathf.Sin(time * 26)); }
            r.Flash(c);
        }
        static void Match<T>(Dictionary<int, Transform> map, List<T> list, Func<T, int> id, Func<T, Transform> make, Action<T, Transform> move)
        {
            var dead = new List<int>(map.Keys); foreach (var x in list) { Transform t; if (!map.TryGetValue(id(x), out t)) { t = make(x); map[id(x)] = t; } move(x, t); dead.Remove(id(x)); }
            foreach (int d in dead) { UnityEngine.Object.Destroy(map[d].gameObject); map.Remove(d); }
        }

        void Camera(float k)
        {
            var L = battle.Leader; var want = P(L.pos); var boss = battle.Boss; var near = battle.Nearest(L.pos, 9);
            if (boss != null) want = Vector3.Lerp(want, P(boss.pos), .36f); else if (near != null) want = Vector3.Lerp(want, P(near.pos), .2f); focus = Vector3.Lerp(focus, want, k);
            bool wide = Screen.width > Screen.height; zoom = Mathf.Lerp(zoom, boss != null ? 1.15f : 1, k * .5f); float dist = (wide ? 19 : 23.5f) * zoom; var dir = Quaternion.Euler(51, 0, 0) * Vector3.forward; var off = shake > 0 ? new Vector3(Mathf.Sin(time * 71), Mathf.Sin(time * 83), 0) * shake * .22f : Vector3.zero;
            app.cam.fieldOfView = 38; app.cam.transform.position = focus + new Vector3(0, .6f, wide ? 0 : -.9f) - dir * dist + off; app.cam.transform.rotation = Quaternion.Euler(51, 0, 0); app.sun.transform.position = focus;
        }

        // ---------- 出来事 → 演出 ----------
        Actor Of(int id) { Actor a; actors.TryGetValue(id, out a); return a; }
        void Hurt(int id, Color c) { var a = Of(id); if (a != null) { a.flash = 1; a.flashColor = c; } }
        bool IsLeader(int unit) { return battle.Leader.id == unit; }

        void Handle(BattleEvent e)
        {
            var at = P(e.pos); var el = Models.ElementColor(e.element); var st = Fx.StyleOf(e.element);
            switch (e.type)
            {
                case Ev.Swing:
                    var hu = battle.heroes.Find(h => h.id == e.unit); if (hu == null) break; bool strong = e.value >= 9; Shout(hu, strong);
                    if (e.area.shape == Shape.Cone || e.area.shape == Shape.Circle) fx.Slash(at, e.angle, e.area.range * (hu.IsDragon ? 1 : .92f), Color.Lerp(el, Color.white, .35f), (int)e.value, e.area.shape == Shape.Circle); else if (e.area.shape == Shape.Line) fx.Beam(at, e.angle, e.area.range, e.area.width * (strong ? 1.2f : .55f), Color.Lerp(el, Color.white, .3f), .2f, .8f);
                    if (e.area.shape == Shape.Cone || e.area.shape == Shape.Circle) fx.Trail(at, e.angle, e.area.range, st, (int)e.value, e.area.shape == Shape.Circle); else if (e.area.shape == Shape.Line && !strong) fx.Lance(at + Vector3.up * .4f, e.angle, e.area.range, e.area.width, st, false);
                    if (strong) { fx.Storm(at, e.angle, e.area.shape == Shape.Bolt || e.area.shape == Shape.Rain ? new Area(Shape.Circle, 1.6f, 0) : e.area, st, true); Sound.Play(Sound.Of(st), IsLeader(e.unit) ? .7f : .3f); fx.Burst(at, e.angle, e.area.shape == Shape.Bolt || e.area.shape == Shape.Rain ? new Area(Shape.Circle, 1.3f, 0) : e.area, el, true); Sound.Play("swingBig", .9f); if (IsLeader(e.unit)) Shake(.4f); } else Sound.Play("swing", IsLeader(e.unit) ? .55f : .2f, hu.weapon.type == WeaponType.Axe ? .75f : 1); break;
                case Ev.Relic:
                    int rn = (int)e.value; var rc = Models.RelicColor(rn); bool mine = IsLeader(e.unit);
                    if (rn == 1) { fx.Slash(at, e.angle, 3.4f, rc, 9, true); fx.Beam(at, e.angle, 8, 2.2f, rc, .35f, .8f); fx.Sparks(at + Vector3.up, Ui.Gold, 14, 8, .22f); Sound.Play("swingBig", mine ? .9f : .4f, .8f); }
                    else if (rn == 2) { var rq = at + new Vector3(Mathf.Sin(e.angle), 0, Mathf.Cos(e.angle)) * 1.2f; fx.Crack(rq, MeshKit.Hex(0xff6a14), 4.4f, .9f); fx.Ring(rq, MeshKit.Hex(0xff6a14), .6f, 4.6f, .5f); fx.Sparks(rq + Vector3.up * .2f, rc, 12, 7, .26f); Sound.Play("swingBig", mine ? .8f : .3f, .6f); if (mine) Shake(.6f); }
                    else if (rn == 3) fx.Shade(at + Vector3.up * .9f, rc, 1.4f, .34f);
                    else if (rn == 4) { fx.Ring(at, rc, .5f, 4.5f, .6f); fx.Rise(at, rc, 14, 1.2f); Sound.Play("buff", .5f, 1.2f); }
                    else if (rn == 5) { fx.Beam(at, e.angle, 6, 1.6f, rc, .22f, .9f); fx.Rise(at, rc, 6, .6f); Sound.Play("shoot", .5f, .8f); }
                    else { fx.Pillar(at, rc, 1, 5, .6f); fx.Rise(at, rc, 14, 1); Sound.Play("buff", .5f, 1.35f); }
                    if (rn != 3 && mine) hud.Word(at + Vector3.up * 2f, Relics.Of(rn).skill, rc); break;
                case Ev.Shoot: Sound.Play("shoot", .35f); break;
                case Ev.Charge: if (IsLeader(e.unit)) Sound.Play("charge", .5f); break;
                case Ev.ChargeReady: fx.Ring(at, Color.white, .3f, 1.5f, .3f); fx.Glow(at + Vector3.up, el, .4f, 1.8f, .3f); if (IsLeader(e.unit)) Sound.Play("ready", .7f); break;
                case Ev.Hit: case Ev.SkillHit:
                    var t = battle.enemies.Find(x => x.id == e.target); float y = t != null && t.def.boss ? 1.5f : .8f, r = t != null ? t.radius * .6f : .3f; var hp = at + new Vector3(Mathf.Sin(e.angle) * r + UnityEngine.Random.Range(-.25f, .25f), y + UnityEngine.Random.Range(-.3f, .3f), Mathf.Cos(e.angle) * r); var hs = e.type == Ev.SkillHit ? StyleBy(e.unit, e.element) : st; fx.Hit(hp, el, e.crit || e.type == Ev.SkillHit); if (e.type == Ev.Hit || UnityEngine.Random.value < .5f) fx.Spatter(hp, hs, e.crit || e.type == Ev.SkillHit ? 1 : 0); Hurt(e.target, Color.white); hud.Number(hp, e); Sound.Play(e.crit ? "crit" : "hit", IsLeader(e.unit) ? .6f : .28f, e.advantage > 0 ? 1.15f : 1);
                    if (IsLeader(e.unit)) { if (e.crit) { stop = Mathf.Max(stop, .05f); Shake(.25f); } else if (e.type == Ev.Hit) stop = Mathf.Max(stop, .022f); } break;
                case Ev.HeroHit: if (IsLeader(e.target) && e.value > 0 && battle.Leader.Alive && time > painAt) { if (Sound.Voice(battle.Leader.def.id, "hurt", 1)) painAt = time + 4; } Hurt(e.target, Ui.Red); if (e.value > 0) hud.Number(at + Vector3.up * 1.4f, e); fx.Hit(at + Vector3.up * .8f, Ui.Red, false); if (IsLeader(e.target)) { Shake(.55f); Sound.Play("hurt", .9f); hud.Pain(); } break;
                case Ev.Heal: hud.Number(at + Vector3.up * 1.5f, e); if (e.value > 25) { fx.Heal(at); Sound.Play("heal", .5f); } break;
                case Ev.Buff: fx.Ring(at, Ui.Gold, .3f, 1.3f, .5f); fx.Rise(at, Ui.Gold, 6, .5f); Sound.Play("buff", .45f); break;
                case Ev.Ailment: hud.Number(at + Vector3.up * 1.5f, e); break;
                case Ev.Dodge: fx.Glow(at + Vector3.up * .3f, new Color(1, 1, 1, .5f), .4f, 1.3f, .25f); if (IsLeader(e.unit)) Sound.Play("dodge", .5f); break;
                case Ev.Blocked: if (IsLeader(e.target)) { hud.Word(at + Vector3.up * 1.7f, "回避！", Ui.C(0x9fe8ff)); slow = Mathf.Max(slow, .22f); } break;
                case Ev.Ally: // リーダーの竜が、続けて力を貸す
                    var pal = battle.heroes.Find(h => h.id == e.unit); if (pal == null || pal.dragon == null) break; var ps = Fx.StyleOf(e.element, pal.dragon.ally); fx.Transform(P(pal.pos), el); fx.Cast(at, ps, e.value > 0 ? e.value : 3); fx.Pillar(at, el, 1.2f, 5, .6f); if (e.value > 0) later.Add(new Later { t = .3f, act = () => { fx.Storm(at, 0, new Area(Shape.Circle, e.value, 0), ps, true); fx.Burst(at, 0, new Area(Shape.Circle, e.value, 0), el, true); Shake(.6f); Sound.Play("boom", .6f); } });
                    Sound.Play("roar", .45f, 1.35f); Sound.Play(Sound.Of(ps), .7f); hud.CutIn(pal.dragon.id, e.text, el, true); break;
                case Ev.SkillCast:
                    var caster = battle.heroes.Find(h => h.id == e.unit); if (caster == null) break; int rank = IsLeader(e.unit) ? 3 : 2; if (e.value > 0) { if (caster.dragon != null && !Hush(caster.dragon.id)) Sound.Voice(caster.dragon.id, "breath", rank); } else Sound.Voice(caster.def.id, e.text == caster.def.s2.name ? "skill2" : "skill1", rank); var cs = StyleBy(e.unit, e.element); fx.Cast(at, cs, e.value > 0 ? 3.4f : 2.1f); fx.Ring(at, el, .4f, 2.6f, .5f); fx.Pillar(at, el, .8f, 4, .5f); Sound.Play("skill", IsLeader(e.unit) ? .8f : .4f); hud.CutIn(e.value > 0 && caster.dragon != null ? caster.dragon.id : caster.def.id, e.text, el, IsLeader(e.unit));
                    if (e.area != null && e.area.shape != Shape.Bolt && e.area.shape != Shape.Rain) later.Add(new Later { t = .3f, act = () => { fx.Burst(P(caster.pos), caster.angle, e.area, el, true); fx.Storm(P(caster.pos), caster.angle, e.area, cs, true); Sound.Play(Sound.Of(cs), IsLeader(e.unit) ? .9f : .4f); Shake(.5f); Sound.Play("boom", .6f); } }); if (IsLeader(e.unit)) stop = Mathf.Max(stop, .12f); break;
                case Ev.Transform: if (!Hush(battle.Leader.dragon.id)) Sound.Voice(battle.Leader.dragon.id, "transform"); fx.Transform(at, el); fx.Cast(at, st, 5); fx.Storm(at, 0, new Area(Shape.Circle, 4.5f, 0), st, true); Sound.Play("dragon"); Sound.Play(Sound.Of(st), .8f); Shake(1); stop = .2f; hud.CutIn(battle.Leader.dragon.id, e.text + "、竜化！", el, true); break;
                case Ev.TransformEnd: fx.Glow(at + Vector3.up, Color.white, 3, .5f, .4f); fx.Ring(at, Color.white, 2, .3f, .4f); break;
                case Ev.EnemyStrike: if (Talks(bossId) && e.value > 0 && time > bossAt && !battle.heroes.Exists(h => h.id == e.unit)) { if (Sound.Voice(bossId, UnityEngine.Random.value < .5f ? "attack1" : "attack2", 2)) bossAt = time + 7; } fx.Burst(at, e.angle, e.area, e.element == Element.Dark ? Ui.C(0xb06aff) : el, e.value > 0); bool ours = battle.heroes.Exists(h => h.id == e.unit); var foe = battle.enemies.Find(x => x.id == e.unit); var es = ours ? StyleBy(e.unit, e.element) : foe != null && (foe.def.name.Contains("氷") || foe.def.name.Contains("雪") || foe.def.name.Contains("ゆき")) ? Style.Ice : st; fx.Storm(at, e.angle, e.area, es, ours || e.value > 0); if (ours && es == Style.Violet) fx.Thunder(at, es, 8, 1.8f); if (ours || e.value > 0) Sound.Play(Sound.Of(es), .6f); Sound.Play(e.area.range > 3 ? "boom" : "swingBig", e.value > 0 ? .8f : .35f); if (e.value > 0) Shake(.55f); break;
                case Ev.EnemyWindup: var w = battle.enemies.Find(x => x.id == e.unit); if (w != null && w.def.boss) hud.BossAction(e.text, e.value); break;
                case Ev.EnemySpawn: fx.Pillar(at, Ui.C(0x9a7aff), .7f, 3, .5f); fx.Glow(at + Vector3.up * .5f, Ui.C(0x9a7aff), .4f, 1.7f, .4f); break;
                case Ev.BossAppear: var bu = battle.enemies.Find(x => x.id == e.unit); bossId = bu == null ? null : bu.def.id == "nerine2" ? "nerine" : bu.def.id; if (Talks(bossId)) Sound.Voice(bossId, "start"); Sound.Music(stage.theme.kind == 5 ? "last" : "boss"); Sound.Play("roar"); Shake(1.2f); fx.Transform(at, Ui.Red); hud.Big("WARNING", e.text, Ui.Red); break;
                case Ev.EnemyDead: if (e.value > 0 && Talks(bossId)) Sound.Voice(bossId, "down"); fx.Death(at, el, e.value > 0); Sound.Play("boom", e.value > 0 ? 1 : .35f, e.value > 0 ? .8f : 1.4f); if (e.value > 0) { slow = 1.3f; Shake(1.4f); } break;
                case Ev.HeroDown: var fallen = battle.heroes.Find(h => h.id == e.target); if (fallen != null) Sound.Voice(fallen.def.id, "down"); fx.Glow(at + Vector3.up * .5f, Ui.C(0x7088ff), .5f, 2.4f, .6f); Sound.Play("lose", .3f, 1.4f); hud.Word(at + Vector3.up * 1.6f, "戦闘不能", Ui.Red); break;
                case Ev.Break: fx.Ring(at, Ui.Gold, .5f, 7, .7f); fx.Glow(at + Vector3.up * 1.5f, Color.white, 1, 6, .5f); fx.Sparks(at + Vector3.up * 1.5f, Ui.Gold, 26, 9, .3f); Sound.Play("break"); slow = .7f; Shake(1.1f); hud.Big("BREAK!", "いまがチャンス！", Ui.Gold); break;
                case Ev.LessonDone: Sound.Play("ready", .8f); fx.Ring(at, Ui.Gold, .3f, 1.8f, .4f); fx.Rise(at, Ui.Gold, 10, .6f); hud.LessonDone(); if ((Lesson)(int)e.value == Lesson.Charge) { app.save.lessonsDone = true; app.Save(); } break;
                case Ev.Awaken:
                    // 森の声の主が目ざめる: 会話のあと、竜化ボタンが押されるまで待つ
                    app.save.lessonsDone = true; var chosen = battle.heroes.Find(h => h.id == e.unit); var ca = Of(e.unit); if (ca.dragon == null) { ca.dragon = Models.Dragon(chosen.dragon, root); ca.dragon.root.gameObject.SetActive(false); }
                    Sound.Play("roar", .9f, 1.2f); Shake(1); fx.Pillar(at, el, 1.4f, 9, 1.4f); fx.Ring(at, el, .5f, 6, .9f); fx.Rise(at, Ui.Gold, 24, 1.4f); var partner = chosen.dragon.id; hud.Awaken(battle.quest.awakening, el, () => Sound.Voice(partner, "awaken")); break;
                case Ev.Enrage: if (Talks(bossId)) Sound.Voice(bossId, "enrage"); fx.Ring(at, Ui.Red, .5f, 7, .8f); fx.Pillar(at, Ui.Red, 2, 6, .8f); Sound.Play("roar", 1, 1.15f); Shake(1); hud.Big("激昂", "攻撃がはげしくなった！", Ui.Red); break;
                case Ev.RoomClear: Sound.Play("gate"); hud.Big("CLEAR", "矢印の方へ進もう", Ui.C(0x9fe8ff)); break;
                case Ev.Orb: fx.Glow(at + Vector3.up * .5f, e.value == 0 ? Ui.Orange : Ui.Green, .3f, 1.3f, .25f); Sound.Play("item", .4f); break;
                case Ev.Chest: fx.Pillar(at, Ui.Gold, .8f, 5, .8f); fx.Sparks(at + Vector3.up * .8f, Ui.Gold, 18, 6, .22f); Sound.Play("win", .5f, 1.3f); hud.Word(at + Vector3.up * 1.8f, "宝箱！ 報酬アップ", Ui.Gold); break;
                case Ev.Victory: Sound.Music(""); later.Add(new Later { t = 1, act = () => { Sound.Music("victory"); hud.Big("VICTORY", "クエスト クリア！", Ui.Gold); } }); break;
                case Ev.Defeat: Sound.Music("defeat"); hud.Big("DEFEAT", battle.timeLeft <= 0 ? "時間切れ" : "全員たおれてしまった", Ui.C(0x8fa0e0)); break;
            }
        }
        /// <summary>攻撃のかけ声。操作している人だけ、少し間をあけて出す。</summary>
        void Shout(HeroUnit h, bool strong)
        {
            if (!IsLeader(h.id) || (strong ? time < heavyAt : time < shoutAt || UnityEngine.Random.value > .45f)) return;
            if (h.IsDragon) { if (!Hush(h.dragon.id) && Sound.Voice(h.dragon.id, "claw", 1)) shoutAt = time + 3.4f; return; }
            if (Sound.Voice(h.def.id, strong ? "heavy" : "attack" + UnityEngine.Random.Range(1, 4), strong ? 2 : 1)) { shoutAt = time + 2.6f; if (strong) heavyAt = time + 5; }
        }
        /// <summary>使っている技に合わせた見た目。凍らせる技は氷、桃の技は花びら。</summary>
        Style StyleBy(int unit, Element e) { var h = battle.heroes.Find(x => x.id == unit); return Fx.StyleOf(e, h != null && !h.IsDragon ? h.casting ?? h.def.s1 : null); }
        static bool Talks(string boss) { return boss == "vald" || boss == "valganos" || boss == "nerine"; }
        void Shake(float v) { shake = Mathf.Max(shake, v); }
        class Later { public float t; public Action act; } readonly List<Later> later = new List<Later>();
        public void TickLater(float dt) { if (paused) return; if (Fast) dt *= 2; for (int i = later.Count - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) { var a = later[i].act; later.RemoveAt(i); a(); } }

        public void Destroy()
        {
            foreach (var t in teles.Values) t.Destroy(); stage.Destroy(); fx.Destroy(); UnityEngine.Object.Destroy(root.gameObject); hud.Destroy();
        }
    }
}
