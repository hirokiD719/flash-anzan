using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    /// <summary>リーダー（隊の先頭）にしたときだけ、隊に効く力。戦闘中に操作する仲間を替えても、出発したときのリーダーの分が続く。</summary>
    public class LeaderSkill
    {
        /// <summary>element が null なら味方全体、あればその属性の味方だけに効く。</summary>
        public string name; public Element? element; public CharmKind[] kind; public int[] value;
        public bool Fits(HeroDef d) { return element == null || d.element == element; }
        public float Of(HeroDef d, CharmKind k) { float v = 0; if (Fits(d)) for (int i = 0; i < kind.Length; i++) if (kind[i] == k) v += value[i] * .01f; return v; }
        public string Text { get { return (element == null ? "味方全体の" : Elements.Name(element.Value) + "属性の味方の") + string.Join("、", kind.Select((k, i) => Charms.EffectName(k) + (k == CharmKind.Defense ? " -" : " +") + value[i] + "%").ToArray()); } }
    }

    public static class Leaders
    {
        const CharmKind Atk = CharmKind.Attack, Hp = CharmKind.Hp, Skill = CharmKind.Skill, Crit = CharmKind.Crit, Gain = CharmKind.Gain, Break = CharmKind.Break, Def = CharmKind.Defense;
        static LeaderSkill A(string name, CharmKind k, int v) { return new LeaderSkill { name = name, kind = new[] { k }, value = new[] { v } }; }
        static LeaderSkill A(string name, CharmKind k, int v, CharmKind k2, int v2) { return new LeaderSkill { name = name, kind = new[] { k, k2 }, value = new[] { v, v2 } }; }
        static LeaderSkill E(Element e, LeaderSkill s) { s.element = e; return s; }

        // ★3・★4 は効果が1つ。★5 は効果が2つで、量も大きい
        static readonly Dictionary<string, LeaderSkill> all = new Dictionary<string, LeaderSkill>
        {
            { "fio", A("狩人の合図", Crit, 5) }, { "gald", A("門番の守り", Hp, 8) }, { "riese", E(Element.Wind, A("朝の追い風", Atk, 10)) },
            { "allen", A("竜との約束", Atk, 10) }, { "mirei", A("水の祈り", Hp, 12) }, { "toto", A("宝さがしの勘", Gain, 12) }, { "igna", E(Element.Fire, A("火祭りの熱気", Atk, 18)) },
            { "nox", E(Element.Dark, A("星の導き", Skill, 22)) }, { "kai", E(Element.Water, A("船長の号令", Atk, 18)) }, { "coral", E(Element.Water, A("しずかな祈り", Hp, 20)) }, { "nerine", E(Element.Dark, A("届ける者の誓い", Atk, 28, Gain, 22)) }, { "mei", E(Element.Wind, A("もちもちの守り", Hp, 20)) },
            { "cocotte", E(Element.Fire, A("暖炉のぬくもり", Skill, 22)) }, { "gateau", E(Element.Light, A("できたての香り", Skill, 22)) }, { "rosetta", E(Element.Wind, A("ありがとうの花道", Atk, 28, Gain, 20)) }, { "komame", E(Element.Light, A("福のおすそわけ", Atk, 18)) },
            { "valerie", E(Element.Fire, A("赤獅子の軍旗", Atk, 30, Hp, 15)) }, { "celes", E(Element.Water, A("剣聖の間合い", Atk, 30, Crit, 8)) }, { "luxia", A("暁の誓い", Hp, 20, Def, 10) },
            { "shion", A("月影の教え", Atk, 14, Crit, 8) }, { "ordo", A("大賢者の知恵", Skill, 24, Gain, 15) }, { "iris", E(Element.Dark, A("黒百合の誓い", Atk, 30, Hp, 15)) },
            { "amane", E(Element.Light, A("初日のご加護", Atk, 30, Crit, 8)) }, { "shishiri", E(Element.Fire, A("獅子の気合い", Atk, 28, Break, 30)) }, { "sylvie", E(Element.Water, A("銀盤の花形", Atk, 25, Gain, 20)) },
            { "lumie", E(Element.Light, A("極光の道しるべ", Skill, 30, Hp, 18)) }, { "kureha", E(Element.Dark, A("鬼姫の威光", Atk, 24, Skill, 24)) }, { "momoha", E(Element.Wind, A("桃花の守り", Atk, 28, Def, 10)) }
        };
        public static LeaderSkill Of(HeroDef d) { LeaderSkill s; return d != null && all.TryGetValue(d.id, out s) ? s : null; }
    }
}
