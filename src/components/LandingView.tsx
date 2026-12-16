import React, { useState } from 'react';
import { ArrowRight, BookOpen, Check, Compass, Mail, Sparkles, Trophy } from 'lucide-react';
import {
  AVATAR_ACCESSORIES,
  AVATAR_PATTERNS,
  COLORS,
  CURRICULUM,
  formatGrade,
  SUB,
} from '../data/curriculum.ts';
import {
  BITMOJI_GLASSES,
  BITMOJI_HAIRS,
  BITMOJI_HATS,
  BITMOJI_OUTFITS,
  DEFAULT_BITMOJI,
  randomizeBitmoji,
} from '../data/bitmojiCatalog.ts';
import type { StudentState } from '../types/app.ts';
import { AvatarBadge } from './AvatarBadge.tsx';
import { OnboardingView } from './OnboardingView.tsx';

interface LandingViewProps {
  hasStudent: boolean;
  onSubmitOnboarding: (data: { name: string; grade: number; exam: string; score: string }) => void;
  onEnterWorkspace: () => void;
  onOpenAuth: () => void;
}

const PREVIEW_ACCESSORIES = AVATAR_ACCESSORIES.slice(0, 6);
const PREVIEW_COLORS = COLORS.slice(0, 8);

export function LandingView({
  hasStudent,
  onSubmitOnboarding,
  onEnterWorkspace,
  onOpenAuth,
}: LandingViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [novaImgFailed, setNovaImgFailed] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState<number>(8);
  const [previewAvatar, setPreviewAvatar] = useState<StudentState['avatar']>({
    e: '🧑‍🚀',
    c: COLORS[0],
    acc: '⭐',
    pat: 'orbit',
    mode: 'bitmoji',
    bit: DEFAULT_BITMOJI,
  });

  const subjects = Object.entries(CURRICULUM[selectedGrade] || CURRICULUM[8]);

  const scrollToStart = () => {
    if (hasStudent) {
      onEnterWorkspace();
      return;
    }
    const el = document.getElementById('basla');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Three-Zone Website Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#ust"
            className="font-display shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Gezegen Okulu
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
            <a
              href="#ozellikler"
              className="shrink-0 whitespace-nowrap underline-offset-8 transition hover:text-slate-900 hover:underline dark:hover:text-white"
            >
              Özellikler
            </a>
            <a
              href="#mufredat"
              className="shrink-0 whitespace-nowrap underline-offset-8 transition hover:text-slate-900 hover:underline dark:hover:text-white"
            >
              Müfredat
            </a>
            <a
              href="#avatarlar"
              className="shrink-0 whitespace-nowrap underline-offset-8 transition hover:text-slate-900 hover:underline dark:hover:text-white"
            >
              Avatarlar
            </a>
            <a
              href="#planlar"
              className="shrink-0 whitespace-nowrap underline-offset-8 transition hover:text-slate-900 hover:underline dark:hover:text-white"
            >
              Planlar
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={scrollToStart}
              className="shrink-0 whitespace-nowrap rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-700"
            >
              {hasStudent ? 'Panele Dön' : 'Hemen Başla'}
            </button>
          </div>
        </div>
      </header>

      <main id="ust">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pt-10 pb-12 sm:px-6 lg:pt-14">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <div className="text-xs font-semibold tracking-wide text-sky-700 dark:text-sky-400">
                5–12. Sınıf ve YKS Öğrenme Platformu
              </div>
              <h1
                className="font-display mt-3 max-w-xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.4rem)', lineHeight: 1.12, textWrap: 'balance' }}
              >
                Derslerini gezegen haritasında keşfet, Nova ile eksiklerini kapat.
              </h1>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Her sınıf düzeyine göre hazırlanmış konu testleri, PDF özetleme, yanlış defteri,
                kişiselleştirilebilir avatar atölyesi ve veli raporu tek web platformunda buluşuyor.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={scrollToStart}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-sky-700"
                >
                  {hasStudent ? 'Çalışmaya Devam Et' : 'Ücretsiz Başla'}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="text-sm font-semibold text-slate-700 underline-offset-4 hover:text-slate-900 hover:underline dark:text-slate-300 dark:hover:text-white"
                >
                  Hesabım var, Giriş Yap
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-800">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_gezegen_observatory_1797361845251.jpg"
                    alt="Gezegen Okulu gözlemevi çalışma masası"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[280px] flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-sky-950 to-indigo-950 p-8 text-center text-white">
                    <Compass className="h-10 w-10 text-sky-400" />
                    <div className="mt-3 text-lg font-bold">Gezegen Okulu Gözlemevi</div>
                    <p className="mt-1 max-w-sm text-xs text-slate-300">
                      5. sınıftan YKS’ye kadar etkileşimli öğrenme alanı.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-column Key Numbers Strip */}
          <div className="mt-10 grid grid-cols-2 gap-6 border-t border-b border-slate-200 py-6 dark:border-slate-800 sm:grid-cols-4">
            <div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                5–12 + YKS
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Sınıf bazlı müfredat haritası
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                66+
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Avatar, 16 aksesuar ve 6 desen
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                17+
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Matematik, Fen, Türkçe ve dil alanı
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                Gmail & SMS
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Hatırlatıcı ve veli gelişim raporu
              </div>
            </div>
          </div>
        </section>

        {/* Section 01: Core Features Bento Grid */}
        <section id="ozellikler" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mb-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
              01. Öğrenme Sistemi
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              Konu çalışmasından yanlış defterine, PDF yüklemeden haftalık plana kadar tüm çalışma
              akışı bir arada.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    Gezegen Haritası ve Akıllı Konu Testleri
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Her ders bir gezegen olarak modellenir. Tamamladığın konular ilerleme çubuğunu
                    doldurur, hatalı çözdüğün sorular otomatik olarak Yanlış Defterine eklenir.
                  </p>
                </div>
                <Compass className="h-6 w-6 shrink-0 text-sky-600" />
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ['Matematik', 'Doğal Sayılar · Kesirler'],
                  ['Fen Bilimleri', 'Hücre · Kuvvet ve Enerji'],
                  ['Türkçe', 'Paragraf · Fiilimsiler'],
                  ['YKS Hazırlık', 'TYT · AYT Karma'],
                ].map(([title, sub]) => (
                  <div
                    key={title}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {title}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="h-44 bg-slate-100 dark:bg-slate-800">
                {!novaImgFailed ? (
                  <img
                    src="/src/assets/images/feature_nova_study_1797361847746.jpg"
                    alt="Nova yapay zeka ve ders çalışma masası"
                    referrerPolicy="no-referrer"
                    onError={() => setNovaImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sky-600">
                    <Sparkles className="h-8 w-8" />
                  </div>
                )}
              </div>
              <div className="flex-1 p-5">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Nova Yapay Zeka ve PDF Çalışması
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Ders PDF’ini yükle; Nova konuyu özetlesin, bilgi kartı ve test üretsin, sorularını
                  sınıf düzeyine göre açıklasın.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <BookOpen className="h-5 w-5 text-emerald-600" />
              <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
                Günlük Tekrar ve Odak Sayacı
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                25 dakikalık Pomodoro sayacı, kavram bulmacası, haftalık otomatik çalışma planı ve
                seri koruma kalkanı ile düzenli alışkanlık kazan.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <Trophy className="h-5 w-5 text-amber-500" />
                  <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
                    Rozetler, Arkadaş Düellosu ve Veli Bildirimleri
                  </h3>
                  <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    Arkadaş kodunla arkadaş ekle, haftalık XP sıralamasında yarış, başarı rozetleri
                    topla ve gelişim raporunu tek tıkla e-posta ya da Gmail ile velinle paylaş.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <Mail className="h-4 w-4 text-sky-600" />
                  <span>Gmail & Ebeveyn Raporu Hazır</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 02: Interactive Avatar Workshop Preview */}
        <section
          id="avatarlar"
          className="border-y border-slate-200 bg-white py-12 dark:border-slate-800 dark:bg-slate-900/60"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
                  02. Kişisel Karakter ve Avatar Atölyesi
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Ten renginden saç stiline, göz ve ifadeden gözlük, kulaklık, astronot kaskı ve
                  kıyafete kadar katmanlı kendi karakterini tasarla ya da 66+ hazır emoji avatar
                  arasından seç.
                </p>

                <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center gap-4">
                    <AvatarBadge avatar={previewAvatar} frameId="fr1" size="xl" />
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        Canlı Karakter Önizleme
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Sağdaki seçeneklerle hemen dene.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewAvatar((prev) => ({
                        ...prev,
                        mode: 'bitmoji',
                        bit: randomizeBitmoji(),
                      }))
                    }
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Karıştır
                  </button>
                </div>
              </div>

              <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
                <div>
                  <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Saç Modeli
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {BITMOJI_HAIRS.slice(0, 7).map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() =>
                          setPreviewAvatar((prev) => ({
                            ...prev,
                            mode: 'bitmoji',
                            bit: { ...(prev.bit || DEFAULT_BITMOJI), hair: h.id },
                          }))
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                          (previewAvatar.bit?.hair || 'short') === h.id
                            ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                            : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Gözlük ve Şapka
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {BITMOJI_GLASSES.slice(0, 4).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() =>
                            setPreviewAvatar((prev) => ({
                              ...prev,
                              bit: { ...(prev.bit || DEFAULT_BITMOJI), glasses: g.id },
                            }))
                          }
                          className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${
                            (previewAvatar.bit?.glasses || 'none') === g.id
                              ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                              : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                      {BITMOJI_HATS.slice(1, 5).map((hat) => (
                        <button
                          key={hat.id}
                          type="button"
                          onClick={() =>
                            setPreviewAvatar((prev) => ({
                              ...prev,
                              bit: {
                                ...(prev.bit || DEFAULT_BITMOJI),
                                hat: prev.bit?.hat === hat.id ? 'none' : hat.id,
                              },
                            }))
                          }
                          className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${
                            previewAvatar.bit?.hat === hat.id
                              ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                              : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {hat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Kıyafet ve Rozet
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {BITMOJI_OUTFITS.slice(0, 4).map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() =>
                            setPreviewAvatar((prev) => ({
                              ...prev,
                              bit: { ...(prev.bit || DEFAULT_BITMOJI), outfit: o.id },
                            }))
                          }
                          className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${
                            (previewAvatar.bit?.outfit || 'hoodie') === o.id
                              ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                              : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {o.label}
                        </button>
                      ))}
                      {PREVIEW_ACCESSORIES.slice(0, 3).map((acc) => (
                        <button
                          key={acc.label}
                          type="button"
                          onClick={() =>
                            setPreviewAvatar((prev) => ({
                              ...prev,
                              acc: acc.emoji || undefined,
                            }))
                          }
                          className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${
                            (previewAvatar.acc || '') === acc.emoji
                              ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                              : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {acc.emoji || 'Rozetsiz'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {PREVIEW_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Renk ${c}`}
                        onClick={() => setPreviewAvatar((prev) => ({ ...prev, c }))}
                        className={`h-7 w-7 rounded-lg transition ${
                          previewAvatar.c === c
                            ? 'ring-2 ring-slate-900 ring-offset-2 dark:ring-white'
                            : ''
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {AVATAR_PATTERNS.slice(0, 4).map((pat) => (
                      <button
                        key={pat.id}
                        type="button"
                        onClick={() =>
                          setPreviewAvatar((prev) => ({ ...prev, pat: pat.id }))
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                          (previewAvatar.pat || 'solid') === pat.id
                            ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                            : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {pat.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 03: Grade & Curriculum Explorer */}
        <section id="mufredat" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
                03. Sınıf ve Müfredat Kataloğu
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Sınıfını seçerek platformdaki aktif ders ve ünite başlıklarını incele.
              </p>
            </div>

            <div className="flex flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800">
              {[5, 6, 7, 8, 9, 10, 11, 12, 13].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGrade(g)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                    selectedGrade === g
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {g === 13 ? 'YKS' : `${g}. Sınıf`}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map(([subject, topicsRaw]) => {
              const [color, icon] = SUB[subject] || ['#0284c7', '📘'];
              const topics = topicsRaw.split('|');
              return (
                <div
                  key={subject}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-lg"
                        style={{ backgroundColor: `${color}1A` }}
                      >
                        {icon}
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {subject}
                        </h3>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {formatGrade(selectedGrade)} · {topics.length} konu
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {topics.join(' · ')}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 04: Plans */}
        <section id="planlar" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mb-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
              04. Planlar ve Üyelik
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Tüm ders haritası ücretsizdir; sınırsız Nova AI erişimi için istediğin zaman Premium’a
              geçebilirsin.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Ücretsiz Keşif
              </div>
              <div className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                0 ₺
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Tüm sınıf seviyeleri için kalıcı başlangıç planı
              </p>
              <ul className="mt-5 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                {[
                  'Tüm gezegen konu haritaları ve testleri',
                  'Günde 15 Nova yapay zeka mesaj hakkı',
                  'Yanlış defteri, kelime bulmacası ve odak sayacı',
                  'XP ile açılan avatarlar, aksesuarlar ve rozetler',
                ].map((line) => (
                  <li key={line} className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-sky-300 bg-white p-6 dark:border-sky-800 dark:bg-slate-900">
              <div className="text-sm font-bold text-sky-700 dark:text-sky-400">
                Gezegen Premium
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  79 ₺
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  / ay · veya yıllık 599 ₺
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Yoğun sınav hazırlığı ve sınırsız PDF asistanı için
              </p>
              <ul className="mt-5 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                {[
                  'Sınırsız Nova yapay zeka sohbeti ve soru çözümü',
                  'Sınırsız PDF özetleme, flashcard ve deneme üretimi',
                  'Gmail ve SMS üzerinden otomatik hatırlatma ve veli raporu',
                  'İstediğin an dönem sonu iptal ve güvenli ödeme',
                ].map((line) => (
                  <li key={line} className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-sky-600" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Section 05: Inline Start / Onboarding */}
        {!hasStudent && (
          <section
            id="basla"
            className="border-t border-slate-200 bg-white/70 py-12 dark:border-slate-800 dark:bg-slate-900/40"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="mb-4 text-center">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Profilini Oluştur ve Hemen Başla
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Sadece adını ve sınıfını seç; kişisel gezegen haritan anında açılsın.
                </p>
              </div>
              <OnboardingView onSubmit={onSubmitOnboarding} />
            </div>
          </section>
        )}
      </main>

      {/* Quiet Website Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:px-6">
          <div>
            <span className="font-display font-bold text-slate-900 dark:text-slate-100">
              Gezegen Okulu
            </span>{' '}
            · © 2026 Tüm hakları saklıdır.
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#ozellikler" className="hover:text-slate-900 dark:hover:text-slate-200">
              Özellikler
            </a>
            <a href="#mufredat" className="hover:text-slate-900 dark:hover:text-slate-200">
              Müfredat
            </a>
            <a href="#avatarlar" className="hover:text-slate-900 dark:hover:text-slate-200">
              Avatarlar
            </a>
            <a href="#planlar" className="hover:text-slate-900 dark:hover:text-slate-200">
              Planlar
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
