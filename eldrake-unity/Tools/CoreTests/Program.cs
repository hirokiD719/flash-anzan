using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Eldrake.Core;

// Unity なしで動く、ルールのテストと難易度の確認。 dotnet run -c Release
static class Program
{
    static int failed;
    static void Check(bool ok, string what) { if (!ok) { failed++; Console.WriteLine("  NG  " + what); } else Console.WriteLine("  ok  " + what); }

    static PartyMember P(string id, int lv, int wp, string dragon = null) { return new PartyMember { def = Db.Hero(id), level = lv, weaponLevel = wp, dragon = dragon == null ? null : Db.Dragon(dragon) }; }
    static PartyMember[] Party(int lv, int wp) { return new[] { P("allen", lv, wp, "vulka"), P("mirei", lv, wp), P("fio", lv, wp), P("gald", lv, wp) }; }
    /// <summary>初めてその章に挑むときの隊。1章は2人、2章は3人、3章からは4人。</summary>
    static PartyMember[] StoryParty(QuestDef q, bool hard, int lv, int wp) { var p = Party(lv, wp).Take(hard ? 4 : Math.Min(4, 2 + Array.IndexOf(Db.Quests, q))).ToArray(); if (q == Db.Quests[0] && !hard) p[0].dragon = null; return p; }

    static Battle Run(QuestDef q, bool hard, PartyMember[] party, int seed)
    {
        var b = new Battle(q, hard, party, seed, party.All(p => p.dragon == null)) { auto = true };
        for (int i = 0; i < 60 * 400 && b.result == BattleResult.Playing; i++)
        {
            b.Step(new HeroInput()); b.events.Clear();
            foreach (var h in b.heroes) if (h.Alive && !b.Walkable(h.pos, .3f)) throw new Exception("壁の外に出た " + q.id + " " + h.name + " " + h.pos.x + "," + h.pos.y);
            foreach (var u in b.heroes.Cast<Unit>().Concat(b.enemies)) if (float.IsNaN(u.pos.x) || float.IsNaN(u.hp)) throw new Exception("NaN");
        }
        return b;
    }

    static int Main()
    {
        Console.WriteLine("[属性]");
        Check(Elements.Multiplier(Element.Fire, Element.Wind) == 1.5f && Elements.Multiplier(Element.Wind, Element.Fire) == .5f, "火は風に強く、風は火に弱い");
        Check(Elements.Multiplier(Element.Light, Element.Dark) == 1.5f && Elements.Multiplier(Element.Dark, Element.Light) == 1.5f, "光と闇は互いに弱点");
        Check(Db.Heroes.Select(h => h.id).Concat(new[] { "vulka" }).All(id => Db.Hello.ContainsKey(id) && Db.Hello[id].Length == 2), "ホームのあいさつが、全員に2つずつある");
        foreach (Element e in Enum.GetValues(typeof(Element))) Check(Elements.Beats(Elements.WeaknessOf(e), e), Elements.Name(e) + "の弱点は" + Elements.Name(Elements.WeaknessOf(e)));

        Console.WriteLine("[当たり判定]");
        Check(Battle.InArea(Shape.Cone, 3, 90, V2.Zero, 0, new V2(0, 2), .3f) && !Battle.InArea(Shape.Cone, 3, 90, V2.Zero, 0, new V2(0, -2), .3f), "扇は前だけに当たる");
        Check(Battle.InArea(Shape.Line, 5, 2, V2.Zero, M.PI / 2, new V2(4, 0), .3f) && !Battle.InArea(Shape.Line, 5, 2, V2.Zero, M.PI / 2, new V2(4, 3), .3f), "帯は向きにそって当たる");

        Console.WriteLine("[データ]");
        Check(Db.Heroes.Select(h => h.id).Distinct().Count() == Db.Heroes.Length, "冒険者のIDに重複なし");
        Check(Db.Quests.All(q => q.rooms.All(r => r.waves.All(w => w.All(id => Db.Enemy(id) != null)))), "クエストの敵がすべて存在する");
        Check(Db.Quests.All(q => q.rooms.Skip(1).All(r => (r.dx == 0) != (r.dy == 0))), "部屋は縦か横につながる");
        Check(Db.Quests.All(q => { var b = new Battle(q, false, Party(1, 1), 1); for (int i = 0; i < b.rooms.Count; i++) for (int j = i + 1; j < b.rooms.Count; j++) if (b.rooms[i].x0 < b.rooms[j].x1 && b.rooms[j].x0 < b.rooms[i].x1 && b.rooms[i].y0 < b.rooms[j].y1 && b.rooms[j].y0 < b.rooms[i].y1) return false; return true; }), "部屋どうしが重ならない");

        Console.WriteLine("[操作]");
        {
            var b = new Battle(Db.Quests[0], false, Party(1, 1), 3); var h = b.Leader; for (int i = 0; i < 90; i++) b.Step(new HeroInput());
            var from = h.pos; for (int i = 0; i < 30; i++) b.Step(new HeroInput { move = new V2(0, 1) }); Check(h.pos.y > from.y + 1.5f, "スワイプで移動する");
            b.Step(new HeroInput { dodge = true, dodgeDir = new V2(1, 0) }); Check(h.state == UnitState.Dodge && h.invincible > 0, "フリックで無敵の回避");
            for (int i = 0; i < 60; i++) b.Step(new HeroInput());
            for (int i = 0; i < 60; i++) b.Step(new HeroInput { chargeHeld = true }); Check(b.ChargeRatio(h) >= 1, "長押しでためる"); b.Step(new HeroInput()); Check(h.state == UnitState.ChargeAttack, "離すとため攻撃");
            for (int i = 0; i < 60; i++) b.Step(new HeroInput()); b.dragonGauge = 100; b.Step(new HeroInput { dragon = true }); Check(h.IsDragon && b.dragonGauge == 0, "竜化する");
            Check(!b.SwitchLeader(1), "竜化中は操作キャラを替えられない"); for (int i = 0; i < 60 * 15; i++) b.Step(new HeroInput()); Check(!h.IsDragon, "時間がたつと竜化がとける");
        }

        Console.WriteLine("[召喚]");
        {
            var rng = new Random(5); int n5 = 0, n = 0, bad = 0; double pitySum = 0;
            for (int k = 0; k < 2000; k++) { var s = SaveData.NewGame(); s.gems = 1500; var r = Summon.Draw(s, 10, rng); n += 10; n5 += r.Count(x => x.rarity == 5); pitySum++; if (r.All(x => x.rarity == 3)) bad++; if (s.gems != 0) bad++; }
            Check(Math.Abs(n5 / (double)n - .06) < .008, "★5は約6% (" + (100.0 * n5 / n).ToString("0.0") + "%)"); Check(bad == 0, "10連は★4以上が1つ以上。石は1500減る");
            Check(Summon.Draw(new SaveData { gems = 100 }, 1, rng) == null, "石が足りなければ引けない");
        }

        Console.WriteLine("[仲間が増える順番]");
        {
            var s = SaveData.NewGame(); s.Repair(); Check(s.party.SequenceEqual(new[] { "allen" }) && s.heroes.Count == 1 && !s.summonOpen && s.dragons.Count == 0 && s.WillAwaken(Db.Quests[0]), "アレン1人で始まり、竜はまだいない。召喚は閉じている");
            s.Join(Db.Quests[0].joinBefore); Check(string.Join(",", s.party) == "allen,mirei", "1章の出発前にミレイが加わる"); s.Hero("allen").level = 9; s.Hero("mirei").level = 5;
            var b = Run(Db.Quests[0], false, StoryParty(Db.Quests[0], false, 12, 6), 1); var r = Rewards.Apply(s, Db.Quests[0], false, b); Check(b.awakened && r.contracted == "vulka" && s.Hero("allen").dragon == "vulka" && !s.WillAwaken(Db.Quests[0]), "1章のボス戦で竜が目ざめ、勝つと契約する"); Check(r.joined == "fio" && s.party.Count == 3 && s.Hero("fio").level >= 7 && !s.summonOpen, "1章クリアでフィオが、隊と同じくらいのレベルで加わる");
            Check(Rewards.Apply(s, Db.Quests[0], false, b).joined == null, "2回目は加わらない"); int g = s.gems; r = Rewards.Apply(s, Db.Quests[1], false, b); Check(r.joined == "gald" && s.party.Count == 4 && r.summonOpened && s.summonOpen && s.gems == g + r.gem + 1500, "2章クリアでガルドが加わり、召喚が開いて石をもらう");
            var v2 = SaveData.NewGame(); v2.version = 2; v2.Contract("vulka", "allen"); v2.Repair(); Check(v2.dragons.Count == 0 && v2.Hero("allen").dragon == "" && !v2.lessonsDone, "竜を持って始まる版で1章の前なら、契約の場面から");
            var o = new SaveData(); o.heroes.Add(new HeroSave { id = "allen" }); o.Repair(); Check(o.summonOpen, "前の版のセーブは召喚が使えるまま");
            Check(Db.Quests.All(q => q.before.Concat(q.after).All(l => l.who != "")), "会話の話し手がある");
        }

        Console.WriteLine("[操作の練習と竜の目ざめ]");
        {
            var b = new Battle(Db.Quests[0], false, StoryParty(Db.Quests[0], false, 1, 1), 3, true); b.StartLessons(); Action<HeroInput, int> go = (inp, n) => { for (int i = 0; i < n; i++) b.Step(inp); };
            go(new HeroInput(), 300); Check(b.lesson == Lesson.Move && b.enemies.Count == 0 && b.time == 0, "動くまでは敵も時間も待つ"); go(new HeroInput { move = new V2(0, .5f) }, 60); go(new HeroInput(), 100); Check(b.lesson == Lesson.Attack && b.enemies.Count > 0, "移動 → 敵が出て、攻撃の練習");
            for (int i = 0; i < 3; i++) { go(new HeroInput { attack = true }, 1); go(new HeroInput(), 40); } go(new HeroInput(), 60); Check(b.lesson == Lesson.Dodge, "攻撃3回 → 回避"); go(new HeroInput { dodge = true, dodgeDir = new V2(0, -1) }, 1); go(new HeroInput(), 100); Check(b.lesson == Lesson.Skill && !b.LessonReady, "回避 → スキルは次の部屋まで待つ");
            b.auto = true; for (int i = 0; i < 60 * 200 && !b.waitDragon && b.result == BattleResult.Playing; i++) b.Step(new HeroInput()); b.auto = false; Check(b.lesson == Lesson.None, "ボスまでに練習は終わる");
            Console.WriteLine("      目ざめ " + b.time.ToString("0") + "秒"); if (b.auto == false && !b.waitDragon) { b = new Battle(Db.Quests[0], false, StoryParty(Db.Quests[0], false, 1, 1), 4, true) { auto = true }; while (b.result == BattleResult.Playing && !(b.Boss != null)) b.Step(new HeroInput()); b.auto = false; }
            for (int i = 0; i < 60 * 90 && !b.waitDragon && b.result == BattleResult.Playing; i++) { var e = b.Boss; var d = e == null ? new V2(0, 1) : e.pos - b.Leader.pos; b.Step(new HeroInput { attack = d.Length < 3 && i % 20 == 0, move = d.Length < 2.5f ? V2.Zero : d.Normalized }); foreach (var h in b.heroes) h.hp = h.maxHp; }
            Check(b.waitDragon && b.Leader.def.id == "allen" && b.Leader.dragon != null && b.Boss != null, "ボスのHPが減ると目ざめる"); float hp = b.Boss.hp, tm = b.time; go(new HeroInput { attack = true }, 200); Check(b.time == tm && b.Boss.hp == hp, "竜化ボタンを押すまで止まる"); go(new HeroInput { dragon = true }, 1); go(new HeroInput(), 5); Check(b.Leader.IsDragon && !b.waitDragon, "押すと竜化する");
        }

        Console.WriteLine("[育成・報酬]");
        {
            var s = SaveData.NewGame(); foreach (var id in new[] { "mirei", "fio", "gald" }) s.Join(id); s.mana = 100000; var h = s.Hero("allen"); while (Growth.LevelUp(s, h)) { }
            Check(h.level == Growth.MaxLevel, "レベルは上限で止まる"); s.dragons.Add(new DragonSave { id = "melvie" }); Growth.Equip(s, s.Hero("mirei"), "vulka"); Check(s.Hero("mirei").dragon == "vulka" && h.dragon == "", "竜の付けかえで二重に装備されない");
            var b = Run(Db.Quests[0], false, Party(12, 6), 1); var r1 = Rewards.Apply(s, Db.Quests[0], false, b); var r2 = Rewards.Apply(s, Db.Quests[0], false, b); Check(r1.gem > r2.gem && s.Unlocked(1, false), "初回報酬は1度だけ。次の章が開く");
            s.heroes.Add(new HeroSave { id = "nobody" }); s.party.Add("nobody"); s.Repair(); Check(s.party.All(p => s.Hero(p) != null) && s.Hero("nobody") == null, "壊れたセーブを直せる");
        }

        Console.WriteLine("[サブクエスト・塔・ミッション]");
        {
            var all = Side.All.SelectMany(d => d.tiers).Concat(Tower.Floors).ToArray(); Check(all.Select(q => q.id).Concat(Db.Quests.Select(q => q.id)).Distinct().Count() == all.Length + Db.Quests.Length, "クエストのIDに重複なし"); Check(all.All(q => q.rooms.All(r => r.waves.All(w => w.All(id => Db.Enemy(id) != null)))), "敵がすべて存在する");
            Check(all.All(q => { var t = new Battle(q, false, Party(1, 1), 1).rooms; for (int i = 0; i < t.Count; i++) for (int j = i + 1; j < t.Count; j++) if (t[i].x0 < t[j].x1 && t[j].x0 < t[i].x1 && t[i].y0 < t[j].y1 && t[j].y0 < t[i].y1) return false; return true; }), "部屋どうしが重ならない");
            var s = SaveData.NewGame(); foreach (var id in new[] { "mirei", "fio", "gald" }) s.Join(id); s.Contract("vulka", "allen"); Check(!Side.Open(s) && !Tower.Open(s), "はじめは閉じている"); s.Quest("q2").stars = 1; Check(Side.Open(s) && !Side.Open(s, 1) && !Tower.Open(s), "2章でサブクエストの初級が開く"); s.Quest("q3").stars = 1; Check(Tower.Open(s) && Side.Open(s, 1), "3章で塔と中級が開く");
            s.NewDay(5); var f = Side.Featured(5); var q0 = f.tiers[0]; var b = Run(q0, false, Party(20, 10), 1); var r = Rewards.Apply(s, q0, false, b); Check(r.boosted && r.exp == q0.exp * 2, "本日のクエストは2倍"); Rewards.Apply(s, q0, false, b); Rewards.Apply(s, q0, false, b); Check(!Rewards.Apply(s, q0, false, b).boosted, "2倍は3回まで"); Check(!Rewards.Apply(s, Side.Featured(6).tiers[0], false, b).boosted, "ほかの種類は2倍にならない");
            var scale = Side.Of("scale").tiers[1]; int n0 = s.scales; Rewards.Apply(s, scale, false, b); Check(s.scales == n0 + scale.scale, "竜鱗が手に入る");
            float a0 = Growth.Stats(s.Member("allen")).atk; s.scales = 8; Check(Growth.DragonUp(s, s.DragonOf("vulka")) && s.scales == 0 && Growth.Stats(s.Member("allen")).atk > a0 && !Growth.DragonUp(s, s.DragonOf("vulka")), "竜鱗で竜を強くする"); a0 = Growth.Stats(s.Member("fio")).atk; s.lights = 10; Check(Growth.AwakenUp(s, s.Hero("fio")) && s.lights == 0 && Growth.Stats(s.Member("fio")).atk > a0, "輝石で覚醒する");
            s.lights = s.scales = 9999; while (Growth.AwakenUp(s, s.Hero("fio"))) { } while (Growth.DragonUp(s, s.DragonOf("vulka"))) { } Check(s.Hero("fio").awaken == Growth.MaxAwaken && s.DragonOf("vulka").awaken == Growth.MaxAwaken && s.lights > 0, "上限で止まり、素材も減らない");
            Check(Tower.Next(s).floor == 1, "塔は1階から"); r = Rewards.Apply(s, Tower.Next(s), false, b); Check(s.tower == 1 && Tower.Next(s).floor == 2 && r.gem == Tower.Floors[0].gem, "勝つと次の階へ"); s.tower = Tower.Top; Check(Tower.Next(s) == null, "30階で終わり");
            var win = Missions.All.First(m => m.id == "d_win"); int g = s.gems; Check(Missions.Claim(s, win) == 50 && s.gems == g + 50 && Missions.Claim(s, win) == 0, "ごほうびは1度だけ"); var lng = Missions.All.First(m => m.id == "heroes"); Check(Missions.Claim(s, lng) == 100 && Missions.Step(s, lng) == 1, "実績は次の段へ進む"); s.NewDay(6); Check(s.dayWin == 0 && s.boost == 0 && !Missions.Ready(s, win) && Missions.Step(s, win) == 0 && Missions.Step(s, lng) == 1, "日が変わると、毎日の分だけ元に戻る");
            var old = new SaveData { claimed = null }; old.heroes.Add(new HeroSave { id = "allen" }); old.Repair(); Check(Missions.ReadyCount(old) == 0, "前の版のセーブでも動く");
        }

        Console.WriteLine("[親密度・護符・ログイン]");
        {
            Check(Db.Heroes.All(h => Stories.Of(h.id).Length == 3 && Stories.Of(h.id).All(t => t.lines.All(l => Db.Heroes.Any(x => x.id == l.who) || Db.Dragon(l.who) != null))), "12人とも3話あり、話し手がいる");
            var s = SaveData.NewGame(); s.Join("mirei"); var b = Run(Db.Quests[0], false, Party(12, 6), 1); var rng = new Random(3); Rewards.Apply(s, Db.Quests[0], false, b, rng); Check(s.Hero("allen").bond == 15 && s.Hero("mirei").bond == 10 && s.charms.Count == 0, "勝つと親密度が上がる。護符は2章から"); var r = Rewards.Apply(s, Db.Quests[0], false, b, rng); var a = s.Hero("allen"); Check(r.bondUps.Count == 1 && Bond.Fresh(a) && !Bond.CanRead(a, 1), "親密度2で1話が開く"); int g = s.gems; Check(Bond.Read(s, a, 0) == 50 && Bond.Read(s, a, 0) == 0 && s.gems == g + 50 && !Bond.Fresh(a), "読むと1度だけ石をもらう"); a.bond = 9999; Check(Bond.Level(a.bond) == 6 && Bond.Ratio(a.bond) == 1, "親密度は6で止まる");
            s.Quest("q2").stars = 1; int[] n = new int[6]; for (int i = 0; i < 4000; i++) { var c = Charms.Drop(s, Side.All[0].tiers[3], false, rng); if (c == null) n[0]++; else { n[c.rarity]++; if (c.kind.Length != c.rarity - 2 || c.kind.Distinct().Count() != c.kind.Length || Charms.Quality(c) < 0 || Charms.Quality(c) > 1) n[1]++; } } Check(Math.Abs(n[0] / 4000.0 - .5) < .03 && Math.Abs(n[5] / 2000.0 - .16) < .03 && n[1] == 0, "護符は半分の確率で落ち、★5は約16%");
            var x1 = Charms.Make(s, 5, rng); x1.kind = new[] { 0, 1, 2 }; x1.value = new[] { 20, 10, 10 }; s.charms.Add(x1); var x2 = Charms.Make(s, 3, rng); s.charms.Add(x2); float k0 = Growth.Stats(s.Member("allen")).atk; Charms.Equip(s, a, x1); Check(Growth.Stats(s.Member("allen")).atk > k0 * 1.15f, "護符で攻撃が上がる"); Charms.Equip(s, s.Hero("mirei"), x1); Check(a.charm == 0 && s.Hero("mirei").charm == x1.uid, "1つを1人だけがつける"); int cn = s.coins; Check(Charms.Sell(s, s.charms.ToList()) == 300 && s.charms.Count == 1 && s.coins == cn + 300, "つけている護符は売れない");
            while (s.charms.Count < Charms.Max) s.charms.Add(Charms.Make(s, 3, rng)); do r = Rewards.Apply(s, Side.All[0].tiers[0], false, b, rng); while (r.charm == null); Check(s.charms.Count == Charms.Max && r.charmSold > 0, "いっぱいなら、コインに変わる"); s.Repair(); Check(s.charms.Count == Charms.Max && s.Hero("mirei").charm == x1.uid, "読みこんでも護符が残る");
            s.NewDay(10); Check(Login.Ready(s) && Login.Index(s) == 0, "その日の初めに受けとれる"); int g0 = s.gems; Login.Take(s); Check(!Login.Ready(s) && Login.Take(s) == null && s.gems == g0 && s.presents.Count == 1, "1日1回、プレゼント箱へ届く"); Presents.News(s); Presents.News(s); Check(s.presents.Count == 2, "全員へのおくりものは1回だけ"); Check(Presents.OpenAll(s) == 2 && s.gems == g0 + 400 && s.presents.Count == 0, "まとめて受けとれる"); s.NewDay(14); Check(Login.Ready(s) && Login.Index(s) == 1, "休んでも続きから"); for (int i = 0; i < 6; i++) { Login.Take(s); s.NewDay(20 + i); } Check(Login.Index(s) == 0, "7日で1周する");
        }

        // 強いパーティは敵をすぐ倒すので、部屋のどこにいても次へ進めるかを見る
        Console.WriteLine("[進行]");
        foreach (var q in Db.Quests)
        {
            int stuck = 0; Parallel.For(0, 40, i => { var pt = i % 2 == 0 ? Party(60, 20) : new[] { P("luxia", 60, 20, "solaris"), P("shion", 60, 20, "nidra"), P("celes", 60, 20), P("mirei", 60, 20) }; if (Run(q, false, pt, i + 1).result != BattleResult.Victory) System.Threading.Interlocked.Increment(ref stuck); });
            Check(stuck == 0, q.id + " Lv60で40戦とも最後まで進む（止まった回数 " + stuck + "）");
        }

        // オートで何度も戦わせて、おすすめレベルどおりの手ごたえかを見る
        Console.WriteLine("[難易度]  オート・初期メンバー20戦ずつ（クリア率 / 平均時間 / 平均ダウン数）");
        foreach (var q in Db.Quests)
            foreach (bool hard in new[] { false, true })
            {
                int rec = hard ? q.hardRecommended : q.recommended; string line = "  " + q.id + (hard ? " 上級" : " 通常") + " 推奨Lv" + rec; double okRate = 0;
                foreach (int d in new[] { -6, 0, 6 })
                {
                    int lv = Math.Clamp(rec + d, 1, 50), wp = Math.Clamp(lv * 2 / 5 + 1, 1, 20); var rs = new Battle[20];
                    Parallel.For(0, rs.Length, i => rs[i] = Run(q, hard, StoryParty(q, hard, lv, wp), i + 1));
                    double win = rs.Count(b => b.result == BattleResult.Victory) / 20.0; if (d == 0) okRate = win;
                    line += string.Format(" | Lv{0}: {1,3:0}% {2,3:0}秒 {3:0.0}", lv, win * 100, rs.Average(b => b.time), rs.Average(b => b.totalDowns));
                }
                Console.WriteLine(line); if (okRate < .6) { failed++; Console.WriteLine("  NG  推奨レベルでのクリア率が低い"); }
            }
        // サブクエストは覚醒なし、塔の上のほうは育てた隊（覚醒・竜の強化）が前提
        Func<QuestDef, PartyMember[]> party = q => { int lv = q.recommended, up = q.floor == 0 ? 0 : Math.Clamp((lv - 25) / 5, 0, 5); var p = Party(lv, Math.Clamp(lv * 2 / 5 + 1, 1, 20)); foreach (var m in p) m.awaken = m.dragonAwaken = up; return p; };
        Console.WriteLine("[難易度]  サブクエストと塔・推奨レベルで20戦ずつ（クリア率 / 平均時間 / ダウン）");
        var extra = Side.All.SelectMany(d => d.tiers).Concat(Tower.Floors).ToArray(); var lines = new string[extra.Length]; var rates = new double[extra.Length];
        Parallel.For(0, extra.Length, k => { var q = extra[k]; var rs = Enumerable.Range(1, 20).Select(i => Run(q, false, party(q), i)).ToArray(); rates[k] = rs.Count(b => b.result == BattleResult.Victory) / 20.0; lines[k] = string.Format("  {0,-7} Lv{1,2} {2,4:0}% {3,4:0}秒 {4:0.0}", q.id, q.recommended, rates[k] * 100, rs.Average(b => b.time), rs.Average(b => b.totalDowns)); });
        for (int k = 0; k < extra.Length; k++) { Console.WriteLine(lines[k]); if (rates[k] < .6) { failed++; Console.WriteLine("  NG  推奨レベルでのクリア率が低い"); } }
        Console.WriteLine(failed == 0 ? "すべて合格" : failed + "件の失敗"); return failed == 0 ? 0 : 1;
    }
}
