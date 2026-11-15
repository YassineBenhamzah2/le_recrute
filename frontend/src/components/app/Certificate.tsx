'use client';
import { Printer } from 'lucide-react';
import { LogoMark } from '@/components/Logo';
import { OrgLogo } from '@/components/site/OrgLogo';
import { Button } from '@/components/ui';
import type { Entreprise } from '@/lib/types';

/**
 * Un document officiel imprimable (ou enregistrable en PDF depuis le navigateur) :
 * attestation de présence (TMS) ou certificat de réussite (LMS).
 */
export function Certificate({
  kind, name, body, org, date, reference, signataire,
}: {
  kind: string; name: string; body: React.ReactNode; org?: Pick<Entreprise, 'nom' | 'sigle' | 'logo' | 'couleurPrimaire'> | null;
  date: string; reference: string; signataire?: string;
}) {
  return (
    <div>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-mute">Imprimez ou choisissez « Enregistrer au format PDF » dans la fenêtre d’impression.</p>
        <Button onClick={() => window.print()}><Printer className="size-4" /> Imprimer / PDF</Button>
      </div>
      <article className="print-doc print-landscape relative mx-auto aspect-[297/210] w-full max-w-[1000px] overflow-hidden rounded-2xl bg-white text-ink-900 shadow-[0_30px_80px_-40px_rgba(3,6,26,.45)] ring-1 ring-line">
        <div aria-hidden className="absolute inset-3 rounded-xl border border-royal-200 md:inset-5" />
        <div aria-hidden className="absolute inset-x-0 top-0 h-2" style={{ background: `linear-gradient(90deg, ${org?.couleurPrimaire || '#2347e0'}, #2347e0 60%, #ffb020)` }} />
        <div className="relative flex h-full flex-col px-[7%] py-[5.5%]">
          <header className="flex items-center justify-between gap-6">
            {org ? <OrgLogo e={org} size={52} maxRatio={3} className="shadow-none ring-0" /> : <LogoMark size={44} />}
            <p className="text-right font-mono text-[0.7rem] text-mute">Réf. {reference}</p>
          </header>
          <div className="my-auto text-center">
            <p className="text-[clamp(0.7rem,1.2vw,0.85rem)] font-semibold uppercase tracking-[0.3em] text-royal-700">{kind}</p>
            <p className="mt-[3%] text-[clamp(0.8rem,1.4vw,1rem)] text-mute">Décerné(e) à</p>
            <p className="mt-2 font-serif text-[clamp(1.8rem,5vw,3.6rem)] italic leading-tight">{name}</p>
            <div className="mx-auto mt-[3%] max-w-[46ch] text-[clamp(0.8rem,1.4vw,1.02rem)] leading-relaxed text-ink-800">{body}</div>
          </div>
          <footer className="grid grid-cols-2 items-end gap-6 text-[clamp(0.65rem,1.1vw,0.85rem)]">
            <p><span className="block text-mute">Fait le</span><span className="font-semibold">{date}</span></p>
            <p className="text-right"><span className="block text-mute">{signataire || 'La direction des ressources humaines'}</span><span className="mt-[6%] inline-block w-40 border-t border-ink-900/30 pt-1 text-mute">Signature et cachet</span></p>
          </footer>
        </div>
      </article>
    </div>
  );
}
