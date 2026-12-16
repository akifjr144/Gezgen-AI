import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export interface UserStatsEntry {
  c: number;
  t: number;
}

export interface WrongQuestion {
  q: string;
  o: string[];
  a: number;
  e?: string;
}

export interface PlanTask {
  k: string;
  d: number;
}

export interface UserPlan {
  wk: number;
  days: PlanTask[][];
}

export interface UserRecord {
  id: string;
  email?: string;
  phone?: string;
  friendCode: string;
  name: string;
  grade: number;
  exam: string;
  score: string;
  avatar: {
    e: string;
    c: string;
    acc?: string;
    pat?: string;
    mode?: 'bitmoji' | 'emoji';
    bit?: Record<string, unknown>;
  };
  xp: number;
  week: number;
  wk: number;
  streak: number;
  last: string;
  coins: number;
  pendingCoins: number;
  shield: number;
  boost: number;
  rem: { on: boolean; t: string; last?: string } | null;
  mail: boolean;
  tz: number;
  friends: string[];
  stats: Record<string, UserStatsEntry>;
  bd: Record<string, string>;
  cnt: {
    q: number;
    ok: number;
    perfect: number;
    pdf: number;
    puz: number;
    exam: number;
    min: number;
    fix: number;
    card: number;
  };
  wrong: WrongQuestion[];
  done: Record<string, string>;
  plan: UserPlan | null;
  eq: Record<string, string>;
  inv: Record<string, number>;
  theme: 'auto' | 'light' | 'dark';
  exd?: string;
  premiumUntil: number;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  cancelAtPeriodEnd?: boolean;
  aiQuotaDate: string;
  aiQuotaUsed: number;
  createdAt: number;
  updatedAt: number;
}

export interface OtpChallenge {
  id: string;
  channel: 'email' | 'phone';
  target: string;
  codeHash: string;
  salt: string;
  attempts: number;
  maxAttempts: number;
  expiresAt: number;
  createdAt: number;
  verifiedAt?: number;
  provider?: string;
  providerMessageId?: string;
  deliveryStatus?: string;
}

export interface RateLimitEntry {
  key: string;
  timestamps: number[];
  lastSentAt: number;
}

export interface OrderRecord {
  id: string;
  userId: string;
  itemId: string;
  itemTitle: string;
  itemType: 'sub' | 'coins';
  amountCents: number;
  currency: string;
  coinsGranted: number;
  daysGranted: number;
  provider: 'stripe' | 'iyzico' | 'google_play';
  status: 'pending' | 'paid' | 'failed' | 'refunded' | 'canceled';
  idempotencyKey: string;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  stripeSubscriptionId?: string;
  stripeRefundId?: string;
  iyzicoToken?: string;
  iyzicoPaymentId?: string;
  checkoutUrl?: string;
  failureReason?: string;
  createdAt: number;
  updatedAt: number;
  paidAt?: number;
  refundedAt?: number;
}

export interface IdempotencyRecord {
  key: string;
  userId: string;
  operation: string;
  statusCode: number;
  responseBody: unknown;
  createdAt: number;
}

export interface ProcessedWebhook {
  eventId: string;
  provider: string;
  type: string;
  processedAt: number;
}

export interface DeliveryLog {
  id: string;
  userId?: string;
  channel: 'email' | 'sms';
  recipientMasked: string;
  template: string;
  provider: string;
  providerMessageId?: string;
  status: 'queued' | 'sent' | 'delivered' | 'failed' | 'unconfigured';
  errorMessage?: string;
  createdAt: number;
  updatedAt: number;
}

export interface DuelQuestion {
  q: string;
  o: string[];
  a: number;
}

export interface DuelRoom {
  code: string;
  hostUserId: string;
  hostName: string;
  guestUserId?: string;
  guestName?: string;
  questions?: DuelQuestion[];
  hostScore?: number;
  guestScore?: number;
  status: 'waiting' | 'playing' | 'finished';
  createdAt: number;
}

export interface StoreData {
  users: Record<string, UserRecord>;
  otpChallenges: Record<string, OtpChallenge>;
  rateLimits: Record<string, RateLimitEntry>;
  orders: Record<string, OrderRecord>;
  idempotencyKeys: Record<string, IdempotencyRecord>;
  processedWebhooks: Record<string, ProcessedWebhook>;
  deliveryLogs: DeliveryLog[];
  duels: Record<string, DuelRoom>;
}

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'gezegen-okulu-data')
  : path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const EMPTY_STORE: StoreData = {
  users: {},
  otpChallenges: {},
  rateLimits: {},
  orders: {},
  idempotencyKeys: {},
  processedWebhooks: {},
  deliveryLogs: [],
  duels: {},
};

let cache: StoreData | null = null;
let writeChain: Promise<unknown> = Promise.resolve();

async function ensureLoaded(): Promise<StoreData> {
  if (cache) return cache;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    cache = {
      users: parsed.users ?? {},
      otpChallenges: parsed.otpChallenges ?? {},
      rateLimits: parsed.rateLimits ?? {},
      orders: parsed.orders ?? {},
      idempotencyKeys: parsed.idempotencyKeys ?? {},
      processedWebhooks: parsed.processedWebhooks ?? {},
      deliveryLogs: Array.isArray(parsed.deliveryLogs) ? parsed.deliveryLogs : [],
      duels: parsed.duels ?? {},
    };
  } catch {
    cache = structuredClone(EMPTY_STORE);
    await persist(cache);
  }
  return cache;
}

async function persist(data: StoreData): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpPath = STORE_PATH + '.tmp';
    await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tmpPath, STORE_PATH);
  } catch {
    // Keep operating from in-memory cache if runtime filesystem is read-only
  }
}

export async function readStore(): Promise<StoreData> {
  return ensureLoaded();
}

export async function mutateStore<T>(fn: (db: StoreData) => Promise<T> | T): Promise<T> {
  const run = writeChain.then(async () => {
    const db = await ensureLoaded();
    const result = await fn(db);
    // Prune expired OTPs and old rate-limits/duels (> 24h)
    const now = Date.now();
    for (const [id, ch] of Object.entries(db.otpChallenges)) {
      if (now - ch.createdAt > 24 * 60 * 60 * 1000) {
        delete db.otpChallenges[id];
      }
    }
    for (const [code, duel] of Object.entries(db.duels)) {
      if (now - duel.createdAt > 6 * 60 * 60 * 1000) {
        delete db.duels[code];
      }
    }
    if (db.deliveryLogs.length > 500) {
      db.deliveryLogs = db.deliveryLogs.slice(0, 500);
    }
    await persist(db);
    return result;
  });
  writeChain = run.catch(() => undefined);
  return run;
}
