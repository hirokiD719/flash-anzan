using System.Collections.Generic;
using Eldrake.Core;
using UnityEngine;

namespace Eldrake.Game
{
    /// <summary>動かせるキャラクター1体分の部品。</summary>
    public class Rig
    {
        public Transform root, hips, head, armL, armR, legL, legR, weapon, weaponL, cape, tail, jaw;
        /// <summary>作り込んだ人物モデルだけにある関節。</summary>
        public Transform chest, foreL, foreR, shinL, shinR, blink;
        /// <summary>表情の面: 目を閉じる・笑う・にらむ・叫ぶ・食いしばる。無いものは null。</summary>
        public Transform[] faces; public readonly List<Spring> springs = new List<Spring>(); public float lastTime = -1;
        /// <summary>人物モデルの名前。立ち姿を人ごとに変えるために使う。</summary>
        public string id = ""; public bool humanoid, floating, slime, roll, enemy; public float height = 1.6f, scale = 1, restY = -1; public WeaponType weaponType;
        public readonly List<Renderer> renderers = new List<Renderer>();
        static MaterialPropertyBlock block;
        Color lastFlash = new Color(0, 0, 0, 0);

        public void Flash(Color c)
        {
            if (c == lastFlash) return;
            lastFlash = c; if (block == null) block = new MaterialPropertyBlock();
            block.SetColor("_Flash", c); foreach (var r in renderers) r.SetPropertyBlock(block);
        }
        public void Destroy() { if (root != null) Object.Destroy(root.gameObject); }
    }

    /// <summary>冒険者・竜・敵のモデルを、データの色と形から組み立てる。</summary>
    public static class Models
    {

        public static readonly uint[] ElementHex = { 0xff5a36, 0x3d9bff, 0x35c96f, 0xffd24a, 0xa06bff };
        public static Color ElementColor(Element e) { return MeshKit.Hex(ElementHex[(int)e]); }

        // ================= 冒険者 =================
        /// <param name="relic">つけている竜装の番号。手の武器を、その武器の形に持ちかえる。</param>
        public static Rig Hero(HeroDef d, Transform parent = null, int relic = 0, float size = 1)
        {
            var rig = new Rig { humanoid = true, weaponType = d.weapon, height = 1.7f }; CharModel.Load(d.id).Build(rig, parent, "Hero " + d.name); if (relic > 0) { var m = CharModel.Load(RelicFile(relic)); if (m != null) m.Hold(rig, size); } return rig;
        }
        public static string RelicFile(int relic) { return relic > 0 ? "relic" + relic : ""; }
        public static Color RelicColor(int relic) { return MeshKit.Hex(new uint[] { 0xffffff, 0xff8a2a, 0xffa52a, 0xb45aff, 0xffe08a, 0x5affb0, 0x7ab8ff }[relic]); }

        // ================= 竜 =================
        public static Rig Dragon(DragonDef d, Transform parent = null) { return Dragon(d.id, parent); }
        static Rig Dragon(string id, Transform parent) { var rig = new Rig { height = 2.9f, floating = true }; CharModel.Load(id).Build(rig, parent, "Dragon"); return rig; }

        // ================= 敵 =================
        /// <summary>敵が使うモデルのファイル名。</summary>
        public static string File(EnemyDef d) { return d.id == "nerine2" ? "nerine" : d.look == EnemyLook.Knight || d.look == EnemyLook.Dragon || d.look == EnemyLook.Archer || d.look == EnemyLook.Coral || d.look == EnemyLook.Angler || d.id == "kingcrab" || d.id == "echofish" ? d.id : d.id == "ghostcaptain" ? "captain" : d.look.ToString().ToLower(); }
        public static Rig Enemy(EnemyDef d, Element el, Transform parent = null)
        {
            Rig r;
            switch (d.look)
            {
                case EnemyLook.Slime: r = Mob("slime", (int)el, new Rig { height = 1.1f, slime = true }, parent); break;
                case EnemyLook.Goblin: r = Mob("goblin", (int)el, new Rig { height = 1.5f, humanoid = true, weaponType = WeaponType.Axe }, parent); break;
                case EnemyLook.Bat: r = Mob("bat", (int)el, new Rig { height = 1.8f, floating = true }, parent); break;
                case EnemyLook.Mage: r = Mob("mage", (int)el, new Rig { height = 1.9f, floating = true, humanoid = true, weaponType = WeaponType.Staff }, parent); break;
                case EnemyLook.Golem: r = Mob("golem", -1, new Rig { height = 2.9f, humanoid = true, weaponType = WeaponType.Axe }, parent); break;
                case EnemyLook.Treant: r = Mob("treant", -1, new Rig { height = 3.2f, humanoid = true, weaponType = WeaponType.Axe }, parent); break;
                case EnemyLook.Mushroom: r = Mob("mushroom", (int)el, new Rig { height = 1.3f, slime = true }, parent); break;
                case EnemyLook.Wisp: r = Mob("wisp", (int)el, new Rig { height = 1.9f, floating = true }, parent); break;
                case EnemyLook.Roller: r = Mob("roller", (int)el, new Rig { height = 1.2f, slime = true, roll = true }, parent); break;
                case EnemyLook.Beetle: r = Mob("beetle", (int)el, new Rig { height = 1.2f, slime = true }, parent); break;
                case EnemyLook.Mimic: r = Mob("mimic", (int)el, new Rig { height = 1.1f, slime = true }, parent); break;
                case EnemyLook.Mochi: r = Mob(d.id == "benimochi" ? "mochi2" : "mochi", -1, new Rig { height = 1.35f, slime = true }, parent); break;
                case EnemyLook.Yuki: r = Mob(d.id == "kuroyuki" ? "yuki2" : "yuki", -1, new Rig { height = 1.75f, slime = true }, parent); break;
                case EnemyLook.Oni: r = Mob(d.id == "kurooni" ? "oni2" : d.id == "akaoni" ? "oni" : "kooni", -1, new Rig { height = d.boss ? 1.9f : 1.6f, humanoid = true, weaponType = WeaponType.Axe }, parent); break;
                case EnemyLook.Choco: r = Mob(d.id == "rubyking" ? "choco2" : d.id == "chocoking" ? "choco" : "choco3", -1, new Rig { height = d.boss ? 1.45f : 1f, slime = true }, parent); break;
                case EnemyLook.Crab: r = Mob(File(d), -1, new Rig { height = 1.1f, slime = true }, parent); break;
                case EnemyLook.Jelly: r = Mob("jelly", -1, new Rig { height = 1.8f, floating = true }, parent); break;
                case EnemyLook.Ghost: r = Mob(File(d), -1, new Rig { height = 1.85f, floating = !d.boss, humanoid = true, weaponType = WeaponType.Sword }, parent); break;
                case EnemyLook.Archer: r = new Rig { height = 1.7f, humanoid = true, weaponType = WeaponType.Bow }; CharModel.Load(File(d)).Build(r, parent, d.id); break;
                case EnemyLook.Moray: r = Mob("moray", -1, new Rig { height = 1.3f, slime = true }, parent); break;
                case EnemyLook.Fish: r = Mob("echofish", -1, new Rig { height = 1.6f, floating = true }, parent); break;
                case EnemyLook.Coral: r = Mob("coralguard", -1, new Rig { height = 2.9f, humanoid = true, weaponType = WeaponType.Axe }, parent); break;
                case EnemyLook.Stamp: r = Mob("stamp", -1, new Rig { height = 1.5f, slime = true }, parent); break;
                case EnemyLook.Sack: r = Mob("sack", -1, new Rig { height = 1.3f, slime = true }, parent); break;
                case EnemyLook.Unsaid: r = Mob("unsaid", -1, new Rig { height = 1.6f, floating = true }, parent); break;
                case EnemyLook.Whale: r = Mob("whale", -1, new Rig { height = 3f, floating = true }, parent); break;
                case EnemyLook.Angler: r = Mob("angler", -1, new Rig { height = 2.3f, floating = true }, parent); break;
                case EnemyLook.Knight: r = Knight(d.id, parent); break;
                default: r = Dragon(d.id, parent); break;
            }
            r.scale = d.scale; r.root.localScale = Vector3.one * d.scale; r.root.gameObject.name = d.name; return r;
        }

        /// <summary>雑魚敵。形は共通で、絵だけ属性ごとに持つ（el が負なら1種類だけ）。</summary>
        static Rig Mob(string id, int el, Rig r, Transform parent) { r.enemy = true; CharModel.Load(id, el < 0 ? "" : "_" + el).Build(r, parent, id); return r; }

        static Rig Knight(string id, Transform parent) { var rig = new Rig { height = 1.85f, humanoid = true, weaponType = WeaponType.Sword }; CharModel.Load(id).Build(rig, parent, "Knight"); return rig; }
    }
}
