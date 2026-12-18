'use client';
import { use, useEffect, useRef, useState } from 'react';
import { withRouteParams } from '@/lib/route-params';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { ArrowDown, ArrowLeft, ArrowUp, FileText, ImageIcon, Plus, PlayCircle, Trash2, Type, Upload } from 'lucide-react';
import { PageHead } from '@/components/app/ConsoleShell';
import { Button, Empty, ErrorNote, Field, Input, Select, Spinner, Textarea, useToast } from '@/components/ui';
import { api, ApiError, fileUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/hooks';
import type { Cours, Lecon, Question } from '@/lib/modules';
import type { Entreprise } from '@/lib/types';

type Draft = Omit<Cours, '_id' | 'entreprise' | 'createdAt'> & { entreprise: string };

const TYPES: { v: Lecon['type']; label: string; icon: typeof Type }[] = [
  { v: 'texte', label: 'Texte', icon: Type },
  { v: 'video', label: 'Vidéo', icon: PlayCircle },
  { v: 'pdf', label: 'PDF', icon: FileText },
];

function CoursEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const { role } = useAuth();
  const { data, loading, error } = useApi<Cours>(`/api/cours/${id}`, [id]);
  const ents = useApi<Entreprise[]>(role === 'admin' ? '/api/entreprises' : null);
  const [d, setD] = useState<Draft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);

  useEffect(() => {
    if (!data) return;
    setD({
      titre: data.titre, description: data.description || '', theme: data.theme || '', couverture: data.couverture || '', publie: data.publie,
      entreprise: data.entreprise && typeof data.entreprise === 'object' ? data.entreprise._id : (data.entreprise as string) || '',
      lecons: data.lecons.map((l) => ({ ...l })), quiz: { seuil: data.quiz?.seuil ?? 70, questions: (data.quiz?.questions || []).map((q) => ({ ...q, options: [...q.options] })) },
    });
  }, [data]);

  if (loading || (!d && !error)) return <Spinner />;
  if (error || !d) return <Empty title="Cours introuvable" action={<Button href="/console/cours">Retour aux cours</Button>} />;

  const up = (patch: Partial<Draft>) => { setD({ ...d, ...patch }); setDirty(true); };
  const setLecon = (i: number, patch: Partial<Lecon>) => up({ lecons: d.lecons.map((l, j) => (j === i ? { ...l, ...patch } : l)) });
  const setQ = (i: number, patch: Partial<Question>) => up({ quiz: { ...d.quiz, questions: d.quiz.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) } });
  const move = <T,>(arr: T[], i: number, k: number) => { const n = [...arr]; [n[i], n[i + k]] = [n[i + k], n[i]]; return n; };

  const problems = [
    !d.titre.trim() && 'Le cours n’a pas de titre.',
    !d.lecons.length && 'Ajoutez au moins une leçon.',
    d.lecons.some((l) => !l.titre.trim()) && 'Chaque leçon a besoin d’un titre.',
    d.quiz.questions.some((q) => !q.question.trim() || q.options.filter((o) => o.trim()).length < 2) && 'Chaque question a besoin d’un énoncé et d’au moins deux réponses.',
  ].filter(Boolean) as string[];

  const save = async (publish?: boolean) => {
    const next = publish === undefined ? d : { ...d, publie: publish };
    if (next.publie && problems.length) { setErr(new ApiError(problems[0], 400)); return; }
    setBusy(true); setErr(null);
    try {
      const body = {
        ...next,
        entreprise: next.entreprise || undefined,
        quiz: { seuil: Number(next.quiz.seuil) || 0, questions: next.quiz.questions.map((q) => ({ ...q, options: q.options.map((o) => o.trim()).filter(Boolean), bonne: Math.min(q.bonne ?? 0, q.options.filter((o) => o.trim()).length - 1) })) },
      };
      await api.put(`/api/cours/${id}`, body);
      setD(next); setDirty(false);
      toast({ tone: 'ok', text: publish === true ? 'Cours publié : il apparaît dans l’espace des apprenants.' : publish === false ? 'Cours repassé en brouillon.' : 'Cours enregistré.' });
    } catch (x) { setErr(x as ApiError); } finally { setBusy(false); }
  };

  return (
    <>
      <Link href="/console/cours" className="mb-4 inline-flex items-center gap-1.5 text-sm text-mute hover:text-ink-900"><ArrowLeft className="size-4" /> Cours en ligne</Link>
      <PageHead
        title={d.titre || 'Cours sans titre'}
        sub={d.publie ? 'Publié : visible dans l’espace des apprenants.' : 'Brouillon : invisible pour les apprenants tant qu’il n’est pas publié.'}
        actions={d.publie
          ? <Button variant="outline" onClick={() => save(false)} disabled={busy}>Repasser en brouillon</Button>
          : <Button onClick={() => save(true)} disabled={busy}>Publier le cours</Button>}
      />

      <div className="space-y-6 pb-28">
        <Card title="Présentation">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Titre du cours" required htmlFor="c-titre"><Input id="c-titre" value={d.titre} onChange={(e) => up({ titre: e.target.value })} /></Field>
            <Field label="Thème" htmlFor="c-theme"><Input id="c-theme" value={d.theme} onChange={(e) => up({ theme: e.target.value })} placeholder="Ex. Conformité, Produits, Accueil" /></Field>
            <Field label="Description" htmlFor="c-desc" className="md:col-span-2"><Textarea id="c-desc" value={d.description} onChange={(e) => up({ description: e.target.value })} placeholder="Ce que l’apprenant saura faire à la fin." /></Field>
            {role === 'admin' && (
              <Field label="Institution" htmlFor="c-ent">
                <Select id="c-ent" value={d.entreprise} onChange={(e) => up({ entreprise: e.target.value })}>
                  <option value="">Toutes / non précisée</option>
                  {(ents.data || []).map((e) => <option key={e._id} value={e._id}>{e.nom}</option>)}
                </Select>
              </Field>
            )}
            <Field label="Image de couverture" htmlFor="c-cov">
              <Uploader kind="image" value={d.couverture || ''} onChange={(u) => up({ couverture: u })} />
            </Field>
          </div>
        </Card>

        <Card title={`Leçons (${d.lecons.length})`} sub="Courtes de préférence : 5 à 15 minutes chacune.">
          <ol className="space-y-4">
            {d.lecons.map((l, i) => (
              <li key={l._id || `n${i}`} className="rounded-2xl bg-paper/70 p-4 ring-1 ring-line md:p-5">
                <div className="flex items-start gap-3">
                  <span className="mt-2.5 grid size-7 shrink-0 place-items-center rounded-full bg-royal-600 text-xs font-bold text-white tnum">{i + 1}</span>
                  <div className="grid min-w-0 flex-1 gap-3">
                    <div className="grid gap-3 md:grid-cols-[1fr_auto_7rem]">
                      <Input aria-label={`Titre de la leçon ${i + 1}`} value={l.titre} onChange={(e) => setLecon(i, { titre: e.target.value })} placeholder="Titre de la leçon" />
                      <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-line" role="radiogroup" aria-label="Type de leçon">
                        {TYPES.map((t) => (
                          <button key={t.v} type="button" role="radio" aria-checked={l.type === t.v} onClick={() => setLecon(i, { type: t.v })}
                            className={clsx('inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors', l.type === t.v ? 'bg-ink-900 text-white' : 'text-mute hover:text-ink-900')}>
                            <t.icon className="size-3.5" aria-hidden /> {t.label}
                          </button>
                        ))}
                      </div>
                      <label className="flex items-center gap-2 text-sm text-mute"><Input aria-label="Durée en minutes" inputMode="numeric" className="w-16 text-center" value={String(l.dureeMinutes)} onChange={(e) => setLecon(i, { dureeMinutes: Number(e.target.value.replace(/\D/g, '')) || 0 })} />min</label>
                    </div>
                    {l.type === 'texte' ? (
                      <Textarea aria-label={`Contenu de la leçon ${i + 1}`} className="min-h-36" value={l.contenu || ''} onChange={(e) => setLecon(i, { contenu: e.target.value })} placeholder="Le contenu de la leçon. Une ligne vide = un nouveau paragraphe." />
                    ) : (
                      <div className="grid gap-2">
                        <Uploader kind={l.type} value={l.url || ''} onChange={(u) => setLecon(i, { url: u })} />
                        <Textarea aria-label="Notes de la leçon" className="min-h-20" value={l.contenu || ''} onChange={(e) => setLecon(i, { contenu: e.target.value })} placeholder="Notes affichées sous la vidéo ou le PDF (facultatif)" />
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col gap-1">
                    <Icon label="Monter" disabled={i === 0} onClick={() => up({ lecons: move(d.lecons, i, -1) })}><ArrowUp className="size-4" /></Icon>
                    <Icon label="Descendre" disabled={i === d.lecons.length - 1} onClick={() => up({ lecons: move(d.lecons, i, 1) })}><ArrowDown className="size-4" /></Icon>
                    <Icon label="Supprimer la leçon" danger onClick={() => up({ lecons: d.lecons.filter((_, j) => j !== i) })}><Trash2 className="size-4" /></Icon>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <Button variant="outline" className="mt-4" onClick={() => up({ lecons: [...d.lecons, { titre: '', type: 'texte', contenu: '', dureeMinutes: 10 }] })}><Plus className="size-4" /> Ajouter une leçon</Button>
        </Card>

        <Card title={`Quiz final (${d.quiz.questions.length} question${d.quiz.questions.length > 1 ? 's' : ''})`} sub="Facultatif. Le cours est validé quand toutes les leçons sont faites et que le score atteint le seuil.">
          <label className="mb-5 flex items-center gap-3 text-sm">
            Score minimum pour réussir
            <Input aria-label="Seuil de réussite" inputMode="numeric" className="w-20 text-center" value={String(d.quiz.seuil)} onChange={(e) => up({ quiz: { ...d.quiz, seuil: Math.min(100, Number(e.target.value.replace(/\D/g, '')) || 0) } })} /> %
          </label>
          <ol className="space-y-4">
            {d.quiz.questions.map((q, i) => (
              <li key={q._id || `q${i}`} className="rounded-2xl bg-paper/70 p-4 ring-1 ring-line md:p-5">
                <div className="flex items-start gap-3">
                  <span className="mt-2.5 grid size-7 shrink-0 place-items-center rounded-full bg-white text-xs font-bold ring-1 ring-line tnum">Q{i + 1}</span>
                  <div className="grid min-w-0 flex-1 gap-2">
                    <Input aria-label={`Question ${i + 1}`} value={q.question} onChange={(e) => setQ(i, { question: e.target.value })} placeholder="L’énoncé de la question" />
                    <p className="mt-1 text-xs text-mute">Réponses : cochez la bonne.</p>
                    {q.options.map((o, k) => (
                      <div key={k} className="flex items-center gap-2">
                        <input type="radio" name={`bonne-${i}`} aria-label={`Bonne réponse : ${o || `réponse ${k + 1}`}`} checked={(q.bonne ?? 0) === k} onChange={() => setQ(i, { bonne: k })} className="size-4 accent-[var(--color-ok)]" />
                        <Input aria-label={`Réponse ${k + 1}`} value={o} onChange={(e) => setQ(i, { options: q.options.map((x, j) => (j === k ? e.target.value : x)) })} placeholder={`Réponse ${k + 1}`} className={clsx((q.bonne ?? 0) === k && 'ring-2 ring-ok/40')} />
                        {q.options.length > 2 && <Icon label="Retirer la réponse" danger onClick={() => setQ(i, { options: q.options.filter((_, j) => j !== k), bonne: Math.max(0, (q.bonne ?? 0) - (k < (q.bonne ?? 0) ? 1 : 0)) })}><Trash2 className="size-3.5" /></Icon>}
                      </div>
                    ))}
                    {q.options.length < 5 && <button type="button" className="w-fit text-sm font-semibold text-royal-700 underline" onClick={() => setQ(i, { options: [...q.options, ''] })}>Ajouter une réponse</button>}
                  </div>
                  <Icon label="Supprimer la question" danger onClick={() => up({ quiz: { ...d.quiz, questions: d.quiz.questions.filter((_, j) => j !== i) } })}><Trash2 className="size-4" /></Icon>
                </div>
              </li>
            ))}
          </ol>
          <Button variant="outline" className="mt-4" onClick={() => up({ quiz: { ...d.quiz, questions: [...d.quiz.questions, { question: '', options: ['', '', ''], bonne: 0 }] } })}><Plus className="size-4" /> Ajouter une question</Button>
        </Card>

        <ErrorNote error={err} />
        <Button variant="ghost" className="text-bad" onClick={async () => {
          if (!confirm('Supprimer ce cours et la progression de ses apprenants ?')) return;
          try { await api.del(`/api/cours/${id}`); toast({ tone: 'ok', text: 'Cours supprimé.' }); router.push('/console/cours'); } catch (x) { setErr(x as ApiError); }
        }}><Trash2 className="size-4" /> Supprimer le cours</Button>
      </div>

      <div className={clsx('fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/90 backdrop-blur-xl transition-transform duration-300 lg:left-[260px]', dirty ? 'translate-y-0' : 'translate-y-full')}>
        <div className="flex items-center justify-between gap-4 px-5 py-3 md:px-10">
          <p className="text-sm text-mute">Modifications non enregistrées.</p>
          <Button onClick={() => save()} loading={busy} disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Button>
        </div>
      </div>
    </>
  );
}

function Card({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-6 ring-1 ring-line md:p-8">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {sub && <p className="mt-1 text-sm text-mute">{sub}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Icon({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className={clsx('grid size-9 shrink-0 place-items-center rounded-full text-mute transition-colors disabled:opacity-30', danger ? 'hover:bg-bad/10 hover:text-bad' : 'hover:bg-white hover:text-ink-900')}>
      {children}
    </button>
  );
}

/** Téléverse une image, une vidéo ou un PDF (route /api/cms/media) ; accepte aussi un lien. */
function Uploader({ kind, value, onChange }: { kind: 'image' | 'video' | 'pdf'; value: string; onChange: (u: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const accept = kind === 'image' ? 'image/jpeg,image/png,image/webp' : kind === 'video' ? 'video/mp4,video/webm' : 'application/pdf';
  const send = async (f: File) => {
    setErr(''); setBusy(true);
    try { const fd = new FormData(); fd.append('file', f); const r = await api.post<{ url: string }>('/api/cms/media', fd); onChange(r.url); }
    catch (x) { setErr((x as ApiError).message); } finally { setBusy(false); }
  };
  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
        <Input aria-label="Lien du fichier" value={value} onChange={(e) => onChange(e.target.value)} placeholder={kind === 'video' ? 'Lien d’une vidéo MP4, ou téléversez' : kind === 'pdf' ? 'Lien d’un PDF, ou téléversez' : 'Lien d’une image, ou téléversez'} />
        <Button type="button" variant="outline" className="shrink-0" onClick={() => ref.current?.click()} loading={busy} disabled={busy}>
          {busy ? 'Envoi…' : <>{kind === 'image' ? <ImageIcon className="size-4" /> : <Upload className="size-4" />} Téléverser</>}
        </Button>
        <input ref={ref} type="file" hidden accept={accept} onChange={(e) => { const f = e.target.files?.[0]; if (f) send(f); e.target.value = ''; }} />
      </div>
      {value && kind === 'image' && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={fileUrl(value)} alt="" className="h-28 w-full rounded-xl object-cover ring-1 ring-line" />
      )}
      {value && kind === 'video' && <video src={fileUrl(value)} className="aspect-video w-full rounded-xl bg-ink-950" controls preload="metadata" />}
      {value && kind === 'pdf' && <a href={fileUrl(value)} target="_blank" rel="noreferrer" className="text-sm font-semibold text-royal-700 underline">Ouvrir le PDF</a>}
      {err && <p className="text-sm font-medium text-bad">{err}</p>}
    </div>
  );
}

export default withRouteParams(CoursEditor, '/console/cours/[id]');
