using System;
using System.Collections.Generic;

namespace Eldrake.Core
{
    public enum Element { Fire, Water, Wind, Light, Dark }
    public enum WeaponType { Sword, Axe, Dagger, Lance, Bow, Staff }
    public enum Status { None, Burn, Poison, Freeze, Stun }
    public enum BuffKind { Attack, Defense, Crit, Regen, Shield, SkillGain }

    public static class Elements
    {
        /// <summary>火→風→水→火 の三すくみ。光と闇は互いに弱点。</summary>
        public static float Multiplier(Element atk, Element def)
        {
            if (Beats(atk, def)) return 1.5f;
            if (Beats(def, atk)) return 0.5f;
            return 1f;
        }

        public static bool Beats(Element a, Element b)
        {
            switch (a)
            {
                case Element.Fire: return b == Element.Wind;
                case Element.Wind: return b == Element.Water;
                case Element.Water: return b == Element.Fire;
                case Element.Light: return b == Element.Dark;
                default: return b == Element.Light;
            }
        }

        public static Element WeaknessOf(Element e)
        {
            foreach (Element x in Enum.GetValues(typeof(Element))) if (Beats(x, e)) return x;
            return e;
        }

        public static string Name(Element e) { return new[] { "火", "水", "風", "光", "闇" }[(int)e]; }
    }

    // ---- 攻撃の形 ----
    public enum Shape { Circle, Cone, Line, Bolt, Rain }

    /// <summary>
    /// 攻撃範囲。Circle=自分中心の円 / Cone=前方の扇 / Line=前方の帯 / Bolt=飛び道具 / Rain=相手の足もとへ落とす円。
    /// range は長さや半径、width は扇の角度(度)・帯の幅・弾や円の半径。
    /// </summary>
    [Serializable]
    public class Area
    {
        public Shape shape; public float range, width; public int count;
        public Area(Shape shape, float range, float width, int count = 1)
        { this.shape = shape; this.range = range; this.width = width; this.count = count; }
    }

    // ---- 武器 ----
    public class ComboStep
    {
        public float duration, hitAt, power, lunge; public int hits; public Area area;
        public ComboStep(float duration, float hitAt, float power, int hits, float lunge, Area area)
        { this.duration = duration; this.hitAt = hitAt; this.power = power; this.hits = hits; this.lunge = lunge; this.area = area; }
    }

    public class WeaponDef
    {
        public WeaponType type; public string name; public float reach, speed;
        public ComboStep[] combo;
        public float chargeTime, chargePower; public int chargeHits; public Area chargeArea; public float chargeLunge;
        /// <summary>ため攻撃がブレイクゲージを削る倍率。</summary>
        public float chargeBreak;
    }

    // ---- スキル ----
    public class SkillDef
    {
        public string name, desc; public Area area; public float power; public int hits = 1;
        public float cost, castTime = 0.9f, dash;
        public Status status; public float statusChance, statusTime;
        public float heal;                       // 最大HPに対する割合（味方全体）
        public bool hasBuff; public BuffKind buff; public float buffValue, buffTime;
    }

    // ---- 冒険者 ----
    public enum HairStyle { Short, Spiky, Long, Twin, Bob, Pony, Hood, Helm }

    public class Look
    {
        public HairStyle hair; public uint hairColor, main, sub, accent, eye, skin = 0xffe2cc;
        public bool cape, skirt, ears, bulky;
    }

    public class HeroDef
    {
        public string id, name, title, profile, quote; public Element element; public WeaponType weapon;
        /// <summary>イベント限定なら、そのイベントの id。ふつうの召喚には出ない。</summary>
        public string fes;
        public int rarity; public float hp, atk; public SkillDef s1, s2; public Look look;
    }

    // ---- 竜 ----
    public class DragonDef
    {
        public string id, name, title, profile; public Element element; public int rarity;
        /// <summary>イベント限定の竜なら、イベントの id。ふつうの召喚には出ない。</summary>
        public string fes;
        /// <summary>装備した冒険者の属性が一致したときの加護（攻撃・HP）。</summary>
        public float atkAura, hpAura; public SkillDef breath; /// <summary>リーダーにつけたときの追加スキル。リーダーがスキルを使うと、竜が続けて力を貸す。cost は、次に使えるまでの秒数。</summary>
        public SkillDef ally; public uint main, sub, accent; public int horns;
    }

    // ---- 敵 ----
    public enum EnemyLook { Slime, Goblin, Bat, Mage, Golem, Treant, Knight, Dragon, Mushroom, Wisp, Roller, Beetle, Mimic, Mochi, Yuki, Oni, Choco, Crab, Jelly, Ghost, Archer, Moray, Fish, Coral, Angler, Stamp, Sack, Unsaid, Whale }

    public class EnemyAttack
    {
        public string name; public Area area; public float power, windup, recover, trigger, dash;
        public Status status; public float statusChance; public float weight = 1; public bool onlyEnraged; public int repeat = 1;
    }

    public class EnemyDef
    {
        public string id, name; public EnemyLook look; public Element element; public float hp, atk, speed, radius, scale = 1;
        public bool boss; public float breakGauge; public EnemyAttack[] attacks; public float cooldown = 2f;
    }

    // ---- クエスト ----
    /// <summary>face は表情（"serious" など）。その絵が無い人物は、ふだんの顔で話す。</summary>
    public class Line { public string who, text, face; public Line(string who, string text, string face = "") { this.who = who; this.text = text; this.face = face; } }

    public class RoomDef
    {
        public float dx, dy;     // 前の部屋の中心からの移動。必ず縦か横のどちらかだけ
        public float w, h; public string[][] waves; public bool chest;
    }

    public class QuestDef
    {
        public string id, chapter, name, place; public Element enemyElement; public int theme;
        public float power, hardPower; public RoomDef[] rooms; public Line[] before, after;
        /// <summary>物語で仲間になる冒険者。出発前の会話のあと / 初めてクリアしたあと。</summary>
        public string joinBefore, joinAfter; /// <summary>初めてクリアしたあとに契約する竜（まだいなければ）。</summary>
        public string dragonAfter, dragonHero; public bool opensSummon;
        /// <summary>まだ契約していなければ、ボス戦の途中でこの竜が目ざめる。</summary>
        public string awakenDragon, awakenHero; public Line[] awakening; public bool lessons;
        public int recommended, hardRecommended, coin, mana, gem, exp; public float timeLimit = 300;
        /// <summary>ボス連戦の段（1〜3）。★の時間の条件（0なら2分30秒）と、部屋をこえるときに回復する割合。</summary>
        public int rush; public float fastTime, rest; public float Fast { get { return fastTime > 0 ? fastTime : Rewards.FastTime; } }
        /// <summary>サブクエストの種類と難度・塔の階（物語なら null と 0）。集まる素材。</summary>
        public string side; public int tier, floor, scale, light; /// <summary>属性の試練の番号（1〜5）。</summary>
        public int trial;
        /// <summary>期間限定イベントのクエストなら、そのイベントの id と、集まるものの数。</summary>
        public string fes; public int tama;
        /// <summary>物語の何章め（0から。第1部が0〜5、第2部は6から）の何話めか。</summary>
        public int part, episode;
        /// <summary>週替わりの強敵の段（1〜3）と特性。それ以外は 0 と null。</summary>
        public int hunt; public HuntTrait trait;
    }
}
