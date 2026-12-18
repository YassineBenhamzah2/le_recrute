'use client';
import { use, useEffect, useState } from 'react';
import { withRouteParams } from '@/lib/route-params';
import Link from 'next/link';
import { clsx } from 'clsx';
import { ArrowLeft, ArrowRight, Award, Check, CheckCircle2, FileText, ListChecks, PlayCircle, Type } from 'lucide-react';
import { Button, Empty, ErrorNote, Spinner } from '@/components/ui';
import { api, ApiError, fileUrl } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { coursPourcentage, type Cours, type Progression } from '@/lib/modules';

type QuizResult = { score: number; bonnes: number; total: number; seuil: number; reussi: boolean; progression: Progression };
const ICON = { texte: Type, video: PlayCircle, pdf: FileText };

function CoursPlayer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: c, loading, error } = useApi<Cours>(`/api/cours/${id}`, [id]);
  const prog = useApi<Progression>(`/api/cours/${id}/progression`, [id]);
  const [p, setP] = useState<Progression | null>(null);
  const [step, setStep] = useState<number | 'quiz' | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);

  useEffect(() => { if (prog.data) setP(prog.data); }, [prog.data]);
  // reprendre là où on s'était arrêté
  useEffect(() => {
    if (!c || !p || step !== null) return;
    const done = new Set(p.leconsTerminees);
    const next = c.lecons.findIndex((l) => !done.has(l._id!));
    setStep(next >= 0 ? next : c.quiz.questions.length ? 'quiz' : 0);
  }, [c, p, step]);

  if (loading || prog.loading || step === null) return error ? <Empty title="Cours introuvable" action={<Button href="/espace/formations">Mes formations</Button>} /> : <Spinner />;
  if (!c || !p) return <Empty title="Cours introuvable" action={<Button href="/espace/formations">Mes formations</Button>} />;

  const done = new Set(p.leconsTerminees);
  const pct = coursPourcentage(c, p);
  const hasQuiz = c.quiz.questions.length > 0;
  const allLessons = c.lecons.every((l) => done.has(l._id!));
  const finished = !!p.termineLe;

  const terminer = async (i: number) => {
    setBusy(true); setErr(null);
    try {
      const np = await api.post<Progression>(`/api/cours/${id}/lecons/${c.lecons[i]._id}/terminer`);
      setP(np);
      setStep(i + 1 < c.lecons.length ? i + 1 : hasQuiz ? 'quiz' : i);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (x) { setErr(x as ApiError); } finally { setBusy(false); }
  };

  const envoyer = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await api.post<QuizResult>(`/api/cours/${id}/quiz`, { reponses: answers });
      setResult(r); setP(r.progression);
    } catch (x) { setErr(x as ApiError); } finally { setBusy(false); }
  };

  const l = typeof step === 'number' ? c.lecons[step] : null;

  return (
    <>
      <Link href="/espace/formations" className="inline-flex items-center gap-1.5 text-sm text-mute hover:text-ink-900"><ArrowLeft className="size-4" /> Mes formations</Link>
      <div className="mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          {c.theme && <p className="text-sm text-mute">{c.theme}</p>}
          <h1 className="mt-1 font-display text-[clamp(1.8rem,3.6vw,2.8rem)] font-semibold leading-tight">{c.titre}</h1>
        </div>
        <div className="w-full max-w-xs">
          <div className="flex justify-between text-sm"><span className="text-mute">Progression</span><span className="font-semibold tnum">{pct} %</span></div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper-2"><div className={clsx('h-full rounded-full transition-[width] duration-500', finished ? 'bg-ok' : 'bg-royal-500')} style={{ width: `${pct}%` }} /></div>
        </div>
      </div>

      {finished && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#e7f6ef] p-5 ring-1 ring-[#bfe6d3]">
          <p className="flex items-center gap-2 font-semibold text-ok"><CheckCircle2 className="size-5" aria-hidden /> Cours validé le {new Date(p.termineLe!).toLocaleDateString('fr-FR')}{p.quizScore !== null ? ` · quiz ${p.quizScore} %` : ''}</p>
          <Button href={`/espace/formations/${id}/certificat`}><Award className="size-4" /> Mon certificat</Button>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
        {/* Sommaire */}
        <nav aria-label="Sommaire du cours" className="lg:sticky lg:top-24 lg:self-start">
          <ol className="space-y-1">
            {c.lecons.map((x, i) => {
              const Ic = ICON[x.type];
              const ok = done.has(x._id!);
              return (
                <li key={x._id}>
                  <button type="button" onClick={() => { setStep(i); setResult(null); }} aria-current={step === i ? 'step' : undefined}
                    className={clsx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors', step === i ? 'bg-white font-semibold ring-1 ring-line' : 'text-ink-800 hover:bg-white/70')}>
                    <span className={clsx('grid size-6 shrink-0 place-items-center rounded-full text-[0.7rem] font-bold', ok ? 'bg-ok text-white' : 'bg-paper-2 text-mute')}>{ok ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{x.titre}</span>
                    <Ic className="size-3.5 shrink-0 text-mute" aria-hidden />
                  </button>
                </li>
              );
            })}
            {hasQuiz && (
              <li>
                <button type="button" onClick={() => setStep('quiz')} aria-current={step === 'quiz' ? 'step' : undefined}
                  className={clsx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors', step === 'quiz' ? 'bg-white font-semibold ring-1 ring-line' : 'text-ink-800 hover:bg-white/70')}>
                  <span className={clsx('grid size-6 shrink-0 place-items-center rounded-full', p.quizScore !== null && p.quizScore >= c.quiz.seuil ? 'bg-ok text-white' : 'bg-paper-2 text-mute')}><ListChecks className="size-3.5" aria-hidden /></span>
                  Quiz final
                </button>
              </li>
            )}
          </ol>
        </nav>

        {/* Contenu */}
        <article className="min-w-0 rounded-3xl bg-white p-6 ring-1 ring-line md:p-10">
          {l && typeof step === 'number' && (
            <>
              <p className="text-sm text-mute">Leçon {step + 1} sur {c.lecons.length} · {l.dureeMinutes} min</p>
              <h2 className="mt-1 font-display text-2xl font-semibold md:text-3xl">{l.titre}</h2>
              {l.type === 'video' && l.url && <video key={l.url} src={fileUrl(l.url)} controls playsInline preload="metadata" className="mt-6 aspect-video w-full rounded-2xl bg-ink-950" />}
              {l.type === 'pdf' && l.url && (
                <div className="mt-6">
                  <iframe title={l.titre} src={fileUrl(l.url)} className="h-[70vh] w-full rounded-2xl ring-1 ring-line" />
                  <a href={fileUrl(l.url)} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-royal-700 underline">Ouvrir le PDF dans un nouvel onglet</a>
                </div>
              )}
              {l.contenu && (
                <div className="mt-6 max-w-[68ch] space-y-4 text-[1.04rem] leading-relaxed text-ink-800">
                  {l.contenu.split(/\n\s*\n/).map((para, k) => <p key={k} className="whitespace-pre-line">{para}</p>)}
                </div>
              )}
              <ErrorNote error={err} />
              <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
                {done.has(l._id!) ? <p className="flex items-center gap-2 text-sm font-medium text-ok"><CheckCircle2 className="size-4" aria-hidden /> Leçon terminée</p> : <span />}
                {done.has(l._id!) ? (
                  step + 1 < c.lecons.length ? <Button onClick={() => setStep(step + 1)}>Leçon suivante <ArrowRight className="size-4" /></Button>
                    : hasQuiz ? <Button onClick={() => setStep('quiz')}>Passer au quiz <ArrowRight className="size-4" /></Button> : null
                ) : (
                  <Button onClick={() => terminer(step)} loading={busy} disabled={busy}>{busy ? 'Enregistrement…' : <>J’ai terminé cette leçon <Check className="size-4" /></>}</Button>
                )}
              </div>
            </>
          )}

          {step === 'quiz' && (
            <>
              <p className="text-sm text-mute">{c.quiz.questions.length} question{c.quiz.questions.length > 1 ? 's' : ''} · réussite à partir de {c.quiz.seuil} %</p>
              <h2 className="mt-1 font-display text-2xl font-semibold md:text-3xl">Quiz final</h2>
              {!allLessons && <p className="mt-4 rounded-xl bg-[#fff4dc] px-4 py-3 text-sm text-[#8a5600]">Terminez d’abord toutes les leçons : le cours n’est validé qu’avec les leçons et le quiz.</p>}
              {result ? (
                <div className="mt-8 text-center">
                  <p className={clsx('font-display text-7xl font-semibold tnum', result.reussi ? 'text-ok' : 'text-bad')}>{result.score} %</p>
                  <p className="mt-2 text-mute">{result.bonnes} bonne{result.bonnes > 1 ? 's' : ''} réponse{result.bonnes > 1 ? 's' : ''} sur {result.total}</p>
                  <p className="mt-4 font-semibold">{result.reussi ? (result.progression.termineLe ? 'Bravo, le cours est validé.' : 'Quiz réussi. Terminez les leçons restantes pour valider le cours.') : `Il faut ${result.seuil} % pour réussir. Relisez les leçons et réessayez.`}</p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {result.progression.termineLe && <Button href={`/espace/formations/${id}/certificat`}><Award className="size-4" /> Mon certificat</Button>}
                    {!result.reussi && <Button variant="outline" onClick={() => { setResult(null); setAnswers([]); }}>Réessayer</Button>}
                  </div>
                </div>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); envoyer(); }} className="mt-6 space-y-6">
                  {c.quiz.questions.map((q, i) => (
                    <fieldset key={q._id || i} className="rounded-2xl bg-paper/70 p-5 ring-1 ring-line">
                      <legend className="sr-only">Question {i + 1}</legend>
                      <p className="font-semibold"><span className="mr-2 text-royal-600 tnum">{i + 1}.</span>{q.question}</p>
                      <div className="mt-3 grid gap-2">
                        {q.options.map((o, k) => (
                          <label key={k} className={clsx('flex cursor-pointer items-center gap-3 rounded-xl bg-white px-4 py-3 text-sm ring-1 transition-colors', answers[i] === k ? 'ring-2 ring-royal-500' : 'ring-line hover:ring-royal-200')}>
                            <input type="radio" name={`q${i}`} checked={answers[i] === k} onChange={() => setAnswers((a) => { const n = [...a]; n[i] = k; return n; })} className="size-4 accent-[var(--color-royal-600)]" />
                            {o}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                  <ErrorNote error={err} />
                  <Button type="submit" size="lg" loading={busy} disabled={busy || answers.filter((x) => x !== undefined).length < c.quiz.questions.length}>
                    {busy ? 'Correction…' : 'Valider mes réponses'}
                  </Button>
                </form>
              )}
            </>
          )}
        </article>
      </div>
    </>
  );
}

export default withRouteParams(CoursPlayer, '/espace/formations/[id]');
