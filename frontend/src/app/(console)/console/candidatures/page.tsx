'use client';
import { useEffect, useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { ArrowDown, ArrowUp, Download, FileStack, Search, X } from 'lucide-react';
import { PageHead } from '@/components/app/ConsoleShell';
import { candOffreTitle, candUser, DocViewer, docsOf, DossierSummary } from '@/components/app/Dossier';
import { Badge, Button, Drawer, Empty, ErrorNote, Field, Segmented, Select, Skeleton, useToast } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { idOf, useScope } from '@/lib/console';
import { typeDiplomeLabel } from '@/lib/etablissements';
import { fmtDate } from '@/lib/format';
import { MANQUES, MOTIFS, niveauShort, type Candidature } from '@/lib/types';
import { MANQUE_LABEL, MOTIF_LABEL, PHASE_LABEL, PHASE_TONE, phaseOf, type Phase } from '@/lib/status';

type Sort = 'score' | 'date';
type Filters = { niveauEtude: string; diplome: string; specialite: string; typeDiplome: string };
const NO_FILTERS: Filters = { niveauEtude: '', diplome: '', specialite: '', typeDiplome: '' };
const FILTERS: { k: keyof Filters; l: string; all: string }[] = [
  { k: 'niveauEtude', l: 'Niveau', all: 'Tous les niveaux' },
  { k: 'diplome', l: 'Diplôme', all: 'Tous les diplômes' },
  { k: 'specialite', l: 'Spécialité', all: 'Toutes les spécialités' },
  { k: 'typeDiplome', l: 'Type de diplôme', all: 'Tous les types' },
];
const shortDiplome = (v?: string) => (v || '').split(' — ')[0];

export default function CandidaturesPage() {
  const { cands, myOffres } = useScope();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [offre, setOffre] = useState('');
  const [phase, setPhase] = useState<'all' | Phase>('all');
  const [f, setF] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<Sort>('score');
  const [asc, setAsc] = useState(false);
  const [sel, setSel] = useState<Candidature | null>(null);
  const [page, setPage] = useState(0);
  useEffect(() => { const v = new URLSearchParams(window.location.search).get('offre'); if (v) setOffre(v); }, []);
  useEffect(() => setPage(0), [q, offre, phase, f]);

  const all = cands.data || [];
  const counts = useMemo(() => {
    const m: Record<string, number> = { all: 0 };
    for (const c of all) if (!offre || idOf(c.offre) === offre) { m.all++; const p = phaseOf(c); m[p] = (m[p] || 0) + 1; }
    return m;
  }, [all, offre]);
  // Options proposées : seulement les valeurs présentes dans les dossiers du concours choisi.
  const options = useMemo(() => {
    const m = Object.fromEntries(FILTERS.map(({ k }) => [k, new Map<string, number>()])) as Record<keyof Filters, Map<string, number>>;
    for (const c of all) {
      if (offre && idOf(c.offre) !== offre) continue;
      for (const { k } of FILTERS) { const v = c[k]; if (v) m[k].set(v, (m[k].get(v) || 0) + 1); }
    }
    return m;
  }, [all, offre]);
  const nbFilters = Object.values(f).filter(Boolean).length;
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return all
      .filter((c) => !offre || idOf(c.offre) === offre)
      .filter((c) => FILTERS.every(({ k }) => !f[k] || c[k] === f[k]))
      .filter((c) => phase === 'all' || phaseOf(c) === phase)
      .filter((c) => { if (!s) return true; const u = candUser(c); return `${u.prenom} ${u.nom} ${u.cni} ${c.numeroDossier} ${u.email} ${c.etablissement || ''}`.toLowerCase().includes(s); })
      .sort((a, b) => { const d = sort === 'score' ? (a.scoreTotal || 0) - (b.scoreTotal || 0) : +new Date(a.createdAt || 0) - +new Date(b.createdAt || 0); return asc ? d : -d; });
  }, [all, q, offre, phase, f, sort, asc]);
  const PER = 25;
  const rows = list.slice(page * PER, page * PER + PER);

  const exportCsv = () => {
    const head = ['Rang', 'N° dossier', 'Civilité', 'Prénom', 'Nom', 'CIN', 'Email', 'Téléphone', 'Ville', 'Concours', 'Niveau', 'Diplôme', 'Spécialité', 'Type de diplôme', 'Établissement', 'Score', 'Contrôle 1', 'Conformité', 'Contrôle 2', 'Éligibilité', 'Motif', 'Pièce manquante', 'Déposé le'];
    const lines = list.map((c, i) => { const u = candUser(c); return [i + 1, c.numeroDossier, u.civilite, u.prenom, u.nom, u.cni, u.email, u.phone, u.ville, candOffreTitle(c), c.niveauEtude, c.diplome, c.specialite, typeDiplomeLabel(c.typeDiplome), c.etablissement, c.scoreTotal, c.controle1, c.conforme, c.controle2, c.eligibilite, c.motif, c.dossier, fmtDate(c.createdAt, true)]; });
    const csv = [head, ...lines].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `candidatures-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    toast({ tone: 'ok', text: `${list.length} dossiers exportés.` });
  };

  const Th = ({ k, children, className }: { k?: Sort; children: React.ReactNode; className?: string }) => (
    <th scope="col" className={clsx('px-4 py-3 text-left text-xs font-semibold text-mute', className)} aria-sort={k && sort === k ? (asc ? 'ascending' : 'descending') : undefined}>
      {k ? <button className="inline-flex items-center gap-1 hover:text-ink-900" onClick={() => (sort === k ? setAsc(!asc) : (setSort(k), setAsc(false)))}>{children}{sort === k && (asc ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}</button> : children}
    </th>
  );

  return (
    <>
      <PageHead title="Candidatures" sub="Classées par score. Ouvrez un dossier pour voir les pièces et la décision de la commission." actions={<Button variant="outline" onClick={exportCsv} disabled={!list.length}><Download className="size-4" /> Exporter en CSV</Button>} />
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <Segmented value={phase} onChange={setPhase} className="max-w-full overflow-x-auto"
          options={[{ value: 'all', label: 'Tous', count: counts.all }, { value: 'controle1', label: 'Contrôle 1', count: counts.controle1 || 0 }, { value: 'controle2', label: 'Contrôle 2', count: counts.controle2 || 0 }, { value: 'retenu', label: 'Éligibles', count: counts.retenu || 0 }, { value: 'non-retenu', label: 'Non retenus', count: counts['non-retenu'] || 0 }]} />
        <div className="flex flex-wrap gap-2">
          <label className="relative">
            <span className="sr-only">Rechercher</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-mute" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, CIN, dossier, établissement…" className="field h-10 min-h-0 w-72 rounded-full py-0 pl-10 text-sm" />
          </label>
          <select aria-label="Concours" value={offre} onChange={(e) => setOffre(e.target.value)} className="field h-10 min-h-0 w-auto max-w-72 rounded-full py-0 text-sm">
            <option value="">Tous les concours</option>
            {myOffres.map((o) => <option key={o._id} value={o._id}>{o.titre}</option>)}
          </select>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Filtrer par formation">
        {FILTERS.map(({ k, l, all: tous }) => (
          <select key={k} aria-label={l} value={f[k]} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))}
            className={clsx('field h-9 min-h-0 w-auto max-w-64 rounded-full py-0 text-sm', f[k] && 'border-royal-500 bg-royal-50 font-medium text-royal-700')}>
            <option value="">{tous}</option>
            {[...options[k]].sort((a, b) => b[1] - a[1]).map(([v, n]) => <option key={v} value={v}>{k === 'typeDiplome' ? typeDiplomeLabel(v) : k === 'niveauEtude' ? niveauShort(v) : k === 'diplome' ? shortDiplome(v) : v} ({n})</option>)}
          </select>
        ))}
        {nbFilters > 0 && <button type="button" onClick={() => setF(NO_FILTERS)} className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-sm font-medium text-royal-700 hover:bg-royal-50"><X className="size-3.5" aria-hidden /> Effacer les filtres</button>}
      </div>
      <ErrorNote error={cands.error} onRetry={cands.reload} />

      <div className="mt-5 overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="border-b border-line bg-paper/60">
              <tr><Th className="w-14">Rang</Th><Th>Candidat</Th><Th>Concours</Th><Th>Formation</Th><Th k="score" className="text-right">Score</Th><Th>Étape</Th><Th k="date">Déposé</Th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {cands.loading && Array.from({ length: 6 }).map((_, i) => <tr key={i}><td colSpan={7} className="px-4 py-3"><Skeleton className="h-8" /></td></tr>)}
              {rows.map((c, i) => {
                const u = candUser(c); const ph = phaseOf(c);
                return (
                  <tr key={c._id} className="cursor-pointer transition-colors hover:bg-royal-50/60" onClick={() => setSel(c)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setSel(c)}>
                    <td className="px-4 py-3 font-semibold text-mute tnum">{sort === 'score' && !asc ? page * PER + i + 1 : '—'}</td>
                    <td className="px-4 py-3"><span className="block font-medium">{u.prenom} {u.nom}</span><span className="font-mono text-xs text-mute">{c.numeroDossier}</span></td>
                    <td className="max-w-64 truncate px-4 py-3 text-mute">{candOffreTitle(c)}</td>
                    <td className="max-w-56 px-4 py-3"><span className="block truncate">{shortDiplome(c.diplome) || '—'}</span>{c.typeDiplome && <span className={clsx('text-xs', c.typeDiplome === 'Prive' ? 'font-medium text-[#8a5600]' : 'text-mute')}>{c.typeDiplome === 'Prive' ? 'Privé non reconnu' : typeDiplomeLabel(c.typeDiplome)}</span>}</td>
                    <td className="px-4 py-3 text-right font-display text-base font-semibold tnum">{(c.scoreTotal ?? 0).toFixed(2).replace('.', ',')}</td>
                    <td className="px-4 py-3"><Badge tone={PHASE_TONE[ph]} dot>{PHASE_LABEL[ph]}</Badge></td>
                    <td className="px-4 py-3 text-mute tnum">{fmtDate(c.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!cands.loading && !list.length && <Empty icon={FileStack} title="Aucune candidature ici">{q || offre || nbFilters || phase !== 'all' ? 'Changez de filtre ou effacez la recherche.' : 'Les dossiers apparaîtront dès le premier dépôt.'}</Empty>}
        {list.length > PER && (
          <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm">
            <span className="text-mute tnum">{page * PER + 1}–{Math.min(list.length, page * PER + PER)} sur {list.length}</span>
            <div className="flex gap-2"><Button size="sm" variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>Précédent</Button><Button size="sm" variant="outline" disabled={(page + 1) * PER >= list.length} onClick={() => setPage(page + 1)}>Suivant</Button></div>
          </div>
        )}
      </div>

      <Drawer open={!!sel} onClose={() => setSel(null)} title="Dossier de candidature" wide>
        {sel && (
          <div className="space-y-8 p-6">
            <DossierSummary c={sel} />
            <Decision c={sel} onSaved={(c) => { cands.setData((l) => (l || []).map((x) => (x._id === c._id ? { ...x, ...c } : x))); setSel((s) => (s ? { ...s, ...c } : s)); toast({ tone: 'ok', text: 'Décision enregistrée.' }); }} />
            <div><h3 className="mb-3 font-display text-lg font-semibold">Pièces</h3><DocViewer docs={docsOf(sel)} /></div>
          </div>
        )}
      </Drawer>
    </>
  );
}

function Decision({ c, onSaved }: { c: Candidature; onSaved: (c: Partial<Candidature> & { _id: string }) => void }) {
  const [f, setF] = useState({ conforme: c.conforme || '', dossier: c.dossier || '', eligibilite: c.eligibilite || '', motif: c.motif || '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  useEffect(() => setF({ conforme: c.conforme || '', dossier: c.dossier || '', eligibilite: c.eligibilite || '', motif: c.motif || '' }), [c._id, c.conforme, c.dossier, c.eligibilite, c.motif]);
  const save = async () => {
    setBusy(true); setErr(null);
    try {
      const body = Object.fromEntries(Object.entries(f).filter(([, v]) => v));
      await api.put(`/api/candidatures/${c._id}`, body);
      onSaved({ _id: c._id, ...(body as Partial<Candidature>) });
    } catch (x) { setErr(x as ApiError); } finally { setBusy(false); }
  };
  return (
    <div className="rounded-2xl bg-paper p-5">
      <h3 className="font-display text-lg font-semibold">Décision</h3>
      <p className="mb-4 text-sm text-mute">Correction administrative. Les contrôles ordinaires se font depuis la file de contrôle.</p>
      <ErrorNote error={err} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Conformité"><Select value={f.conforme} onChange={(e) => setF({ ...f, conforme: e.target.value as never })}><option value="">Non statué</option><option>CONFORME</option><option>NON CONFORME</option></Select></Field>
        <Field label="Pièce manquante"><Select value={f.dossier} onChange={(e) => setF({ ...f, dossier: e.target.value as never })}><option value="">Aucune</option>{MANQUES.map((m) => <option key={m} value={m}>{m} — {MANQUE_LABEL[m]}</option>)}</Select></Field>
        <Field label="Éligibilité"><Select value={f.eligibilite} onChange={(e) => setF({ ...f, eligibilite: e.target.value as never })}><option value="">Non statué</option><option>ELIGIBLE</option><option>NON ELIGIBLE</option></Select></Field>
        <Field label="Motif"><Select value={f.motif} onChange={(e) => setF({ ...f, motif: e.target.value as never })}><option value="">Aucun</option>{MOTIFS.map((m) => <option key={m} value={m}>{MOTIF_LABEL[m]}</option>)}</Select></Field>
      </div>
      <div className="mt-4 flex justify-end"><Button onClick={save} loading={busy}>Enregistrer la décision</Button></div>
    </div>
  );
}
