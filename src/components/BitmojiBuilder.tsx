import React, { useState } from 'react';
import { Shuffle } from 'lucide-react';
import {
  BITMOJI_BROWS,
  BITMOJI_EYE_COLORS,
  BITMOJI_EYES,
  BITMOJI_FACES,
  BITMOJI_FACIALS,
  BITMOJI_GLASSES,
  BITMOJI_HAIR_COLORS,
  BITMOJI_HAIRS,
  BITMOJI_HATS,
  BITMOJI_MOUTHS,
  BITMOJI_OUTFIT_COLORS,
  BITMOJI_OUTFITS,
  BITMOJI_SKINS,
  DEFAULT_BITMOJI,
  randomizeBitmoji,
} from '../data/bitmojiCatalog.ts';
import type { BitmojiConfig, StudentState } from '../types/app.ts';
import { AvatarBadge } from './AvatarBadge.tsx';
import { BitmojiSvg } from './BitmojiSvg.tsx';

type BuilderTab = 'skin' | 'hair' | 'eyes' | 'mouth' | 'accessories' | 'outfit';

interface BitmojiBuilderProps {
  avatar: StudentState['avatar'];
  frameId?: string;
  onChange: (nextBit: BitmojiConfig) => void;
}

const TABS: { id: BuilderTab; label: string }[] = [
  { id: 'skin', label: 'Ten & Yüz' },
  { id: 'hair', label: 'Saç' },
  { id: 'eyes', label: 'Göz & Kaş' },
  { id: 'mouth', label: 'Ağız & Detay' },
  { id: 'accessories', label: 'Gözlük & Şapka' },
  { id: 'outfit', label: 'Kıyafet' },
];

export function BitmojiBuilder({ avatar, frameId, onChange }: BitmojiBuilderProps) {
  const [tab, setTab] = useState<BuilderTab>('hair');
  const bit: BitmojiConfig = { ...DEFAULT_BITMOJI, ...avatar.bit };

  const patch = (partial: Partial<BitmojiConfig>) => {
    onChange({ ...bit, ...partial });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
        <div className="flex items-center gap-4">
          <AvatarBadge
            avatar={{ ...avatar, mode: 'bitmoji', bit }}
            frameId={frameId}
            size="xl"
          />
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Kişisel Karakter Atölyesi
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Ten, saç, göz, ifade, gözlük, şapka ve kıyafet katmanlarını dilediğin gibi birleştir.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onChange(randomizeBitmoji())}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <Shuffle className="h-3.5 w-3.5" />
          Rastgele Karakter
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
              tab === t.id
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Ten & Yüz */}
      {tab === 'skin' && (
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Ten Rengi
            </div>
            <div className="flex flex-wrap gap-2">
              {BITMOJI_SKINS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  title={s.label}
                  aria-label={s.label}
                  onClick={() => patch({ skin: s.id })}
                  className={`h-9 w-9 rounded-full border border-slate-300 transition dark:border-slate-600 ${
                    bit.skin === s.id
                      ? 'scale-105 ring-2 ring-sky-600 ring-offset-2 dark:ring-offset-slate-900'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: s.id }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Yüz Şekli
            </div>
            <div className="grid grid-cols-4 gap-2">
              {BITMOJI_FACES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => patch({ face: f.id })}
                  className={`flex flex-col items-center rounded-xl border p-2 transition ${
                    bit.face === f.id
                      ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-500/30 dark:bg-sky-950/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  <div className="h-12 w-12">
                    <BitmojiSvg config={{ ...bit, face: f.id }} />
                  </div>
                  <span className="mt-1 text-[11px] font-medium text-slate-700 dark:text-slate-200">
                    {f.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Saç */}
      {tab === 'hair' && (
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Saç Rengi
            </div>
            <div className="flex flex-wrap gap-2">
              {BITMOJI_HAIR_COLORS.map((hc) => (
                <button
                  key={hc.id}
                  type="button"
                  title={hc.label}
                  aria-label={hc.label}
                  onClick={() => patch({ hairColor: hc.id })}
                  className={`h-8 w-8 rounded-full border border-slate-300 transition dark:border-slate-600 ${
                    bit.hairColor === hc.id
                      ? 'scale-105 ring-2 ring-sky-600 ring-offset-2 dark:ring-offset-slate-900'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: hc.id }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Saç Modeli ({BITMOJI_HAIRS.length} stil)
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {BITMOJI_HAIRS.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => patch({ hair: h.id })}
                  className={`flex flex-col items-center rounded-xl border p-2 transition ${
                    bit.hair === h.id
                      ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-500/30 dark:bg-sky-950/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  <div className="h-12 w-12">
                    <BitmojiSvg config={{ ...bit, hair: h.id, hat: 'none' }} />
                  </div>
                  <span className="mt-1 max-w-full truncate text-[10px] font-medium text-slate-700 dark:text-slate-200">
                    {h.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Göz & Kaş */}
      {tab === 'eyes' && (
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Göz Rengi
            </div>
            <div className="flex flex-wrap gap-2">
              {BITMOJI_EYE_COLORS.map((ec) => (
                <button
                  key={ec.id}
                  type="button"
                  title={ec.label}
                  aria-label={ec.label}
                  onClick={() => patch({ eyeColor: ec.id })}
                  className={`h-8 w-8 rounded-full border border-slate-300 transition dark:border-slate-600 ${
                    bit.eyeColor === ec.id
                      ? 'scale-105 ring-2 ring-sky-600 ring-offset-2 dark:ring-offset-slate-900'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: ec.id }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Göz Şekli
            </div>
            <div className="grid grid-cols-4 gap-2">
              {BITMOJI_EYES.map((ey) => (
                <button
                  key={ey.id}
                  type="button"
                  onClick={() => patch({ eyes: ey.id })}
                  className={`flex flex-col items-center rounded-xl border p-2 transition ${
                    bit.eyes === ey.id
                      ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-500/30 dark:bg-sky-950/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  <div className="h-11 w-11">
                    <BitmojiSvg config={{ ...bit, eyes: ey.id, glasses: 'none' }} />
                  </div>
                  <span className="mt-1 max-w-full truncate text-[10px] font-medium text-slate-700 dark:text-slate-200">
                    {ey.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Kaş İfadesi
            </div>
            <div className="flex flex-wrap gap-2">
              {BITMOJI_BROWS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => patch({ brow: b.id })}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    bit.brow === b.id
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Ağız & Detay */}
      {tab === 'mouth' && (
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Ağız ve İfade
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {BITMOJI_MOUTHS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => patch({ mouth: m.id })}
                  className={`flex flex-col items-center rounded-xl border p-2 transition ${
                    bit.mouth === m.id
                      ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-500/30 dark:bg-sky-950/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  <div className="h-11 w-11">
                    <BitmojiSvg config={{ ...bit, mouth: m.id }} />
                  </div>
                  <span className="mt-1 max-w-full truncate text-[10px] font-medium text-slate-700 dark:text-slate-200">
                    {m.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Sakal & Bıyık
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BITMOJI_FACIALS.map((fc) => (
                  <button
                    key={fc.id}
                    type="button"
                    onClick={() => patch({ facial: fc.id })}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      bit.facial === fc.id
                        ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                        : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {fc.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Yanak Detayları
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => patch({ blush: !bit.blush })}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    bit.blush
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  Allık: {bit.blush ? 'Açık' : 'Kapalı'}
                </button>
                <button
                  type="button"
                  onClick={() => patch({ freckles: !bit.freckles })}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    bit.freckles
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  Çil: {bit.freckles ? 'Açık' : 'Kapalı'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Gözlük & Şapka */}
      {tab === 'accessories' && (
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Gözlük ({BITMOJI_GLASSES.length} seçenek)
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {BITMOJI_GLASSES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => patch({ glasses: g.id })}
                  className={`flex flex-col items-center rounded-xl border p-2 transition ${
                    bit.glasses === g.id
                      ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-500/30 dark:bg-sky-950/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  <div className="h-11 w-11">
                    <BitmojiSvg config={{ ...bit, glasses: g.id }} />
                  </div>
                  <span className="mt-1 max-w-full truncate text-[10px] font-medium text-slate-700 dark:text-slate-200">
                    {g.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Şapka ve Başlık ({BITMOJI_HATS.length} seçenek)
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {BITMOJI_HATS.map((hat) => (
                <button
                  key={hat.id}
                  type="button"
                  onClick={() => patch({ hat: hat.id })}
                  className={`flex flex-col items-center rounded-xl border p-2 transition ${
                    bit.hat === hat.id
                      ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-500/30 dark:bg-sky-950/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  <div className="h-11 w-11">
                    <BitmojiSvg config={{ ...bit, hat: hat.id }} />
                  </div>
                  <span className="mt-1 max-w-full truncate text-[10px] font-medium text-slate-700 dark:text-slate-200">
                    {hat.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: Kıyafet */}
      {tab === 'outfit' && (
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Kıyafet Rengi
            </div>
            <div className="flex flex-wrap gap-2">
              {BITMOJI_OUTFIT_COLORS.map((oc) => (
                <button
                  key={oc}
                  type="button"
                  aria-label={`Kıyafet rengi ${oc}`}
                  onClick={() => patch({ outfitColor: oc })}
                  className={`h-8 w-8 rounded-lg transition ${
                    bit.outfitColor === oc
                      ? 'scale-105 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: oc }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Kıyafet Modeli ({BITMOJI_OUTFITS.length} seçenek)
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {BITMOJI_OUTFITS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => patch({ outfit: o.id })}
                  className={`flex flex-col items-center rounded-xl border p-2 transition ${
                    bit.outfit === o.id
                      ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-500/30 dark:bg-sky-950/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  <div className="h-11 w-11">
                    <BitmojiSvg config={{ ...bit, outfit: o.id }} />
                  </div>
                  <span className="mt-1 max-w-full truncate text-[10px] font-medium text-slate-700 dark:text-slate-200">
                    {o.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
