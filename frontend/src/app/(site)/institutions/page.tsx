'use client';
import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { PageTop } from '@/components/site/PageTop';
import { OrgLogo } from '@/components/site/OrgLogo';
import { Empty, Skeleton } from '@/components/ui';
import { usePublicData } from '@/lib/public';
import { isOpen } from '@/lib/format';

export default function InstitutionsPage() {
  const { entreprises, all, loading, tenant } = usePublicData();
  const router = useRouter();
  // une seule institution : pas d'annuaire, on va directement à sa page
  useEffect(() => { if (tenant) router.replace(`/institutions/${tenant._id}`); }, [tenant, router]);
  const byOrg = useMemo(() => {
    const m: Record<string, { open: number; postes: number }> = {};
    for (const o of all) {
      const id = typeof o.entreprise === 'object' && o.entreprise ? o.entreprise._id : (o.entreprise as string) || '';
      m[id] ||= { open: 0, postes: 0 };
      if (isOpen(o)) { m[id].open++; m[id].postes += o.postes; }
    }
    return m;
  }, [all]);
  return (
    <>
      <PageTop image="/pages/institutions" position="70% 50%" title={<>Les institutions qui <span className="font-serif font-normal italic text-royal-200">recrutent ici.</span></>}>
        <p className="mt-5 max-w-xl text-mist">Ministères, banques, offices et agences. Chacune publie ses concours et son propre barème.</p>
      </PageTop>
      <section className="mx-auto max-w-[1320px] px-5 pb-28 pt-12 md:px-8">
        <div className="border-t border-line">
          {loading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="my-4 h-20" />)}
          {entreprises.map((e) => {
            const s = byOrg[e._id] || { open: 0, postes: 0 };
            return (
              <Link key={e._id} href={`/institutions/${e._id}`} className="group grid grid-cols-[auto_1fr_auto] items-center gap-5 border-b border-line px-2 py-6 hover:bg-white md:px-4">
                <OrgLogo e={e} size={64} />
                <div className="min-w-0">
                  <h2 className="truncate font-display text-xl font-semibold">{e.nom}</h2>
                  <p className="text-sm text-mute">{e.secteur}{e.adresse ? ` · ${e.adresse}` : ''}</p>
                </div>
                <div className="flex items-center gap-6">
                  <p className="hidden text-right text-sm sm:block"><span className="block font-display text-2xl font-semibold tnum text-ink-900">{s.open}</span><span className="text-mute">concours ouvert{s.open > 1 ? 's' : ''}</span></p>
                  <ArrowUpRight className="size-5 text-mute transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-royal-600" aria-hidden />
                </div>
              </Link>
            );
          })}
          {!loading && !entreprises.length && <Empty title="Aucune institution pour le moment" />}
        </div>
      </section>
    </>
  );
}
