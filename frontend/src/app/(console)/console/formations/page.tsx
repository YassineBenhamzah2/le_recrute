'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { CalendarDays, Clock, LayoutGrid, MapPin, Plus, Users } from 'lucide-react';
import { PageHead } from '@/components/app/ConsoleShell';
import { Button, Drawer, Empty, ErrorNote, Segmented, Skeleton, useToast } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import type { Formation } from '@/lib/modules';
import { FormationForm, blankFormation, type FormationDraft } from './FormationForm';

const mois = (d: Date) => d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
const jour = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
const heure = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

export default function FormationsPage() {
  const toast = useToast();
  const list = useApi<Formation[]>('/api/formations');
  const [view, setView] = useState<'cal' | 'cat'>('cal');
  const [draft, setDraft] = useState<FormationDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);

  // Calendrier : toutes les sessions à venir (et du jour), groupées par mois
  const agenda = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const rows = (list.data || []).flatMap((f) => f.sessions.map((s) => ({ f, s, d: new Date(s.debut) })))
      .filter((x) => x.d >= today && x.s.statut !== 'Annulée')
      .sort((a, b) => +a.d - +b.d);
    const groups: { label: string; rows: typeof rows }[] = [];
    for (const r of rows) {
      const label = mois(r.d);
      const g = groups.find((x) => x.label === label);
      if (g) g.rows.push(r); else groups.push({ label, rows: [r] });
    }
    return groups;
  }, [list.data]);

  const create = async () => {
    if (!draft) return;
    if (!draft.titre.trim()) { setErr(new ApiError('Donnez un titre à la formation.', 400)); return; }
    setBusy(true); setErr(null);
    try {
      const f = await api.post<Formation>('/api/formations', { ...draft, dureeHeures: Number(draft.dureeHeures) || 1 });
      toast({ tone: 'ok', text: 'Formation créée. Planifiez maintenant une session.' });
      window.location.href = `/console/formations/${f._id}`;
    } catch (x) { setErr(x as ApiError); setBusy(false); }
  };

  const total = (list.data || []).reduce((n, f) => n + f.sessions.length, 0);

  return (
    <>
      <PageHead
        title="Formations"
        sub="Planifiez des sessions en salle ou à distance, inscrivez les participants, notez la présence et délivrez l’attestation."
        actions={<Button onClick={() => { setDraft(blankFormation()); setErr(null); }}><Plus className="size-4" /> Nouvelle formation</Button>}
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Segmented value={view} onChange={setView} options={[{ value: 'cal', label: 'Calendrier' }, { value: 'cat', label: 'Catalogue', count: list.data?.length }]} />
        <p className="text-sm text-mute tnum">{list.data ? `${list.data.length} formation${list.data.length > 1 ? 's' : ''} · ${total} session${total > 1 ? 's' : ''}` : ''}</p>
      </div>

      <ErrorNote error={list.error} onRetry={list.reload} />
      {list.loading && <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>}

      {!list.loading && !list.data?.length && (
        <Empty icon={CalendarDays} title="Aucune formation pour le moment" action={<Button onClick={() => setDraft(blankFormation())}>Créer la première</Button>}>
          Une formation regroupe ses sessions : chaque session a sa date, son lieu et ses participants.
        </Empty>
      )}

      {!!list.data?.length && view === 'cal' && (
        agenda.length ? (
          <div className="space-y-10">
            {agenda.map((g) => (
              <section key={g.label}>
                <h2 className="mb-3 font-display text-lg font-semibold capitalize">{g.label}</h2>
                <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-white ring-1 ring-line">
                  {g.rows.map(({ f, s, d }) => {
                    const n = s.participants.length;
                    return (
                      <li key={s._id}>
                        <Link href={`/console/formations/${f._id}#s-${s._id}`} className="grid grid-cols-[4.5rem_1fr] items-center gap-4 px-4 py-4 transition-colors hover:bg-paper/60 md:grid-cols-[4.5rem_1fr_12rem] md:px-6">
                          <span className="rounded-xl bg-royal-50 py-2 text-center text-royal-800">
                            <span className="block text-xs font-medium capitalize">{jour(d).split(' ')[0]}</span>
                            <span className="block font-display text-2xl font-semibold leading-none tnum">{d.getDate()}</span>
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{f.titre}</span>
                            <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-mute">
                              <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" aria-hidden />{heure(d)}{s.fin ? ` – ${heure(new Date(s.fin))}` : ''}</span>
                              {s.lieu && <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" aria-hidden />{s.lieu}</span>}
                              {f.formateur && <span>Avec {f.formateur}</span>}
                            </span>
                          </span>
                          <span className="col-span-2 md:col-span-1">
                            <span className="flex items-center justify-between text-sm"><span className="inline-flex items-center gap-1.5 text-mute"><Users className="size-3.5" aria-hidden />Inscrits</span><span className="font-semibold tnum">{n} / {s.places}</span></span>
                            <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-paper-2"><span className={clsx('block h-full rounded-full', n >= s.places ? 'bg-signal' : 'bg-royal-500')} style={{ width: `${Math.min(100, (n / s.places) * 100)}%` }} /></span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <Empty icon={CalendarDays} title="Aucune session à venir" action={<Button variant="outline" onClick={() => setView('cat')}>Ouvrir le catalogue</Button>}>Ouvrez une formation pour planifier sa prochaine session.</Empty>
        )
      )}

      {!!list.data?.length && view === 'cat' && (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {list.data.map((f) => {
            const next = f.sessions.map((s) => new Date(s.debut)).filter((d) => d >= new Date()).sort((a, b) => +a - +b)[0];
            const inscrits = f.sessions.reduce((n, s) => n + s.participants.length, 0);
            return (
              <li key={f._id}>
                <Link href={`/console/formations/${f._id}`} className="flex h-full flex-col rounded-2xl bg-white p-5 ring-1 ring-line transition-shadow hover:shadow-[0_12px_30px_-18px_rgba(3,6,26,.35)]">
                  <span className="flex items-center gap-2 text-xs text-mute"><LayoutGrid className="size-3.5" aria-hidden />{f.theme || 'Formation'} · {f.modalite}</span>
                  <span className="mt-2 font-display text-lg font-semibold leading-snug">{f.titre}</span>
                  {f.formateur && <span className="mt-1 text-sm text-mute">Avec {f.formateur}</span>}
                  <span className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-5 text-sm">
                    <span className="tnum"><strong>{f.dureeHeures}</strong> h</span>
                    <span className="tnum"><strong>{f.sessions.length}</strong> session{f.sessions.length > 1 ? 's' : ''}</span>
                    <span className="tnum"><strong>{inscrits}</strong> inscrit{inscrits > 1 ? 's' : ''}</span>
                    {next && <span className="text-royal-700">Prochaine : {next.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <Drawer open={!!draft} onClose={() => setDraft(null)} title="Nouvelle formation">
        {draft && (
          <div className="space-y-5 p-6">
            <FormationForm value={draft} onChange={setDraft} />
            <ErrorNote error={err} />
            <Button className="w-full" size="lg" onClick={create} loading={busy} disabled={busy}>{busy ? 'Création…' : 'Créer la formation'}</Button>
          </div>
        )}
      </Drawer>
    </>
  );
}
