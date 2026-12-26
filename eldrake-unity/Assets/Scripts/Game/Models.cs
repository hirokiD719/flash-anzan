using System.Collections.Generic;
using Eldrake.Core;
using UnityEngine;

namespace Eldrake.Game
{
    /// <summary>動かせるキャラクター1体分の部品。</summary>
    public class Rig
    {
        public Transform root, hips, head, armL, armR, legL, legR, weapon, weaponL, cape, tail, jaw;
        public bool humanoid, floating, slime; public float height = 1.6f, scale = 1, restY = -1; public WeaponType weaponType;
        public readonly List<MeshRenderer> renderers = new List<MeshRenderer>();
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
        static readonly Dictionary<string, Mesh> cache = new Dictionary<string, Mesh>();
        static Color32 H(uint c) { return MeshKit.Hex(c); }
        static Vector3 V(float x, float y, float z) { return new Vector3(x, y, z); }
        const uint Steel = 0xdfe6f2, DarkSteel = 0x7d879c, Gold = 0xf0bd4a, Wood = 0x8a5a34, Ink = 0x2a2233;

        public static readonly uint[] ElementHex = { 0xff5a36, 0x3d9bff, 0x35c96f, 0xffd24a, 0xa06bff };
        public static Color ElementColor(Element e) { return MeshKit.Hex(ElementHex[(int)e]); }

        delegate void Draw(MeshKit k);
        static Transform Joint(Transform parent, string name, Vector3 at) { var t = new GameObject(name).transform; t.SetParent(parent, false); t.localPosition = at; return t; }
        static void Part(Rig rig, Transform joint, string key, Draw draw)
        {
            Mesh m; if (!cache.TryGetValue(key, out m) || m == null) { var k = new MeshKit(); draw(k); m = k.Build(key); cache[key] = m; }
            rig.renderers.Add(Mats.Attach(joint, "mesh", m, Mats.Toon));
        }

        // ================= 冒険者 =================
        public static Rig Hero(HeroDef d, Transform parent = null)
        {
            var L = d.look; float w = L.bulky ? 1.22f : 1; string id = d.id + "/";
            var rig = new Rig { humanoid = true, weaponType = d.weapon, height = 1.7f };
            rig.root = Joint(parent, "Hero " + d.name, Vector3.zero); rig.hips = Joint(rig.root, "hips", V(0, .5f, 0));
            rig.legL = Joint(rig.hips, "legL", V(-.13f * w, 0, 0)); rig.legR = Joint(rig.hips, "legR", V(.13f * w, 0, 0));
            foreach (var leg in new[] { rig.legL, rig.legR })
                Part(rig, leg, id + "leg", k => k.Tube(V(0, .04f, 0), V(0, -.28f, 0), .095f * w, .085f * w, H(L.skirt ? L.skin : MeshKit.Shade(L.sub, .75f)))
                    .Tube(V(0, -.18f, 0), V(0, -.44f, 0), .12f * w, .105f * w, H(MeshKit.Shade(L.main, .62f))).Tube(V(0, -.16f, 0), V(0, -.2f, 0), .135f * w, .135f * w, H(L.accent))
                    .Ball(V(0, -.43f, .05f), V(.115f * w, .075f, .17f), H(MeshKit.Shade(L.main, .5f))));
            Part(rig, rig.hips, id + "body", k => Torso(k, L, w));
            rig.head = Joint(rig.hips, "head", V(0, .5f, 0)); Part(rig, rig.head, id + "head", k => Head(k, L));
            float ax = .235f * w;
            rig.armL = Joint(rig.hips, "armL", V(-ax, .38f, 0)); rig.armR = Joint(rig.hips, "armR", V(ax, .38f, 0));
            for (int i = 0; i < 2; i++)
            {
                int s = i == 0 ? -1 : 1;
                Part(rig, i == 0 ? rig.armL : rig.armR, id + "arm" + i, k =>
                {
                    k.Ball(V(s * .02f, 0, 0), V(.105f * w, .1f * w, .105f * w), H(L.bulky ? L.sub : L.main)).Tube(V(s * .02f, 0, 0), V(s * .05f, -.2f, 0), .075f * w, .07f * w, H(L.main))
                     .Tube(V(s * .05f, -.17f, 0), V(s * .06f, -.29f, 0), .1f * w, .085f * w, H(L.sub)).Ball(V(s * .06f, -.33f, 0), .072f * w, H(L.skin));
                    if (L.bulky) k.Ball(V(s * .05f, .05f, 0), V(.17f, .12f, .17f), H(Steel)).Ball(V(s * .05f, .1f, 0), V(.07f, .07f, .07f), H(Gold));
                });
            }
            rig.weapon = Joint(rig.armR, "weapon", V(.06f, -.34f, 0)); rig.weaponL = Joint(rig.armL, "weaponL", V(-.06f, -.34f, 0));
            uint el = ElementHex[(int)d.element];
            bool left = d.weapon == WeaponType.Bow || d.weapon == WeaponType.Dagger;
            if (d.weapon != WeaponType.Bow) Part(rig, rig.weapon, "weapon" + d.weapon + d.element + (d.rarity >= 5), k => Weapon(k, d.weapon, el, d.rarity >= 5));
            if (left) Part(rig, rig.weaponL, "weapon" + d.weapon + d.element + (d.rarity >= 5), k => Weapon(k, d.weapon, el, d.rarity >= 5));
            if (L.cape)
            {
                rig.cape = Joint(rig.hips, "cape", V(0, .42f, -.13f));
                Part(rig, rig.cape, id + "cape", k =>
                {
                    for (int i = -2; i < 2; i++)
                    {
                        float x0 = i * .11f, x1 = (i + 1) * .11f, z0 = -.05f * Mathf.Cos(x0 * 6), z1 = -.05f * Mathf.Cos(x1 * 6);
                        k.Plate(H(i % 2 == 0 ? L.accent == 0xf2b13a ? L.main : L.sub : MeshKit.Shade(L.accent == 0xf2b13a ? L.main : L.sub, .9f)), V(x0, 0, z0), V(x1, 0, z1), V(x1 * 1.75f, -.66f - (i % 2 == 0 ? .05f : 0), z1 - .16f), V(x0 * 1.75f, -.66f - (i % 2 == 0 ? 0 : .05f), z0 - .16f));
                    }
                });
            }
            return rig;
        }

        static void Torso(MeshKit k, Look L, float w)
        {
            k.Tube(V(0, -.04f, 0), V(0, .42f, 0), .19f * w, .165f * w, H(L.main), 14, .82f);
            k.Ball(V(0, .4f, 0), V(.2f * w, .09f, .15f * w), H(L.main));
            k.Tube(V(0, .06f, 0), V(0, .12f, 0), .202f * w, .2f * w, H(MeshKit.Shade(L.sub, .55f)), 14, .85f).Box(V(0, .09f, .165f * w), V(.09f, .075f, .03f), H(Gold));
            // 前だて・えり・胸の飾り
            k.Box(V(0, .25f, .137f * w), V(.13f * w, .26f, .05f), H(L.sub), V(-3, 0, 0)).Ball(V(0, .36f, .16f * w), .045f, H(L.accent));
            k.Tube(V(0, .41f, 0), V(0, .5f, .01f), .12f, .085f, H(L.sub));
            if (L.skirt)
            {
                for (int i = 0; i < 10; i++)
                {
                    float a = i * 36 * Mathf.Deg2Rad, b = (i + 1) * 36 * Mathf.Deg2Rad; Vector3 d0 = V(Mathf.Sin(a), 0, Mathf.Cos(a)), d1 = V(Mathf.Sin(b), 0, Mathf.Cos(b));
                    k.Plate(H(i % 2 == 0 ? L.main : MeshKit.Shade(L.main, .92f)), d0 * .19f + V(0, .08f, 0), d1 * .19f + V(0, .08f, 0), d1 * .35f + V(0, -.17f, 0), d0 * .35f + V(0, -.17f, 0));
                    k.Plate(H(L.accent), d0 * .35f + V(0, -.165f, 0), d1 * .35f + V(0, -.165f, 0), d1 * .365f + V(0, -.2f, 0), d0 * .365f + V(0, -.2f, 0));
                }
            }
            else k.Tube(V(0, .06f, 0), V(0, -.13f, 0), .2f * w, .25f * w, H(L.main), 14, .85f).Tube(V(0, -.12f, 0), V(0, -.15f, 0), .255f * w, .258f * w, H(L.accent), 14, .85f);
            if (L.bulky) k.Ball(V(0, .24f, .04f), V(.24f, .19f, .17f), H(Steel)).Box(V(0, .24f, .2f), V(.05f, .22f, .04f), H(Gold));
        }

        static void Head(MeshKit k, Look L)
        {
            var hair = H(L.hairColor); var hair2 = H(MeshKit.Shade(L.hairColor, .84f)); var c = V(0, .31f, 0); var skin = H(L.skin);
            k.Ball(c, V(.315f, .3f, .3f), skin, default(Vector3), 20, 14).Ball(V(0, .13f, .1f), V(.17f, .1f, .16f), skin);
            // 顔。大きめの目と、小さな口
            k.NoLine();
            foreach (int s in new[] { -1, 1 })
            {
                k.Ball(V(s * .118f, .275f, .262f), V(.066f, .092f, .038f), MeshKit.Hex(0xffffff), V(0, s * 21, 0))
                 .Ball(V(s * .116f, .27f, .278f), V(.052f, .08f, .032f), H(MeshKit.Shade(L.eye, .75f)), V(0, s * 21, 0))
                 .Ball(V(s * .115f, .255f, .292f), V(.034f, .045f, .024f), H(L.eye), V(0, s * 21, 0)).Ball(V(s * .116f, .275f, .297f), V(.021f, .036f, .02f), H(Ink), V(0, s * 21, 0))
                 .Ball(V(s * .132f, .312f, .3f), V(.018f, .021f, .013f), MeshKit.Glow(0xffffff)).Ball(V(s * .098f, .235f, .306f), V(.01f, .011f, .009f), MeshKit.Glow(0xffffff))
                 .Tube(V(s * .055f, .358f, .298f), V(s * .172f, .354f, .262f), .013f, .016f, H(Ink), 6).Tube(V(s * .06f, .41f, .29f), V(s * .165f, .418f, .256f), .009f, .013f, H(MeshKit.Shade(L.hairColor, .6f)), 6)
                 .Ball(V(s * .185f, .185f, .222f), V(.042f, .02f, .02f), H(0xffb0a0), V(0, s * 38, 0)).Ball(V(s * .312f, .27f, 0), V(.035f, .065f, .05f), skin);
                if (L.ears) k.WithLine().Tube(V(s * .3f, .28f, -.02f), V(s * .5f, .37f, -.09f), .06f, .004f, skin, 8, .5f).NoLine();
            }
            k.Ball(V(0, .165f, .272f), V(.028f, .011f, .012f), H(0xb5564e)).WithLine();
            if (L.hair == HairStyle.Hood)
            {
                var hood = H(L.main); k.Ball(V(0, .33f, -.06f), V(.375f, .37f, .34f), hood, V(-32, 0, 0), 18, 12, 0, .6f).Ball(V(0, .2f, -.15f), V(.33f, .28f, .23f), hood).Tube(V(0, .52f, -.24f), V(0, .42f, -.56f), .15f, .01f, hood);
                foreach (int s in new[] { -1, 1 }) k.Tube(V(s * .16f, .6f, -.04f), V(s * .23f, .82f, -.07f), .1f, .008f, hood, 8, .6f);
            }
            else k.Ball(V(0, .345f, -.035f), V(.345f, .325f, .33f), hair, V(-24, 0, 0), 20, 12, 0, .56f).Ball(V(0, .27f, -.11f), V(.31f, .28f, .235f), hair);
            // 前髪。額の上に、ふさを並べる
            float[] bx = { -.25f, -.15f, -.045f, .07f, .17f, .26f }; float[] by = { .3f, .36f, .4f, .375f, .355f, .29f };
            for (int i = 0; i < bx.Length; i++)
            {
                float x = bx[i], z = Mathf.Sqrt(Mathf.Max(0, .115f - x * x)); k.Tube(V(x * .75f, .55f, z * .55f + .02f), V(x * 1.08f, by[i], z + .012f), .1f, .012f, i % 2 == 0 ? hair : hair2, 8, .55f);
            }
            switch (L.hair)
            {
                case HairStyle.Spiky:
                    for (int i = 0; i < 11; i++) { float a = i * 2.4f, r = .1f + i * .021f; var d = V(Mathf.Sin(a) * r, .62f - i * .026f, -Mathf.Abs(Mathf.Cos(a)) * r - .04f); k.Tube(d * .9f, d + (d - c).normalized * .2f + V(0, .03f, -.05f), .11f, .006f, i % 2 == 0 ? hair : hair2, 7); }
                    break;
                case HairStyle.Long:
                    for (int i = -2; i <= 2; i++) k.Tube(V(i * .11f, .36f, -.2f), V(i * .15f, -.26f - (i % 2 == 0 ? .1f : 0), -.27f + Mathf.Abs(i) * .025f), .15f, .025f, i % 2 == 0 ? hair : hair2, 9, .75f);
                    foreach (int s in new[] { -1, 1 }) k.Tube(V(s * .28f, .36f, .06f), V(s * .27f, -.05f, .13f), .075f, .015f, hair2, 8);
                    break;
                case HairStyle.Twin:
                    foreach (int s in new[] { -1, 1 }) k.Ball(V(s * .33f, .48f, -.08f), .065f, H(L.accent)).Tube(V(s * .33f, .48f, -.08f), V(s * .53f, .2f, -.13f), .07f, .125f, hair, 9).Tube(V(s * .53f, .21f, -.13f), V(s * .5f, -.2f, -.12f), .125f, .01f, hair2, 9);
                    break;
                case HairStyle.Pony:
                    k.Ball(V(0, .54f, -.29f), .075f, H(L.accent)).Tube(V(0, .54f, -.29f), V(0, .43f, -.54f), .08f, .14f, hair, 9).Tube(V(0, .44f, -.54f), V(0, -.12f, -.5f), .14f, .01f, hair2, 9);
                    break;
                case HairStyle.Bob:
                    foreach (int s in new[] { -1, 1 }) k.Ball(V(s * .245f, .18f, -.02f), V(.115f, .19f, .17f), s < 0 ? hair : hair2, V(0, 0, s * 9));
                    k.Ball(V(0, .15f, -.2f), V(.27f, .18f, .13f), hair); break;
                case HairStyle.Short:
                    for (int i = -2; i <= 2; i++) k.Tube(V(i * .1f, .2f, -.24f), V(i * .12f, .03f, -.25f), .1f, .015f, i % 2 == 0 ? hair : hair2, 7, .7f);
                    if (L.bulky) k.Ball(V(0, .115f, .17f), V(.15f, .085f, .1f), hair2).Ball(V(0, .165f, .275f), V(.075f, .02f, .02f), hair2);
                    else k.Tube(V(.05f, .62f, .02f), V(-.12f, .76f, .06f), .05f, .005f, hair, 6); break;
            }
        }

        static void Weapon(MeshKit k, WeaponType t, uint el, bool rich)
        {
            var blade = H(rich ? 0xf6f9ff : Steel); var glow = MeshKit.Glow(el); var trim = H(rich ? Gold : DarkSteel); var grip = H(Wood); float s = rich ? 1.15f : 1;
            switch (t)       // 武器は +Z の方向（手の前）へのびる
            {
                case WeaponType.Sword:
                    k.Tube(V(0, 0, -.12f), V(0, 0, .12f), .028f, .028f, grip, 8).Ball(V(0, 0, -.14f), .045f, trim).Box(V(0, 0, .14f), V(.3f * s, .06f, .07f), trim).Ball(V(0, 0, .15f), .05f, glow)
                     .Tube(V(0, 0, .16f), V(0, 0, .82f * s), .085f * s, .07f * s, blade, 4, .3f, true).Tube(V(0, 0, .82f * s), V(0, 0, 1.0f * s), .07f * s, .002f, blade, 4, .3f, true).Tube(V(0, .0f, .2f), V(0, 0, .7f * s), .03f, .02f, glow, 4, 1); break;
                case WeaponType.Axe:
                    k.Tube(V(0, 0, -.35f), V(0, 0, .95f), .035f, .035f, grip, 8).Ball(V(0, 0, -.36f), .055f, trim).Tube(V(0, 0, .95f), V(0, 0, 1.12f), .05f, .004f, trim, 6);
                    foreach (int d in new[] { -1, 1 }) k.Plate(blade, V(d * .03f, 0, .62f), V(d * .34f * s, 0, .45f), V(d * .43f * s, 0, .74f), V(d * .34f * s, 0, 1.04f), V(d * .03f, 0, .87f)).Plate(glow, V(d * .33f * s, .015f, .47f), V(d * .43f * s, .015f, .74f), V(d * .33f * s, .015f, 1.02f), V(d * .37f * s, .015f, .74f));
                    k.Ball(V(0, 0, .74f), V(.085f, .085f, .1f), glow); break;
                case WeaponType.Dagger:
                    k.Tube(V(0, 0, -.09f), V(0, 0, .09f), .026f, .026f, grip, 8).Box(V(0, 0, .1f), V(.17f, .05f, .05f), trim).Tube(V(0, 0, .12f), V(0, 0, .4f * s), .06f, .06f, blade, 4, .3f, true).Tube(V(0, 0, .4f * s), V(.05f, 0, .62f * s), .06f, .002f, blade, 4, .3f, true).Ball(V(0, 0, .11f), .036f, glow); break;
                case WeaponType.Lance:
                    k.Tube(V(0, 0, -.7f), V(0, 0, 1.0f), .03f, .03f, grip, 8).Ball(V(0, 0, -.7f), .05f, trim).Tube(V(0, 0, .82f), V(0, 0, 1.02f), .06f, .1f, trim, 8).Tube(V(0, 0, 1.02f), V(0, 0, 1.16f), .06f, .12f * s, blade, 4, .35f, true).Tube(V(0, 0, 1.16f), V(0, 0, 1.6f * s), .12f * s, .002f, blade, 4, .35f, true).Ball(V(0, 0, 1.02f), .06f, glow);
                    k.Plate(H(el), V(0, 0, .9f), V(0, -.04f, .62f), V(0, -.3f, .56f), V(0, -.24f, .8f)); break;
                case WeaponType.Bow:
                    for (int d = -1; d <= 1; d += 2) k.Tube(V(0, 0, .08f), V(0, d * .3f, .04f), .036f, .032f, trim, 7).Tube(V(0, d * .3f, .04f), V(0, d * .58f, -.16f), .032f, .012f, H(el), 7).Tube(V(0, d * .58f, -.16f), V(0, 0, -.18f), .006f, .006f, H(0xffffff), 4);
                    k.Tube(V(0, -.09f, .08f), V(0, .09f, .08f), .045f, .045f, grip, 8).Ball(V(0, 0, .13f), .045f, glow); break;
                case WeaponType.Staff:
                    k.Tube(V(0, 0, -.55f), V(0, 0, .8f), .03f, .036f, grip, 8).Ball(V(0, 0, 1.0f), .12f * s, glow).Tube(V(0, 0, .78f), V(0, 0, .88f), .04f, .09f, trim, 8);
                    foreach (int d in new[] { -1, 1 }) k.Tube(V(d * .07f, 0, .82f), V(d * .2f, 0, 1.0f), .032f, .028f, trim, 6).Tube(V(d * .2f, 0, 1.0f), V(d * .08f, 0, 1.24f), .028f, .003f, trim, 6);
                    break;
            }
        }

        // ================= 竜 =================
        public static Rig Dragon(DragonDef d, Transform parent = null) { return Dragon("dragon/" + d.id, d.main, d.sub, d.accent, d.horns, parent); }
        static Rig Dragon(string id, uint main, uint sub, uint accent, int horns, Transform parent)
        {
            var rig = new Rig { height = 2.9f, floating = true }; var m = H(main); var dark = H(MeshKit.Shade(main, .78f)); var belly = H(sub); var ac = H(accent);
            rig.root = Joint(parent, "Dragon", Vector3.zero); rig.hips = Joint(rig.root, "hips", V(0, 1.15f, 0));
            Part(rig, rig.hips, id + "/body", k =>
            {
                k.Ball(V(0, .05f, 0), V(.52f, .55f, .82f), m, V(-22, 0, 0), 18, 12).Ball(V(0, -.05f, .16f), V(.42f, .47f, .7f), belly, V(-22, 0, 0), 16, 10)
                 .Tube(V(0, .3f, .5f), V(0, .92f, .88f), .34f, .23f, m, 12).Tube(V(0, .24f, .62f), V(0, .82f, .98f), .25f, .16f, belly, 10);
                for (int i = 0; i < 6; i++) k.Tube(V(0, .92f - i * .11f, .72f - i * .24f), V(0, 1.16f - i * .12f, .54f - i * .26f), .1f, .004f, ac, 5, .5f);
            });
            rig.head = Joint(rig.hips, "head", V(0, .95f, .92f));
            Part(rig, rig.head, id + "/head", k =>
            {
                k.Ball(V(0, .12f, .08f), V(.33f, .3f, .36f), m, default(Vector3), 16, 11).Ball(V(0, .06f, .4f), V(.21f, .17f, .3f), m).Ball(V(0, .1f, .62f), V(.13f, .09f, .1f), dark);
                foreach (int s in new[] { -1, 1 })
                {
                    k.NoLine().Ball(V(s * .2f, .19f, .3f), V(.075f, .062f, .07f), H(Ink), V(0, s * 38, s * 18)).Ball(V(s * .207f, .19f, .316f), V(.06f, .046f, .06f), MeshKit.Glow(accent), V(0, s * 38, s * 18)).Ball(V(s * .205f, .188f, .345f), V(.015f, .042f, .036f), H(Ink), V(0, s * 30, 0)).Ball(V(s * .19f, .215f, .366f), V(.012f, .012f, .012f), MeshKit.Glow(0xffffff)).WithLine()
                     .Tube(V(s * .07f, .245f, .37f), V(s * .3f, .32f, .17f), .05f, .035f, dark, 6).Ball(V(s * .06f, .165f, .68f), .022f, H(Ink)).Tube(V(s * .1f, -.02f, .58f), V(s * .1f, -.1f, .6f), .025f, .002f, H(0xffffff), 5);
                    for (int h = 0; h < horns; h++) { float a = .12f + h * .085f; k.Tube(V(s * a, .34f - h * .07f, -.05f - h * .02f), V(s * (a + .13f + h * .05f), .62f - h * .16f, -.36f), .075f - h * .008f, .003f, belly, 7); }
                    k.Plate(ac, V(s * .3f, .12f, 0), V(s * .56f, .22f, -.22f), V(s * .48f, .04f, -.2f), V(s * .28f, 0, 0));
                }
            });
            rig.jaw = Joint(rig.head, "jaw", V(0, -.02f, .15f)); Part(rig, rig.jaw, id + "/jaw", k => k.Ball(V(0, -.04f, .22f), V(.17f, .07f, .27f), dark));
            for (int i = 0; i < 2; i++)
            {
                int s = i == 0 ? -1 : 1; var wing = Joint(rig.hips, "wing" + i, V(s * .34f, .42f, -.02f)); if (i == 0) rig.armL = wing; else rig.armR = wing;
                Part(rig, wing, id + "/wing" + i, k =>
                {
                    Vector3 o = Vector3.zero, a = V(s * .75f, .62f, -.1f), b = V(s * 1.95f, .55f, -.45f), c = V(s * 1.72f, -.12f, -.72f), e = V(s * 1.18f, -.36f, -.72f), f = V(s * .58f, -.42f, -.55f), g = V(s * .05f, -.25f, -.35f);
                    k.Tube(o, a, .1f, .075f, m, 7).Tube(a, b, .075f, .012f, m, 7).Tube(a, c, .035f, .008f, m, 5).Tube(a, e, .035f, .008f, m, 5).Tube(a, f, .035f, .008f, m, 5).Tube(a, a + V(0, .2f, .06f), .05f, .003f, belly, 5);
                    k.Plate(belly, a, b, c).Plate(ac, a, c, e).Plate(belly, a, e, f).Plate(ac, a, f, g, o);
                });
                var leg = Joint(rig.hips, "leg" + i, V(s * .34f, -.18f, -.2f)); if (i == 0) rig.legL = leg; else rig.legR = leg;
                Part(rig, leg, id + "/leg" + i, k =>
                {
                    k.Ball(V(s * .05f, -.08f, 0), V(.23f, .32f, .3f), m).Tube(V(s * .06f, -.28f, .04f), V(s * .08f, -.66f, -.03f), .15f, .1f, m, 9).Ball(V(s * .08f, -.7f, .1f), V(.15f, .09f, .24f), dark);
                    for (int t = -1; t <= 1; t++) k.Tube(V(s * .08f + t * .08f, -.71f, .28f), V(s * .08f + t * .09f, -.76f, .42f), .036f, .003f, H(0xfff6e4), 5);
                    k.Tube(V(s * .02f, .2f, .62f), V(s * .12f, -.02f, .86f), .09f, .06f, m, 7).Ball(V(s * .12f, -.05f, .89f), .075f, dark);
                });
            }
            rig.tail = Joint(rig.hips, "tail", V(0, -.12f, -.62f));
            Part(rig, rig.tail, id + "/tail", k => k.Tube(V(0, 0, .1f), V(0, -.26f, -.5f), .32f, .2f, m, 10).Tube(V(0, -.26f, -.5f), V(0, -.28f, -1.05f), .2f, .1f, m, 9).Tube(V(0, -.28f, -1.05f), V(0, -.12f, -1.5f), .1f, .02f, m, 8)
                .Plate(ac, V(0, -.16f, -1.38f), V(-.24f, -.05f, -1.6f), V(0, .02f, -1.92f), V(.24f, -.05f, -1.6f)).Tube(V(0, -.04f, -.5f), V(0, .14f, -.7f), .07f, .003f, ac, 5).Tube(V(0, -.14f, -.85f), V(0, .02f, -1.02f), .055f, .003f, ac, 5));
            return rig;
        }

        // ================= 敵 =================
        public static Rig Enemy(EnemyDef d, Element el, Transform parent = null)
        {
            uint c = ElementHex[(int)el]; Rig r;
            switch (d.look)
            {
                case EnemyLook.Slime: r = Slime(c, parent); break;
                case EnemyLook.Goblin: r = Goblin(c, parent); break;
                case EnemyLook.Bat: r = Bat(c, parent); break;
                case EnemyLook.Mage: r = Mage(c, parent); break;
                case EnemyLook.Golem: r = Golem(parent); break;
                case EnemyLook.Treant: r = Treant(parent); break;
                case EnemyLook.Knight: r = d.id == "guardian" ? Knight(d.id, 0xf4f1e6, 0xe0b54a, 0xffe27a, parent) : Knight(d.id, 0x2c2836, 0x6a3f9c, 0xff4a7a, parent); break;
                default: r = d.id == "icedragon" ? Dragon(d.id, 0x6fc0ea, 0xf2fbff, 0x2f7fd0, 2, parent) : Dragon(d.id, 0x352b3d, 0x8f3550, 0xffb03a, 4, parent); break;
            }
            r.scale = d.scale; r.root.localScale = Vector3.one * d.scale; r.root.gameObject.name = d.name; return r;
        }

        static void AngryEyes(MeshKit k, float x, float y, float z, float s, uint glow)
        {
            k.NoLine(); foreach (int i in new[] { -1, 1 }) k.Ball(V(i * x, y, z), V(.075f * s, .085f * s, .04f * s), MeshKit.Glow(glow), V(0, i * 18, 0)).Ball(V(i * x * .92f, y - .01f * s, z + .03f * s), V(.03f * s, .045f * s, .02f * s), H(Ink)).Tube(V(i * x * .4f, y + .06f * s, z + .03f * s), V(i * x * 1.7f, y + .13f * s, z - .01f * s), .022f * s, .018f * s, H(Ink), 6);
            k.WithLine();
        }

        static Rig Slime(uint c, Transform parent)
        {
            var r = new Rig { height = 1.0f, slime = true }; r.root = Joint(parent, "Slime", Vector3.zero); r.hips = Joint(r.root, "hips", Vector3.zero);
            Part(r, r.hips, "slime" + c, k =>
            {
                k.Ball(V(0, .4f, 0), V(.56f, .44f, .54f), H(c), default(Vector3), 20, 13).Ball(V(0, .12f, 0), V(.63f, .14f, .6f), H(MeshKit.Shade(c, .85f)), default(Vector3), 20, 8).Tube(V(0, .78f, 0), V(.06f, 1.02f, -.05f), .14f, .01f, H(c), 9)
                 .Ball(V(-.2f, .66f, .28f), V(.11f, .06f, .05f), MeshKit.Glow(0xffffff), V(-40, -25, 0)); AngryEyes(k, .17f, .44f, .5f, 1.1f, 0xffffff); k.Ball(V(0, .28f, .52f), V(.09f, .035f, .03f), H(Ink));
            });
            return r;
        }

        static Rig Goblin(uint c, Transform parent)
        {
            var r = new Rig { height = 1.45f, humanoid = true, weaponType = WeaponType.Axe }; uint skin = 0x7fae4e; r.root = Joint(parent, "Goblin", Vector3.zero); r.hips = Joint(r.root, "hips", V(0, .4f, 0));
            r.legL = Joint(r.hips, "legL", V(-.14f, 0, 0)); r.legR = Joint(r.hips, "legR", V(.14f, 0, 0)); foreach (var l in new[] { r.legL, r.legR }) Part(r, l, "goblin/leg", k => k.Tube(V(0, .03f, 0), V(0, -.32f, 0), .09f, .075f, H(skin)).Ball(V(0, -.34f, .06f), V(.1f, .065f, .17f), H(Wood)));
            Part(r, r.hips, "goblin/body" + c, k => k.Ball(V(0, .17f, 0), V(.25f, .27f, .22f), H(skin)).Tube(V(0, .02f, 0), V(0, .3f, 0), .27f, .2f, H(c), 12, .9f).Tube(V(0, .05f, 0), V(0, .1f, 0), .275f, .265f, H(Wood), 12, .9f));
            r.head = Joint(r.hips, "head", V(0, .4f, .02f));
            Part(r, r.head, "goblin/head" + c, k =>
            {
                k.Ball(V(0, .22f, 0), V(.31f, .27f, .28f), H(skin), default(Vector3), 16, 11).Tube(V(0, .19f, .24f), V(0, .13f, .46f), .06f, .02f, H(MeshKit.Shade(skin, .85f)), 7).Ball(V(0, .35f, -.04f), V(.33f, .22f, .3f), H(c), V(-12, 0, 0), 14, 8, 0, .55f).Tube(V(0, .52f, -.06f), V(0, .74f, -.2f), .12f, .01f, H(c));
                foreach (int s in new[] { -1, 1 }) k.Tube(V(s * .27f, .24f, 0), V(s * .64f, .36f, -.08f), .1f, .004f, H(skin), 7, .45f).Tube(V(s * .08f, .07f, .24f), V(s * .09f, .14f, .27f), .02f, .002f, H(0xffffff), 5); AngryEyes(k, .13f, .25f, .24f, .9f, 0xfff3a0);
            });
            r.armL = Joint(r.hips, "armL", V(-.26f, .28f, 0)); r.armR = Joint(r.hips, "armR", V(.26f, .28f, 0)); foreach (var a in new[] { r.armL, r.armR }) Part(r, a, "goblin/arm", k => k.Tube(V(0, 0, 0), V(0, -.28f, 0), .07f, .06f, H(skin)).Ball(V(0, -.31f, 0), .08f, H(skin)));
            r.weapon = Joint(r.armR, "weapon", V(0, -.31f, 0)); Part(r, r.weapon, "goblin/club", k => { k.Tube(V(0, 0, -.12f), V(0, 0, .3f), .04f, .06f, H(Wood)).Tube(V(0, 0, .3f), V(0, 0, .78f), .09f, .16f, H(0x9c6a3e)); for (int i = 0; i < 6; i++) { float a = i * 1.05f; var d = V(Mathf.Sin(a), Mathf.Cos(a), 0); k.Tube(d * .1f + V(0, 0, .6f), d * .24f + V(0, 0, .62f), .04f, .003f, H(Steel), 5); } });
            return r;
        }

        static Rig Bat(uint c, Transform parent)
        {
            var r = new Rig { height = 1.8f, floating = true }; uint body = MeshKit.Shade(c, .55f); r.root = Joint(parent, "Bat", Vector3.zero); r.hips = Joint(r.root, "hips", V(0, 1.1f, 0));
            Part(r, r.hips, "bat/body" + c, k => { k.Ball(V(0, 0, 0), V(.31f, .3f, .29f), H(body), default(Vector3), 16, 11).Ball(V(0, -.08f, .1f), V(.22f, .2f, .2f), H(MeshKit.Shade(c, .9f))); foreach (int s in new[] { -1, 1 }) k.Tube(V(s * .15f, .2f, 0), V(s * .25f, .52f, -.02f), .11f, .005f, H(body), 7, .5f).Tube(V(s * .06f, -.08f, .28f), V(s * .06f, -.18f, .3f), .025f, .002f, H(0xffffff), 5); AngryEyes(k, .12f, .06f, .26f, .95f, 0xffef8a); });
            for (int i = 0; i < 2; i++)
            {
                int s = i == 0 ? -1 : 1; var w = Joint(r.hips, "wing" + i, V(s * .24f, .06f, 0)); if (i == 0) r.armL = w; else r.armR = w;
                Part(r, w, "bat/wing" + i + c, k => k.Tube(V(0, 0, 0), V(s * .4f, .3f, 0), .035f, .028f, H(body), 6).Tube(V(s * .4f, .3f, 0), V(s * .98f, .16f, -.1f), .028f, .006f, H(body), 6).Plate(H(c), V(s * .4f, .3f, 0), V(s * .98f, .16f, -.1f), V(s * .74f, -.12f, -.08f)).Plate(H(MeshKit.Shade(c, .85f)), V(s * .4f, .3f, 0), V(s * .74f, -.12f, -.08f), V(s * .4f, -.18f, -.04f), V(0, -.06f, 0)));
            }
            return r;
        }

        static Rig Mage(uint c, Transform parent)
        {
            var r = new Rig { height = 1.9f, floating = true, humanoid = true, weaponType = WeaponType.Staff }; uint robe = MeshKit.Shade(c, .6f); r.root = Joint(parent, "Mage", Vector3.zero); r.hips = Joint(r.root, "hips", V(0, .55f, 0));
            Part(r, r.hips, "mage/body" + c, k => k.Tube(V(0, -.4f, 0), V(0, .5f, 0), .4f, .15f, H(robe), 14).Tube(V(0, -.42f, 0), V(0, -.34f, 0), .42f, .39f, H(Gold), 14).Tube(V(0, .4f, 0), V(0, .5f, 0), .26f, .13f, H(c), 12));
            r.head = Joint(r.hips, "head", V(0, .5f, 0)); Part(r, r.head, "mage/head" + c, k => { k.Ball(V(0, .17f, 0), V(.24f, .24f, .23f), H(Ink)).Tube(V(0, .24f, 0), V(0, .29f, 0), .52f, .5f, H(robe), 18).Tube(V(0, .28f, 0), V(.03f, .6f, -.06f), .29f, .15f, H(robe), 14).Tube(V(.03f, .6f, -.06f), V(.2f, .86f, -.2f), .15f, .01f, H(robe), 12).Tube(V(0, .29f, 0), V(0, .36f, 0), .3f, .28f, H(Gold), 14); foreach (int s in new[] { -1, 1 }) k.Ball(V(s * .09f, .17f, .21f), V(.045f, .055f, .03f), MeshKit.Glow(0xfff0a0)); });
            r.armL = Joint(r.hips, "armL", V(-.2f, .36f, 0)); r.armR = Joint(r.hips, "armR", V(.2f, .36f, 0)); foreach (var a in new[] { r.armL, r.armR }) Part(r, a, "mage/arm" + c, k => k.Tube(V(0, 0, 0), V(0, -.34f, 0), .07f, .14f, H(robe)).Ball(V(0, -.36f, 0), .07f, H(0xcbb6e0)));
            r.weapon = Joint(r.armR, "weapon", V(0, -.36f, 0)); Part(r, r.weapon, "mage/staff" + c, k => Weapon(k, WeaponType.Staff, c, false)); return r;
        }

        static Rig Golem(Transform parent)
        {
            var r = new Rig { height = 2.9f, humanoid = true, weaponType = WeaponType.Axe }; uint rock = 0x6d5a55, dark = 0x4a3d3c; var lava = MeshKit.Glow(0xff7a2a); r.root = Joint(parent, "Golem", Vector3.zero); r.hips = Joint(r.root, "hips", V(0, .85f, 0));
            r.legL = Joint(r.hips, "legL", V(-.36f, 0, 0)); r.legR = Joint(r.hips, "legR", V(.36f, 0, 0)); foreach (var l in new[] { r.legL, r.legR }) Part(r, l, "golem/leg", k => k.Box(V(0, -.2f, 0), V(.4f, .5f, .42f), H(dark)).Box(V(0, -.62f, .06f), V(.54f, .46f, .64f), H(rock), default(Vector3), .82f));
            Part(r, r.hips, "golem/body", k =>
            {
                k.Box(V(0, .1f, 0), V(.85f, .4f, .6f), H(dark)).Box(V(0, .78f, 0), V(1.25f, 1.1f, .95f), H(rock), V(180, 0, 0), .72f).Ball(V(0, .82f, .42f), V(.27f, .27f, .13f), lava).Tube(V(0, .82f, .4f), V(0, .82f, .5f), .36f, .33f, H(dark), 8, 1, true);
                for (int i = 0; i < 5; i++) { float a = i * 1.257f + .3f; k.Tube(V(Mathf.Sin(a) * .3f, .82f + Mathf.Cos(a) * .3f, .5f), V(Mathf.Sin(a) * .54f, .82f + Mathf.Cos(a) * .46f, .46f), .035f, .012f, lava, 5); }
                foreach (int s in new[] { -1, 1 }) k.Box(V(s * .62f, 1.3f, -.05f), V(.5f, .4f, .62f), H(MeshKit.Shade(rock, 1.12f)), V(0, 0, s * -14), .8f).Tube(V(s * .4f, 1.4f, -.3f), V(s * .55f, 1.95f, -.45f), .14f, .01f, lava, 6, 1, true);
            });
            r.head = Joint(r.hips, "head", V(0, 1.38f, .2f)); Part(r, r.head, "golem/head", k => { k.Box(V(0, .18f, 0), V(.55f, .46f, .5f), H(rock), default(Vector3), .82f).Box(V(0, .3f, .14f), V(.52f, .12f, .34f), H(dark)); foreach (int s in new[] { -1, 1 }) k.Box(V(s * .13f, .19f, .26f), V(.13f, .08f, .05f), lava).Tube(V(s * .2f, .36f, 0), V(s * .34f, .64f, -.05f), .09f, .01f, H(dark), 5, 1, true); });
            r.armL = Joint(r.hips, "armL", V(-.85f, 1.1f, 0)); r.armR = Joint(r.hips, "armR", V(.85f, 1.1f, 0)); foreach (var a in new[] { r.armL, r.armR }) Part(r, a, "golem/arm", k => k.Box(V(0, -.25f, 0), V(.34f, .5f, .36f), H(dark)).Ball(V(0, -.55f, 0), V(.2f, .14f, .2f), lava).Box(V(0, -.95f, .04f), V(.62f, .72f, .66f), H(rock), V(180, 0, 0), .78f).Box(V(0, -1.28f, .1f), V(.6f, .14f, .6f), H(MeshKit.Shade(rock, 1.15f))));
            return r;
        }

        static Rig Treant(Transform parent)
        {
            var r = new Rig { height = 3.2f, humanoid = true, weaponType = WeaponType.Axe }; uint bark = 0x8a6242, dark = 0x5e4230; r.root = Joint(parent, "Treant", Vector3.zero); r.hips = Joint(r.root, "hips", V(0, .5f, 0));
            r.legL = Joint(r.hips, "legL", V(-.32f, 0, 0)); r.legR = Joint(r.hips, "legR", V(.32f, 0, 0)); foreach (var l in new[] { r.legL, r.legR }) Part(r, l, "treant/leg", k => { k.Tube(V(0, .15f, 0), V(0, -.42f, .02f), .24f, .3f, H(dark), 9); for (int i = -1; i <= 1; i++) k.Tube(V(i * .1f, -.38f, .1f), V(i * .28f, -.47f, .5f), .11f, .02f, H(bark), 6); });
            Part(r, r.hips, "treant/body", k =>
            {
                k.Tube(V(0, -.05f, 0), V(0, .85f, 0), .62f, .5f, H(bark), 12, .9f, true).Tube(V(0, .85f, 0), V(0, 1.55f, -.04f), .5f, .62f, H(bark), 12, .9f, true).Ball(V(0, .42f, .47f), V(.24f, .11f, .12f), H(Ink));
                foreach (int s in new[] { -1, 1 }) k.Ball(V(s * .22f, .95f, .44f), V(.14f, .11f, .09f), H(Ink), V(0, 0, s * 20)).Ball(V(s * .21f, .95f, .5f), V(.065f, .06f, .05f), MeshKit.Glow(0xffd84a)).Tube(V(s * .06f, 1.04f, .52f), V(s * .42f, 1.2f, .42f), .07f, .04f, H(dark), 6).Tube(V(s * .1f, .5f, .52f), V(s * .12f, .37f, .55f), .035f, .003f, H(0xe8d8b0), 5);
                k.Tube(V(0, .8f, .48f), V(0, .68f, .72f), .09f, .05f, H(dark), 7);
            });
            r.head = Joint(r.hips, "head", V(0, 1.55f, 0)); Part(r, r.head, "treant/leaves", k => { uint[] g = { 0x4f9e3f, 0x67b84c, 0x3f8a3a }; for (int i = 0; i < 9; i++) { float a = i * 2.4f, d = i == 0 ? 0 : .62f; k.Ball(V(Mathf.Sin(a) * d, .38f + (i == 0 ? .5f : (i % 3) * .2f), Mathf.Cos(a) * d - .05f), V(.56f, .46f, .54f), H(g[i % 3]), default(Vector3), 12, 8); } for (int i = 0; i < 6; i++) { float a = i * 1.7f; k.Ball(V(Mathf.Sin(a) * .98f, .42f + i % 2 * .35f, Mathf.Cos(a) * .95f), .1f, H(0xf0545a)); } });
            r.armL = Joint(r.hips, "armL", V(-.6f, 1.1f, 0)); r.armR = Joint(r.hips, "armR", V(.6f, 1.1f, 0)); foreach (var arm in new[] { r.armL, r.armR }) Part(r, arm, "treant/arm", k => { k.Tube(V(0, 0, 0), V(0, -.6f, .06f), .19f, .15f, H(dark), 8, 1, true).Tube(V(0, -.55f, .05f), V(0, -1.15f, .16f), .15f, .27f, H(bark), 8, 1, true); for (int i = 0; i < 4; i++) k.Tube(V(-.15f + i * .1f, -1.1f, .16f), V(-.24f + i * .16f, -1.42f, .3f), .075f, .01f, H(dark), 5); k.Ball(V(0, -.1f, -.05f), V(.27f, .22f, .27f), H(0x4f9e3f)); });
            return r;
        }

        static Rig Knight(string id, uint armor, uint cloth, uint glow, Transform parent)
        {
            var r = new Rig { height = 1.85f, humanoid = true, weaponType = WeaponType.Sword }; uint dark = MeshKit.Shade(armor, .72f); r.root = Joint(parent, "Knight", Vector3.zero); r.hips = Joint(r.root, "hips", V(0, .68f, 0));
            r.legL = Joint(r.hips, "legL", V(-.15f, 0, 0)); r.legR = Joint(r.hips, "legR", V(.15f, 0, 0)); foreach (var l in new[] { r.legL, r.legR }) Part(r, l, id + "/leg", k => k.Tube(V(0, .04f, 0), V(0, -.32f, 0), .12f, .1f, H(dark)).Tube(V(0, -.28f, 0), V(0, -.62f, 0), .14f, .12f, H(armor)).Ball(V(0, -.3f, .06f), .09f, H(cloth)).Ball(V(0, -.61f, .07f), V(.12f, .08f, .2f), H(dark)));
            Part(r, r.hips, id + "/body", k => { k.Tube(V(0, 0, 0), V(0, .3f, 0), .2f, .24f, H(dark), 12, .85f).Ball(V(0, .42f, .01f), V(.33f, .25f, .24f), H(armor)).Tube(V(0, .06f, 0), V(0, -.24f, 0), .23f, .34f, H(armor), 8, .85f, true).Ball(V(0, .43f, .22f), .07f, MeshKit.Glow(glow)); foreach (int s in new[] { -1, 1 }) k.Tube(V(s * .05f, .5f, .22f), V(s * .24f, .56f, .14f), .025f, .025f, H(cloth), 5); });
            r.head = Joint(r.hips, "head", V(0, .65f, 0)); Part(r, r.head, id + "/head", k => { k.Ball(V(0, .19f, 0), V(.23f, .26f, .24f), H(armor), default(Vector3), 16, 11).Box(V(0, .18f, .2f), V(.3f, .06f, .1f), H(Ink)).Box(V(0, .09f, .19f), V(.07f, .2f, .12f), H(dark)); foreach (int s in new[] { -1, 1 }) k.Ball(V(s * .08f, .18f, .25f), V(.04f, .022f, .02f), MeshKit.Glow(glow)).Tube(V(s * .19f, .28f, 0), V(s * .4f, .62f, -.1f), .07f, .004f, H(cloth), 6); k.Tube(V(0, .4f, .06f), V(0, .5f, -.34f), .08f, .02f, H(glow), 6, 1); });
            r.armL = Joint(r.hips, "armL", V(-.36f, .52f, 0)); r.armR = Joint(r.hips, "armR", V(.36f, .52f, 0)); foreach (var a in new[] { r.armL, r.armR }) Part(r, a, id + "/arm", k => k.Ball(V(0, .05f, 0), V(.2f, .16f, .2f), H(armor)).Tube(V(0, .12f, 0), V(0, .3f, -.02f), .07f, .004f, H(cloth), 5).Tube(V(0, 0, 0), V(0, -.26f, 0), .08f, .08f, H(dark)).Tube(V(0, -.22f, 0), V(0, -.42f, 0), .12f, .1f, H(armor)).Ball(V(0, -.46f, 0), .085f, H(dark)));
            r.weapon = Joint(r.armR, "weapon", V(0, -.46f, 0)); Part(r, r.weapon, id + "/sword", k => k.Tube(V(0, 0, -.22f), V(0, 0, .16f), .035f, .035f, H(Wood), 8).Box(V(0, 0, .2f), V(.46f, .08f, .1f), H(cloth)).Tube(V(0, 0, .22f), V(0, 0, 1.25f), .15f, .12f, H(armor), 4, .28f, true).Tube(V(0, 0, 1.25f), V(0, 0, 1.55f), .12f, .002f, H(armor), 4, .28f, true).Tube(V(0, 0, .25f), V(0, 0, 1.2f), .05f, .03f, MeshKit.Glow(glow), 4, 1));
            r.cape = Joint(r.hips, "cape", V(0, .58f, -.2f)); Part(r, r.cape, id + "/cape", k => { for (int i = -2; i < 2; i++) k.Plate(H(i % 2 == 0 ? cloth : MeshKit.Shade(cloth, .85f)), V(i * .15f, 0, 0), V((i + 1) * .15f, 0, 0), V((i + 1) * .26f, -1.05f - (i % 2 == 0 ? .1f : 0), -.28f), V(i * .26f, -1.05f - (i % 2 == 0 ? 0 : .1f), -.28f)); });
            return r;
        }
    }
}
