import crypto from 'node:crypto';
import twilio from 'twilio';
import { mutateStore } from '../db/store.ts';

const { validateRequest } = twilio;

export interface SmsSendResult {
  sent: boolean;
  provider: 'twilio' | 'custom-http' | 'unconfigured';
  messageSid?: string;
  status?: string;
  error?: string;
}

export function normalizePhoneNumber(raw: string): string {
  const cleaned = raw.replace(/[\s\-().]/g, '').trim();
  if (!cleaned) {
    throw new Error('Geçerli bir telefon numarası girin.');
  }

  // Turkish local formats: 05xxxxxxxxx -> +905xxxxxxxxx, 5xxxxxxxxx -> +905xxxxxxxxx
  let normalized = cleaned;
  if (/^05\d{9}$/.test(cleaned)) {
    normalized = '+90' + cleaned.slice(1);
  } else if (/^5\d{9}$/.test(cleaned)) {
    normalized = '+90' + cleaned;
  } else if (/^905\d{9}$/.test(cleaned)) {
    normalized = '+' + cleaned;
  } else if (cleaned.startsWith('00')) {
    normalized = '+' + cleaned.slice(2);
  }

  if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
    throw new Error('Telefon numarası uluslararası biçimde olmalıdır (örn. 05XX XXX XX XX veya +905XXXXXXXXX).');
  }

  return normalized;
}

export function maskPhoneNumber(e164: string): string {
  if (e164.length < 6) return '***';
  return `${e164.slice(0, 4)}****${e164.slice(-2)}`;
}

function isSafeExternalHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function getSmsConfig() {
  const mode = (process.env.SMS_PROVIDER || 'auto').toLowerCase();
  const accountSid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
  const authToken = (process.env.TWILIO_AUTH_TOKEN || '').trim();
  const fromNumber = (process.env.TWILIO_FROM_NUMBER || '').trim();
  const messagingServiceSid = (process.env.TWILIO_MESSAGING_SERVICE_SID || '').trim();
  const customUrl = (process.env.CUSTOM_SMS_API_URL || '').trim();
  const customKey = (process.env.CUSTOM_SMS_API_KEY || '').trim();
  const customSender = (process.env.CUSTOM_SMS_SENDER || 'GEZEGEN').trim();

  const hasTwilio = Boolean(accountSid && authToken && (fromNumber || messagingServiceSid));
  const hasCustom = Boolean(customUrl && customKey && isSafeExternalHttpsUrl(customUrl));

  let active: 'twilio' | 'custom-http' | 'unconfigured' = 'unconfigured';
  if (mode === 'twilio' && hasTwilio) active = 'twilio';
  else if (mode === 'custom' && hasCustom) active = 'custom-http';
  else if (mode === 'auto') {
    if (hasTwilio) active = 'twilio';
    else if (hasCustom) active = 'custom-http';
  }

  return {
    active,
    accountSid,
    authToken,
    fromNumber,
    messagingServiceSid,
    customUrl,
    customKey,
    customSender,
    hasTwilio,
    hasCustom,
  };
}

export function getSmsDiagnostics() {
  const cfg = getSmsConfig();
  return {
    configured: cfg.active !== 'unconfigured',
    provider: cfg.active,
    availableProviders: {
      twilio: cfg.hasTwilio,
      customHttp: cfg.hasCustom,
    },
  };
}

export async function sendTransactionalSms(params: {
  to: string;
  body: string;
  template: string;
  userId?: string;
}): Promise<SmsSendResult> {
  const e164 = normalizePhoneNumber(params.to);
  const masked = maskPhoneNumber(e164);
  const cfg = getSmsConfig();

  if (cfg.active === 'unconfigured') {
    const errorMsg =
      'SMS sağlayıcısı yapılandırılmadı (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN ve TWILIO_FROM_NUMBER/TWILIO_MESSAGING_SERVICE_SID veya CUSTOM_SMS_API_URL gerekli).';
    await mutateStore((db) => {
      db.deliveryLogs.unshift({
        id: crypto.randomUUID(),
        userId: params.userId,
        channel: 'sms',
        recipientMasked: masked,
        template: params.template,
        provider: 'unconfigured',
        status: 'unconfigured',
        errorMessage: errorMsg,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });
    return { sent: false, provider: 'unconfigured', error: errorMsg };
  }

  try {
    if (cfg.active === 'twilio') {
      const client = twilio(cfg.accountSid, cfg.authToken);
      const appUrl = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || '')
        .trim()
        .replace(/\/$/, '');
      const statusCallback =
        appUrl && appUrl.startsWith('https://')
          ? `${appUrl}/api/webhooks/twilio/status`
          : undefined;

      const msg = await client.messages.create({
        to: e164,
        body: params.body,
        ...(cfg.messagingServiceSid
          ? { messagingServiceSid: cfg.messagingServiceSid }
          : { from: cfg.fromNumber }),
        ...(statusCallback ? { statusCallback } : {}),
      });

      await mutateStore((db) => {
        db.deliveryLogs.unshift({
          id: crypto.randomUUID(),
          userId: params.userId,
          channel: 'sms',
          recipientMasked: masked,
          template: params.template,
          provider: 'twilio',
          providerMessageId: msg.sid,
          status: msg.status === 'delivered' ? 'delivered' : 'queued',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      return {
        sent: true,
        provider: 'twilio',
        messageSid: msg.sid,
        status: msg.status,
      };
    }

    // Custom HTTPS SMS webhook adapter
    const res = await fetch(cfg.customUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.customKey}`,
      },
      body: JSON.stringify({
        to: e164,
        sender: cfg.customSender,
        message: params.body,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { id?: string; messageId?: string; error?: string };
    if (!res.ok) {
      throw new Error(data.error || `Özel SMS sağlayıcı hatası (${res.status})`);
    }

    const messageSid = data.messageId || data.id || crypto.randomUUID();
    await mutateStore((db) => {
      db.deliveryLogs.unshift({
        id: crypto.randomUUID(),
        userId: params.userId,
        channel: 'sms',
        recipientMasked: masked,
        template: params.template,
        provider: 'custom-http',
        providerMessageId: messageSid,
        status: 'sent',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });

    return { sent: true, provider: 'custom-http', messageSid, status: 'sent' };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'SMS gönderilemedi.';
    await mutateStore((db) => {
      db.deliveryLogs.unshift({
        id: crypto.randomUUID(),
        userId: params.userId,
        channel: 'sms',
        recipientMasked: masked,
        template: params.template,
        provider: cfg.active,
        status: 'failed',
        errorMessage: message,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });
    return { sent: false, provider: cfg.active, error: message };
  }
}

export async function processTwilioStatusWebhook(params: {
  signature: string;
  fullUrl: string;
  body: Record<string, string>;
}): Promise<{ ok: boolean; statusCode: number; error?: string }> {
  const cfg = getSmsConfig();
  if (!cfg.authToken) {
    return { ok: false, statusCode: 503, error: 'TWILIO_AUTH_TOKEN tanımlı değil.' };
  }

  const valid = validateRequest(cfg.authToken, params.signature, params.fullUrl, params.body);
  if (!valid) {
    return { ok: false, statusCode: 403, error: 'Geçersiz Twilio webhook imzası.' };
  }

  const messageSid = params.body.MessageSid || params.body.SmsSid;
  const messageStatus = (params.body.MessageStatus || params.body.SmsStatus || '').toLowerCase();
  const errorMessage = params.body.ErrorCode
    ? `Twilio Hata Kodu: ${params.body.ErrorCode}`
    : undefined;

  if (messageSid) {
    await mutateStore((db) => {
      const log = db.deliveryLogs.find((l) => l.providerMessageId === messageSid);
      if (log) {
        if (messageStatus === 'delivered') log.status = 'delivered';
        else if (messageStatus === 'sent') log.status = 'sent';
        else if (messageStatus === 'failed' || messageStatus === 'undelivered') {
          log.status = 'failed';
          log.errorMessage = errorMessage || 'SMS teslim edilemedi.';
        }
        log.updatedAt = Date.now();
      }
      for (const ch of Object.values(db.otpChallenges)) {
        if (ch.providerMessageId === messageSid) {
          ch.deliveryStatus = messageStatus;
        }
      }
    });
  }

  return { ok: true, statusCode: 200 };
}
