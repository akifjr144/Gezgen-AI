import React, { useEffect, useState } from 'react';
import { Mail, Smartphone, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { googleSignInForGmail } from '../lib/googleWorkspace.ts';
import type { AuthSession, IntegrationStatus } from '../types/app.ts';

interface AuthViewProps {
  linkMode?: boolean;
  allowBack?: boolean;
  existingToken?: string | null;
  initialProfile?: { name: string; grade: number; exam: string; score: string };
  integrations: IntegrationStatus | null;
  onSuccess: (session: AuthSession, serverUser: Record<string, unknown>) => void;
  onSkip?: () => void;
  onCancel?: () => void;
}

export function AuthView({
  linkMode = false,
  allowBack = false,
  existingToken = null,
  initialProfile,
  integrations,
  onSuccess,
  onSkip,
  onCancel,
}: AuthViewProps) {
  const [channel, setChannel] = useState<'email' | 'phone'>('email');
  const [target, setTarget] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      setFeedback({ type: 'err', text: 'Devam etmek için aydınlatma ve izin onay kutusunu işaretle.' });
      return;
    }
    const cleanTarget = target.trim();
    if (!cleanTarget) {
      setFeedback({
        type: 'err',
        text: channel === 'email' ? 'E-posta adresini gir.' : 'Telefon numaranı gir.',
      });
      return;
    }

    setLoading(true);
    setFeedback(null);
    try {
      const endpoint = channel === 'email' ? '/api/auth/email/start' : '/api/auth/phone/start';
      const payload = channel === 'email' ? { email: cleanTarget } : { phone: cleanTarget };
      const res = await apiRequest<{
        delivered: boolean;
        provider: string;
        targetMasked: string;
      }>(endpoint, { body: payload, token: existingToken });

      setSent(true);
      setCooldown(60);
      setFeedback({
        type: 'ok',
        text:
          channel === 'email'
            ? `6 haneli kod ${res.targetMasked} adresine (${res.provider}) gönderildi. Gelen kutunu ve spam klasörünü kontrol et.`
            : `6 haneli kod ${res.targetMasked} numarasına (${res.provider}) SMS ile gönderildi.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Doğrulama kodu gönderilemedi.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setFeedback({ type: 'err', text: '6 haneli doğrulama kodunu eksiksiz gir.' });
      return;
    }

    setLoading(true);
    setFeedback(null);
    try {
      const endpoint = channel === 'email' ? '/api/auth/email/verify' : '/api/auth/phone/verify';
      const payload =
        channel === 'email'
          ? { email: target.trim(), code: cleanCode, initialProfile }
          : { phone: target.trim(), code: cleanCode, initialProfile };

      const res = await apiRequest<{
        token: string;
        user: {
          id: string;
          email?: string;
          phone?: string;
          friendCode?: string;
          premiumUntil?: number;
          cancelAtPeriodEnd?: boolean;
        };
      }>(endpoint, { body: payload, token: existingToken });

      onSuccess(
        {
          token: res.token,
          userId: res.user.id,
          email: res.user.email,
          phone: res.user.phone,
          friendCode: res.user.friendCode,
          premiumUntil: res.user.premiumUntil,
          cancelAtPeriodEnd: res.user.cancelAtPeriodEnd,
        },
        res.user
      );
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Kod doğrulanamadı.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const { accessToken } = await googleSignInForGmail();
      const res = await apiRequest<{
        token: string;
        user: {
          id: string;
          email?: string;
          phone?: string;
          friendCode?: string;
          premiumUntil?: number;
          cancelAtPeriodEnd?: boolean;
        };
      }>('/api/auth/google', {
        token: existingToken,
        body: { accessToken, initialProfile },
      });

      onSuccess(
        {
          token: res.token,
          userId: res.user.id,
          email: res.user.email,
          phone: res.user.phone,
          friendCode: res.user.friendCode,
          premiumUntil: res.user.premiumUntil,
          cancelAtPeriodEnd: res.user.cancelAtPeriodEnd,
          gmailAccessToken: accessToken,
        },
        res.user
      );
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Google ile giriş tamamlanamadı.',
      });
    } finally {
      setLoading(false);
    }
  };

  const providerReady =
    channel === 'email'
      ? Boolean(integrations?.email.configured || integrations?.email.gmailOAuthSupported)
      : integrations?.sms.configured;

  return (
    <div className="mx-auto max-w-xl py-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-3xl dark:bg-sky-950/60">
            🪐
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {linkMode ? 'İletişim Bilgisi Bağla' : 'Hesabına Giriş Yap'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            E-posta (Gmail dahil) veya telefon numaranla tek kullanımlık 6 haneli kod alarak giriş yap.
          </p>
        </div>

        <div className="mb-5">
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <svg className="h-5 w-5" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
            </svg>
            <span>Google ile Giriş Yap (Gmail Bağlantılı)</span>
          </button>

          <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            <span>veya tek kullanımlık kod ile</span>
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>

        {!linkMode && (
          <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setChannel('email');
                setSent(false);
                setTarget('');
                setCode('');
                setFeedback(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                channel === 'email'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              <Mail className="h-4 w-4" />
              E-posta / Gmail
            </button>
            <button
              type="button"
              onClick={() => {
                setChannel('phone');
                setSent(false);
                setTarget('');
                setCode('');
                setFeedback(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                channel === 'phone'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              <Smartphone className="h-4 w-4" />
              Telefon (SMS)
            </button>
          </div>
        )}

        {integrations && !providerReady && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {channel === 'email'
                ? 'Sunucuda henüz e-posta sağlayıcısı (RESEND_API_KEY veya GMAIL_USER / SMTP) tanımlı değil. Kod gönderimi için ortam değişkenlerini ekleyin.'
                : 'Sunucuda henüz SMS sağlayıcısı (TWILIO_ACCOUNT_SID / AUTH_TOKEN) tanımlı değil. SMS gönderimi için ortam değişkenlerini ekleyin.'}
            </span>
          </div>
        )}

        <form onSubmit={sent ? handleVerify : handleStart} className="space-y-4">
          <div>
            <label
              htmlFor="auth-target"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              {channel === 'email' ? 'E-posta adresin' : 'Telefon numaran'}
            </label>
            <input
              id="auth-target"
              type={channel === 'email' ? 'email' : 'tel'}
              value={target}
              readOnly={sent}
              onChange={(e) => setTarget(e.target.value)}
              placeholder={channel === 'email' ? 'ornek@gmail.com' : '05XX XXX XX XX'}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 outline-none transition focus:border-sky-500 read-only:opacity-70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {sent && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="auth-code"
                  className="text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  6 haneli doğrulama kodu
                </label>
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={handleStart}
                  className="text-xs font-semibold text-sky-600 hover:underline disabled:opacity-50 dark:text-sky-400"
                >
                  {cooldown > 0 ? `Tekrar gönder (${cooldown}s)` : 'Yeni kod gönder'}
                </button>
              </div>
              <input
                id="auth-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center font-mono text-lg tracking-[0.4em] text-slate-900 outline-none transition focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 tabular-nums"
              />
            </div>
          )}

          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <span>
              Aydınlatma metnini okudum, kişisel verilerimin işlenmesini kabul ediyorum. 18 yaşından
              küçüksem veli iznim bulunmaktadır.
            </span>
          </label>

          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${
                feedback.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200'
              }`}
            >
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
          >
            {loading
              ? 'İşleniyor...'
              : sent
                ? 'Kodu Doğrula ve Giriş Yap'
                : 'Doğrulama Kodu Gönder'}
          </button>

          {sent && (
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setCode('');
                setFeedback(null);
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Adresi / Numarayı Değiştir
            </button>
          )}

          {(linkMode || allowBack) && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {linkMode ? 'Vazgeç' : 'Siteye Dön'}
            </button>
          )}

          {!linkMode && onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              Şimdilik giriş yapmadan devam et
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
