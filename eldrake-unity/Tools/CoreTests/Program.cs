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
    /// <summary>初めてその話に挑むときの隊。1章1話は2人、2章1話までは3人、そこからは4人。</summary>
    static PartyMember[] StoryParty(QuestDef q, bool hard, int lv, int wp) { var p = Party(lv, wp).Take(hard ? 4 : (q.id == "q1" ? 2 : q.part == 0 || q.id == "q2" ? 3 : 4)).ToArray(); if (q == Db.Quests[0] && !hard) p[0].dragon = null; return p; }

    // 属性の試練。有利な属性の4人にリーダースキルと竜をそろえた隊、属性だけそろえた隊、そろえていない隊をくらべる（どれも、そだてきった強さ）
    static PartyMember[] Trained(string[] ids, string dragon) { var g = new Gear(Enumerable.Range(0, 3).Select(k => new CharmSave { slot = k, rarity = 5, plus = 8, land = 2, kind = k == 2 ? new[] { 1, 6 } : new[] { 0, 1 }, value = k == 2 ? new[] { 20, 6 } : new[] { 16, 6 } })); return ids.Select((id, i) => { var m = P(id, 50, 20, i == 0 ? dragon : null); m.awaken = m.dragonAwaken = 5; m.gear = g; return m; }).ToArray(); }
    static void TrialRates()
    {
        Console.WriteLine("[難易度]  属性の試練（クリア率 / 平均時間 / ダウン）");
        string[][] fit = { new[] { "celes", "mirei", "kai", "coral" }, new[] { "riese", "fio", "toto", "mirei" }, new[] { "valerie", "allen", "igna", "mirei" }, new[] { "nerine", "iris", "shion", "nox" }, new[] { "luxia", "ordo", "gald", "mirei" } }, off = { new[] { "valerie", "shion", "luxia", "mirei" }, new[] { "valerie", "shion", "luxia", "mirei" }, new[] { "celes", "shion", "luxia", "mirei" }, new[] { "valerie", "celes", "luxia", "mirei" }, new[] { "valerie", "celes", "shion", "mirei" } }; string[] ally = { "melvie", "zephyr", "vulka", "nidra", "solaris" }, bad = { "vulka", "nidra", "solaris", "vulka", "melvie" };
        var outp = new string[5]; var win = new double[5, 3]; Parallel.For(0, 5, k =>
        {
            var q = Trials.All[k]; outp[k] = "  " + q.name + " " + q.trait.name; for (int m = 0; m < 3; m++) { int mm = m; var rs = Enumerable.Range(1, 24).Select(i => Run(q, false, mm == 0 ? Trained(fit[k], ally[k]) : mm == 1 ? Trained(off[k], bad[k]) : Trained(fit[k].Reverse().ToArray(), null), i)).ToArray(); win[k, m] = rs.Count(b => b.result == BattleResult.Victory) / 24.0; outp[k] += string.Format(" | {0} {1:0}% {2:0}秒 {3:0.0}", new[] { "そろえた", "ばらばら", "リーダーと竜だけ合わない" }[m], win[k, m] * 100, rs.Average(b => b.time), rs.Average(b => b.totalDowns)); }
        });
        foreach (var t in outp) Console.WriteLine(t); for (int k = 0; k < 5; k++) Check(win[k, 0] >= .3 && win[k, 0] <= .95 && win[k, 1] <= .05 && win[k, 2] < win[k, 0] - .2, Trials.All[k].name + ": 属性・リーダー・竜をそろえると勝てて、そろえないと勝てない");
    }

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

    static int Main(string[] args)
    {
        if (args.Length > 0 && args[0] == "trial") { TrialRates(); return 0; }
        Console.WriteLine("[属性]");
        Check(Elements.Multiplier(Element.Fire, Element.Wind) == 1.5f && Elements.Multiplier(Element.Wind, Element.Fire) == .5f, "火は風に強く、風は火に弱い");
        Check(Elements.Multiplier(Element.Light, Element.Dark) == 1.5f && Elements.Multiplier(Element.Dark, Element.Light) == 1.5f, "光と闇は互いに弱点");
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

        Console.WriteLine("[武器の種類]");
        {
            var rng = new Random(9); var s = SaveData.NewGame(); foreach (var id in new[] { "mirei", "fio", "gald" }) s.Join(id); var types = s.heroes.Select(h => Db.Hero(h.id).weapon).ToArray(); var made = Enumerable.Range(0, 400).Select(i => Charms.Make(s, 4, rng, 1, 1 + i % 6)).ToArray();
            Check(made.All(c => types.Contains(Charms.TypeOf(c).Value)) && types.All(t => made.Any(c => Charms.TypeOf(c) == t)), "武器は、いる仲間が使える種類で出る"); Check(Charms.TypeOf(Charms.Make(s, 4, rng, 2, 1)) == null && made.All(c => Charms.Name(c).EndsWith("の" + Db.Weapons[Charms.TypeOf(c).Value].name)), "名前に種類が入る。防具に種類はない");
            var bow = made.First(c => Charms.TypeOf(c) == WeaponType.Bow); s.charms.Add(bow); Charms.Equip(s, s.Hero("allen"), bow); Check(s.Hero("allen").arms == 0, "剣の人は、弓をつけられない"); Charms.Equip(s, s.Hero("fio"), bow); Check(s.Hero("fio").arms == bow.uid, "弓の人は、つけられる");
            // 種類のない昔のセーブ
            var old = made.Skip(200).Take(100).ToArray(); foreach (var c in old) { c.weapon = 0; s.charms.Add(c); } s.Hero("mirei").arms = old[0].uid; s.Hero("allen").arms = old[1].uid; float atk = Growth.Stats(s.Member("mirei")).atk; int n = s.charms.Count; s.Repair();
            Check(s.charms.Count == n && s.Hero("mirei").arms == old[0].uid && s.Hero("allen").arms == old[1].uid && Charms.TypeOf(old[0]) == WeaponType.Staff && Charms.TypeOf(old[1]) == WeaponType.Sword && Growth.Stats(s.Member("mirei")).atk == atk, "昔の武器は、つけている人の種類になり、外れない"); Check(old.All(c => types.Contains(Charms.TypeOf(c).Value)) && types.All(t => old.Count(c => Charms.TypeOf(c) == t) > 15), "つけていない物も、いる仲間が使える種類に分かれる"); var was = old.Select(c => c.weapon).ToArray(); s.Repair(); Check(was.SequenceEqual(old.Select(c => c.weapon)), "2回目からは変わらない");
        }

        Console.WriteLine("[パーティの登録]");
        {
            var s = SaveData.NewGame(); s.Join("mirei"); s.Join("gald"); s.Join("fio"); s.Join("celes"); s.Repair(); Check(Teams.Open(s, 0) && !Teams.Open(s, 1) && !Teams.Use(s, 1), "はじめは1つだけ"); foreach (var q in new[] { "q2", "q3", "q4", "q6" }) s.Quest(q).stars = 1; Check(Enumerable.Range(0, 6).Count(i => Teams.Open(s, i)) == 5, "物語を進めると5つ");
            var a = s.party.ToList(); Check(Teams.Next(s, 1) == 0 && Teams.Use(s, 2) && s.party.SequenceEqual(a), "空の枠は、いまのパーティを写す"); s.party[0] = "celes"; Check(Teams.Of(s, 0).SequenceEqual(a) && Teams.Next(s, 1) == 0 && Teams.Next(s, -1) == 0, "べつの枠は変わらない"); Check(Teams.Use(s, 0) && s.party.SequenceEqual(a) && Teams.Use(s, 2) && s.party[0] == "celes", "戻しても、それぞれ残る");
            s.teams[0].who.Add("nobody"); s.team = 9; s.Repair(); Check(s.team == 0 && !Teams.Of(s, 1).Contains("nobody") && s.teams.All(t => t.who.All(x => s.Hero(x) != null)), "おかしなセーブを直せる"); s.teams = null; s.Repair(); Check(Teams.Use(s, 1), "昔のセーブでも動く");
            s.Quest("q1").stars = s.Quest("q2").stars = 3; Teams.Use(s, 0); s.party.Remove("mirei"); s.trips.Add(new TripSave { place = 0, time = 0, end = 1, who = new List<string> { "mirei" } }); Check(Teams.Away(s, 1) == "mirei" && !Teams.Use(s, 1), "探索中の人がいる枠は選べない");
        }

        Console.WriteLine("[贈り物コード]");
        {
            var s = SaveData.NewGame(); int g = s.gems, n = s.presents.Count; Check(Presents.Code(s, "test", 50000) && s.presents.Count == n + 1 && s.gems == g, "プレゼント箱にとどく"); Check(!Presents.Code(s, "test", 50000) && s.presents.Count == n + 1, "同じコードは1回だけ"); Presents.Open(s, s.presents.Last()); Check(s.gems == g + 50000, "受けとると、竜晶石がふえる"); Check(!Presents.Code(s, "", 10) && !Presents.Code(s, "x", 0), "空のコードは使えない");
            { var r = new Random(5); var t = SaveData.NewGame(); foreach (var q in new[] { "q1", "q2" }) t.Quest(q).stars = 3; Relics.Have(t, 1); t.charms.Add(Relics.Make(t, Relics.All[0])); int c0 = t.coins, g1 = t.gems; Check(Presents.IsAll("all1") && !Presents.IsAll("early1") && Presents.All(t, "all1", 50000, r) > 60, "全部のコード: 足りない物がとどく");
              Check(t.heroes.Count == Db.Heroes.Length && t.dragons.Count == Db.Dragons.Length && t.heroes.Select(h => h.id).Distinct().Count() == t.heroes.Count, "全部のコード: 仲間と竜がそろう"); Check(Relics.All.All(d => t.charms.Count(c => c.relic == d.no) == 1 && Relics.Have(t, d.no).rank == Relics.MaxRank) && Album.GearCount(t) == Album.Gear.Length, "全部のコード: 武器と図鑑の装備がそろう");
              Check(t.charms.Select(c => c.uid).Distinct().Count() == t.charms.Count && t.charms.All(c => c.uid <= t.charmNo), "全部のコード: 装備の番号は重ならない"); Check(t.gems == g1 + 50000 && t.coins == c0 + 3000000, "全部のコード: 石とコイン"); Check(Presents.All(t, "all1", 50000, r) == 0 && t.gems == g1 + 50000, "全部のコード: 2回目は何もふえない");
              t.heroes.RemoveAll(h => h.id == "coral"); Check(Presents.All(t, "all1", 50000, r) == 1 && t.Hero("coral") != null && t.gems == g1 + 50000, "全部のコード: あとから増えた仲間だけとどく"); int k = t.charms.Count, w = t.heroes.Count; t.Repair(); Check(t.charms.Count == k && t.heroes.Count == w, "全部のコード: 読みなおしても消えない");
              var u = SaveData.NewGame(); while (u.charms.Count < Charms.Max) u.charms.Add(Charms.Make(u, 3, r)); Presents.All(u, "all1", 10, r); Check(u.charms.Count <= Charms.Max + Relics.All.Length, "全部のコード: 装備の箱があふれない"); }
        }

        Console.WriteLine("[召喚の一覧]");
        {
            Check(Summon.Newest.Length == 3 && Summon.Newest.All(id => Db.Hero(id) != null && Db.Hero(id).fes == null), "目玉の3人は、ふつうの召喚で出る");
            // 一覧の確率と、同じ状態から何度も引いた結果をくらべる。0=ふつう 1=イベント 2=限定が必ずの回 3=限定の1人がもういる 4=★5の確率が上がっている
            for (int kind = 0; kind < 5; kind++) foreach (var f in kind == 0 || kind == 4 ? new FestivalDef[] { null } : Festival.All)
            {
                Func<SaveData> make = () => { var x = SaveData.NewGame(); x.gems = 150; if (f != null) x.NewDay(f.from); x.gems = 150; x.fesSure = kind == 2; if (kind == 3) x.heroes.Add(new HeroSave { id = f.heroes[0] }); if (kind == 4) x.pity = 45; return x; };
                var rows = Summon.Lineup(make(), f); var rng = new Random(11); int n = 120000; var got = new Dictionary<string, int>(); for (int i = 0; i < n; i++) { var x = f == null ? Summon.Draw(make(), 1, rng)[0] : Festival.Draw(make(), 1, rng)[0]; string id = x.hero != null ? x.hero.id : x.dragon.id; int c; got.TryGetValue(id, out c); got[id] = c + 1; }
                double worst = rows.Max(r => { int c; got.TryGetValue(r.Id, out c); return Math.Abs(c / (double)n - r.chance) / Math.Sqrt(Math.Max(r.chance, 1e-5) / n); });
                Check(Math.Abs(rows.Sum(r => r.chance) - 1) < 1e-4 && got.Keys.All(k => rows.Any(r => r.Id == k && r.chance > 0)) && rows.Select(r => r.Id).Distinct().Count() == rows.Count && worst < 4.5, "一覧の確率が、実際に出る割合と合う（" + (f == null ? "ふつう" : f.name) + kind + "）");
            }
        }

        Console.WriteLine("[仲間が増える順番]");
        {
            var s = SaveData.NewGame(); s.Repair(); Check(s.party.SequenceEqual(new[] { "allen" }) && s.heroes.Count == 1 && !s.summonOpen && s.dragons.Count == 0 && s.WillAwaken(Db.Quests[0]), "アレン1人で始まり、竜はまだいない。召喚は閉じている");
            s.Join(Db.Quests[0].joinBefore); Check(string.Join(",", s.party) == "allen,mirei", "1章の出発前にミレイが加わる"); s.Hero("allen").level = 9; s.Hero("mirei").level = 5;
            var b = Run(Db.Quests[0], false, StoryParty(Db.Quests[0], false, 12, 6), 1); var r = Rewards.Apply(s, Db.Quests[0], false, b); Check(b.awakened && r.contracted == "vulka" && s.Hero("allen").dragon == "vulka" && !s.WillAwaken(Db.Quests[0]), "1章のボス戦で竜が目ざめ、勝つと契約する"); Check(r.joined == "fio" && s.party.Count == 3 && s.Hero("fio").level >= 7 && !s.summonOpen, "1章クリアでフィオが、隊と同じくらいのレベルで加わる");
            Check(Rewards.Apply(s, Db.Quests[0], false, b).joined == null, "2回目は加わらない"); int g = s.gems; r = Rewards.Apply(s, Db.Quest("q2"), false, b); Check(r.joined == "gald" && s.party.Count == 4 && r.summonOpened && s.summonOpen && s.gems == g + r.gem + 1500, "2章クリアでガルドが加わり、召喚が開いて石をもらう");
            var v2 = SaveData.NewGame(); v2.version = 2; v2.Contract("vulka", "allen"); v2.Repair(); Check(v2.dragons.Count == 0 && v2.Hero("allen").dragon == "" && !v2.lessonsDone, "竜を持って始まる版で1章の前なら、契約の場面から");
            var o = new SaveData(); o.heroes.Add(new HeroSave { id = "allen" }); o.Repair(); Check(o.summonOpen, "前の版のセーブは召喚が使えるまま");
            var said = Db.Quests.SelectMany(q => q.before.Concat(q.after).Concat(q.awakening ?? new Line[0])).ToList(); var others = new[] { Scenario.Narrator, Scenario.View, "ヴァルド", "???" };
            Check(Db.Quests.All(q => q.before.Length > 2 && q.after.Length > 2), Db.Quests.Length + "話すべてに、前と後の会話がある（" + said.Count + "行）"); Check(said.All(l => others.Contains(l.who) || Scenario.Person(l.who) != null || l.who[0] == '?' && Db.Enemies.Any(e => "?" + e.id == l.who) || Db.Heroes.Any(h => h.id == l.who) || Db.Dragons.Any(d => d.id == l.who) || Db.Enemies.Any(e => e.id == l.who)), "会話の話し手が、みんな登録されている"); said.RemoveAll(l => l.who == Scenario.View); Check(said.All(l => l.text.Length <= 54 && Scenario.Lines(l.text).Split('\n').Length <= 3), "会話の1文が、枠の3行に収まる" + string.Concat(said.Where(l => Scenario.Lines(l.text).Split('\n').Length > 3).Select(l => " " + l.text)));
            Check(Db.Quests.Where(q => q.part == 4 && q.episode > 1).Take(3).All(q => q.before.Concat(q.after).All(l => l.who != "vulka")), "ヴルカが口をきかない3話では、ヴルカの言葉がない");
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
            // ★は難度ごとに3つ。どのサブクエストも、4つの難度を全部3つにすると12になり、あとで悪い結果でも減らない
            foreach (var sd in Side.All)
            {
                var ss = new SaveData(); foreach (var tq in sd.tiers) { var good = Run(tq, false, Party(60, 20), 1); var rr = Rewards.Apply(ss, tq, false, good); Check(ss.Quest(tq.id).stars == rr.stars, "★の記録: " + tq.id); Console.WriteLine("  " + sd.name + " " + tq.name + " " + good.result + " " + good.time.ToString("0") + "秒 戦闘不能" + good.totalDowns + " ★" + rr.stars); good.totalDowns = 0; good.time = 60; Rewards.Apply(ss, tq, false, good); good.totalDowns = 2; good.time = 200; Rewards.Apply(ss, tq, false, good); }
                Check(sd.tiers.Sum(x => ss.Quest(x.id).stars) == 12, "★が12までたまる: " + sd.name);
            }
            var scale = Side.Of("scale").tiers[1]; int n0 = s.scales; Rewards.Apply(s, scale, false, b); Check(s.scales == n0 + scale.scale, "竜鱗が手に入る");
            float a0 = Growth.Stats(s.Member("allen")).atk; s.scales = 8; Check(Growth.DragonUp(s, s.DragonOf("vulka")) && s.scales == 0 && Growth.Stats(s.Member("allen")).atk > a0 && !Growth.DragonUp(s, s.DragonOf("vulka")), "竜鱗で竜を強くする"); a0 = Growth.Stats(s.Member("fio")).atk; s.lights = 10; Check(Growth.AwakenUp(s, s.Hero("fio")) && s.lights == 0 && Growth.Stats(s.Member("fio")).atk > a0, "輝石で覚醒する");
            s.lights = s.scales = 9999; while (Growth.AwakenUp(s, s.Hero("fio"))) { } while (Growth.DragonUp(s, s.DragonOf("vulka"))) { } Check(s.Hero("fio").awaken == Growth.MaxAwaken && s.DragonOf("vulka").awaken == Growth.MaxAwaken && s.lights > 0, "上限で止まり、素材も減らない");
            Check(Tower.Next(s).floor == 1, "塔は1階から"); r = Rewards.Apply(s, Tower.Next(s), false, b); Check(s.tower == 1 && Tower.Next(s).floor == 2 && r.gem == Tower.Floors[0].gem, "勝つと次の階へ"); s.tower = Tower.Top; Check(Tower.Next(s).floor == 31 && Tower.Floor(77).rooms[1].waves[0][0] == Tower.Floor(77).rooms[1].waves[0][0] && Enumerable.Range(31, 120).All(f => Tower.Floor(f).rooms.All(x => x.waves.All(w => w.All(id => Db.Enemy(id) != null)))), "30階の先も続き、同じ階は同じ敵"); int qn = s.quests.Count; Rewards.Apply(s, Tower.Next(s), false, b); Check(s.tower == 31 && s.quests.Count == qn, "塔の階は、セーブをふくらませない"); s.Repair(); Check(s.tower == 31, "読みこんでも階が残る");
            var win = Missions.All.First(m => m.id == "d_win"); int g = s.gems; Check(Missions.Claim(s, win) == 50 && s.gems == g + 50 && Missions.Claim(s, win) == 0, "ごほうびは1度だけ"); var lng = Missions.All.First(m => m.id == "heroes"); Check(Missions.Claim(s, lng) == 100 && Missions.Step(s, lng) == 1, "実績は次の段へ進む"); s.NewDay(6); Check(s.dayWin == 0 && s.boost == 0 && !Missions.Ready(s, win) && Missions.Step(s, win) == 0 && Missions.Step(s, lng) == 1, "日が変わると、毎日の分だけ元に戻る");
            var old = new SaveData { claimed = null }; old.heroes.Add(new HeroSave { id = "allen" }); old.Repair(); Check(Missions.ReadyCount(old) == 0, "前の版のセーブでも動く");
        }

        Console.WriteLine("[竜の追加スキル・属性の試練]");
        {
            Check(Db.Dragons.All(d => d.ally != null && d.ally.desc.Length <= 24 && d.ally.cost >= 6) && Db.Dragons.Select(d => d.ally.name).Distinct().Count() == Db.Dragons.Length, "竜の全員に、ちがう追加スキルがある。説明は1行に入る");
            Func<string, int, int> calls = (dragon, at) => { var p = Party(50, 20); foreach (var m in p) m.dragon = null; if (dragon != null) p[at].dragon = Db.Dragon(dragon); var b = new Battle(Db.Quest("w3a"), false, p, 3) { auto = true }; int n = 0; for (int i = 0; i < 60 * 60 && b.result == BattleResult.Playing; i++) { b.Step(new HeroInput()); n += b.events.Count(e => e.type == Ev.Ally); b.events.Clear(); } return n; };
            foreach (var d in Db.Dragons) Check(calls(d.id, 0) > 0, "リーダーにつけると力を貸す: " + d.name + "「" + d.ally.name + "」"); Check(calls("nidra", 1) == 0 && calls(null, 0) == 0, "リーダーでない人や、竜がいない時は出ない");
            var s0 = new SaveData(); Check(!Trials.Open(s0) && Trials.All.Select(q => q.enemyElement).Distinct().Count() == 5 && Trials.All.All(q => q.trait.shell < .2f && Db.Quests.All(x => x.id != q.id)), "試練は5つの属性。はじめは閉じている"); var tb = Run(Trials.All[0], false, Trained(new[] { "celes", "mirei", "kai", "coral" }, "melvie"), 1); tb.totalDowns = 0; tb.time = 110; var tr = Rewards.Apply(s0, Trials.All[0], false, tb); Check(tr.stars == 3 && Trials.Stars(s0) == 3 && tr.gem >= 500, "試練の★と報酬が記録される");
        }
        Console.WriteLine("[イベント召喚]");
        {
            var keep = Festival.All; var f = new FestivalDef { id = "test", name = "試験", from = 1000, heroes = new[] { "iris", "ordo", "kai" } }; Festival.All = new[] { f };
            var rng = new Random(3); var s = SaveData.NewGame(); s.gems = 1500; s.NewDay(999); Check(Festival.Draw(s, 10, rng) == null && s.gems == 1500, "始まる前は引けない"); s.NewDay(1014); Check(Festival.Draw(s, 10, rng) == null, "終わったら引けない"); s.NewDay(1013); Check(f.DaysLeft(s.day) == 1, "最後の日は、のこり1日");
            int n5 = 0, hit = 0, miss = 0, worst = 0, all = 0; for (int i = 0; i < 4000; i++) { s.gems = 1500; foreach (var x in Festival.Draw(s, 10, rng)) { all++; if (x.rarity != 5) continue; n5++; if (x.hero != null && (x.hero.id == "iris" || x.hero.id == "ordo")) { hit++; miss = 0; } else worst = Math.Max(worst, ++miss); } }
            Console.WriteLine("  ★5は " + (n5 * 100.0 / all).ToString("0.0") + "%、そのうち限定は " + (hit * 100.0 / n5).ToString("0") + "%"); Check(worst <= 1, "限定でない★5が、2回つづかない"); Check(hit * 1.0 / n5 > .62, "★5の3回に2回は限定");
            int two = 0; for (int k = 0; k < 200; k++) { var t = SaveData.NewGame(); t.NewDay(1000); t.fesSure = true; t.heroes.Add(new HeroSave { id = "iris" }); for (int g = 0; g < 400; g++) { t.gems = 150; var x = Festival.Draw(t, 1, rng)[0]; if (x.rarity == 5) { if (x.hero != null && x.hero.id == "ordo") two++; break; } } } Check(two == 200, "まだいない人が先に出る");
            Festival.All = keep; Check(keep.All(a => a.heroes.All(id => Db.Hero(id) != null && Db.Hero(id).fes == a.id) && keep.All(b => a == b || a.from + a.days <= b.from || b.from + b.days <= a.from)), "イベントの期間は重ならず、限定の仲間がそろっている");
            var u = SaveData.NewGame(); bool leak = false; for (int i = 0; i < 1000; i++) { u.gems = 1500; leak |= Summon.Draw(u, 10, rng).Any(x => x.hero != null && x.hero.fes != null); } Check(!leak, "限定の仲間は、ふつうの召喚に出ない");
        }

        Console.WriteLine("[イベント 福玉・お年玉・交換所]");
        {
            var f = Festival.All[0]; int d = f.from; Check(new DateTime(2024, 1, 1).AddDays(d) == new DateTime(2027, 1, 1), "元日に始まる"); Check(Festival.All.Zip(new[] { new DateTime(2027, 1, 1), new DateTime(2027, 1, 15), new DateTime(2027, 1, 29), new DateTime(2027, 2, 12) }, (x, y) => new DateTime(2024, 1, 1).AddDays(x.from) == y).All(x => x), "2週間ごとに始まる"); Check(Festival.All.All(x => x.Cast.Length == 3 && x.Pick(5).Length == 2 && x.Pick(4).Length == 1 && (x.dragon == null || Db.Dragon(x.dragon).fes == x.id) && x.shop[0].hero == x.heroes.Last() && x.quests.All(z => z.fes == x.id)), "どのイベントも、★5が2人（竜をふくむ）と★4が1人"); { var c = Festival.All.First(x => x.dragon != null); var t = SaveData.NewGame(); t.NewDay(c.from); var rg = new Random(5); int five = 0, my = 0; bool bad = false, was = false; for (int i = 0; i < 1500; i++) { t.gems = 1500; foreach (var x in Festival.Draw(t, 10, rg)) { if (x.rarity != 5) continue; five++; bool hit = x.dragon != null && x.dragon.id == c.dragon || x.hero != null && x.hero.id == c.heroes[0]; if (x.dragon != null && x.dragon.id == c.dragon) my++; bad |= was && !hit; was = !hit; } } Console.WriteLine("  限定の竜は★5の " + (my * 100.0 / five).ToString("0") + "%"); Check(!bad && my > five * .25 && t.DragonOf(c.dragon) != null, "限定の竜も、イベント召喚に出る"); var u = SaveData.NewGame(); bool leak = false; for (int i = 0; i < 1000; i++) { u.gems = 1500; leak |= Summon.Draw(u, 10, rg).Any(x => x.dragon != null && x.dragon.fes != null); } Check(!leak && Summon.Lineup(u, null).All(r => r.dragon == null || r.dragon.fes == null) && Summon.Lineup(u, c).Count(r => r.front) == 3 && Math.Abs(Summon.Lineup(u, c).Sum(r => r.chance) - 1) < .001f, "限定の竜は、ふつうの召喚に出ない。一覧の確率の合計は100%"); }
            { var n = Festival.All[1]; var t = SaveData.NewGame(); t.Quest("q1").clears = 1; t.NewDay(n.from - 1); t.tama = 30; t.bought.Add(6); t.fesLogin = 9; t.fesSure = true; t.presents.Clear(); t.NewDay(n.from); Check(t.fes == n.id && t.tama == 0 && t.bought.Count == 0 && t.fesLogin == 0 && !t.fesSure && t.presents.Any(z => z.icon == "coin" && z.n == 3000 && z.title.Contains("福玉")), "つぎのイベントへ切りかわり、前のあまりはコインになる"); t.presents.Clear(); Check(Festival.TakeGift(t) == 1500 && t.presents[0].title.StartsWith(n.gift), "初日の贈り物は、また1500"); t.tama = 200; Check(Festival.Buy(t, 0) && t.Hero("cocotte") != null, "雪灯りでココットが仲間になる"); var o = Festival.All[2]; t.tama = 10; t.NewDay(o.from); Check(t.fes == "oni27" && t.tama == 0 && Festival.Now(o.from + 13) == o && Festival.Now(o.from + 14) != o && Festival.Now(Festival.All.Last().from + 14) == null, "節分祭は1月29日から2月11日まで。最後のイベントのあとは何もない"); t.tama = 200; Check(Festival.Buy(t, 0) && t.Hero("komame") != null, "福豆でコマメが仲間になる"); } var s = SaveData.NewGame(); s.Join("mirei"); s.NewDay(d - 1); var b = Run(Db.Quests[0], false, Party(12, 6), 1); Rewards.Apply(s, Db.Quests[0], false, b); Check(!Festival.Open(s) && !Festival.GiftReady(s) && Festival.TakeGift(s) == 0, "前の日は閉じている");
            s.NewDay(d); Check(Festival.Open(s) && s.fes == f.id, "その日に開く"); s.presents.Clear(); int g0 = s.gems; Check(Festival.TakeGift(s) == 1500 && Festival.TakeGift(s) == 0 && Presents.OpenAll(s) == 1 && s.gems == g0 + 1500, "お年玉は1日1回。初日は1500"); s.NewDay(d + 3); Check(Festival.TakeGift(s) == 150, "つぎからは150");
            var q = f.quests[1]; for (int i = 0; i < 3; i++) Check(Rewards.Apply(s, q, false, b).tama == q.tama * 2, "2倍 " + (i + 1) + "回目"); var r4 = Rewards.Apply(s, q, false, b); Check(r4.tama == q.tama && !r4.boosted && s.tama == q.tama * 7, "4回目からはふつう"); int bs = s.boost; Check(bs == 0, "サブの2倍は減らない"); s.NewDay(d + 4); Check(Rewards.Apply(s, q, false, b).tama == q.tama * 2, "日が変わると、また2倍");
            s.tama = 199; Check(!Festival.Buy(s, 0) && s.tama == 199, "足りないと交換できない"); s.tama = 5000; Check(Festival.Buy(s, 0) && s.Hero("mei") != null && s.Hero("mei").awaken == 0 && s.tama == 4800, "福玉でメイが仲間になる"); int nb = 1; while (Festival.Buy(s, 0)) nb++; Check(nb == 6 && s.Hero("mei").awaken == 5 && s.tama == 3800, "6回まで。残りは覚醒"); int g1 = s.gems, sc = s.scales; Check(Festival.Buy(s, 1) && s.gems == g1 + 300 && Festival.Buy(s, 2) && s.scales == sc + 10, "石と素材に交換"); s.Repair(); Check(s.bought[0] == 6 && s.Hero("mei") != null, "読みこんでも残る");
            s.presents.Clear(); int left = s.tama; s.NewDay(f.from + f.days); Check(Festival.Now(s.day) != f && s.tama == 0 && s.presents.Count == 1 && s.presents[0].icon == "coin" && s.presents[0].n == left * 100 && !Festival.Buy(s, 1), "終わると、あまりはコインで届く"); s.NewDay(f.from + f.days + 1); Check(s.presents.Count == 1, "届くのは1回だけ"); var old = new SaveData { bought = null, fes = null }; old.Repair(); old.NewDay(d); Check(old.fes == f.id && old.bought.Count == 0, "前の版のセーブでも動く");
            var n0 = SaveData.NewGame(); Check(f.quests.Length == 5 && Festival.TierOpen(n0, f, 2) && !Festival.TierOpen(n0, f, 3), "超級は、上級をクリアしてから"); n0.Quest(f.quests[2].id).clears = 1; Check(Festival.TierOpen(n0, f, 3) && !Festival.TierOpen(n0, f, 4), "絶級は、超級をクリアしてから");
            Func<QuestDef, int, PartyMember[]> pt = (x, i) => { var p = i == 0 ? Party(x.recommended, 2).Take(3).ToArray() : Party(x.recommended, Math.Clamp(x.recommended * 2 / 5 + 1, 1, 20)); var gear = new Gear(i < 3 ? new CharmSave[0] : Enumerable.Range(0, 3).Select(k => new CharmSave { slot = k, rarity = i == 3 ? 4 : 5, plus = i == 3 ? 3 : 8, land = 2, kind = k == 2 ? new[] { 1, 6 } : new[] { 0, 1 }, value = i == 3 ? new[] { k == 2 ? 13 : 10, 4 } : new[] { k == 2 ? 20 : 16, 6 } })); foreach (var m in p) { m.awaken = m.dragonAwaken = i < 2 ? 0 : i < 4 ? 3 : 5; m.gear = gear; } return p; };
            Func<QuestDef, int, double> fight = (x, i) => { var rs = new Battle[24]; Parallel.For(0, 24, k => rs[k] = Run(x, false, pt(x, i), k + 1)); double win = rs.Count(z => z.result == BattleResult.Victory) / 24.0; Console.WriteLine(string.Format("  {0} 隊{1} 勝{2:0}% {3:0}秒 倒れた{4:0.0}", x.name, i + 1, win * 100, rs.Average(z => z.time), rs.Average(z => z.totalDowns))); return win; };
            foreach (var ev in Festival.All) { Console.WriteLine("  " + ev.name); var kinds = ev.quests.Select((x, i) => fight(x, i)).ToArray(); Check(fight(ev.quests[3], 2) < kinds[2] - .2 && fight(ev.quests[4], 3) < .3, ev.name + ": 超級と絶級は、育てた隊でないと勝てない"); Check(kinds[3] >= .5 && kinds[4] >= .3 && kinds[4] <= .9, ev.name + ": 育てれば勝てるが、絶級はいつも勝てるわけではない"); Check(kinds.Take(3).All(w => w >= .7), ev.name + ": 推奨レベルなら勝てる"); }
        }

        Console.WriteLine("[武器の召喚]");
        {
            Check(Relics.All.Length == 6 && Enumerable.Range(0, 6).All(i => Relics.All[i].no == i + 1) && Relics.All.Select(d => d.type).Distinct().Count() == 6 && Relics.All.All(d => Db.Heroes.Any(h => h.weapon == d.type)), "武器6種に1本ずつ、使える仲間がいる");
            var rng = new Random(5); var s = SaveData.NewGame(); s.Join("mirei"); s.Join("celes"); s.gems = 100; Check(WeaponSummon.Draw(s, 1, rng) == null && s.gems == 100, "石が足りなければ引けない");
            int n5 = 0, n4 = 0, all = 0, dry = 0, longest = 0; for (int i = 0; i < 3000; i++) { s.gems = 1500; s.charms.RemoveAll(c => c.relic == 0); int pity = s.pity; var r = WeaponSummon.Draw(s, 10, rng); if (r.Count != 10 || r.All(x => x.Rarity == 3) || s.gems != 0 || s.pity != pity) dry = 9999; foreach (var x in r) { all++; if (x.Rarity == 5) { n5++; longest = Math.Max(longest, dry + 1); dry = 0; if (x.relic == null) longest = 9999; } else { dry++; if (x.Rarity == 4) n4++; } } }
            Console.WriteLine("  ★5は " + (n5 * 100.0 / all).ToString("0.0") + "%（必ず出る回をふくむ）、★4は " + (n4 * 100.0 / all).ToString("0.0") + "%、いちばん長くて " + longest + "回"); Check(longest <= WeaponSummon.Sure && n5 * 100.0 / all > 5 && n5 * 100.0 / all < 7, "40回までに必ず★5が出る。仲間の召喚の回数は動かない");
            Check(s.charms.Count(c => c.relic > 0) == 6 && s.charms.Where(c => c.relic > 0).All(c => c.rank == Relics.MaxRank), "同じ物は1本にまとまり、重なりは+4まで"); int coins = s.coins; for (int i = 0; i < 40; i++) { s.gems = 150; WeaponSummon.Draw(s, 1, rng); } Check(s.coins > coins, "重なりが最大なら、コインに変わる");
            int seen = 0; for (int k = 0; k < 40; k++) { var f = SaveData.NewGame(); for (int i = 1; i <= 5; i++) f.charms.Add(Relics.Make(f, Relics.Of(i))); f.gems = 150; f.forgePity = WeaponSummon.Sure - 1; var r = WeaponSummon.Draw(f, 1, rng)[0]; if (r.relic != null && r.relic.no == 6 && r.isNew && f.forgePity == 0) seen++; } Check(seen == 40, "必ず出る回は、持っていない物が先");
            var t = SaveData.NewGame(); t.Join("mirei"); t.Join("celes"); var al = t.Hero("allen"); var ce = t.Hero("celes"); var mi = t.Hero("mirei"); var sw = Relics.Make(t, Relics.Of(1)); t.charms.Add(sw); var plain = Charms.Make(t, 5, rng, 1, 2); t.charms.Add(plain); Charms.Equip(t, mi, sw); Check(mi.arms == 0, "ちがう武器の人はつけられない"); Charms.Equip(t, al, sw); Charms.Equip(t, mi, plain); Charms.Equip(t, al, plain); Check(al.arms == plain.uid && mi.arms == 0, "入れかえで、合わない人に竜装が行かない");
            Charms.Equip(t, ce, sw); Check(ce.arms == sw.uid && t.Member("celes").gear.relic == 1 && Charms.Sell(t, new[] { sw }) == 0 && t.charms.Contains(sw), "剣の人どうしは持ちかえられる。竜装は売れない"); t.Repair(); Check(ce.arms == sw.uid && t.charms.Count == 2, "読みこんでも残る"); mi.arms = sw.uid; ce.arms = 0; sw.rank = 9; t.Repair(); Check(mi.arms == 0 && !t.charms.Contains(sw), "おかしなデータは外れる");
            // 専用の技の効き目。同じ数字の、技なしの武具とくらべる
            Func<string, bool, int, int, PartyMember[]> team = (id, relic, rank, plus) => { var d = Db.Hero(id); var r = Relics.All.First(x => x.type == d.weapon); var c = new CharmSave { slot = 1, rarity = 5, plus = plus, rank = rank, relic = relic ? r.no : 0, land = relic ? 0 : 2, kind = relic ? r.kind : new[] { 0, 2, 3 }, value = relic ? r.value : new[] { 20, 12, 6 } }; var p = new[] { P(id, 50, 20), P(id == "allen" ? "celes" : "allen", 50, 20), P(id == "mirei" ? "nox" : "mirei", 50, 20), P(id == "gald" ? "valerie" : "gald", 50, 20) }; foreach (var m in p) m.awaken = 3; p[0].gear = new Gear(new[] { c }); return p; };
            var ids = new[] { "allen", "gald", "shion", "luxia", "igna", "mirei" }; var o = new string[6]; var gain = new double[6]; Parallel.For(0, 6, i => { Func<bool, int, double[]> go = (relic, rank) => { var rs = Enumerable.Range(1, 40).Select(k => Run(Tower.Floor(28 + k % 10), false, team(ids[i], relic, rank, 5), k)).ToArray(); return new[] { rs.Average(b => b.time), rs.Average(b => b.heroes[0].damageDealt / b.time), rs.Average(b => b.heroes.Sum(h => h.damageDealt) / b.time), rs.Count(b => b.result == BattleResult.Victory) / 40.0 }; }; var a0 = go(false, 0); var a1 = go(true, 0); var a2 = go(true, 4); gain[i] = a1[2] / a0[2]; o[i] = string.Format("  {0,-7} ふつう★5 {1:0}秒 勝{2:0%} → 竜装 {3:0}秒 勝{4:0%}（本人の火力 {5:0.00}倍、隊 {6:0.00}倍）→ 重なり最大 {7:0}秒 勝{8:0%}（{9:0.00}倍、隊 {10:0.00}倍）", ids[i], a0[0], a0[3], a1[0], a1[3], a1[1] / a0[1], a1[2] / a0[2], a2[0], a2[3], a2[1] / a0[1], a2[2] / a0[2]); });
            foreach (var x in o) Console.WriteLine(x); Check(gain.All(g => g > .97 && g < 1.35), "竜装は、よい武具より少し強いくらい");
        }

        Console.WriteLine("[リーダースキル・★5の優遇]");
        {
            Check(Db.Heroes.All(h => Leaders.Of(h) != null && Leaders.Of(h).Fits(h)) && Db.Heroes.Select(h => Leaders.Of(h).name).Distinct().Count() == Db.Heroes.Length, "全員にちがう名前のリーダースキルがあり、本人にも効く"); foreach (var h in Db.Heroes) Console.WriteLine("  ★" + h.rarity + " " + h.name + "　" + Leaders.Of(h).name + "　" + Leaders.Of(h).Text);
            Check(Db.Heroes.Where(h => h.rarity == 5).All(h => Leaders.Of(h).kind.Length == 2) && Db.Heroes.Where(h => h.rarity < 5).All(h => Leaders.Of(h).kind.Length == 1) && Db.Heroes.Max(h => Leaders.Of(h).Text.Length) <= 29, "★5だけ効果が2つ。説明は1行に入る");
            Func<string, string, Battle> two = (x, y) => new Battle(Db.Quests[0], false, new[] { P(x, 10, 1), P(y, 10, 1) }, 1); float w = Growth.Stats(P("cocotte", 10, 1)).atk; var on = two("valerie", "cocotte"); Check(Math.Abs(on.heroes[1].atk - w * 1.3f) <= 1 && Math.Abs(two("cocotte", "valerie").heroes[0].atk - w) <= 1, "先頭のときだけ効く"); Check(two("valerie", "mirei").heroes[1].atk == Growth.Stats(P("mirei", 10, 1)).atk, "ちがう属性の味方には効かない"); on.SwitchLeader(1); Check(on.lead.name == "赤獅子の軍旗" && two("luxia", "allen").heroes[1].Extra(CharmKind.Defense) > .099f, "操作を替えても続き、装備の効果と合わさる");
            var s = SaveData.NewGame(); s.Join("mirei"); int one = s.PartyPower(); s.Join("valerie"); s.party = new List<string> { "valerie", "allen" }; Check(s.PartyPower() > Growth.Power(s.Member("valerie")) + Growth.Power(s.Member("allen")), "戦力にも入る");
            double a4 = Db.Heroes.Where(h => h.rarity == 4).Average(h => h.atk), a5 = Db.Heroes.Where(h => h.rarity == 5).Average(h => h.atk); Check(a5 / a4 > 1.3 && a5 / a4 < 1.45, "★5の攻撃は★4の " + (a5 / a4).ToString("0.00") + "倍"); Check(Db.Heroes.Where(h => h.rarity == 5).Min(h => h.atk) > Db.Heroes.Where(h => h.rarity < 5).Max(h => h.atk) * 1.2f, "どの★5も、★4より攻撃が高い");
            // ★5だけの隊で、イベントの上の2つの段（ふつうの隊と同じ育て方）
            foreach (var ev in Festival.All) for (int i = 3; i < 5; i++) { var g5 = new Gear(Enumerable.Range(0, 3).Select(k => new CharmSave { slot = k, rarity = i == 3 ? 4 : 5, plus = i == 3 ? 3 : 8, land = 2, kind = k == 2 ? new[] { 1, 6 } : new[] { 0, 1 }, value = i == 3 ? new[] { k == 2 ? 13 : 10, 4 } : new[] { k == 2 ? 20 : 16, 6 } })); foreach (int aw in new[] { 0, i == 3 ? 3 : 5 }) { var rs = new Battle[24]; Parallel.For(0, 24, k => { var p = new[] { P("celes", 50, 20, "melvie"), P("valerie", 50, 20), P("luxia", 50, 20, "solaris"), P("ordo", 50, 20) }; foreach (var m in p) { m.awaken = m.dragonAwaken = aw; m.gear = g5; } rs[k] = Run(ev.quests[i], false, p, k + 1); }); Console.WriteLine("  ★5の隊 " + ev.name + " " + ev.quests[i].name + " 覚醒" + aw + " 勝" + (rs.Count(z => z.result == BattleResult.Victory) / .24).ToString("0") + "% " + rs.Average(z => z.time).ToString("0") + "秒"); } }
        }

        Console.WriteLine("[仲間の強さ]");
        {
            // 同じ育て方で隊に1人ずつ入れ、塔の28〜37階をくらべる
            var hs = Db.Heroes; var o = new double[hs.Length][]; Parallel.For(0, hs.Length, i => { var rs = Enumerable.Range(1, 40).Select(k => { var id = hs[i].id; var p = new[] { P(id, 50, 20), P(id == "allen" ? "celes" : "allen", 50, 20), P(id == "mirei" ? "luxia" : "mirei", 50, 20), P(id == "gald" ? "valerie" : "gald", 50, 20) }; foreach (var m in p) m.awaken = 3; return Run(Tower.Floor(28 + k % 10), false, p, k); }).ToArray(); o[i] = new[] { rs.Average(b => b.time), rs.Count(b => b.result == BattleResult.Victory) / 40.0, rs.Average(b => b.heroes[0].damageDealt / b.time), rs.Average(b => b.heroes.Sum(h => h.damageDealt) / b.time) }; });
            for (int i = 0; i < hs.Length; i++) Console.WriteLine("  {0,-8} ★{1} {2:0}秒 勝{3:0%} 本人の火力 {4:0} 隊の火力 {5:0}", hs[i].id, hs[i].rarity, o[i][0], o[i][1], o[i][2], o[i][3]);
            foreach (int r in new[] { 4, 5 }) { var ix = Enumerable.Range(0, hs.Length).Where(i => hs[i].rarity == r).ToArray(); double mid = ix.Average(i => o[i][3]); Check(ix.All(i => o[i][3] > mid * .75 && o[i][3] < mid * 1.3), "★" + r + "どうしで、隊の火力が大きくは変わらない"); }
        }

        Console.WriteLine("[親密度・護符・ログイン]");
        {
            Check(Db.Heroes.All(h => Stories.Of(h.id).Length == 3 && Stories.Of(h.id).All(t => t.lines.All(l => Db.Heroes.Any(x => x.id == l.who) || Db.Dragon(l.who) != null))), "全員に3話あり、話し手がいる");
            var s = SaveData.NewGame(); s.Join("mirei"); var b = Run(Db.Quests[0], false, Party(12, 6), 1); var rng = new Random(3); Rewards.Apply(s, Db.Quests[0], false, b, rng); Check(s.Hero("allen").bond == 15 && s.Hero("mirei").bond == 10 && s.charms.Count == 0, "勝つと親密度が上がる。護符は2章から"); var r = Rewards.Apply(s, Db.Quests[0], false, b, rng); var a = s.Hero("allen"); Check(r.bondUps.Count == 1 && Bond.Fresh(a) && !Bond.CanRead(a, 1), "親密度2で1話が開く"); int g = s.gems; Check(Bond.Read(s, a, 0) == 50 && Bond.Read(s, a, 0) == 0 && s.gems == g + 50 && !Bond.Fresh(a), "読むと1度だけ石をもらう"); a.bond = 9999; Check(Bond.Level(a.bond) == 6 && Bond.Ratio(a.bond) == 1, "親密度は6で止まる");
            s.Quest("q2").stars = 1; int[] n = new int[6]; for (int i = 0; i < 4000; i++) { var c = Charms.Drop(s, Side.All[0].tiers[3], false, rng); if (c == null) n[0]++; else { n[c.rarity]++; if (c.kind.Length != c.rarity - 2 || c.kind.Distinct().Count() != c.kind.Length || Charms.Quality(c) < 0 || Charms.Quality(c) > 1) n[1]++; } } Check(Math.Abs(n[0] / 4000.0 - .35) < .03 && Math.Abs(n[5] / 2600.0 - .16) < .03 && n[1] == 0, "装備は65%で落ち、★5は約16%");
            var x1 = Charms.Make(s, 5, rng); x1.kind = new[] { 0, 1, 2 }; x1.value = new[] { 20, 10, 10 }; s.charms.Add(x1); var x2 = Charms.Make(s, 3, rng); s.charms.Add(x2); float k0 = Growth.Stats(s.Member("allen")).atk; Charms.Equip(s, a, x1); Check(Growth.Stats(s.Member("allen")).atk > k0 * 1.15f, "護符で攻撃が上がる"); Charms.Equip(s, s.Hero("mirei"), x1); Check(a.charm == 0 && s.Hero("mirei").charm == x1.uid, "1つを1人だけがつける"); int cn = s.coins; Check(Charms.Sell(s, s.charms.ToList()) == 300 && s.charms.Count == 1 && s.coins == cn + 300, "つけている護符は売れない");
            {
                var t = SaveData.NewGame(); t.coins = 1000000; t.Quest("q2").stars = 1; var al = t.Hero("allen"); var w = Charms.Make(t, 5, rng, 1, 2); w.kind = new[] { 0, 1, 2 }; w.value = new[] { 20, 10, 10 }; var m = Charms.Make(t, 4, rng, 2, 2); m.kind = new[] { 1, 0 }; m.value = new[] { 10, 5 }; t.charms.Add(w); t.charms.Add(m);
                Check(Charms.Best(t, al) && al.arms == w.uid && al.mail == m.uid && al.charm == 0 && !Charms.Best(t, al), "おすすめ装備で、武具と防具がつく"); var g3 = Charms.GearOf(t, al); Check(g3.land == 2 && g3.same == 2 && Math.Abs(g3.Sum(CharmKind.Attack) - .31f) < .001f, "同じ地方を2つそろえると効果がつく");
                while (Charms.PlusUp(t, w)) { } Check(w.plus == 10 && Charms.Value(w, 0) == 40 && t.coins == 1000000 - 400 * 3 * 55, "強化は+10まで。効果は2倍になる"); t.Repair(); Check(al.arms == w.uid && t.charms.Count == 2, "読みこんでも装備が残る"); al.charm = w.uid; t.Repair(); Check(al.charm == 0, "場所ちがいの装備は外れる");
                {
                    var u = SaveData.NewGame(); u.Join("mirei"); for (int i = 0; i < 40; i++) u.charms.Add(Charms.Make(u, 3 + i % 3, rng, 1 + i % 2, 1 + i % 6)); u.charms[3].plus = 6; u.charms[8].plus = 2; Func<int, List<CharmSave>> by = k => Charms.Sort(u.charms, k);
                    Check(Enumerable.Range(0, Charms.SortName.Length).All(k => by(k).Count == 40 && by(k).Distinct().Count() == 40), "並べかえても装備は減らない"); Check(by(1).Zip(by(1).Skip(1), (p, q) => Charms.Power(p) >= Charms.Power(q)).All(v => v) && by(2).Zip(by(2).Skip(1), (p, q) => p.rarity >= q.rarity).All(v => v) && by(3)[0].plus == 6 && by(3)[1].plus == 2 && by(4)[0].uid == u.charms.Max(c => c.uid), "強い順・レア度・強化・新しい順に並ぶ");
                    u.charms[0].keep = true; Charms.Sell(u, u.charms.ToList()); Check(u.charms.Count == 1 && u.charms[0].keep, "保護した装備は売れない");
                    u.Hero("mirei").level = 9; u.Hero("mirei").bond = 50; Check(Enumerable.Range(0, Growth.SortName.Length).All(k => Growth.Sort(u, k).Count == 2) && Growth.Sort(u, 1)[0].id == "mirei" && Growth.Sort(u, 2)[0].id == "mirei" && Growth.Sort(u, 4)[0].id == "mirei" && Growth.Sort(u, 5)[0].id == "mirei", "仲間を並べかえる");
                    var h1 = u.Hero("allen"); u.mana = 5000; u.coins = 9000; int nl = Growth.LevelsNow(u, h1), nw = Growth.WeaponsNow(u, h1), dl = 0, dw = 0; while (Growth.LevelUp(u, h1)) dl++; while (Growth.WeaponUp(u, h1)) dw++; Check(nl == dl && nw == dw && nl > 1 && nw > 1 && Growth.LevelsNow(u, h1) == 0, "まとめて上げられる段の数が合う"); u.mana = u.coins = 99999999; Check(Growth.LevelsNow(u, h1) == Growth.MaxLevel - h1.level && Growth.WeaponsNow(u, h1) == Growth.MaxWeapon - h1.weaponLevel, "上限より上には数えない");
                }
                t.NewDay(700); var hq = Hunt.Make(Hunt.Week(700), 1); var r1 = Rewards.Apply(t, hq, false, b, rng); var r2 = Rewards.Apply(t, hq, false, b, rng); Check(r1.gem == hq.gem && r2.gem == 0 && r1.charm != null && r2.charm != null && Hunt.Done(t, 1) && !Hunt.Done(t, 2), "強敵の石は週に1度、装備は毎回"); t.NewDay(706); Check(Hunt.Done(t, 1), "日曜までは同じ週"); t.NewDay(707); Check(!Hunt.Done(t, 1), "月曜に入れかわる");
                Check(new DateTime(2024, 1, 1).DayOfWeek == DayOfWeek.Monday, "数えはじめは月曜"); var old2 = SaveData.NewGame(); old2.Quest("q3").stars = 1; Check(old2.Unlocked(Array.FindIndex(Db.Quests, q => q.id == "q2e"), false) && old2.Unlocked(Array.FindIndex(Db.Quests, q => q.id == "q3b"), false) && !old2.Unlocked(Array.FindIndex(Db.Quests, q => q.id == "q3c"), false), "前の版で進んだ所までは、足した話も開いている"); Check(Db.Quests.Count(q => q.part < 6) == 30 && Db.Quests[29].id == "q6" && Db.Quests.Length == 30 + 5 * Episodes.SeaChapters && Db.Quests.Select((q, i) => q.part * 5 + q.episode).SequenceEqual(Enumerable.Range(1, Db.Quests.Length)), "第1部は全30話で、竜王が最後。第2部は5話ずつ");
            }
            while (s.charms.Count < Charms.Max) s.charms.Add(Charms.Make(s, 3, rng)); do r = Rewards.Apply(s, Side.All[0].tiers[0], false, b, rng); while (r.charm == null); Check(s.charms.Count == Charms.Max && r.charmSold > 0, "いっぱいなら、コインに変わる"); s.Repair(); Check(s.charms.Count == Charms.Max && s.Hero("mirei").charm == x1.uid, "読みこんでも護符が残る");
            s.NewDay(10); Check(Login.Ready(s) && Login.Index(s) == 0, "その日の初めに受けとれる"); int g0 = s.gems; Login.Take(s); Check(!Login.Ready(s) && Login.Take(s) == null && s.gems == g0 && s.presents.Count == 1, "1日1回、プレゼント箱へ届く"); Presents.News(s); Presents.News(s); Check(s.presents.Count == 5, "全員へのおくりものは1回だけ"); Check(Presents.OpenAll(s) == 5 && s.gems == g0 + 3900 && s.presents.Count == 0, "まとめて受けとれる"); s.NewDay(14); Check(Login.Ready(s) && Login.Index(s) == 1, "休んでも続きから"); for (int i = 0; i < 6; i++) { Login.Take(s); s.NewDay(20 + i); } Check(Login.Index(s) == 0, "7日で1周する");
        }

        // はじめから順に1回ずつ遊び、もらったマナとコインを均等に使うと、推奨レベルに追いつくか
        Console.WriteLine("[歩み]  1話ずつ順に遊んだときのレベル");
        {
            var s = SaveData.NewGame(); var line = ""; int low = 0;
            foreach (var q in Db.Quests)
            {
                s.Join(q.joinBefore); while (true) { var h = s.party.Select(s.Hero).OrderBy(x => x.level).First(); if (!Growth.LevelUp(s, h)) break; } while (true) { var h = s.party.Select(s.Hero).OrderBy(x => x.weaponLevel).First(); if (!Growth.WeaponUp(s, h)) break; }
                double lv = s.party.Average(x => s.Hero(x).level); line += q.id + ":" + lv.ToString("0") + "/" + q.recommended + " "; if (lv < q.recommended - 4) low++; var b = Run(q, false, s.PartyMembers().ToArray(), 7); int tries = 1; while (b.result != BattleResult.Victory && tries < 6) b = Run(q, false, s.PartyMembers().ToArray(), 7 + tries++); if (tries > 1) line += "(" + tries + "回目) "; Rewards.Apply(s, q, false, b);
            }
            Console.WriteLine("  " + line); Check(low == 0, "足ぶみせずに、推奨レベルの近くで進める");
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
        {
            var s = SaveData.NewGame(); s.Quest("q2").stars = 1; foreach (var id in new[] { "mirei", "fio", "gald", "luxia", "nox", "igna" }) s.Join(id); foreach (var h in s.heroes) h.level = 50; long t0 = 1000000; var who = new List<string> { "luxia", "nox", "igna" }; var rng = new Random(5);
            Check(s.party.Count == 4 && Trips.Free(s, 0).Count == 3 && Trips.Free(s, 0)[0].id == "igna", "探索に行けるのは、編成していない仲間"); Check(!Trips.Go(s, 0, 2, new List<string> { "allen" }, t0) && !Trips.Go(s, 0, 2, new List<string>(), t0), "編成中の人や、だれもいない隊は出られない");
            int ex = Trips.Expect(s, 0, 2, who); Check(Trips.Go(s, 0, 2, who, t0) && !Trips.Go(s, 0, 0, who, t0) && Trips.Free(s, 1).Count == 0 && Trips.Away(s, "nox"), "同じ人は、2つの隊に入れない"); var trip = s.trips[0]; Check(Trips.Take(s, trip, t0 + 8 * 3600 - 1, rng) == null && Trips.Left(trip, t0) == 8 * 3600 && Trips.Left(trip, t0 - 999999) == 8 * 3600 && Trips.BackCount(s, t0 + 8 * 3600) == 1, "8時間たつまで帰らない"); s.Repair(); Check(s.trips.Count == 1, "読みこんでも探索隊が残る");
            int c0 = s.coins; var tr = Trips.Take(s, trip, t0 + 8 * 3600, rng); Check(tr != null && s.coins == c0 + tr.n && (tr.n == ex || tr.great && tr.n == (int)(ex * 1.5f)) && s.trips.Count == 0 && s.Hero("nox").bond == 15 && s.tripCount == 1 && Trips.Take(s, trip, t0 + 99999, rng) == null, "帰ると1度だけ受けとる"); Console.WriteLine("  探索8時間（Lv50の3人） " + string.Join(" ", Enumerable.Range(0, 5).Select(i => Trips.Places[i].text + Trips.Expect(s, i, 2, who)))); Check(Trips.Expect(s, 0, 0, who) * 8 > Trips.Expect(s, 0, 2, who), "短い探索のほうが、1時間あたりは多い");
            Trips.Go(s, 4, 2, who, t0); var g4 = Trips.Take(s, s.trips[0], t0 + 99999, rng); Check(g4.charm != null && s.charms.Contains(g4.charm) && Album.Has(s, Album.Key(g4.charm)), "丘では装備も見つかり、図鑑に載る"); Charms.Sell(s, s.charms.ToList()); Check(s.charms.Count == 0 && Album.GearCount(s) == 1, "売っても図鑑には残る");
            Check(Album.Gear.Distinct().Count() == 55 && Enumerable.Range(0, 300).All(i => Album.Gear.Contains(Album.Key(Charms.Make(s, 3 + i % 3, rng, i % 3, 1 + i % 6)))), "どの装備も図鑑に場所がある"); s.seen.Clear(); s.Quest("q1").clears = 1; s.Repair(); Check(Album.FoeCount(s) > 0 && Album.Has(s, "e_slime"), "前の版のセーブも、たおした敵が図鑑に載る");
            var rb = Run(Rush.All[0], false, Party(50, 20), 2); var r1 = Rewards.Apply(s, Rush.All[0], false, rb, rng); Check(rb.result == BattleResult.Victory && r1.newBest && s.Quest("rush1").best == rb.time && r1.gem > 300 && r1.charm != null, "連戦の初回ごほうびと自己ベスト"); rb.time += 5; var r2 = Rewards.Apply(s, Rush.All[0], false, rb, rng); Check(!r2.newBest && s.Quest("rush1").best == rb.time - 5 && s.rushWins == 2, "おそいときは、自己ベストが変わらない"); Check(Missions.All.Select(m => m.id).Distinct().Count() == Missions.All.Length, "ミッションの名前が重ならない");
        }
        Console.WriteLine("[難易度]  週替わりの強敵（段・ボスごと、そだてた隊で12戦ずつ） と 終わりのない塔");
        {
            Func<int, int, PartyMember[]> strong = (rank, plus) => { var g = new Gear(rank == 1 ? new CharmSave[0] : Enumerable.Range(0, 3).Select(k => new CharmSave { slot = k, rarity = rank == 2 ? 4 : 5, plus = plus, land = 2, kind = k == 2 ? new[] { 1, 6 } : new[] { 0, 1 }, value = rank == 2 ? new[] { k == 2 ? 13 : 10, 4 } : new[] { k == 2 ? 20 : 16, 6 } })); var p = Party(rank == 1 ? 28 : 50, rank == 1 ? 12 : 20); foreach (var m in p) { m.awaken = m.dragonAwaken = rank == 1 ? 0 : rank == 2 ? 3 : 5; m.gear = g; } return p; };
            Console.WriteLine("  覚醒だけの隊 " + Party(50, 20).Select(m => { m.awaken = m.dragonAwaken = 5; return Growth.Power(m); }).Sum()); Console.WriteLine("  隊の戦力 " + string.Join(" / ", new[] { 1, 2, 3 }.Select(k => strong(k, k == 3 ? 8 : 3).Sum(m => Growth.Power(m)).ToString())));
            var rows = new string[11]; var bad = 0; Parallel.For(0, 11, w => { rows[w] = "  "; for (int rank = 1; rank <= 3; rank++) { var q = Hunt.Make(w, rank); var rs = Enumerable.Range(1, 12).Select(i => Run(q, false, strong(rank, rank == 3 ? 8 : 3), i)).ToArray(); double win = rs.Count(b => b.result == BattleResult.Victory) / 12.0; if (win < .3) System.Threading.Interlocked.Increment(ref bad); rows[w] += string.Format("{0}{1} {2,3:0}% {3,3:0}秒 {4:0.0} | ", q.rooms[0].waves[0][0], rank == 1 ? "(" + q.trait.name + ")" : "", win * 100, rs.Average(b => b.time), rs.Average(b => b.totalDowns)); } });
            {
                var rr = new string[3]; var rw = new double[3]; Parallel.For(0, 3, k => { var q = Rush.All[k]; rr[k] = "  連戦" + q.name; foreach (int plus in new[] { 3, 8 }) { var rs = Enumerable.Range(1, 16).Select(i => Run(q, false, strong(k + 1, plus), i)).ToArray(); double w = rs.Count(b => b.result == BattleResult.Victory) / 16.0; if (plus == (k == 2 ? 8 : 3)) rw[k] = w; rr[k] += string.Format("  +{0}: {1:0}% {2:0}秒(早い{3:0}) 倒れ{4:0.0} 時間内{5}", plus, w * 100, rs.Average(b => b.time), rs.Min(b => b.time), rs.Average(b => b.totalDowns), rs.Count(b => b.time <= q.Fast && b.result == BattleResult.Victory)); } }); foreach (var t in rr) Console.WriteLine(t); Check(rw.All(w => w >= .5), "ボス連戦は、そだてた隊なら勝てる");
            }
            foreach (var t in rows) Console.WriteLine(t); Check(bad == 0, "強敵は、そだてた隊なら勝てる");
            Func<PartyMember[]> plain = () => Party(50, 20), woke = () => { var p = Party(50, 20); foreach (var m in p) m.awaken = m.dragonAwaken = 5; return p; };
            foreach (var pt in new[] { plain, woke, () => strong(2, 3), () => strong(3, 8) })
            {
                int pw = pt().Sum(m => Growth.Power(m)); var fl = Enumerable.Range(0, 18).Select(i => 31 + i * 4 + (i % 2)).ToArray(); var outp = new string[fl.Length]; Parallel.For(0, fl.Length, i => { var rs = Enumerable.Range(1, 12).Select(k => Run(Tower.Floor(fl[i]), false, pt(), k)).ToArray(); outp[i] = fl[i] + ":" + (rs.Count(b => b.result == BattleResult.Victory) * 100 / 12) + "%" + rs.Average(b => b.time).ToString("0") + "s"; }); Console.WriteLine("  塔 戦力" + pw + "（目安が並ぶ階 " + Enumerable.Range(31, 300).First(f => Tower.Power(f) >= pw) + "） " + string.Join(" ", outp));
            }
        }
        TrialRates();
        Func<QuestDef, PartyMember[]> party = q => { int lv = q.recommended, up = q.floor == 0 ? 0 : Math.Clamp((lv - 25) / 5, 0, 5); var p = Party(lv, Math.Clamp(lv * 2 / 5 + 1, 1, 20)); foreach (var m in p) m.awaken = m.dragonAwaken = up; return p; };
        Console.WriteLine("[難易度]  サブクエストと塔・推奨レベルで60戦ずつ（クリア率 / 平均時間 / ダウン）");
        var extra = Side.All.SelectMany(d => d.tiers).Concat(Tower.Floors).ToArray(); var lines = new string[extra.Length]; var rates = new double[extra.Length];
        Parallel.For(0, extra.Length, k => { var q = extra[k]; var rs = Enumerable.Range(1, 60).Select(i => Run(q, false, party(q), i)).ToArray(); rates[k] = rs.Count(b => b.result == BattleResult.Victory) / 60.0; lines[k] = string.Format("  {0,-7} Lv{1,2} {2,4:0}% {3,4:0}秒 {4:0.0}", q.id, q.recommended, rates[k] * 100, rs.Average(b => b.time), rs.Average(b => b.totalDowns)); });
        for (int k = 0; k < extra.Length; k++) { Console.WriteLine(lines[k]); if (rates[k] < .6) { failed++; Console.WriteLine("  NG  推奨レベルでのクリア率が低い"); } }
        Console.WriteLine(failed == 0 ? "すべて合格" : failed + "件の失敗"); return failed == 0 ? 0 : 1;
    }
}
