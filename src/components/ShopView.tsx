import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  Shield,
  Zap,
  CheckCircle2,
  AlertCircle,
  XCircle,
} from 'lucide-react';
import { SHOP_COSMETICS } from '../data/curriculum.ts';
import { apiRequest, formatMoneyTry, playFeedbackTone } from '../lib/api.ts';
import type {
  AuthSession,
  CatalogItem,
  OrderRecord,
  PlanQuota,
  StudentState,
} from '../types/app.ts';

interface ShopViewProps {
  student: StudentState;
  session: AuthSession | null;
  planQuota: PlanQuota;
  onOpenAuth: () => void;
  onBuyBooster: (kind: 'shield' | 'boost') => void;
  onBuyOrEquipCosmetic: (id: string) => void;
  onRefreshAccount: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function ShopView({
  student,
  session,
  planQuota,
  onOpenAuth,
  onBuyBooster,
  onBuyOrEquipCosmetic,
  onRefreshAccount,
  onNotify,
}: ShopViewProps) {
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [freeQuota, setFreeQuota] = useState(15);
  const [providerName, setProviderName] = useState<'stripe' | 'iyzico'>('stripe');
  const [providerConfigured, setProviderConfigured] = useState(false);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [pendingCheckout, setPendingCheckout] = useState<{
    orderId: string;
    checkoutUrl?: string;
    title: string;
  } | null>(null);
  const [loadingItem, setLoadingItem] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadCatalogAndOrders = async () => {
    try {
      const catRes = await apiRequest<{
        free: number;
        items: CatalogItem[];
        diagnostics: {
          activeProvider: 'stripe' | 'iyzico';
          stripe: { configured: boolean };
          iyzico: { configured: boolean };
        };
      }>('/api/shop/catalog');
      setCatalog(catRes.items);
      setFreeQuota(catRes.free);
      setProviderName(catRes.diagnostics.activeProvider);
      setProviderConfigured(
        catRes.diagnostics.activeProvider === 'iyzico'
          ? catRes.diagnostics.iyzico.configured
          : catRes.diagnostics.stripe.configured
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Katalog yüklenemedi.');
    }

    if (session?.token) {
      try {
        const ordRes = await apiRequest<{ orders: OrderRecord[] }>('/api/payments/orders', {
          token: session.token,
        });
        setOrders(ordRes.orders);
      } catch {
        // Ignore silent fetch error
      }
    }
  };

  useEffect(() => {
    loadCatalogAndOrders();
  }, [session?.token]);

  const handleCheckout = async (item: CatalogItem) => {
    if (!session?.token) {
      onOpenAuth();
      return;
    }
    setLoadingItem(item.id);
    setError('');
    try {
      const idemKey = `web_${session.userId}_${item.id}_${Date.now()}`;
      const res = await apiRequest<{
        order: OrderRecord;
        checkoutUrl?: string;
      }>('/api/payments/checkout', {
        token: session.token,
        body: { itemId: item.id, idempotencyKey: idemKey },
      });

      setPendingCheckout({
        orderId: res.order.id,
        checkoutUrl: res.checkoutUrl,
        title: item.title,
      });
      await loadCatalogAndOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ödeme oturumu başlatılamadı.');
    } finally {
      setLoadingItem(null);
    }
  };

  const handleSyncOrder = async (orderId: string) => {
    if (!session?.token) return;
    setActionBusy(orderId);
    setError('');
    try {
      const res = await apiRequest<{
        order: OrderRecord;
        pendingCoins: number;
      }>('/api/payments/sync-order', {
        token: session.token,
        body: { orderId },
      });
      if (res.order.status === 'paid') {
        playFeedbackTone(true);
        setPendingCheckout(null);
        await onRefreshAccount();
        onNotify('Ödeme onaylandı ve hesabına tanımlandı.');
      } else {
        onNotify(`Sipariş durumu: ${res.order.status}`);
      }
      await loadCatalogAndOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sipariş durumu doğrulanamadı.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleRefund = async (orderId: string) => {
    if (!session?.token) return;
    setActionBusy(`ref_${orderId}`);
    setError('');
    try {
      await apiRequest('/api/payments/refund', {
        token: session.token,
        body: { orderId },
      });
      await onRefreshAccount();
      await loadCatalogAndOrders();
      onNotify('İade işlemi tamamlandı ve bakiye güncellendi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İade işlemi başarısız oldu.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleCancelSub = async () => {
    if (!session?.token) return;
    setActionBusy('cancel_sub');
    setError('');
    try {
      await apiRequest('/api/payments/cancel-subscription', {
        token: session.token,
        body: { immediate: false },
      });
      await onRefreshAccount();
      onNotify('Abonelik dönem sonu için iptal edildi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Abonelik iptal edilemedi.');
    } finally {
      setActionBusy(null);
    }
  };

  const subs = catalog.filter((c) => c.type === 'sub');
  const coinPacks = catalog.filter((c) => c.type === 'coins');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Gezegen Mağazası
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Her 5 XP = 1 jeton · Her rozet +25 jeton · Ödeme altyapısı:{' '}
            <span className="font-semibold uppercase">{providerName}</span>
          </p>
        </div>
        <div className="text-right font-mono text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
          🪙 {student.coins} Jeton
        </div>
      </div>

      {/* Boosters & Cosmetics (Top Section) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 text-lg font-bold text-slate-900 dark:text-slate-100">
            ⚡ Güçlendiriciler
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <Shield className="h-7 w-7 text-sky-600" />
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Seri Kalkanı
                  </div>
                  <div className="text-xs text-slate-500">
                    Bir gün kaçırsan bile serin bozulmaz · Sende: {student.shield}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onBuyBooster('shield')}
                className="shrink-0 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-600 tabular-nums"
              >
                🪙 100
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <Zap className="h-7 w-7 text-amber-500" />
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    2x XP Güçlendirici (30 dk)
                  </div>
                  <div className="text-xs text-slate-500">
                    {student.boost > Date.now()
                      ? 'Şu anda aktif!'
                      : 'Kazandığın tüm XP değerlerini ikiye katlar'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onBuyBooster('boost')}
                className="shrink-0 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-600 tabular-nums"
              >
                🪙 80
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 text-lg font-bold text-slate-900 dark:text-slate-100">
            🎨 Çerçeve, Arka Plan ve Avatarlar
          </h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {SHOP_COSMETICS.map(([id, kind, title, emoji, price]) => {
              const owned = Boolean(student.inv[id]);
              const equipped = kind !== 'av' && student.eq[kind] === id;
              return (
                <div
                  key={id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{emoji}</span>
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {title}
                      </div>
                      <div className="font-mono text-xs text-slate-500 tabular-nums">
                        {owned ? 'Sahipsin' : `🪙 ${price}`}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onBuyOrEquipCosmetic(id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      equipped
                        ? 'bg-emerald-600 text-white'
                        : owned
                          ? 'border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200'
                          : 'bg-sky-600 text-white'
                    }`}
                  >
                    {equipped ? 'Takılı' : owned ? (kind === 'av' ? 'Profilde' : 'Tak') : 'Al'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Section: Real Payment Catalog, Checkout & Order History */}
      <div className="space-y-6 border-t border-slate-200 pt-6 dark:border-slate-800">
        {error && (
          <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {pendingCheckout && (
          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5 dark:border-sky-900/50 dark:bg-sky-950/40">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Ödeme Oturumu Hazır: {pendingCheckout.title}
            </h3>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
              Güvenli ödeme sayfasını açıp işlemi tamamladıktan sonra aşağıdaki doğrulama
              düğmesine basarak siparişini anında onaylayabilirsin.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {pendingCheckout.checkoutUrl && (
                <a
                  href={pendingCheckout.checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
                >
                  <ExternalLink className="h-4 w-4" />
                  Güvenli Ödeme Sayfasını Aç
                </a>
              )}
              <button
                type="button"
                disabled={actionBusy === pendingCheckout.orderId}
                onClick={() => handleSyncOrder(pendingCheckout.orderId)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <RefreshCw className="h-4 w-4" />
                Ödeme Durumunu Doğrula
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  👑 Premium Abonelikler
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {planQuota.premium
                    ? 'Premium aktif: Nova yapay zeka mesajların sınırsız.'
                    : `Ücretsiz planda günde ${freeQuota} mesaj hakkı vardır.`}
                </p>
              </div>
              {session && planQuota.premium && !session.cancelAtPeriodEnd && (
                <button
                  type="button"
                  disabled={actionBusy === 'cancel_sub'}
                  onClick={handleCancelSub}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Aboneliği İptal Et
                </button>
              )}
            </div>

            {!providerConfigured && (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
                Ödeme almak için sunucu ortam değişkenlerinde <code>STRIPE_SECRET_KEY</code> (veya
                iyzico anahtarları) tanımlanmalıdır.
              </div>
            )}

            <div className="space-y-3">
              {subs.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {item.description}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={loadingItem === item.id}
                    onClick={() => handleCheckout(item)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60 tabular-nums"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    {loadingItem === item.id ? 'Hazırlanıyor...' : formatMoneyTry(item.amountCents)}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              🪙 Jeton Paketleri
            </h3>
            <p className="mt-0.5 mb-4 text-xs text-slate-500 dark:text-slate-400">
              Güçlendiriciler ve kozmetik içerikler için güvenli kart ödemesi ile jeton al.
            </p>

            <div className="space-y-3">
              {coinPacks.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {item.description}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={loadingItem === item.id}
                    onClick={() => handleCheckout(item)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-sky-600 dark:hover:bg-sky-700 tabular-nums"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    {loadingItem === item.id ? 'Hazırlanıyor...' : formatMoneyTry(item.amountCents)}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Order History + Refund / Status Controls */}
        {session && orders.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-base font-bold text-slate-900 dark:text-slate-100">
              Sipariş ve Ödeme Geçmişi
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                    <th className="py-2 pr-3 font-semibold">Ürün</th>
                    <th className="py-2 pr-3 font-semibold">Tutar</th>
                    <th className="py-2 pr-3 font-semibold">Sağlayıcı</th>
                    <th className="py-2 pr-3 font-semibold">Durum</th>
                    <th className="py-2 text-right font-semibold">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {orders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                        {ord.itemTitle}
                      </td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums">
                        {formatMoneyTry(ord.amountCents)}
                      </td>
                      <td className="py-2.5 pr-3 uppercase text-slate-500">{ord.provider}</td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            ord.status === 'paid'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : ord.status === 'refunded'
                                ? 'text-amber-600 dark:text-amber-400'
                                : ord.status === 'failed'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {ord.status === 'paid' && <CheckCircle2 className="h-3.5 w-3.5" />}
                          {ord.status === 'paid'
                            ? 'Ödendi'
                            : ord.status === 'pending'
                              ? 'Bekliyor'
                              : ord.status === 'refunded'
                                ? 'İade Edildi'
                                : ord.status === 'canceled'
                                  ? 'İptal'
                                  : 'Başarısız'}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        {ord.status === 'pending' && (
                          <button
                            type="button"
                            disabled={actionBusy === ord.id}
                            onClick={() => handleSyncOrder(ord.id)}
                            className="font-semibold text-sky-600 hover:underline"
                          >
                            Durumu Güncelle
                          </button>
                        )}
                        {ord.status === 'paid' && ord.provider !== 'google_play' && (
                          <button
                            type="button"
                            disabled={actionBusy === `ref_${ord.id}`}
                            onClick={() => handleRefund(ord.id)}
                            className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline"
                          >
                            <RotateCcw className="h-3 w-3" />
                            İade Et
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
