import React, { useState } from 'react';
import { CheckCircle2, XCircle, Zap, RotateCw } from 'lucide-react';
import { playFeedbackTone } from '../lib/api.ts';
import type { FlashCard, QuizQuestion } from '../types/app.ts';

interface QuizEngineProps {
  questions: QuizQuestion[];
  topicKey: string | null;
  xpPerCorrect?: number;
  bonusXp?: number;
  isOffline?: boolean;
  onAnswerWrong?: (question: QuizQuestion) => void;
  onFixWrong?: (question: QuizQuestion) => void;
  onComplete: (result: {
    score: number;
    totalAnswered: number;
    totalQuestions: number;
    xpEarned: number;
    passed: boolean;
    perfect: boolean;
    bonusTriggered: boolean;
  }) => void;
}

export function QuizEngine({
  questions,
  topicKey,
  xpPerCorrect = 10,
  bonusXp = 0,
  isOffline = false,
  onAnswerWrong,
  onFixWrong,
  onComplete,
}: QuizEngineProps) {
  const validQuestions = questions.filter((q) => q && q.q && Array.isArray(q.o) && q.o.length > 0);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [energy, setEnergy] = useState(3);
  const [selected, setSelected] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  if (validQuestions.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        Soru üretilemedi, lütfen tekrar deneyin.
      </div>
    );
  }

  const current = validQuestions[index];

  const handleSelect = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    const isCorrect = optIdx === current.a;
    playFeedbackTone(isCorrect);

    if (isCorrect) {
      setScore((s) => s + 1);
      if (current._w && onFixWrong) {
        onFixWrong(current);
      }
    } else {
      setEnergy((e) => e - 1);
      if (!current._w && onAnswerWrong) {
        onAnswerWrong(current);
      }
    }
  };

  const handleNext = () => {
    const nextIdx = index + 1;
    const outOfEnergy = energy <= 0;
    if (nextIdx >= validQuestions.length || outOfEnergy) {
      const passed = score >= validQuestions.length * 0.6;
      const bonusTriggered = Boolean(bonusXp && score >= validQuestions.length * 0.8);
      const xpEarned = score * xpPerCorrect + (bonusTriggered ? bonusXp : 0);
      setFinished(true);
      onComplete({
        score,
        totalAnswered: nextIdx,
        totalQuestions: validQuestions.length,
        xpEarned,
        passed,
        perfect: score === validQuestions.length,
        bonusTriggered,
      });
      return;
    }
    setIndex(nextIdx);
    setSelected(null);
  };

  if (finished) {
    const outOfEnergy = energy <= 0;
    const passed = score >= validQuestions.length * 0.6;
    const bonusTriggered = Boolean(bonusXp && score >= validQuestions.length * 0.8);
    const xpEarned = score * xpPerCorrect + (bonusTriggered ? bonusXp : 0);

    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 text-5xl">{outOfEnergy ? '🔋' : passed ? '🏆' : '💪'}</div>
        <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
          {outOfEnergy ? 'Enerjin bitti!' : `${score} / ${validQuestions.length} Doğru`}
        </h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {isOffline
            ? 'Çevrimdışı modda XP kazanılmaz'
            : `+${xpEarned} XP kazanıldı${bonusTriggered ? ' (sınav bonusu dahil)' : ''}`}
          {topicKey ? ` · ${topicKey}` : ''}
        </p>
      </div>
    );
  }

  const progressPct = Math.round((index / validQuestions.length) * 100);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
        <span className="tabular-nums">
          Soru {index + 1} / {validQuestions.length}
        </span>
        <div className="flex items-center gap-1" aria-label={`Kalan enerji: ${energy}`}>
          {[0, 1, 2].map((bolt) => (
            <Zap
              key={bolt}
              className={`h-4 w-4 ${
                bolt < energy
                  ? 'fill-amber-400 text-amber-500'
                  : 'text-slate-300 dark:text-slate-700'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-sky-600 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <h3 className="mb-4 text-base font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
        {current.q}
      </h3>

      <div className="space-y-2.5">
        {current.o.map((opt, idx) => {
          const isAnswered = selected !== null;
          const isCorrectOpt = idx === current.a;
          const isPicked = idx === selected;

          let btnStyle =
            'border-slate-200 bg-slate-50 text-slate-800 hover:border-sky-300 hover:bg-sky-50/60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-700';
          if (isAnswered) {
            if (isCorrectOpt) {
              btnStyle =
                'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-200';
            } else if (isPicked) {
              btnStyle =
                'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-600 dark:bg-rose-950/50 dark:text-rose-200';
            } else {
              btnStyle =
                'border-slate-200 bg-slate-50 text-slate-500 opacity-70 dark:border-slate-800 dark:bg-slate-900';
            }
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={isAnswered}
              onClick={() => handleSelect(idx)}
              className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${btnStyle}`}
            >
              <span>{opt}</span>
              {isAnswered && isCorrectOpt && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              {isAnswered && isPicked && !isCorrectOpt && (
                <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          {current.e && (
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {current.e}
            </p>
          )}
          <button
            type="button"
            onClick={handleNext}
            className="w-full rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700"
          >
            {index + 1 >= validQuestions.length || energy <= 0 ? 'Sonucu Gör' : 'Sonraki Soru'}
          </button>
        </div>
      )}
    </div>
  );
}

interface FlashcardDeckProps {
  cards: FlashCard[];
  onComplete: (knownCount: number) => void;
}

export function FlashcardDeck({ cards, onComplete }: FlashcardDeckProps) {
  const valid = cards.filter((c) => c && c.o && c.a);
  const [index, setIndex] = useState(0);
  const [known, setKnown] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);

  if (valid.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900">
        Kart üretilemedi, lütfen tekrar deneyin.
      </div>
    );
  }

  const stepNext = (isKnown: boolean) => {
    const nextKnown = isKnown ? known + 1 : known;
    if (isKnown) setKnown(nextKnown);
    if (index + 1 >= valid.length) {
      setDone(true);
      onComplete(nextKnown);
    } else {
      setIndex((i) => i + 1);
      setFlipped(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 text-5xl">🃏</div>
        <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
          {known} / {valid.length} Kartı Biliyorsun
        </h3>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          +{known * 5 + 10} XP eklendi
        </p>
      </div>
    );
  }

  const card = valid[index];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
        <span className="tabular-nums">
          Kart {index + 1} / {valid.length}
        </span>
        <span className="flex items-center gap-1">
          <RotateCw className="h-3.5 w-3.5" />
          Çevirmek için karta dokun
        </span>
      </div>

      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="mb-4 flex min-h-40 w-full items-center justify-center rounded-2xl border border-sky-200 bg-sky-50/70 p-6 text-center text-lg font-semibold text-slate-900 transition hover:bg-sky-50 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-slate-100"
      >
        {flipped ? card.a : card.o}
      </button>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => stepNext(false)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          Tekrar Çalış
        </button>
        <button
          type="button"
          onClick={() => stepNext(true)}
          className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
        >
          Biliyorum
        </button>
      </div>
    </div>
  );
}
