'use client';
import { useId } from 'react';
import { clsx } from 'clsx';
import type React from 'react';

/**
 * Recruteo — le sceau : un seul trait trace le R puis devient la coche qui monte
 * vers le point ambre, le lauréat retenu au mérite.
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
      <path
        d="M12.5 29.5V12h6.8a5.3 5.3 0 0 1 0 10.6h-3.8l6.4 6.9L32 13.8"
        fill="none"
        stroke={tone === 'white' ? '#1c37b8' : '#fff'}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="33.4" cy="9.6" r="3" fill="#ffb020" />
    </svg>
  );
}

/** Le mot « recruteo » : le dernier o est le sceau, avec le point ambre au centre. */
export function Wordmark({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span className={clsx('inline-flex items-baseline', className)} style={{ letterSpacing: '-0.04em', ...style }}>
      recrute
      <svg viewBox="0 0 20 20" aria-hidden="true" className="ml-[0.03em] h-[0.6em] w-[0.6em] shrink-0">
        <circle cx="10" cy="10" r="7.3" fill="none" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="10" cy="10" r="2.7" fill="#ffb020" />
      </svg>
      <span className="sr-only">o</span>
    </span>
  );
}

export function Logo({ className, dark = false, size = 34 }: { className?: string; dark?: boolean; size?: number }) {
  return (
    <span className={clsx('inline-flex items-center gap-2.5', className)} aria-label="Recruteo">
      <LogoMark size={size} />
      <Wordmark className={clsx('font-display text-[1.32rem] font-bold leading-none', dark ? 'text-white' : 'text-ink-900')} />
    </span>
  );
}
