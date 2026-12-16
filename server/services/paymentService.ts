import crypto from 'node:crypto';
import Stripe from 'stripe';
import { mutateStore, readStore, type OrderRecord, type StoreData, type UserRecord } from '../db/store.ts';
import { sendTransactionalEmail } from './emailService.ts';

export interface CatalogItem {
  id: string;
  title: string;
  description: string;
  type: 'sub' | 'coins';
  amountCents: number;
  currency: 'try';
  coins: number;
  days: number;
}

export const CATALOG: CatalogItem[] = [
  {
    id: 'sub_monthly',
    title: 'Premium Aylık',
    description: '30 gün boyunca sınırsız Nova yapay zeka mesajı ve öncelikli destek.',
    type: 'sub',
    amountCents: 14900,
    currency: 'try',
    coins: 150,
    days: 30,
  },
  {
    id: 'sub_yearly',
    title: 'Premium Yıllık',
    description: '365 gün boyunca sınırsız Nova yapay zeka mesajı (%33 avantajlı) + 500 bonus jeton.',
    type: 'sub',
    amountCents: 119000,
    currency: 'try',
    coins: 500,
    days: 365,
  },
  {
    id: 'coins_500',
    title: '500 Yıldız Jetonu',
    description: 'Mağazada seri kalkanı, 2x XP güçlendirici, çerçeve ve avatarlar için kullan.',
    type: 'coins',
    amountCents: 4900,
    currency: 'try',
    coins: 500,
    days: 0,
  },
  {
    id: 'coins_1500',
    title: '1500 Yıldız Jetonu',
    description: 'Tüm kozmetik koleksiyonunu ve güçlendiricileri açmak için popüler paket.',
    type: 'coins',
    amountCents: 11900,
    currency: 'try',
    coins: 1500,
    days: 0,
  },
  {
    id: 'coins_4000',
    title: '4000 Yıldız Jetonu',
    description: 'Galaksi ustaları için dev jeton paketi.',
    type: 'coins',
    amountCents: 24900,
    currency: 'try',
    coins: 4000,
    days: 0,
  },
];

export const FREE_DAILY_AI_MESSAGES = 15;

export function formatTry(amountCents: number): string {
  return (amountCents / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });
}

function getStripeClient(): Stripe | null {
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!key) return null;
  return new Stripe(key);
}

function getIyzicoConfig() {
  const apiKey = (process.env.IYZICO_API_KEY || '').trim();
  const secretKey = (process.env.IYZICO_SECRET_KEY || '').trim();
  const baseUrl = (process.env.IYZICO_BASE_URL || 'https://sandbox-api.iyzipay.com')
    .trim()
    .replace(/\/$/, '');
  return {
    configured: Boolean(apiKey && secretKey),
    apiKey,
    secretKey,
    baseUrl,
  };
}

export function getPaymentDiagnostics() {
  const provider = (process.env.PAYMENT_PROVIDER || 'stripe').toLowerCase() === 'iyzico'
    ? 'iyzico'
    : 'stripe';
  const stripeKey = (process.env.STRIPE_SECRET_KEY || '').trim();
  const stripeWebhook = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  const iyzico = getIyzicoConfig();
  return {
    activeProvider: provider,
    stripe: {
      configured: Boolean(stripeKey),
      webhookConfigured: Boolean(stripeWebhook),
      publishableKeySet: Boolean((process.env.STRIPE_PUBLISHABLE_KEY || '').trim()),
    },
    iyzico: {
      configured: iyzico.configured,
      sandbox: iyzico.baseUrl.includes('sandbox'),
    },
  };
}

function resolveAppUrl(originHeader?: string): string {
  const envUrl = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || '')
    .trim()
    .replace(/\/$/, '');
  if (envUrl) return envUrl;
  if (originHeader && /^https?:\/\//i.test(originHeader)) {
    return originHeader.replace(/\/$/, '');
  }
  return 'http://localhost:3000';
}

function generateIyzicoAuthHeader(
  apiKey: string,
  secretKey: string,
  uriPath: string,
  bodyString: string
): string {
  const randomKey = crypto.randomBytes(8).toString('hex') + Date.now().toString();
  const payload = randomKey + uriPath + bodyString;
  const signature = crypto.createHmac('sha256', secretKey).update(payload, 'utf8').digest('hex');
  const authString = `apiKey:${apiKey}&randomKey:${randomKey}&signature:${signature}`;
  return `IYZWSv2 ${Buffer.from(authString, 'utf8').toString('base64')}`;
}

function applyFulfillment(db: StoreData, order: OrderRecord): UserRecord | undefined {
  if (order.status === 'paid') {
    return db.users[order.userId];
  }
  const user = db.users[order.userId];
  if (!user) return undefined;

  order.status = 'paid';
  order.paidAt = Date.now();
  order.updatedAt = Date.now();

  if (order.coinsGranted > 0) {
    user.pendingCoins = (user.pendingCoins || 0) + order.coinsGranted;
  }
  if (order.daysGranted > 0) {
    const base = Math.max(Date.now(), user.premiumUntil || 0);
    user.premiumUntil = base + order.daysGranted * 24 * 60 * 60 * 1000;
    user.cancelAtPeriodEnd = false;
  }
  if (order.stripeSubscriptionId) {
    user.stripeSubscriptionId = order.stripeSubscriptionId;
  }
  user.updatedAt = Date.now();
  return user;
}

export async function createCheckoutOrder(params: {
  userId: string;
  itemId: string;
  idempotencyKey?: string;
  originHeader?: string;
}): Promise<{
  order: OrderRecord;
  checkoutUrl?: string;
  clientSecret?: string;
  mode: 'stripe_checkout' | 'iyzico_checkout';
}> {
  const item = CATALOG.find((c) => c.id === params.itemId);
  if (!item) {
    throw new Error('Geçersiz ürün seçimi.');
  }

  const idemKey =
    (params.idempotencyKey || '').trim() ||
    `chk_${params.userId}_${params.itemId}_${crypto.randomUUID()}`;

  // Idempotency guard: return prior result if key already recorded for same user
  const existingDb = await readStore();
  const priorIdem = existingDb.idempotencyKeys[`${params.userId}:checkout:${idemKey}`];
  if (priorIdem) {
    const prior = priorIdem.responseBody as {
      order: OrderRecord;
      checkoutUrl?: string;
      mode: 'stripe_checkout' | 'iyzico_checkout';
    };
    return prior;
  }

  const user = existingDb.users[params.userId];
  if (!user) {
    throw new Error('Kullanıcı bulunamadı.');
  }

  const preferredProvider =
    (process.env.PAYMENT_PROVIDER || 'stripe').toLowerCase() === 'iyzico'
      ? 'iyzico'
      : 'stripe';

  const appUrl = resolveAppUrl(params.originHeader);

  if (preferredProvider === 'iyzico') {
    const iyz = getIyzicoConfig();
    if (!iyz.configured) {
      throw new Error(
        'iyzico ödeme anahtarları tanımlı değil (IYZICO_API_KEY ve IYZICO_SECRET_KEY gerekli).'
      );
    }

    const orderId = 'ord_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    const uriPath = '/payment/iyzipos/checkoutform/initialize/auth/ecom';
    const requestPayload = {
      locale: 'tr',
      conversationId: orderId,
      price: (item.amountCents / 100).toFixed(2),
      paidPrice: (item.amountCents / 100).toFixed(2),
      currency: 'TRY',
      basketId: orderId,
      paymentGroup: 'PRODUCT',
      callbackUrl: `${appUrl}/api/payments/iyzico/callback?orderId=${encodeURIComponent(orderId)}`,
      buyer: {
        id: user.id,
        name: user.name || 'Gezegen',
        surname: 'Öğrencisi',
        email: user.email || 'ogrenci@gezegenokulu.app',
        identityNumber: '11111111111',
        registrationAddress: 'Türkiye',
        ip: '127.0.0.1',
        city: 'Istanbul',
        country: 'Turkey',
      },
      shippingAddress: {
        contactName: user.name || 'Gezegen Öğrencisi',
        city: 'Istanbul',
        country: 'Turkey',
        address: 'Dijital Teslimat',
      },
      billingAddress: {
        contactName: user.name || 'Gezegen Öğrencisi',
        city: 'Istanbul',
        country: 'Turkey',
        address: 'Dijital Teslimat',
      },
      basketItems: [
        {
          id: item.id,
          name: item.title,
          category1: 'Eğitim',
          itemType: 'VIRTUAL',
          price: (item.amountCents / 100).toFixed(2),
        },
      ],
    };

    const bodyString = JSON.stringify(requestPayload);
    const response = await fetch(`${iyz.baseUrl}${uriPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: generateIyzicoAuthHeader(iyz.apiKey, iyz.secretKey, uriPath, bodyString),
      },
      body: bodyString,
    });
    const iyzResult = (await response.json()) as {
      status: string;
      errorMessage?: string;
      token?: string;
      paymentPageUrl?: string;
    };

    if (iyzResult.status !== 'success' || !iyzResult.paymentPageUrl) {
      throw new Error(iyzResult.errorMessage || 'iyzico ödeme formu başlatılamadı.');
    }

    const order: OrderRecord = {
      id: orderId,
      userId: user.id,
      itemId: item.id,
      itemTitle: item.title,
      itemType: item.type,
      amountCents: item.amountCents,
      currency: item.currency,
      coinsGranted: item.coins,
      daysGranted: item.days,
      provider: 'iyzico',
      status: 'pending',
      idempotencyKey: idemKey,
      iyzicoToken: iyzResult.token,
      checkoutUrl: iyzResult.paymentPageUrl,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const resultPayload = {
      order,
      checkoutUrl: iyzResult.paymentPageUrl,
      mode: 'iyzico_checkout' as const,
    };

    await mutateStore((db) => {
      db.orders[order.id] = order;
      db.idempotencyKeys[`${user.id}:checkout:${idemKey}`] = {
        key: idemKey,
        userId: user.id,
        operation: 'checkout',
        statusCode: 200,
        responseBody: resultPayload,
        createdAt: Date.now(),
      };
    });

    return resultPayload;
  }

  // Stripe Checkout Session flow
  const stripe = getStripeClient();
  if (!stripe) {
    throw new Error(
      'Stripe API anahtarı tanımlı değil (STRIPE_SECRET_KEY ortam değişkeni gerekli).'
    );
  }

  const orderId = 'ord_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);

  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create(
      {
        name: user.name,
        email: user.email || undefined,
        phone: user.phone || undefined,
        metadata: { userId: user.id },
      },
      { idempotencyKey: `cust_${user.id}` }
    );
    customerId = customer.id;
  }

  const isSubscription = item.type === 'sub';
  const session = await stripe.checkout.sessions.create(
    {
      customer: customerId,
      mode: isSubscription ? 'subscription' : 'payment',
      line_items: [
        {
          price_data: {
            currency: item.currency,
            unit_amount: item.amountCents,
            product_data: {
              name: item.title,
              description: item.description,
            },
            ...(isSubscription
              ? {
                  recurring: {
                    interval: item.days > 40 ? 'year' : 'month',
                  },
                }
              : {}),
          },
          quantity: 1,
        },
      ],
      metadata: {
        orderId,
        userId: user.id,
        itemId: item.id,
      },
      ...(isSubscription
        ? {
            subscription_data: {
              metadata: {
                orderId,
                userId: user.id,
                itemId: item.id,
              },
            },
          }
        : {
            payment_intent_data: {
              metadata: {
                orderId,
                userId: user.id,
                itemId: item.id,
              },
            },
          }),
      success_url: `${appUrl}/?checkout=success&orderId=${encodeURIComponent(orderId)}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/?checkout=canceled&orderId=${encodeURIComponent(orderId)}`,
    },
    { idempotencyKey: idemKey }
  );

  const order: OrderRecord = {
    id: orderId,
    userId: user.id,
    itemId: item.id,
    itemTitle: item.title,
    itemType: item.type,
    amountCents: item.amountCents,
    currency: item.currency,
    coinsGranted: item.coins,
    daysGranted: item.days,
    provider: 'stripe',
    status: 'pending',
    idempotencyKey: idemKey,
    stripeSessionId: session.id,
    checkoutUrl: session.url || undefined,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const resultPayload = {
    order,
    checkoutUrl: session.url || undefined,
    mode: 'stripe_checkout' as const,
  };

  await mutateStore((db) => {
    const dbUser = db.users[user.id];
    if (dbUser && customerId) dbUser.stripeCustomerId = customerId;
    db.orders[order.id] = order;
    db.idempotencyKeys[`${user.id}:checkout:${idemKey}`] = {
      key: idemKey,
      userId: user.id,
      operation: 'checkout',
      statusCode: 200,
      responseBody: resultPayload,
      createdAt: Date.now(),
    };
  });

  return resultPayload;
}

export async function createPaymentIntentOrder(params: {
  userId: string;
  itemId: string;
  idempotencyKey?: string;
}): Promise<{ order: OrderRecord; clientSecret: string }> {
  const stripe = getStripeClient();
  if (!stripe) {
    throw new Error('Stripe API anahtarı tanımlı değil (STRIPE_SECRET_KEY gerekli).');
  }

  const item = CATALOG.find((c) => c.id === params.itemId);
  if (!item) throw new Error('Geçersiz ürün.');

  const idemKey =
    (params.idempotencyKey || '').trim() ||
    `pi_${params.userId}_${params.itemId}_${crypto.randomUUID()}`;

  const existingDb = await readStore();
  const prior = existingDb.idempotencyKeys[`${params.userId}:intent:${idemKey}`];
  if (prior) {
    return prior.responseBody as { order: OrderRecord; clientSecret: string };
  }

  const user = existingDb.users[params.userId];
  if (!user) throw new Error('Kullanıcı bulunamadı.');

  const orderId = 'ord_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  const intent = await stripe.paymentIntents.create(
    {
      amount: item.amountCents,
      currency: item.currency,
      automatic_payment_methods: { enabled: true },
      metadata: {
        orderId,
        userId: user.id,
        itemId: item.id,
      },
    },
    { idempotencyKey: idemKey }
  );

  if (!intent.client_secret) {
    throw new Error('Ödeme niyeti oluşturulamadı.');
  }

  const order: OrderRecord = {
    id: orderId,
    userId: user.id,
    itemId: item.id,
    itemTitle: item.title,
    itemType: item.type,
    amountCents: item.amountCents,
    currency: item.currency,
    coinsGranted: item.coins,
    daysGranted: item.days,
    provider: 'stripe',
    status: 'pending',
    idempotencyKey: idemKey,
    stripePaymentIntentId: intent.id,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const payload = { order, clientSecret: intent.client_secret };

  await mutateStore((db) => {
    db.orders[order.id] = order;
    db.idempotencyKeys[`${user.id}:intent:${idemKey}`] = {
      key: idemKey,
      userId: user.id,
      operation: 'intent',
      statusCode: 200,
      responseBody: payload,
      createdAt: Date.now(),
    };
  });

  return payload;
}

export async function verifyAndSyncStripeSession(params: {
  userId: string;
  orderId: string;
}): Promise<OrderRecord> {
  const db = await readStore();
  const order = db.orders[params.orderId];
  if (!order || order.userId !== params.userId) {
    throw new Error('Sipariş bulunamadı.');
  }
  if (order.status === 'paid' || order.provider !== 'stripe' || !order.stripeSessionId) {
    return order;
  }

  const stripe = getStripeClient();
  if (!stripe) return order;

  const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
  if (session.payment_status === 'paid') {
    const updatedOrder = await mutateStore((store) => {
      const target = store.orders[order.id];
      if (!target) return order;
      if (typeof session.payment_intent === 'string') {
        target.stripePaymentIntentId = session.payment_intent;
      }
      if (typeof session.subscription === 'string') {
        target.stripeSubscriptionId = session.subscription;
      }
      const user = applyFulfillment(store, target);
      if (user?.email) {
        sendTransactionalEmail({
          to: user.email,
          userId: user.id,
          template: {
            type: 'payment_receipt',
            name: user.name,
            itemTitle: target.itemTitle,
            amountFormatted: formatTry(target.amountCents),
            orderId: target.id,
            status: 'paid',
          },
        }).catch(() => undefined);
      }
      return target;
    });
    return updatedOrder;
  }

  return order;
}

export async function processStripeWebhook(params: {
  rawBody: Buffer;
  signature: string;
}): Promise<{ ok: boolean; statusCode: number; error?: string }> {
  const stripe = getStripeClient();
  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  if (!stripe || !webhookSecret) {
    return {
      ok: false,
      statusCode: 503,
      error: 'STRIPE_SECRET_KEY veya STRIPE_WEBHOOK_SECRET tanımlı değil.',
    };
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(params.rawBody, params.signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Geçersiz Stripe imzası.';
    return { ok: false, statusCode: 400, error: message };
  }

  type WebhookEmailPayload = {
    email: string;
    userId: string;
    name: string;
    order: OrderRecord;
    status: 'paid' | 'refunded' | 'canceled';
  };

  const emailToSend = await mutateStore<WebhookEmailPayload | null>((db) => {
    let pendingMail: WebhookEmailPayload | null = null;

    // Idempotent webhook event deduplication
    if (db.processedWebhooks[event.id]) {
      return null;
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId;
      const order = orderId
        ? db.orders[orderId]
        : Object.values(db.orders).find((o) => o.stripeSessionId === session.id);

      if (order && session.payment_status === 'paid') {
        if (typeof session.payment_intent === 'string') {
          order.stripePaymentIntentId = session.payment_intent;
        }
        if (typeof session.subscription === 'string') {
          order.stripeSubscriptionId = session.subscription;
        }
        const user = applyFulfillment(db, order);
        if (user?.email) {
          pendingMail = {
            email: user.email,
            userId: user.id,
            name: user.name,
            order: { ...order },
            status: 'paid',
          };
        }
      }
    } else if (event.type === 'payment_intent.succeeded') {
      const pi = event.data.object as Stripe.PaymentIntent;
      const orderId = pi.metadata?.orderId;
      const order = orderId
        ? db.orders[orderId]
        : Object.values(db.orders).find((o) => o.stripePaymentIntentId === pi.id);
      if (order) {
        order.stripePaymentIntentId = pi.id;
        const user = applyFulfillment(db, order);
        if (user?.email) {
          pendingMail = {
            email: user.email,
            userId: user.id,
            name: user.name,
            order: { ...order },
            status: 'paid',
          };
        }
      }
    } else if (event.type === 'payment_intent.payment_failed') {
      const pi = event.data.object as Stripe.PaymentIntent;
      const orderId = pi.metadata?.orderId;
      const order = orderId
        ? db.orders[orderId]
        : Object.values(db.orders).find((o) => o.stripePaymentIntentId === pi.id);
      if (order && order.status === 'pending') {
        order.status = 'failed';
        order.failureReason = pi.last_payment_error?.message || 'Ödeme başarısız oldu.';
        order.updatedAt = Date.now();
      }
    } else if (event.type === 'charge.refunded') {
      const charge = event.data.object as Stripe.Charge;
      const piId = typeof charge.payment_intent === 'string' ? charge.payment_intent : undefined;
      if (piId) {
        const order = Object.values(db.orders).find((o) => o.stripePaymentIntentId === piId);
        if (order && order.status !== 'refunded') {
          order.status = 'refunded';
          order.refundedAt = Date.now();
          order.updatedAt = Date.now();
          const user = db.users[order.userId];
          if (user) {
            if (order.coinsGranted > 0) {
              if (user.pendingCoins >= order.coinsGranted) {
                user.pendingCoins -= order.coinsGranted;
              } else {
                const remainder = order.coinsGranted - user.pendingCoins;
                user.pendingCoins = 0;
                user.coins = Math.max(0, user.coins - remainder);
              }
            }
            if (order.daysGranted > 0) {
              user.premiumUntil = Math.max(
                0,
                user.premiumUntil - order.daysGranted * 24 * 60 * 60 * 1000
              );
            }
            user.updatedAt = Date.now();
            if (user.email) {
              pendingMail = {
                email: user.email,
                userId: user.id,
                name: user.name,
                order: { ...order },
                status: 'refunded',
              };
            }
          }
        }
      }
    } else if (event.type === 'customer.subscription.deleted') {
      const sub = event.data.object as Stripe.Subscription;
      const user = Object.values(db.users).find((u) => u.stripeSubscriptionId === sub.id);
      if (user) {
        user.premiumUntil = Math.min(user.premiumUntil, Date.now());
        user.stripeSubscriptionId = undefined;
        user.cancelAtPeriodEnd = false;
        user.updatedAt = Date.now();
      }
    }

    db.processedWebhooks[event.id] = {
      eventId: event.id,
      provider: 'stripe',
      type: event.type,
      processedAt: Date.now(),
    };

    return pendingMail;
  });

  if (emailToSend) {
    sendTransactionalEmail({
      to: emailToSend.email,
      userId: emailToSend.userId,
      template: {
        type: 'payment_receipt',
        name: emailToSend.name,
        itemTitle: emailToSend.order.itemTitle,
        amountFormatted: formatTry(emailToSend.order.amountCents),
        orderId: emailToSend.order.id,
        status: emailToSend.status,
      },
    }).catch(() => undefined);
  }

  return { ok: true, statusCode: 200 };
}

export async function processIyzicoCallback(params: {
  orderId: string;
  token: string;
}): Promise<{ ok: boolean; orderId: string; status: string }> {
  const iyz = getIyzicoConfig();
  if (!iyz.configured) {
    throw new Error('iyzico yapılandırılmamış.');
  }

  const uriPath = '/payment/iyzipos/checkoutform/auth/ecom/detail';
  const bodyString = JSON.stringify({
    locale: 'tr',
    conversationId: params.orderId,
    token: params.token,
  });

  const response = await fetch(`${iyz.baseUrl}${uriPath}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: generateIyzicoAuthHeader(iyz.apiKey, iyz.secretKey, uriPath, bodyString),
    },
    body: bodyString,
  });

  const detail = (await response.json()) as {
    status: string;
    paymentStatus?: string;
    paymentId?: string;
    errorMessage?: string;
  };

  let status = 'failed';
  await mutateStore((db) => {
    const order = db.orders[params.orderId];
    if (!order) return;
    if (detail.status === 'success' && detail.paymentStatus === 'SUCCESS') {
      order.iyzicoPaymentId = detail.paymentId;
      applyFulfillment(db, order);
      status = 'paid';
    } else {
      order.status = 'failed';
      order.failureReason = detail.errorMessage || 'iyzico ödeme onaylanmadı.';
      order.updatedAt = Date.now();
      status = 'failed';
    }
  });

  return { ok: status === 'paid', orderId: params.orderId, status };
}

export async function refundOrder(params: {
  userId: string;
  orderId: string;
  reason?: string;
}): Promise<OrderRecord> {
  const db = await readStore();
  const order = db.orders[params.orderId];
  if (!order || order.userId !== params.userId) {
    throw new Error('Sipariş bulunamadı.');
  }
  if (order.status === 'refunded') {
    return order;
  }
  if (order.status !== 'paid') {
    throw new Error('Yalnızca ödenmiş siparişler iade edilebilir.');
  }

  let refundId = '';
  if (order.provider === 'stripe') {
    const stripe = getStripeClient();
    if (!stripe) throw new Error('Stripe yapılandırılmamış.');
    let piId = order.stripePaymentIntentId;
    if (!piId && order.stripeSessionId) {
      const sess = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
      if (typeof sess.payment_intent === 'string') piId = sess.payment_intent;
    }
    if (!piId) {
      throw new Error('Bu sipariş için iade edilecek ödeme referansı bulunamadı.');
    }
    const refund = await stripe.refunds.create(
      {
        payment_intent: piId,
        reason: 'requested_by_customer',
        metadata: { orderId: order.id, userId: params.userId },
      },
      { idempotencyKey: `refund_${order.id}` }
    );
    refundId = refund.id;
  } else if (order.provider === 'iyzico') {
    const iyz = getIyzicoConfig();
    if (!iyz.configured || !order.iyzicoPaymentId) {
      throw new Error('iyzico iade işlemi için ödeme referansı eksik.');
    }
    const uriPath = '/payment/refund';
    const bodyString = JSON.stringify({
      locale: 'tr',
      conversationId: `ref_${order.id}`,
      paymentTransactionId: order.iyzicoPaymentId,
      price: (order.amountCents / 100).toFixed(2),
      currency: 'TRY',
      ip: '127.0.0.1',
    });
    const res = await fetch(`${iyz.baseUrl}${uriPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: generateIyzicoAuthHeader(iyz.apiKey, iyz.secretKey, uriPath, bodyString),
      },
      body: bodyString,
    });
    const data = (await res.json()) as { status: string; errorMessage?: string; paymentId?: string };
    if (data.status !== 'success') {
      throw new Error(data.errorMessage || 'iyzico iade işlemi başarısız.');
    }
    refundId = data.paymentId || `iyz_ref_${order.id}`;
  } else {
    throw new Error('Google Play satın alımları Google Play Store üzerinden iade edilir.');
  }

  let emailToSend: { email: string; name: string } | null = null;
  const updated = await mutateStore((store) => {
    const target = store.orders[order.id];
    if (!target) throw new Error('Sipariş bulunamadı.');
    target.status = 'refunded';
    target.stripeRefundId = refundId;
    target.refundedAt = Date.now();
    target.updatedAt = Date.now();

    const user = store.users[params.userId];
    if (user) {
      if (target.coinsGranted > 0) {
        if (user.pendingCoins >= target.coinsGranted) {
          user.pendingCoins -= target.coinsGranted;
        } else {
          const remainder = target.coinsGranted - user.pendingCoins;
          user.pendingCoins = 0;
          user.coins = Math.max(0, user.coins - remainder);
        }
      }
      if (target.daysGranted > 0) {
        user.premiumUntil = Math.max(
          0,
          user.premiumUntil - target.daysGranted * 24 * 60 * 60 * 1000
        );
      }
      user.updatedAt = Date.now();
      if (user.email) emailToSend = { email: user.email, name: user.name };
    }
    return target;
  });

  if (emailToSend) {
    const { email, name } = emailToSend;
    sendTransactionalEmail({
      to: email,
      userId: params.userId,
      template: {
        type: 'payment_receipt',
        name,
        itemTitle: updated.itemTitle,
        amountFormatted: formatTry(updated.amountCents),
        orderId: updated.id,
        status: 'refunded',
      },
    }).catch(() => undefined);
  }

  return updated;
}

export async function cancelUserSubscription(params: {
  userId: string;
  immediate?: boolean;
}): Promise<{ cancelAtPeriodEnd: boolean; premiumUntil: number }> {
  const db = await readStore();
  const user = db.users[params.userId];
  if (!user) throw new Error('Kullanıcı bulunamadı.');

  if (user.stripeSubscriptionId) {
    const stripe = getStripeClient();
    if (!stripe) throw new Error('Stripe yapılandırılmamış.');
    if (params.immediate) {
      await stripe.subscriptions.cancel(user.stripeSubscriptionId);
    } else {
      await stripe.subscriptions.update(user.stripeSubscriptionId, {
        cancel_at_period_end: true,
      });
    }
  }

  const res = await mutateStore((store) => {
    const u = store.users[params.userId];
    if (!u) throw new Error('Kullanıcı bulunamadı.');
    if (params.immediate) {
      u.premiumUntil = 0;
      u.stripeSubscriptionId = undefined;
      u.cancelAtPeriodEnd = false;
    } else {
      u.cancelAtPeriodEnd = true;
    }
    u.updatedAt = Date.now();
    return { cancelAtPeriodEnd: Boolean(u.cancelAtPeriodEnd), premiumUntil: u.premiumUntil };
  });

  if (user.email) {
    sendTransactionalEmail({
      to: user.email,
      userId: user.id,
      template: {
        type: 'payment_receipt',
        name: user.name,
        itemTitle: 'Premium Abonelik',
        amountFormatted: '-',
        orderId: user.stripeSubscriptionId || 'SUBSCRIPTION',
        status: 'canceled',
      },
    }).catch(() => undefined);
  }

  return res;
}

export async function redeemGooglePlayPurchase(params: {
  userId: string;
  productId: string;
  purchaseToken: string;
}): Promise<{ coinsAdded: number; premiumUntil: number }> {
  const item = CATALOG.find((c) => c.id === params.productId);
  if (!item) throw new Error('Tanımsız Google Play ürünü.');

  const idemKey = `gplay_${params.purchaseToken}`;
  const db = await readStore();
  const existing = Object.values(db.orders).find((o) => o.idempotencyKey === idemKey);
  if (existing) {
    const u = db.users[params.userId];
    return { coinsAdded: 0, premiumUntil: u?.premiumUntil || 0 };
  }

  const orderId = 'ord_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  return mutateStore((store) => {
    const user = store.users[params.userId];
    if (!user) throw new Error('Kullanıcı bulunamadı.');
    const order: OrderRecord = {
      id: orderId,
      userId: user.id,
      itemId: item.id,
      itemTitle: item.title,
      itemType: item.type,
      amountCents: item.amountCents,
      currency: item.currency,
      coinsGranted: item.coins,
      daysGranted: item.days,
      provider: 'google_play',
      status: 'pending',
      idempotencyKey: idemKey,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    store.orders[order.id] = order;
    applyFulfillment(store, order);
    return { coinsAdded: item.coins, premiumUntil: user.premiumUntil };
  });
}
