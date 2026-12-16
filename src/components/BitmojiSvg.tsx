import React from 'react';
import type { BitmojiConfig } from '../types/app.ts';
import { DEFAULT_BITMOJI } from '../data/bitmojiCatalog.ts';

interface BitmojiSvgProps {
  config?: Partial<BitmojiConfig>;
  className?: string;
}

function darkenHex(hex: string, amount = 24): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#1e293b';
  const num = parseInt(clean, 16);
  const r = Math.max(0, (num >> 16) - amount);
  const g = Math.max(0, ((num >> 8) & 0x00ff) - amount);
  const b = Math.max(0, (num & 0x0000ff) - amount);
  return `rgb(${r}, ${g}, ${b})`;
}

export function BitmojiSvg({ config, className = 'h-full w-full' }: BitmojiSvgProps) {
  const c: BitmojiConfig = { ...DEFAULT_BITMOJI, ...config };
  const skinShadow = darkenHex(c.skin, 26);
  const hairShadow = darkenHex(c.hairColor, 22);
  const outfitShadow = darkenHex(c.outfitColor, 28);

  const facePath =
    c.face === 'round'
      ? 'M 33 52 C 33 30, 87 30, 87 52 C 87 74, 78 86, 60 86 C 42 86, 33 74, 33 52 Z'
      : c.face === 'square'
        ? 'M 34 48 C 34 29, 86 29, 86 48 L 85 72 C 84 82, 74 86, 60 86 C 46 86, 36 82, 35 72 Z'
        : c.face === 'heart'
          ? 'M 33 48 C 33 29, 87 29, 87 48 C 87 65, 73 83, 60 87 C 47 83, 33 65, 33 48 Z'
          : 'M 35 50 C 35 29, 85 29, 85 50 C 85 71, 74 86, 60 86 C 46 86, 35 71, 35 50 Z';

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label="Kişisel karakter avatarı"
    >
      {/* Back Hair Layer */}
      {c.hair === 'long' && (
        <path
          d="M 30 48 C 27 65, 25 94, 31 112 L 89 112 C 95 94, 93 65, 90 48 C 88 26, 32 26, 30 48 Z"
          fill={hairShadow}
        />
      )}
      {c.hair === 'wavy' && (
        <path
          d="M 29 48 C 22 64, 24 85, 31 103 C 36 109, 44 108, 48 102 L 72 102 C 76 108, 84 109, 89 103 C 96 85, 98 64, 91 48 C 88 24, 32 24, 29 48 Z"
          fill={hairShadow}
        />
      )}
      {c.hair === 'bob' && (
        <path
          d="M 30 49 C 26 66, 28 84, 38 89 L 82 89 C 92 84, 94 66, 90 49 C 87 26, 33 26, 30 49 Z"
          fill={hairShadow}
        />
      )}
      {c.hair === 'ponytail' && (
        <path
          d="M 79 38 C 98 38, 105 64, 97 86 C 93 92, 87 88, 86 78 C 86 64, 83 52, 76 48 Z"
          fill={hairShadow}
        />
      )}
      {c.hair === 'bun' && (
        <circle cx="60" cy="21" r="13" fill={hairShadow} />
      )}
      {c.hair === 'braids' && (
        <g fill={hairShadow}>
          <rect x="27" y="56" width="9" height="44" rx="4.5" />
          <rect x="84" y="56" width="9" height="44" rx="4.5" />
          <circle cx="31.5" cy="96" r="4.5" fill={c.outfitColor} />
          <circle cx="88.5" cy="96" r="4.5" fill={c.outfitColor} />
        </g>
      )}
      {c.hair === 'curly' && (
        <g fill={hairShadow}>
          <circle cx="34" cy="42" r="13" />
          <circle cx="86" cy="42" r="13" />
          <circle cx="32" cy="58" r="11" />
          <circle cx="88" cy="58" r="11" />
          <circle cx="46" cy="28" r="13" />
          <circle cx="74" cy="28" r="13" />
          <circle cx="60" cy="24" r="14" />
        </g>
      )}

      {/* Headphones Band Behind Top */}
      {c.hat === 'headphones' && (
        <path
          d="M 28 57 C 28 24, 92 24, 92 57"
          fill="none"
          stroke="#1e293b"
          strokeWidth="6"
          strokeLinecap="round"
        />
      )}

      {/* Astronaut Helmet Back */}
      {c.hat === 'helmet' && (
        <circle cx="60" cy="56" r="39" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2.5" />
      )}

      {/* Outfit / Torso */}
      <g>
        {c.outfit === 'cape' && (
          <path d="M 24 94 L 18 120 L 102 120 L 96 94 Z" fill="#dc2626" />
        )}
        <path
          d="M 24 120 C 24 97, 38 89, 60 89 C 82 89, 96 97, 96 120 Z"
          fill={c.outfit === 'labcoat' ? '#f8fafc' : c.outfit === 'spacesuit' ? '#e2e8f0' : c.outfitColor}
        />
        {c.outfit === 'hoodie' && (
          <g>
            <path d="M 41 91 Q 60 103 79 91" fill="none" stroke={outfitShadow} strokeWidth="4" strokeLinecap="round" />
            <line x1="53" y1="98" x2="53" y2="114" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="67" y1="98" x2="67" y2="114" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}
        {c.outfit === 'spacesuit' && (
          <g>
            <rect x="46" y="102" width="28" height="14" rx="4" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
            <circle cx="54" cy="109" r="2.5" fill="#0284c7" />
            <circle cx="66" cy="109" r="2.5" fill="#f59e0b" />
            <path d="M 38 94 Q 60 104 82 94" fill="none" stroke="#64748b" strokeWidth="3.5" />
          </g>
        )}
        {c.outfit === 'labcoat' && (
          <g>
            <polygon points="48,91 60,115 72,91" fill={c.outfitColor} />
            <polygon points="48,91 41,106 52,108" fill="#cbd5e1" />
            <polygon points="72,91 79,106 68,108" fill="#cbd5e1" />
          </g>
        )}
        {c.outfit === 'jacket' && (
          <g>
            <rect x="57" y="92" width="6" height="28" fill="#ffffff" />
            <path d="M 30 98 L 36 120" stroke="#ffffff" strokeWidth="3" />
            <path d="M 90 98 L 84 120" stroke="#ffffff" strokeWidth="3" />
          </g>
        )}
        {c.outfit === 'jersey' && (
          <g>
            <path d="M 48 90 Q 60 99 72 90" fill="none" stroke="#ffffff" strokeWidth="3" />
            <text x="60" y="114" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#ffffff">
              10
            </text>
          </g>
        )}
        {c.outfit === 'sweater' && (
          <rect x="45" y="86" width="30" height="11" rx="5" fill={outfitShadow} />
        )}
        {c.outfit === 'apron' && (
          <g>
            <rect x="42" y="94" width="36" height="26" rx="4" fill="#fef3c7" />
            <circle cx="52" cy="106" r="2.5" fill="#e11d48" />
            <circle cx="60" cy="109" r="2.5" fill="#0284c7" />
            <circle cx="68" cy="106" r="2.5" fill="#10b981" />
          </g>
        )}
        {c.outfit === 'starjacket' && (
          <polygon points="60,99 62.5,105 69,105 64,109 66,115 60,111.5 54,115 56,109 51,105 57.5,105" fill="#fbbf24" />
        )}
      </g>

      {/* Neck */}
      <rect x="52" y="79" width="16" height="16" rx="6" fill={c.skin} />
      <path d="M 52 82 Q 60 89 68 82 L 68 86 Q 60 92 52 86 Z" fill={skinShadow} opacity="0.55" />

      {/* Ears */}
      <circle cx="34" cy="57" r="6" fill={c.skin} />
      <circle cx="34" cy="57" r="3" fill={skinShadow} opacity="0.45" />
      <circle cx="86" cy="57" r="6" fill={c.skin} />
      <circle cx="86" cy="57" r="3" fill={skinShadow} opacity="0.45" />

      {/* Face Base */}
      <path d={facePath} fill={c.skin} />

      {/* Cheeks Blush & Freckles */}
      {c.blush && (
        <g fill="#f43f5e" opacity="0.22">
          <ellipse cx="43" cy="64" rx="6" ry="3.2" />
          <ellipse cx="77" cy="64" rx="6" ry="3.2" />
        </g>
      )}
      {c.freckles && (
        <g fill={skinShadow} opacity="0.7">
          <circle cx="42" cy="62" r="0.9" />
          <circle cx="45.5" cy="63" r="0.9" />
          <circle cx="43.5" cy="65" r="0.9" />
          <circle cx="78" cy="62" r="0.9" />
          <circle cx="74.5" cy="63" r="0.9" />
          <circle cx="76.5" cy="65" r="0.9" />
        </g>
      )}

      {/* Facial Hair */}
      {c.facial === 'stubble' && (
        <path
          d="M 38 66 C 40 81, 49 86, 60 86 C 71 86, 80 81, 82 66 C 77 75, 70 79, 60 79 C 50 79, 43 75, 38 66 Z"
          fill={c.hairColor}
          opacity="0.26"
        />
      )}
      {c.facial === 'beard' && (
        <path
          d="M 36 62 C 36 81, 47 89, 60 89 C 73 89, 84 81, 84 62 C 80 71, 72 75, 60 75 C 48 75, 40 71, 36 62 Z"
          fill={c.hairColor}
        />
      )}
      {c.facial === 'mustache' && (
        <path
          d="M 48 68 Q 54 64 60 67 Q 66 64 72 68 Q 66 71 60 69 Q 54 71 48 68 Z"
          fill={c.hairColor}
        />
      )}

      {/* Eyebrows */}
      <g stroke={c.hair === 'bald' ? '#334155' : hairShadow} strokeLinecap="round" fill="none">
        {c.brow === 'normal' && (
          <>
            <path d="M 41 47 Q 47 45 53 47" strokeWidth="2.3" />
            <path d="M 67 47 Q 73 45 79 47" strokeWidth="2.3" />
          </>
        )}
        {c.brow === 'raised' && (
          <>
            <path d="M 41 46 Q 47 42 53 45" strokeWidth="2.3" />
            <path d="M 67 45 Q 73 42 79 46" strokeWidth="2.3" />
          </>
        )}
        {c.brow === 'arched' && (
          <>
            <path d="M 40 48 Q 47 43 54 47" strokeWidth="2" />
            <path d="M 66 47 Q 73 43 80 48" strokeWidth="2" />
          </>
        )}
        {c.brow === 'bold' && (
          <>
            <path d="M 40 47 Q 47 45 54 47" strokeWidth="3.4" />
            <path d="M 66 47 Q 73 45 80 47" strokeWidth="3.4" />
          </>
        )}
      </g>

      {/* Eyes */}
      <g>
        {c.eyes === 'happy' ? (
          <g stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M 42 55 Q 47 50 52 55" />
            <path d="M 68 55 Q 73 50 78 55" />
          </g>
        ) : c.eyes === 'sleepy' ? (
          <g stroke="#1e293b" strokeWidth="2.3" strokeLinecap="round" fill="none">
            <path d="M 42 54 Q 47 57 52 54" />
            <path d="M 68 54 Q 73 57 78 54" />
          </g>
        ) : (
          <>
            {/* Left Eye */}
            <ellipse cx="47" cy="54" rx={c.eyes === 'anime' ? 5.6 : 4.8} ry={c.eyes === 'anime' ? 6 : 5} fill="#ffffff" />
            <circle cx="47.3" cy="54" r={c.eyes === 'anime' ? 3.8 : 3.1} fill={c.eyeColor} />
            <circle cx="47.3" cy="54" r="1.7" fill="#0f172a" />
            <circle cx="48.8" cy="52.4" r="1.1" fill="#ffffff" />
            {c.eyes === 'lashes' && (
              <path d="M 41 52 L 43 53 M 43 49 L 44.5 51 M 52 50 L 50.5 52" stroke="#0f172a" strokeWidth="1.4" strokeLinecap="round" />
            )}
            {c.eyes === 'focused' && (
              <rect x="41.5" y="48.5" width="11" height="3.2" rx="1" fill={c.skin} />
            )}

            {/* Right Eye */}
            {c.eyes === 'wink' ? (
              <path d="M 68 54 Q 73 50 78 54" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            ) : (
              <>
                <ellipse cx="73" cy="54" rx={c.eyes === 'anime' ? 5.6 : 4.8} ry={c.eyes === 'anime' ? 6 : 5} fill="#ffffff" />
                <circle cx="72.7" cy="54" r={c.eyes === 'anime' ? 3.8 : 3.1} fill={c.eyeColor} />
                <circle cx="72.7" cy="54" r="1.7" fill="#0f172a" />
                <circle cx="74.2" cy="52.4" r="1.1" fill="#ffffff" />
                {c.eyes === 'lashes' && (
                  <path d="M 79 52 L 77 53 M 77 49 L 75.5 51 M 68 50 L 69.5 52" stroke="#0f172a" strokeWidth="1.4" strokeLinecap="round" />
                )}
                {c.eyes === 'focused' && (
                  <rect x="67.5" y="48.5" width="11" height="3.2" rx="1" fill={c.skin} />
                )}
              </>
            )}

            {c.eyes === 'star' && (
              <g fill="#fbbf24">
                <circle cx="47.3" cy="54" r="1.6" />
                <circle cx="72.7" cy="54" r="1.6" />
              </g>
            )}
          </>
        )}
      </g>

      {/* Subtle Nose */}
      <path d="M 59 57 Q 57 63 61 64" fill="none" stroke={skinShadow} strokeWidth="1.8" strokeLinecap="round" />

      {/* Mouth */}
      <g>
        {c.mouth === 'smile' && (
          <path d="M 51 71 Q 60 78 69 71" fill="none" stroke="#991b1b" strokeWidth="2.4" strokeLinecap="round" />
        )}
        {c.mouth === 'laugh' && (
          <>
            <path d="M 50 70 Q 60 81 70 70 Z" fill="#991b1b" />
            <path d="M 52 70.5 Q 60 73 68 70.5 Z" fill="#ffffff" />
          </>
        )}
        {c.mouth === 'smirk' && (
          <path d="M 52 72 Q 62 74 70 69" fill="none" stroke="#991b1b" strokeWidth="2.3" strokeLinecap="round" />
        )}
        {c.mouth === 'calm' && (
          <path d="M 54 72 Q 60 73.5 66 72" fill="none" stroke="#991b1b" strokeWidth="2.2" strokeLinecap="round" />
        )}
        {c.mouth === 'wow' && (
          <ellipse cx="60" cy="73" rx="4.2" ry="5.2" fill="#991b1b" />
        )}
        {c.mouth === 'tongue' && (
          <>
            <path d="M 51 70 Q 60 79 69 70 Z" fill="#7f1d1d" />
            <path d="M 56 73 C 56 80, 64 80, 64 73 Z" fill="#fb7185" />
          </>
        )}
        {c.mouth === 'kiss' && (
          <circle cx="61" cy="73" r="2.8" fill="#e11d48" />
        )}
      </g>

      {/* Front Hair Layer */}
      {c.hair === 'short' && (
        <path
          d="M 33 48 C 33 25, 87 25, 87 48 C 85 38, 76 34, 60 35 C 44 34, 35 38, 33 48 Z"
          fill={c.hairColor}
        />
      )}
      {c.hair === 'sidepart' && (
        <path
          d="M 33 49 C 32 25, 86 24, 87 48 C 80 39, 68 35, 53 38 C 43 40, 38 43, 33 49 Z"
          fill={c.hairColor}
        />
      )}
      {c.hair === 'spiky' && (
        <path
          d="M 34 48 L 36 33 L 45 36 L 51 20 L 60 32 L 69 19 L 75 34 L 85 31 L 86 48 C 78 39, 42 39, 34 48 Z"
          fill={c.hairColor}
        />
      )}
      {(c.hair === 'long' || c.hair === 'wavy' || c.hair === 'ponytail' || c.hair === 'bun' || c.hair === 'braids') && (
        <path
          d="M 33 49 C 34 25, 86 25, 87 49 C 78 38, 68 34, 60 37 C 52 34, 42 38, 33 49 Z"
          fill={c.hairColor}
        />
      )}
      {c.hair === 'bob' && (
        <path
          d="M 32 50 C 33 25, 87 25, 88 50 C 81 39, 69 35, 60 38 C 49 35, 39 39, 32 50 Z"
          fill={c.hairColor}
        />
      )}
      {c.hair === 'bangs' && (
        <path
          d="M 33 48 C 34 25, 86 25, 87 48 L 83 45 L 76 42 L 69 45 L 60 41 L 51 45 L 44 42 L 37 45 Z"
          fill={c.hairColor}
        />
      )}
      {c.hair === 'curly' && (
        <g fill={c.hairColor}>
          <circle cx="40" cy="36" r="8" />
          <circle cx="53" cy="33" r="8.5" />
          <circle cx="67" cy="33" r="8.5" />
          <circle cx="80" cy="36" r="8" />
        </g>
      )}

      {/* Glasses Layer */}
      {c.glasses === 'round' && (
        <g stroke="#1e293b" strokeWidth="2.1" fill="#ffffff" fillOpacity="0.16">
          <circle cx="47" cy="54" r="8" />
          <circle cx="73" cy="54" r="8" />
          <line x1="55" y1="54" x2="65" y2="54" />
        </g>
      )}
      {c.glasses === 'square' && (
        <g stroke="#0f172a" strokeWidth="2.2" fill="#ffffff" fillOpacity="0.14">
          <rect x="38" y="48" width="18" height="12" rx="3" />
          <rect x="64" y="48" width="18" height="12" rx="3" />
          <line x1="56" y1="53" x2="64" y2="53" />
        </g>
      )}
      {c.glasses === 'sun' && (
        <g stroke="#0f172a" strokeWidth="2" fill="#0f172a">
          <rect x="38" y="48" width="18" height="12" rx="4" />
          <rect x="64" y="48" width="18" height="12" rx="4" />
          <line x1="56" y1="52" x2="64" y2="52" strokeWidth="2.4" />
          <line x1="41" y1="51" x2="46" y2="57" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.5" />
          <line x1="67" y1="51" x2="72" y2="57" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.5" />
        </g>
      )}
      {c.glasses === 'science' && (
        <g stroke="#0284c7" strokeWidth="2.2" fill="#38bdf8" fillOpacity="0.22">
          <rect x="36" y="47" width="21" height="14" rx="5" />
          <rect x="63" y="47" width="21" height="14" rx="5" />
          <line x1="57" y1="53" x2="63" y2="53" />
        </g>
      )}
      {c.glasses === 'star' && (
        <g stroke="#d97706" strokeWidth="2" fill="#fbbf24" fillOpacity="0.25">
          <polygon points="47,45 49.5,51 56,51 50.8,55 52.8,61 47,57.5 41.2,61 43.2,55 38,51 44.5,51" />
          <polygon points="73,45 75.5,51 82,51 76.8,55 78.8,61 73,57.5 67.2,61 69.2,55 64,51 70.5,51" />
          <line x1="54" y1="53" x2="66" y2="53" />
        </g>
      )}
      {c.glasses === 'monocle' && (
        <g>
          <circle cx="73" cy="54" r="8.2" stroke="#d97706" strokeWidth="2.2" fill="#ffffff" fillOpacity="0.18" />
          <path d="M 81 58 Q 84 72 80 86" fill="none" stroke="#d97706" strokeWidth="1.3" />
        </g>
      )}

      {/* Hat / Headwear Layer */}
      {c.hat === 'cap' && (
        <g>
          <path d="M 33 41 C 33 23, 87 23, 87 41 Z" fill={c.outfitColor} />
          <path d="M 32 40 Q 64 36 96 43 Q 78 46 32 42 Z" fill={outfitShadow} />
        </g>
      )}
      {c.hat === 'beanie' && (
        <g>
          <path d="M 33 43 C 33 21, 87 21, 87 43 Z" fill={c.outfitColor} />
          <rect x="31" y="37" width="58" height="8" rx="4" fill={outfitShadow} />
          <circle cx="60" cy="21" r="5" fill={outfitShadow} />
        </g>
      )}
      {c.hat === 'bandana' && (
        <path d="M 33 44 Q 60 36 87 44 L 87 38 Q 60 30 33 38 Z" fill={c.outfitColor} />
      )}
      {c.hat === 'headphones' && (
        <g>
          <rect x="24" y="48" width="9" height="18" rx="4.5" fill="#0f172a" stroke={c.outfitColor} strokeWidth="2" />
          <rect x="87" y="48" width="9" height="18" rx="4.5" fill="#0f172a" stroke={c.outfitColor} strokeWidth="2" />
        </g>
      )}
      {c.hat === 'crown' && (
        <polygon
          points="41,34 44,18 53,27 60,15 67,27 76,18 79,34"
          fill="#fbbf24"
          stroke="#d97706"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}
      {c.hat === 'catears' && (
        <g fill={c.hair === 'bald' ? '#334155' : c.hairColor}>
          <polygon points="35,40 38,20 50,33" />
          <polygon points="85,40 82,20 70,33" />
          <polygon points="38,37 40,25 47,33" fill="#fb7185" />
          <polygon points="82,37 80,25 73,33" fill="#fb7185" />
        </g>
      )}
      {c.hat === 'halo' && (
        <ellipse
          cx="60"
          cy="18"
          rx="18"
          ry="4.5"
          fill="none"
          stroke="#fbbf24"
          strokeWidth="3.2"
        />
      )}
      {c.hat === 'wizard' && (
        <g>
          <ellipse cx="60" cy="36" rx="34" ry="6" fill="#4f46e5" />
          <polygon points="40,35 60,7 80,35" fill="#4338ca" />
          <path d="M 44 33 Q 60 36 76 33" fill="none" stroke="#fbbf24" strokeWidth="3" />
        </g>
      )}
      {c.hat === 'helmet' && (
        <g>
          <circle cx="60" cy="56" r="39" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.7" />
          <path d="M 33 38 A 31 31 0 0 1 65 25" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
        </g>
      )}
    </svg>
  );
}
