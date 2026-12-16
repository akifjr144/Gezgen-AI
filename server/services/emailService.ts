import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { mutateStore } from '../db/store.ts';

export interface EmailSendResult {
  sent: boolean;
  provider: 'resend' | 'gmail-smtp' | 'smtp' | 'unconfigured';
  messageId?: string;
  error?: string;
}

export type EmailTemplate =
  | { type: 'otp'; code: string; expiresMinutes: number }
  | { type: 'reminder'; name: string; streak: number; appUrl: string }
  | { type: 'parent_report'; studentName: string; reportText: string }
  | {
      type: 'payment_receipt';
      name: string;
      itemTitle: string;
      amountFormatted: string;
      orderId: string;
      status: 'paid' | 'refunded' | 'canceled';
    };

function escapeHtml(value: string): string {
  return String(value).replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&#39;';
      default:
        return ch;
    }
  });
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

function getEmailProviderConfig() {
  const mode = (process.env.EMAIL_PROVIDER || 'auto').toLowerCase();
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const gmailUser = (process.env.GMAIL_USER || '').trim();
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').trim();
  const smtpHost = (process.env.SMTP_HOST || '').trim();
  const smtpPort = Number(process.env.SMTP_PORT || '587');
  const smtpSecure = String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true';
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  const fromAddress =
    (process.env.EMAIL_FROM || '').trim() ||
    (gmailUser ? `Gezegen Okulu <${gmailUser}>` : '') ||
    (resendKey ? 'Gezegen Okulu <onboarding@resend.dev>' : '');

  const hasResend = Boolean(resendKey);
  const hasGmail = Boolean(gmailUser && gmailPass);
  const hasSmtp = Boolean(smtpHost && smtpUser && smtpPass);

  let active: 'resend' | 'gmail-smtp' | 'smtp' | 'unconfigured' = 'unconfigured';
  if (mode === 'resend' && hasResend) active = 'resend';
  else if (mode === 'smtp' && (hasGmail || hasSmtp)) active = hasSmtp ? 'smtp' : 'gmail-smtp';
  else if (mode === 'auto') {
    if (hasResend) active = 'resend';
    else if (hasGmail) active = 'gmail-smtp';
    else if (hasSmtp) active = 'smtp';
  }

  return {
    active,
    fromAddress,
    resendKey,
    gmailUser,
    gmailPass,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
    hasResend,
    hasGmail,
    hasSmtp,
  };
}

export function getEmailDiagnostics() {
  const cfg = getEmailProviderConfig();
  return {
    configured: cfg.active !== 'unconfigured',
    provider: cfg.active,
    fromConfigured: Boolean(cfg.fromAddress),
    availableProviders: {
      resend: cfg.hasResend,
      gmailSmtp: cfg.hasGmail,
      customSmtp: cfg.hasSmtp,
    },
  };
}

function buildEmailContent(tpl: EmailTemplate): {
  subject: string;
  html: string;
  text: string;
  templateName: string;
} {
  const shell = (title: string, bodyHtml: string) => `
  <!doctype html>
  <html lang="tr">
    <body style="margin:0;padding:24px;background:#f4f6fb;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#0f172a;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
        <tr>
          <td style="padding:20px 24px;background:#0f172a;color:#ffffff;">
            <strong style="font-size:18px;letter-spacing:-0.01em;">Gezegen Okulu</strong>
          </td>
        </tr>
        <tr>
          <td style="padding:24px;">
            <h1 style="margin:0 0 12px;font-size:20px;color:#0f172a;">${escapeHtml(title)}</h1>
            ${bodyHtml}
          </td>
        </tr>
        <tr>
          <td style="padding:16px 24px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
            Bu e-posta Gezegen Okulu hesabınla ilgili otomatik gönderilmiştir.
          </td>
        </tr>
      </table>
    </body>
  </html>`;

  if (tpl.type === 'otp') {
    const code = escapeHtml(tpl.code);
    return {
      templateName: 'otp',
      subject: `Gezegen Okulu Giriş Kodun: ${tpl.code}`,
      text: `Gezegen Okulu doğrulama kodun: ${tpl.code}\nBu kod ${tpl.expiresMinutes} dakika boyunca geçerlidir. Kimseyle paylaşma.`,
      html: shell(
        'Giriş Doğrulama Kodun',
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">Hesabına giriş yapmak için aşağıdaki 6 haneli kodu kullanabilirsin:</p>
         <div style="margin:16px 0;padding:16px;text-align:center;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;font-family:monospace;font-size:28px;font-weight:700;letter-spacing:8px;color:#0f172a;">${code}</div>
         <p style="margin:0;font-size:13px;color:#64748b;">Kod ${tpl.expiresMinutes} dakika geçerlidir. Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.</p>`
      ),
    };
  }

  if (tpl.type === 'reminder') {
    const safeName = escapeHtml(tpl.name);
    const safeUrl = escapeHtml(tpl.appUrl || '');
    return {
      templateName: 'reminder',
      subject: `Ders Zamanı, ${tpl.name} (${tpl.streak} günlük seri)`,
      text: `Selam ${tpl.name}! Bugünkü kısa tekrarını yaparak ${tpl.streak} günlük serini koruyabilirsin.${tpl.appUrl ? ` Hemen başla: ${tpl.appUrl}` : ''}`,
      html: shell(
        `Selam ${tpl.name}, çalışma zamanı!`,
        `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#334155;">Mevcut serin: <strong>${tpl.streak} gün</strong>. Bugün 5 soruluk kısa bir tekrar yaparak serini koruyabilir ve +30 XP kazanabilirsin.</p>
         ${safeUrl ? `<p style="margin:20px 0;"><a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#0284c7;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600;">Tekrara Başla</a></p>` : ''}`
      ),
    };
  }

  if (tpl.type === 'parent_report') {
    const safeStudent = escapeHtml(tpl.studentName);
    const safeReport = escapeHtml(tpl.reportText).replace(/\n/g, '<br>');
    return {
      templateName: 'parent_report',
      subject: `${tpl.studentName} — Gezegen Okulu Gelişim Raporu`,
      text: tpl.reportText,
      html: shell(
        `${safeStudent} Gelişim Raporu`,
        `<div style="padding:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;font-size:14px;line-height:1.7;color:#1e293b;">${safeReport}</div>`
      ),
    };
  }

  const statusLabels = {
    paid: 'Ödeme Onaylandı',
    refunded: 'İade Tamamlandı',
    canceled: 'Abonelik İptal Edildi',
  } as const;
  const label = statusLabels[tpl.status];
  return {
    templateName: `payment_${tpl.status}`,
    subject: `Gezegen Okulu — ${label} (${tpl.itemTitle})`,
    text: `Merhaba ${tpl.name},\n${tpl.itemTitle} (${tpl.amountFormatted}) için işlem durumu: ${label}.\nSipariş No: ${tpl.orderId}`,
    html: shell(
      label,
      `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#334155;">Merhaba <strong>${escapeHtml(tpl.name)}</strong>,</p>
       <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;font-size:14px;">
         <tr><td style="color:#64748b;">Ürün</td><td style="text-align:right;font-weight:600;">${escapeHtml(tpl.itemTitle)}</td></tr>
         <tr><td style="color:#64748b;">Tutar</td><td style="text-align:right;font-weight:600;">${escapeHtml(tpl.amountFormatted)}</td></tr>
         <tr><td style="color:#64748b;">Durum</td><td style="text-align:right;font-weight:600;">${escapeHtml(label)}</td></tr>
         <tr><td style="color:#64748b;">Sipariş No</td><td style="text-align:right;font-family:monospace;">${escapeHtml(tpl.orderId)}</td></tr>
       </table>`
    ),
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < maxAttempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (i < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, 350 * (i + 1)));
      }
    }
  }
  throw lastError;
}

export async function sendTransactionalEmail(params: {
  to: string;
  template: EmailTemplate;
  userId?: string;
}): Promise<EmailSendResult> {
  const cfg = getEmailProviderConfig();
  const { subject, html, text, templateName } = buildEmailContent(params.template);
  const masked = maskEmail(params.to);

  if (cfg.active === 'unconfigured') {
    const errorMsg =
      'E-posta sağlayıcısı yapılandırılmadı (RESEND_API_KEY, GMAIL_USER/GMAIL_APP_PASSWORD veya SMTP_HOST gerekli).';
    await mutateStore((db) => {
      db.deliveryLogs.unshift({
        id: crypto.randomUUID(),
        userId: params.userId,
        channel: 'email',
        recipientMasked: masked,
        template: templateName,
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
    let messageId = '';
    if (cfg.active === 'resend') {
      const resend = new Resend(cfg.resendKey);
      const result = await withRetry(async () => {
        const { data, error } = await resend.emails.send({
          from: cfg.fromAddress,
          to: [params.to],
          subject,
          html,
          text,
        });
        if (error) {
          throw new Error(error.message || 'Resend e-posta gönderimi başarısız oldu.');
        }
        return data;
      });
      messageId = result?.id || '';
    } else {
      const transport =
        cfg.active === 'gmail-smtp'
          ? nodemailer.createTransport({
              service: 'gmail',
              auth: { user: cfg.gmailUser, pass: cfg.gmailPass },
            })
          : nodemailer.createTransport({
              host: cfg.smtpHost,
              port: cfg.smtpPort,
              secure: cfg.smtpSecure,
              auth: { user: cfg.smtpUser, pass: cfg.smtpPass },
            });

      const info = await withRetry(() =>
        transport.sendMail({
          from: cfg.fromAddress,
          to: params.to,
          subject,
          text,
          html,
        })
      );
      messageId = info.messageId || '';
    }

    await mutateStore((db) => {
      db.deliveryLogs.unshift({
        id: crypto.randomUUID(),
        userId: params.userId,
        channel: 'email',
        recipientMasked: masked,
        template: templateName,
        provider: cfg.active,
        providerMessageId: messageId,
        status: 'sent',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });

    return { sent: true, provider: cfg.active, messageId };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'E-posta gönderilemedi.';
    await mutateStore((db) => {
      db.deliveryLogs.unshift({
        id: crypto.randomUUID(),
        userId: params.userId,
        channel: 'email',
        recipientMasked: masked,
        template: templateName,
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

export async function verifyGoogleOAuthToken(accessToken: string): Promise<{
  email: string;
  emailVerified: boolean;
  name?: string;
  sub: string;
}> {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error('Google oturumu doğrulanamadı veya süresi doldu. Lütfen yeniden Google ile bağlan.');
  }
  const data = (await res.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  if (!data.email || !data.sub) {
    throw new Error('Google hesabından e-posta bilgisi alınamadı.');
  }
  return {
    email: data.email.toLowerCase(),
    emailVerified: Boolean(data.email_verified),
    name: data.name,
    sub: data.sub,
  };
}

function encodeRfc2047(text: string): string {
  return `=?UTF-8?B?${Buffer.from(text, 'utf8').toString('base64')}?=`;
}

export async function sendViaGmailOAuth(params: {
  accessToken: string;
  to: string;
  template: EmailTemplate;
  userId?: string;
}): Promise<{ sent: boolean; provider: 'gmail-oauth'; messageId?: string; error?: string }> {
  const { subject, html, templateName } = buildEmailContent(params.template);
  const masked = maskEmail(params.to);

  try {
    const info = await verifyGoogleOAuthToken(params.accessToken);
    const mimeMessage = [
      `From: Gezegen Okulu <${info.email}>`,
      `To: ${params.to}`,
      `Subject: ${encodeRfc2047(subject)}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      Buffer.from(html, 'utf8').toString('base64'),
    ].join('\r\n');

    const raw = Buffer.from(mimeMessage, 'utf8').toString('base64url');
    const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      error?: { message?: string };
    };

    if (!res.ok) {
      throw new Error(data.error?.message || `Gmail API hatası (${res.status})`);
    }

    await mutateStore((db) => {
      db.deliveryLogs.unshift({
        id: crypto.randomUUID(),
        userId: params.userId,
        channel: 'email',
        recipientMasked: masked,
        template: templateName,
        provider: 'gmail-oauth',
        providerMessageId: data.id || '',
        status: 'sent',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });

    return { sent: true, provider: 'gmail-oauth', messageId: data.id };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gmail üzerinden e-posta gönderilemedi.';
    await mutateStore((db) => {
      db.deliveryLogs.unshift({
        id: crypto.randomUUID(),
        userId: params.userId,
        channel: 'email',
        recipientMasked: masked,
        template: templateName,
        provider: 'gmail-oauth',
        status: 'failed',
        errorMessage: message,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });
    return { sent: false, provider: 'gmail-oauth', error: message };
  }
}

