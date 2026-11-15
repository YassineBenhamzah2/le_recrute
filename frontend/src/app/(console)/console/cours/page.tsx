'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, CheckCircle2, GraduationCap, Plus } from 'lucide-react';
import { PageHead } from '@/components/app/ConsoleShell';
import { Badge, Button, Empty, ErrorNote, Segmented, Skeleton, useToast } from '@/components/ui';
import { api, ApiError, fileUrl } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import type { Cours, SuiviLigne } from '@/lib/modules';

export default function CoursPage() {
  const router = useRouter();
  const toast = useToast();
  const list = useApi<Cours[]>('/api/cours');
  const suivi = useApi<SuiviLigne[]>('/api/cours/suivi');
  const [view, setView] = useState<'cours' | 'suivi'>('cours');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);

  const stats = useMemo(() => {
    const m: Record<string, { n: number; done: number }> = {};
    for (const l of suivi.data || []) { m[l.cours._id] ||= { n: 0, done: 0 }; m[l.cours._id].n++; if (l.termineLe) m[l.cours._id].done++; }
    return m;
  }, [suivi.data]);

  const create = async () => {
    setBusy(true); setErr(null);
    try {
      const c = await api.post<Cours>('/api/cours', { titre: 'Nouveau cours', lecons: [{ titre: 'Introduction', type: 'texte', contenu: '', dureeMinutes: 10 }], quiz: { seuil: 70, questions: [] } });
      toast({ tone: 'ok', text: 'Cours créé en brouillon.' });
      router.push(`/console/cours/${c._id}`);
    } catch (x) { setErr(x as ApiError); setBusy(false); }
  };

  return (
    <>
      <PageHead
        title="Cours en ligne"
        sub="Des leçons (texte, vidéo, PDF) et un quiz final. Les candidats et nouvelles recrues les suivent depuis leur espace ; vous suivez leur progression ici."
        actions={<Button onClick={create} loading={busy} disabled={busy}><Plus className="size-4" /> Nouveau cours</Button>}
      />
      <ErrorNote error={err || list.error} onRetry={list.reload} />
      <div className="mb-6">
        <Segmented value={view} onChange={setView} options={[{ value: 'cours', label: 'Cours', count: list.data?.length }, { value: 'suivi', label: 'Suivi des apprenants', count: suivi.data?.length }]} />
      </div>

      {view === 'cours' && (
        list.loading ? (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}</div>
        ) : !list.data?.length ? (
          <Empty icon={GraduationCap} title="Aucun cours pour le moment" action={<Button onClick={create}>Créer le premier cours</Button>}>Un cours = des leçons courtes et un quiz. Publiez-le quand il est prêt.</Empty>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {list.data.map((c) => {
              const st = stats[c._id] || { n: 0, done: 0 };
              const minutes = c.lecons.reduce((n, l) => n + (l.dureeMinutes || 0), 0);
              return (
                <li key={c._id}>
                  <Link href={`/console/cours/${c._id}`} className="flex h-full flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-line transition-shadow hover:shadow-[0_12px_30px_-18px_rgba(3,6,26,.35)]">
                    <span className="relative block aspect-[16/7] bg-ink-900">
                      {c.couverture ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={fileUrl(c.couverture)} alt="" className="size-full object-cover" />
                      ) : (
                        <span className="grid size-full place-items-center bg-[radial-gradient(80%_120%_at_100%_0%,#2347e0,#060b24_70%)] text-white/70"><BookOpen className="size-8" aria-hidden /></span>
                      )}
                      <Badge tone={c.publie ? 'ok' : 'neutral'} className="absolute left-3 top-3">{c.publie ? 'Publié' : 'Brouillon'}</Badge>
                    </span>
                    <span className="flex flex-1 flex-col p-5">
                      {c.theme && <span className="text-xs text-mute">{c.theme}</span>}
                      <span className="mt-1 font-display text-lg font-semibold leading-snug">{c.titre}</span>
                      <span className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-sm text-mute">
                        <span className="tnum"><strong className="text-ink-900">{c.lecons.length}</strong> leçon{c.lecons.length > 1 ? 's' : ''}</span>
                        <span className="tnum"><strong className="text-ink-900">{minutes}</strong> min</span>
                        <span className="tnum"><strong className="text-ink-900">{c.quiz?.questions?.length || 0}</strong> question{(c.quiz?.questions?.length || 0) > 1 ? 's' : ''}</span>
                        <span className="tnum"><strong className="text-ink-900">{st.n}</strong> apprenant{st.n > 1 ? 's' : ''}{st.done ? ` · ${st.done} terminé${st.done > 1 ? 's' : ''}` : ''}</span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )
      )}

      {view === 'suivi' && (
        suivi.loading ? <Skeleton className="h-64 rounded-2xl" /> : !suivi.data?.length ? (
          <Empty icon={GraduationCap} title="Personne n’a encore commencé de cours">La progression apparaît ici dès la première leçon terminée.</Empty>
        ) : (
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="border-b border-line text-left text-mute"><th className="px-5 py-3 font-medium">Apprenant</th><th className="px-5 py-3 font-medium">Cours</th><th className="px-5 py-3 font-medium">Progression</th><th className="px-5 py-3 font-medium">Quiz</th><th className="px-5 py-3 font-medium">Statut</th></tr></thead>
              <tbody>
                {[...suivi.data].sort((a, b) => +new Date(b.majLe) - +new Date(a.majLe)).map((l) => (
                  <tr key={l._id} className="border-b border-line last:border-0">
                    <td className="px-5 py-3"><span className="block font-medium">{l.user ? `${l.user.prenom} ${l.user.nom}` : 'Compte supprimé'}</span><span className="text-xs text-mute">{l.user?.email}</span></td>
                    <td className="px-5 py-3">{l.cours.titre}</td>
                    <td className="px-5 py-3">
                      <span className="flex items-center gap-3"><span className="h-1.5 w-28 overflow-hidden rounded-full bg-paper-2"><span className="block h-full rounded-full bg-royal-500" style={{ width: `${l.pourcentage}%` }} /></span><span className="tnum">{l.pourcentage} %</span></span>
                    </td>
                    <td className="px-5 py-3 tnum">{l.quizScore === null ? '—' : `${l.quizScore} %`}</td>
                    <td className="px-5 py-3">{l.termineLe ? <Badge tone="ok"><CheckCircle2 className="size-3" /> Terminé le {new Date(l.termineLe).toLocaleDateString('fr-FR')}</Badge> : <Badge tone="royal">En cours</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </>
  );
}
