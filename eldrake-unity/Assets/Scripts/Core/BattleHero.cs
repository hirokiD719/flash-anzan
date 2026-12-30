using System;

namespace Eldrake.Core
{
    // 冒険者の行動（操作キャラと、仲間のAI）
    public partial class Battle
    {
        static readonly ComboStep[] DragonCombo =
        {
            new ComboStep(.50f, .20f, 1.7f, 1, .8f, new Area(Shape.Cone, 4.4f, 150)), new ComboStep(.50f, .20f, 1.9f, 1, .8f, new Area(Shape.Cone, 4.4f, 150)),
            new ComboStep(.80f, .34f, 3.4f, 1, 1.2f, new Area(Shape.Circle, 4.8f, 0))
        };
        ComboStep[] ComboOf(HeroUnit h) { return h.IsDragon ? DragonCombo : h.weapon.combo; }
        public float ChargeRatio(HeroUnit h) { return M.Clamp(h.charge / h.weapon.chargeTime, 0, 1); }

        void TickHero(HeroUnit h)
        {
            h.stateTime += Dt;
            if (!h.Alive) return;
            TickStatus(h);
            h.invincible = Math.Max(0, h.invincible - Dt); h.dodgeCooldown = Math.Max(0, h.dodgeCooldown - Dt); h.comboWindow -= Dt;
            if (h.comboWindow <= 0 && h.state != UnitState.Attack) h.combo = 0;
            if (h.dragonTime > 0 && (h.dragonTime -= Dt) <= 0) { h.dragonTime = 0; h.combo = 0; h.casting = null; h.Set(UnitState.Idle); h.invincible = 1.2f; Emit(new BattleEvent { type = Ev.TransformEnd, unit = h.id, pos = h.pos }); }
            // スキルゲージは少しずつ自然にもたまる
            h.sp1 = Math.Min(h.def.s1.cost, h.sp1 + .35f * Dt); h.sp2 = Math.Min(h.def.s2.cost, h.sp2 + .35f * Dt);

            bool manual = h.slot == leader && !auto;
            var cmd = manual ? input : Think(h);
            if (!manual && h.slot == leader) { cmd.skill1 |= input.skill1; cmd.skill2 |= input.skill2; cmd.dragon |= input.dragon; }   // オート中もボタンは効く
            if (h.Disabled) { if (h.state != UnitState.Skill && h.state != UnitState.Transform) { h.Set(UnitState.Idle); h.charge = 0; } return; }

            switch (h.state)
            {
                case UnitState.Idle: case UnitState.Move: case UnitState.Charging: Act(h, cmd); break;
                case UnitState.Attack: TickAttack(h, cmd); break;
                case UnitState.ChargeAttack: TickChargeAttack(h); break;
                case UnitState.Dodge:
                    Move(h, h.dodgeDir * ((h.IsDragon ? 11f : 10.5f) * (1 - h.stateTime / DodgeTime * .55f) * Dt));
                    if (cmd.attack) h.queued = true;
                    if (h.stateTime >= DodgeTime) { h.Set(UnitState.Idle); if (h.queued) { h.queued = false; StartAttack(h); } }
                    break;
                case UnitState.Skill: TickSkill(h); break;
                case UnitState.Transform: h.invincible = .2f; if (h.stateTime > 1.1f) h.Set(UnitState.Idle); break;
                case UnitState.Stagger:
                    Move(h, h.dodgeDir * (h.knock * Math.Max(0, 1 - h.stateTime / .35f) * Dt));
                    if (cmd.dodge && h.stateTime > .15f && h.dodgeCooldown <= 0) StartDodge(h, cmd.dodgeDir);
                    else if (h.stateTime > .42f) h.Set(UnitState.Idle);
                    break;
            }
        }

        void Act(HeroUnit h, HeroInput cmd)
        {
            if (TrySpecial(h, cmd)) return;
            if (cmd.dodge && h.dodgeCooldown <= 0) { StartDodge(h, cmd.dodgeDir); return; }
            if (cmd.chargeHeld && !h.IsDragon)
            {
                if (h.state != UnitState.Charging) { h.Set(UnitState.Charging); h.charge = 0; Emit(new BattleEvent { type = Ev.Charge, unit = h.id, pos = h.pos }); }
                float before = h.charge; h.charge += Dt;
                if (before < h.weapon.chargeTime && h.charge >= h.weapon.chargeTime) Emit(new BattleEvent { type = Ev.ChargeReady, unit = h.id, pos = h.pos });
                if (cmd.move.Length > .1f) h.angle = M.TurnTo(h.angle, cmd.move.Angle, 10 * Dt);
                else { var t = Nearest(h.pos, 9); if (t != null) h.angle = M.TurnTo(h.angle, (t.pos - h.pos).Angle, 10 * Dt); }
                return;
            }
            if (h.state == UnitState.Charging)
            {
                if (h.charge >= h.weapon.chargeTime)
                {
                    h.Set(UnitState.ChargeAttack); h.ticksDone = 0; h.invincible = .25f;
                    Emit(new BattleEvent { type = Ev.Swing, unit = h.id, pos = h.pos, angle = h.angle, value = 9, area = h.weapon.chargeArea, element = h.element }); if (h.gear.relic == 1 || h.gear.relic == 2) RelicSkill(h);
                }
                else h.Set(UnitState.Idle);
                h.charge = 0; return;
            }
            if (cmd.attack) { StartAttack(h); return; }
            float len = Math.Min(1, cmd.move.Length);
            if (len > .12f)
            {
                h.angle = M.TurnTo(h.angle, cmd.move.Angle, 16 * Dt);
                Move(h, cmd.move.Normalized * ((h.IsDragon ? 6.4f : h.weapon.speed) * (len > .55f ? 1 : .55f) * Dt));
                if (h.state != UnitState.Move) h.Set(UnitState.Move);
            }
            else if (h.state != UnitState.Idle) h.Set(UnitState.Idle);
        }

        bool TrySpecial(HeroUnit h, HeroInput cmd)
        {
            if (cmd.dragon && CanTransform(h))
            {
                dragonGauge = 0; h.dragonTime = DragonDuration; h.breathUsed = false; h.combo = 0; h.charge = 0; h.ailments.Clear(); h.Set(UnitState.Transform);
                Emit(new BattleEvent { type = Ev.Transform, unit = h.id, pos = h.pos, element = h.dragon.element, text = h.dragon.name });
                return true;
            }
            if (h.IsDragon)
            {
                if ((cmd.skill1 || cmd.skill2) && !h.breathUsed) { h.breathUsed = true; StartSkill(h, h.dragon.breath); return true; }
                return false;
            }
            if (cmd.skill1 && h.sp1 >= h.def.s1.cost) { h.sp1 = 0; StartSkill(h, h.def.s1); return true; }
            if (cmd.skill2 && h.sp2 >= h.def.s2.cost) { h.sp2 = 0; StartSkill(h, h.def.s2); return true; }
            return false;
        }
        public bool CanTransform(HeroUnit h) { return dragonGauge >= 100 && h.dragon != null && !h.IsDragon && h.Alive; }

        void StartDodge(HeroUnit h, V2 dir)
        {
            h.dodgeDir = dir.Length > .1f ? dir.Normalized : V2.FromAngle(h.angle); h.angle = h.dodgeDir.Angle; h.charge = 0; h.queued = false;
            h.Set(UnitState.Dodge); h.invincible = .36f; h.dodgeCooldown = DodgeTime + .08f; Emit(new BattleEvent { type = Ev.Dodge, unit = h.id, pos = h.pos, angle = h.angle });
        }

        // ---------- 通常攻撃 ----------
        void StartAttack(HeroUnit h)
        {
            var c = ComboOf(h); if (h.combo >= c.Length) h.combo = 0;
            var t = Nearest(h.pos, h.IsDragon ? 8 : h.weapon.reach + 4);
            if (t != null) h.angle = (t.pos - h.pos).Angle;
            h.Set(UnitState.Attack); h.hitDone = false; h.queued = false;
            Emit(new BattleEvent { type = Ev.Swing, unit = h.id, pos = h.pos, angle = h.angle, value = h.combo, area = c[h.combo].area, element = h.IsDragon ? h.dragon.element : h.element });
        }

        void TickAttack(HeroUnit h, HeroInput cmd)
        {
            var c = ComboOf(h); var step = c[Math.Min(h.combo, c.Length - 1)];
            if (cmd.attack) h.queued = true;
            if (cmd.dodge && h.dodgeCooldown <= 0) { StartDodge(h, cmd.dodgeDir); return; }
            if (h.hitDone && TrySpecial(h, cmd)) return;
            if (h.stateTime < step.hitAt && step.lunge > 0)
            {
                // 敵にめりこまない範囲で踏みこむ
                var t = Nearest(h.pos, 7); float gap = t == null ? 9 : V2.Dist(t.pos, h.pos) - t.radius - h.radius;
                if (gap > .35f) Move(h, V2.FromAngle(h.angle) * (Math.Min(step.lunge + (t == null ? 0 : Math.Min(1.4f, Math.Max(0, gap - 1))), gap) / step.hitAt * Dt));
            }
            if (!h.hitDone && h.stateTime >= step.hitAt) { h.hitDone = true; if (h.gear.relic == 5 && !h.IsDragon && ++h.relicCount % 3 == 0) RelicSkill(h); Strike(h, step.area, step.power, step.hits, false, h.IsDragon ? 1.5f : 1); }
            if (h.stateTime >= step.duration || (h.hitDone && h.queued && h.stateTime >= step.duration * .82f))
            {
                h.combo = (h.combo + 1) % c.Length; h.comboWindow = .55f; h.Set(UnitState.Idle);
                if (h.queued) { h.queued = false; StartAttack(h); }
            }
        }

        void TickChargeAttack(HeroUnit h)
        {
            var w = h.weapon; const float dur = .45f;
            if (Math.Abs(w.chargeLunge) > .1f && h.stateTime < .25f) Move(h, V2.FromAngle(h.angle) * (w.chargeLunge / .25f * Dt));
            if (h.ticksDone < w.chargeHits && h.stateTime >= .1f + h.ticksDone * (.3f / w.chargeHits)) { h.ticksDone++; Strike(h, w.chargeArea, w.chargePower, 1, false, w.chargeBreak); }
            if (h.stateTime >= dur) h.Set(UnitState.Idle);
        }

        /// <summary>冒険者側の攻撃を1回出す。</summary>
        void Strike(HeroUnit h, Area a, float powerMul, int hits, bool skill, float breakMul)
        {
            var sk = skill ? h.casting : null;
            Status st = sk != null ? sk.status : Status.None; float ch = sk != null ? sk.statusChance : 0, stt = sk != null ? sk.statusTime : 0;
            if (a.shape == Shape.Bolt)
            {
                for (int i = 0; i < a.count; i++)
                {
                    float spread = a.count == 1 ? 0 : (i - (a.count - 1) / 2f) * (skill ? .16f : .1f);
                    var dir = V2.FromAngle(h.angle + spread);
                    shots.Add(new Projectile { id = nextId++, owner = h, fromHero = true, pos = h.pos + dir * .6f, dir = dir, speed = 17, life = a.range / 17f, radius = a.width, damageMul = powerMul, skill = skill, breakMul = breakMul, status = st, statusChance = ch, statusTime = stt, pierce = skill });
                }
                Emit(new BattleEvent { type = Ev.Shoot, unit = h.id, pos = h.pos, angle = h.angle }); return;
            }
            if (a.shape == Shape.Rain)
            {
                for (int i = 0; i < a.count; i++)
                {
                    var t = NthNearest(h.pos, i, a.range + 3); V2 p = t != null ? t.pos : h.pos + V2.FromAngle(h.angle) * 4;
                    if (i > 0) p += new V2(Rnd(-.9f, .9f), Rnd(-.9f, .9f));
                    delayed.Add(new DelayedHit { owner = h, area = a, pos = p, delay = .12f + i * .22f, power = powerMul, skill = sk, breakMul = breakMul, dragon = h.IsDragon });
                }
                return;
            }
            for (int i = 0; i < enemies.Count; i++)
            {
                var e = enemies[i];
                if (!e.Alive || !InArea(a.shape, a.range, a.width, h.pos, h.angle, e.pos, e.radius)) continue;
                for (int k = 0; k < hits && e.Alive; k++) HitEnemy(h, e, powerMul, skill, breakMul, st, ch, stt);
            }
        }

        // ---------- スキル ----------
        void StartSkill(HeroUnit h, SkillDef s)
        {
            var t = Nearest(h.pos, 12); if (t != null && s.area != null) h.angle = (t.pos - h.pos).Angle;
            if (!h.IsDragon && (h.gear.relic == 4 || h.gear.relic == 6)) RelicSkill(h);
            h.casting = s; h.ticksDone = 0; h.charge = 0; h.queued = false; h.Set(UnitState.Skill); h.invincible = s.castTime + .15f;
            Emit(new BattleEvent { type = Ev.SkillCast, unit = h.id, pos = h.pos, angle = h.angle, area = s.area, text = s.name, element = h.IsDragon ? h.dragon.element : h.element, value = h.IsDragon ? 1 : 0 });
        }

        void TickSkill(HeroUnit h)
        {
            var s = h.casting; if (s == null) { h.Set(UnitState.Idle); return; }
            const float start = .28f;
            if (s.dash > 0 && h.stateTime > start * .6f && h.stateTime < s.castTime * .8f)
            {
                var t = Nearest(h.pos, 5); bool through = s.area.shape == Shape.Line;
                if (through || t == null || V2.Dist(t.pos, h.pos) > t.radius + 1f) Move(h, V2.FromAngle(h.angle) * (s.dash / (s.castTime * .8f - start * .6f) * Dt));
            }
            int n = s.area == null ? 1 : s.hits;
            if (h.ticksDone < n && h.stateTime >= start + h.ticksDone * ((s.castTime - start - .1f) / n))
            {
                h.ticksDone++;
                if (s.area != null)
                {
                    // 帯の攻撃は、走りぬけた後ろ側にも当たるようにする
                    var keep = h.pos; if (s.dash > 4 && s.area.shape == Shape.Line) h.pos -= V2.FromAngle(h.angle) * (s.dash * .5f);
                    Strike(h, s.area, s.power, 1, true, 1.6f); h.pos = keep;
                }
                Give(s);
            }
            if (h.stateTime >= s.castTime) { h.casting = null; h.Set(UnitState.Idle); if (h.slot == 0 && !h.IsDragon && h.dragon != null) Ally(h, h.dragon.ally); }
        }

        // ---------- リーダーにつけた竜の追加スキル ----------
        /// <summary>出発したときのリーダーがスキルを使い終えると、つけた竜が続けて力を貸す。</summary>
        void Ally(HeroUnit h, SkillDef s)
        {
            if (s == null || h.allyWait > time || AllCleared) return; var t = Nearest(h.pos, 12); if (s.area != null && t == null) return;
            h.allyWait = time + s.cost; var at = s.area != null ? t.pos : h.pos; Emit(new BattleEvent { type = Ev.Ally, unit = h.id, pos = at, text = s.name, element = h.dragon.element, value = s.area != null ? s.area.range : 0 });
            if (s.area != null) for (int i = 0; i < s.hits; i++) delayed.Add(new DelayedHit { owner = h, area = new Area(Shape.Circle, s.area.range, s.area.range), pos = at, delay = .3f + i * .25f, power = s.power, skill = s, breakMul = 1.6f, dragon = true });
            Give(s);
        }
        void Give(SkillDef s)
        {
            if (s.heal > 0) foreach (var m in heroes) Heal(m, m.maxHp * s.heal);
            if (!s.hasBuff) return;
            foreach (var m in heroes)
            {
                if (!m.Alive) continue;
                m.buffs.RemoveAll(b => !b.relic && b.kind == s.buff && b.value <= s.buffValue);
                m.buffs.Add(new Buff { kind = s.buff, value = s.buffValue, time = s.buffTime });
                if (s.buff == BuffKind.Shield) m.shield = Math.Max(m.shield, m.maxHp * s.buffValue);
                Emit(new BattleEvent { type = Ev.Buff, target = m.id, pos = m.pos, value = (int)s.buff });
            }
        }

        // ---------- 竜装の専用の技 ----------
        void RelicSkill(HeroUnit h)
        {
            float k = h.gear.relicPower; var dir = V2.FromAngle(h.angle); Emit(new BattleEvent { type = Ev.Relic, unit = h.id, pos = h.pos, angle = h.angle, value = h.gear.relic, element = h.element });
            switch (h.gear.relic)
            {
                case 1: shots.Add(new Projectile { id = nextId++, owner = h, fromHero = true, relic = true, pos = h.pos + dir * .8f, dir = dir, speed = 13, life = .65f, radius = 1.2f, damageMul = k, breakMul = 1.5f, status = Status.Burn, statusChance = .5f, statusTime = 4, pierce = true }); break;
                case 2: delayed.Add(new DelayedHit { owner = h, area = new Area(Shape.Circle, 4.4f, 4.4f), pos = h.pos + dir * 1.2f, delay = .32f, power = k, breakMul = 5, relic = true }); break;
                case 4: foreach (var m in heroes) if (m.Alive) { m.buffs.RemoveAll(b => b.relic && b.kind == BuffKind.Shield); m.buffs.Add(new Buff { kind = BuffKind.Shield, value = k, time = 8, relic = true }); m.shield = Math.Max(m.shield, m.maxHp * k); Emit(new BattleEvent { type = Ev.Buff, target = m.id, pos = m.pos, value = (int)BuffKind.Shield }); } break;
                case 5: for (int i = -1; i <= 1; i++) { var d = V2.FromAngle(h.angle + i * .16f); shots.Add(new Projectile { id = nextId++, owner = h, fromHero = true, relic = true, pos = h.pos + d * .6f, dir = d, speed = 20, life = .6f, radius = .5f, damageMul = k, breakMul = 1, pierce = true }); } break;
                case 6: foreach (var m in heroes) if (m.Alive) { m.buffs.RemoveAll(b => b.relic && b.kind == BuffKind.Attack); m.buffs.Add(new Buff { kind = BuffKind.Attack, value = k, time = 8, relic = true }); Emit(new BattleEvent { type = Ev.Buff, target = m.id, pos = m.pos, value = (int)BuffKind.Attack }); } break;
            }
        }

        // ---------- 仲間のAI ----------
        public EnemyUnit Nearest(V2 p, float max) { return NthNearest(p, 0, max); }
        EnemyUnit NthNearest(V2 p, int n, float max)
        {
            EnemyUnit best = null; float bd = max; int alive = 0;
            foreach (var e in enemies) if (e.Alive && V2.Dist(e.pos, p) - e.radius < max) alive++;
            if (alive == 0) return null;
            n %= alive; float floor = float.MinValue;
            for (int k = 0; k <= n; k++)
            {
                EnemyUnit next = null; bd = max;
                foreach (var e in enemies)
                {
                    if (!e.Alive) continue;
                    float d = V2.Dist(e.pos, p) - e.radius;
                    if (d > floor && d < bd) { bd = d; next = e; }
                }
                if (next == null) break;
                best = next; floor = bd;
            }
            return best;
        }

        bool InDanger(HeroUnit h, out V2 escape)
        {
            escape = V2.Zero;
            foreach (var t in telegraphs)
            {
                if (t.dead || t.duration - t.time > .42f) continue;
                if (!InArea(t.Kind, t.Range, t.area.width, t.pos, t.angle, h.pos, h.radius)) continue;
                if (t.Kind == Shape.Line) { var f = V2.FromAngle(t.angle); var side = new V2(f.y, -f.x); escape = side * (V2.Dot(h.pos - t.pos, side) >= 0 ? 1 : -1); }
                else { escape = (h.pos - t.pos).Normalized; if (escape.Length < .1f) escape = V2.FromAngle(h.angle + 2); }
                return true;
            }
            return false;
        }

        HeroInput Think(HeroUnit h)
        {
            var cmd = new HeroInput(); V2 esc;
            if (InDanger(h, out esc))
            {
                // 予告1回につき1度だけ、避けられるかを決める
                if (h.aiReact <= 0) h.aiReact = Rnd() < (h.slot == leader ? .8f : .6f) ? 2 : 1;
                if (h.aiReact >= 2 && h.dodgeCooldown <= 0) { cmd.dodge = true; cmd.dodgeDir = esc; h.aiReact = 1; return cmd; }
            }
            else h.aiReact = 0;

            var t = Nearest(h.pos, 40);
            if (t == null)
            {
                V2 goal;
                if (h.slot == leader)
                {
                    if (AllCleared) return cmd;
                    goal = rooms[Math.Min(room, rooms.Count - 1)].Center;
                    // 近くの宝箱を先に開ける
                    foreach (var c in chests) if (!c.opened && !roomActive && SameRoom(c.pos, h.pos)) goal = c.pos;
                    if (!roomActive && room > 0 && goal.x == rooms[room].Center.x && goal.y == rooms[room].Center.y && !corridors[room - 1].Contains(h.pos, .8f) && !rooms[room].Contains(h.pos, .5f))
                    {
                        // 通路の正面までは横にだけ動く（中央へ戻ると、行ったり来たりして進めなくなる）
                        var pc = rooms[room - 1].Center; bool up = pc.x == goal.x; float off = up ? pc.x - h.pos.x : pc.y - h.pos.y;
                        if (Math.Abs(off) > .4f) goal = h.pos + (up ? new V2(off, 0) : new V2(0, off));
                    }
                }
                else goal = Leader.pos - V2.FromAngle(Leader.angle) * (1.6f + h.slot * .5f) + new V2(h.slot % 2 == 0 ? .8f : -.8f, 0);
                var d = goal - h.pos;
                if (d.Length > (h.slot == leader ? .3f : 1.2f)) cmd.move = d.Normalized;
                return cmd;
            }
            float dist = V2.Dist(t.pos, h.pos) - t.radius - h.radius;
            if (h.IsDragon)
            {
                if (dist > 2.2f) cmd.move = (t.pos - h.pos).Normalized; else if (!h.breathUsed && h.combo > 0) cmd.skill1 = true; else cmd.attack = true;
                return cmd;
            }
            if (h.slot == leader && CanTransform(h) && (t.def.boss || t.maxHp > 2000)) { cmd.dragon = true; return cmd; }
            if (dist < 7) { if (Useful(h, h.def.s1, dist)) cmd.skill1 = h.sp1 >= h.def.s1.cost; if (!cmd.skill1 && Useful(h, h.def.s2, dist)) cmd.skill2 = h.sp2 >= h.def.s2.cost; }
            if (cmd.skill1 || cmd.skill2) return cmd;
            float reach = h.weapon.reach;
            if (dist > reach) { cmd.move = (t.pos - h.pos).Normalized; return cmd; }
            bool ranged = reach > 5;
            if (ranged && dist < 2.2f && h.state != UnitState.Attack && Rnd() < .02f && h.dodgeCooldown <= 0) { cmd.dodge = true; cmd.dodgeDir = h.pos - t.pos; return cmd; }
            // ボスのブレイクゲージが残っていれば、ときどきため攻撃をまぜる。ため攻撃の竜装を持つ人は、いつもまぜる
            if (h.state == UnitState.Charging) { cmd.chargeHeld = h.charge < h.weapon.chargeTime + .05f; return cmd; }
            if ((t.def.boss && t.state != UnitState.Broken || h.gear.relic == 1 || h.gear.relic == 2) && h.state == UnitState.Idle && h.combo == 0 && Rnd() < (t.def.boss ? .3f : .15f)) { cmd.chargeHeld = true; return cmd; }
            cmd.attack = true; return cmd;
        }

        bool SameRoom(V2 a, V2 b) { foreach (var r in rooms) if (r.Contains(a, 0) && r.Contains(b, 0)) return true; return false; }

        bool Useful(HeroUnit h, SkillDef s, float dist)
        {
            if (s.heal > 0) { foreach (var m in heroes) if (m.Alive && m.hp < m.maxHp * .62f) return true; return s.hasBuff && s.buff != BuffKind.Regen && Boss != null; }
            if (s.hasBuff) return Boss != null || enemies.Count > 2;
            return dist < Math.Max(s.area.range - .5f, 1.5f);
        }
    }
}
