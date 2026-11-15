'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { Award, BookOpen, CalendarDays, CheckCircle2, Clock, MapPin } from 'lucide-react';
import { Badge, Empty, Skeleton } from '@/components/ui';
import { fileUrl } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { coursPourcentage, type Cours, type MaSession, type Progression } from '@/lib/modules';

export default function MesFormations() {
  const cours = useApi<Cours[]>('/api/cours');
  const progs = useApi<Progression[]>('/api/cours/mes-progressions');
  const sessions = useApi<MaSession[]>('/api/formations/mes-sessions');
  const byCours = useMemo(() => Object.fromEntries((progs.data || []).map((p) => [p.cours, p])), [progs.data]);
  const now = Date.now();
  const aVenir = (sessions.data || []).filter((s) => +new Date(s.session.debut) >= now - 864e5 && s.session.statut !== 'Annulée');
  const passees = (sessions.data || []).filter((s) => !aVenir.includes(s));

  return (
    <>
      <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-semibold leading-none">Mes formations</h1>
      <p className="mt-3 max-w-2xl text-mute">Les cours en ligne à suivre à votre rythme, et les sessions en salle auxquelles vous êtes inscrit.</p>

      {/* Cours en ligne */}
      <section className="mt-10" aria-labelledby="cours-titre">
        <h2 id="cours-titre" className="flex items-center gap-2 font-display text-xl font-semibold"><BookOpen className="size-5 text-royal-600" aria-hidden /> Cours en ligne</h2>
        {cours.loading ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-60 rounded-2xl" />)}</div>
        ) : !cours.data?.length ? (
          <Empty icon={BookOpen} title="Aucun cours disponible pour le moment">Les cours publiés par l’institution apparaîtront ici.</Empty>
        ) : (
          <ul className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {cours.data.map((c) => {
              const p = byCours[c._id];
              const pct = coursPourcentage(c, p);
              const done = !!p?.termineLe;
              const minutes = c.lecons.reduce((n, l) => n + (l.dureeMinutes || 0), 0);
              return (
                <li key={c._id} className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-line">
                  <Link href={`/espace/formations/${c._id}`} className="relative block aspect-[16/8] bg-ink-900">
                    {c.couverture ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={fileUrl(c.couverture)} alt="" className="size-full object-cover" />
                    ) : (
                      <span className="grid size-full place-items-center bg-[radial-gradient(80%_120%_at_100%_0%,#2347e0,#060b24_70%)] text-white/70"><BookOpen className="size-8" aria-hidden /></span>
                    )}
                    {done && <Badge tone="ok" className="absolute left-3 top-3"><CheckCircle2 className="size-3" /> Validé</Badge>}
                  </Link>
                  <div className="flex flex-1 flex-col p-5">
                    {c.theme && <p className="text-xs text-mute">{c.theme}</p>}
                    <h3 className="mt-1 font-display text-lg font-semibold leading-snug">{c.titre}</h3>
                    <p className="mt-1 text-sm text-mute">{c.lecons.length} leçon{c.lecons.length > 1 ? 's' : ''} · {minutes} min{c.quiz.questions.length ? ' · quiz final' : ''}</p>
                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-mute"><span>Progression</span><span className="tnum">{pct} %</span></div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-2"><div className={clsx('h-full rounded-full', done ? 'bg-ok' : 'bg-royal-500')} style={{ width: `${pct}%` }} /></div>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <Link href={`/espace/formations/${c._id}`} className="inline-flex h-10 items-center rounded-full bg-royal-600 px-4 text-sm font-semibold text-white hover:bg-royal-700">{done ? 'Revoir' : pct ? 'Continuer' : 'Commencer'}</Link>
                      {done && <Link href={`/espace/formations/${c._id}/certificat`} className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-royal-700 ring-1 ring-royal-200 hover:bg-royal-50"><Award className="size-4" aria-hidden /> Certificat</Link>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Sessions en salle */}
      <section className="mt-14" aria-labelledby="sessions-titre">
        <h2 id="sessions-titre" className="flex items-center gap-2 font-display text-xl font-semibold"><CalendarDays className="size-5 text-royal-600" aria-hidden /> Sessions en salle</h2>
        {sessions.loading ? <Skeleton className="mt-5 h-24 rounded-2xl" /> : !sessions.data?.length ? (
          <p className="mt-4 rounded-2xl bg-white p-5 text-sm text-mute ring-1 ring-line">Vous n’êtes inscrit à aucune session. Quand l’institution vous inscrit avec l’email de ce compte, la session apparaît ici.</p>
        ) : (
          <ul className="mt-5 divide-y divide-line overflow-hidden rounded-2xl bg-white ring-1 ring-line">
            {[...aVenir, ...passees].map((x) => {
              const d = new Date(x.session.debut);
              const past = !aVenir.includes(x);
              return (
                <li key={x.session._id} className={clsx('flex flex-wrap items-center gap-4 px-5 py-4', past && 'opacity-70')}>
                  <span className="w-16 rounded-xl bg-royal-50 py-2 text-center text-royal-800">
                    <span className="block text-xs font-medium capitalize">{d.toLocaleDateString('fr-FR', { month: 'short' })}</span>
                    <span className="block font-display text-2xl font-semibold leading-none tnum">{d.getDate()}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{x.formation.titre}</span>
                    <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-mute">
                      <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" aria-hidden />{d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · {x.formation.dureeHeures} h</span>
                      {x.session.lieu && <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" aria-hidden />{x.session.lieu}</span>}
                      {x.formation.formateur && <span>Avec {x.formation.formateur}</span>}
                    </span>
                  </span>
                  {x.participant.present === true ? <Badge tone="ok">Présence confirmée</Badge> : x.participant.present === false ? <Badge tone="bad">Absent</Badge> : past ? <Badge>Terminée</Badge> : <Badge tone="royal">Inscrit</Badge>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
