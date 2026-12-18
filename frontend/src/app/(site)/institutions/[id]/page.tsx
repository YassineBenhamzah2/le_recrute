'use client';
import { use, useMemo, useState } from 'react';
import { withRouteParams } from '@/lib/route-params';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ExternalLink, MapPin, Search } from 'lucide-react';
import { SiteHeader } from '@/components/site/SiteHeader';
import { Still } from '@/components/site/Still';
import { OrgLogo } from '@/components/site/OrgLogo';
import { ConcoursRow } from '@/components/site/ConcoursRow';
import { Button, Countdown, Empty, Segmented, Skeleton } from '@/components/ui';
import { usePublicData } from '@/lib/public';
import { fmtNum, isOpen } from '@/lib/format';

const STEPS = [
  ['Dépôt en ligne', 'Le dossier est horodaté et reçoit un numéro unique. L’accusé de réception part tout de suite.'],
  ['Score au barème', 'Le score est calculé au dépôt, selon le barème publié avec le concours.'],
  ['Deux contrôles', 'La commission vérifie les pièces, puis l’éligibilité. Tout refus porte son motif.'],
  ['Classement', 'Les dossiers retenus sont classés au mérite. Personne ne contourne la file.'],
];

/**
 * L'espace recrutement d'une institution : sa page, à ses couleurs, avec ses seuls concours.
 */
function InstitutionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { entreprises, all, loading, tenant } = usePublicData();
  const [tab, setTab] = useState<'open' | 'closed'>('open');
  const e = entreprises.find((x) => x._id === id);
  const mine = useMemo(
    () => all.filter((o) => (typeof o.entreprise === 'object' && o.entreprise ? o.entreprise._id : o.entreprise) === id),
    [all, id]
  );
  const open = mine.filter((o) => isOpen(o)).sort((a, b) => (a.dateLimite ? +new Date(a.dateLimite) : Infinity) - (b.dateLimite ? +new Date(b.dateLimite) : Infinity));
  const closed = mine.filter((o) => !isOpen(o));
  const postes = open.reduce((n, o) => n + (o.postes || 0), 0);
  const next = open.find((o) => o.dateLimite);

  if (!loading && entreprises.length && !e) {
    return (
      <>
        <SiteHeader />
        <div className="pt-32">
          <Empty title="Institution introuvable" action={<Button href="/institutions">Voir toutes les institutions</Button>}>Le lien est peut-être ancien.</Empty>
        </div>
      </>
    );
  }

  const brand = e?.couleurPrimaire || '#2347e0';
  const list = tab === 'open' ? open : closed;

  return (
    <div style={{ ['--org' as string]: brand }}>
      <SiteHeader overDark />

      {/* En-tête à ses couleurs */}
      <section className="dark-zone grain relative flex min-h-[88svh] items-end overflow-hidden bg-ink-950 pb-14 pt-36 text-white md:pb-20" aria-labelledby="org-titre">
        <Still src="/pages/institutions" position="70% 50%" priority />
        <div aria-hidden className="absolute inset-0 opacity-70 mix-blend-color" style={{ background: brand }} />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,6,26,.94)_0%,rgba(3,6,26,.66)_42%,rgba(3,6,26,.15)_75%)]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-ink-950 via-ink-950/60 to-transparent" />
        <div aria-hidden className="absolute -left-40 top-1/3 size-[42rem] rounded-full opacity-40 blur-[120px]" style={{ background: brand }} />

        <div className="relative mx-auto w-full max-w-[1320px] px-5 md:px-8">
          {!tenant && (
            <Link href="/institutions" className="inline-flex items-center gap-1.5 text-sm text-mist transition-colors hover:text-white">
              <ArrowLeft className="size-4" aria-hidden /> Toutes les institutions
            </Link>
          )}

          {e ? (
            <div className="word-in mt-8 block" style={{ animationDelay: '.15s' }}>
              <OrgLogo e={e} size={88} className="rounded-[20px]" />
            </div>
          ) : (
            <Skeleton className="mt-8 size-24 rounded-[22px]" />
          )}

          <p className="word-in mt-8 text-royal-200" style={{ animationDelay: '.3s' }}>Espace recrutement · {e?.secteur || '…'}</p>
          <h1 id="org-titre" className="mt-3 max-w-4xl font-display text-[clamp(2.6rem,6.4vw,5.6rem)] font-semibold leading-[0.95]">
            <span className="word-in inline-block" style={{ animationDelay: '.4s' }}>{e?.nom || 'Chargement…'}</span>
          </h1>
          {e?.description && (
            <p className="word-in mt-6 max-w-2xl text-[1.08rem] leading-relaxed text-white/85" style={{ animationDelay: '.6s' }}>{e.description}</p>
          )}

          <div className="word-in mt-10 flex flex-wrap items-end gap-x-12 gap-y-6" style={{ animationDelay: '.75s' }}>
            <p>
              <span className="block font-display text-5xl font-semibold tnum">{loading ? '–' : open.length}</span>
              <span className="text-sm text-mist">concours ouvert{open.length > 1 ? 's' : ''}</span>
            </p>
            <p>
              <span className="block font-display text-5xl font-semibold tnum">{loading ? '–' : fmtNum(postes)}</span>
              <span className="text-sm text-mist">poste{postes > 1 ? 's' : ''} à pourvoir</span>
            </p>
            {next && (
              <Link href={`/concours/${next._id}`} className="group rounded-2xl bg-white/[.07] px-5 py-3 ring-1 ring-white/12 backdrop-blur-md transition hover:bg-white/12">
                <span className="block text-xs text-mist">Prochaine clôture · {next.titre}</span>
                <Countdown to={next.dateLimite} compact className="font-display text-2xl font-semibold text-signal" />
              </Link>
            )}
          </div>

          <div className="word-in mt-10 flex flex-wrap gap-3" style={{ animationDelay: '.9s' }}>
            <Button href="#concours-org" variant="light" size="lg">Voir ses concours <ArrowRight className="size-4" /></Button>
            {e?.siteWeb && (
              <a href={e.siteWeb} target="_blank" rel="noreferrer" className="inline-flex h-14 items-center gap-2 rounded-full px-7 text-[1.02rem] font-semibold text-white ring-1 ring-white/20 transition-colors hover:bg-white/10">
                Site officiel <ExternalLink className="size-4" aria-hidden />
              </a>
            )}
          </div>
          {e?.adresse && (
            <p className="mt-8 inline-flex items-center gap-2 text-sm text-mist"><MapPin className="size-4" aria-hidden /> {e.adresse}</p>
          )}
        </div>
      </section>

      {/* Ses concours */}
      <section id="concours-org" className="mx-auto max-w-[1320px] scroll-mt-24 px-5 pb-24 pt-16 md:px-8 md:pt-24" aria-labelledby="concours-org-titre">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 id="concours-org-titre" className="max-w-2xl font-display text-[clamp(2rem,4.4vw,3.4rem)] font-semibold leading-[1]">
            Les concours de {e?.sigle || 'l’institution'}
          </h2>
          <Segmented value={tab} onChange={setTab} options={[{ value: 'open', label: 'Ouverts', count: open.length }, { value: 'closed', label: 'Clôturés', count: closed.length }]} />
        </div>
        <div className="mt-10 border-t border-line">
          {loading
            ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="my-4 h-16" />)
            : list.map((o) => <ConcoursRow key={o._id} o={o} />)}
          {!loading && !list.length && (
            <Empty icon={Search} title={tab === 'open' ? 'Aucun concours ouvert pour le moment' : 'Aucun concours clôturé'}>
              {tab === 'open' ? 'Créez votre compte : vos informations seront prêtes le jour de l’ouverture.' : 'L’historique apparaîtra ici.'}
            </Empty>
          )}
        </div>
      </section>

      {/* Comment elle recrute */}
      <section className="border-t border-line bg-white py-20 md:py-28" aria-labelledby="process-org">
        <div className="mx-auto max-w-[1320px] px-5 md:px-8">
          <h2 id="process-org" className="max-w-3xl font-display text-[clamp(2rem,4.4vw,3.4rem)] font-semibold leading-[1]">
            Comment {e?.sigle || 'elle'} recrute{tenant ? '.' : ' sur Recruteo.'}
          </h2>
          <ol className="mt-14 grid gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="relative pt-6">
                <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] rounded-full" style={{ background: i === 0 ? brand : 'var(--color-line)' }} />
                <h3 className="font-display text-xl font-semibold">{t}</h3>
                <p className="mt-2 text-mute">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Appel */}
      <section className="dark-zone grain relative overflow-hidden text-white" style={{ background: `linear-gradient(120deg, #03061a 0%, color-mix(in oklab, ${brand} 70%, #03061a) 100%)` }}>
        <div className="relative mx-auto flex max-w-[1320px] flex-col gap-8 px-5 py-20 md:flex-row md:items-center md:justify-between md:px-8 md:py-24">
          <p className="max-w-2xl font-display text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1]">
            {tenant ? `Un seul compte pour tous les concours de ${e?.sigle || 'l’institution'}.` : `Un seul compte pour postuler chez ${e?.sigle || 'cette institution'}, et partout ailleurs.`}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button href="/inscription" variant="light" size="lg">Créer mon compte</Button>
            <Button href="/simulateur" variant="ghost" size="lg" className="text-white ring-1 ring-white/25 hover:bg-white/10">Calculer mon score</Button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default withRouteParams(InstitutionPage, '/institutions/[id]');
