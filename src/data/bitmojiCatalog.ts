import type { BitmojiConfig } from '../types/app.ts';

export const DEFAULT_BITMOJI: BitmojiConfig = {
  skin: '#f4c6a4',
  face: 'oval',
  hair: 'short',
  hairColor: '#2d2420',
  eyes: 'normal',
  eyeColor: '#4b3621',
  brow: 'normal',
  mouth: 'smile',
  facial: 'none',
  glasses: 'none',
  hat: 'none',
  outfit: 'hoodie',
  outfitColor: '#0284c7',
  blush: true,
  freckles: false,
};

export const BITMOJI_SKINS = [
  { id: '#fde2d2', label: 'Açık Fildişi' },
  { id: '#f4c6a4', label: 'Sıcak Buğday' },
  { id: '#e4ab7e', label: 'Altın Buğday' },
  { id: '#c68652', label: 'Karamel' },
  { id: '#9c6236', label: 'Bronz' },
  { id: '#6e4226', label: 'Koyu Kahve' },
  { id: '#d8e9f8', label: 'Buz Kozmik' },
  { id: '#c6edd4', label: 'Uzaylı Yeşili' },
];

export const BITMOJI_FACES: { id: BitmojiConfig['face']; label: string }[] = [
  { id: 'oval', label: 'Oval' },
  { id: 'round', label: 'Yuvarlak' },
  { id: 'square', label: 'Köşeli' },
  { id: 'heart', label: 'Kalp' },
];

export const BITMOJI_HAIRS: { id: BitmojiConfig['hair']; label: string }[] = [
  { id: 'short', label: 'Kısa Klasik' },
  { id: 'sidepart', label: 'Yan Ayrım' },
  { id: 'spiky', label: 'Dik Stil' },
  { id: 'curly', label: 'Kıvırcık' },
  { id: 'wavy', label: 'Dalgalı' },
  { id: 'long', label: 'Uzun Düz' },
  { id: 'bob', label: 'Küt Bob' },
  { id: 'bangs', label: 'Perçemli' },
  { id: 'ponytail', label: 'At Kuyruğu' },
  { id: 'bun', label: 'Topuz' },
  { id: 'braids', label: 'Örgülü' },
  { id: 'bald', label: 'Saçsız' },
];

export const BITMOJI_HAIR_COLORS = [
  { id: '#1b1817', label: 'Gece Siyahı' },
  { id: '#3f291c', label: 'Koyu Kahve' },
  { id: '#7c4829', label: 'Kestane' },
  { id: '#d49d4b', label: 'Altın Sarısı' },
  { id: '#b94429', label: 'Kızıl' },
  { id: '#94a3b8', label: 'Gümüş Gri' },
  { id: '#0284c7', label: 'Okyanus Mavi' },
  { id: '#7c3aed', label: 'Kozmik Mor' },
  { id: '#db2777', label: 'Neon Pembe' },
  { id: '#059669', label: 'Zümrüt' },
];

export const BITMOJI_EYES: { id: BitmojiConfig['eyes']; label: string }[] = [
  { id: 'normal', label: 'Doğal' },
  { id: 'happy', label: 'Neşeli' },
  { id: 'wink', label: 'Göz Kırpma' },
  { id: 'star', label: 'Yıldızlı' },
  { id: 'lashes', label: 'Kirpikli' },
  { id: 'focused', label: 'Kararlı' },
  { id: 'anime', label: 'Parlak Büyük' },
  { id: 'sleepy', label: 'Rahat' },
];

export const BITMOJI_EYE_COLORS = [
  { id: '#3f2a1d', label: 'Kahve' },
  { id: '#785a28', label: 'Ela' },
  { id: '#0284c7', label: 'Mavi' },
  { id: '#059669', label: 'Yeşil' },
  { id: '#64748b', label: 'Gri' },
  { id: '#7c3aed', label: 'Mor' },
];

export const BITMOJI_BROWS: { id: BitmojiConfig['brow']; label: string }[] = [
  { id: 'normal', label: 'Doğal' },
  { id: 'raised', label: 'Şaşkın' },
  { id: 'arched', label: 'Kavisli' },
  { id: 'bold', label: 'Kalın' },
];

export const BITMOJI_MOUTHS: { id: BitmojiConfig['mouth']; label: string }[] = [
  { id: 'smile', label: 'Sıcak Gülüş' },
  { id: 'laugh', label: 'Kahkaha' },
  { id: 'smirk', label: 'Havalı' },
  { id: 'calm', label: 'Sakin' },
  { id: 'wow', label: 'Şaşkın' },
  { id: 'tongue', label: 'Eğlenceli' },
  { id: 'kiss', label: 'Islık' },
];

export const BITMOJI_FACIALS: { id: BitmojiConfig['facial']; label: string }[] = [
  { id: 'none', label: 'Yok' },
  { id: 'stubble', label: 'Kirli Sakal' },
  { id: 'beard', label: 'Tam Sakal' },
  { id: 'mustache', label: 'Bıyık' },
];

export const BITMOJI_GLASSES: { id: BitmojiConfig['glasses']; label: string }[] = [
  { id: 'none', label: 'Gözlüksüz' },
  { id: 'round', label: 'Yuvarlak' },
  { id: 'square', label: 'Modern Kare' },
  { id: 'sun', label: 'Güneş Gözlüğü' },
  { id: 'science', label: 'Bilim Gözlüğü' },
  { id: 'star', label: 'Yıldız Gözlük' },
  { id: 'monocle', label: 'Tek Gözlük' },
];

export const BITMOJI_HATS: { id: BitmojiConfig['hat']; label: string }[] = [
  { id: 'none', label: 'Şapkasız' },
  { id: 'cap', label: 'Kep Şapka' },
  { id: 'headphones', label: 'Kulaklık' },
  { id: 'beanie', label: 'Bere' },
  { id: 'bandana', label: 'Bandana' },
  { id: 'catears', label: 'Kedi Kulağı' },
  { id: 'crown', label: 'Altın Taç' },
  { id: 'helmet', label: 'Astronot Kaskı' },
  { id: 'halo', label: 'Işık Halesi' },
  { id: 'wizard', label: 'Bilge Şapka' },
];

export const BITMOJI_OUTFITS: { id: BitmojiConfig['outfit']; label: string }[] = [
  { id: 'tshirt', label: 'Tişört' },
  { id: 'hoodie', label: 'Kapüşonlu' },
  { id: 'spacesuit', label: 'Astronot Tulum' },
  { id: 'labcoat', label: 'Lab Önlüğü' },
  { id: 'jersey', label: 'Spor Forma' },
  { id: 'jacket', label: 'Kolej Ceketi' },
  { id: 'sweater', label: 'Boğazlı Kazak' },
  { id: 'cape', label: 'Kahraman Pelerini' },
  { id: 'apron', label: 'Sanatçı Önlüğü' },
  { id: 'starjacket', label: 'Yıldız Ceketi' },
];

export const BITMOJI_OUTFIT_COLORS = [
  '#0284c7',
  '#4f46e5',
  '#059669',
  '#d97706',
  '#e11d48',
  '#7c3aed',
  '#0f172a',
  '#0d9488',
  '#db2777',
  '#64748b',
];

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randomizeBitmoji(): BitmojiConfig {
  return {
    skin: pickRandom(BITMOJI_SKINS.slice(0, 6)).id,
    face: pickRandom(BITMOJI_FACES).id,
    hair: pickRandom(BITMOJI_HAIRS).id,
    hairColor: pickRandom(BITMOJI_HAIR_COLORS).id,
    eyes: pickRandom(BITMOJI_EYES).id,
    eyeColor: pickRandom(BITMOJI_EYE_COLORS).id,
    brow: pickRandom(BITMOJI_BROWS).id,
    mouth: pickRandom(BITMOJI_MOUTHS).id,
    facial: Math.random() < 0.15 ? pickRandom(BITMOJI_FACIALS.slice(1)).id : 'none',
    glasses: Math.random() < 0.35 ? pickRandom(BITMOJI_GLASSES.slice(1)).id : 'none',
    hat: Math.random() < 0.4 ? pickRandom(BITMOJI_HATS.slice(1)).id : 'none',
    outfit: pickRandom(BITMOJI_OUTFITS).id,
    outfitColor: pickRandom(BITMOJI_OUTFIT_COLORS),
    blush: Math.random() < 0.55,
    freckles: Math.random() < 0.25,
  };
}
