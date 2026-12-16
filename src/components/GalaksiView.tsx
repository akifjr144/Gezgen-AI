import React, { useState } from 'react';
import { ArrowLeft, GraduationCap, Target, Flame } from 'lucide-react';
import { CURRICULUM, getTopicsForGrade, SUB, todayStr } from '../data/curriculum.ts';
import type { QuizQuestion, StudentState } from '../types/app.ts';
import { QuizEngine } from './QuizEngine.tsx';

interface GalaksiViewProps {
  student: StudentState;
  isOffline: boolean;
  onStartTopicInNova: (topicKey: string) => void;
  onRunUnitExam: (subject: string) => Promise<QuizQuestion[]>;
  onRecordQuizResult: (
    topicKey: string,
    result: {
      score: number;
      totalAnswered: number;
      totalQuestions: number;
      xpEarned: number;
      passed: boolean;
      perfect: boolean;
      bonusTriggered: boolean;
    },
    isUnitExam: boolean
  ) => void;
  onAddWrongQuestion: (q: QuizQuestion) => void;
}

export function GalaksiView({
  student,
  isOffline,
  onStartTopicInNova,
  onRunUnitExam,
  onRecordQuizResult,
  onAddWrongQuestion,
}: GalaksiViewProps) {
  const gradeMap = CURRICULUM[student.grade] || CURRICULUM[7];
  const subjects = Object.keys(gradeMap);
  const [activeSub, setActiveSub] = useState<string>(subjects[0]);
  const [unitExamQuestions, setUnitExamQuestions] = useState<QuizQuestion[] | null>(null);
  const [unitExamSubject, setUnitExamSubject] = useState<string | null>(null);
  const [examLoading, setExamLoading] = useState(false);
  const [examError, setExamError] = useState('');

  const currentSub = subjects.includes(activeSub) ? activeSub : subjects[0];
  const subColor = SUB[currentSub]?.[0] || '#0284c7';
  const subEmoji = SUB[currentSub]?.[1] || '🪐';
  const topicsList = gradeMap[currentSub].split('|');

  const dx = student.dx && student.dx.d === todayStr() ? student.dx.x : 0;
  const daysLeft = student.exd
    ? Math.ceil((new Date(student.exd).getTime() - Date.now()) / 864e5)
    : -1;

  const weakTopics = getTopicsForGrade(student.grade)
    .filter((item) => {
      const st = student.stats[item.k];
      return st && st.t >= 3 && st.c / st.t < 0.6;
    })
    .sort((a, b) => {
      const sa = student.stats[a.k];
      const sb = student.stats[b.k];
      return sa.c / sa.t - sb.c / sb.t;
    })
    .slice(0, 3);

  const launchUnitExam = async () => {
    setExamLoading(true);
    setExamError('');
    try {
      const qs = await onRunUnitExam(currentSub);
      setUnitExamSubject(currentSub);
      setUnitExamQuestions(qs);
    } catch (err) {
      setExamError(err instanceof Error ? err.message : 'Ünite sınavı hazırlanamadı.');
    } finally {
      setExamLoading(false);
    }
  };

  if (unitExamQuestions && unitExamSubject) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => {
            setUnitExamQuestions(null);
            setUnitExamSubject(null);
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Galaksiye Dön
        </button>

        <QuizEngine
          questions={unitExamQuestions}
          topicKey={`${unitExamSubject} – Ünite Sınavı`}
          xpPerCorrect={15}
          bonusXp={50}
          isOffline={isOffline}
          onAnswerWrong={onAddWrongQuestion}
          onComplete={(res) => onRecordQuizResult(`${unitExamSubject} – Ünite Sınavı`, res, true)}
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left / Main Stage: Learning Galaxy Path */}
      <div className="space-y-5 lg:col-span-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-2 pb-4">
            {subjects.map((s) => {
              const active = s === currentSub;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setActiveSub(s)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-sky-600'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {SUB[s]?.[1]} {s}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {subEmoji} {currentSub} Gezegen Yolu
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Herhangi bir gezegene dokunarak Nova ile o konuyu hemen çalışabilirsin
              </p>
            </div>
            <button
              type="button"
              disabled={examLoading}
              onClick={launchUnitExam}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
            >
              <GraduationCap className="h-4 w-4" />
              {examLoading ? 'Sınav Hazırlanıyor...' : 'Ünite Sınavı (10 Soru)'}
            </button>
          </div>

          {examError && (
            <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              {examError}
            </p>
          )}

          {/* Orbital Topic Path */}
          <div className="relative mt-6 space-y-6 py-4">
            <div
              className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-0.5 -translate-x-1/2 bg-slate-200 dark:bg-slate-800"
              aria-hidden="true"
            />
            {topicsList.map((topic, idx) => {
              const key = `${currentSub} – ${topic}`;
              const stat = student.stats[key] || { c: 0, t: 0 };
              const completed = stat.c >= 3;
              const offsets = [0, 44, 62, 44, 0, -44, -62, -44];
              const tx = offsets[idx % offsets.length];
              return (
                <div
                  key={key}
                  className="relative flex flex-col items-center"
                  style={{ transform: `translateX(${tx}px)` }}
                >
                  <button
                    type="button"
                    onClick={() => onStartTopicInNova(key)}
                    style={{
                      background: `radial-gradient(circle at 30% 28%, #ffffff55, ${subColor} 65%, #0f172a 130%)`,
                      animationDelay: `${idx * 0.35}s`,
                    }}
                    className={`planet-float relative flex h-20 w-20 items-center justify-center rounded-full text-3xl text-white shadow-md transition hover:scale-105 ${
                      completed ? 'ring-4 ring-emerald-400/70' : ''
                    }`}
                  >
                    <span>{subEmoji}</span>
                  </button>
                  <div className="mt-2 rounded-lg bg-white/90 px-2.5 py-0.5 text-center text-xs font-semibold text-slate-800 dark:bg-slate-900/90 dark:text-slate-200">
                    {topic}
                    {stat.t > 0 && (
                      <span className="ml-1.5 font-mono text-slate-500 tabular-nums">
                        · {stat.c}/{stat.t}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Deck: Daily Target, Nova Tip, Weak Topics */}
      <div className="space-y-4 lg:col-span-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-2xl dark:bg-sky-950/60">
              🧑‍🚀
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Selam {student.name}!
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {student.streak > 1
                  ? `${student.streak} gündür aralıksız seri yapıyorsun. Bugünkü hedefin için küçük bir tekrar yeterli.`
                  : 'Bugün kısa bir görev tamamlayarak galaksi serini başlatabilirsin.'}
              </p>
            </div>
          </div>

          {student.streak > 0 && student.last !== todayStr() && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
              <Flame className="h-4 w-4 shrink-0 text-amber-600" />
              <span>Bugün henüz seri görevi tamamlamadın.</span>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
              <Target className="h-4 w-4 text-sky-600" />
              Günlük Hedef
            </span>
            <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
              {Math.min(dx, 50)} / 50 XP
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-sky-600 transition-all duration-500"
              style={{ width: `${Math.min(dx * 2, 100)}%` }}
            />
          </div>

          {daysLeft >= 0 && (
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">
                {student.exam === 'Henüz girmedim' ? 'Sınava' : `${student.exam} sınavına`} kalan
              </span>
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {daysLeft} gün
              </span>
            </div>
          )}
        </div>

        {weakTopics.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-slate-100">
              Öncelikli Tekrar Konuları
            </h3>
            <div className="space-y-2">
              {weakTopics.map((item) => {
                const st = student.stats[item.k];
                const pct = Math.round((st.c / st.t) * 100);
                return (
                  <button
                    key={item.k}
                    type="button"
                    onClick={() => onStartTopicInNova(item.k)}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-medium text-slate-800 transition hover:border-sky-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <span>
                      {SUB[item.s]?.[1]} {item.t}
                    </span>
                    <span className="font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                      %{pct}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
