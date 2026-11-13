'use client';
import { useId } from 'react';
import { clsx } from 'clsx';

/**
 * Méritia — le sceau : trois barres qui montent (le classement au barème)
 * et le point ambre du lauréat retenu au sommet.
 */
export function LogoMark({ size = 36, className, tone = 'royal' }: { size?: number; className?: string; tone?: 'royal' | 'white' }) {
  const uid = `lm-${tone}-${useId().replace(/:/g, '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-g`} x1="6" y1="2" x2="34" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor={tone === 'white' ? '#ffffff' : '#4a66fb'} />
          <stop offset="1" stopColor={tone === 'white' ? '#dfe5ff' : '#1a2f8f'} />
        </linearGradient>
        <linearGradient id={`${uid}-h`} x1="20" y1="0" x2="20" y2="20" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" stopOpacity=".38" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M20 0c11.6 0 20 3.4 20 20s-8.4 20-20 20S0 36.6 0 20 8.4 0 20 0Z" fill={`url(#${uid}-g)`} />
      <path d="M20 1.2c10.7 0 18.8 3 18.8 15.3C33 13 27 12 20 12S7 13 1.2 16.5C1.2 4.2 9.3 1.2 20 1.2Z" fill={`url(#${uid}-h)`} />
      <g fill={tone === 'white' ? '#1c37b8' : '#fff'}>
        <rect x="9" y="21" width="6" height="10" rx="3" />
        <rect x="17" y="16.5" width="6" height="14.5" rx="3" />
        <rect x="25" y="12" width="6" height="19" rx="3" />
      </g>
      <circle cx="28" cy="7.4" r="2.7" fill="#ffb020" />
    </svg>
  );
}

export function Logo({ className, dark = false, size = 34 }: { className?: string; dark?: boolean; size?: number }) {
  return (
    <span className={clsx('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} />
      <span className={clsx('font-display text-[1.32rem] font-bold leading-none', dark ? 'text-white' : 'text-ink-900')} style={{ letterSpacing: '-0.04em' }}>
        méritia
      </span>
    </span>
  );
}
