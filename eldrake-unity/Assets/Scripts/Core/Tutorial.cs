using System;

namespace Eldrake.Core
{
    /// <summary>1章で、実際に動かしながら覚える操作。上から順に進む。</summary>
    public enum Lesson { None, Move, Attack, Dodge, Skill, Charge }

    // 操作の練習と、竜の目ざめ
    public partial class Battle
    {
        public Lesson lesson; float lessonGap, lessonMoved; int lessonSwings;
        /// <summary>まだ竜がいない / 目ざめた / 竜化ボタンが押されるのを、時を止めて待っている。</summary>
        public bool awakenPending, awakened, waitDragon;

        public void StartLessons() { lesson = Lesson.Move; lessonGap = 1; auto = false; }
        public void EndLessons() { lesson = Lesson.None; }
        /// <summary>最初の「移動」が終わるまで、敵は出てこない。</summary>
        bool Peaceful { get { return lesson == Lesson.Move; } }
        /// <summary>いまの練習を画面に出してよいか。スキルとため攻撃は、次の部屋で敵が出てから。</summary>
        public bool LessonReady { get { return lesson != Lesson.None && lessonGap <= 0 && (lesson < Lesson.Skill || (roomActive && room > 0 && Nearest(Leader.pos, 12) != null)); } }

        void TickLesson()
        {
            if (lesson == Lesson.None) return;
            if (AllCleared || (roomActive && Boss != null)) { EndLessons(); return; }
            if (lessonGap > 0) { lessonGap -= Dt; return; }
            if (!LessonReady) return;
            var h = Leader; bool ok = false;
            switch (lesson)
            {
                case Lesson.Move: if (h.state == UnitState.Move) lessonMoved += Dt; ok = lessonMoved > .8f; break;
                case Lesson.Attack: if (input.attack) lessonSwings++; ok = lessonSwings >= 3; break;
                case Lesson.Dodge: ok = h.state == UnitState.Dodge; break;
                case Lesson.Skill: ok = h.state == UnitState.Skill; if (!ok) h.sp1 = h.def.s1.cost; break;
                case Lesson.Charge: ok = h.state == UnitState.ChargeAttack; break;
            }
            if (!ok) return;
            Emit(new BattleEvent { type = Ev.LessonDone, value = (int)lesson, pos = h.pos }); lessonGap = 1.3f;
            if (lesson == Lesson.Charge) EndLessons(); else lesson++;
        }

        // ---------- 竜の目ざめ ----------
        /// <summary>目ざめの前に、ボスが倒れてしまわないようにする。</summary>
        void CheckAwaken(EnemyUnit e)
        {
            if (!awakenPending || !e.def.boss || e.hp > e.maxHp * .55f) return;
            e.hp = e.maxHp * .55f; awakenBy = e;      // 弾などを数えている途中なので、続きはコマの終わりに
        }
        EnemyUnit awakenBy;
        void TickAwaken()
        {
            if (awakenBy == null) return;
            var e = awakenBy; awakenBy = null; awakenPending = false; awakened = waitDragon = true; EndLessons();
            var h = heroes.Find(x => x.def.id == quest.awakenHero) ?? Leader; if (Leader.IsDragon) Leader.dragonTime = 0;
            foreach (var m in heroes) { if (!m.Alive) { m.Set(UnitState.Idle); m.pos = h.pos; } m.hp = m.maxHp; m.invincible = 2; m.ailments.Clear(); }
            CancelAttack(e); telegraphs.Clear(); shots.Clear(); e.cooldown = 1.5f; if (e.state != UnitState.Broken) e.Set(UnitState.Idle);
            leader = h.slot; h.casting = null; h.charge = 0; h.combo = 0; h.dragon = Db.Dragon(quest.awakenDragon); h.angle = (e.pos - h.pos).Angle; h.Set(UnitState.Idle); dragonGauge = 100;
            Emit(new BattleEvent { type = Ev.Awaken, unit = h.id, target = e.id, pos = h.pos, element = h.dragon.element, text = h.dragon.name });
        }
        /// <summary>竜化ボタンを待つ間は、時間も敵も止まる。止まっていれば true。</summary>
        bool WaitingDragon()
        {
            if (!waitDragon) return false;
            if (!auto && !input.dragon) return true;
            waitDragon = false; if (Leader.state != UnitState.Idle) Leader.Set(UnitState.Idle); TrySpecial(Leader, new HeroInput { dragon = true }); input = new HeroInput(); return false;
        }
    }
}
