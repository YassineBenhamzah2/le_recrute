'use client';
import { clsx } from 'clsx';
import { Logo } from './Logo';
import { OrgLogo } from './site/OrgLogo';
import { useTenant } from '@/lib/tenant';

/**
 * La marque affichée partout : Recruteo en mode portail national,
 * le logo de l'institution cliente en mode « une seule institution ».
 */
export function BrandLogo({ dark = false, size = 34, className }: { dark?: boolean; size?: number; className?: string }) {
  const { single, tenant, ready } = useTenant();
  if (!single) return <Logo dark={dark} size={size} className={className} />;
  if (!ready || !tenant) return <span className={clsx('inline-block rounded-[12px] bg-current/10', className)} style={{ width: size * 3, height: size + 6 }} aria-hidden />;
  return (
    <span className={clsx('inline-flex items-center gap-3', className)}>
      <OrgLogo e={tenant} size={size + 8} maxRatio={3.2} className="rounded-[12px] shadow-none" />
      <span className={clsx('hidden border-l pl-3 text-[0.82rem] font-semibold leading-tight sm:block', dark ? 'border-white/25 text-white' : 'border-ink-900/15 text-ink-900')}>
        Recrutement
        <span className={clsx('block text-[0.72rem] font-medium', dark ? 'text-white/70' : 'text-mute')}>{tenant.sigle}</span>
      </span>
    </span>
  );
}

/** Mention discrète de l'éditeur, en mode une seule institution. */
export function PoweredBy({ className }: { className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-1.5', className)}>
      Propulsé par <Logo dark size={16} className="[&>span:last-child]:text-[0.85rem]" />
    </span>
  );
}
