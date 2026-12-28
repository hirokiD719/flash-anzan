using System;

namespace Eldrake.Core
{
    // 敵の行動。追いかける → 予告を出す → 攻撃する → ひと息つく、のくりかえし
    public partial class Battle
    {
        const float BrokenTime = 6.5f;

        void TickEnemy(EnemyUnit e)
        {
            e.stateTime += Dt; e.flinch = Math.Max(0, e.flinch - Dt);
            if (!e.Alive) return;
            TickStatus(e);
            if (!e.Alive || (e.Disabled && e.state != UnitState.Broken)) { if (e.Alive && e.state == UnitState.Windup) { CancelAttack(e); e.Set(UnitState.Idle); } return; }
            switch (e.state)
            {
                case UnitState.Broken:
                    if (e.stateTime > BrokenTime) { e.gaugeMax *= 1.25f; e.gauge = e.gaugeMax; e.cooldown = .6f; e.Set(UnitState.Idle); Emit(new BattleEvent { type = Ev.BreakEnd, target = e.id, pos = e.pos }); }
                    return;
                case UnitState.Stagger: if (e.stateTime > .5f) { e.cooldown = Math.Max(e.cooldown, .5f); e.Set(UnitState.Idle); } return;
                case UnitState.Windup: return;      // 発動は予告の側で行う
                case UnitState.Strike:
                    if (e.attack.dash > 0)
                    {
                        float k = M.Clamp(e.stateTime / .28f, 0, 1); var want = e.dashFrom + (e.dashTo - e.dashFrom) * k; Move(e, want - e.pos);
                        if (e.stateTime < .28f) return;
                    }
                    if (e.stateTime < .2f) return;
                    if (e.repeatLeft > 0) { e.repeatLeft--; BeginAttack(e, e.attack, .75f); return; }
                    e.Set(UnitState.Recover); return;
                case UnitState.Recover:
                    if (e.stateTime > e.attack.recover) { e.cooldown = e.def.cooldown * Rnd(.7f, 1.15f) * (Trait.fast ? .55f : 1) * (e.enraged ? .65f : 1); e.Set(UnitState.Idle); }
                    return;
            }
            e.cooldown -= Dt; if (Trait.regen > 0 && e.def.boss) e.hp = Math.Min(e.maxHp, e.hp + e.maxHp * Trait.regen * Dt);
            if (e.target == null || !e.target.Alive || e.stateTime % 3 < Dt) e.target = PickTarget(e);
            if (e.target == null) return;
            var d = e.target.pos - e.pos; float dist = d.Length - e.target.radius;
            e.angle = M.TurnTo(e.angle, d.Angle, (e.def.boss ? 2.6f : 6f) * Dt);
            if (e.cooldown <= 0 && Math.Abs(M.WrapAngle(d.Angle - e.angle)) < .35f)
            {
                var a = PickAttack(e, dist);
                if (a != null) { e.repeatLeft = a.repeat - 1; BeginAttack(e, a, 1); return; }
            }
            float keep = e.def.look == EnemyLook.Mage ? 6 : e.def.look == EnemyLook.Wisp ? 4.5f : e.radius + 1.1f;
            if (dist > keep) { Move(e, V2.FromAngle(e.angle) * (e.def.speed * (e.enraged ? 1.2f : 1) * Dt)); if (e.state != UnitState.Move) e.Set(UnitState.Move); }
            else if (e.state != UnitState.Idle) e.Set(UnitState.Idle);
        }

        HeroUnit PickTarget(EnemyUnit e)
        {
            HeroUnit best = null; float bd = 1e9f;
            foreach (var h in heroes)
            {
                if (!h.Alive) continue;
                float d = V2.Dist(h.pos, e.pos) * Rnd(.7f, 1.3f) * (h.slot == leader ? .8f : 1);
                if (d < bd) { bd = d; best = h; }
            }
            return best;
        }

        EnemyAttack PickAttack(EnemyUnit e, float dist)
        {
            float total = 0;
            for (int i = 0; i < e.def.attacks.Length; i++) total += Weight(e, i, dist);
            if (total <= 0) return null;
            float r = Rnd() * total;
            for (int i = 0; i < e.def.attacks.Length; i++) { float w = Weight(e, i, dist); if (w > 0 && (r -= w) <= 0) { e.lastAttack = i; return e.def.attacks[i]; } }
            return null;
        }
        float Weight(EnemyUnit e, int i, float dist)
        {
            var a = e.def.attacks[i];
            if (dist > a.trigger || (a.onlyEnraged && !e.enraged)) return 0;
            return a.weight * (i == e.lastAttack && e.def.attacks.Length > 1 ? .15f : 1);
        }

        void BeginAttack(EnemyUnit e, EnemyAttack a, float speed)
        {
            e.attack = a; e.Set(UnitState.Windup);
            float dur = a.windup * speed * (e.enraged ? .88f : 1) * (Trait.fast ? .9f : 1);
            if (e.target != null && e.target.Alive) e.angle = (e.target.pos - e.pos).Angle;
            Emit(new BattleEvent { type = Ev.EnemyWindup, unit = e.id, pos = e.pos, text = a.name, value = dur });
            if (a.area.shape == Shape.Rain)
            {
                for (int i = 0; i < a.area.count; i++)
                {
                    V2 p;
                    if (i < heroes.Count && (heroes[(leader + i) % heroes.Count].Alive)) p = heroes[(leader + i) % heroes.Count].pos;
                    else { var r = rooms[Math.Min(room, rooms.Count - 1)]; p = new V2(Rnd(r.x0 + 2, r.x1 - 2), Rnd(r.y0 + 2, r.y1 - 2)); }
                    telegraphs.Add(new Telegraph { id = nextId++, area = a.area, pos = p, duration = dur + i * .12f, owner = e, attack = a });
                }
            }
            else if (a.area.shape == Shape.Bolt)
                for (int i = 0; i < a.area.count; i++)
                    telegraphs.Add(new Telegraph { id = nextId++, area = new Area(Shape.Line, a.area.range, a.area.width * 2), pos = e.pos, angle = e.angle + BoltSpread(a.area, i), duration = dur, owner = e, attack = a });
            else telegraphs.Add(new Telegraph { id = nextId++, area = a.area, pos = e.pos, angle = e.angle, duration = dur, owner = e, attack = a });
        }
        static float BoltSpread(Area a, int i) { return (i - (a.count - 1) / 2f) * .28f; }

        void CancelAttack(EnemyUnit e)
        {
            foreach (var t in telegraphs) if (t.owner == e) t.dead = true;
            e.repeatLeft = 0;
        }

        void TickTelegraphs()
        {
            for (int i = 0; i < telegraphs.Count; i++)
            {
                var t = telegraphs[i]; if (t.dead) continue;
                if (t.owner.Disabled) continue;
                t.time += Dt; if (t.time < t.duration) continue;
                t.dead = true; var e = t.owner; var a = t.attack;
                if (e.state == UnitState.Windup)
                {
                    e.Set(UnitState.Strike); e.dashFrom = e.pos; e.dashTo = e.pos + V2.FromAngle(e.angle) * a.dash;
                }
                if (a.area.shape == Shape.Bolt)
                {
                    var dir = V2.FromAngle(t.angle);
                    shots.Add(new Projectile { id = nextId++, owner = e, pos = t.pos + dir * (e.radius + .3f), dir = dir, speed = 9.5f, life = a.area.range / 9.5f, radius = a.area.width * .7f, damageMul = a.power, status = a.status, statusChance = a.statusChance });
                    Emit(new BattleEvent { type = Ev.Shoot, unit = e.id, pos = e.pos, angle = t.angle }); continue;
                }
                Emit(new BattleEvent { type = Ev.EnemyStrike, unit = e.id, pos = t.pos, angle = t.angle, area = new Area(t.Kind, t.Range, t.area.width), element = e.element, value = e.def.boss ? 1 : 0 });
                foreach (var h in heroes)
                    if (InArea(t.Kind, t.Range, t.area.width, t.pos, t.angle, h.pos, h.radius * .6f)) HitHero(e, h, a.power, a.status, a.statusChance);
            }
            telegraphs.RemoveAll(t => t.dead);
        }
    }
}
