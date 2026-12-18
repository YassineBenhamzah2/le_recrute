'use client';
import { use, useState } from 'react';
import { withRouteParams } from '@/lib/route-params';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { ArrowLeft, Award, CalendarPlus, Check, Clock, MapPin, Pencil, Printer, Trash2, UserPlus, X } from 'lucide-react';
import { PageHead } from '@/components/app/ConsoleShell';
import { Badge, Button, Drawer, Empty, ErrorNote, Field, Input, Select, Spinner, useToast } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import type { Formation, SessionFormation } from '@/lib/modules';
import { FormationForm, draftOf, type FormationDraft } from '../FormationForm';

const dt = (s: string) => new Date(s).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const hm = (s: string) => new Date(s).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const local = (d: Date) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };

function FormationDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const { data: f, loading, error, setData, reload } = useApi<Formation>(`/api/formations/${id}`, [id]);
  const [edit, setEdit] = useState<FormationDraft | null>(null);
  const [plan, setPlan] = useState<{ debut: string; fin: string; lieu: string; places: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);

  const run = async (p: Promise<Formation>, ok?: string) => {
    setErr(null);
    try { setData(await p); if (ok) toast({ tone: 'ok', text: ok }); return true; } catch (x) { setErr(x as ApiError); toast({ tone: 'bad', text: (x as ApiError).message }); return false; }
  };

  if (loading) return <Spinner />;
  if (error || !f) return <Empty title="Formation introuvable" action={<Button href="/console/formations">Retour aux formations</Button>}>Elle a peut-être été supprimée.</Empty>;

  const sessions = [...f.sessions].sort((a, b) => +new Date(a.debut) - +new Date(b.debut));

  const openPlan = () => {
    const d = new Date(Date.now() + 7 * 864e5); d.setHours(9, 0, 0, 0);
    const e = new Date(d); e.setHours(17, 0, 0, 0);
    setPlan({ debut: local(d), fin: local(e), lieu: '', places: '20' });
    setErr(null);
  };

  return (
    <>
      <Link href="/console/formations" className="mb-4 inline-flex items-center gap-1.5 text-sm text-mute hover:text-ink-900"><ArrowLeft className="size-4" /> Formations</Link>
      <PageHead
        title={f.titre}
        sub={[f.theme, f.modalite, `${f.dureeHeures} h`, f.formateur && `avec ${f.formateur}`].filter(Boolean).join(' · ')}
        actions={<>
          <Button onClick={openPlan}><CalendarPlus className="size-4" /> Planifier une session</Button>
          <Button variant="outline" onClick={() => { setEdit(draftOf(f)); setErr(null); }}><Pencil className="size-4" /> Modifier</Button>
        </>}
      />
      {f.description && <p className="-mt-4 mb-8 max-w-3xl whitespace-pre-line text-mute">{f.description}</p>}

      {!sessions.length ? (
        <Empty icon={CalendarPlus} title="Aucune session planifiée" action={<Button onClick={openPlan}>Planifier la première session</Button>}>Une session = une date, un lieu, un nombre de places.</Empty>
      ) : (
        <div className="space-y-6">
          {sessions.map((s) => <SessionCard key={s._id} f={f} s={s} run={run} />)}
        </div>
      )}

      <div className="mt-12 border-t border-line pt-6">
        <Button variant="ghost" className="text-bad" onClick={async () => {
          if (!confirm(`Supprimer « ${f.titre} » et toutes ses sessions ?`)) return;
          try { await api.del(`/api/formations/${f._id}`); toast({ tone: 'ok', text: 'Formation supprimée.' }); router.push('/console/formations'); } catch (x) { setErr(x as ApiError); }
        }}><Trash2 className="size-4" /> Supprimer la formation</Button>
      </div>

      <Drawer open={!!edit} onClose={() => setEdit(null)} title="Modifier la formation">
        {edit && (
          <div className="space-y-5 p-6">
            <FormationForm value={edit} onChange={setEdit} />
            <ErrorNote error={err} />
            <Button className="w-full" size="lg" loading={busy} disabled={busy} onClick={async () => {
              setBusy(true);
              if (await run(api.put<Formation>(`/api/formations/${f._id}`, { ...edit, dureeHeures: Number(edit.dureeHeures) || 1 }), 'Formation mise à jour.')) { setEdit(null); reload(); }
              setBusy(false);
            }}>Enregistrer</Button>
          </div>
        )}
      </Drawer>

      <Drawer open={!!plan} onClose={() => setPlan(null)} title="Planifier une session">
        {plan && (
          <div className="space-y-4 p-6">
            <Field label="Début" required htmlFor="s-deb"><Input id="s-deb" type="datetime-local" value={plan.debut} onChange={(e) => setPlan({ ...plan, debut: e.target.value })} /></Field>
            <Field label="Fin" htmlFor="s-fin"><Input id="s-fin" type="datetime-local" value={plan.fin} onChange={(e) => setPlan({ ...plan, fin: e.target.value })} /></Field>
            <Field label="Lieu" htmlFor="s-lieu"><Input id="s-lieu" value={plan.lieu} onChange={(e) => setPlan({ ...plan, lieu: e.target.value })} placeholder="Ex. Siège, Rabat — salle 3 / Lien Teams" /></Field>
            <Field label="Nombre de places" htmlFor="s-pl"><Input id="s-pl" inputMode="numeric" value={plan.places} onChange={(e) => setPlan({ ...plan, places: e.target.value.replace(/\D/g, '') })} /></Field>
            <ErrorNote error={err} />
            <Button className="w-full" size="lg" loading={busy} disabled={busy || !plan.debut} onClick={async () => {
              setBusy(true);
              const ok = await run(api.post<Formation>(`/api/formations/${f._id}/sessions`, {
                debut: new Date(plan.debut).toISOString(), fin: plan.fin ? new Date(plan.fin).toISOString() : undefined, lieu: plan.lieu, places: Number(plan.places) || 1,
              }), 'Session planifiée.');
              setBusy(false);
              if (ok) setPlan(null);
            }}>Planifier</Button>
          </div>
        )}
      </Drawer>
    </>
  );
}

function SessionCard({ f, s, run }: { f: Formation; s: SessionFormation; run: (p: Promise<Formation>, ok?: string) => Promise<boolean> }) {
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const base = `/api/formations/${f._id}/sessions/${s._id}`;
  const full = s.participants.length >= s.places;
  const presents = s.participants.filter((p) => p.present === true).length;
  const add = async () => {
    if (!nom.trim()) return;
    if (await run(api.post<Formation>(`${base}/participants`, { nom, email }))) { setNom(''); setEmail(''); }
  };
  return (
    <section id={`s-${s._id}`} className="scroll-mt-6 overflow-hidden rounded-3xl bg-white ring-1 ring-line">
      <header className="flex flex-col gap-4 border-b border-line p-5 md:flex-row md:items-center md:justify-between md:p-6">
        <div>
          <p className="font-display text-lg font-semibold first-letter:uppercase">{dt(s.debut)}</p>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-mute">
            {s.fin && <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" aria-hidden />jusqu’à {hm(s.fin)}</span>}
            {s.lieu && <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" aria-hidden />{s.lieu}</span>}
            <span className="tnum">{s.participants.length} / {s.places} inscrits{presents ? ` · ${presents} présent${presents > 1 ? 's' : ''}` : ''}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select aria-label="Statut de la session" className="h-10 min-h-0 w-auto py-0 text-sm" value={s.statut} onChange={(e) => run(api.put<Formation>(base, { statut: e.target.value }), 'Statut mis à jour.')}>
            <option>Planifiée</option><option>Terminée</option><option>Annulée</option>
          </Select>
          <Button size="sm" variant="outline" href={`/console/formations/${f._id}/presence/${s._id}`}><Printer className="size-3.5" /> Feuille de présence</Button>
          <button type="button" className="grid size-9 place-items-center rounded-full text-mute hover:bg-bad/10 hover:text-bad" aria-label="Supprimer la session"
            onClick={() => { if (confirm('Supprimer cette session et ses inscriptions ?')) run(api.del<Formation>(base), 'Session supprimée.'); }}><Trash2 className="size-4" /></button>
        </div>
      </header>

      {s.participants.length > 0 && (
        <ul className="divide-y divide-line">
          {s.participants.map((p) => (
            <li key={p._id} className="flex flex-wrap items-center gap-3 px-5 py-3 md:px-6">
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.nom}</span>{p.email && <span className="block truncate text-xs text-mute">{p.email}</span>}</span>
              <span className="inline-flex rounded-full bg-paper p-1 ring-1 ring-line" role="group" aria-label={`Présence de ${p.nom}`}>
                <button type="button" aria-pressed={p.present === true} onClick={() => run(api.put<Formation>(`${base}/participants/${p._id}`, { present: p.present === true ? null : true }))}
                  className={clsx('inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors', p.present === true ? 'bg-ok text-white' : 'text-mute hover:text-ink-900')}><Check className="size-3.5" aria-hidden /> Présent</button>
                <button type="button" aria-pressed={p.present === false} onClick={() => run(api.put<Formation>(`${base}/participants/${p._id}`, { present: p.present === false ? null : false }))}
                  className={clsx('inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors', p.present === false ? 'bg-bad text-white' : 'text-mute hover:text-ink-900')}><X className="size-3.5" aria-hidden /> Absent</button>
              </span>
              {p.present === true ? (
                <Button size="sm" variant="ghost" href={`/console/formations/${f._id}/attestation/${s._id}/${p._id}`}><Award className="size-3.5" /> Attestation</Button>
              ) : <span className="hidden w-[7.5rem] md:block" />}
              <button type="button" className="grid size-8 place-items-center rounded-full text-mute hover:bg-bad/10 hover:text-bad" aria-label={`Désinscrire ${p.nom}`}
                onClick={() => run(api.del<Formation>(`${base}/participants/${p._id}`))}><X className="size-4" /></button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={(e) => { e.preventDefault(); add(); }} className="flex flex-col gap-2 bg-paper/60 p-4 sm:flex-row md:px-6">
        <Input aria-label="Nom du participant" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom et prénom" disabled={full} />
        <Input aria-label="Email du participant" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (pour son espace)" disabled={full} />
        <Button type="submit" variant="dark" disabled={full || !nom.trim()} className="shrink-0"><UserPlus className="size-4" /> {full ? 'Complet' : 'Inscrire'}</Button>
      </form>
      {s.statut !== 'Planifiée' && <div className="px-6 pb-4"><Badge tone={s.statut === 'Terminée' ? 'ok' : 'bad'}>{s.statut}</Badge></div>}
    </section>
  );
}

export default withRouteParams(FormationDetail, '/console/formations/[id]');
