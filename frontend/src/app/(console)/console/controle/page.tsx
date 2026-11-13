'use client';
import { useEffect, useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ClipboardCheck, Inbox, X } from 'lucide-react';
import { PageHead } from '@/components/app/ConsoleShell';
import { candOffreTitle, candUser, DocViewer, docsOf, DossierSummary } from '@/components/app/Dossier';
import { Badge, Button, Empty, ErrorNote, Field, Segmented, Select, Skeleton, useToast } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/hooks';
import { fmtDate } from '@/lib/format';
import { MANQUE_LABEL, MOTIF_LABEL } from '@/lib/status';
import { MANQUES, MOTIFS, type Candidature } from '@/lib/types';

export default function ControlePage() {
  const { user } = useAuth();
  const toast = useToast();
  const [file, setFile] = useState<'1' | '2'>('1');
  const [show, setShow] = useState<'todo' | 'done'>('todo');
  useEffect(() => { const v = new URLSearchParams(window.location.search).get('file'); if (v === '2') setFile('2'); }, []);
  const q = useApi<Candidature[]>(file === '1' ? '/api/candidatures/controlleurs/list' : '/api/candidatures/controlleurs/list/2', [file]);
  const [selId, setSelId] = useState<string | null>(null);
  const me = `${user?.prenom} ${user?.nom}`;

  const list = useMemo(() => {
    const l = q.data || [];
    const done = (c: Candidature) => (file === '1' ? c.isControl1 : c.isControl2);
    return l.filter((c) => (show === 'todo' ? !done(c) : done(c))).sort((a, b) => +new Date(a.createdAt || 0) - +new Date(b.createdAt || 0));
  }, [q.data, show, file]);
  const todoCount = (q.data || []).filter((c) => (file === '1' ? !c.isControl1 : !c.isControl2)).length;
  const sel = list.find((c) => c._id === selId) || list[0] || null;

  const [f, setF] = useState({ verdict: '', piece: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  useEffect(() => { setF({ verdict: '', piece: '' }); setErr(null); }, [sel?._id, file]);

  const decide = async () => {
    if (!sel) return;
    const positive = f.verdict === (file === '1' ? 'CONFORME' : 'ELIGIBLE');
    if (!f.verdict) return setErr(new ApiError('Choisissez une décision.', 400));
    if (!positive && !f.piece) return setErr(new ApiError(file === '1' ? 'Indiquez la pièce manquante ou non conforme.' : 'Indiquez le motif de non-éligibilité.', 400));
    setBusy(true); setErr(null);
    const body = file === '1'
      ? { controle1: me, isControl1: true, conforme: f.verdict, ...(positive ? {} : { dossier: f.piece }) }
      : { controle2: me, isControl2: true, eligibilite: f.verdict, ...(positive ? {} : { motif: f.piece }) };
    try {
      await api.put(`/api/candidatures/${sel._id}`, body);
      q.setData((l) => (l || []).map((c) => (c._id === sel._id ? { ...c, ...(body as Partial<Candidature>) } : c)));
      const idx = list.findIndex((c) => c._id === sel._id);
      setSelId(list[idx + 1]?._id || null);
      toast({ tone: 'ok', text: `${sel.numeroDossier} : ${f.verdict.toLowerCase()}.` });
    } catch (x) { setErr(x as ApiError); } finally { setBusy(false); }
  };

  const opts = file === '1' ? [['CONFORME', 'Conforme', 'Toutes les pièces sont présentes et lisibles'], ['NON CONFORME', 'Non conforme', 'Une pièce manque ou est illisible']] : [['ELIGIBLE', 'Éligible', 'Le profil remplit les conditions du concours'], ['NON ELIGIBLE', 'Non éligible', 'Une condition n’est pas remplie']];
  const positive = f.verdict === opts[0][0];

  return (
    <>
      <PageHead title="Contrôle des dossiers" sub="Traitez la file par ordre de dépôt. Votre nom est inscrit au dossier avec chaque décision." />
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={file} onChange={(v) => { setFile(v); setSelId(null); }} options={[{ value: '1', label: 'Premier contrôle' }, { value: '2', label: 'Second contrôle' }]} />
        <Segmented value={show} onChange={(v) => { setShow(v); setSelId(null); }} options={[{ value: 'todo', label: 'À traiter', count: todoCount }, { value: 'done', label: 'Traités' }]} />
      </div>
      <ErrorNote error={q.error} onRetry={q.reload} />

      <div className="mt-6 grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-[24px] bg-white ring-1 ring-line xl:sticky xl:top-6 xl:max-h-[calc(100dvh-3rem)] xl:self-start xl:overflow-y-auto">
          {q.loading && <div className="space-y-2 p-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>}
          {!q.loading && !list.length && <Empty icon={Inbox} title={show === 'todo' ? 'File vide' : 'Aucun dossier traité'}>{show === 'todo' ? 'Tous les dossiers de cette file sont traités.' : 'Vos décisions apparaîtront ici.'}</Empty>}
          <ul className="divide-y divide-line">
            {list.map((c) => {
              const u = candUser(c);
              const st = file === '1' ? c.conforme : c.eligibilite;
              return (
                <li key={c._id}>
                  <button onClick={() => setSelId(c._id)} className={clsx('relative w-full px-4 py-3.5 text-left transition-colors', sel?._id === c._id ? 'bg-royal-50' : 'hover:bg-paper')} aria-current={sel?._id === c._id}>
                    {sel?._id === c._id && <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-royal-600" aria-hidden />}
                    <span className="flex items-center justify-between gap-3"><span className="truncate font-medium">{u.prenom} {u.nom}</span>{st && <Badge tone={st.startsWith('NON') ? 'bad' : 'ok'}>{st}</Badge>}</span>
                    <span className="mt-0.5 block truncate text-xs text-mute"><span className="font-mono">{c.numeroDossier}</span> · {fmtDate(c.createdAt)}</span>
                    <span className="block truncate text-xs text-mute">{candOffreTitle(c)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <AnimatePresence mode="wait">
          {sel ? (
            <motion.div key={sel._id + file} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }} className="grid min-w-0 gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div className="space-y-6">
                <div className="rounded-[24px] bg-paper-2/60 p-6"><DossierSummary c={sel} /></div>
              </div>
              <div className="space-y-6">
                <div className="rounded-[24px] bg-white p-6 ring-1 ring-line"><h2 className="mb-3 font-display text-lg font-semibold">Pièces du dossier</h2><DocViewer docs={docsOf(sel)} /></div>
                {show === 'todo' && (
                  <div className="rounded-[24px] bg-ink-900 p-6 text-white">
                    <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><ClipboardCheck className="size-5 text-royal-300" /> {file === '1' ? 'Conformité du dossier' : 'Éligibilité du candidat'}</h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Décision">
                      {opts.map(([v, l, d], i) => (
                        <button key={v} role="radio" aria-checked={f.verdict === v} onClick={() => setF({ verdict: v, piece: '' })}
                          className={clsx('rounded-2xl p-4 text-left ring-1 transition', f.verdict === v ? (i === 0 ? 'bg-[#0f8a5a] ring-[#4ade80]/50' : 'bg-bad ring-[#fb7185]/50') : 'bg-white/[.05] ring-white/10 hover:bg-white/10')}>
                          <span className="flex items-center gap-2 font-semibold">{i === 0 ? <Check className="size-4" /> : <X className="size-4" />} {l}</span>
                          <span className="mt-1 block text-sm text-white/75">{d}</span>
                        </button>
                      ))}
                    </div>
                    {f.verdict && !positive && (
                      <div className="mt-4 [&_label]:text-white">
                        <Field label={file === '1' ? 'Pièce manquante ou non conforme' : 'Motif de non-éligibilité'} required>
                          <Select value={f.piece} onChange={(e) => setF({ ...f, piece: e.target.value })}>
                            <option value="">Choisir…</option>
                            {file === '1' ? MANQUES.map((m) => <option key={m} value={m}>{m} — {MANQUE_LABEL[m]}</option>) : MOTIFS.map((m) => <option key={m} value={m}>{MOTIF_LABEL[m]}</option>)}
                          </Select>
                        </Field>
                      </div>
                    )}
                    {err && <p className="mt-4 rounded-xl bg-white/10 px-3 py-2 text-sm" role="alert">{err.message}</p>}
                    <div className="mt-6 flex items-center justify-between gap-3">
                      <p className="text-xs text-mist">Signé : {me}</p>
                      <Button variant="light" onClick={decide} loading={busy}>Valider et passer au suivant</Button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            !q.loading && <div className="rounded-[24px] bg-white ring-1 ring-line"><Empty icon={Inbox} title="Sélectionnez un dossier">Choisissez un dossier dans la file pour l’examiner.</Empty></div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
