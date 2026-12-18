'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDownRight, ArrowRight, ArrowUpDown, ArrowUpRight, ClipboardCheck, Plus, Search } from 'lucide-react';
import { clsx } from 'clsx';
import { AreaChart, Capsules, Donut, Gauge, NightTabs, Spark } from '@/components/app/DashCharts';
import { Countdown, ErrorNote } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/hooks';
import { idOf, useScope } from '@/lib/console';
import { isOpen, urgency } from '@/lib/format';
import { phaseOf } from '@/lib/status';
import type { Candidature } from '@/lib/types';

/* ───────── Le cadre : une planche de nuit posée sur la page claire ───────── */
function Board({ children }: { children: React.ReactNode }) {
  return (
    <div className="dash-board dark-zone grain relative isolate overflow-hidden rounded-[32px] bg-ink-950 p-4 text-white shadow-[0_40px_80px_-40px_rgba(3,6,26,.7)] md:p-6">
      <div aria-hidden className="auth-aurora absolute inset-0 -z-10" />
      {children}
    </div>
  );
}
function Card({ title, aside, className, children, delay = 0 }: { title: string; aside?: React.ReactNode; className?: string; children: React.ReactNode; delay?: number }) {
  return (
    <section className={clsx('dash-card flex flex-col rounded-[24px] p-5', className)} style={{ animationDelay: `${delay}ms` }} aria-label={title}>
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[0.95rem] font-medium text-white">{title}</h2>
        {aside}
      </header>
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  );
}
const Shimmer = ({ className }: { className?: string }) => <div className={clsx('animate-pulse rounded-xl bg-white/[.07]', className)} />;
const pill = (tone: 'ok' | 'warn' | 'bad' | 'royal') =>
  ({ ok: 'bg-[#5ee0a6]/12 text-[#7fe9b9] ring-[#5ee0a6]/25', warn: 'bg-signal/12 text-[#ffc861] ring-signal/30', bad: 'bg-[#ff7a85]/12 text-[#ff9aa2] ring-[#ff7a85]/30', royal: 'bg-royal-400/15 text-royal-200 ring-royal-300/25' })[tone];

/* ───────── Contrôleur ───────── */
function ControllerHome() {
  const { user } = useAuth();
  const q1 = useApi<Candidature[]>('/api/candidatures/controlleurs/list');
  const q2 = useApi<Candidature[]>('/api/candidatures/controlleurs/list/2');
  const p1 = (q1.data || []).filter((c) => !c.isControl1).length;
  const p2 = (q2.data || []).filter((c) => !c.isControl2).length;
  const files: [string, string, number, string, number][] = [
    ['Premier contrôle', 'Conformité des pièces', p1, '/console/controle?file=1', (q1.data || []).length],
    ['Second contrôle', 'Éligibilité au concours', p2, '/console/controle?file=2', (q2.data || []).length],
  ];
  return (
    <Board>
      <div className="mb-6 px-1">
        <h1 className="font-display text-[clamp(1.8rem,3.4vw,2.6rem)] font-semibold leading-none">Bonjour {user?.prenom}.</h1>
        <p className="mt-3 text-sm text-mist">Votre file de contrôle. Chaque décision est signée de votre nom au dossier.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {files.map(([t, d, n, h, tot], i) => (
          <Link key={t} href={h} className="dash-card group rounded-[24px] p-7 transition hover:ring-royal-300/50" style={{ animationDelay: `${i * 90}ms` }}>
            <p className="text-sm text-mist">{d}</p>
            <p className="mt-1 font-display text-2xl font-semibold">{t}</p>
            <div className="mt-6 flex items-end justify-between gap-4">
              <p><span className="font-display text-6xl font-semibold tnum">{q1.loading ? '…' : n}</span><span className="mt-1 block text-sm text-mist">dossier{n > 1 ? 's' : ''} en attente</span></p>
              <div className="w-28"><Gauge value={tot ? (tot - n) / tot : null} label={`${t} : part traitée`} /></div>
            </div>
            <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-royal-200">Ouvrir la file <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
          </Link>
        ))}
      </div>
    </Board>
  );
}

type Range = '7' | '14' | '30' | '90';
type Filter = 'tous' | 'demandes' | 'relancer';
type SortKey = 'titre' | 'postes' | 'n' | 'ratio' | 'score' | 'conf' | 'close';

export default function ConsoleHome() {
  const { role, user } = useAuth();
  const { cands, myOffres } = useScope();
  const list = useMemo(() => cands.data || [], [cands.data]);
  const [range, setRange] = useState<Range>('14');
  const [filter, setFilter] = useState<Filter>('tous');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: 'n', dir: -1 });

  const funnel = useMemo(() => {
    const c1 = list.filter((c) => c.isControl1).length;
    const conf = list.filter((c) => c.conforme === 'CONFORME').length;
    const c2 = list.filter((c) => c.isControl2).length;
    const elig = list.filter((c) => phaseOf(c) === 'retenu').length;
    return { c1, conf, c2, elig, steps: [
      { l: 'Dossiers déposés', v: list.length, d: 'Score calculé au dépôt' },
      { l: 'Premier contrôle fait', v: c1, d: `${conf} conformes` },
      { l: 'Second contrôle fait', v: c2, d: 'Éligibilité statuée' },
      { l: 'Éligibles', v: elig, d: 'Prêts pour le classement' },
    ] };
  }, [list]);

  const dayCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of list) if (c.createdAt) { const k = new Date(c.createdAt).toDateString(); m.set(k, (m.get(k) || 0) + 1); }
    return m;
  }, [list]);
  const daysBack = (n: number, offset = 0) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - offset - n + 1 + i); return d; });

  const perDay = useMemo(() => daysBack(Number(range)).map((d) => ({
    k: `${d.getDate()}/${d.getMonth() + 1}`,
    hint: d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }),
    v: dayCount.get(d.toDateString()) || 0,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  })), [range, dayCount]);
  const trend = useMemo(() => {
    const n = Number(range);
    const cur = perDay.reduce((s, d) => s + d.v, 0);
    const prev = daysBack(n, n).reduce((s, d) => s + (dayCount.get(d.toDateString()) || 0), 0);
    return { cur, pct: prev ? Math.round(((cur - prev) / prev) * 100) : null };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perDay, dayCount, range]);

  const months = useMemo(() => Array.from({ length: 6 }, (_, i) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + i);
    return {
      k: d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''),
      hint: d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }),
      v: list.filter((c) => c.createdAt && new Date(c.createdAt).getMonth() === d.getMonth() && new Date(c.createdAt).getFullYear() === d.getFullYear()).length,
    };
  }), [list]);

  const scores = useMemo(() => {
    const b = Array.from({ length: 10 }, (_, i) => ({ k: `${i * 10}`, hint: `${i * 10} à ${i * 10 + 10} pts`, v: 0 }));
    for (const c of list) b[Math.min(9, Math.floor((c.scoreTotal || 0) / 10))].v++;
    return b;
  }, [list]);
  const avgScore = list.length ? list.reduce((s, c) => s + (c.scoreTotal || 0), 0) / list.length : null;

  const phases = useMemo(() => {
    const n = { controle1: 0, controle2: 0, retenu: 0, 'non-retenu': 0 } as Record<string, number>;
    for (const c of list) n[phaseOf(c)] = (n[phaseOf(c)] || 0) + 1;
    return [
      { k: 'Premier contrôle', v: n.controle1, c: '#6f83fb' },
      { k: 'Second contrôle', v: n.controle2, c: '#c3cdff' },
      { k: 'Éligibles', v: n.retenu, c: '#ffffff' },
      { k: 'Non retenus', v: n['non-retenu'], c: '#ff7a85' },
    ];
  }, [list]);

  const rows = useMemo(() => {
    const last7 = daysBack(7);
    const all = myOffres.filter((o) => isOpen(o)).map((o) => {
      const mine = list.filter((c) => idOf(c.offre) === o._id);
      const n = mine.length;
      const c1 = mine.filter((c) => c.isControl1).length;
      return {
        o, n,
        ratio: n / Math.max(1, o.postes),
        score: n ? mine.reduce((s, c) => s + (c.scoreTotal || 0), 0) / n : 0,
        conf: c1 ? mine.filter((c) => c.conforme === 'CONFORME').length / c1 : -1,
        close: o.dateLimite ? new Date(o.dateLimite).getTime() : Infinity,
        spark: last7.map((d) => mine.filter((c) => c.createdAt && new Date(c.createdAt).toDateString() === d.toDateString()).length),
      };
    });
    return all;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myOffres, list]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows
      .filter((r) => filter === 'tous' || (filter === 'demandes' ? r.ratio >= 1 : r.ratio < 1))
      .filter((r) => !s || `${r.o.titre} ${r.o.entrepriseSigle} ${r.o.ville}`.toLowerCase().includes(s))
      .sort((a, b) => {
        const k = sort.k;
        const va = k === 'titre' ? a.o.titre : k === 'postes' ? a.o.postes : a[k];
        const vb = k === 'titre' ? b.o.titre : k === 'postes' ? b.o.postes : b[k];
        return (typeof va === 'string' ? va.localeCompare(vb as string) : (va as number) - (vb as number)) * sort.dir;
      });
  }, [rows, filter, q, sort]);

  if (role === 'controleur') return <ControllerHome />;
  const loading = cands.loading;
  const confRate = funnel.c1 ? funnel.conf / funnel.c1 : null;
  const Th = ({ k, children, className }: { k: SortKey; children: React.ReactNode; className?: string }) => (
    <th scope="col" aria-sort={sort.k === k ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'} className={clsx('px-3 py-3 font-normal', className)}>
      <button type="button" onClick={() => setSort((s) => ({ k, dir: s.k === k ? (-s.dir as 1 | -1) : -1 }))} className={clsx('inline-flex items-center gap-1 hover:text-white', sort.k === k && 'text-white')}>
        {children} <ArrowUpDown className="size-3 opacity-60" aria-hidden />
      </button>
    </th>
  );

  return (
    <Board>
      {/* en-tête */}
      <div className="mb-5 flex flex-col gap-4 px-1 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="font-display text-[clamp(1.8rem,3.4vw,2.5rem)] font-semibold leading-none">Vue d’ensemble</h1>
          <p className="mt-2 text-sm text-mist">L’état de vos concours, en direct depuis la base{user?.prenom ? ` · bonjour ${user.prenom}` : ''}.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-white/[.06] px-4 ring-1 ring-white/10 focus-within:ring-royal-300/60 sm:w-72 sm:flex-none">
            <Search className="size-4 text-mist" aria-hidden />
            <span className="sr-only">Rechercher un concours</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un concours…" className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-mist/70 focus:outline-none" />
          </label>
          {role === 'admin' && (
            <Link href="/console/controle" className="inline-flex h-10 items-center gap-2 rounded-full bg-white/[.06] px-4 text-sm font-medium ring-1 ring-white/10 transition hover:bg-white/10"><ClipboardCheck className="size-4" /> Contrôle</Link>
          )}
          <Link href="/console/concours?nouveau=1" className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-ink-900 shadow-[0_8px_30px_-8px_rgba(156,171,255,.8)] transition hover:bg-royal-50"><Plus className="size-4" /> Publier un concours</Link>
        </div>
      </div>

      <ErrorNote error={cands.error} onRetry={cands.reload} />

      {/* l'entonnoir */}
      <section aria-label="Avancement des dossiers" className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {funnel.steps.map((f, i) => (
          <div key={f.l} className="dash-card rounded-[20px] px-5 py-4" style={{ animationDelay: `${i * 60}ms` }}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm text-mist">{f.l}</p>
              {i > 0 && list.length > 0 && <span className="text-xs font-semibold text-royal-200 tnum">{Math.round((f.v / list.length) * 100)}%</span>}
            </div>
            {loading ? <Shimmer className="mt-2 h-9 w-20" /> : <p className="mt-1 font-display text-[2.2rem] font-semibold leading-tight tnum">{f.v}</p>}
            <p className="text-xs text-mist/80">{f.d}</p>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[.08]">
              <div className="dash-fill h-full rounded-full bg-gradient-to-r from-royal-500 to-white" style={{ width: `${list.length ? (f.v / list.length) * 100 : 0}%`, animationDelay: `${300 + i * 90}ms` }} />
            </div>
          </div>
        ))}
      </section>

      {/* les graphiques */}
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-12">
        <Card
          title="Dépôts de dossiers" delay={120}
          className="lg:col-span-2 xl:col-span-6 xl:row-span-2"
          aside={<NightTabs label="Période" value={range} onChange={setRange} options={[{ value: '7', label: '7J' }, { value: '14', label: '14J' }, { value: '30', label: '30J' }, { value: '90', label: '90J' }]} />}
        >
          <div className="mb-4 flex items-end gap-3">
            <span className="font-display text-4xl font-semibold leading-none tnum">{loading ? '…' : trend.cur}</span>
            <span className="pb-1 text-sm text-mist">dossiers sur {range} jours</span>
            {trend.pct !== null && (
              <span className={clsx('mb-1 inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset', pill(trend.pct >= 0 ? 'ok' : 'bad'))}>
                {trend.pct >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{Math.abs(trend.pct)}%
              </span>
            )}
          </div>
          {loading ? <Shimmer className="h-[260px]" /> : <AreaChart data={perDay} replay={range} label={`Nombre de dossiers déposés par jour sur ${range} jours`} unit=" dossiers" />}
        </Card>

        <Card title="Taux de conformité" delay={180} className="xl:col-span-3">
          {loading ? <Shimmer className="h-36" /> : <Gauge value={confRate} label="Part des dossiers conformes au premier contrôle" caption={funnel.c1 ? `sur ${funnel.c1} dossiers contrôlés` : 'aucun dossier contrôlé'} />}
        </Card>

        <Card title="Dépôts par mois" delay={240} className="xl:col-span-3">
          {loading ? <Shimmer className="h-36" /> : <Capsules data={months} label="Dossiers déposés par mois, 6 derniers mois" unit=" dossiers" />}
        </Card>

        <Card
          title="Répartition des scores" delay={300} className="xl:col-span-3"
          aside={avgScore !== null && <span className="shrink-0 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-ink-900 tnum">moy. {avgScore.toFixed(1).replace('.', ',')}</span>}
        >
          {loading ? <Shimmer className="h-36" /> : <AreaChart data={scores} label="Nombre de dossiers par tranche de 10 points" unit=" dossiers" height={120} axis={false} />}
        </Card>

        <Card title="Où en sont les dossiers" delay={360} className="xl:col-span-3">
          {loading ? <Shimmer className="h-36" /> : <Donut data={phases} label="Répartition des dossiers par étape" total={list.length} />}
        </Card>
      </div>

      {/* les concours */}
      <section className="dash-card mt-4 rounded-[24px]" style={{ animationDelay: '420ms' }} aria-label="Concours ouverts">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-2">
          <div className="flex items-center gap-3">
            <h2 className="text-[0.95rem] font-medium">Concours ouverts</h2>
            <Link href="/console/concours" className="text-xs font-semibold text-royal-200 hover:underline">Gérer</Link>
          </div>
          <NightTabs label="Filtrer les concours" value={filter} onChange={setFilter} options={[{ value: 'tous', label: 'Tous' }, { value: 'demandes', label: 'Très demandés' }, { value: 'relancer', label: 'À relancer' }]} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="text-xs text-mist">
              <tr className="border-b border-white/[.07]">
                <Th k="titre" className="pl-5">Concours</Th>
                <Th k="postes">Postes</Th>
                <Th k="n">Dossiers</Th>
                <Th k="ratio">Par poste</Th>
                <Th k="score" className="hidden lg:table-cell">Score moy.</Th>
                <Th k="conf" className="hidden lg:table-cell">Conformité</Th>
                <Th k="close">Clôture</Th>
                <th scope="col" className="px-3 py-3 pr-5 font-normal">7 derniers jours</th>
              </tr>
            </thead>
            <tbody>
              {loading && Array.from({ length: 3 }, (_, i) => (
                <tr key={i}><td colSpan={8} className="px-5 py-3"><Shimmer className="h-8" /></td></tr>
              ))}
              {!loading && shown.map((r, i) => {
                const u = urgency(r.o);
                return (
                  <tr key={r.o._id} className="dash-row group relative border-b border-white/[.05] transition-colors last:border-0 hover:bg-white/[.04]" style={{ animationDelay: `${480 + i * 50}ms` }}>
                    <td className="max-w-[18rem] py-3.5 pl-5 pr-3">
                      <Link href={`/console/candidatures?offre=${r.o._id}`} className="block outline-none after:absolute after:inset-0 focus-visible:underline">
                        <span className="block truncate font-medium text-white">{r.o.titre}</span>
                        <span className="text-xs text-mist">{r.o.entrepriseSigle} · {r.o.ville}</span>
                      </Link>
                    </td>
                    <td className="px-3 tnum text-mist">{r.o.postes}</td>
                    <td className="px-3 font-display text-lg font-semibold tnum">{r.n}</td>
                    <td className="px-3">
                      <span className={clsx('inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset tnum', pill(r.ratio >= 1 ? 'ok' : r.n ? 'royal' : 'warn'))}>{r.ratio.toFixed(1).replace('.', ',')}</span>
                    </td>
                    <td className="hidden px-3 tnum text-mist lg:table-cell">{r.n ? r.score.toFixed(1).replace('.', ',') : '—'}</td>
                    <td className="hidden px-3 tnum text-mist lg:table-cell">{r.conf < 0 ? '—' : `${Math.round(r.conf * 100)}%`}</td>
                    <td className="px-3 whitespace-nowrap">
                      <span className={clsx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', pill(u === 'hot' ? 'bad' : u === 'soon' ? 'warn' : 'royal'))}>
                        <span className="size-1.5 rounded-full bg-current" aria-hidden /><Countdown to={r.o.dateLimite} compact />
                      </span>
                    </td>
                    <td className="px-3 pr-5"><Spark values={r.spark} label={`Dépôts des 7 derniers jours : ${r.spark.join(', ')}`} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!loading && !shown.length && (
            <p className="px-6 py-12 text-center text-sm text-mist">
              {rows.length ? 'Aucun concours ne correspond à ce filtre.' : 'Aucun concours ouvert. Publiez-en un pour recevoir des dossiers.'}
            </p>
          )}
        </div>
      </section>
    </Board>
  );
}
