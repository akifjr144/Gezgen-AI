export interface SubjectStats {
  c: number;
  t: number;
}

export interface QuizQuestion {
  q: string;
  o: string[];
  a: number;
  e?: string;
  _w?: boolean;
}

export interface FlashCard {
  o: string;
  a: string;
}

export interface LibraryItem {
  t: 'text' | 'quiz' | 'cards';
  title: string;
  d: string | QuizQuestion[] | FlashCard[];
}

export interface PlanTask {
  k: string;
  d: number;
}

export interface BitmojiConfig {
  skin: string;
  face: 'oval' | 'round' | 'square' | 'heart';
  hair:
    | 'short'
    | 'wavy'
    | 'bob'
    | 'ponytail'
    | 'curly'
    | 'spiky'
    | 'bun'
    | 'braids'
    | 'sidepart'
    | 'bangs'
    | 'long'
    | 'bald';
  hairColor: string;
  eyes: 'normal' | 'happy' | 'wink' | 'star' | 'focused' | 'lashes' | 'sleepy' | 'anime';
  eyeColor: string;
  brow: 'normal' | 'raised' | 'arched' | 'bold';
  mouth: 'smile' | 'laugh' | 'smirk' | 'wow' | 'tongue' | 'calm' | 'kiss';
  facial: 'none' | 'stubble' | 'beard' | 'mustache';
  glasses: 'none' | 'round' | 'square' | 'sun' | 'science' | 'star' | 'monocle';
  hat:
    | 'none'
    | 'cap'
    | 'headphones'
    | 'crown'
    | 'helmet'
    | 'beanie'
    | 'catears'
    | 'halo'
    | 'wizard'
    | 'bandana';
  outfit:
    | 'tshirt'
    | 'hoodie'
    | 'spacesuit'
    | 'labcoat'
    | 'jersey'
    | 'jacket'
    | 'sweater'
    | 'cape'
    | 'apron'
    | 'starjacket';
  outfitColor: string;
  blush?: boolean;
  freckles?: boolean;
}

export interface StudentState {
  name: string;
  grade: number;
  exam: string;
  score: string;
  xp: number;
  week: number;
  wk: number;
  streak: number;
  last: string;
  avatar: {
    e: string;
    c: string;
    acc?: string;
    pat?: string;
    mode?: 'bitmoji' | 'emoji';
    bit?: BitmojiConfig;
  };
  done: Record<string, string>;
  friends: string[];
  stats: Record<string, SubjectStats>;
  plan: { wk: number; days: PlanTask[][] } | null;
  dx: { d: string; x: number } | null;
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
  bd: Record<string, string>;
  wrong: QuizQuestion[];
  coins: number;
  inv: Record<string, number>;
  eq: Record<string, string>;
  shield: number;
  boost: number;
  lib: LibraryItem[];
  rem: { on: boolean; t: string; last?: string } | null;
  mail: boolean;
  theme: 'auto' | 'light' | 'dark';
  exd?: string;
  skipLogin?: boolean;
}

export interface AuthSession {
  token: string;
  userId: string;
  email?: string;
  phone?: string;
  friendCode?: string;
  premiumUntil?: number;
  cancelAtPeriodEnd?: boolean;
  gmailAccessToken?: string;
}

export interface PlanQuota {
  premium: boolean;
  left: number | null;
}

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
  checkoutUrl?: string;
  failureReason?: string;
  createdAt: number;
  paidAt?: number;
  refundedAt?: number;
}

export interface IntegrationStatus {
  gemini: { configured: boolean };
  email: {
    configured: boolean;
    gmailOAuthSupported?: boolean;
    provider: string;
    fromConfigured: boolean;
    availableProviders: { resend: boolean; gmailSmtp: boolean; customSmtp: boolean };
  };
  sms: {
    configured: boolean;
    provider: string;
    availableProviders: { twilio: boolean; customHttp: boolean };
  };
  payment: {
    activeProvider: 'stripe' | 'iyzico';
    stripe: { configured: boolean; webhookConfigured: boolean; publishableKeySet: boolean };
    iyzico: { configured: boolean; sandbox: boolean };
  };
  appUrlConfigured: boolean;
}

export interface DeliveryLog {
  id: string;
  channel: 'email' | 'sms';
  recipientMasked: string;
  template: string;
  provider: string;
  status: string;
  errorMessage?: string;
  createdAt: number;
}
