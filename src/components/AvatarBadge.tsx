import React from 'react';
import type { StudentState } from '../types/app.ts';
import { BitmojiSvg } from './BitmojiSvg.tsx';

interface AvatarBadgeProps {
  avatar: StudentState['avatar'];
  frameId?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 'h-7 w-7 rounded-lg text-base', acc: '-top-1.5 -right-1.5 text-[10px]' },
  sm: { box: 'h-9 w-9 rounded-xl text-xl', acc: '-top-1.5 -right-1.5 text-xs' },
  md: { box: 'h-12 w-12 rounded-xl text-2xl', acc: '-top-2 -right-2 text-sm' },
  lg: { box: 'h-16 w-16 rounded-2xl text-4xl', acc: '-top-2 -right-2 text-lg' },
  xl: { box: 'h-24 w-24 rounded-2xl text-5xl', acc: '-top-2.5 -right-2.5 text-xl' },
};

export function getFrameClass(frameId?: string) {
  switch (frameId) {
    case 'fr1':
      return 'ring-3 ring-amber-400 ring-offset-2 dark:ring-offset-slate-900';
    case 'fr2':
      return 'ring-3 ring-cyan-400 ring-offset-2 shadow-[0_0_16px_rgba(34,211,238,0.45)] dark:ring-offset-slate-900';
    case 'fr3':
      return 'ring-3 ring-fuchsia-500 ring-offset-2 shadow-[0_0_16px_rgba(217,70,239,0.4)] dark:ring-offset-slate-900';
    case 'fr4':
      return 'ring-3 ring-indigo-500 ring-offset-2 shadow-[0_0_18px_rgba(99,102,241,0.45)] dark:ring-offset-slate-900';
    case 'fr5':
      return 'ring-3 ring-emerald-500 ring-offset-2 shadow-[0_0_16px_rgba(16,185,129,0.4)] dark:ring-offset-slate-900';
    default:
      return '';
  }
}

export function getPatternStyle(color: string, pattern?: string): React.CSSProperties {
  const base = `${color}22`;
  const mid = `${color}44`;
  switch (pattern) {
    case 'radial':
      return {
        background: `radial-gradient(circle at 30% 25%, ${mid}, ${base} 70%)`,
        borderColor: color,
      };
    case 'orbit':
      return {
        background: `repeating-radial-gradient(circle at center, ${base} 0px, ${base} 5px, ${mid} 5px, ${mid} 6px)`,
        borderColor: color,
      };
    case 'grid':
      return {
        backgroundColor: base,
        backgroundImage: `linear-gradient(${mid} 1px, transparent 1px), linear-gradient(90deg, ${mid} 1px, transparent 1px)`,
        backgroundSize: '10px 10px',
        borderColor: color,
      };
    case 'diagonal':
      return {
        backgroundImage: `repeating-linear-gradient(135deg, ${base}, ${base} 6px, ${mid} 6px, ${mid} 12px)`,
        borderColor: color,
      };
    case 'stars':
      return {
        backgroundColor: base,
        backgroundImage: `radial-gradient(${color}88 1.2px, transparent 1.2px)`,
        backgroundSize: '9px 9px',
        borderColor: color,
      };
    default:
      return {
        backgroundColor: base,
        borderColor: color,
      };
  }
}

export function AvatarBadge({ avatar, frameId, size = 'lg', className = '' }: AvatarBadgeProps) {
  const cfg = SIZE_MAP[size];
  const frameClass = getFrameClass(frameId);
  const style = getPatternStyle(avatar.c || '#0284c7', avatar.pat);
  const isBitmoji = avatar.mode === 'bitmoji' || (Boolean(avatar.bit) && avatar.mode !== 'emoji');

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center border-2 select-none ${cfg.box} ${frameClass} ${className}`}
      style={style}
    >
      <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-[inherit]">
        {isBitmoji ? (
          <BitmojiSvg config={avatar.bit} className="h-full w-full" />
        ) : (
          <span className="leading-none">{avatar.e}</span>
        )}
      </div>
      {avatar.acc && (
        <span
          aria-hidden="true"
          className={`absolute flex items-center justify-center rounded-full bg-white/95 p-0.5 leading-none shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/95 dark:ring-slate-700 ${cfg.acc}`}
        >
          {avatar.acc}
        </span>
      )}
    </div>
  );
}
