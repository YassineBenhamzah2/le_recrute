'use client';
import { useState } from 'react';
import { clsx } from 'clsx';
import { OrgMark } from './ConcoursRow';
import type { Entreprise } from '@/lib/types';

/**
 * Le vrai logo de l'institution, sur sa tuile blanche.
 * La tuile prend la proportion du logo (les logotypes sont larges), dans une hauteur fixe.
 * Essaie le chemin enregistré, puis la variante .svg, puis le monogramme aux couleurs de l'institution.
 */
export function OrgLogo({ e, size = 56, className, maxRatio = 2.6 }: { e: Pick<Entreprise, 'logo' | 'sigle' | 'couleurPrimaire' | 'nom'>; size?: number; className?: string; maxRatio?: number }) {
  const candidates = e.logo ? [e.logo, e.logo.replace(/\.png$/i, '.svg')].filter((v, i, a) => a.indexOf(v) === i) : [];
  const [k, setK] = useState(0);
  const [ratio, setRatio] = useState(1);
  if (k >= candidates.length) return <OrgMark sigle={e.sigle} color={e.couleurPrimaire} size={size} className={className} />;
  const pad = Math.round(size * 0.16);
  const inner = size - pad * 2;
  const w = Math.round(Math.min(size * maxRatio, Math.max(size, inner * ratio + pad * 2)));
  return (
    <span
      className={clsx('grid shrink-0 place-items-center overflow-hidden rounded-[14px] bg-white shadow-[0_8px_24px_-12px_rgba(3,6,26,.5)] ring-1 ring-black/5 transition-[width] duration-300', className)}
      style={{ width: w, height: size, padding: pad }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={candidates[k]}
        alt={`Logo ${e.nom}`}
        className="max-h-full max-w-full object-contain"
        onLoad={(ev) => { const i = ev.currentTarget; if (i.naturalHeight) setRatio(i.naturalWidth / i.naturalHeight); }}
        onError={() => setK((x) => x + 1)}
      />
    </span>
  );
}
