using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    public class PartyMember { public HeroDef def; public DragonDef dragon; public int level = 1, weaponLevel = 1, awaken, dragonAwaken, bond = 1; public Gear gear = Gear.None; }

    public struct RectArea
    {
        public float x0, y0, x1, y1;
        public bool Contains(V2 p, float m) { return p.x >= x0 + m && p.x <= x1 - m && p.y >= y0 + m && p.y <= y1 - m; }
        public V2 Center { get { return new V2((x0 + x1) / 2, (y0 + y1) / 2); } }
    }

    public enum BattleResult { Playing, Victory, Defeat }

    /// <summary>
    /// 1クエスト分の戦闘。60分の1秒ずつ Step を呼ぶと進む。
    /// 表示側は公開フィールドと events を読むだけで、ここから Unity の機能は使わない。
    /// </summary>
    public partial class Battle
    {
        public const float Dt = 1f / 60f;
        public const float CorridorWidth = 6f, DragonDuration = 13f, DodgeTime = .46f;

        public readonly QuestDef quest; public readonly float power;
        public readonly List<HeroUnit> heroes = new List<HeroUnit>();
        public readonly List<EnemyUnit> enemies = new List<EnemyUnit>();
        public readonly List<Projectile> shots = new List<Projectile>();
        public readonly List<Telegraph> telegraphs = new List<Telegraph>();
        public readonly List<DelayedHit> delayed = new List<DelayedHit>();
        public readonly List<Orb> orbs = new List<Orb>();
        public readonly List<Chest> chests = new List<Chest>();
        public readonly List<BattleEvent> events = new List<BattleEvent>();
        public readonly List<RectArea> rooms = new List<RectArea>();
        public readonly List<RectArea> corridors = new List<RectArea>();   // corridors[i] は部屋 i と i+1 の間
        public int leader, room, wave = -1, roomsOpen = 1; public bool roomActive;
        public float dragonGauge, time, timeLeft; public int comboCount, maxCombo; public float comboTimer;
        public bool auto; public BattleResult result = BattleResult.Playing; public float endTimer; public int chestsOpened, totalDowns;
        public float hitStop;
        /// <summary>出発したときのリーダーのリーダースキル。</summary>
        public readonly LeaderSkill lead;
        HeroInput input; readonly Random rng; int nextId = 1; float spawnDelay;

        public HeroUnit Leader { get { return heroes[leader]; } }
        public bool AllCleared { get { return room >= rooms.Count; } }
        public EnemyUnit Boss { get { foreach (var e in enemies) if (e.def.boss && e.Alive) return e; return null; } }

        public Battle(QuestDef quest, bool hard, IEnumerable<PartyMember> party, int seed, bool awaken = false)
        {
            awakenPending = awaken && quest.awakenDragon != null;
            this.quest = quest; power = hard ? quest.hardPower : quest.power; rng = new Random(seed); timeLeft = quest.timeLimit;
            var c = V2.Zero;
            for (int i = 0; i < quest.rooms.Length; i++)
            {
                var r = quest.rooms[i]; var prev = c; c += new V2(r.dx, r.dy);
                rooms.Add(new RectArea { x0 = c.x - r.w / 2, x1 = c.x + r.w / 2, y0 = c.y - r.h / 2, y1 = c.y + r.h / 2 });
                if (i > 0)
                {
                    float h = CorridorWidth / 2; bool vertical = Math.Abs(r.dy) > Math.Abs(r.dx);
                    corridors.Add(vertical
                        ? new RectArea { x0 = c.x - h, x1 = c.x + h, y0 = Math.Min(prev.y, c.y), y1 = Math.Max(prev.y, c.y) }
                        : new RectArea { y0 = c.y - h, y1 = c.y + h, x0 = Math.Min(prev.x, c.x), x1 = Math.Max(prev.x, c.x) });
                }
                if (r.chest) chests.Add(new Chest { id = nextId++, pos = c + new V2(r.w / 2 - 2f, r.h / 2 - 2f) });
            }
            int slot = 0; lead = Leaders.Of(party.Select(m => m.def).FirstOrDefault());
            foreach (var m in party)
            {
                var stats = Growth.Stats(m, lead);
                heroes.Add(new HeroUnit
                {
                    id = nextId++, slot = slot, def = m.def, name = m.def.name, element = m.def.element, weapon = Db.Weapons[m.def.weapon], dragon = m.dragon, gear = m.gear, lead = lead,
                    level = m.level, hp = stats.hp, maxHp = stats.hp, atk = stats.atk, pos = new V2((slot % 2 == 0 ? -1 : 1) * (slot == 0 ? 0 : 1.3f), -4f - slot * .9f)
                });
                slot++;
            }
        }

        // ---------- 1フレーム ----------
        public void Step(HeroInput playerInput)
        {
            input = playerInput;
            if (result != BattleResult.Playing) { endTimer += Dt; TickShots(); return; }
            if (WaitingDragon()) return;
            if (!Peaceful) { time += Dt; timeLeft -= Dt; }
            if (comboTimer > 0 && (comboTimer -= Dt) <= 0) comboCount = 0;
            TickRooms();
            foreach (var h in heroes) TickHero(h);
            for (int i = 0; i < enemies.Count; i++) TickEnemy(enemies[i]);
            TickTelegraphs(); TickShots(); TickDelayed(); TickPickups(); Separate(); TickLesson(); TickAwaken();
            enemies.RemoveAll(e => !e.Alive && e.stateTime > 1.2f);
            if (heroes.TrueForAll(h => !h.Alive) || timeLeft <= 0) End(BattleResult.Defeat);
        }

        void End(BattleResult r)
        {
            if (result != BattleResult.Playing) return;
            result = r; telegraphs.Clear();
            Emit(new BattleEvent { type = r == BattleResult.Victory ? Ev.Victory : Ev.Defeat, pos = Leader.pos });
        }

        void Emit(BattleEvent e) { events.Add(e); }
        float Rnd() { return (float)rng.NextDouble(); }
        float Rnd(float a, float b) { return a + (b - a) * Rnd(); }

        // ---------- 部屋の進行 ----------
        void TickRooms()
        {
            if (AllCleared) return;
            var r = rooms[room]; var def = quest.rooms[room];
            if (!roomActive)
            {
                if (r.Contains(Leader.pos, 1.5f)) { roomActive = true; wave = -1; spawnDelay = room == 0 ? .6f : .15f; }
                return;
            }
            if (Peaceful) return;
            foreach (var e in enemies) if (e.Alive) return;
            if ((spawnDelay -= Dt) > 0) return;
            if (++wave < def.waves.Length) { SpawnWave(def.waves[wave], r); spawnDelay = .7f; return; }
            // この部屋は終わり
            room++; roomActive = false;
            if (AllCleared) { End(BattleResult.Victory); return; }
            roomsOpen = room + 1; Emit(new BattleEvent { type = Ev.RoomClear, pos = r.Center });
            foreach (var h in heroes)
            {
                if (h.Alive && quest.rest > 0) h.hp = Math.Min(h.maxHp, h.hp + h.maxHp * quest.rest); if (!h.Alive) { h.hp = h.maxHp * .3f; h.Set(UnitState.Idle); h.pos = Leader.Alive ? Leader.pos : r.Center; h.invincible = 2; }
            }
        }

        void SpawnWave(string[] ids, RectArea r)
        {
            int n = ids.Length; var c = r.Center;
            for (int i = 0; i < n; i++)
            {
                var d = Db.Enemy(ids[i]); V2 p;
                if (d.boss) p = c + new V2(0, 3f);
                else
                {
                    // 操作キャラから遠い側に、横一列に出す
                    var away = (c - Leader.pos).Normalized; if (away.Length < .5f) away = new V2(0, 1);
                    var side = new V2(-away.y, away.x);
                    p = c + away * (2.6f + (i % 2) * 1.5f) + side * ((i - (n - 1) / 2f) * 2.3f);
                }
                p = new V2(M.Clamp(p.x, r.x0 + 1.5f, r.x1 - 1.5f), M.Clamp(p.y, r.y0 + 1.5f, r.y1 - 1.5f));
                var e = new EnemyUnit
                {
                    id = nextId++, def = d, name = d.name, element = quest.enemyElement,
                    pos = p, angle = (Leader.pos - p).Angle, radius = d.radius, hp = d.hp * HpScale, maxHp = d.hp * HpScale, atk = d.atk * AtkScale,
                    cooldown = d.boss ? 2.2f : Rnd(1f, 2.4f), gauge = d.breakGauge * HpScale, gaugeMax = d.breakGauge * HpScale
                };
                enemies.Add(e);
                Emit(new BattleEvent { type = d.boss ? Ev.BossAppear : Ev.EnemySpawn, unit = e.id, pos = p, text = d.name });
            }
        }
        // 敵全体の強さはこの2行で調整する
        float HpScale { get { return power * 4.2f; } }
        float AtkScale { get { return (float)Math.Pow(power, .84) * 2.2f * Trait.atk; } }
        HuntTrait Trait { get { return quest.trait ?? HuntTrait.None; } }

        // ---------- 地形 ----------
        public bool Walkable(V2 p, float m)
        {
            for (int i = 0; i < rooms.Count && i < roomsOpen; i++) if (rooms[i].Contains(p, m)) return true;
            for (int i = 0; i < corridors.Count && i < roomsOpen - 1; i++) if (corridors[i].Contains(p, m)) return true;
            return false;
        }

        public bool Move(Unit u, V2 delta)
        {
            const float m = .5f; bool boss = !u.IsHero;
            Func<V2, bool> ok = p => boss && !AllCleared ? rooms[room].Contains(p, Math.Min(u.radius, 1.4f)) : Walkable(p, m);
            var to = u.pos + delta;
            if (ok(to)) { u.pos = to; return true; }
            var tx = new V2(to.x, u.pos.y); if (ok(tx)) { u.pos = tx; return true; }
            var ty = new V2(u.pos.x, to.y); if (ok(ty)) { u.pos = ty; return true; }
            return false;
        }

        void Separate()
        {
            for (int i = 0; i < heroes.Count; i++)
                for (int j = i + 1; j < heroes.Count; j++) Push(heroes[i], heroes[j], .5f, .5f);
            for (int i = 0; i < enemies.Count; i++)
            {
                for (int j = i + 1; j < enemies.Count; j++) Push(enemies[i], enemies[j], .5f, .5f);
                foreach (var h in heroes) if (h.state != UnitState.Dodge && h.casting == null) Push(h, enemies[i], 1, 0);
            }
        }
        void Push(Unit a, Unit b, float ka, float kb)
        {
            if (!a.Alive || !b.Alive) return;
            var d = a.pos - b.pos; float l = d.Length, min = (a.radius + b.radius) * .9f;
            if (l >= min) return;
            var n = l < .01f ? new V2(1, 0) : d * (1 / l); float o = Math.Min(min - l, .12f);
            if (ka > 0) Move(a, n * (o * ka));
            if (kb > 0) Move(b, n * (-o * kb));
        }

        // ---------- 当たり判定 ----------
        /// <summary>origin から angle の方向へ出した範囲に、半径 r の相手が入っているか。</summary>
        public static bool InArea(Shape shape, float range, float width, V2 origin, float angle, V2 p, float r)
        {
            var d = p - origin; float l = d.Length;
            switch (shape)
            {
                case Shape.Circle: return l <= range + r;
                case Shape.Cone:
                    if (l > range + r) return false;
                    if (l <= r + .3f) return true;
                    float half = width * .5f * M.PI / 180f + (float)Math.Asin(M.Clamp(r / l, 0, 1));
                    return Math.Abs(M.WrapAngle(d.Angle - angle)) <= half;
                case Shape.Line:
                    var f = V2.FromAngle(angle); float along = V2.Dot(d, f), side = Math.Abs(d.x * f.y - d.y * f.x);
                    return along >= -r && along <= range + r && side <= width * .5f + r;
            }
            return false;
        }

        // ---------- 状態異常・強化 ----------
        void TickStatus(Unit u)
        {
            for (int i = u.buffs.Count - 1; i >= 0; i--)
            {
                var b = u.buffs[i]; b.time -= Dt;
                if (b.kind == BuffKind.Regen)
                {
                    float before = b.time + Dt;
                    if (Math.Floor(before) != Math.Floor(b.time)) Heal(u, u.maxHp * b.value);
                }
                if (b.time <= 0) { u.buffs.RemoveAt(i); if (b.kind == BuffKind.Shield && !u.buffs.Exists(x => x.kind == BuffKind.Shield)) u.shield = 0; }
            }
            for (int i = u.ailments.Count - 1; i >= 0; i--)
            {
                var a = u.ailments[i]; a.time -= Dt;
                if (a.damage > 0 && (a.tick -= Dt) <= 0)
                {
                    a.tick = 1;
                    if (u.IsHero) u.hp = Math.Max(1, u.hp - a.damage);
                    else { u.hp -= a.damage; CheckAwaken((EnemyUnit)u); if (u.hp <= 0) Kill((EnemyUnit)u); }
                    Emit(new BattleEvent { type = Ev.Ailment, target = u.id, pos = u.pos, value = a.damage });
                }
                if (!u.Alive) return;      // 倒れたときに一覧は空になっている
                if (a.time <= 0) u.ailments.RemoveAt(i);
            }
        }

        void Inflict(Unit u, Status s, float chance, float time, float atk)
        {
            if (s == Status.None || !u.Alive || Rnd() > chance) return;
            var e = u as EnemyUnit;
            if (e != null && e.def.boss && (s == Status.Freeze || s == Status.Stun)) { chance *= .35f; if (Rnd() > .35f) return; time *= .6f; }
            if (u.IsHero) time = Math.Min(time, s == Status.Freeze || s == Status.Stun ? 1.6f : 6f);
            float dmg = s == Status.Burn ? atk * .35f : s == Status.Poison ? atk * .28f : 0;
            foreach (var a in u.ailments) if (a.kind == s) { a.time = Math.Max(a.time, time); return; }
            u.ailments.Add(new Ailment { kind = s, time = time, tick = 1, damage = dmg });
        }

        void Heal(Unit u, float amount)
        {
            if (!u.Alive || u.hp >= u.maxHp) return;
            u.hp = Math.Min(u.maxHp, u.hp + amount);
            Emit(new BattleEvent { type = Ev.Heal, target = u.id, pos = u.pos, value = amount });
        }

        // ---------- ダメージ ----------
        void HitEnemy(HeroUnit h, EnemyUnit e, float powerMul, bool skill, float breakMul, Status st = Status.None, float chance = 0, float stTime = 0, V2? from = null, bool relic = false, Element? by = null)
        {
            if (!e.Alive) return;
            var el = h.IsDragon && h.dragon != null ? h.dragon.element : h.element;
            if (by != null) el = by.Value; float mul = Elements.Multiplier(el, e.element);
            bool crit = Rnd() < .06f + h.BuffSum(BuffKind.Crit) + h.Extra(CharmKind.Crit);
            float dmg = h.atk * powerMul * mul * (1 + h.BuffSum(BuffKind.Attack)) * (crit ? 1.7f : 1) * Rnd(.95f, 1.05f);
            if (h.IsDragon) dmg *= 1.5f; else if (skill) dmg *= 1 + h.Extra(CharmKind.Skill);
            if (e.state == UnitState.Broken) dmg *= 1.5f; else if (e.def.boss) dmg *= Trait.guard; if (mul <= 1) dmg *= Trait.shell; if (!skill && !h.IsDragon) dmg *= Trait.normal;
            dmg = Math.Max(1, (float)Math.Round(dmg));
            e.hp -= dmg; h.damageDealt += dmg; e.flinch = .12f;
            comboCount++; comboTimer = 2.5f; maxCombo = Math.Max(maxCombo, comboCount);
            dragonGauge = Math.Min(100, dragonGauge + (skill ? .3f : .22f));
            if (!skill && !h.IsDragon && !relic)
            {
                float gain = (.95f * powerMul + .25f) * (1 + h.BuffSum(BuffKind.SkillGain) + h.Extra(CharmKind.Gain));
                h.sp1 = Math.Min(h.def.s1.cost, h.sp1 + gain); h.sp2 = Math.Min(h.def.s2.cost, h.sp2 + gain);
            }
            Emit(new BattleEvent { type = skill ? Ev.SkillHit : Ev.Hit, unit = h.id, target = e.id, pos = e.pos, value = dmg, crit = crit, advantage = mul > 1 ? 1 : mul < 1 ? -1 : 0, element = el, angle = ((from ?? h.pos) - e.pos).Angle });
            CheckAwaken(e); if (e.hp <= 0) { Kill(e); return; }
            if (crit && !relic && !h.IsDragon && h.gear.relic == 3) { delayed.Add(new DelayedHit { owner = h, target = e, pos = e.pos, delay = .12f, power = h.gear.relicPower, breakMul = 1, relic = true }); }
            Inflict(e, st, chance, stTime, h.atk);
            if (e.def.boss)
            {
                if (e.state != UnitState.Broken)
                {
                    e.gauge -= dmg / Trait.guard * .11f * breakMul * (1 + h.Extra(CharmKind.Break));
                    if (e.gauge <= 0) { CancelAttack(e); e.Set(UnitState.Broken); e.gauge = 0; dragonGauge = Math.Min(100, dragonGauge + 12); Emit(new BattleEvent { type = Ev.Break, target = e.id, pos = e.pos }); }
                }
                if (!e.enraged && e.hp < e.maxHp * .5f) { e.enraged = true; e.cooldown = .4f; Emit(new BattleEvent { type = Ev.Enrage, target = e.id, pos = e.pos }); }
            }
            else
            {
                // 小さな敵は、重い攻撃を受けると攻撃を中断する
                var away = (e.pos - (from ?? h.pos)).Normalized; Move(e, away * (skill || powerMul > 1.5f ? .45f : .12f));
                if ((powerMul >= 1.8f || breakMul > 1) && e.state != UnitState.Stagger) { CancelAttack(e); e.Set(UnitState.Stagger); }
            }
        }

        void Kill(EnemyUnit e)
        {
            if (!e.Alive) return;
            e.hp = 0; CancelAttack(e); e.Set(UnitState.Dead); e.ailments.Clear();
            Emit(new BattleEvent { type = Ev.EnemyDead, target = e.id, pos = e.pos, value = e.def.boss ? 1 : 0, element = e.element });
            dragonGauge = Math.Min(100, dragonGauge + 1.5f);
            if (Rnd() < .5f) orbs.Add(new Orb { id = nextId++, pos = e.pos, kind = Rnd() < .6f ? 0 : 1, life = 14 });
        }

        void HitHero(EnemyUnit e, HeroUnit h, float powerMul, Status st, float chance)
        {
            if (!h.Alive || h.invincible > 0) { if (h.Alive && h.state == UnitState.Dodge) Emit(new BattleEvent { type = Ev.Blocked, target = h.id, pos = h.pos }); return; }
            float mul = Elements.Multiplier(e.element, h.element);
            if (mul > 1) mul = 1.3f; else if (mul < 1) mul = .75f;
            float dmg = e.atk * powerMul * mul * (1 - Math.Min(.6f, h.BuffSum(BuffKind.Defense) + h.Extra(CharmKind.Defense))) * Rnd(.93f, 1.07f) * (e.enraged ? 1.12f : 1);
            if (h.slot != leader) dmg *= .7f;      // 仲間は避けるのが苦手なぶん、少し打たれ強い
            dmg = (float)Math.Round(dmg);
            if (h.IsDragon) { h.dragonTime = Math.Max(.01f, h.dragonTime - .7f); Emit(new BattleEvent { type = Ev.HeroHit, unit = e.id, target = h.id, pos = h.pos, value = 0 }); return; }
            float blocked = Math.Min(h.shield, dmg); h.shield -= blocked; dmg -= blocked;
            h.hp -= dmg;
            Emit(new BattleEvent { type = Ev.HeroHit, unit = e.id, target = h.id, pos = h.pos, value = dmg, advantage = mul > 1 ? 1 : 0 });
            if (h.hp <= 0)
            {
                h.hp = 0; h.Set(UnitState.Dead); h.buffs.Clear(); h.ailments.Clear(); h.downs++; totalDowns++; h.casting = null; h.charge = 0;
                Emit(new BattleEvent { type = Ev.HeroDown, target = h.id, pos = h.pos });
                if (h.slot == leader) SwitchToAlive();
                return;
            }
            if (st == Status.None && Trait.poison > 0) { st = Status.Poison; chance = Trait.poison; }
            Inflict(h, st, chance, 5, e.atk * .3f);
            if (powerMul >= 1.2f || h.state == UnitState.Charging || h.state == UnitState.Idle || h.state == UnitState.Move)
            {
                h.Set(UnitState.Stagger); h.charge = 0; h.knock = powerMul >= 1.2f ? 5f : 1.5f; h.dodgeDir = (h.pos - e.pos).Normalized; h.invincible = powerMul >= 1.2f ? .7f : .25f;
            }
        }

        void SwitchToAlive() { foreach (var h in heroes) if (h.Alive) { leader = h.slot; return; } }

        /// <summary>操作キャラを切りかえる。</summary>
        public bool SwitchLeader(int slot)
        {
            if (slot < 0 || slot >= heroes.Count || slot == leader || !heroes[slot].Alive || Leader.IsDragon) return false;
            if (Leader.state == UnitState.Charging) { Leader.charge = 0; Leader.Set(UnitState.Idle); }
            leader = slot; return true;
        }

        // ---------- 飛び道具・予約した攻撃・拾いもの ----------
        void TickShots()
        {
            for (int i = shots.Count - 1; i >= 0; i--)
            {
                var s = shots[i]; s.pos += s.dir * (s.speed * Dt); s.life -= Dt; bool gone = s.life <= 0;
                if (s.fromHero)
                {
                    for (int k = 0; k < enemies.Count && !gone; k++)
                    {
                        var e = enemies[k];
                        if (!e.Alive || s.hit.Contains(e.id) || V2.Dist(e.pos, s.pos) > e.radius + s.radius) continue;
                        s.hit.Add(e.id); HitEnemy((HeroUnit)s.owner, e, s.damageMul, s.skill, s.breakMul, s.status, s.statusChance, s.statusTime, s.pos - s.dir, s.relic);
                        if (!s.pierce) gone = true;
                    }
                }
                else if (result == BattleResult.Playing)
                {
                    foreach (var h in heroes)
                    {
                        if (!h.Alive || s.hit.Contains(h.id) || V2.Dist(h.pos, s.pos) > h.radius + s.radius) continue;
                        s.hit.Add(h.id); HitHero((EnemyUnit)s.owner, h, s.damageMul, s.status, s.statusChance);
                        if (h.state != UnitState.Dodge) gone = true;
                    }
                }
                if (gone) shots.RemoveAt(i);
            }
        }

        void TickDelayed()
        {
            for (int i = delayed.Count - 1; i >= 0; i--)
            {
                var d = delayed[i]; if ((d.delay -= Dt) > 0) continue;
                delayed.RemoveAt(i);
                if (d.target != null) { if (d.target.Alive) { Emit(new BattleEvent { type = Ev.Relic, unit = d.owner.id, pos = d.target.pos, value = 3, element = d.owner.element }); HitEnemy(d.owner, d.target, d.power, false, d.breakMul, relic: true); } continue; }
                Emit(new BattleEvent { type = Ev.EnemyStrike, unit = d.owner.id, pos = d.pos, area = new Area(Shape.Circle, d.area.width, 0), element = d.dragon ? d.owner.dragon.element : d.owner.element });
                for (int k = 0; k < enemies.Count; k++)
                {
                    var e = enemies[k];
                    if (e.Alive && V2.Dist(e.pos, d.pos) <= d.area.width + e.radius)
                        HitEnemy(d.owner, e, d.power, d.skill != null, d.breakMul, d.skill != null ? d.skill.status : Status.None, d.skill != null ? d.skill.statusChance : 0, d.skill != null ? d.skill.statusTime : 0, d.pos, d.relic, d.dragon && !d.owner.IsDragon && d.owner.dragon != null ? d.owner.dragon.element : (Element?)null);
                }
            }
        }

        void TickPickups()
        {
            for (int i = orbs.Count - 1; i >= 0; i--)
            {
                var o = orbs[i]; o.life -= Dt;
                if (Leader.Alive && V2.Dist(o.pos, Leader.pos) < 3f) o.pos += (Leader.pos - o.pos).Normalized * (9 * Dt);
                if (Leader.Alive && V2.Dist(o.pos, Leader.pos) < .7f)
                {
                    if (o.kind == 0) dragonGauge = Math.Min(100, dragonGauge + 8); else foreach (var h in heroes) Heal(h, h.maxHp * .08f);
                    Emit(new BattleEvent { type = Ev.Orb, pos = o.pos, value = o.kind }); orbs.RemoveAt(i);
                }
                else if (o.life <= 0) orbs.RemoveAt(i);
            }
            foreach (var c in chests)
                if (!c.opened && Leader.Alive && V2.Dist(c.pos, Leader.pos) < 1.6f)
                {
                    c.opened = true; chestsOpened++; dragonGauge = Math.Min(100, dragonGauge + 10);
                    foreach (var h in heroes) Heal(h, h.maxHp * .25f);
                    Emit(new BattleEvent { type = Ev.Chest, pos = c.pos, target = c.id });
                }
        }
    }
}
