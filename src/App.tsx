import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BADGES,
  buildNovaContext,
  COLORS,
  CURRICULUM,
  currentWk,
  getLevel,
  getRankTitle,
  getTopicsForGrade,
  SHOP_COSMETICS,
  todayStr,
} from './data/curriculum.ts';
import { DEFAULT_BITMOJI } from './data/bitmojiCatalog.ts';
import { apiRequest, playFeedbackTone } from './lib/api.ts';
import { googleSignOut } from './lib/googleWorkspace.ts';
import type {
  AuthSession,
  DeliveryLog,
  IntegrationStatus,
  LibraryItem,
  PlanQuota,
  QuizQuestion,
  StudentState,
} from './types/app.ts';
import { OnboardingView } from './components/OnboardingView.tsx';
import { LandingView } from './components/LandingView.tsx';
import { AuthView } from './components/AuthView.tsx';
import { AvatarBadge } from './components/AvatarBadge.tsx';
import { GalaksiView } from './components/GalaksiView.tsx';
import { NovaView } from './components/NovaView.tsx';
import { DailyView } from './components/DailyView.tsx';
import { ShopView } from './components/ShopView.tsx';
import { FriendsView } from './components/FriendsView.tsx';
import { ProfileView } from './components/ProfileView.tsx';

type TabId = 'home' | 'ai' | 'daily' | 'shop' | 'fr' | 'me';

const STORAGE_KEY = 'gk_student_v3';

function normalizeStudent(raw: Partial<StudentState>): StudentState {
  return {
    name: raw.name || 'Kaşif',
    grade: raw.grade || 7,
    exam: raw.exam || 'LGS',
    score: raw.score || '',
    xp: raw.xp || 0,
    week: raw.week || 0,
    wk: raw.wk || currentWk(),
    streak: raw.streak || 0,
    last: raw.last || '',
    avatar: raw.avatar || {
      e: '🧑‍🚀',
      c: COLORS[0],
      mode: 'bitmoji',
      pat: 'orbit',
      bit: DEFAULT_BITMOJI,
    },
    done: raw.done || {},
    friends: raw.friends || [],
    stats: raw.stats || {},
    plan: raw.plan || null,
    dx: raw.dx || null,
    cnt: {
      q: raw.cnt?.q || 0,
      ok: raw.cnt?.ok || 0,
      perfect: raw.cnt?.perfect || 0,
      pdf: raw.cnt?.pdf || 0,
      puz: raw.cnt?.puz || 0,
      exam: raw.cnt?.exam || 0,
      min: raw.cnt?.min || 0,
      fix: raw.cnt?.fix || 0,
      card: raw.cnt?.card || 0,
    },
    bd: raw.bd || {},
    wrong: raw.wrong || [],
    coins: raw.coins || 0,
    inv: raw.inv || {},
    eq: raw.eq || {},
    shield: raw.shield || 0,
    boost: raw.boost || 0,
    lib: raw.lib || [],
    rem: raw.rem || null,
    mail: raw.mail !== false,
    theme: raw.theme || 'auto',
    exd: raw.exd || '',
    skipLogin: raw.skipLogin,
  };
}

function loadLocalStudent(): StudentState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return normalizeStudent(JSON.parse(raw) as Partial<StudentState>);
  } catch {
    return null;
  }
}

export default function App() {
  const [student, setStudent] = useState<StudentState | null>(() => loadLocalStudent());
  // Auth Bearer token is held strictly in React state memory (never localStorage/sessionStorage)
  const [session, setSession] = useState<AuthSession | null>(null);
  const [planQuota, setPlanQuota] = useState<PlanQuota>({ premium: false, left: 15 });
  const [integrations, setIntegrations] = useState<IntegrationStatus | null>(null);
  const [deliveryLogs, setDeliveryLogs] = useState<DeliveryLog[]>([]);

  const [tab, setTab] = useState<TabId>('home');
  const [showSite, setShowSite] = useState(false);
  const [editingOnboarding, setEditingOnboarding] = useState(false);
  const [authScreen, setAuthScreen] = useState<{ open: boolean; linkMode: boolean }>({
    open: false,
    linkMode: false,
  });
  const [preselectedTopic, setPreselectedTopic] = useState('');
  const [isOffline, setIsOffline] = useState(() => !navigator.onLine);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const syncTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 4000);
  }, []);

  // Online/offline listeners
  useEffect(() => {
    const onOffline = () => {
      setIsOffline(true);
      notify('Çevrimdışı mod: Kütüphane ve Yanlış Defteri açık.');
    };
    const onOnline = () => {
      setIsOffline(false);
      notify('Tekrar çevrimiçisin.');
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [notify]);

  // Apply light/dark theme to <html>
  useEffect(() => {
    const pref = student?.theme || 'auto';
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = pref === 'dark' || (pref === 'auto' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [student?.theme]);

  // Fetch integration readiness
  useEffect(() => {
    apiRequest<IntegrationStatus>('/api/integrations/status')
      .then(setIntegrations)
      .catch(() => undefined);
  }, []);

  // Handle checkout return notice in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkoutState = params.get('checkout');
    if (checkoutState === 'success') {
      notify('Ödeme tamamlandı! Mağaza sekmesinden siparişini doğrulayabilirsin.');
      setTab('shop');
    } else if (checkoutState === 'canceled') {
      notify('Ödeme işlemi iptal edildi.');
      setTab('shop');
    }
  }, [notify]);

  // Persist local learning progress and debounce sync to server when signed in
  const updateStudent = useCallback(
    (updater: (prev: StudentState) => StudentState) => {
      setStudent((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        // Check new badges
        const newlyEarned: string[] = [];
        BADGES.forEach((b) => {
          if (!next.bd[b.id] && b.check(next)) {
            next.bd = { ...next.bd, [b.id]: todayStr() };
            next.coins = (next.coins || 0) + 25;
            newlyEarned.push(b.title);
          }
        });
        if (newlyEarned.length > 0) {
          window.setTimeout(() => notify(`Yeni rozet kazandın: ${newlyEarned[0]} (+25 jeton)`), 50);
        }

        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }

        if (session?.token) {
          if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
          const token = session.token;
          syncTimerRef.current = window.setTimeout(() => {
            apiRequest('/api/me/sync', {
              token,
              body: {
                name: next.name,
                grade: next.grade,
                exam: next.exam,
                score: next.score,
                avatar: next.avatar,
                xp: next.xp,
                week: next.week,
                wk: next.wk,
                streak: next.streak,
                last: next.last,
                coins: next.coins,
                shield: next.shield,
                boost: next.boost,
                rem: next.rem,
                mail: next.mail,
                tz: -new Date().getTimezoneOffset(),
                stats: next.stats,
                bd: next.bd,
                cnt: next.cnt,
                wrong: next.wrong,
                done: next.done,
                plan: next.plan,
                eq: next.eq,
                inv: next.inv,
                theme: next.theme,
                exd: next.exd,
              },
            }).catch(() => undefined);
          }, 1200);
        }

        return next;
      });
    },
    [session?.token, notify]
  );

  const refreshAccount = useCallback(async () => {
    if (!session?.token) return;
    try {
      const data = await apiRequest<{
        user: Record<string, unknown>;
        plan: PlanQuota;
        pendingCoins: number;
        deliveryLogs: DeliveryLog[];
      }>('/api/me', { token: session.token });

      setPlanQuota(data.plan);
      setDeliveryLogs(data.deliveryLogs || []);
      setSession((prev) =>
        prev
          ? {
              ...prev,
              email: data.user.email as string | undefined,
              phone: data.user.phone as string | undefined,
              friendCode: data.user.friendCode as string | undefined,
              premiumUntil: data.user.premiumUntil as number | undefined,
              cancelAtPeriodEnd: Boolean(data.user.cancelAtPeriodEnd),
            }
          : prev
      );

      if (data.pendingCoins > 0) {
        const claimed = await apiRequest<{ coins: number }>('/api/me/claim', {
          token: session.token,
          body: {},
        });
        if (claimed.coins > 0) {
          updateStudent((prev) => ({ ...prev, coins: prev.coins + claimed.coins }));
          notify(`+${claimed.coins} jeton hesabına eklendi!`);
        }
      }
    } catch {
      // ignore transient error
    }
  }, [session?.token, updateStudent, notify]);

  useEffect(() => {
    if (session?.token) {
      refreshAccount();
    }
  }, [session?.token, refreshAccount]);

  const addXp = useCallback(
    (rawAmount: number) => {
      if (isOffline || rawAmount <= 0) return;
      updateStudent((prev) => {
        const multiplier = prev.boost > Date.now() ? 2 : 1;
        const gained = rawAmount * multiplier;
        const wkNow = currentWk();
        const today = todayStr();
        const nextWeekXp = prev.wk === wkNow ? (prev.week || 0) + gained : gained;
        const nextDailyXp = prev.dx && prev.dx.d === today ? prev.dx.x + gained : gained;
        return {
          ...prev,
          xp: prev.xp + gained,
          coins: prev.coins + Math.floor(gained / 5),
          wk: wkNow,
          week: nextWeekXp,
          dx: { d: today, x: nextDailyXp },
        };
      });
    },
    [isOffline, updateStudent]
  );

  const completeDailyTask = useCallback(
    (taskKey: 'review' | 'puzzle'): boolean => {
      if (isOffline) return false;
      const today = todayStr();
      let triggered = false;
      updateStudent((prev) => {
        if (prev.done[taskKey] === today) return prev;
        triggered = true;
        let nextStreak = prev.streak;
        let nextShield = prev.shield;
        if (prev.last !== today) {
          const gap = prev.last
            ? Math.round((new Date(today).getTime() - new Date(prev.last).getTime()) / 864e5)
            : 99;
          if (gap === 1) nextStreak += 1;
          else if (gap === 2 && nextShield > 0) {
            nextShield -= 1;
            nextStreak += 1;
            notify('Seri kalkanı serini korudu!');
          } else {
            nextStreak = 1;
          }
        }
        return {
          ...prev,
          streak: nextStreak,
          shield: nextShield,
          last: today,
          done: { ...prev.done, [taskKey]: today },
        };
      });
      if (triggered) addXp(30);
      return triggered;
    },
    [isOffline, updateStudent, addXp, notify]
  );

  const askAiText = useCallback(
    async (prompt: string): Promise<string> => {
      if (isOffline) {
        throw new Error('İnternet yok. Kütüphanenden veya Yanlış Defterinden çalışabilirsin.');
      }
      if (!session?.token || !student) {
        throw new Error('Yapay zeka için giriş yapmalısın.');
      }
      const res = await apiRequest<{ text: string; premium: boolean; left: number | null }>(
        '/api/ai',
        {
          token: session.token,
          body: {
            prompt,
            systemInstruction: buildNovaContext(student),
          },
        }
      );
      setPlanQuota({ premium: res.premium, left: res.left });
      return res.text;
    },
    [isOffline, session?.token, student]
  );

  const askAiJson = useCallback(
    async <T,>(prompt: string, jsonSchema?: Record<string, unknown>): Promise<T> => {
      if (isOffline) {
        throw new Error('İnternet yok. Çevrimdışı modda yeni soru üretilemez.');
      }
      if (!session?.token || !student) {
        throw new Error('Yapay zeka için giriş yapmalısın.');
      }
      const res = await apiRequest<{ text: string; premium: boolean; left: number | null }>(
        '/api/ai',
        {
          token: session.token,
          body: {
            prompt: `${prompt} SADECE geçerli JSON döndür.`,
            systemInstruction: buildNovaContext(student),
            jsonSchema,
          },
        }
      );
      setPlanQuota({ premium: res.premium, left: res.left });
      const match = res.text.match(/[\[{][\s\S]*[\]}]/);
      return JSON.parse(match ? match[0] : res.text) as T;
    },
    [isOffline, session?.token, student]
  );

  // Auth modal/screen (works both from LandingView and workspace)
  if (authScreen.open || (student && !session && !student.skipLogin && !isOffline && !showSite && !editingOnboarding)) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <AuthView
          linkMode={authScreen.linkMode}
          allowBack={authScreen.open}
          existingToken={session?.token || null}
          initialProfile={{
            name: student?.name || 'Kaşif',
            grade: student?.grade || 7,
            exam: student?.exam || 'LGS',
            score: student?.score || '',
          }}
          integrations={integrations}
          onSuccess={(newSession, serverUser) => {
            setSession(newSession);
            setAuthScreen({ open: false, linkMode: false });
            setShowSite(false);
            if (!student || (typeof serverUser.xp === 'number' && serverUser.xp > student.xp)) {
              const merged = normalizeStudent({
                ...(serverUser as Partial<StudentState>),
                lib: student?.lib || [],
                skipLogin: false,
              });
              localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
              setStudent(merged);
            }
            notify('Giriş yapıldı.');
          }}
          onCancel={() => setAuthScreen({ open: false, linkMode: false })}
          onSkip={
            student
              ? () => {
                  updateStudent((prev) => ({ ...prev, skipLogin: true }));
                  setAuthScreen({ open: false, linkMode: false });
                }
              : undefined
          }
        />
      </div>
    );
  }

  // Edit onboarding modal
  if (student && editingOnboarding) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <OnboardingView
          initial={{
            name: student.name,
            grade: student.grade,
            exam: student.exam,
            score: student.score,
          }}
          isEditing={true}
          onCancel={() => setEditingOnboarding(false)}
          onSubmit={(data) => {
            updateStudent((prev) => ({
              ...prev,
              ...data,
              plan: null,
            }));
            setEditingOnboarding(false);
          }}
        />
      </div>
    );
  }

  // Public Website Showcase (first-time visitor or user toggled site view)
  if (!student || showSite) {
    return (
      <LandingView
        hasStudent={Boolean(student)}
        onSubmitOnboarding={(data) => {
          const fresh = normalizeStudent({
            ...data,
            wk: currentWk(),
          });
          localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
          setStudent(fresh);
          setShowSite(false);
        }}
        onEnterWorkspace={() => setShowSite(false)}
        onOpenAuth={() => setAuthScreen({ open: true, linkMode: false })}
      />
    );
  }

  const navItems: { id: TabId; label: string; icon: string }[] = [
    { id: 'home', label: 'Galaksi', icon: '🪐' },
    { id: 'ai', label: 'Nova', icon: '🤖' },
    { id: 'daily', label: 'Günlük', icon: '☄️' },
    { id: 'shop', label: 'Mağaza', icon: '🛍️' },
    { id: 'fr', label: 'Arkadaş', icon: '👥' },
  ];

  const bgGradient =
    student.eq.bg === 'bg1'
      ? 'bg-gradient-to-b from-indigo-50 to-slate-50 dark:from-indigo-950/30 dark:to-slate-950'
      : student.eq.bg === 'bg2'
        ? 'bg-gradient-to-b from-emerald-50 to-slate-50 dark:from-emerald-950/30 dark:to-slate-950'
        : student.eq.bg === 'bg3'
          ? 'bg-gradient-to-b from-amber-50 to-slate-50 dark:from-amber-950/30 dark:to-slate-950'
          : student.eq.bg === 'bg4'
            ? 'bg-gradient-to-b from-sky-50 to-slate-100 dark:from-sky-950/35 dark:to-slate-950'
            : student.eq.bg === 'bg5'
              ? 'bg-gradient-to-b from-orange-50 to-amber-50/40 dark:from-orange-950/30 dark:to-slate-950'
              : 'bg-slate-50 dark:bg-slate-950';

  return (
    <div className={`min-h-screen pb-20 text-slate-900 dark:text-slate-100 md:pb-12 ${bgGradient}`}>
      {/* Three-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setTab('home')}
            className="font-display shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Gezegen Okulu
          </button>

          {/* Zone 2: 5 single-line navigation links */}
          <nav className="hidden items-center gap-6 md:flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`shrink-0 whitespace-nowrap text-sm font-medium transition-colors ${
                  tab === item.id
                    ? 'text-sky-600 underline decoration-2 underline-offset-8 dark:text-sky-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setTab('me')}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                tab === 'me'
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700'
              }`}
            >
              <AvatarBadge avatar={student.avatar} frameId={student.eq.fr} size="xs" />
              <span>Profil</span>
            </button>
          </div>
        </div>
      </header>

      {/* Clean unboxed telemetry/progress strip (Zero-pill discipline) */}
      <div className="border-b border-slate-200/70 bg-white/60 dark:border-slate-800/70 dark:bg-slate-900/40">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 sm:px-6">
          <span className="font-mono tabular-nums">🔥 {student.streak} gün</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">⭐ {student.xp} XP</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">🪙 {student.coins} Jeton</span>
          <span aria-hidden="true">·</span>
          <span>
            {getRankTitle(student.xp)} (Sv.{getLevel(student.xp)})
          </span>
          {planQuota.premium && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">👑 Premium</span>
            </>
          )}
          {student.boost > Date.now() && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-sky-600 dark:text-sky-400">⚡ 2x XP Aktif</span>
            </>
          )}
          {isOffline && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-rose-600 dark:text-rose-400">
                Çevrimdışı
              </span>
            </>
          )}
        </div>
      </div>

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed top-16 left-1/2 z-30 -translate-x-1/2 rounded-xl border border-sky-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 shadow-lg dark:border-sky-800 dark:bg-slate-900 dark:text-slate-100"
        >
          {toastMsg}
        </div>
      )}

      {/* Main Content Container */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {tab === 'home' && (
          <GalaksiView
            student={student}
            isOffline={isOffline}
            onStartTopicInNova={(topicKey) => {
              setPreselectedTopic(topicKey);
              setTab('ai');
            }}
            onRunUnitExam={async (subject) => {
              if (!session) {
                setAuthScreen({ open: true, linkMode: false });
                throw new Error('Ünite sınavı için giriş yapmalısın.');
              }
              const list = (CURRICULUM[student.grade]?.[subject] || '').split('|').join(', ');
              const qs = await askAiJson<QuizQuestion[]>(
                `"${subject} dersinin şu konuları karışık: ${list}" konusundan 10 çoktan seçmeli soru üret. Biçim: [{"q":"soru","o":["A","B","C","D"],"a":0,"e":"kısa açıklama"}]`
              );
              updateStudent((prev) => ({
                ...prev,
                lib: [{ t: 'quiz' as const, title: `${subject} Ünite Sınavı`, d: qs }, ...prev.lib].slice(0, 20),
              }));
              return qs;
            }}
            onRecordQuizResult={(topicKey, res, isUnitExam) => {
              updateStudent((prev) => {
                const prevStat = prev.stats[topicKey] || { c: 0, t: 0 };
                return {
                  ...prev,
                  cnt: {
                    ...prev.cnt,
                    q: prev.cnt.q + 1,
                    ok: prev.cnt.ok + res.score,
                    perfect: prev.cnt.perfect + (res.perfect ? 1 : 0),
                    exam: prev.cnt.exam + (isUnitExam && res.bonusTriggered ? 1 : 0),
                  },
                  stats: {
                    ...prev.stats,
                    [topicKey]: {
                      c: prevStat.c + res.score,
                      t: prevStat.t + res.totalAnswered,
                    },
                  },
                };
              });
              addXp(res.xpEarned);
            }}
            onAddWrongQuestion={(q) => {
              updateStudent((prev) => {
                if (prev.wrong.some((w) => w.q === q.q)) return prev;
                const nextWrong = [...prev.wrong, { q: q.q, o: q.o, a: q.a, e: q.e }].slice(-40);
                return { ...prev, wrong: nextWrong };
              });
            }}
          />
        )}

        {tab === 'ai' && (
          <NovaView
            student={student}
            session={session}
            planQuota={planQuota}
            preselectedTopic={preselectedTopic}
            isOffline={isOffline}
            onClearPreselected={() => setPreselectedTopic('')}
            onOpenAuth={() => setAuthScreen({ open: true, linkMode: false })}
            onOpenShop={() => setTab('shop')}
            onAskAiText={askAiText}
            onAskAiJson={askAiJson}
            onSaveLibrary={(item: LibraryItem) => {
              updateStudent((prev) => ({
                ...prev,
                lib: [{ ...item, title: item.title.slice(0, 40) }, ...prev.lib].slice(0, 20),
              }));
            }}
            onRemoveLibrary={(idx) => {
              updateStudent((prev) => ({
                ...prev,
                lib: prev.lib.filter((_, i) => i !== idx),
              }));
            }}
            onIncrementPdfCount={() => {
              updateStudent((prev) => ({
                ...prev,
                cnt: { ...prev.cnt, pdf: prev.cnt.pdf + 1 },
              }));
            }}
            onAddXp={addXp}
            onRecordQuizResult={(topicKey, res) => {
              updateStudent((prev) => {
                const nextStats = { ...prev.stats };
                if (topicKey) {
                  const st = nextStats[topicKey] || { c: 0, t: 0 };
                  nextStats[topicKey] = { c: st.c + res.score, t: st.t + res.totalAnswered };
                }
                return {
                  ...prev,
                  cnt: {
                    ...prev.cnt,
                    q: prev.cnt.q + 1,
                    ok: prev.cnt.ok + res.score,
                    perfect: prev.cnt.perfect + (res.perfect ? 1 : 0),
                  },
                  stats: nextStats,
                };
              });
              addXp(res.xpEarned);
            }}
            onAddWrongQuestion={(q) => {
              updateStudent((prev) => {
                if (prev.wrong.some((w) => w.q === q.q)) return prev;
                return {
                  ...prev,
                  wrong: [...prev.wrong, { q: q.q, o: q.o, a: q.a, e: q.e }].slice(-40),
                };
              });
            }}
            onCompleteCards={(knownCount) => {
              updateStudent((prev) => ({
                ...prev,
                cnt: { ...prev.cnt, card: prev.cnt.card + 1 },
              }));
              addXp(knownCount * 5 + 10);
            }}
          />
        )}

        {tab === 'daily' && (
          <DailyView
            student={student}
            isOffline={isOffline}
            onStartDailyReview={async (topicKey) => {
              if (!session) {
                setAuthScreen({ open: true, linkMode: false });
                throw new Error('Günlük tekrar için giriş yapmalısın.');
              }
              return askAiJson<QuizQuestion[]>(
                `"${topicKey}" konusundan 5 çoktan seçmeli soru üret. Biçim: [{"q":"soru","o":["A","B","C","D"],"a":0,"e":"kısa açıklama"}]`
              );
            }}
            onCompleteDailyTask={completeDailyTask}
            onSolvePuzzle={() => {
              updateStudent((prev) => ({
                ...prev,
                cnt: { ...prev.cnt, puz: prev.cnt.puz + 1 },
              }));
            }}
            onTogglePlanTask={(dayIdx, taskIdx) => {
              updateStudent((prev) => {
                if (!prev.plan) return prev;
                const days = prev.plan.days.map((day, dI) =>
                  dI === dayIdx
                    ? day.map((t, tI) => (tI === taskIdx ? { ...t, d: 1 } : t))
                    : day
                );
                return { ...prev, plan: { ...prev.plan, days } };
              });
              playFeedbackTone(true);
              addXp(10);
            }}
            onEnsurePlan={() => {
              updateStudent((prev) => {
                const topics = getTopicsForGrade(prev.grade);
                const weak = topics.filter((x) => {
                  const st = prev.stats[x.k];
                  return st && st.t >= 3 && st.c / st.t < 0.6;
                });
                const uniqueKeys = [
                  ...new Set([...weak, ...topics].map((x) => x.k)),
                ];
                const days = Array.from({ length: 7 }, (_, i) =>
                  [0, 1].map((j) => ({
                    k: uniqueKeys[(i * 2 + j) % uniqueKeys.length],
                    d: 0,
                  }))
                );
                return { ...prev, plan: { wk: currentWk(), days } };
              });
            }}
            onRecordFocusMinutes={(minutes) => {
              updateStudent((prev) => ({
                ...prev,
                cnt: { ...prev.cnt, min: prev.cnt.min + minutes },
              }));
              addXp(minutes);
              notify(`Odak tamamlandı! +${minutes} XP`);
            }}
            onFixWrongQuestion={(q) => {
              updateStudent((prev) => ({
                ...prev,
                wrong: prev.wrong.filter((w) => w.q !== q.q),
                cnt: { ...prev.cnt, fix: prev.cnt.fix + 1 },
              }));
            }}
            onAddWrongQuestion={(q) => {
              updateStudent((prev) => {
                if (prev.wrong.some((w) => w.q === q.q)) return prev;
                return {
                  ...prev,
                  wrong: [...prev.wrong, { q: q.q, o: q.o, a: q.a, e: q.e }].slice(-40),
                };
              });
            }}
            onRecordQuizResult={(topicKey, res) => {
              updateStudent((prev) => {
                const nextStats = { ...prev.stats };
                if (topicKey) {
                  const st = nextStats[topicKey] || { c: 0, t: 0 };
                  nextStats[topicKey] = { c: st.c + res.score, t: st.t + res.totalAnswered };
                }
                return {
                  ...prev,
                  cnt: {
                    ...prev.cnt,
                    q: prev.cnt.q + 1,
                    ok: prev.cnt.ok + res.score,
                    perfect: prev.cnt.perfect + (res.perfect ? 1 : 0),
                  },
                  stats: nextStats,
                };
              });
              addXp(res.xpEarned);
            }}
          />
        )}

        {tab === 'shop' && (
          <ShopView
            student={student}
            session={session}
            planQuota={planQuota}
            onOpenAuth={() => setAuthScreen({ open: true, linkMode: false })}
            onBuyBooster={(kind) => {
              const price = kind === 'shield' ? 100 : 80;
              if (student.coins < price) {
                notify('Yetersiz jeton.');
                return;
              }
              playFeedbackTone(true);
              updateStudent((prev) => ({
                ...prev,
                coins: prev.coins - price,
                shield: kind === 'shield' ? prev.shield + 1 : prev.shield,
                boost:
                  kind === 'boost'
                    ? Math.max(Date.now(), prev.boost) + 30 * 60 * 1000
                    : prev.boost,
              }));
              notify(kind === 'shield' ? 'Seri Kalkanı alındı!' : '2x XP (30 dk) aktif edildi!');
            }}
            onBuyOrEquipCosmetic={(id) => {
              const item = SHOP_COSMETICS.find((x) => x[0] === id);
              if (!item) return;
              const [, kind, title, , price] = item;
              if (!student.inv[id]) {
                if (student.coins < price) {
                  notify('Yetersiz jeton.');
                  return;
                }
                playFeedbackTone(true);
                updateStudent((prev) => ({
                  ...prev,
                  coins: prev.coins - price,
                  inv: { ...prev.inv, [id]: 1 },
                  eq: kind !== 'av' ? { ...prev.eq, [kind]: id } : prev.eq,
                }));
                notify(`${title} satın alındı!`);
              } else if (kind !== 'av') {
                updateStudent((prev) => ({
                  ...prev,
                  eq: { ...prev.eq, [kind]: prev.eq[kind] === id ? '' : id },
                }));
              }
            }}
            onRefreshAccount={refreshAccount}
            onNotify={notify}
          />
        )}

        {tab === 'fr' && (
          <FriendsView
            student={student}
            session={session}
            onOpenAuth={() => setAuthScreen({ open: true, linkMode: false })}
            onAskAiJson={(prompt) => askAiJson(prompt)}
            onAddXp={addXp}
            onFriendAdded={(fid) => {
              updateStudent((prev) => ({
                ...prev,
                friends: prev.friends.includes(fid) ? prev.friends : [...prev.friends, fid],
              }));
            }}
          />
        )}

        {tab === 'me' && (
          <ProfileView
            student={student}
            session={session}
            integrations={integrations}
            deliveryLogs={deliveryLogs}
            onUpdateStudent={(patch) => updateStudent((prev) => ({ ...prev, ...patch }))}
            onUpdateSession={(nextSession) => setSession(nextSession)}
            onEditOnboarding={() => setEditingOnboarding(true)}
            onOpenAuth={(linkMode = false) => setAuthScreen({ open: true, linkMode })}
            onLogout={() => {
              googleSignOut().catch(() => undefined);
              setSession(null);
              updateStudent((prev) => ({ ...prev, skipLogin: true }));
              notify('Çıkış yapıldı.');
            }}
            onDeleteAccount={async () => {
              if (session?.token) {
                try {
                  await apiRequest('/api/me/delete', { token: session.token, body: {} });
                } catch {
                  // ignore
                }
              }
              setSession(null);
              updateStudent((prev) => ({ ...prev, skipLogin: true }));
              notify('Hesabın sunucudan silindi.');
            }}
            onOpenSite={() => setShowSite(true)}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="mx-auto mt-6 hidden max-w-6xl items-center justify-between border-t border-slate-200/80 px-6 py-5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 md:flex">
        <span>Gezegen Okulu · Öğrenci ve Veli Öğrenme Platformu</span>
        <button
          type="button"
          onClick={() => setShowSite(true)}
          className="font-semibold text-slate-700 hover:text-sky-600 dark:text-slate-300 dark:hover:text-sky-400"
        >
          Tanıtım Sitesini Görüntüle
        </button>
      </footer>

      {/* Mobile Bottom Navigation (within 15% sticky height cap) */}
      <nav className="fixed right-0 bottom-0 left-0 z-20 flex items-center justify-around border-t border-slate-200 bg-white/95 py-1.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 md:hidden">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`flex flex-col items-center rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
              tab === item.id
                ? 'text-sky-600 dark:text-sky-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="text-base">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
