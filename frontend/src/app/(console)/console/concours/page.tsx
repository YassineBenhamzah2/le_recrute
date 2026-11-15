'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { ExternalLink, Megaphone, Pencil, Plus, Trash2 } from 'lucide-react';
import { PageHead } from '@/components/app/ConsoleShell';
import { Badge, Button, Countdown, Drawer, Empty, ErrorNote, Field, FileDrop, Input, Select, Skeleton, Textarea, useToast } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { idOf, useScope } from '@/lib/console';
import { useApi } from '@/lib/hooks';
import { fmtDate, isOpen } from '@/lib/format';
import { DEFAULT_RULES } from '@/lib/scoring';
import { SECTEURS, type Entreprise, type Offre, type ScoringRules } from '@/lib/types';

type Form = {
  titre: string; entreprise: string; specialite: string; secteur: string; ville: string; niveau: string; postes: string; statut: Offre['statut'];
  description: string; profilRecherche: string; dateLimite: string; pdfUrl: string; scoringRules: ScoringRules;
};
const toLocal = (d?: string | null) => { if (!d) return ''; const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };

export default function ConcoursAdmin() {
  const { role } = useAuth();
  const toast = useToast();
  const { cands, myOffres, offres, entId } = useScope();
  const ents = useApi<Entreprise[]>('/api/entreprises');
  const [edit, setEdit] = useState<Form | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});

  const blank = (): Form => ({ titre: '', entreprise: entId || '', specialite: '', secteur: '', ville: 'Réseau National', niveau: 'Bac +2 / Bac +3', postes: '1', statut: 'En cours', description: '', profilRecherche: '', dateLimite: '', pdfUrl: '', scoringRules: structuredClone(DEFAULT_RULES) });
  const openNew = () => { setEditId(null); setEdit(blank()); setErr(null); setErrs({}); };
  const openEdit = (o: Offre) => {
    setEditId(o._id); setErr(null); setErrs({});
    setEdit({ titre: o.titre, entreprise: idOf(o.entreprise), specialite: o.specialite, secteur: o.secteur, ville: o.ville, niveau: o.niveau, postes: String(o.postes), statut: o.statut, description: o.description || '', profilRecherche: o.profilRecherche || '', dateLimite: toLocal(o.dateLimite), pdfUrl: o.pdfUrl || '', scoringRules: { ...structuredClone(DEFAULT_RULES), ...(o.scoringRules || {}) } });
  };
  useEffect(() => { if (new URLSearchParams(window.location.search).get('nouveau') === '1') openNew(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const count = useMemo(() => { const m: Record<string, number> = {}; for (const c of cands.data || []) { const k = idOf(c.offre); m[k] = (m[k] || 0) + 1; } return m; }, [cands.data]);

  const save = async () => {
    if (!edit) return;
    const e: Record<string, string> = {};
    if (!edit.titre.trim()) e.titre = 'Le titre est obligatoire';
    if (!edit.entreprise) e.entreprise = 'Choisissez l’institution';
    if (!edit.dateLimite) e.dateLimite = 'Fixez la date limite de dépôt';
    if (Number(edit.postes) < 1) e.postes = 'Au moins 1 poste';
    setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true); setErr(null);
    const body = { ...edit, postes: Number(edit.postes), dateLimite: new Date(edit.dateLimite).toISOString() };
    try {
      if (editId) await api.put(`/api/offres/${editId}`, body); else await api.post('/api/offres', body);
      toast({ tone: 'ok', text: editId ? 'Concours mis à jour.' : 'Concours publié.' });
      setEdit(null); offres.reload();
    } catch (x) { setErr(x as ApiError); } finally { setBusy(false); }
  };
  const remove = async (o: Offre) => {
    if (!window.confirm(`Supprimer « ${o.titre} » ? Les dossiers déjà déposés restent en base.`)) return;
    try { await api.del(`/api/offres/${o._id}`); toast({ tone: 'ok', text: 'Concours supprimé.' }); offres.reload(); } catch (x) { toast({ tone: 'bad', text: (x as ApiError).message }); }
  };
  const toggle = async (o: Offre) => {
    const statut = o.statut === 'En cours' ? 'Clôturé' : 'En cours';
    try { await api.put(`/api/offres/${o._id}`, { statut }); offres.reload(); toast({ tone: 'ok', text: statut === 'Clôturé' ? 'Dépôt fermé.' : 'Dépôt rouvert.' }); } catch (x) { toast({ tone: 'bad', text: (x as ApiError).message }); }
  };

  const r = edit?.scoringRules;
  const setR = (fn: (r: ScoringRules) => void) => setEdit((x) => { if (!x) return x; const n = structuredClone(x.scoringRules); fn(n); return { ...x, scoringRules: n }; });
  const total = r ? [r.age.actif && r.age.poidsMax, r.note.actif && r.note.poidsMax, r.mention.actif && r.mention.poidsMax, r.experience.actif && r.experience.poidsMax, r.diplome.actif && r.diplome.poidsMax].reduce((s: number, v) => s + (Number(v) || 0), 0) : 0;
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { setEdit((x) => (x ? { ...x, [k]: e.target.value } : x)); setErrs((s) => ({ ...s, [k]: '' })); };

  return (
    <>
      <PageHead title="Concours" sub="Publiez, modifiez le barème, fermez le dépôt. Les candidats voient la fiche telle que vous la saisissez." actions={<><Button href="/console/recrutement"><Plus className="size-4" /> Nouveau recrutement</Button><Button variant="outline" onClick={openNew}>Un seul concours, en détail</Button></>} />
      <ErrorNote error={offres.error} onRetry={offres.reload} />
      <div className="overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
        {offres.loading && <div className="space-y-2 p-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>}
        <ul className="divide-y divide-line">
          {myOffres.map((o) => {
            const open = isOpen(o);
            return (
              <li key={o._id} className="grid gap-4 px-5 py-4 md:grid-cols-[minmax(0,1fr)_9rem_7rem_auto] md:items-center">
                <div className="min-w-0">
                  <p className="truncate font-medium">{o.titre}</p>
                  <p className="truncate text-sm text-mute">{o.entrepriseNom} · {o.ville} · {o.postes} postes</p>
                </div>
                <div className="text-sm">{open ? <><Badge tone="ok" dot>Ouvert</Badge><p className="mt-1 text-mute">Reste <Countdown to={o.dateLimite} compact /></p></> : <><Badge>Clôturé</Badge><p className="mt-1 text-mute">{fmtDate(o.dateLimite)}</p></>}</div>
                <Link href={`/console/candidatures?offre=${o._id}`} className="text-sm hover:underline"><span className="font-display text-xl font-semibold tnum">{count[o._id] || 0}</span> <span className="text-mute">dossiers</span></Link>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="outline" onClick={() => toggle(o)}>{o.statut === 'En cours' ? 'Fermer le dépôt' : 'Rouvrir'}</Button>
                  <Link href={`/concours/${o._id}`} target="_blank" className="grid size-9 place-items-center rounded-full text-mute hover:bg-paper-2 hover:text-ink-900" aria-label="Voir la fiche publique"><ExternalLink className="size-4" /></Link>
                  <button onClick={() => openEdit(o)} className="grid size-9 place-items-center rounded-full text-mute hover:bg-paper-2 hover:text-ink-900" aria-label={`Modifier ${o.titre}`}><Pencil className="size-4" /></button>
                  <button onClick={() => remove(o)} className="grid size-9 place-items-center rounded-full text-mute hover:bg-[#fdecee] hover:text-bad" aria-label={`Supprimer ${o.titre}`}><Trash2 className="size-4" /></button>
                </div>
              </li>
            );
          })}
        </ul>
        {!offres.loading && !myOffres.length && <Empty icon={Megaphone} title="Aucun concours publié" action={<Button onClick={openNew}>Publier le premier</Button>}>Un concours publié apparaît immédiatement sur la page publique.</Empty>}
      </div>

      <Drawer open={!!edit} onClose={() => setEdit(null)} title={editId ? 'Modifier le concours' : 'Publier un concours'} wide>
        {edit && r && (
          <div className="space-y-10 p-6 md:p-8">
            <ErrorNote error={err} />
            <section className="grid gap-5 md:grid-cols-2">
              <Field label="Intitulé du poste" required error={errs.titre} className="md:col-span-2"><Input value={edit.titre} onChange={set('titre')} invalid={!!errs.titre} placeholder="Conseiller clientèle — Réseau agences" /></Field>
              <Field label="Institution" required error={errs.entreprise}>
                <Select value={edit.entreprise} onChange={set('entreprise')} disabled={role !== 'admin' && !!entId} invalid={!!errs.entreprise}>
                  <option value="">Choisir…</option>
                  {(ents.data || []).map((e) => <option key={e._id} value={e._id}>{e.nom}</option>)}
                </Select>
              </Field>
              <Field label="Secteur"><Select value={edit.secteur} onChange={set('secteur')}><option value="">Celui de l’institution</option>{SECTEURS.map((s) => <option key={s}>{s}</option>)}</Select></Field>
              <Field label="Spécialité"><Input value={edit.specialite} onChange={set('specialite')} placeholder="Réseau agences bancaires" /></Field>
              <Field label="Niveau requis"><Input value={edit.niveau} onChange={set('niveau')} /></Field>
              <Field label="Ville / affectation"><Input value={edit.ville} onChange={set('ville')} /></Field>
              <Field label="Nombre de postes" required error={errs.postes}><Input type="number" min={1} value={edit.postes} onChange={set('postes')} className="tnum" /></Field>
              <Field label="Date et heure limites" required error={errs.dateLimite}><Input type="datetime-local" value={edit.dateLimite} onChange={set('dateLimite')} invalid={!!errs.dateLimite} /></Field>
              <Field label="Statut"><Select value={edit.statut} onChange={set('statut')}><option>En cours</option><option>Clôturé</option></Select></Field>
              <Field label="Missions" className="md:col-span-2"><Textarea value={edit.description} onChange={set('description')} /></Field>
              <Field label="Profil recherché" className="md:col-span-2"><Textarea value={edit.profilRecherche} onChange={set('profilRecherche')} /></Field>
              <div className="md:col-span-2"><FileDrop label="Avis de concours (PDF)" value={edit.pdfUrl} onChange={(u) => setEdit({ ...edit, pdfUrl: u })} /></div>
            </section>

            <section>
              <div className="flex items-end justify-between gap-4">
                <div><h3 className="font-display text-xl font-semibold">Barème</h3><p className="text-sm text-mute">Appliqué automatiquement par le serveur à chaque dépôt.</p></div>
                <span className={clsx('rounded-full px-3 py-1 text-sm font-semibold tnum', total === Number(r.maxScore) ? 'bg-[#e7f6ef] text-ok' : 'bg-[#fff4dc] text-[#8a5600]')}>{total} / {r.maxScore} pts</span>
              </div>
              <div className="mt-5 divide-y divide-line rounded-2xl ring-1 ring-line">
                {([['age', 'Âge', '100 % de 18 à 24 ans, 70 % de 25 à 28, 30 % de 29 à 35'], ['note', 'Moyenne académique', '100 % dès 16/20, 75 % dès 14, 50 % dès 12, 25 % dès 10'], ['mention', 'Mention', 'Très bien 100 %, bien 75 %, passable 25 %'], ['experience', 'Expérience', 'Au prorata des mois, plein taux dans la spécialité, 30 % ailleurs'], ['diplome', 'Niveau de diplôme', 'Bac +5 100 %, Bac +3 75 %, Bac +2 50 %']] as const).map(([k, l, d]) => (
                  <div key={k} className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="flex flex-1 items-center gap-3">
                        <input type="checkbox" className="size-4 accent-royal-600" checked={!!r[k].actif} onChange={(e) => setR((x) => { x[k].actif = e.target.checked; })} />
                        <span><span className="block font-medium">{l}</span><span className="text-sm text-mute">{d}</span></span>
                      </label>
                      <label className="flex items-center gap-2 text-sm"><span className="text-mute">Poids max</span><input type="number" min={0} max={100} value={r[k].poidsMax} disabled={!r[k].actif} onChange={(e) => setR((x) => { x[k].poidsMax = Number(e.target.value); })} className="field h-10 min-h-0 w-20 py-0 text-right tnum" /></label>
                    </div>
                    {k === 'experience' && r.experience.actif && (
                      <div className="mt-3 grid gap-3 pl-7 sm:grid-cols-2">
                        <Field label="Spécialité comptée à plein taux"><Input value={r.experience.nomSpecialite} onChange={(e) => setR((x) => { x.experience.nomSpecialite = e.target.value; })} /></Field>
                        <Field label="Plafond (mois)"><Input type="number" min={1} value={r.experience.maxMois} onChange={(e) => setR((x) => { x.experience.maxMois = Number(e.target.value); })} className="tnum" /></Field>
                      </div>
                    )}
                  </div>
                ))}
                <div className="flex items-center justify-between px-5 py-4"><span className="font-medium">Score maximum</span><input type="number" min={1} value={r.maxScore} onChange={(e) => setR((x) => { x.maxScore = Number(e.target.value); })} className="field h-10 min-h-0 w-24 py-0 text-right tnum" aria-label="Score maximum" /></div>
              </div>
            </section>
            <div className="sticky bottom-0 -mx-6 flex justify-end gap-2 border-t border-line bg-paper px-6 py-4 md:-mx-8 md:px-8">
              <Button variant="ghost" onClick={() => setEdit(null)}>Annuler</Button>
              <Button onClick={save} loading={busy}>{editId ? 'Enregistrer' : 'Publier le concours'}</Button>
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
