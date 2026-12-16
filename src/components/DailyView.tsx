import React, { useEffect, useState } from 'react';
import { Clock, CheckCircle2, BookMarked, Puzzle, Sparkles } from 'lucide-react';
import {
  currentWk,
  getTopicsForGrade,
  todayStr,
  WORDS,
} from '../data/curriculum.ts';
import { playFeedbackTone } from '../lib/api.ts';
import type { QuizQuestion, StudentState } from '../types/app.ts';
import { QuizEngine } from './QuizEngine.tsx';

interface DailyViewProps {
  student: StudentState;
  isOffline: boolean;
  onStartDailyReview: (topicKey: string) => Promise<QuizQuestion[]>;
  onCompleteDailyTask: (taskKey: 'review' | 'puzzle') => boolean;
  onSolvePuzzle: () => void;
  onTogglePlanTask: (dayIdx: number, taskIdx: number) => void;
  onEnsurePlan: () => void;
  onRecordFocusMinutes: (minutes: number) => void;
  onFixWrongQuestion: (q: QuizQuestion) => void;
  onAddWrongQuestion: (q: QuizQuestion) => void;
  onRecordQuizResult: (
    topicKey: string | null,
    res: {
      score: number;
      totalAnswered: number;
      totalQuestions: number;
      xpEarned: number;
      passed: boolean;
      perfect: boolean;
      bonusTriggered: boolean;
    }
  ) => void;
}

export function DailyView({
  student,
  isOffline,
  onStartDailyReview,
  onCompleteDailyTask,
  onSolvePuzzle,
  onTogglePlanTask,
  onEnsurePlan,
  onRecordFocusMinutes,
  onFixWrongQuestion,
  onAddWrongQuestion,
  onRecordQuizResult,
}: DailyViewProps) {
  const today = todayStr();
  const wordPair = WORDS[Math.floor(Date.now() / 864e5) % WORDS.length];
  const scrambled = [...wordPair[0]].reverse().join('');
  const reviewDone = student.done.review === today;
  const puzzleDone = student.done.puzzle === today;

  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewQuiz, setReviewQuiz] = useState<{ questions: QuizQuestion[]; topicKey: string } | null>(null);
  const [wrongQuiz, setWrongQuiz] = useState<QuizQuestion[] | null>(null);

  const [puzzleAnswer, setPuzzleAnswer] = useState('');
  const [puzzleMessage, setPuzzleMessage] = useState('');

  // Focus timer
  const [focusDuration, setFocusDuration] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [focusRunning, setFocusRunning] = useState(false);

  useEffect(() => {
    if (!student.plan || student.plan.wk !== currentWk()) {
      onEnsurePlan();
    }
  }, [student.plan, onEnsurePlan]);

  useEffect(() => {
    if (!focusRunning || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setFocusRunning(false);
          playFeedbackTone(true);
          onRecordFocusMinutes(focusDuration);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning, secondsLeft, focusDuration, onRecordFocusMinutes]);

  const startFocus = (mins: number) => {
    setFocusDuration(mins);
    setSecondsLeft(mins * 60);
    setFocusRunning(true);
  };

  const stopFocus = () => {
    setFocusRunning(false);
    setSecondsLeft(0);
  };

  const handleReviewLaunch = async () => {
    setReviewLoading(true);
    setReviewError('');
    try {
      const topics = getTopicsForGrade(student.grade);
      const weak = topics.filter((x) => {
        const st = student.stats[x.k];
        return st && st.t >= 3 && st.c / st.t < 0.6;
      });
      const chosen = weak[0] || topics[Math.floor(Math.random() * topics.length)];
      const qs = await onStartDailyReview(chosen.k);
      setReviewQuiz({ questions: qs, topicKey: chosen.k });
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Günlük tekrar hazırlanamadı.');
    } finally {
      setReviewLoading(false);
    }
  };

  const handlePuzzleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (puzzleAnswer.trim().toLocaleUpperCase('tr') === wordPair[0]) {
      playFeedbackTone(true);
      onSolvePuzzle();
      onCompleteDailyTask('puzzle');
      setPuzzleMessage('Doğru bildin! +30 XP ve seri güncellendi.');
    } else {
      playFeedbackTone(false);
      setPuzzleMessage('Henüz doğru değil, ipucunu tekrar incele.');
    }
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-7">
        {/* Daily Review */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
                <Sparkles className="h-5 w-5 text-sky-600" />
                Günlük Tekrar
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {reviewDone
                  ? 'Bugünkü tekrar görevini tamamladın. Dilersen ekstra pratik yapabilirsin.'
                  : '5 soruluk hızlı tekrar; zorlandığın konular öncelikli gelir. (+30 XP ve seri)'}
              </p>
            </div>
            {reviewDone && <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />}
          </div>

          <button
            type="button"
            disabled={reviewLoading || isOffline}
            onClick={handleReviewLaunch}
            className="mt-4 w-full rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
          >
            {reviewLoading ? 'Sorular Hazırlanıyor...' : 'Tekrarı Başlat'}
          </button>

          {reviewError && (
            <p className="mt-3 text-sm text-rose-600 dark:text-rose-400">{reviewError}</p>
          )}

          {reviewQuiz && (
            <div className="mt-4">
              <QuizEngine
                questions={reviewQuiz.questions}
                topicKey={reviewQuiz.topicKey}
                isOffline={isOffline}
                onAnswerWrong={onAddWrongQuestion}
                onComplete={(res) => {
                  onRecordQuizResult(reviewQuiz.topicKey, res);
                  onCompleteDailyTask('review');
                }}
              />
            </div>
          )}
        </div>

        {/* Daily Puzzle */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
            <Puzzle className="h-5 w-5 text-amber-500" />
            Günlük Kavram Bulmacası
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Harfler tersten dizildi. İpucu: <strong className="text-slate-800 dark:text-slate-200">{wordPair[1]}</strong>
          </p>
          <div className="my-4 rounded-xl bg-slate-100 py-3 text-center font-mono text-2xl font-bold tracking-[0.35em] text-slate-900 dark:bg-slate-800 dark:text-slate-100">
            {scrambled}
          </div>

          {puzzleDone ? (
            <p className="flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Bugünkü bulmacayı çözdün!
            </p>
          ) : (
            <form onSubmit={handlePuzzleCheck} className="space-y-2.5">
              <input
                type="text"
                value={puzzleAnswer}
                onChange={(e) => setPuzzleAnswer(e.target.value)}
                placeholder="Doğru kavramı yaz..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-700"
              >
                Kontrol Et
              </button>
              {puzzleMessage && (
                <p className="text-sm text-slate-600 dark:text-slate-400">{puzzleMessage}</p>
              )}
            </form>
          )}
        </div>

        {/* Wrong Notebook */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
            <BookMarked className="h-5 w-5 text-rose-500" />
            Yanlış Defterim
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {student.wrong.length > 0
              ? `${student.wrong.length} soru tekrar etmeni bekliyor. Doğru çözdükçe defterden silinir.`
              : 'Defterin tertemiz. Testlerde yanlış yaptığın sorular burada toplanır.'}
          </p>

          {student.wrong.length > 0 && !wrongQuiz && (
            <button
              type="button"
              onClick={() =>
                setWrongQuiz(student.wrong.slice(0, 5).map((item) => ({ ...item, _w: true })))
              }
              className="mt-4 w-full rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200"
            >
              Yanlışlarımı Çalış ({Math.min(5, student.wrong.length)} Soru)
            </button>
          )}

          {wrongQuiz && (
            <div className="mt-4">
              <QuizEngine
                questions={wrongQuiz}
                topicKey={null}
                isOffline={isOffline}
                onFixWrong={onFixWrongQuestion}
                onComplete={(res) => {
                  onRecordQuizResult(null, res);
                  setWrongQuiz(null);
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Focus Timer & Weekly Plan */}
      <div className="space-y-5 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
            <Clock className="h-5 w-5 text-sky-600" />
            Odak Modu
          </h3>
          <div className="my-4 rounded-xl bg-slate-100 py-4 text-center font-mono text-4xl font-bold text-slate-900 dark:bg-slate-800 dark:text-slate-100 tabular-nums">
            {mm}:{ss}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[10, 25, 45].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => startFocus(mins)}
                className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {mins} dk
              </button>
            ))}
            <button
              type="button"
              onClick={stopFocus}
              className="rounded-xl border border-rose-200 bg-rose-50 px-2 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
            >
              Durdur
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Süre tamamlandığında dakika sayısı kadar XP kazanırsın.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Haftalık Plan</h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Her tamamlanan görev +10 XP kazandırır. Zayıf konular öne alınır.
          </p>

          <div className="mt-4 space-y-3">
            {(student.plan?.days || []).map((dayTasks, dayIdx) => (
              <div key={dayIdx} className="border-t border-slate-100 pt-2.5 first:border-0 first:pt-0 dark:border-slate-800">
                <div className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                  {['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'][dayIdx]}
                </div>
                <div className="space-y-1.5">
                  {dayTasks.map((task, taskIdx) => (
                    <label
                      key={taskIdx}
                      className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(task.d)}
                        disabled={Boolean(task.d)}
                        onChange={() => onTogglePlanTask(dayIdx, taskIdx)}
                        className="h-4 w-4 rounded border-slate-300 text-sky-600"
                      />
                      <span className={task.d ? 'line-through opacity-60' : ''}>{task.k}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
