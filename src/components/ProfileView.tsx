import React, { useState } from 'react';
import {
  Award,
  Bell,
  Copy,
  LogOut,
  Mail,
  Send,
  Smartphone,
  Trash2,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Shuffle,
  Lock,
  Globe,
} from 'lucide-react';
import {
  AVATAR_ACCESSORIES,
  AVATAR_CATALOG,
  AVATAR_CATEGORIES,
  AVATAR_PATTERNS,
  BADGES,
  buildParentReport,
  COLORS,
  formatGrade,
  getLevel,
  getRankTitle,
  SHOP_COSMETICS,
  type AvatarCategory,
  type AvatarOption,
} from '../data/curriculum.ts';
import { AvatarBadge } from './AvatarBadge.tsx';
import { BitmojiBuilder } from './BitmojiBuilder.tsx';
import { DEFAULT_BITMOJI } from '../data/bitmojiCatalog.ts';
import { apiRequest } from '../lib/api.ts';
import { googleSignInForGmail } from '../lib/googleWorkspace.ts';
import type {
  AuthSession,
  DeliveryLog,
  IntegrationStatus,
  StudentState,
} from '../types/app.ts';

interface ProfileViewProps {
  student: StudentState;
  session: AuthSession | null;
  integrations: IntegrationStatus | null;
  deliveryLogs: DeliveryLog[];
  onUpdateStudent: (patch: Partial<StudentState>) => void;
  onUpdateSession: (next: AuthSession) => void;
  onEditOnboarding: () => void;
  onOpenAuth: (linkMode?: boolean) => void;
  onLogout: () => void;
  onDeleteAccount: () => Promise<void>;
  onOpenSite?: () => void;
  onNotify: (msg: string) => void;
}

export function ProfileView({
  student,
  session,
  integrations,
  deliveryLogs,
  onUpdateStudent,
  onUpdateSession,
  onEditOnboarding,
  onOpenAuth,
  onLogout,
  onDeleteAccount,
  onOpenSite,
  onNotify,
}: ProfileViewProps) {
  const [avatarCat, setAvatarCat] = useState<'all' | AvatarCategory>('all');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState(false);
  const [parentEmail, setParentEmail] = useState(session?.email || '');
  const [sendingState, setSendingState] = useState<string | null>(null);
  const [pendingEmailConfirm, setPendingEmailConfirm] = useState<{
    title: string;
    recipient: string;
    detail: string;
    run: () => Promise<void>;
  } | null>(null);

  const reportText = buildParentReport(student);
  const shopAvatars: AvatarOption[] = SHOP_COSMETICS.filter(
    (x) => x[1] === 'av' && student.inv[x[0]]
  ).map((x) => ({
    emoji: x[3],
    label: `${x[2]} (Mağaza)`,
    reqXp: 0,
    category: 'cosmic' as const,
  }));
  const allAvatars: AvatarOption[] = [...AVATAR_CATALOG, ...shopAvatars];
  const filteredAvatars =
    avatarCat === 'all' ? allAvatars : allAvatars.filter((a) => a.category === avatarCat);
  const unlockedAvatars = allAvatars.filter((a) => student.xp >= a.reqXp);
  const unlockedAccessories = AVATAR_ACCESSORIES.filter((a) => student.xp >= a.reqXp);
  const activeAvatarMeta = allAvatars.find((a) => a.emoji === student.avatar.e);
  const ownedFrames = SHOP_COSMETICS.filter((x) => x[1] === 'fr' && student.inv[x[0]]);

  const handleRandomAvatar = () => {
    if (unlockedAvatars.length === 0) return;
    const pool =
      unlockedAvatars.length > 1
        ? unlockedAvatars.filter((a) => a.emoji !== student.avatar.e)
        : unlockedAvatars;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const colorPick = COLORS[Math.floor(Math.random() * COLORS.length)];
    const patPick = AVATAR_PATTERNS[Math.floor(Math.random() * AVATAR_PATTERNS.length)];
    const accPick = unlockedAccessories[Math.floor(Math.random() * unlockedAccessories.length)];
    onUpdateStudent({
      avatar: {
        e: pick.emoji,
        c: colorPick,
        pat: patPick.id,
        acc: accPick?.emoji || undefined,
      },
    });
  };

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Kopyalama başarısız oldu.');
    }
  };

  const handleConnectGmail = async () => {
    if (!session?.token) {
      onOpenAuth(false);
      return;
    }
    setSendingState('connect_gmail');
    try {
      const { accessToken } = await googleSignInForGmail();
      const res = await apiRequest<{
        token: string;
        user: { email?: string; phone?: string };
      }>('/api/auth/google', {
        token: session.token,
        body: { accessToken },
      });
      onUpdateSession({
        ...session,
        token: res.token,
        email: res.user.email || session.email,
        gmailAccessToken: accessToken,
      });
      if (!parentEmail && res.user.email) {
        setParentEmail(res.user.email);
      }
      onNotify('Gmail hesabı başarıyla bağlandı.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gmail bağlanamadı.');
    } finally {
      setSendingState(null);
    }
  };

  const executeSendReminder = async (channel: 'email' | 'sms') => {
    if (!session?.token) return;
    setSendingState(`rem_${channel}`);
    try {
      const res = await apiRequest<{ provider: string }>('/api/me/send-reminder', {
        token: session.token,
        extraHeaders:
          channel === 'email' && session.gmailAccessToken
            ? { 'x-gmail-access-token': session.gmailAccessToken }
            : undefined,
        body: { channel },
      });
      onNotify(
        channel === 'email'
          ? `Hatırlatma e-postası (${res.provider}) gönderildi.`
          : `Hatırlatma SMS'i (${res.provider}) gönderildi.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Hatırlatma gönderilemedi.');
    } finally {
      setSendingState(null);
    }
  };

  const handleSendReminder = (channel: 'email' | 'sms') => {
    if (!session?.token) {
      onOpenAuth();
      return;
    }
    if (channel === 'email' && session.gmailAccessToken) {
      setPendingEmailConfirm({
        title: 'Gmail ile Hatırlatma Gönder',
        recipient: session.email || 'Kayıtlı e-posta adresin',
        detail: 'Bağlı Gmail hesabın üzerinden çalışma hatırlatma e-postası gönderilecek.',
        run: () => executeSendReminder('email'),
      });
      return;
    }
    executeSendReminder(channel);
  };

  const executeSendParentReport = async (recipientEmail: string) => {
    if (!session?.token) return;
    setSendingState('parent_report');
    try {
      const res = await apiRequest<{ provider: string }>('/api/me/send-parent-report', {
        token: session.token,
        extraHeaders: session.gmailAccessToken
          ? { 'x-gmail-access-token': session.gmailAccessToken }
          : undefined,
        body: { recipientEmail, reportText },
      });
      onNotify(`Ebeveyn raporu e-posta ile gönderildi (${res.provider}).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Rapor e-postası gönderilemedi.');
    } finally {
      setSendingState(null);
    }
  };

  const handleSendParentReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.token) {
      onOpenAuth();
      return;
    }
    const cleanEmail = parentEmail.trim();
    if (!cleanEmail) return;
    if (session.gmailAccessToken) {
      setPendingEmailConfirm({
        title: 'Gmail ile Ebeveyn Raporu Gönder',
        recipient: cleanEmail,
        detail: `${student.name} için hazırlanan güncel gelişim raporu bağlı Gmail hesabın üzerinden gönderilecek.`,
        run: () => executeSendParentReport(cleanEmail),
      });
      return;
    }
    executeSendParentReport(cleanEmail);
  };

  return (
    <>
      {pendingEmailConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {pendingEmailConfirm.title}
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {pendingEmailConfirm.detail}
            </p>
            <div className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Alıcı: <strong>{pendingEmailConfirm.recipient}</strong>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingEmailConfirm(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={async () => {
                  const action = pendingEmailConfirm.run;
                  setPendingEmailConfirm(null);
                  await action();
                }}
                className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
              >
                Onayla ve Gönder
              </button>
            </div>
          </div>
        </div>
      )}
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Column: Avatar, Badges, Settings */}
      <div className="space-y-5 lg:col-span-7">
        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <AvatarBadge avatar={student.avatar} frameId={student.eq.fr} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {student.name}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {getRankTitle(student.xp)} · Seviye {getLevel(student.xp)} · {student.xp} XP ·{' '}
              {formatGrade(student.grade)}
              {student.score ? ` · ${student.exam}: ${student.score}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onOpenSite && (
              <button
                type="button"
                onClick={onOpenSite}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                <Globe className="h-3.5 w-3.5" />
                Tanıtım Sitesi
              </button>
            )}
            <button
              type="button"
              onClick={onEditOnboarding}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              Düzenle
            </button>
          </div>
        </div>

        {/* Badges */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
            <Award className="h-4 w-4 text-amber-500" />
            Rozetler ({Object.keys(student.bd).length} / {BADGES.length})
          </h3>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {BADGES.map((b) => {
              const earned = Boolean(student.bd[b.id]);
              return (
                <div
                  key={b.id}
                  className={`rounded-xl border p-3 text-center ${
                    earned
                      ? 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60'
                      : 'border-slate-100 opacity-45 grayscale dark:border-slate-800'
                  }`}
                >
                  <div className="text-2xl">{b.icon}</div>
                  <div className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {b.title}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{b.desc}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Avatar & Bitmoji Studio */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Karakter, Avatar ve Görünüm
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {(student.avatar.mode === 'bitmoji' || (student.avatar.bit && student.avatar.mode !== 'emoji'))
                  ? 'Kişisel karakter modun aktif'
                  : `Seçili emoji: ${activeAvatarMeta?.label || 'Özel Avatar'} · Açık: ${unlockedAvatars.length}/${allAvatars.length}`}
              </p>
            </div>

            <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() =>
                  onUpdateStudent({
                    avatar: {
                      ...student.avatar,
                      mode: 'bitmoji',
                      bit: student.avatar.bit || DEFAULT_BITMOJI,
                    },
                  })
                }
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  student.avatar.mode === 'bitmoji' ||
                  (student.avatar.bit && student.avatar.mode !== 'emoji')
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Karakter Tasarla
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateStudent({
                    avatar: {
                      ...student.avatar,
                      mode: 'emoji',
                    },
                  })
                }
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  student.avatar.mode === 'emoji' ||
                  (!student.avatar.bit && student.avatar.mode !== 'bitmoji')
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Hazır Emoji ({allAvatars.length})
              </button>
            </div>
          </div>

          {student.avatar.mode === 'bitmoji' ||
          (student.avatar.bit && student.avatar.mode !== 'emoji') ? (
            <BitmojiBuilder
              avatar={student.avatar}
              frameId={student.eq.fr}
              onChange={(nextBit) =>
                onUpdateStudent({
                  avatar: {
                    ...student.avatar,
                    mode: 'bitmoji',
                    bit: nextBit,
                  },
                })
              }
            />
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {AVATAR_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setAvatarCat(cat.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        avatarCat === cat.id
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleRandomAvatar}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Rastgele
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {filteredAvatars.map((item) => {
                  const locked = student.xp < item.reqXp;
                  const selected = student.avatar.e === item.emoji;
                  return (
                    <button
                      key={`${item.category}-${item.emoji}-${item.label}`}
                      type="button"
                      disabled={locked}
                      title={locked ? `${item.label} (${item.reqXp} XP ile açılır)` : item.label}
                      onClick={() =>
                        onUpdateStudent({
                          avatar: { ...student.avatar, mode: 'emoji', e: item.emoji },
                        })
                      }
                      className={`relative flex flex-col items-center justify-center rounded-xl border px-1.5 py-2 transition ${
                        selected
                          ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-500/30 dark:bg-sky-950/40'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600'
                      } disabled:cursor-not-allowed disabled:opacity-55`}
                    >
                      <span className={`text-2xl leading-none ${locked ? 'opacity-45 grayscale' : ''}`}>
                        {item.emoji}
                      </span>
                      <span className="mt-1 max-w-full truncate text-[10px] font-medium text-slate-600 dark:text-slate-300">
                        {locked ? `${item.reqXp} XP` : item.label}
                      </span>
                      {locked && (
                        <Lock className="absolute top-1.5 right-1.5 h-2.5 w-2.5 text-slate-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Arka Plan Rengi ({COLORS.length} seçenek)
            </div>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Renk ${c}`}
                  title={c}
                  onClick={() => onUpdateStudent({ avatar: { ...student.avatar, c } })}
                  className={`h-8 w-8 rounded-lg transition ${
                    student.avatar.c === c
                      ? 'scale-105 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Aksesuar / Rozet Süsü ({unlockedAccessories.length}/{AVATAR_ACCESSORIES.length} açık)
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {AVATAR_ACCESSORIES.map((acc) => {
                const locked = student.xp < acc.reqXp;
                const selected = (student.avatar.acc || '') === acc.emoji;
                return (
                  <button
                    key={acc.label}
                    type="button"
                    disabled={locked}
                    title={locked ? `${acc.label} (${acc.reqXp} XP ile açılır)` : acc.label}
                    onClick={() => {
                      const nextAvatar = { ...student.avatar };
                      if (acc.emoji) {
                        nextAvatar.acc = acc.emoji;
                      } else {
                        delete nextAvatar.acc;
                      }
                      onUpdateStudent({ avatar: nextAvatar });
                    }}
                    className={`relative flex flex-col items-center justify-center rounded-xl border px-1 py-2 transition ${
                      selected
                        ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-500/30 dark:bg-sky-950/40'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    <span className={`text-lg leading-none ${locked ? 'opacity-45 grayscale' : ''}`}>
                      {acc.emoji || '∅'}
                    </span>
                    <span className="mt-1 max-w-full truncate text-[10px] font-medium text-slate-600 dark:text-slate-300">
                      {locked ? `${acc.reqXp} XP` : acc.label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Arka Plan Deseni ({AVATAR_PATTERNS.length} stil)
            </div>
            <div className="flex flex-wrap gap-2">
              {AVATAR_PATTERNS.map((pat) => {
                const active = (student.avatar.pat || 'solid') === pat.id;
                return (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() =>
                      onUpdateStudent({ avatar: { ...student.avatar, pat: pat.id } })
                    }
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {pat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Çerçeve Stili
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const { fr: _removed, ...restEq } = student.eq;
                  onUpdateStudent({ eq: restEq });
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  !student.eq.fr
                    ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Standart
              </button>
              {ownedFrames.map(([id, , title, icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    onUpdateStudent({ eq: { ...student.eq, fr: id } })
                  }
                  className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    student.eq.fr === id
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{icon}</span>
                  <span>{title}</span>
                </button>
              ))}
              {ownedFrames.length === 0 && (
                <span className="self-center text-xs text-slate-500 dark:text-slate-400">
                  Mağazadan Altın, Neon, Gökkuşağı, Kozmik veya Zümrüt çerçeve açabilirsin.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Settings & Reminders */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-slate-100">
            Çalışma Ayarları ve Hatırlatmalar
          </h3>
          <div className="space-y-4">
            <div>
              <label
                htmlFor="prof-exd"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Sınav Tarihi (geri sayım için)
              </label>
              <input
                id="prof-exd"
                type="date"
                value={student.exd || ''}
                onChange={(e) => onUpdateStudent({ exd: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Günlük Hatırlatma Saati
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="time"
                  value={student.rem?.t || '19:00'}
                  onChange={(e) =>
                    onUpdateStudent({
                      rem: {
                        on: Boolean(student.rem?.on),
                        t: e.target.value,
                        last: student.rem?.last || '',
                      },
                    })
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const nextOn = !student.rem?.on;
                    if (nextOn && 'Notification' in window) {
                      try {
                        await Notification.requestPermission();
                      } catch {
                        // ignore
                      }
                    }
                    onUpdateStudent({
                      rem: {
                        on: nextOn,
                        t: student.rem?.t || '19:00',
                        last: student.rem?.last || '',
                      },
                    });
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold ${
                    student.rem?.on
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Bell className="h-3.5 w-3.5" />
                  {student.rem?.on ? 'Hatırlatma Açık' : 'Hatırlatmayı Aç'}
                </button>
              </div>
              {session && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={sendingState === 'rem_email' || !session.email}
                    onClick={() => handleSendReminder('email')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Şimdi E-posta Hatırlatması Gönder
                  </button>
                  <button
                    type="button"
                    disabled={sendingState === 'rem_sms' || !session.phone}
                    onClick={() => handleSendReminder('sms')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Şimdi SMS Hatırlatması Gönder
                  </button>
                </div>
              )}
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Görünüm Teması
              </span>
              <div className="inline-flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {(
                  [
                    ['auto', 'Otomatik'],
                    ['light', '☀️ Açık'],
                    ['dark', '🌙 Koyu'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onUpdateStudent({ theme: val })}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      student.theme === val
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Account, Parent Report, Service Readiness */}
      <div className="space-y-5 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
            <UserCheck className="h-4 w-4 text-sky-600" />
            Hesap ve Bildirim Kanalları
          </h3>

          {session ? (
            <div className="space-y-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <div>E-posta: {session.email || 'Bağlı değil'}</div>
                <div className="mt-1">Telefon: {session.phone || 'Bağlı değil'}</div>
                <div className="mt-1">
                  Gmail Gönderimi:{' '}
                  {session.gmailAccessToken ? 'Bağlı (Aktif)' : 'Bağlı değil'}
                </div>
              </div>

              {!session.gmailAccessToken && (
                <button
                  type="button"
                  disabled={sendingState === 'connect_gmail'}
                  onClick={handleConnectGmail}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200"
                >
                  {sendingState === 'connect_gmail' ? 'Bağlanıyor...' : 'Google ile Gmail Bağla'}
                </button>
              )}

              {!session.email && (
                <button
                  type="button"
                  onClick={() => onOpenAuth(true)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Kod ile E-posta Bağla
                </button>
              )}

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={student.mail !== false}
                  onChange={(e) => onUpdateStudent({ mail: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600"
                />
                <span>Hatırlatmaları e-postayla da gönder</span>
              </label>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Çıkış Yap
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!confirmDelete) {
                      setConfirmDelete(true);
                      return;
                    }
                    onDeleteAccount();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {confirmDelete ? 'Emin misin? Tekrar bas' : 'Hesabımı Sil'}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <p className="mb-3 text-xs text-slate-600 dark:text-slate-400">
                Giriş yaparak yapay zekayı kullanabilir, verilerini eşitleyebilir ve ödeme/bildirim
                özelliklerini açabilirsin.
              </p>
              <button
                type="button"
                onClick={() => onOpenAuth(false)}
                className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
              >
                Giriş Yap
              </button>
            </div>
          )}
        </div>

        {/* Parent Report */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-2 text-base font-bold text-slate-900 dark:text-slate-100">
            👨‍👩‍👧 Ebeveyn Raporu
          </h3>
          <textarea
            readOnly
            rows={8}
            value={reportText}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          />
          <button
            type="button"
            onClick={handleCopyReport}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? 'Kopyalandı' : 'Raporu Kopyala'}
          </button>

          {session && (
            <form onSubmit={handleSendParentReport} className="mt-3 flex gap-2">
              <input
                type="email"
                value={parentEmail}
                onChange={(e) => setParentEmail(e.target.value)}
                placeholder="Veli e-posta adresi"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="submit"
                disabled={sendingState === 'parent_report'}
                className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                Gönder
              </button>
            </form>
          )}
        </div>

        {/* Read-only Integration Readiness */}
        {integrations && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-base font-bold text-slate-900 dark:text-slate-100">
              Dış Servis Bağlantı Durumu
            </h3>
            <div className="space-y-2 text-xs">
              {[
                {
                  label: 'Nova AI (Gemini)',
                  ok: integrations.gemini.configured,
                  detail: integrations.gemini.configured ? 'Aktif' : 'GEMINI_API_KEY eksik',
                },
                {
                  label: 'E-posta / Gmail',
                  ok: Boolean(integrations.email.configured || session?.gmailAccessToken),
                  detail: session?.gmailAccessToken
                    ? 'Gmail API (Bağlı)'
                    : integrations.email.configured
                      ? `Sağlayıcı: ${integrations.email.provider}`
                      : 'Google ile Gmail bağlayın',
                },
                {
                  label: 'SMS Bildirimi',
                  ok: integrations.sms.configured,
                  detail: integrations.sms.configured
                    ? `Sağlayıcı: ${integrations.sms.provider}`
                    : 'Twilio / Özel SMS anahtarı eksik',
                },
                {
                  label: 'Ödeme Altyapısı',
                  ok:
                    integrations.payment.activeProvider === 'iyzico'
                      ? integrations.payment.iyzico.configured
                      : integrations.payment.stripe.configured,
                  detail:
                    integrations.payment.activeProvider === 'iyzico'
                      ? integrations.payment.iyzico.configured
                        ? 'iyzico aktif'
                        : 'iyzico anahtarları eksik'
                      : integrations.payment.stripe.configured
                        ? `Stripe aktif (Webhook: ${integrations.payment.stripe.webhookConfigured ? 'var' : 'eksik'})`
                        : 'STRIPE_SECRET_KEY eksik',
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60"
                >
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {row.label}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      row.ok
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {row.ok ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5" />
                    )}
                    {row.detail}
                  </span>
                </div>
              ))}
            </div>

            {deliveryLogs.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Son Bildirim Kayıtları
                </div>
                <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                  {deliveryLogs.slice(0, 5).map((log) => (
                    <div key={log.id} className="flex items-center justify-between">
                      <span>
                        {log.channel.toUpperCase()} · {log.recipientMasked} · {log.template}
                      </span>
                      <span className="font-mono font-semibold">{log.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
    </>
  );
}
