import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { mutateStore, readStore, type UserRecord } from './server/db/store.ts';
import { generateNovaResponse, getQuotaStatus } from './server/services/aiService.ts';
import {
  getUserById,
  signInWithGoogleOAuth,
  startOtpChallenge,
  verifyOtpChallenge,
  verifySessionToken,
} from './server/services/authService.ts';
import {
  getEmailDiagnostics,
  sendTransactionalEmail,
  sendViaGmailOAuth,
} from './server/services/emailService.ts';
import {
  cancelUserSubscription,
  CATALOG,
  createCheckoutOrder,
  createPaymentIntentOrder,
  FREE_DAILY_AI_MESSAGES,
  getPaymentDiagnostics,
  processIyzicoCallback,
  processStripeWebhook,
  redeemGooglePlayPurchase,
  refundOrder,
  verifyAndSyncStripeSession,
} from './server/services/paymentService.ts';
import {
  getSmsDiagnostics,
  processTwilioStatusWebhook,
  sendTransactionalSms,
} from './server/services/smsService.ts';

dotenv.config();

interface AuthedRequest extends Request {
  userId?: string;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Bu işlem için giriş yapmalısın.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const userId = verifySessionToken(token);
  if (!userId) {
    res.status(401).json({ error: 'Oturumun süresi doldu, lütfen yeniden giriş yap.' });
    return;
  }
  req.userId = userId;
  next();
}

function currentWeekNumber(): number {
  return Math.floor(Date.now() / 6048e5);
}

function serializeUserPublic(u: UserRecord) {
  const quota = getQuotaStatus(u);
  return {
    id: u.id,
    email: u.email,
    phone: u.phone,
    friendCode: u.friendCode,
    name: u.name,
    grade: u.grade,
    exam: u.exam,
    score: u.score,
    avatar: u.avatar,
    xp: u.xp,
    week: u.wk === currentWeekNumber() ? u.week : 0,
    wk: currentWeekNumber(),
    streak: u.streak,
    last: u.last,
    coins: u.coins,
    pendingCoins: u.pendingCoins,
    shield: u.shield,
    boost: u.boost,
    rem: u.rem,
    mail: u.mail,
    friends: u.friends,
    stats: u.stats,
    bd: u.bd,
    cnt: u.cnt,
    wrong: u.wrong,
    done: u.done,
    plan: u.plan,
    eq: u.eq,
    inv: u.inv,
    theme: u.theme,
    exd: u.exd,
    premiumUntil: u.premiumUntil,
    cancelAtPeriodEnd: Boolean(u.cancelAtPeriodEnd),
    planStatus: quota,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // 1. Webhooks MUST be mounted before express.json() so raw buffers and form payloads stay intact
  app.post(
    '/api/webhooks/stripe',
    express.raw({ type: 'application/json' }),
    async (req: Request, res: Response) => {
      const signature = req.headers['stripe-signature'];
      if (typeof signature !== 'string' || !Buffer.isBuffer(req.body)) {
        res.status(400).json({ error: 'Eksik Stripe imzası veya ham gövde.' });
        return;
      }
      const result = await processStripeWebhook({ rawBody: req.body, signature });
      if (!result.ok) {
        res.status(result.statusCode).json({ error: result.error });
        return;
      }
      res.status(200).json({ received: true });
    }
  );

  app.post(
    '/api/webhooks/twilio/status',
    express.urlencoded({ extended: false }),
    async (req: Request, res: Response) => {
      const signature = String(req.headers['x-twilio-signature'] || '');
      const protocol = (req.headers['x-forwarded-proto'] as string) || req.protocol;
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const fullUrl = `${protocol}://${host}${req.originalUrl}`;
      const result = await processTwilioStatusWebhook({
        signature,
        fullUrl,
        body: req.body as Record<string, string>,
      });
      if (!result.ok) {
        res.status(result.statusCode).send(result.error || 'Forbidden');
        return;
      }
      res.status(200).type('text/plain').send('OK');
    }
  );

  // 2. JSON body parser for standard API routes
  app.use(express.json({ limit: '1mb' }));

  // 3. Health & integration diagnostics (booleans only, never exposes secret values)
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: Date.now() });
  });

  app.get('/api/integrations/status', (_req, res) => {
    res.json({
      gemini: {
        configured: Boolean((process.env.GEMINI_API_KEY || '').trim()),
      },
      email: { ...getEmailDiagnostics(), gmailOAuthSupported: true },
      sms: getSmsDiagnostics(),
      payment: getPaymentDiagnostics(),
      appUrlConfigured: Boolean((process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || '').trim()),
    });
  });

  // 4. Auth routes (Email & Phone OTP)
  const emailStartSchema = z.object({
    email: z.string().email('Geçerli bir e-posta adresi girin.'),
  });
  app.post('/api/auth/email/start', async (req, res) => {
    const parsed = emailStartSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Geçersiz e-posta.' });
      return;
    }
    try {
      const result = await startOtpChallenge({
        channel: 'email',
        targetRaw: parsed.data.email,
        ip: getClientIp(req),
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Kod gönderilemedi.' });
    }
  });

  const emailVerifySchema = z.object({
    email: z.string().email(),
    code: z.string().min(6).max(6),
    initialProfile: z
      .object({
        name: z.string().max(60).optional(),
        grade: z.number().int().min(5).max(13).optional(),
        exam: z.string().max(40).optional(),
        score: z.string().max(16).optional(),
      })
      .optional(),
  });
  app.post('/api/auth/email/verify', async (req: AuthedRequest, res) => {
    const parsed = emailVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'E-posta ve 6 haneli kodu kontrol edin.' });
      return;
    }
    try {
      const authHeader = req.headers.authorization || '';
      const existingUserId = authHeader.startsWith('Bearer ')
        ? verifySessionToken(authHeader.slice(7).trim()) || undefined
        : undefined;

      const { token, user } = await verifyOtpChallenge({
        channel: 'email',
        targetRaw: parsed.data.email,
        code: parsed.data.code,
        linkToUserId: existingUserId,
        initialProfile: parsed.data.initialProfile,
      });
      res.json({ token, user: serializeUserPublic(user) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Doğrulama başarısız.' });
    }
  });

  const phoneStartSchema = z.object({
    phone: z.string().min(7, 'Geçerli bir telefon numarası girin.').max(24),
  });
  app.post('/api/auth/phone/start', async (req, res) => {
    const parsed = phoneStartSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Geçersiz telefon numarası.' });
      return;
    }
    try {
      const result = await startOtpChallenge({
        channel: 'phone',
        targetRaw: parsed.data.phone,
        ip: getClientIp(req),
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'SMS gönderilemedi.' });
    }
  });

  const phoneVerifySchema = z.object({
    phone: z.string().min(7).max(24),
    code: z.string().min(6).max(6),
    initialProfile: z
      .object({
        name: z.string().max(60).optional(),
        grade: z.number().int().min(5).max(13).optional(),
        exam: z.string().max(40).optional(),
        score: z.string().max(16).optional(),
      })
      .optional(),
  });
  app.post('/api/auth/phone/verify', async (req: AuthedRequest, res) => {
    const parsed = phoneVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Telefon ve 6 haneli kodu kontrol edin.' });
      return;
    }
    try {
      const authHeader = req.headers.authorization || '';
      const existingUserId = authHeader.startsWith('Bearer ')
        ? verifySessionToken(authHeader.slice(7).trim()) || undefined
        : undefined;

      const { token, user } = await verifyOtpChallenge({
        channel: 'phone',
        targetRaw: parsed.data.phone,
        code: parsed.data.code,
        linkToUserId: existingUserId,
        initialProfile: parsed.data.initialProfile,
      });
      res.json({ token, user: serializeUserPublic(user) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Doğrulama başarısız.' });
    }
  });

  const googleAuthSchema = z.object({
    accessToken: z.string().min(10),
    initialProfile: z
      .object({
        name: z.string().max(60).optional(),
        grade: z.number().int().min(5).max(13).optional(),
        exam: z.string().max(40).optional(),
        score: z.string().max(16).optional(),
      })
      .optional(),
  });
  app.post('/api/auth/google', async (req: AuthedRequest, res) => {
    const parsed = googleAuthSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Geçersiz Google oturum jetonu.' });
      return;
    }
    try {
      const authHeader = req.headers.authorization || '';
      const existingUserId = authHeader.startsWith('Bearer ')
        ? verifySessionToken(authHeader.slice(7).trim()) || undefined
        : undefined;

      const { token, user } = await signInWithGoogleOAuth({
        googleAccessToken: parsed.data.accessToken,
        linkToUserId: existingUserId,
        initialProfile: parsed.data.initialProfile,
      });
      res.json({ token, user: serializeUserPublic(user) });
    } catch (err) {
      res.status(401).json({
        error: err instanceof Error ? err.message : 'Google ile giriş doğrulanamadı.',
      });
    }
  });

  // 5. User profile, progress sync, reminders, and parent report emails
  app.get('/api/me', requireAuth, async (req: AuthedRequest, res) => {
    const user = await getUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
      return;
    }
    const db = await readStore();
    const orders = Object.values(db.orders)
      .filter((o) => o.userId === user.id)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 20);
    const deliveryLogs = db.deliveryLogs
      .filter((l) => l.userId === user.id)
      .slice(0, 15);
    res.json({
      user: serializeUserPublic(user),
      plan: getQuotaStatus(user),
      pendingCoins: user.pendingCoins || 0,
      orders,
      deliveryLogs,
    });
  });

  const syncSchema = z.object({
    name: z.string().min(1).max(60).optional(),
    grade: z.number().int().min(5).max(13).optional(),
    exam: z.string().max(40).optional(),
    score: z.string().max(16).optional(),
    avatar: z
      .object({
        e: z.string().max(16),
        c: z.string().max(24),
        acc: z.string().max(16).optional(),
        pat: z.string().max(24).optional(),
        mode: z.enum(['bitmoji', 'emoji']).optional(),
        bit: z.record(z.string(), z.union([z.string().max(32), z.boolean()])).optional(),
      })
      .optional(),
    xp: z.number().int().min(0).optional(),
    week: z.number().int().min(0).optional(),
    wk: z.number().int().min(0).optional(),
    streak: z.number().int().min(0).optional(),
    last: z.string().max(20).optional(),
    coins: z.number().int().min(0).optional(),
    shield: z.number().int().min(0).optional(),
    boost: z.number().min(0).optional(),
    rem: z
      .object({
        on: z.boolean(),
        t: z.string().max(10),
        last: z.string().max(20).optional(),
      })
      .nullable()
      .optional(),
    mail: z.boolean().optional(),
    tz: z.number().int().optional(),
    stats: z.record(z.string(), z.object({ c: z.number().int().min(0), t: z.number().int().min(0) })).optional(),
    bd: z.record(z.string(), z.string()).optional(),
    cnt: z
      .object({
        q: z.number().int().min(0),
        ok: z.number().int().min(0),
        perfect: z.number().int().min(0),
        pdf: z.number().int().min(0),
        puz: z.number().int().min(0),
        exam: z.number().int().min(0),
        min: z.number().int().min(0),
        fix: z.number().int().min(0),
        card: z.number().int().min(0),
      })
      .optional(),
    wrong: z
      .array(
        z.object({
          q: z.string(),
          o: z.array(z.string()),
          a: z.number().int(),
          e: z.string().optional(),
        })
      )
      .max(60)
      .optional(),
    done: z.record(z.string(), z.string()).optional(),
    plan: z
      .object({
        wk: z.number().int(),
        days: z.array(z.array(z.object({ k: z.string(), d: z.number().int() }))),
      })
      .nullable()
      .optional(),
    eq: z.record(z.string(), z.string()).optional(),
    inv: z.record(z.string(), z.number().int()).optional(),
    theme: z.enum(['auto', 'light', 'dark']).optional(),
    exd: z.string().max(20).optional(),
  });

  app.post('/api/me/sync', requireAuth, async (req: AuthedRequest, res) => {
    const parsed = syncSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Geçersiz senkronizasyon verisi.' });
      return;
    }
    const d = parsed.data;
    const updated = await mutateStore((db) => {
      const u = db.users[req.userId!];
      if (!u) return null;
      if (d.name !== undefined) u.name = d.name;
      if (d.grade !== undefined) u.grade = d.grade;
      if (d.exam !== undefined) u.exam = d.exam;
      if (d.score !== undefined) u.score = d.score;
      if (d.avatar !== undefined) u.avatar = d.avatar;
      if (d.xp !== undefined) u.xp = d.xp;
      if (d.week !== undefined) u.week = d.week;
      if (d.wk !== undefined) u.wk = d.wk;
      if (d.streak !== undefined) u.streak = d.streak;
      if (d.last !== undefined) u.last = d.last;
      if (d.coins !== undefined) u.coins = d.coins;
      if (d.shield !== undefined) u.shield = d.shield;
      if (d.boost !== undefined) u.boost = d.boost;
      if (d.rem !== undefined) u.rem = d.rem;
      if (d.mail !== undefined) u.mail = d.mail;
      if (d.tz !== undefined) u.tz = d.tz;
      if (d.stats !== undefined) u.stats = d.stats;
      if (d.bd !== undefined) u.bd = d.bd;
      if (d.cnt !== undefined) u.cnt = d.cnt;
      if (d.wrong !== undefined) u.wrong = d.wrong;
      if (d.done !== undefined) u.done = d.done;
      if (d.plan !== undefined) u.plan = d.plan;
      if (d.eq !== undefined) u.eq = d.eq;
      if (d.inv !== undefined) u.inv = d.inv;
      if (d.theme !== undefined) u.theme = d.theme;
      if (d.exd !== undefined) u.exd = d.exd;
      u.updatedAt = Date.now();
      return u;
    });
    if (!updated) {
      res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
      return;
    }
    res.json({ ok: true, user: serializeUserPublic(updated) });
  });

  app.post('/api/me/claim', requireAuth, async (req: AuthedRequest, res) => {
    const claimed = await mutateStore((db) => {
      const u = db.users[req.userId!];
      if (!u) return 0;
      const amt = u.pendingCoins || 0;
      if (amt > 0) {
        u.coins = (u.coins || 0) + amt;
        u.pendingCoins = 0;
        u.updatedAt = Date.now();
      }
      return amt;
    });
    res.json({ coins: claimed });
  });

  const reminderChannelSchema = z.object({
    channel: z.enum(['email', 'sms']),
  });
  app.post('/api/me/send-reminder', requireAuth, async (req: AuthedRequest, res) => {
    const parsed = reminderChannelSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Kanal seçimi geçersiz.' });
      return;
    }
    const user = await getUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
      return;
    }

    if (parsed.data.channel === 'email') {
      if (!user.email) {
        res.status(400).json({ error: 'Önce hesabına bir e-posta adresi bağlamalısın.' });
        return;
      }
      const appUrl = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || '').trim();
      const gmailToken = String(req.headers['x-gmail-access-token'] || '').trim();
      const result = gmailToken
        ? await sendViaGmailOAuth({
            accessToken: gmailToken,
            to: user.email,
            userId: user.id,
            template: {
              type: 'reminder',
              name: user.name,
              streak: user.streak,
              appUrl,
            },
          })
        : await sendTransactionalEmail({
            to: user.email,
            userId: user.id,
            template: {
              type: 'reminder',
              name: user.name,
              streak: user.streak,
              appUrl,
            },
          });
      if (!result.sent) {
        res.status(502).json({ error: result.error || 'Hatırlatma e-postası gönderilemedi.' });
        return;
      }
      res.json({ ok: true, provider: result.provider, messageId: result.messageId });
      return;
    }

    if (!user.phone) {
      res.status(400).json({ error: 'Önce hesabına bir telefon numarası bağlamalısın.' });
      return;
    }
    const smsRes = await sendTransactionalSms({
      to: user.phone,
      userId: user.id,
      template: 'reminder',
      body: `Gezegen Okulu: Selam ${user.name}! ${user.streak} günlük serini korumak için bugünkü kısa tekrarını yapmayı unutma.`,
    });
    if (!smsRes.sent) {
      res.status(502).json({ error: smsRes.error || 'Hatırlatma SMS gönderilemedi.' });
      return;
    }
    res.json({ ok: true, provider: smsRes.provider, messageSid: smsRes.messageSid });
  });

  const parentReportSchema = z.object({
    recipientEmail: z.string().email('Geçerli bir veli e-posta adresi girin.'),
    reportText: z.string().min(10).max(5000),
  });
  app.post('/api/me/send-parent-report', requireAuth, async (req: AuthedRequest, res) => {
    const parsed = parentReportSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Geçersiz rapor verisi.' });
      return;
    }
    const user = await getUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
      return;
    }
    const gmailToken = String(req.headers['x-gmail-access-token'] || '').trim();
    const result = gmailToken
      ? await sendViaGmailOAuth({
          accessToken: gmailToken,
          to: parsed.data.recipientEmail,
          userId: user.id,
          template: {
            type: 'parent_report',
            studentName: user.name,
            reportText: parsed.data.reportText,
          },
        })
      : await sendTransactionalEmail({
          to: parsed.data.recipientEmail,
          userId: user.id,
          template: {
            type: 'parent_report',
            studentName: user.name,
            reportText: parsed.data.reportText,
          },
        });
    if (!result.sent) {
      res.status(502).json({ error: result.error || 'Ebeveyn raporu gönderilemedi.' });
      return;
    }
    res.json({ ok: true, provider: result.provider, messageId: result.messageId });
  });

  app.post('/api/me/delete', requireAuth, async (req: AuthedRequest, res) => {
    await mutateStore((db) => {
      delete db.users[req.userId!];
    });
    res.json({ ok: true });
  });

  // 6. Friends leaderboard & Live Duel rooms
  app.get('/api/friends', requireAuth, async (req: AuthedRequest, res) => {
    const db = await readStore();
    const me = db.users[req.userId!];
    if (!me) {
      res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
      return;
    }
    const wk = currentWeekNumber();
    const rows = [
      {
        id: me.id,
        name: me.name,
        avatar: me.avatar.e,
        xp: me.wk === wk ? me.week : 0,
        me: true,
      },
    ];
    for (const fid of me.friends || []) {
      const f = db.users[fid];
      if (f) {
        rows.push({
          id: f.id,
          name: f.name,
          avatar: f.avatar.e,
          xp: f.wk === wk ? f.week : 0,
          me: false,
        });
      }
    }
    rows.sort((a, b) => b.xp - a.xp);
    res.json({ code: me.friendCode, rows });
  });

  app.post('/api/friends/add', requireAuth, async (req: AuthedRequest, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'Arkadaş kodu girin.' });
      return;
    }
    try {
      const added = await mutateStore((db) => {
        const me = db.users[req.userId!];
        if (!me) throw new Error('Kullanıcı bulunamadı.');
        const target = Object.values(db.users).find(
          (u) => u.friendCode === code && u.id !== me.id
        );
        if (!target) throw new Error('Bu kodla arkadaş bulunamadı.');
        if (!me.friends.includes(target.id)) {
          me.friends.push(target.id);
          me.updatedAt = Date.now();
        }
        return { id: target.id, name: target.name, avatar: target.avatar.e };
      });
      res.json({ ok: true, friend: added });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Eklenemedi.' });
    }
  });

  app.post('/api/duels/create', requireAuth, async (req: AuthedRequest, res) => {
    const code = crypto.randomBytes(2).toString('hex').toUpperCase();
    const room = await mutateStore((db) => {
      const me = db.users[req.userId!];
      if (!me) throw new Error('Kullanıcı bulunamadı.');
      const duel = {
        code,
        hostUserId: me.id,
        hostName: me.name,
        status: 'waiting' as const,
        createdAt: Date.now(),
      };
      db.duels[code] = duel;
      return duel;
    });
    res.json(room);
  });

  app.post('/api/duels/join', requireAuth, async (req: AuthedRequest, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    try {
      const room = await mutateStore((db) => {
        const me = db.users[req.userId!];
        const duel = db.duels[code];
        if (!me || !duel) throw new Error('Düello odası bulunamadı.');
        if (duel.hostUserId === me.id) return duel;
        duel.guestUserId = me.id;
        duel.guestName = me.name;
        return duel;
      });
      res.json(room);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Oda bulunamadı.' });
    }
  });

  app.post('/api/duels/:code/questions', requireAuth, async (req: AuthedRequest, res) => {
    const code = req.params.code.toUpperCase();
    const questions = req.body?.questions;
    if (!Array.isArray(questions) || questions.length === 0) {
      res.status(400).json({ error: 'Sorular geçersiz.' });
      return;
    }
    const room = await mutateStore((db) => {
      const duel = db.duels[code];
      if (!duel || duel.hostUserId !== req.userId) return null;
      duel.questions = questions.slice(0, 5);
      duel.status = 'playing';
      return duel;
    });
    if (!room) {
      res.status(404).json({ error: 'Oda bulunamadı.' });
      return;
    }
    res.json(room);
  });

  app.get('/api/duels/:code', requireAuth, async (req: AuthedRequest, res) => {
    const db = await readStore();
    const duel = db.duels[req.params.code.toUpperCase()];
    if (!duel) {
      res.status(404).json({ error: 'Düello odası bulunamadı.' });
      return;
    }
    res.json(duel);
  });

  app.post('/api/duels/:code/score', requireAuth, async (req: AuthedRequest, res) => {
    const score = Number(req.body?.score);
    if (!Number.isFinite(score) || score < 0) {
      res.status(400).json({ error: 'Geçersiz skor.' });
      return;
    }
    const duel = await mutateStore((db) => {
      const room = db.duels[req.params.code.toUpperCase()];
      if (!room) return null;
      if (room.hostUserId === req.userId) room.hostScore = score;
      else if (room.guestUserId === req.userId) room.guestScore = score;
      if (room.hostScore !== undefined && room.guestScore !== undefined) {
        room.status = 'finished';
      }
      return room;
    });
    if (!duel) {
      res.status(404).json({ error: 'Oda bulunamadı.' });
      return;
    }
    res.json(duel);
  });

  // 7. Nova AI endpoint (@google/genai Interactions API)
  const aiRequestSchema = z.object({
    prompt: z.string().min(1).max(20000),
    systemInstruction: z.string().max(4000).optional(),
    jsonSchema: z.record(z.string(), z.unknown()).optional(),
  });
  app.post('/api/ai', requireAuth, async (req: AuthedRequest, res) => {
    const parsed = aiRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Geçersiz yapay zeka isteği.' });
      return;
    }
    try {
      const result = await generateNovaResponse({
        userId: req.userId!,
        prompt: parsed.data.prompt,
        systemInstruction: parsed.data.systemInstruction,
        jsonSchema: parsed.data.jsonSchema,
      });
      res.json(result);
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode || 500;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Yapay zeka yanıtı alınamadı.',
      });
    }
  });

  // 8. Shop catalog & Payment workflows (Stripe, iyzico, Google Play)
  app.get('/api/shop/catalog', (_req, res) => {
    res.json({
      free: FREE_DAILY_AI_MESSAGES,
      items: CATALOG,
      diagnostics: getPaymentDiagnostics(),
    });
  });

  app.get('/api/payments/orders', requireAuth, async (req: AuthedRequest, res) => {
    const db = await readStore();
    const orders = Object.values(db.orders)
      .filter((o) => o.userId === req.userId)
      .sort((a, b) => b.createdAt - a.createdAt);
    res.json({ orders });
  });

  const checkoutSchema = z.object({
    itemId: z.string().min(1),
    idempotencyKey: z.string().max(120).optional(),
  });
  app.post('/api/payments/checkout', requireAuth, async (req: AuthedRequest, res) => {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Geçersiz ürün seçimi.' });
      return;
    }
    try {
      const originHeader =
        (req.headers.origin as string | undefined) ||
        `${(req.headers['x-forwarded-proto'] as string) || req.protocol}://${req.headers['x-forwarded-host'] || req.headers.host}`;
      const result = await createCheckoutOrder({
        userId: req.userId!,
        itemId: parsed.data.itemId,
        idempotencyKey: parsed.data.idempotencyKey,
        originHeader,
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Ödeme oturumu başlatılamadı.',
      });
    }
  });

  app.post('/api/payments/intent', requireAuth, async (req: AuthedRequest, res) => {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Geçersiz ürün seçimi.' });
      return;
    }
    try {
      const result = await createPaymentIntentOrder({
        userId: req.userId!,
        itemId: parsed.data.itemId,
        idempotencyKey: parsed.data.idempotencyKey,
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Ödeme niyeti oluşturulamadı.',
      });
    }
  });

  app.post('/api/payments/sync-order', requireAuth, async (req: AuthedRequest, res) => {
    const orderId = String(req.body?.orderId || '').trim();
    if (!orderId) {
      res.status(400).json({ error: 'Sipariş numarası gerekli.' });
      return;
    }
    try {
      const order = await verifyAndSyncStripeSession({
        userId: req.userId!,
        orderId,
      });
      const user = await getUserById(req.userId!);
      res.json({
        order,
        plan: user ? getQuotaStatus(user) : { premium: false, left: 0 },
        pendingCoins: user?.pendingCoins || 0,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Sipariş durumu sorgulanamadı.',
      });
    }
  });

  app.post('/api/payments/refund', requireAuth, async (req: AuthedRequest, res) => {
    const orderId = String(req.body?.orderId || '').trim();
    if (!orderId) {
      res.status(400).json({ error: 'Sipariş numarası gerekli.' });
      return;
    }
    try {
      const order = await refundOrder({
        userId: req.userId!,
        orderId,
      });
      const user = await getUserById(req.userId!);
      res.json({
        order,
        user: user ? serializeUserPublic(user) : null,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'İade işlemi gerçekleştirilemedi.',
      });
    }
  });

  app.post('/api/payments/cancel-subscription', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const immediate = Boolean(req.body?.immediate);
      const result = await cancelUserSubscription({
        userId: req.userId!,
        immediate,
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Abonelik iptal edilemedi.',
      });
    }
  });

  app.post('/api/shop/redeem', requireAuth, async (req: AuthedRequest, res) => {
    const productId = String(req.body?.productId || '').trim();
    const purchaseToken = String(req.body?.purchaseToken || '').trim();
    if (!productId || !purchaseToken) {
      res.status(400).json({ error: 'Eksik Google Play satın alma bilgisi.' });
      return;
    }
    try {
      await redeemGooglePlayPurchase({
        userId: req.userId!,
        productId,
        purchaseToken,
      });
      const user = await getUserById(req.userId!);
      res.json({
        plan: user ? getQuotaStatus(user) : { premium: false, left: 0 },
        pendingCoins: user?.pendingCoins || 0,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Satın alma doğrulanamadı.',
      });
    }
  });

  app.all('/api/payments/iyzico/callback', express.urlencoded({ extended: false }), async (req, res) => {
    const orderId = String(req.query.orderId || '').trim();
    const token = String((req.body as Record<string, string>)?.token || req.query.token || '').trim();
    if (!orderId || !token) {
      res.status(400).send('Eksik iyzico callback parametresi.');
      return;
    }
    try {
      const result = await processIyzicoCallback({ orderId, token });
      res.redirect(`/?checkout=${result.ok ? 'success' : 'failed'}&orderId=${encodeURIComponent(orderId)}`);
    } catch (err) {
      res.status(500).send(err instanceof Error ? err.message : 'iyzico doğrulama hatası.');
    }
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API uç noktası bulunamadı.' });
  });

  // 9. Frontend serving (Vite middleware in dev, dist/ in production)
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const isExternalPaaS = Boolean(process.env.RENDER || process.env.RAILWAY_ENVIRONMENT || process.env.FLY_APP_NAME);
  const port = isExternalPaaS ? Number(process.env.PORT || 3000) : 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Gezegen Okulu server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
