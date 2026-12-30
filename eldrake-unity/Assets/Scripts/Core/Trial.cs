using System.Linq;

namespace Eldrake.Core
{
    /// <summary>属性の試練。有利な属性の攻撃でないと、ほとんど通らない。もう1つのきまりがあり、リーダースキルと竜をそろえて挑む。第1部をクリアすると挑める。</summary>
    public static class Trials
    {
        const string Gate = "q6"; public const string Title = "属性の試練";
        const float Shell = .12f;
        static QuestDef T(int n, string name, string place, Element e, int theme, float power, string boss, string mobs, HuntTrait trait)
        {
            trait.shell = Shell;
            return new QuestDef
            {
                id = "trial" + n, trial = n, chapter = Title, name = name, place = place, enemyElement = e, theme = theme, power = power, hardPower = power, recommended = 50, hardRecommended = 50, timeLimit = 180, fastTime = 120, trait = trait,
                rooms = new[] { new RoomDef { w = 18, h = 18, waves = new[] { mobs.Split(' ') } }, new RoomDef { dy = 27, w = 23, h = 23, waves = new[] { new[] { boss } } } },
                gem = 500, coin = 15000, scale = 16, light = 16
            };
        }
        public static readonly QuestDef[] All =
        {
            T(1, "焔の試練", "火の結界", Element.Fire, 1, 54f, "golem", "goblin goblin wisp wisp", new HuntTrait { name = "業火", desc = "攻撃が重い。HPか防御を高めて挑もう", tip = "HPや防御を上げるリーダースキルと、回復できる仲間を", atk = 1.3f }),
            T(2, "潮の試練", "水の結界", Element.Water, 8, 24f, "coralguard", "moray moray jelly jelly", new HuntTrait { name = "潮だまり", desc = "HPがもどる。攻撃を高めて押しきろう", tip = "攻撃を上げるリーダースキルで、もどるより早くけずろう", regen = .006f }),
            T(3, "嵐の試練", "風の結界", Element.Wind, 0, 44f, "treant", "mushroom mushroom bat bat", new HuntTrait { name = "かたい樹皮", desc = "ふだんは半減。ブレイクをねらおう", tip = "ため攻撃と、ブレイクを高めるリーダースキルで", guard = .5f }),
            T(4, "光の試練", "光の結界", Element.Light, 3, 31f, "guardian", "mage mage wisp wisp", new HuntTrait { name = "聖なる盾", desc = "通常攻撃が効きにくい。スキルで勝負", tip = "スキルを高めるリーダースキルと、ゼファールの追い風で", normal = .35f }),
            T(5, "闇の試練", "闇の結界", Element.Dark, 5, 30f, "valganos", "ghost ghost sack sack", new HuntTrait { name = "深い夜", desc = "休まず攻め、毒もある。守りを固めよう", tip = "防御や盾の竜と、回復できる仲間で、長くもちこたえよう", fast = true, poison = .4f }),
        };
        public static bool Open(SaveData s) { return s.Quest(Gate).stars > 0; }
        public static string GateName { get { return Db.Quest(Gate).chapter; } }
        public static int Stars(SaveData s) { return All.Sum(q => s.Quest(q.id).stars); }
        /// <summary>有利な属性の仲間が、隊に何人いるか。</summary>
        public static int Ready(SaveData s, QuestDef q) { var w = Elements.WeaknessOf(q.enemyElement); return s.party.Count(id => Db.Hero(id).element == w); }
    }
}
