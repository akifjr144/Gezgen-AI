import { GoogleGenAI } from '@google/genai';
import { mutateStore, readStore, type UserRecord } from '../db/store.ts';
import { FREE_DAILY_AI_MESSAGES } from './paymentService.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY tanımlı değil. Yapay zeka yanıtları için Settings > Secrets panelinden Gemini API anahtarını ekleyin.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function isUserPremium(user: UserRecord): boolean {
  return Boolean(user.premiumUntil && user.premiumUntil > Date.now());
}

export function getQuotaStatus(user: UserRecord): { premium: boolean; left: number | null } {
  const premium = isUserPremium(user);
  if (premium) return { premium: true, left: null };

  const todayStr = new Date().toISOString().slice(0, 10);
  const used = user.aiQuotaDate === todayStr ? user.aiQuotaUsed : 0;
  return {
    premium: false,
    left: Math.max(0, FREE_DAILY_AI_MESSAGES - used),
  };
}

export async function generateNovaResponse(params: {
  userId: string;
  prompt: string;
  systemInstruction?: string;
  jsonSchema?: Record<string, unknown>;
}): Promise<{ text: string; premium: boolean; left: number | null }> {
  const db = await readStore();
  const user = db.users[params.userId];
  if (!user) {
    throw new Error('Oturum bulunamadı.');
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const premium = isUserPremium(user);
  const currentUsed = user.aiQuotaDate === todayStr ? user.aiQuotaUsed : 0;

  if (!premium && currentUsed >= FREE_DAILY_AI_MESSAGES) {
    const err = new Error(
      `Günlük ${FREE_DAILY_AI_MESSAGES} ücretsiz mesaj hakkın doldu. Sınırsız kullanım için Mağaza'dan Premium'a geçebilirsin.`
    ) as Error & { statusCode?: number };
    err.statusCode = 402;
    throw err;
  }

  const ai = getGeminiClient();

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: params.prompt,
    ...(params.systemInstruction ? { system_instruction: params.systemInstruction } : {}),
    store: false,
    ...(params.jsonSchema
      ? {
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: params.jsonSchema,
          },
        }
      : {}),
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Yapay zeka boş yanıt döndürdü. Lütfen tekrar deneyin.');
  }

  const quota = await mutateStore((store) => {
    const u = store.users[params.userId];
    if (!u) return { premium, left: null };
    if (isUserPremium(u)) {
      return { premium: true, left: null };
    }
    if (u.aiQuotaDate !== todayStr) {
      u.aiQuotaDate = todayStr;
      u.aiQuotaUsed = 0;
    }
    u.aiQuotaUsed += 1;
    u.updatedAt = Date.now();
    return {
      premium: false,
      left: Math.max(0, FREE_DAILY_AI_MESSAGES - u.aiQuotaUsed),
    };
  });

  return {
    text,
    premium: quota.premium,
    left: quota.left,
  };
}
