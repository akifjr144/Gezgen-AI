import type { StudentState } from '../types/app.ts';

export const SUB: Record<string, [string, string]> = {
  Matematik: ['#0284c7', '➗'],
  'Fen Bilimleri': ['#059669', '🔬'],
  Türkçe: ['#e11d48', '📖'],
  'Sosyal Bilgiler': ['#d97706', '🌍'],
  'T.C. İnkılap Tarihi': ['#d97706', '🏛️'],
  İngilizce: ['#7c3aed', '🇬🇧'],
  'Din Kültürü': ['#0d9488', '🕌'],
  Fizik: ['#4f46e5', '⚛️'],
  Kimya: ['#db2777', '🧪'],
  Biyoloji: ['#059669', '🧬'],
  Edebiyat: ['#e11d48', '✍️'],
  Tarih: ['#d97706', '🏺'],
  'TYT Matematik': ['#0284c7', '➗'],
  'TYT Türkçe': ['#e11d48', '📖'],
  'TYT Fen': ['#059669', '🔬'],
  'TYT Sosyal': ['#d97706', '🌍'],
  'AYT Matematik': ['#4f46e5', '📐'],
};

export const CURRICULUM: Record<number, Record<string, string>> = {
  5: {
    Matematik: 'Doğal Sayılar|Kesirler|Ondalık Gösterim|Geometrik Şekiller',
    'Fen Bilimleri': 'Güneş, Dünya ve Ay|Canlılar Dünyası|Kuvvetin Ölçülmesi|Madde ve Değişim',
    Türkçe: 'Sözcükte Anlam|İsimler|Noktalama İşaretleri',
    'Sosyal Bilgiler': 'Birey ve Toplum|Kültür ve Miras|Harita Bilgisi',
    İngilizce: 'Hello|My Town|Games and Hobbies',
    'Din Kültürü': 'Allah İnancı|Namaz|Ramazan ve Oruç',
  },
  6: {
    Matematik: 'Doğal Sayılarla İşlemler|Oran|Cebirsel İfadeler|Alan Ölçme',
    'Fen Bilimleri': 'Vücudumuzdaki Sistemler|Kuvvet ve Hareket|Madde ve Isı',
    Türkçe: 'Sözcükte Anlam|Cümlede Anlam|Yazım Kuralları',
    'Sosyal Bilgiler': "Orta Asya Türk Devletleri|İslamiyet'in Doğuşu|Dünyanın Hareketleri",
    İngilizce: 'Life|Yummy Breakfast|Downtown',
    'Din Kültürü': "Meleklere İman|Cuma ve Bayram Namazı|Hz. Muhammed'in Ahlakı",
  },
  7: {
    Matematik: 'Tam Sayılar|Rasyonel Sayılar|Cebirsel İfadeler|Oran ve Yüzde|Çember ve Daire',
    'Fen Bilimleri':
      'Güneş Sistemi ve Tutulmalar|Hücre ve Bölünmeler|Kuvvet ve Enerji|Saf Madde ve Karışımlar|Işığın Madde ile Etkileşimi|Elektrik Devreleri',
    Türkçe: 'Fiilimsiler|Cümlenin Ögeleri|Paragraf',
    'Sosyal Bilgiler':
      "Türklerin Anadolu'ya Yerleşmesi|Osmanlı'nın Kuruluşu|Ülkemizde Nüfus|Zaman İçinde Bilim",
    İngilizce: 'Appearance and Personality|Sports|Biographies|Wild Animals',
    'Din Kültürü':
      "Melek ve Ahiret İnancı|Hz. Muhammed'in Hayatı|Hac ve Kurban|Ahlaki Davranışlar",
  },
  8: {
    Matematik:
      'Çarpanlar ve Katlar|Üslü İfadeler|Kareköklü İfadeler|Olasılık|Cebirsel İfadeler ve Özdeşlikler',
    'Fen Bilimleri':
      'DNA ve Genetik Kod|Basınç|Periyodik Sistem|Basit Makineler|Enerji Dönüşümleri',
    Türkçe: 'Fiilde Çatı|Cümle Türleri|Yazım ve Noktalama',
    'T.C. İnkılap Tarihi':
      'Bir Kahraman Doğuyor|Milli Uyanış|Milli Mücadele|Atatürk İlkeleri',
    İngilizce: 'Friendship|Teen Life|In the Kitchen|On the Phone',
    'Din Kültürü': 'Kader İnancı|Zekat ve Sadaka|Din ve Hayat',
  },
  9: {
    Matematik: 'Kümeler|Denklemler ve Eşitsizlikler',
    Fizik: 'Kuvvet ve Hareket|Enerji',
    Kimya: 'Kimya Bilimi|Atom ve Periyodik Sistem',
    Biyoloji: 'Yaşam Bilimi|Hücre',
    Edebiyat: 'Hikâye|Şiir',
    Tarih: 'Tarih ve Zaman|İlk Türk Devletleri',
    İngilizce: 'Tenses|Daily Life',
    'Din Kültürü': "Kur'an ve Yorumu|İbadet",
  },
  10: {
    Matematik: 'Polinomlar|Olasılık',
    Fizik: 'Elektrik ve Manyetizma|Basınç',
    Kimya: 'Mol Kavramı|Karışımlar',
    Biyoloji: 'Hücre Bölünmeleri|Kalıtım',
    Edebiyat: 'Roman|Tiyatro',
    Tarih: 'Osmanlı Devleti|Beylikten Devlete',
    İngilizce: 'Modals|Conditionals',
    'Din Kültürü': 'Hz. Muhammed ve Gençlik|Ahlak',
  },
  11: {
    Matematik: 'Trigonometri|Analitik Geometri',
    Fizik: 'Vektörler|Kuvvet ve Hareket',
    Kimya: 'Gazlar|Kimyasal Tepkimelerde Enerji',
    Biyoloji: 'Sistemler|Komünite Ekolojisi',
    Edebiyat: 'Tanzimat Edebiyatı|Servet-i Fünun',
    Tarih: 'Osmanlı Yükselme|Yenileşme',
    İngilizce: 'Passive Voice|Reported Speech',
    'Din Kültürü': 'Yaratılış ve İnsan|Mezhepler',
  },
  12: {
    Matematik: 'Türev|İntegral',
    Fizik: 'Modern Fizik|Dalgalar',
    Kimya: 'Organik Kimya|Elektrokimya',
    Biyoloji: 'Genden Proteine|Bitki Biyolojisi',
    Edebiyat: 'Cumhuriyet Dönemi|Milli Edebiyat',
    Tarih: 'İnkılap Tarihi|Soğuk Savaş',
    İngilizce: 'Advanced Tenses|Essay',
    'Din Kültürü': 'Din ve Toplum|İslam Düşüncesi',
  },
  13: {
    'TYT Matematik': 'Temel Kavramlar|Problemler|Geometri',
    'TYT Türkçe': 'Paragraf|Dil Bilgisi',
    'TYT Fen': 'Fizik Karma|Kimya Karma|Biyoloji Karma',
    'TYT Sosyal': 'Tarih|Coğrafya',
    'AYT Matematik': 'Fonksiyonlar|Türev|İntegral',
  },
};

export const WORDS: [string, string][] = [
  ['HÜCRE', 'Canlıların yapı taşı'],
  ['ATOM', 'Maddenin en küçük birimi'],
  ['KESİR', 'Bütünün parçalarını gösteren sayı'],
  ['ENERJİ', 'İş yapabilme yeteneği'],
  ['GEN', 'Kalıtım birimi'],
  ['ÜÇGEN', 'İç açıları toplamı 180°'],
  ['FİİL', 'İş, oluş, hareket bildiren sözcük'],
  ['KÜTLE', 'Madde miktarı'],
  ['HARİTA', 'Yeryüzünün küçültülmüş çizimi'],
  ['PRİZMA', 'Işığı renklerine ayıran cisim'],
  ['MOL', 'Kimyada madde miktarı birimi'],
  ['DENKLEM', 'İçinde bilinmeyen bulunan eşitlik'],
];

export type AvatarCategory = 'space' | 'character' | 'animal' | 'sport' | 'cosmic';

export interface AvatarOption {
  emoji: string;
  label: string;
  reqXp: number;
  category: AvatarCategory;
}

export interface AvatarAccessoryOption {
  emoji: string;
  label: string;
  reqXp: number;
}

export interface AvatarPatternOption {
  id: 'solid' | 'radial' | 'orbit' | 'stars' | 'grid' | 'diagonal';
  label: string;
}

export const AVATAR_CATEGORIES: { id: 'all' | AvatarCategory; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'space', label: 'Uzay & Bilim' },
  { id: 'character', label: 'Karakterler' },
  { id: 'animal', label: 'Hayvanlar' },
  { id: 'sport', label: 'Sanat & Spor' },
  { id: 'cosmic', label: 'Kozmik & Özel' },
];

export const AVATAR_CATALOG: AvatarOption[] = [
  // Uzay & Bilim (13)
  { emoji: '🧑‍🚀', label: 'Astronot', reqXp: 0, category: 'space' },
  { emoji: '👽', label: 'Uzaylı Kaşif', reqXp: 0, category: 'space' },
  { emoji: '🚀', label: 'Roket Kaptanı', reqXp: 0, category: 'space' },
  { emoji: '🤖', label: 'Robot Asistan', reqXp: 25, category: 'space' },
  { emoji: '🔭', label: 'Gökbilimci', reqXp: 50, category: 'space' },
  { emoji: '🔬', label: 'Mikroskop', reqXp: 75, category: 'space' },
  { emoji: '🛰️', label: 'Uydu Kaşifi', reqXp: 100, category: 'space' },
  { emoji: '🛸', label: 'Uçan Daire', reqXp: 150, category: 'space' },
  { emoji: '🪐', label: 'Satürn', reqXp: 250, category: 'space' },
  { emoji: '⚛️', label: 'Atom Ustası', reqXp: 350, category: 'space' },
  { emoji: '🧬', label: 'DNA Bilgini', reqXp: 450, category: 'space' },
  { emoji: '🧪', label: 'Kimyager', reqXp: 550, category: 'space' },
  { emoji: '🧲', label: 'Fizikçi', reqXp: 650, category: 'space' },

  // Karakterler (14)
  { emoji: '🧑‍🎓', label: 'Öğrenci', reqXp: 0, category: 'character' },
  { emoji: '👩‍🔬', label: 'Bilim İnsanı', reqXp: 0, category: 'character' },
  { emoji: '🧑‍💻', label: 'Kodlayıcı', reqXp: 0, category: 'character' },
  { emoji: '👨‍🏫', label: 'Bilge Rehber', reqXp: 50, category: 'character' },
  { emoji: '🕵️', label: 'Dedektif', reqXp: 100, category: 'character' },
  { emoji: '👩‍🎨', label: 'Sanatçı', reqXp: 150, category: 'character' },
  { emoji: '🧑‍🚒', label: 'Kurtarıcı', reqXp: 175, category: 'character' },
  { emoji: '🦸', label: 'Süper Kahraman', reqXp: 200, category: 'character' },
  { emoji: '🦹', label: 'Gölge Kahraman', reqXp: 275, category: 'character' },
  { emoji: '🧙', label: 'Bilgi Büyücüsü', reqXp: 300, category: 'character' },
  { emoji: '🧚', label: 'Yıldız Perisi', reqXp: 400, category: 'character' },
  { emoji: '🏴‍☠️', label: 'Yıldız Korsanı', reqXp: 500, category: 'character' },
  { emoji: '🧝', label: 'Orman Elfi', reqXp: 600, category: 'character' },
  { emoji: '👑', label: 'Galaksi Lideri', reqXp: 750, category: 'character' },

  // Hayvanlar (15)
  { emoji: '🐱', label: 'Uzay Kedisi', reqXp: 0, category: 'animal' },
  { emoji: '🐶', label: 'Sadık Kaşif', reqXp: 0, category: 'animal' },
  { emoji: '🐰', label: 'Hızlı Tavşan', reqXp: 0, category: 'animal' },
  { emoji: '🦊', label: 'Kurnaz Tilki', reqXp: 50, category: 'animal' },
  { emoji: '🐼', label: 'Panda', reqXp: 100, category: 'animal' },
  { emoji: '🐨', label: 'Koala', reqXp: 125, category: 'animal' },
  { emoji: '🦉', label: 'Bilge Baykuş', reqXp: 150, category: 'animal' },
  { emoji: '🦁', label: 'Cesur Aslan', reqXp: 200, category: 'animal' },
  { emoji: '🐧', label: 'Penguen', reqXp: 250, category: 'animal' },
  { emoji: '🐬', label: 'Yunus', reqXp: 300, category: 'animal' },
  { emoji: '🐺', label: 'Kutup Kurdu', reqXp: 400, category: 'animal' },
  { emoji: '🦅', label: 'Kartal', reqXp: 500, category: 'animal' },
  { emoji: '🐙', label: 'Ahtapot', reqXp: 600, category: 'animal' },
  { emoji: '🦈', label: 'Köpekbalığı', reqXp: 650, category: 'animal' },
  { emoji: '🦖', label: 'Dinozor', reqXp: 700, category: 'animal' },

  // Sanat & Spor (12)
  { emoji: '📚', label: 'Kitap Kurdu', reqXp: 0, category: 'sport' },
  { emoji: '🎨', label: 'Ressam Paleti', reqXp: 0, category: 'sport' },
  { emoji: '⚽', label: 'Futbol Yıldızı', reqXp: 50, category: 'sport' },
  { emoji: '🏀', label: 'Basketbolcu', reqXp: 75, category: 'sport' },
  { emoji: '🎧', label: 'Müzik Tutkunu', reqXp: 100, category: 'sport' },
  { emoji: '🎸', label: 'Gitarist', reqXp: 150, category: 'sport' },
  { emoji: '♟️', label: 'Satranç Ustası', reqXp: 200, category: 'sport' },
  { emoji: '🎮', label: 'Oyun Kaşifi', reqXp: 250, category: 'sport' },
  { emoji: '🏹', label: 'Okçu', reqXp: 350, category: 'sport' },
  { emoji: '🎭', label: 'Tiyatrocu', reqXp: 450, category: 'sport' },
  { emoji: '🎹', label: 'Piyanist', reqXp: 550, category: 'sport' },
  { emoji: '🥇', label: 'Olimpiyatçı', reqXp: 800, category: 'sport' },

  // Kozmik & Özel (12)
  { emoji: '🌟', label: 'Parlayan Yıldız', reqXp: 0, category: 'cosmic' },
  { emoji: '🧭', label: 'Pusula', reqXp: 75, category: 'cosmic' },
  { emoji: '⚡', label: 'Şimşek', reqXp: 150, category: 'cosmic' },
  { emoji: '🔥', label: 'Seri Ateşi', reqXp: 250, category: 'cosmic' },
  { emoji: '🌙', label: 'Hilal', reqXp: 300, category: 'cosmic' },
  { emoji: '☀️', label: 'Güneş', reqXp: 350, category: 'cosmic' },
  { emoji: '🐉', label: 'Ejderha', reqXp: 450, category: 'cosmic' },
  { emoji: '☄️', label: 'Kuyruklu Yıldız', reqXp: 600, category: 'cosmic' },
  { emoji: '🌈', label: 'Gökkuşağı', reqXp: 700, category: 'cosmic' },
  { emoji: '💎', label: 'Elmas Zihin', reqXp: 800, category: 'cosmic' },
  { emoji: '🌌', label: 'Samanyolu', reqXp: 1000, category: 'cosmic' },
  { emoji: '🧿', label: 'Şans Tılsımı', reqXp: 1200, category: 'cosmic' },
];

export const AVATARS: [string, number][] = AVATAR_CATALOG.map((a) => [a.emoji, a.reqXp]);

export const AVATAR_ACCESSORIES: AvatarAccessoryOption[] = [
  { emoji: '', label: 'Aksesuar Yok', reqXp: 0 },
  { emoji: '⭐', label: 'Yıldız Rozeti', reqXp: 0 },
  { emoji: '📚', label: 'Mini Kitap', reqXp: 0 },
  { emoji: '🎧', label: 'Kulaklık', reqXp: 50 },
  { emoji: '🕶️', label: 'Güneş Gözlüğü', reqXp: 100 },
  { emoji: '⚡', label: 'Şimşek', reqXp: 150 },
  { emoji: '🔥', label: 'Alev', reqXp: 200 },
  { emoji: '🍀', label: 'Dört Yaprak', reqXp: 250 },
  { emoji: '🎵', label: 'Müzik Notası', reqXp: 300 },
  { emoji: '🛡️', label: 'Kalkan', reqXp: 350 },
  { emoji: '🚀', label: 'Mini Roket', reqXp: 400 },
  { emoji: '🏅', label: 'Madalya', reqXp: 500 },
  { emoji: '💖', label: 'Kalp', reqXp: 550 },
  { emoji: '🪽', label: 'Kanat', reqXp: 650 },
  { emoji: '💎', label: 'Elmas', reqXp: 750 },
  { emoji: '👑', label: 'Altın Taç', reqXp: 900 },
];

export const AVATAR_PATTERNS: AvatarPatternOption[] = [
  { id: 'solid', label: 'Düz Ton' },
  { id: 'radial', label: 'Işık Halesi' },
  { id: 'orbit', label: 'Yörünge' },
  { id: 'stars', label: 'Yıldız Tozu' },
  { id: 'grid', label: 'Izgara' },
  { id: 'diagonal', label: 'Çapraz Çizgi' },
];

export const COLORS = [
  '#0284c7',
  '#4f46e5',
  '#059669',
  '#d97706',
  '#e11d48',
  '#7c3aed',
  '#0891b2',
  '#0d9488',
  '#db2777',
  '#ea580c',
  '#65a30d',
  '#2563eb',
  '#9333ea',
  '#dc2626',
  '#475569',
  '#ca8a04',
  '#1d4ed8',
  '#0f766e',
  '#be185d',
  '#334155',
];

export interface BadgeDef {
  id: string;
  icon: string;
  title: string;
  desc: string;
  check: (s: StudentState) => boolean;
}

export const BADGES: BadgeDef[] = [
  { id: 'first', icon: '🌱', title: 'İlk Adım', desc: 'İlk testini bitir', check: (s) => s.cnt.q >= 1 },
  { id: 's3', icon: '🔥', title: '3 Gün Seri', desc: '3 gün üst üste', check: (s) => s.streak >= 3 },
  { id: 's7', icon: '🌋', title: 'Haftalık Seri', desc: '7 gün üst üste', check: (s) => s.streak >= 7 },
  { id: 's30', icon: '☄️', title: 'Efsane Seri', desc: '30 gün', check: (s) => s.streak >= 30 },
  { id: 'ok', icon: '🎯', title: 'Keskin Nişancı', desc: '100 doğru cevap', check: (s) => s.cnt.ok >= 100 },
  { id: 'perf', icon: '💎', title: 'Kusursuz', desc: 'Tüm soruları doğru yap', check: (s) => s.cnt.perfect >= 1 },
  { id: 'xp', icon: '⭐', title: '500 XP', desc: '500 XP topla', check: (s) => s.xp >= 500 },
  { id: 'pdf', icon: '📄', title: 'PDF Kaşifi', desc: 'PDF ile çalış', check: (s) => s.cnt.pdf >= 1 },
  { id: 'puz', icon: '🧩', title: 'Bulmaca Ustası', desc: '5 bulmaca çöz', check: (s) => s.cnt.puz >= 5 },
  { id: 'exam', icon: '🎓', title: 'Sınav Kahramanı', desc: 'Ünite sınavında %80', check: (s) => s.cnt.exam >= 1 },
  { id: 'fr', icon: '🤝', title: 'Takım Ruhu', desc: 'Arkadaş ekle', check: (s) => s.friends.length >= 1 },
  { id: 'fix', icon: '🛠️', title: 'Hata Avcısı', desc: '10 yanlışı düzelt', check: (s) => s.cnt.fix >= 10 },
  { id: 'foc', icon: '⏱️', title: 'Odak Ustası', desc: '60 dk odaklan', check: (s) => s.cnt.min >= 60 },
  { id: 'card', icon: '🃏', title: 'Kart Koleksiyoncusu', desc: '3 kart seti bitir', check: (s) => s.cnt.card >= 3 },
];

export const SHOP_COSMETICS: [string, 'fr' | 'bg' | 'av', string, string, number][] = [
  ['fr1', 'fr', 'Altın Çerçeve', '🟡', 150],
  ['fr2', 'fr', 'Neon Çerçeve', '🔷', 200],
  ['fr3', 'fr', 'Gökkuşağı Çerçeve', '🌈', 300],
  ['fr4', 'fr', 'Kozmik Çerçeve', '🪐', 350],
  ['fr5', 'fr', 'Zümrüt Çerçeve', '💚', 400],
  ['bg1', 'bg', 'Nebula Gökyüzü', '🌌', 200],
  ['bg2', 'bg', 'Aurora', '🌿', 200],
  ['bg3', 'bg', 'Gün Batımı', '🌇', 250],
  ['bg4', 'bg', 'Derin Gözlemevi', '🔭', 280],
  ['bg5', 'bg', 'Güneş Fırtınası', '☀️', 320],
  ['a1', 'av', 'Unicorn', '🦄', 120],
  ['a2', 'av', 'Piksel Uzaylı', '👾', 120],
  ['a3', 'av', 'Ninja', '🥷', 160],
  ['a4', 'av', 'Cin', '🧞', 200],
  ['a5', 'av', 'Vampir', '🧛', 220],
  ['a6', 'av', 'Melek', '👼', 240],
  ['a7', 'av', 'Deniz Kızı', '🧜', 260],
  ['a8', 'av', 'Zombi', '🧟', 280],
  ['a9', 'av', 'Samuray', '⚔️', 300],
  ['a10', 'av', 'Sihirbaz Şapka', '🎩', 320],
  ['a11', 'av', 'Altın Kupa', '🏆', 360],
  ['a12', 'av', 'Galaksi İncisi', '🔮', 400],
];

export const todayStr = () => new Date().toISOString().slice(0, 10);
export const currentWk = () => Math.floor(Date.now() / 6048e5);
export const formatGrade = (grade: number) => (grade === 13 ? 'YKS (TYT/AYT)' : `${grade}. sınıf`);

export function getTopicsForGrade(grade: number) {
  const map = CURRICULUM[grade] || CURRICULUM[7];
  return Object.entries(map).flatMap(([s, l]) =>
    l.split('|').map((t) => ({ s, t, k: `${s} – ${t}` }))
  );
}

export function getLevel(xp: number) {
  return Math.floor(xp / 100) + 1;
}

export function getRankTitle(xp: number) {
  const titles = ['Kadet', 'Pilot', 'Kaşif', 'Komutan', 'Amiral', 'Galaksi Ustası'];
  return titles[Math.min(5, Math.floor((getLevel(xp) - 1) / 2))];
}

export function buildNovaContext(s: StudentState): string {
  return (
    `Sen "${s.name}" adlı öğrencinin Türkçe konuşan, samimi ve sabırlı ders öğretmeni Nova'sın. Öğrenci ${formatGrade(s.grade)} düzeyinde.` +
    (s.score ? ` Son ${s.exam} puanı: ${s.score}; zorluğu buna göre ayarla.` : '') +
    ` ÖNEMLİ: Yalnızca ${formatGrade(s.grade)} MEB kazanımlarına uygun içerik üret. Üst sınıf konularını (${s.grade < 13 ? `${s.grade + 1}. sınıf ve sonrası` : ''}) ve bu sınıfta işlenmeyen kavramları KULLANMA; başlık birden çok sınıfta geçse bile sadece ${formatGrade(s.grade)} düzeyini anlat. İngilizce konularda örnekleri İngilizce, açıklamaları Türkçe yaz. `
  );
}

export function buildParentReport(s: StudentState): string {
  let c = 0;
  let t = 0;
  Object.values(s.stats).forEach((st) => {
    c += st.c;
    t += st.t;
  });
  const topics = getTopicsForGrade(s.grade);
  const weakList = topics
    .filter((x) => {
      const st = s.stats[x.k];
      return st && st.t >= 3 && st.c / st.t < 0.6;
    })
    .slice(0, 3)
    .map((x) => x.k);
  const strongList = topics
    .filter((x) => {
      const st = s.stats[x.k];
      return st && st.t >= 3 && st.c / st.t >= 0.8;
    })
    .slice(0, 3)
    .map((x) => x.k);

  return `${s.name} — Gezegen Okulu Gelişim Raporu\nSınıf: ${formatGrade(s.grade)}${s.score ? ` | Son ${s.exam} puanı: ${s.score}` : ''}\nGünlük seri: ${s.streak} gün | Bu hafta: ${s.week || 0} XP | Toplam: ${s.xp} XP\nÇözülen soru: ${t} | Doğruluk: ${t ? Math.round((c / t) * 100) + '%' : '-'}\nOdaklanma süresi: ${s.cnt.min} dk | Rozet: ${Object.keys(s.bd).length}/${BADGES.length}\nGüçlü konular: ${strongList.join(', ') || 'henüz yeterli veri yok'}\nGeliştirilmesi gerekenler: ${weakList.join(', ') || 'henüz yeterli veri yok'}\nYanlış defterinde bekleyen: ${s.wrong.length} soru\nÖneri: Günde 20-30 dk düzenli tekrar, zayıf konulara öncelik.`;
}
