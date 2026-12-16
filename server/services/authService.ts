import crypto from 'node:crypto';
import { mutateStore, readStore, type OtpChallenge, type UserRecord } from '../db/store.ts';
import { sendTransactionalEmail } from './emailService.ts';
import { normalizePhoneNumber, sendTransactionalSms } from './smsService.ts';

// Keep JWT/HMAC signing secret strictly in memory if SESSION_SECRET is unset
const SIGNING_SECRET =
  (process.env.SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const OTP_HOURLY_MAX = 5;
const IP_HOURLY_MAX = 15;
const MAX_VERIFY_ATTEMPTS = 5;

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function signSessionToken(userId: string): string {
  const payload = {
    sub: userId,
    iat: Date.now(),
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

export function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, sig] = parts;
  if (!encodedPayload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(encodedPayload)) as {
      sub?: string;
      exp?: number;
    };
    if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed.sub;
  } catch {
    return null;
  }
}

function hashOtp(code: string, salt: string): string {
  return crypto.scryptSync(code, salt, 32).toString('hex');
}

function verifyOtpHash(code: string, salt: string, expectedHex: string): boolean {
  const actual = Buffer.from(hashOtp(code, salt), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function currentWeekNumber(): number {
  return Math.floor(Date.now() / 6048e5);
}

function createBlankUser(overrides: Partial<UserRecord>): UserRecord {
  const now = Date.now();
  const id = 'usr_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  const friendCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  return {
    id,
    friendCode,
    name: 'Kaşif',
    grade: 7,
    exam: 'LGS',
    score: '',
    avatar: { e: '🧑‍🚀', c: '#6d5efc' },
    xp: 0,
    week: 0,
    wk: currentWeekNumber(),
    streak: 0,
    last: '',
    coins: 0,
    pendingCoins: 0,
    shield: 0,
    boost: 0,
    rem: null,
    mail: true,
    tz: 180,
    friends: [],
    stats: {},
    bd: {},
    cnt: { q: 0, ok: 0, perfect: 0, pdf: 0, puz: 0, exam: 0, min: 0, fix: 0, card: 0 },
    wrong: [],
    done: {},
    plan: null,
    eq: {},
    inv: {},
    theme: 'auto',
    premiumUntil: 0,
    aiQuotaDate: new Date().toISOString().slice(0, 10),
    aiQuotaUsed: 0,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function checkRateLimit(
  rateLimits: Record<string, { key: string; timestamps: number[]; lastSentAt: number }>,
  key: string,
  maxPerHour: number,
  cooldownMs: number
) {
  const now = Date.now();
  const oneHourAgo = now - 60 * 60 * 1000;
  const entry = rateLimits[key] || { key, timestamps: [], lastSentAt: 0 };
  entry.timestamps = entry.timestamps.filter((t) => t > oneHourAgo);

  if (cooldownMs > 0 && entry.lastSentAt > 0 && now - entry.lastSentAt < cooldownMs) {
    const waitSec = Math.ceil((cooldownMs - (now - entry.lastSentAt)) / 1000);
    throw new Error(`Yeni kod istemek için lütfen ${waitSec} saniye bekle.`);
  }

  if (entry.timestamps.length >= maxPerHour) {
    throw new Error('Saatlik doğrulama kodu limitine ulaşıldı. Lütfen daha sonra tekrar dene.');
  }

  entry.timestamps.push(now);
  entry.lastSentAt = now;
  rateLimits[key] = entry;
}

export async function startOtpChallenge(params: {
  channel: 'email' | 'phone';
  targetRaw: string;
  ip: string;
}): Promise<{
  delivered: boolean;
  provider: string;
  expiresInSeconds: number;
  targetMasked: string;
  error?: string;
}> {
  let target = params.targetRaw.trim();
  if (params.channel === 'email') {
    target = target.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      throw new Error('Geçerli bir e-posta adresi girin.');
    }
  } else {
    target = normalizePhoneNumber(target);
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const salt = crypto.randomBytes(16).toString('hex');
  const codeHash = hashOtp(code, salt);
  const challengeId = 'otp_' + crypto.randomUUID();
  const now = Date.now();

  await mutateStore((db) => {
    checkRateLimit(db.rateLimits, `target:${params.channel}:${target}`, OTP_HOURLY_MAX, OTP_COOLDOWN_MS);
    checkRateLimit(db.rateLimits, `ip:${params.ip}`, IP_HOURLY_MAX, 0);

    const challenge: OtpChallenge = {
      id: challengeId,
      channel: params.channel,
      target,
      codeHash,
      salt,
      attempts: 0,
      maxAttempts: MAX_VERIFY_ATTEMPTS,
      expiresAt: now + OTP_TTL_MS,
      createdAt: now,
    };
    db.otpChallenges[challengeId] = challenge;
  });

  if (params.channel === 'email') {
    const res = await sendTransactionalEmail({
      to: target,
      template: { type: 'otp', code, expiresMinutes: 10 },
    });

    await mutateStore((db) => {
      const ch = db.otpChallenges[challengeId];
      if (ch) {
        ch.provider = res.provider;
        ch.providerMessageId = res.messageId;
        ch.deliveryStatus = res.sent ? 'sent' : 'failed';
      }
    });

    if (!res.sent) {
      throw new Error(res.error || 'E-posta gönderilemedi. Sağlayıcı ayarlarını kontrol et.');
    }

    const [local, domain] = target.split('@');
    return {
      delivered: true,
      provider: res.provider,
      expiresInSeconds: OTP_TTL_MS / 1000,
      targetMasked: `${local.slice(0, 2)}***@${domain}`,
    };
  }

  const smsRes = await sendTransactionalSms({
    to: target,
    body: `Gezegen Okulu doğrulama kodun: ${code}. Bu kod 10 dakika geçerlidir.`,
    template: 'otp',
  });

  await mutateStore((db) => {
    const ch = db.otpChallenges[challengeId];
    if (ch) {
      ch.provider = smsRes.provider;
      ch.providerMessageId = smsRes.messageSid;
      ch.deliveryStatus = smsRes.status || (smsRes.sent ? 'sent' : 'failed');
    }
  });

  if (!smsRes.sent) {
    throw new Error(smsRes.error || 'SMS gönderilemedi. Sağlayıcı ayarlarını kontrol et.');
  }

  return {
    delivered: true,
    provider: smsRes.provider,
    expiresInSeconds: OTP_TTL_MS / 1000,
    targetMasked: `${target.slice(0, 4)}****${target.slice(-2)}`,
  };
}

export async function verifyOtpChallenge(params: {
  channel: 'email' | 'phone';
  targetRaw: string;
  code: string;
  linkToUserId?: string;
  initialProfile?: {
    name?: string;
    grade?: number;
    exam?: string;
    score?: string;
  };
}): Promise<{ token: string; user: UserRecord }> {
  const code = params.code.trim();
  if (!/^\d{6}$/.test(code)) {
    throw new Error('6 haneli doğrulama kodunu eksiksiz girin.');
  }

  const target =
    params.channel === 'email'
      ? params.targetRaw.trim().toLowerCase()
      : normalizePhoneNumber(params.targetRaw);

  return mutateStore((db) => {
    const now = Date.now();
    const challenges = Object.values(db.otpChallenges)
      .filter((c) => c.channel === params.channel && c.target === target && !c.verifiedAt)
      .sort((a, b) => b.createdAt - a.createdAt);

    const latest = challenges[0];
    if (!latest) {
      throw new Error('Aktif doğrulama kodu bulunamadı. Lütfen yeni kod isteyin.');
    }
    if (latest.expiresAt < now) {
      throw new Error('Doğrulama kodunun süresi doldu. Lütfen yeni kod isteyin.');
    }
    if (latest.attempts >= latest.maxAttempts) {
      throw new Error('Çok fazla hatalı deneme yapıldı. Lütfen yeni kod isteyin.');
    }

    latest.attempts += 1;
    if (!verifyOtpHash(code, latest.salt, latest.codeHash)) {
      const remaining = latest.maxAttempts - latest.attempts;
      throw new Error(
        remaining > 0
          ? `Kod hatalı. Kalan deneme hakkı: ${remaining}`
          : 'Çok fazla hatalı deneme yapıldı. Lütfen yeni kod isteyin.'
      );
    }

    latest.verifiedAt = now;

    // Link email/phone to existing user if logged in, otherwise find or create user
    let user: UserRecord | undefined;
    if (params.linkToUserId && db.users[params.linkToUserId]) {
      user = db.users[params.linkToUserId];
      if (params.channel === 'email') user.email = target;
      else user.phone = target;
      user.updatedAt = now;
    } else {
      user = Object.values(db.users).find((u) =>
        params.channel === 'email' ? u.email === target : u.phone === target
      );
      if (!user) {
        user = createBlankUser({
          ...(params.channel === 'email' ? { email: target } : { phone: target }),
          ...(params.initialProfile?.name ? { name: params.initialProfile.name } : {}),
          ...(params.initialProfile?.grade ? { grade: params.initialProfile.grade } : {}),
          ...(params.initialProfile?.exam ? { exam: params.initialProfile.exam } : {}),
          ...(params.initialProfile?.score ? { score: params.initialProfile.score } : {}),
        });
        db.users[user.id] = user;
      }
    }

    const token = signSessionToken(user.id);
    return { token, user };
  });
}

export async function getUserById(userId: string): Promise<UserRecord | null> {
  const db = await readStore();
  return db.users[userId] || null;
}

export async function signInWithGoogleOAuth(params: {
  googleAccessToken: string;
  linkToUserId?: string;
  initialProfile?: {
    name?: string;
    grade?: number;
    exam?: string;
    score?: string;
  };
}): Promise<{ token: string; user: UserRecord }> {
  const { verifyGoogleOAuthToken } = await import('./emailService.ts');
  const info = await verifyGoogleOAuthToken(params.googleAccessToken);
  if (!info.emailVerified) {
    throw new Error('Google hesabınızın e-posta adresi doğrulanmamış.');
  }

  return mutateStore((db) => {
    const now = Date.now();
    let user: UserRecord | undefined;
    if (params.linkToUserId && db.users[params.linkToUserId]) {
      user = db.users[params.linkToUserId];
      user.email = info.email;
      user.updatedAt = now;
    } else {
      user = Object.values(db.users).find((u) => u.email === info.email);
      if (!user) {
        user = createBlankUser({
          email: info.email,
          name: params.initialProfile?.name || info.name || 'Kaşif',
          ...(params.initialProfile?.grade ? { grade: params.initialProfile.grade } : {}),
          ...(params.initialProfile?.exam ? { exam: params.initialProfile.exam } : {}),
          ...(params.initialProfile?.score ? { score: params.initialProfile.score } : {}),
        });
        db.users[user.id] = user;
      }
    }
    const token = signSessionToken(user.id);
    return { token, user };
  });
}

