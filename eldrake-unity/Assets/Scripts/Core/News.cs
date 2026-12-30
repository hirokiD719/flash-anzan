using System;
using System.Collections.Generic;
using System.Linq;

namespace Eldrake.Core
{
    /// <summary>お知らせ1つ。cast があればホームのバナーに出る。go は押したときの行き先（Screens.NewsGo）。</summary>
    public class NewsItem
    {
        /// <summary>tag=分類、sub=バナーの1行、text=一覧の本文、art=背景の絵（chap は画面の部品）、mid=絵の見せたい高さ（上から0〜1）。</summary>
        public string tag, title, sub, text, art = "home", go; public float mid = .36f; public string[] cast; public int day; public Func<SaveData, bool> show;
    }

    /// <summary>ホームのバナーとお知らせの一覧。イベントの分は Festival.All から自動で作る。新しいお知らせは Fixed のいちばん上に足す。</summary>
    public static class News
    {
        /// <summary>日付（2024年1月1日からの日数）。</summary>
        public static int Day(int y, int m, int d) { return (new DateTime(y, m, d) - new DateTime(2024, 1, 1)).Days; }
        public static string Date(int day) { var d = new DateTime(2024, 1, 1).AddDays(day); return d.Month + "月" + d.Day + "日"; }
        static string Name(string id) { var d = Db.Dragon(id); return d != null ? d.name : Db.Hero(id).name; }
        static string Names(IEnumerable<string> ids) { return string.Join("・", ids.Select(Name).ToArray()); }

        static readonly NewsItem[] Fixed =
        {
            new NewsItem { day = Day(2026, 12, 31), tag = "新機能", title = "パーティ登録", text = "パーティを5つまで登録できるようになりました。ストーリーのクリアで枠が増えます。クエストの準備画面でも切り替えられます。" },
            new NewsItem { day = Day(2026, 12, 30), tag = "新章公開", title = "海の底のメルヴィへ", sub = "第2部 全30話 公開中！", text = "第2部「海の底のメルヴィへ」を、最終章まで公開！ 第1部をクリアすると挑戦できます。", art = "chap8", cast = new[] { "coral", "melvie" }, go = "sea", show = s => s.Quest("q6").stars > 0 },
            new NewsItem { day = Day(2026, 12, 30), tag = "新要素", title = "属性の試練", sub = "属性パーティで挑め！", text = "有利属性のパーティで挑む高難度クエスト。初回クリアで竜晶石500個を獲得！", art = "chap1", cast = new[] { "celes", "vulka" }, go = "trial", show = Trials.Open },
            new NewsItem { day = Day(2026, 12, 30), tag = "お知らせ", title = "キャラと竜のボイスを一新", text = "女性キャラと竜のボイスを新しくしました。ボイス音量は設定から変更できます。" },
            new NewsItem { day = Day(2026, 12, 30), tag = "改善", title = "サブクエストの★表示", text = "難易度ごとに、獲得した★の数を表示するようにしました。" },
            new NewsItem { day = Day(2026, 12, 29), tag = "新要素", title = "探索・図鑑・ボス連戦", text = "編成していないキャラが素材を持ち帰る「探索」、集めたキャラや装備を確認できる「図鑑」、ボスと連続で戦う「ボス連戦」を追加しました。" },
        };

        /// <summary>いま見せるお知らせを、出す順に並べる。はじめは期間のあるもの。</summary>
        public static List<NewsItem> List(SaveData s)
        {
            var list = new List<NewsItem>(); int today = s.day; var f = Festival.Now(today); if (s.Quest("q1").clears == 0) f = null;
            if (f != null)
            {
                int left = f.DaysLeft(today); string end = left <= 1 ? "今日まで" : "あと" + left + "日";
                list.Add(new NewsItem { day = f.from, tag = "開催中", title = f.name, sub = f.tab + "イベント　" + end, text = Date(f.from) + "から" + Date(f.from + f.days - 1) + "まで。イベントのクエストで" + f.token + "を集めて、交換所で報酬と交換しよう。期間中は毎日ログインで竜晶石をプレゼント！", art = f.art, cast = f.Cast, go = "fes" });
                if (s.summonOpen) list.Add(new NewsItem { day = f.from, tag = "限定召喚", title = "限定キャラ登場！", sub = Names(f.Cast), text = Names(f.Cast) + "が期間限定で登場。" + Date(f.from + f.days - 1) + "まで！", art = "gate", mid = .34f, cast = f.Cast.Reverse().ToArray(), go = "fesgate" });
            }
            var next = Festival.All.Where(x => x.from > today && x.from - today <= 14).OrderBy(x => x.from).FirstOrDefault();
            if (next != null) list.Add(new NewsItem { day = today, tag = "予告", title = next.name, sub = Date(next.from) + " 開催予定", text = Date(next.from) + "から" + Date(next.from + next.days - 1) + "まで。" + Names(next.Cast) + "が登場します。", art = next.art, cast = next.Cast });
            if (s.summonOpen) list.Add(new NewsItem { day = Day(2026, 12, 30), tag = "新キャラ", title = "竜門召喚に登場！", sub = Names(Summon.Newest), text = Names(Summon.Newest) + "が竜門召喚に登場！ 「提供割合」からスキルを確認できます。", art = "gate", mid = .34f, cast = Summon.Newest, go = "summon" });
            list.AddRange(Fixed.Where(n => n.show == null || n.show(s))); return list;
        }
        /// <summary>ホームで入れ替わるバナー。</summary>
        public static List<NewsItem> Banners(SaveData s) { return List(s).Where(n => n.cast != null).ToList(); }
        /// <summary>まだ見ていないお知らせがあるか。いちばん新しいお知らせの印を、見たときに残す。</summary>
        public static string Mark(SaveData s) { var f = Festival.Now(s.day); return Fixed[0].title + Fixed.Length + (f != null ? f.id : ""); }
        public static bool Unread(SaveData s) { return s.newsSeen != Mark(s); }
        public static void Read(SaveData s) { s.newsSeen = Mark(s); }
    }
}
