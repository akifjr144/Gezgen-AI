import React, { useState } from 'react';
import { Rocket } from 'lucide-react';

interface OnboardingViewProps {
  initial?: { name: string; grade: number; exam: string; score: string };
  isEditing?: boolean;
  onCancel?: () => void;
  onSubmit: (data: { name: string; grade: number; exam: string; score: string }) => void;
}

export function OnboardingView({ initial, isEditing, onCancel, onSubmit }: OnboardingViewProps) {
  const [name, setName] = useState(initial?.name || '');
  const [grade, setGrade] = useState(initial?.grade || 7);
  const [exam, setExam] = useState(initial?.exam || 'LGS');
  const [score, setScore] = useState(initial?.score || '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Lütfen adını veya hitap şeklini yaz.');
      return;
    }
    onSubmit({ name: trimmed, grade, exam, score: score.trim() });
  };

  return (
    <div className="mx-auto max-w-xl py-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-50 text-4xl dark:bg-sky-950/60">
            🧑‍🚀
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {isEditing ? 'Öğrenci Bilgilerini Güncelle' : 'Gezegen Okulu'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Selam, ben Nova. Bilgi galaksisinde çalışma kaptanın olacağım. Seviyene uygun içerikler
            hazırlayabilmem için önce seni tanıyalım.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="onb-name" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Sana nasıl hitap edeyim?
            </label>
            <input
              id="onb-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="Örn. Ayşe, Kaptan, Efe"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="onb-grade" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Kaçıncı sınıftasın?
              </label>
              <select
                id="onb-grade"
                value={grade}
                onChange={(e) => setGrade(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 outline-none transition focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {[5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                  <option key={g} value={g}>
                    {g}. sınıf
                  </option>
                ))}
                <option value={13}>Mezun (YKS)</option>
              </select>
            </div>

            <div>
              <label htmlFor="onb-exam" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                En son girdiğin sınav
              </label>
              <select
                id="onb-exam"
                value={exam}
                onChange={(e) => setExam(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 outline-none transition focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="LGS">LGS</option>
                <option value="YKS">YKS</option>
                <option value="Henüz girmedim">Henüz girmedim</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="onb-score" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Puanın <span className="font-normal text-slate-500">(isteğe bağlı)</span>
            </label>
            <input
              id="onb-score"
              type="text"
              inputMode="numeric"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              placeholder="Örn. 420"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 outline-none transition focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 tabular-nums"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            {isEditing && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="w-full rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Vazgeç
              </button>
            )}
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-700"
            >
              <Rocket className="h-4 w-4" />
              {isEditing ? 'Bilgileri Kaydet' : 'Yolculuğa Başla'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
