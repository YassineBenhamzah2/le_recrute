'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardCheck } from 'lucide-react';
import { PageHead } from '@/components/app/ConsoleShell';
import { Bars } from '@/components/app/Charts';
import { Badge, Button, Countdown, ErrorNote, Skeleton } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/hooks';
import { idOf, useScope } from '@/lib/console';
import { isOpen } from '@/lib/format';
import { phaseOf } from '@/lib/status';
import type { Candidature } from '@/lib/types';

function ControllerHome() {
  const { user } = useAuth();
  const q1 = useApi<Candidature[]>('/api/candidatures/controlleurs/list');
  const q2 = useApi<Candidature[]>('/api/candidatures/controlleurs/list/2');
  const p1 = (q1.data || []).filter((c) => !c.isControl1).length;
  const p2 = (q2.data || []).filter((c) => !c.isControl2).length;
  return (
    <>
      <PageHead title={`Bonjour ${user?.prenom}.`} sub="Votre file de contrôle. Chaque décision est signée de votre nom au dossier." />
      <div className="grid gap-4 md:grid-cols-2">
        {[['Premier contrôle', 'Conformité des pièces', p1, '/console/controle?file=1'], ['Second contrôle', 'Éligibilité au concours', p2, '/console/controle?file=2']].map(([t, d, n, h]) => (
          <Link key={t as string} href={h as string} className="group rounded-[24px] bg-white p-7 ring-1 ring-line transition hover:ring-royal-300">
            <p className="text-sm text-mute">{d}</p>
            <p className="mt-1 font-display text-2xl font-semibold">{t}</p>
            <p className="mt-6 font-display text-5xl font-semibold tnum">{q1.loading ? '…' : n}</p>
            <p className="mt-1 text-sm text-mute">dossier{Number(n) > 1 ? 's' : ''} en attente</p>
            <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-royal-700">Ouvrir la file <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
          </Link>
        ))}
      </div>
    </>
  );
}

export default function ConsoleHome() {
  const { role } = useAuth();
  const { cands, myOffres } = useScope();
  const list = useMemo(() => cands.data || [], [cands.data]);

  const funnel = useMemo(() => {
    const c1 = list.filter((c) => c.isControl1).length;
    const conf = list.filter((c) => c.conforme === 'CONFORME').length;
    const c2 = list.filter((c) => c.isControl2).length;
    const elig = list.filter((c) => phaseOf(c) === 'retenu').length;
    return [
      { l: 'Dossiers déposés', v: list.length, d: 'Score calculé au dépôt' },
      { l: 'Premier contrôle fait', v: c1, d: `${conf} conformes` },
      { l: 'Second contrôle fait', v: c2, d: 'Éligibilité statuée' },
      { l: 'Éligibles', v: elig, d: 'Prêts pour le classement' },
    ];
  }, [list]);

  const perDay = useMemo(() => {
    const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 13 + i); return d; });
    return days.map((d) => ({
      k: `${d.getDate()}/${d.getMonth() + 1}`,
      hint: d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }),
      v: list.filter((c) => c.createdAt && new Date(c.createdAt).toDateString() === d.toDateString()).length,
    }));
  }, [list]);

  const scores = useMemo(() => {
    const b = Array.from({ length: 10 }, (_, i) => ({ k: `${i * 10}`, hint: `${i * 10} à ${i * 10 + 10} pts`, v: 0 }));
    for (const c of list) b[Math.min(9, Math.floor((c.scoreTotal || 0) / 10))].v++;
    return b;
  }, [list]);

  const byOffre = useMemo(() => myOffres.filter((o) => isOpen(o)).map((o) => ({ o, n: list.filter((c) => idOf(c.offre) === o._id).length })).sort((a, b) => b.n - a.n), [myOffres, list]);

  if (role === 'controleur') return <ControllerHome />;
  return (
    <>
      <PageHead title="Vue d’ensemble" sub="L’état de vos concours, en direct depuis la base." actions={<><Button href="/console/concours?nouveau=1">Publier un concours</Button>{role === 'admin' && <Button variant="outline" href="/console/controle"><ClipboardCheck className="size-4" /> Contrôle</Button>}</>} />
      <ErrorNote error={cands.error} onRetry={cands.reload} />

      <section aria-label="Avancement des dossiers" className="grid overflow-hidden rounded-[24px] bg-white ring-1 ring-line sm:grid-cols-2 xl:grid-cols-4">
        {funnel.map((f, i) => (
          <div key={f.l} className="relative border-line p-6 [&:not(:last-child)]:border-b sm:[&:nth-child(odd)]:border-r xl:border-b-0 xl:[&:not(:last-child)]:border-r">
            <p className="text-sm text-mute">{f.l}</p>
            {cands.loading ? <Skeleton className="mt-3 h-10 w-24" /> : <p className="mt-2 font-display text-4xl font-semibold tnum">{f.v}</p>}
            <p className="mt-1 text-sm text-mute">{f.d}</p>
            {i > 0 && list.length > 0 && <div className="mt-4 h-1 rounded-full bg-paper-2"><div className="h-full rounded-full bg-royal-600" style={{ width: `${(f.v / list.length) * 100}%` }} /></div>}
          </div>
        ))}
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="rounded-[24px] bg-white p-6 ring-1 ring-line">
          <h2 className="font-display text-lg font-semibold">Dépôts par jour</h2>
          <p className="mb-6 text-sm text-mute">14 derniers jours</p>
          <Bars data={perDay} label="Nombre de dossiers déposés par jour sur 14 jours" />
        </section>
        <section className="rounded-[24px] bg-white p-6 ring-1 ring-line">
          <h2 className="font-display text-lg font-semibold">Répartition des scores</h2>
          <p className="mb-6 text-sm text-mute">Tous concours, par tranche de 10 points</p>
          <Bars data={scores} label="Nombre de dossiers par tranche de score" unit=" dossiers" />
        </section>
      </div>

      <section className="mt-6 rounded-[24px] bg-white ring-1 ring-line">
        <div className="flex items-center justify-between p-6 pb-2"><h2 className="font-display text-lg font-semibold">Concours ouverts</h2><Link href="/console/concours" className="text-sm font-semibold text-royal-700 hover:underline">Gérer</Link></div>
        <div className="divide-y divide-line">
          {byOffre.map(({ o, n }) => (
            <Link key={o._id} href={`/console/candidatures?offre=${o._id}`} className="grid grid-cols-[1fr_auto] items-center gap-4 px-6 py-4 hover:bg-paper md:grid-cols-[1fr_10rem_8rem_auto]">
              <span className="min-w-0"><span className="block truncate font-medium">{o.titre}</span><span className="text-sm text-mute">{o.entrepriseSigle} · {o.postes} postes</span></span>
              <span className="hidden text-sm text-mute md:block">Clôture <Countdown to={o.dateLimite} compact /></span>
              <span className="hidden text-right md:block"><span className="font-display text-xl font-semibold tnum">{n}</span> <span className="text-sm text-mute">dossiers</span></span>
              <Badge tone={n / Math.max(1, o.postes) >= 1 ? 'ok' : 'royal'}>{(n / Math.max(1, o.postes)).toFixed(1).replace('.', ',')} / poste</Badge>
            </Link>
          ))}
          {!byOffre.length && !cands.loading && <p className="px-6 py-10 text-center text-sm text-mute">Aucun concours ouvert. Publiez-en un pour recevoir des dossiers.</p>}
        </div>
      </section>
    </>
  );
}
