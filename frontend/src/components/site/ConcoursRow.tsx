'use client';
import Link from 'next/link';
import { clsx } from 'clsx';
import { ArrowRight, GraduationCap, MapPin, Users } from 'lucide-react';
import { Badge, Countdown } from '@/components/ui';
import { fmtDate, fmtNum, urgency } from '@/lib/format';
import { useNow } from '@/lib/hooks';
import type { Offre } from '@/lib/types';
import { OrgLogo } from './OrgLogo';

export function OrgMark({ sigle, color, size = 44, className }: { sigle: string; color?: string; size?: number; className?: string }) {
  return (
    <span className={clsx('grid shrink-0 place-items-center rounded-[14px] font-display font-bold text-white', className)}
      style={{ width: size, height: size, fontSize: size * 0.3, background: `linear-gradient(150deg, ${color || '#2347e0'}, color-mix(in oklab, ${color || '#2347e0'} 62%, #03061a))` }}
      aria-hidden>
      {sigle.slice(0, 4)}
    </span>
  );
}

export function ConcoursRow({ o, index }: { o: Offre; index?: number }) {
  const now = useNow(60000) ?? Date.now();
  const u = urgency(o, now);
  return (
    <Link href={`/concours/${o._id}`}
      className="group relative grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 border-b border-line px-2 py-5 transition-colors duration-300 hover:bg-white md:grid-cols-[auto_minmax(0,1.6fr)_minmax(0,1fr)_auto_auto] md:gap-6 md:px-4">
      <OrgLogo e={{ logo: o.entrepriseLogo, sigle: o.entrepriseSigle, couleurPrimaire: o.entrepriseCouleur, nom: o.entrepriseNom }} size={46} maxRatio={2} />
      <div className="min-w-0">
        <h3 className="truncate font-display text-[1.12rem] font-semibold leading-snug md:text-[1.25rem]">{o.titre}</h3>
        <p className="truncate text-sm text-mute">{o.entrepriseNom}</p>
      </div>
      <div className="col-span-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-mute md:col-span-1">
        <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" aria-hidden />{o.ville}</span>
        <span className="inline-flex items-center gap-1.5"><GraduationCap className="size-3.5" aria-hidden />{o.niveau}</span>
        <span className="inline-flex items-center gap-1.5 tnum"><Users className="size-3.5" aria-hidden />{fmtNum(o.postes)} poste{o.postes > 1 ? 's' : ''}</span>
      </div>
      <div className="col-span-2 flex items-center justify-between gap-3 md:col-span-1 md:block md:text-right">
        {u === 'closed' ? (
          <Badge>Clôturé le {fmtDate(o.dateLimite)}</Badge>
        ) : u === 'hot' ? (
          <span className="inline-flex flex-col items-start md:items-end">
            <Badge tone="signal" dot>Ferme bientôt</Badge>
            <Countdown to={o.dateLimite} compact className="mt-1 text-sm font-semibold text-[#8a5600]" />
          </span>
        ) : (
          <span className="inline-flex flex-col items-start text-sm md:items-end">
            <span className="text-mute">Clôture</span>
            <span className="font-medium tnum">{o.dateLimite ? fmtDate(o.dateLimite) : 'Ouverte'}</span>
          </span>
        )}
      </div>
      <span className="hidden size-11 place-items-center rounded-full border border-line bg-white transition-[background-color,border-color,transform] duration-300 group-hover:translate-x-1 group-hover:border-royal-600 group-hover:bg-royal-600 group-hover:text-white md:grid" aria-hidden>
        <ArrowRight className="size-4" />
      </span>
      {index !== undefined && <span className="sr-only">Concours {index + 1}</span>}
    </Link>
  );
}
