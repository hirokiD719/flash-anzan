using System.Collections.Generic;

namespace Eldrake.Core
{
    public enum UnitState { Idle, Move, Attack, Charging, ChargeAttack, Dodge, Skill, Transform, Windup, Strike, Recover, Stagger, Broken, Dead }

    public class Buff { public BuffKind kind; public float value, time; public bool relic; }
    public class Ailment { public Status kind; public float time, tick, damage; }

    public abstract class Unit
    {
        public int id; public string name; public Element element;
        public V2 pos; public float angle, radius = .45f;
        public float hp, maxHp, atk; public UnitState state = UnitState.Idle; public float stateTime;
        public readonly List<Buff> buffs = new List<Buff>();
        public readonly List<Ailment> ailments = new List<Ailment>();
        public float shield;
        public bool Alive { get { return state != UnitState.Dead; } }
        public abstract bool IsHero { get; }
        public void Set(UnitState s) { state = s; stateTime = 0; }
        public float BuffSum(BuffKind k)
        {
            float v = 0;
            foreach (var b in buffs) if (b.kind == k) v += b.value;
            return v;
        }
        public bool Has(Status s)
        {
            foreach (var a in ailments) if (a.kind == s) return true;
            return false;
        }
        public bool Disabled { get { return Has(Status.Freeze) || Has(Status.Stun); } }
    }

    public class HeroUnit : Unit
    {
        public override bool IsHero { get { return true; } }
        public HeroDef def; public WeaponDef weapon; public DragonDef dragon; public int slot, level;
        public int combo; public float comboWindow; public bool hitDone, queued;
        public float charge, invincible, dodgeCooldown, knock; public V2 dodgeDir;
        public float sp1, sp2; public SkillDef casting; public int ticksDone;
        public float dragonTime; public bool breathUsed;
        public float aiThink, aiReact; public V2 aiMove;
        public float damageDealt; public int downs; public Gear gear = Gear.None; public int relicCount; public LeaderSkill lead; public float allyWait;
        /// <summary>装備とリーダースキルを合わせた効果。</summary>
        public float Extra(CharmKind k) { return gear.Sum(k) + (lead != null ? lead.Of(def, k) : 0); }
        public bool IsDragon { get { return dragonTime > 0; } }
        /// <summary>行動を変えられるか（移動・攻撃の開始）。</summary>
        public bool Free { get { return (state == UnitState.Idle || state == UnitState.Move || state == UnitState.Charging) && !Disabled; } }
    }

    public class EnemyUnit : Unit
    {
        public override bool IsHero { get { return false; } }
        public EnemyDef def; public EnemyAttack attack; public float cooldown; public int repeatLeft;
        public float gauge, gaugeMax; public bool enraged; public HeroUnit target; public V2 dashFrom, dashTo;
        public float flinch; public int lastAttack = -1;
    }

    public class Projectile
    {
        public int id; public V2 pos, dir; public float speed, life, radius, damageMul; public Unit owner; public int hits;
        public bool fromHero; public Status status; public float statusChance, statusTime; public float breakMul = 1; public bool skill;
        public readonly HashSet<int> hit = new HashSet<int>(); public bool pierce, relic;
    }

    /// <summary>敵の攻撃の予告（赤い範囲）。時間がきたら当たり判定が出る。</summary>
    public class Telegraph
    {
        public int id; public Area area; public V2 pos; public float angle, time, duration;
        public EnemyUnit owner; public EnemyAttack attack; public bool dead;
        /// <summary>Rain は落下点の円、それ以外は敵の位置からの形。</summary>
        public Shape Kind { get { return area.shape == Shape.Rain ? Shape.Circle : area.shape; } }
        public float Range { get { return area.shape == Shape.Rain ? area.width : area.range; } }
    }

    public class DelayedHit
    {
        public HeroUnit owner; public EnemyUnit target; public Area area; public V2 pos; public float angle, delay, power; public SkillDef skill; public float breakMul; public bool dragon, relic;
    }

    public class Orb { public int id; public V2 pos; public int kind; public float life; }  // 0=竜力 1=回復
    public class Chest { public int id; public V2 pos; public bool opened; }

    public enum Ev
    {
        Swing, Charge, ChargeReady, Hit, HeroHit, Heal, Buff, Dodge, SkillCast, SkillHit, Shoot, Transform, TransformEnd, EnemyStrike, EnemyWindup,
        EnemyDead, EnemySpawn, HeroDown, Break, BreakEnd, Enrage, RoomClear, BossAppear, Orb, Chest, Ailment, Blocked, Victory, Defeat, LessonDone, Awaken, Relic, Ally
    }

    public struct BattleEvent
    {
        public Ev type; public int unit, target; public V2 pos; public float value, angle; public bool crit; public int advantage; public Area area; public string text; public Element element;
    }

    /// <summary>操作キャラへの1フレーム分の入力。</summary>
    public struct HeroInput
    {
        public V2 move; public bool attack, chargeHeld, dodge, skill1, skill2, dragon; public V2 dodgeDir;
    }
}
