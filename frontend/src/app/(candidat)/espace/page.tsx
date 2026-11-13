'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { ArrowRight, Check, CircleDashed, FileText, UserRound, X } from 'lucide-react';
import { Badge, Button, Countdown, Empty, ErrorNote, Skeleton } from '@/components/ui';
import { OrgMark } from '@/components/site/ConcoursRow';
import { useApi } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { fmtDate, urgency } from '@/lib/format';
import { usePublicData } from '@/lib/public';
import { PHASE_LABEL, PHASE_TONE, PROFILE_FIELDS, phaseOf, steps } from '@/lib/status';
import type { Candidature, Offre, User } from '@/lib/types';


export default function EspacePage() {
  const { user } = useAuth();
  const profile = useApi<User>('/api/users/profile');
  const mine = useApi<Candidature[]>('/api/candidatures/mescandidatures');
  const { open } = usePublicData();
  const p = profile.data || user;
  const missing = PROFILE_FIELDS.filter(([k]) => !p?.[k]);
  const pct = Math.round(((PROFILE_FIELDS.length - missing.length) / PROFILE_FIELDS.length) * 100);
  const appliedIds = useMemo(() => new Set((mine.data || []).map((c) => (typeof c.offre === 'object' && c.offre ? c.offre._id : c.offre))), [mine.data]);
  const suggestions = open.filter((o) => !appliedIds.has(o._id)).slice(0, 3);

  return (
    <div className="space-y-14">
      <section className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-[clamp(2.2rem,4.5vw,3.4rem)] font-semibold leading-none">Bonjour {user?.prenom}.</h1>
          <p className="mt-3 text-mute">
            {mine.data?.length ? `${mine.data.length} dossier${mine.data.length > 1 ? 's' : ''} déposé${mine.data.length > 1 ? 's' : ''}. Leur avancement se met à jour à chaque décision de la commission.` : 'Aucun dossier déposé pour l’instant. Les concours ci-dessous sont ouverts.'}
          </p>
        </div>
        <Button href="/concours">Trouver un concours <ArrowRight className="size-4" /></Button>
      </section>

      {missing.length > 0 && (
        <section className="grid gap-6 rounded-[28px] bg-ink-900 p-6 text-white md:grid-cols-[auto_1fr_auto] md:items-center md:p-8">
          <div className="relative grid size-20 place-items-center rounded-full" style={{ background: `conic-gradient(#ffb020 ${pct * 3.6}deg, rgba(255,255,255,.12) 0)` }}>
            <span className="grid size-16 place-items-center rounded-full bg-ink-900 font-display text-xl font-semibold tnum">{pct}%</span>
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold">Complétez votre profil avant le premier dépôt</h2>
            <p className="mt-1 text-sm text-mist">Le serveur refusera le dépôt tant que ces champs manquent : {missing.map(([, l]) => l.toLowerCase()).join(', ')}.</p>
          </div>
          <Button href="/espace/profil" variant="light"><UserRound className="size-4" /> Compléter mon profil</Button>
        </section>
      )}

      <section aria-labelledby="dossiers">
        <h2 id="dossiers" className="font-display text-2xl font-semibold">Mes dossiers</h2>
        <ErrorNote error={mine.error} onRetry={mine.reload} />
        <div className="mt-5 space-y-4">
          {mine.loading && <Skeleton className="h-40" />}
          {!mine.loading && !mine.data?.length && (
            <div className="rounded-[28px] bg-white ring-1 ring-line">
              <Empty icon={FileText} title="Votre premier dossier vous attend" action={<Button href="/concours">Voir les concours ouverts</Button>}>
                Choisissez un concours, vérifiez le barème, puis déposez en quatre étapes.
              </Empty>
            </div>
          )}
          {mine.data?.map((c) => {
            const o = typeof c.offre === 'object' ? (c.offre as Offre) : null;
            const ph = phaseOf(c);
            return (
              <Link key={c._id} href={`/espace/candidatures/${c._id}`} className="group block rounded-[28px] bg-white p-6 ring-1 ring-line transition-shadow duration-300 hover:shadow-[0_24px_50px_-30px_rgba(6,11,36,.35)] md:p-7">
                <div className="flex flex-wrap items-start gap-4">
                  <OrgMark sigle={o?.entrepriseSigle || 'REC'} color={o?.entrepriseCouleur} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-mute">{o?.entrepriseNom}</p>
                    <h3 className="font-display text-xl font-semibold">{c.poste || o?.titre}</h3>
                    <p className="mt-1 font-mono text-sm text-mute">{c.numeroDossier} · déposé le {fmtDate(c.createdAt)}</p>
                  </div>
                  <Badge tone={PHASE_TONE[ph]} dot>{PHASE_LABEL[ph]}</Badge>
                </div>
                <ol className="mt-7 grid grid-cols-5 gap-2" aria-label="Avancement du dossier">
                  {steps(c).map((s) => (
                    <li key={s.k} className="min-w-0">
                      <span className={clsx('block h-1.5 rounded-full', s.bad ? 'bg-bad' : s.done ? 'bg-royal-600' : 'bg-paper-2')} />
                      <span className="mt-2 flex items-center gap-1 text-xs font-medium">
                        {s.bad ? <X className="size-3 text-bad" aria-hidden /> : s.done ? <Check className="size-3 text-royal-600" aria-hidden /> : <CircleDashed className="size-3 text-mute" aria-hidden />}
                        <span className="truncate">{s.l}</span>
                      </span>
                      <span className="hidden truncate text-xs text-mute sm:block">{s.d}</span>
                    </li>
                  ))}
                </ol>
              </Link>
            );
          })}
        </div>
      </section>

      {suggestions.length > 0 && (
        <section aria-labelledby="ouverts">
          <h2 id="ouverts" className="font-display text-2xl font-semibold">Encore ouverts pour vous</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {suggestions.map((o) => {
              const u = urgency(o);
              return (
                <Link key={o._id} href={`/concours/${o._id}`} className="flex flex-col rounded-[24px] bg-white p-5 ring-1 ring-line transition hover:ring-royal-300">
                  <div className="flex items-center gap-3"><OrgMark sigle={o.entrepriseSigle} color={o.entrepriseCouleur} size={36} /><span className="truncate text-sm text-mute">{o.entrepriseNom}</span></div>
                  <h3 className="mt-4 font-display text-lg font-semibold leading-snug">{o.titre}</h3>
                  <p className={clsx('mt-auto pt-5 text-sm font-semibold', u === 'hot' ? 'text-[#8a5600]' : 'text-mute')}>Ferme dans <Countdown to={o.dateLimite} compact /></p>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
