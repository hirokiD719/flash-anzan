using Eldrake.Core;
using UnityEngine;

namespace Eldrake.Game
{
    /// <summary>モデルのポーズを、状態と経過時間から計算する（アニメーションのデータは使わない）。</summary>
    public static class RigAnim
    {
        static Quaternion E(float x, float y = 0, float z = 0) { return Quaternion.Euler(x, y, z); }
        static float Ease(float t) { t = Mathf.Clamp01(t); return t * t * (3 - 2 * t); }
        static float Out(float t) { t = Mathf.Clamp01(t); return 1 - (1 - t) * (1 - t) * (1 - t); }

        /// <param name="p">0〜1の進み具合（攻撃や回避で使う）</param>
        public static void Pose(Rig r, UnitState s, float p, float time, int combo, float speed, float smooth)
        {
            if (r.slime) { Slime(r, s, p, time); return; }
            if (r.humanoid) Human(r, s, p, time, combo, speed, smooth); else Beast(r, s, p, time, smooth);
        }
        static void Show(Transform t, bool on) { if (t != null) t.localScale = on ? Vector3.one : new Vector3(.001f, .001f, .001f); }
        static void To(Transform t, Quaternion q, float k) { if (t != null) t.localRotation = Quaternion.Slerp(t.localRotation, q, k); }

        /// <summary>うでの向き。side=-1で左。pitch=前(-)後(+) open=横への開き turn=ひじの先を内へ向けるひねり。</summary>
        static Quaternion Arm(int side, float pitch, float open, float turn) { return E(pitch, 0, side * open) * E(0, -side * turn, 0); }
        /// <summary>うでがどう曲がっていても、武器を体から見た向き dir に保つ。</summary>
        static Quaternion Hold(Quaternion arm, Quaternion dir) { return Quaternion.Inverse(arm) * dir; }

        static void Human(Rig r, UnitState s, float p, float time, int combo, float speed, float k)
        {
            float breath = Mathf.Sin(time * 2.6f);
            Quaternion armR = E(-14, 0, 8), armL = E(-6, 0, -8), legL = E(0), legR = E(0), hips = E(0), head = E(breath * 1.5f), weapon = E(28, 0, 0); float bob = breath * .012f, spin = 0;
            bool bow = r.weaponType == WeaponType.Bow, staff = r.weaponType == WeaponType.Staff, lance = r.weaponType == WeaponType.Lance, twin = r.weaponType == WeaponType.Dagger;
            if (staff || lance) { armR = E(-24, 0, 24); weapon = Quaternion.Inverse(armR) * E(0, 0, -7) * E(-85); }
            if (r.chest != null && s == UnitState.Idle) { float sway = Mathf.Sin(time * .9f); hips = E(0, sway * 2.5f, sway * 1.2f); head = E(breath * 1.2f, sway * -4, sway * -1.5f); legL = E(-5, -6, -5 - sway * 1.2f); legR = E(3, 8, 5 - sway * 1.2f); armL = E(-4 + breath, 0, -11); }
            // ひじ・ひざの曲げ（度）。人物モデルにだけ効く
            float foreR = 16, foreL = 22, shinL = 4, shinR = 4; bool twist = false; Quaternion chest = E(breath * .9f);
            Quaternion weaponL = twin ? E(28) : E(bow ? 14 : 0);
            bool sword = r.chest != null && r.weaponType == WeaponType.Sword;
            if (sword && s == UnitState.Idle && speed > 0)
            {
                // 戦闘中の構え: 腰を落とし、剣先を前へ向ける
                armR = E(-34 + breath * 2, -16, 8); weapon = Quaternion.Inverse(armR) * E(-30 + breath * 2, -18, 0); foreR = 52; armL = E(-16, 0, -24); foreL = 58; hips = E(5, 22, 0); head = E(-3 + breath, -20, 0); legL = E(-24, -8, -5); legR = E(17, 18, 6); shinL = 28; shinR = 24; bob = -.045f + breath * .01f; twist = true;
            }
            else if (r.chest != null && s == UnitState.Idle && speed <= 0 && !r.enemy && r.faces != null && r.faces[1] != null)
            {
                // 人ごとの立ち姿。腰と肩を逆に傾け、片足に体重をのせる。ArmL/ArmR は (前後, 開き, ひねり, ひじ)
                float sway = Mathf.Sin(time * .9f), b = breath; Quaternion hold = E(-88);
                switch (r.id)
                {
                    case "allen": // 剣を肩にかつぎ、左手は腰
                        hips = E(0, 10 + sway * 2, 5); chest = E(-5 + b, -8, -8 - sway * .6f); head = E(3 + b, -8 - sway * 3, 6); legR = E(3, 8, -3); legL = E(-12, -20, -14); shinL = 14;
                        armL = Arm(-1, 22 + b, 46, 72); foreL = 96; armR = Arm(1, -34 + b, 26, 10); foreR = 104; hold = E(-128, 24, 0); weapon = Hold(chest * armR, hold); break;
                    case "mirei": // 杖を立て、左手を胸に
                        hips = E(0, 8 + sway * 2, 4); chest = E(-3 + b, -6, -6 - sway * .5f); head = E(5 + b, -8 - sway * 3, 9); legR = E(2, 4, -2); legL = E(-9, -4, -3); shinL = 14;
                        armL = Arm(-1, -34 + b, 14, 46); foreL = 108; armR = Arm(1, -30, 26, 0); foreR = 34; weapon = Hold(chest * armR, hold); break;
                    case "fio": // 弓をさげ、右手は腰
                        hips = E(0, -12 + sway * 2, -6); chest = E(-4 + b, 8, 9 + sway * .5f); head = E(3 + b, 8 - sway * 3, -9); legL = E(2, -6, 3); legR = E(-12, 20, 13); shinR = 14;
                        armL = Arm(-1, -16 + b, 26, 0); foreL = 26; weaponL = Hold(chest * armL, E(6, 10, 0)); armR = Arm(1, 24 + b, 48, 74); foreR = 98; break;
                    case "gald": // 斧をかつぎ、こぶしを腰に
                        hips = E(0, 8 + sway, 2); chest = E(-7 + b * 1.2f, -6, -3); head = E(6 + b, -6 - sway * 3, 2); legL = E(-8, -20, -12); legR = E(4, 18, 10); shinL = 8;
                        armL = Arm(-1, 16 + b, 44, 62); foreL = 78; armR = Arm(1, -30 + b, 30, 8); foreR = 92; hold = E(-124, 34, 0); weapon = Hold(chest * armR, hold); break;
                    case "riese": // 槍を立て、左手は腰
                        hips = E(0, 8 + sway * 2, 5); chest = E(-6 + b, -6, -8 - sway * .5f); head = E(3 + b, -8 - sway * 3, 6); legR = E(2, 8, -2); legL = E(-10, -18, -12); shinL = 12;
                        armL = Arm(-1, 22 + b, 46, 74); foreL = 98; armR = Arm(1, -28, 30, 0); foreR = 30; weapon = Hold(chest * armR, hold); break;
                    case "toto": // 腰を落として、片手の短剣を顔の横へ
                        hips = E(8, -14 + sway * 2, -5); chest = E(8 + b, 8, 9 + sway * .5f); head = E(-8 + b, 8 - sway * 3, -8); legL = E(-20, -14, -9); legR = E(-4, 22, 14); shinL = 32; shinR = 26; bob = -.03f + b * .012f;
                        armR = Arm(1, -40 + b, 34, 20); foreR = 110; weapon = Hold(chest * armR, E(-60, 50, 0)); armL = Arm(-1, 4 + b, 38, 0); foreL = 40; weaponL = Hold(chest * armL, E(20, -30, 0)); break;
                    case "igna": // 弓をさげ、右のこぶしをつき上げる
                        hips = E(0, -10 + sway * 2, -6); chest = E(-7 + b, 8, 9 + sway * .5f); head = E(4 + b, 4 - sway * 3, -9); legL = E(2, -6, 3); legR = E(-14, 16, 12); shinR = 26;
                        armL = Arm(-1, -12 + b, 30, 0); foreL = 24; weaponL = Hold(chest * armL, E(6, 12, 0)); armR = Arm(1, -20 + b * 3, 74, -14); foreR = 112; break;
                    case "nox": // 杖を立て、左手をあごの近くに
                        hips = E(0, 10 + sway * 2, 4); chest = E(-2 + b, -8, -6 - sway * .5f); head = E(7 + b, -10 - sway * 3, 5); legR = E(2, 4, -2); legL = E(-8, -8, -4); shinL = 12;
                        armL = Arm(-1, -24 + b, 16, 40); foreL = 112; armR = Arm(1, -30, 28, 0); foreR = 32; weapon = Hold(chest * armR, hold); break;
                    case "valerie": // 斧を立て、左手は腰。大またで立つ
                        hips = E(0, 12 + sway * 2, 6); chest = E(-7 + b, -8, -9 - sway * .5f); head = E(5 + b, -10 - sway * 3, 5); legR = E(3, 12, 0); legL = E(-10, -22, -16); shinL = 12;
                        armL = Arm(-1, 22 + b, 48, 74); foreL = 98; armR = Arm(1, -26 + b, 34, 0); foreR = 40; weapon = Hold(chest * armR, hold); break;
                    case "celes": // 剣を前に立てて、左手は背中へ
                        hips = E(0, 6 + sway, 3); chest = E(-6 + b, -4, -4.5f); head = E(4 + b, -8 - sway * 3, 4); legR = E(2, 6, -2); legL = E(-6, -14, -6); shinL = 10;
                        armL = Arm(-1, 26 + b, 30, 60); foreL = 60; armR = Arm(1, -34 + b, 20, 20); foreR = 84; weapon = Hold(chest * armR, E(-84, 0, 0)); break;
                    case "luxia": // 槍を立て、左の手のひらをさし出す
                        hips = E(0, 8 + sway * 2, 5); chest = E(-5 + b, -6, -7 - sway * .5f); head = E(4 + b, -8 - sway * 3, 9); legR = E(2, 4, -2); legL = E(-10, -8, -5); shinL = 18;
                        armL = Arm(-1, -30 + b * 2, 44, -10); foreL = 62; armR = Arm(1, -28, 30, 0); foreR = 30; weapon = Hold(chest * armR, hold); break;
                    case "kai": // 弓をさげ、右手は腰。胸をはって笑う
                        hips = E(0, -12 + sway * 2, -6); chest = E(-7 + b, 8, 8 + sway * .5f); head = E(2 + b, 6 - sway * 3, -7); legL = E(2, -8, 3); legR = E(-13, 20, 14); shinR = 15;
                        armL = Arm(-1, -18 + b, 34, 0); foreL = 30; weaponL = Hold(chest * armL, E(6, 14, 0)); armR = Arm(1, 24 + b, 50, 74); foreR = 98; break;
                    case "coral": // 槍を立て、左の人さし指を口もとへ
                        hips = E(0, 9 + sway * 2, 5); chest = E(-3 + b, -7, -7 - sway * .5f); head = E(7 + b, -8 - sway * 3, 8); legR = E(2, 4, -2); legL = E(-6, 6, -3); shinL = 14;
                        armL = Arm(-1, -36 + b, 16, 40); foreL = 118; armR = Arm(1, -28, 30, 0); foreR = 32; weapon = Hold(chest * armR, hold); break;
                    case "ordo": // 杖を立て、左の手のひらを上へ向ける
                        hips = E(0, 9 + sway * 2, 4); chest = E(-4 + b, -7, -6 - sway * .5f); head = E(5 + b, -8 - sway * 3, 7); legR = E(2, 5, -2); legL = E(-8, -8, -4); shinL = 12;
                        armL = Arm(-1, -30 + b * 2, 32, 4); foreL = 78; armR = Arm(1, -30, 30, 0); foreR = 34; weapon = Hold(chest * armR, hold); break;
                    case "iris": // 槍を立て、左手を胸に当てる
                        hips = E(0, 9 + sway * 2, 5); chest = E(-5 + b, -6, -7 - sway * .5f); head = E(6 + b, -9 - sway * 3, 6); legR = E(2, 6, -2); legL = E(-9, -14, -8); shinL = 14;
                        armL = Arm(-1, -32 + b, 18, 44); foreL = 104; armR = Arm(1, -28, 32, 0); foreR = 30; weapon = Hold(chest * armR, hold); break;
                    case "amane": // 剣を前に立て、左手を上へさし出して舞う
                        hips = E(0, 10 + sway * 2, 6); chest = E(-7 + b, -7, -9 - sway * .5f); head = E(3 + b, -10 - sway * 3, 9); legR = E(2, 6, -2); legL = E(-12, -10, -4); shinL = 22;
                        armL = Arm(-1, -38 + b * 2, 66 + sway * 2, -8); foreL = 38; armR = Arm(1, -34 + b, 26, 16); foreR = 80; weapon = Hold(chest * armR, E(-84, 0, 0)); break;
                    case "shishiri": // 槍を立て、左手は腰。あごを上げて笑う
                        hips = E(0, 13 + sway * 2, 7); chest = E(-8 + b, -9, -11 - sway * .5f); head = E(1 + b, -9 - sway * 3, 9); legR = E(3, 12, 0); legL = E(-12, -24, -15); shinL = 16;
                        armL = Arm(-1, 22 + b, 50, 74); foreL = 100; armR = Arm(1, -28, 34, 0); foreR = 34; weapon = Hold(chest * armR, hold); break;
                    case "mei": // きねを立て、左手をふる
                        hips = E(0, 9 + sway * 2, 4); chest = E(-4 + b, -7, -6 - sway * .5f); head = E(4 + b, -7 - sway * 4, 9); legR = E(2, 3, -2); legL = E(-6, 5, -3); shinL = 12;
                        armL = Arm(-1, -26 + b, 58, -6); foreL = 100 + sway * 4; armR = Arm(1, -28, 34, 0); foreR = 38; weapon = Hold(chest * armR, hold); break;
                    case "sylvie": // 片手を高く上げ、片足を引いて、すべり出す
                        hips = E(0, -14 + sway * 2, -6); chest = E(-7 + b, 10, 10 + sway * .5f); head = E(2 + b, 6 - sway * 3, -9); legL = E(2, -4, 2); legR = E(16, 18, 10); shinR = 52;
                        armL = Arm(-1, -20 + b * 2, 128 + sway * 2, 0); foreL = 26; weaponL = Hold(chest * armL, E(-50, 40, 0)); armR = Arm(1, 6 + b, 56, 0); foreR = 22; weapon = Hold(chest * armR, E(20, 40, 0)); break;
                    case "nerine": case "lumie": // 弓をさげ、右手を胸に当てて空を見る
                        hips = E(0, -9 + sway * 2, -5); chest = E(-6 + b, 7, 7 + sway * .5f); head = E(-6 + b, 8 - sway * 3, -6); legL = E(2, -6, 2); legR = E(-10, 16, 9); shinR = 16;
                        armL = Arm(-1, -14 + b, 30, 0); foreL = 26; weaponL = Hold(chest * armL, E(6, 12, 0)); armR = Arm(1, -32 + b, 18, 44); foreR = 104; break;
                    case "cocotte": // 杖を立て、左手のカップをさし出す
                        hips = E(0, 9 + sway * 2, 4); chest = E(-4 + b, -7, -6 - sway * .5f); head = E(3 + b, -8 - sway * 4, 9); legR = E(2, 3, -2); legL = E(4, 8, -3); shinL = 26;
                        armL = Arm(-1, -30 + b, 34, 6); foreL = 76; weaponL = Hold(chest * armL, E(0, 0, 0)); armR = Arm(1, -28, 32, 0); foreR = 36; weapon = Hold(chest * armR, hold); break;
                    case "kureha": // 大斧を立て、左手は腰。あごを上げてほほえむ
                        hips = E(0, 12 + sway * 2, 6); chest = E(-6 + b, -8, -9 - sway * .5f); head = E(2 + b, -10 - sway * 3, 7); legR = E(2, 8, -2); legL = E(-12, -14, -8); shinL = 16;
                        armL = Arm(-1, 20 + b, 48, 70); foreL = 98; armR = Arm(1, -28, 34, 0); foreR = 34; weapon = Hold(chest * armR, hold); break;
                    case "momoha": // 太刀をななめ下に引き、左手を前にかまえる
                        hips = E(0, -16 + sway * 2, -4); chest = E(-3 + b, 12, 6 + sway * .5f); head = E(2 + b, 6 - sway * 3, -4); legL = E(-14, -8, -5); shinL = 14; legR = E(12, 16, 9); shinR = 16;
                        armL = Arm(-1, -52 + b * 2, 22, 0); foreL = 46; armR = Arm(1, 16 + b, 40, 0); foreR = 22; weapon = Hold(chest * armR, E(36, 34, 0)); break;
                    case "rosetta": // 片足をはね上げ、杖を立てて、左手で花をまく
                        hips = E(0, -10 + sway * 3, -5); chest = E(-6 + b, 8, 8 + sway); head = E(0 + b, 7 - sway * 4, -9); legL = E(2, -2, 2); legR = E(16, 10, 8); shinR = 58; bob = Mathf.Abs(sway) * .015f;
                        armL = Arm(-1, -24 + b * 2, 104 + sway * 4, 0); foreL = 22; weaponL = Hold(chest * armL, E(0, 0, 0)); armR = Arm(1, -26, 36, 0); foreR = 34; weapon = Hold(chest * armR, hold); break;
                    case "gateau": // 泡だて器の杖を立て、左手をお客さんへさし出す
                        hips = E(0, 8 + sway * 2, 4); chest = E(-5 + b, -6, -5 - sway * .5f); head = E(1 + b, -7 - sway * 4, 7); legR = E(2, 6, -3); legL = E(-8, -8, -5); shinL = 12;
                        armL = Arm(-1, -34 + b * 2, 50 + sway * 2, 0); foreL = 34; armR = Arm(1, -28, 36, 0); foreR = 38; weapon = Hold(chest * armR, hold); break;
                    case "komame": // 片足をはね上げ、右手の短剣を高くかかげる
                        hips = E(0, 10 + sway * 3, 6); chest = E(-6 + b, -8, -9 - sway); head = E(0 + b, -6 - sway * 4, 8); legR = E(2, 2, -2); legL = E(16, -10, -8); shinL = 62; bob = Mathf.Abs(sway) * .015f;
                        armR = Arm(1, -20 + b * 2, 132 + sway * 3, 0); foreR = 24; weapon = Hold(chest * armR, E(-50, -40, 0)); armL = Arm(-1, -20 + b, 62, 0); foreL = 40; weaponL = Hold(chest * armL, E(-10, -30, 0)); break;
                    default: // シオン: 片手を顔の前に、もう片方は低く
                        hips = E(4, -12 + sway * 2, -5); chest = E(5 + b, 10, 8 + sway * .5f); head = E(2 + b, 10 - sway * 3, -7); legL = E(-6, -8, -6); legR = E(-10, 20, 14); shinL = 10; shinR = 18; bob = -.015f + b * .01f;
                        armR = Arm(1, -26 + b, 26, 44); foreR = 92; weapon = Hold(chest * armR, E(-8, -74, 0)); armL = Arm(-1, 10 + b, 34, 0); foreL = 34; weaponL = Hold(chest * armL, E(28, -26, 0)); break;
                }
            }
            switch (s)
            {
                case UnitState.Move:
                    float c = time * 11.5f, sw = Mathf.Sin(c); legL = E(sw * 46); legR = E(-sw * 46); armL = E(-sw * 38, 0, -12); armR = E(sw * 26 - 8, 0, 14); hips = E(9, 0, sw * 2); head = E(-6); bob = Mathf.Abs(Mathf.Cos(c)) * .06f; if (staff || lance) weapon = E(-52); foreL = 52 + sw * 22; foreR = 46 - sw * 20; shinL = 14 + 66 * Mathf.Max(0, -Mathf.Cos(c)); shinR = 14 + 66 * Mathf.Max(0, Mathf.Cos(c)); twist = true; break;
                case UnitState.Attack: case UnitState.Strike: case UnitState.ChargeAttack:
                    k = 1; twist = true; float hit = Out((p - .12f) / .38f), back = Ease((p - .68f) / .32f); hit *= 1 - back * .75f; if (s == UnitState.ChargeAttack) spin = Out(p * 1.4f) * 360;
                    if (bow) { armL = E(-90, 12, 0); armR = E(-84, -28, 0) * E(0, 0, Mathf.Sin(p * 3.1f) * 12); hips = E(0, 26, 0); head = E(0, -24, 0); weaponL = E(90); spin = 0; }
                    else if (staff) { armR = E(Mathf.Lerp(-20, -118, hit), 0, 10); weapon = E(-20); hips = E(Mathf.Lerp(-8, 10, hit), 0, 0); armL = E(-50 * hit, 0, -24); spin = 0; }
                    else if (lance && combo % 5 != 2) { armR = E(Mathf.Lerp(-30, -88, hit), 0, 0); weapon = E(Mathf.Lerp(-55, 88, hit)); hips = E(10 * hit, Mathf.Lerp(34, -22, hit), 0); legL = E(-34 * hit); legR = E(30 * hit); spin = 0; }
                    else if (sword && s != UnitState.ChargeAttack)
                    {
                        // 0=袈裟斬り 1=斬り上げ 2=横なぎ 3=突き 4=跳び上がって回転斬り
                        int n = combo % 5; Quaternion a0, a1, w0, w1; float y0, y1, lean = 14;
                        if (n == 0) { a0 = E(-158, 34, 0); a1 = E(-34, -44, 0); w0 = E(-62); w1 = E(66); y0 = 38; y1 = -36; }
                        else if (n == 1) { a0 = E(-24, -58, 0); a1 = E(-146, 40, 0); w0 = E(74); w1 = E(20); y0 = -44; y1 = 34; lean = -4; }
                        else if (n == 2) { a0 = E(-86, 84, 0); a1 = E(-82, -76, 0); w0 = E(64); w1 = E(84); y0 = 52; y1 = -48; lean = 10; }
                        else if (n == 3) { a0 = E(-38, 52, 0); a1 = E(-90, -14, 0); w0 = E(64); w1 = E(90); y0 = 58; y1 = -38; lean = 18; }
                        else { a0 = E(-174, 0, 0); a1 = E(-22, 0, 0); w0 = E(-46); w1 = E(56); y0 = 10; y1 = -10; lean = 26; spin = Out(p * 1.6f) * 360; bob += Mathf.Sin(Mathf.Clamp01(p * 1.7f) * Mathf.PI) * .3f; }
                        armR = Quaternion.Slerp(a0, a1, hit); weapon = Quaternion.Slerp(w0, w1, hit); hips = E(Mathf.Lerp(-10, lean, hit), Mathf.Lerp(y0, y1, hit), 0); head = E(-lean * .3f * hit, Mathf.Lerp(-y0, -y1, hit) * .6f, 0); armL = E(Mathf.Lerp(-46, 34, hit), 0, Mathf.Lerp(-18, -42, hit)); legL = E(-38 * hit, -6, -3); legR = E(34 * hit, 12, 4);
                    }
                    else if (combo % 2 == 0) { armR = E(Mathf.Lerp(-172, -36, hit), Mathf.Lerp(18, -30, hit), 0); weapon = E(Mathf.Lerp(-10, 62, hit)); hips = E(Mathf.Lerp(-8, 16, hit), Mathf.Lerp(26, -30, hit), 0); legL = E(-30 * hit); legR = E(26 * hit); }
                    else { armR = E(-82, Mathf.Lerp(-96, 78, hit), 0); weapon = E(78); hips = E(9, Mathf.Lerp(-44, 40, hit), 0); legR = E(-28 * hit); legL = E(24 * hit); }
                    foreR = bow ? 96 : Mathf.Lerp(78, 6, hit); foreL = bow ? 2 : Mathf.Lerp(30, 62, hit); shinL = 34 * hit; shinR = 26 * hit; bob -= .035f * hit;
                    if (twin) { foreL = foreR; armL = combo % 2 == 0 ? E(-84, Mathf.Lerp(80, -72, hit), 0) : E(Mathf.Lerp(-168, -40, hit), 0, 0); weaponL = E(76); }
                    break;
                case UnitState.Charging:
                    armR = bow ? E(-84, -36, 0) : E(-24, 46, 26); armL = bow ? E(-90, 12, 0) : E(-46, 24, 0); weapon = staff || lance ? E(-30) : E(124, 0, 0); if (bow) weaponL = E(90); hips = E(14, bow ? 26 : 36, Mathf.Sin(time * 50) * .8f); head = E(-8, bow ? -24 : -30, 0); legL = E(-30); legR = E(24); bob = -.06f; foreR = bow ? 104 : 62; foreL = bow ? 2 : 48; shinL = 46; shinR = 30; twist = true; break;
                case UnitState.Dodge: k = 1; hips = E(Out(p) * 360); armL = armR = E(-100, 0, 0); legL = legR = E(-70); bob = -.12f + Mathf.Sin(p * Mathf.PI) * .16f; foreL = foreR = 84; shinL = shinR = 112; break;
                case UnitState.Skill:
                    if (p < .3f) { armR = E(-172, 0, 8); armL = E(-50, 0, -34); weapon = E(-4); hips = E(-9, 0, 0); head = E(-14); bob = .05f; foreL = 58; shinR = 22; }
                    else { k = 1; float q = (p - .3f) / .7f; spin = bow || staff ? 0 : Out(q) * 720; armR = E(-92, 20, 0); armL = E(-80, -20, 0); weapon = staff ? E(-6) : E(78); weaponL = E(bow ? 90 : 78); hips = E(10); bob = Mathf.Sin(q * Mathf.PI) * .2f; foreR = 6; foreL = bow ? 2 : 24; shinL = 38; shinR = 58; }
                    break;
                case UnitState.Windup: float sh = Mathf.Sin(time * 44) * 1.6f; armR = E(-166 + sh, 14, 0); armL = E(-60, 0, -20); weapon = E(staff ? -6 : -20); hips = E(-11, 22, sh); head = E(6, -16, 0); legR = E(14); legL = E(-12); foreR = 50; foreL = 40; twist = true; break;
                case UnitState.Stagger: hips = E(-20, 0, 8); head = E(-16); armL = E(-44, 0, -52); armR = E(-44, 0, 52); legL = E(-18); foreL = foreR = 40; shinL = 30; break;
                case UnitState.Broken: hips = E(34, 0, Mathf.Sin(time * 3) * 3); head = E(28); armL = E(-30, 0, -6); armR = E(-30, 0, 6); bob = -.14f * r.height / 1.8f; legL = E(-46); legR = E(-14); foreL = foreR = 12; shinL = 74; shinR = 46; break;
                case UnitState.Dead: k = 1; hips = E(-88 * Out(p * 2.2f)); bob = -RestHeight(r) * .62f * Out(p * 2.2f); armL = E(-20, 0, -70); armR = E(-20, 0, 70); break;
                case UnitState.Transform: armR = E(-164, 0, 16); armL = E(-8, 0, -46); weapon = Quaternion.Inverse(armR) * E(staff || lance ? -88 : -78, 0, -8); hips = E(-7, 10, 0); head = E(-10, -8, 0); bob = p * .1f; foreL = 88; foreR = 8; legL = E(-6, 0, -9); legR = E(4, 0, 9); if (bow) { armL = E(-18, 0, -34); foreL = 14; weaponL = E(4); } break;
            }
            if (r.faces != null)
            {
                bool hurt = s == UnitState.Stagger || s == UnitState.Broken, fight = s == UnitState.Attack || s == UnitState.ChargeAttack || s == UnitState.Charging || s == UnitState.Windup || s == UnitState.Dodge || s == UnitState.Skill || (s == UnitState.Idle || s == UnitState.Move) && speed > 0; bool swing = (s == UnitState.Attack || s == UnitState.ChargeAttack || s == UnitState.Skill) && p > .1f && p < .75f;
                Show(r.faces[1], s == UnitState.Transform && speed <= 0); Show(r.faces[2], fight || hurt || s == UnitState.Transform && speed > 0); Show(r.faces[3], swing || s == UnitState.Transform && speed > 0); Show(r.faces[4], hurt || s == UnitState.Charging || s == UnitState.Dodge);
            }
            if (r.floating && s != UnitState.Dead) bob += Mathf.Sin(time * 2.4f) * .07f;
            To(r.armR, armR, k); To(r.armL, armL, k); To(r.legL, legL, k); To(r.legR, legR, k); To(r.head, head, k); To(r.weapon, weapon, k); To(r.weaponL, weaponL, k);
            if (r.chest != null)
            {
                // 腰と胸にねじりを分け、ひじを曲げても武器の向きは変えない
                var bend = Quaternion.identity; if (twist) { bend = Quaternion.Slerp(Quaternion.identity, hips, .62f); hips = Quaternion.Slerp(Quaternion.identity, hips, .45f); } else bend = chest;
                To(r.chest, bend, k); To(r.foreL, E(-foreL), k); To(r.foreR, E(-foreR), k); To(r.shinL, E(shinL), k); To(r.shinR, E(shinR), k); To(r.weapon, E(foreR) * weapon, k); To(r.weaponL, E(foreL) * weaponL, k);
                float blink = time % 3.9f; bool shut = blink < .11f || s == UnitState.Dead || s == UnitState.Stagger && r.faces[2] == null || (blink > .28f && blink < .36f && (int)(time / 3.9f) % 3 == 0); if (r.faces[1] != null && s == UnitState.Transform) shut = false; Show(r.blink, shut);
            }
            To(r.hips, E(0, spin, 0) * hips, k);
            var hp = r.hips.localPosition; r.hips.localPosition = new Vector3(0, Mathf.Lerp(hp.y, RestHeight(r) + bob, Mathf.Max(k, .3f)), 0);
            if (r.springs.Count > 0) { float dt = r.lastTime < 0 ? 0 : Mathf.Clamp(time - r.lastTime, 0, .1f); r.lastTime = time; for (int i = 0; i < r.springs.Count; i++) r.springs[i].Tick(r, dt); }
            To(r.cape, E(-6 + (s == UnitState.Move || s == UnitState.Dodge ? 38 : 0) + Mathf.Sin(time * 5) * 4, 0, Mathf.Sin(time * 3.1f) * 2), .2f);
        }
        // 腰の高さは、足の長さから決まる
        static float RestHeight(Rig r) { if (r.restY < 0) r.restY = r.hips.localPosition.y; return r.restY; }

        static void Beast(Rig r, UnitState s, float p, float time, float k)
        {
            float rest = RestHeight(r); float flap = Mathf.Sin(time * 5.5f) * 24, bob = Mathf.Sin(time * 5.5f - 1) * .07f; Quaternion hips = E(0), head = E(Mathf.Sin(time * 2) * 3), jaw = E(0);
            switch (s)
            {
                case UnitState.Move: hips = E(10); flap = Mathf.Sin(time * 9) * 30; break;
                case UnitState.Attack: case UnitState.Strike: k = 1; float h = Mathf.Sin(Mathf.Clamp01(p) * Mathf.PI); hips = E(26 * h, Mathf.Sin(p * 6.28f) * 20, 0); head = E(16 * h); jaw = E(34 * h); flap = -40 * h; break;
                case UnitState.Windup: hips = E(-22, 0, Mathf.Sin(time * 40)); head = E(-20); flap = 44; jaw = E(10); bob += .12f; break;
                case UnitState.Skill: hips = E(p < .3f ? -20 : 14); head = E(p < .3f ? -26 : 8); jaw = E(p < .3f ? 0 : 38); flap = p < .3f ? 48 : 10 + Mathf.Sin(time * 26) * 8; break;
                case UnitState.Transform: hips = E(-24 * (1 - p)); flap = 60 * (1 - p); jaw = E(30); bob += (1 - p) * .8f; break;
                case UnitState.Broken: hips = E(18, 0, 6); head = E(38, 0, Mathf.Sin(time * 3) * 6); flap = -34; bob = -rest * .32f; jaw = E(14); break;
                case UnitState.Stagger: hips = E(-22); flap = 40; break;
                case UnitState.Dodge: hips = E(20, 0, Out(p) * 360); break;
                case UnitState.Dead: k = .15f; hips = E(0, 0, 76); flap = -50; bob = -rest * .66f; break;
            }
            To(r.hips, hips, k); To(r.head, head, k); To(r.jaw, jaw, Mathf.Max(k, .3f)); if (r.armL != null) To(r.armL, E(0, 0, -flap), .5f); if (r.armR != null) To(r.armR, E(0, 0, flap), .5f);
            // つばさの先は、つけ根より少しおくれてしなる。足先はぶらりとさげる
            if (r.foreL != null) { float tipFlap = s == UnitState.Idle || s == UnitState.Move ? Mathf.Sin(time * (s == UnitState.Move ? 9 : 3.2f) - 1.1f) * 16 : flap * .45f; To(r.foreL, E(0, 0, -tipFlap), .3f); To(r.foreR, E(0, 0, tipFlap), .3f); float sag = s == UnitState.Move ? 34 : 6; To(r.shinL, E(sag), .2f); To(r.shinR, E(sag * .7f), .2f); }
            if (r.springs.Count > 0) { float dt = r.lastTime < 0 ? 0 : Mathf.Clamp(time - r.lastTime, 0, .1f); r.lastTime = time; for (int i = 0; i < r.springs.Count; i++) r.springs[i].Tick(r, dt); }
            To(r.tail, E(Mathf.Sin(time * 2.2f) * 7, Mathf.Sin(time * 1.7f) * 17, 0), .3f); To(r.legL, E(s == UnitState.Move ? 28 : 6), .2f); To(r.legR, E(s == UnitState.Move ? 34 : 0), .2f);
            var hp = r.hips.localPosition; r.hips.localPosition = new Vector3(0, Mathf.Lerp(hp.y, rest + bob, .3f), 0);
        }

        static void Slime(Rig r, UnitState s, float p, float time)
        {
            float q = Mathf.Sin(time * 4) * .06f, y = 0;
            if (s == UnitState.Move) { float h = Mathf.Abs(Mathf.Sin(time * 6)); y = h * .28f; q = (h - .5f) * .24f; }
            else if (s == UnitState.Windup) q = -.26f + Mathf.Sin(time * 45) * .03f;
            else if (s == UnitState.Strike) { y = Mathf.Sin(Mathf.Clamp01(p) * Mathf.PI) * .7f; q = .25f; }
            else if (s == UnitState.Stagger) q = -.3f;
            else if (s == UnitState.Dead) q = -.9f * Mathf.Clamp01(p * 3);
            else if (s == UnitState.Broken) q = -.22f + Mathf.Sin(time * 3) * .03f;
            if (r.roll)
            {
                // いわころ: 進むときと攻撃のときは転がる。止まると、顔が前へもどる
                bool go = s == UnitState.Move, hit = s == UnitState.Strike; y = hit || go ? 0 : y; q = go || hit ? 0 : q * .5f;
                if (go) r.hips.localRotation = E(time * 330 % 360); else if (hit) r.hips.localRotation = E(Mathf.Clamp01(p) * 1080); else To(r.hips, E(s == UnitState.Windup ? -26 + Mathf.Sin(time * 45) * 3 : s == UnitState.Broken ? 24 : 0, 0, Mathf.Sin(time * 1.8f) * 4), .25f);
            }
            r.hips.localScale = Vector3.Lerp(r.hips.localScale, new Vector3(1 - q * .6f, 1 + q, 1 - q * .6f), .4f); r.hips.localPosition = new Vector3(0, RestHeight(r) + y, 0);
            // ミミックのふた、ヨロイムシの足とつの
            if (r.jaw != null) { float o = s == UnitState.Strike ? 74 * (1 - Mathf.Clamp01(p)) : s == UnitState.Windup ? 62 + Mathf.Sin(time * 40) * 3 : s == UnitState.Move ? 24 + 16 * Mathf.Sin(time * 12) : s == UnitState.Dead ? 4 : s == UnitState.Broken ? 80 : 28 + 5 * Mathf.Sin(time * 2.4f); To(r.jaw, E(-o), .45f); }
            if (r.legL != null) { float w = s == UnitState.Move ? Mathf.Sin(time * 17) * 15 : 0; To(r.legL, E(0, w, w * .3f), .5f); To(r.legR, E(0, -w, w * .3f), .5f); To(r.head, E(s == UnitState.Windup ? 22 : s == UnitState.Strike ? -34 * Mathf.Sin(Mathf.Clamp01(p) * Mathf.PI) : s == UnitState.Broken ? 26 : Mathf.Sin(time * 2) * 3), .4f); }
            if (r.springs.Count > 0) { float dt = r.lastTime < 0 ? 0 : Mathf.Clamp(time - r.lastTime, 0, .1f); r.lastTime = time; for (int i = 0; i < r.springs.Count; i++) r.springs[i].Tick(r, dt); }
        }
    }
}
