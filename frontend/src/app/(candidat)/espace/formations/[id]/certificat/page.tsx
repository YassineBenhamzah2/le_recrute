'use client';
import { use } from 'react';
import { withRouteParams } from '@/lib/route-params';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Certificate } from '@/components/app/Certificate';
import { Button, Empty, Spinner } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/hooks';
import type { Cours, Progression } from '@/lib/modules';
import type { Entreprise } from '@/lib/types';

function Certificat({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const c = useApi<Cours>(`/api/cours/${id}`, [id]);
  const p = useApi<Progression>(`/api/cours/${id}/progression`, [id]);
  if (c.loading || p.loading) return <Spinner />;
  if (!c.data || !p.data) return <Empty title="Cours introuvable" action={<Button href="/espace/formations">Mes formations</Button>} />;
  if (!p.data.termineLe) return <Empty title="Cours pas encore validé" action={<Button href={`/espace/formations/${id}`}>Continuer le cours</Button>}>Le certificat est disponible une fois toutes les leçons faites et le quiz réussi.</Empty>;
  const org = c.data.entreprise && typeof c.data.entreprise === 'object' ? (c.data.entreprise as Entreprise) : null;
  const minutes = c.data.lecons.reduce((n, l) => n + (l.dureeMinutes || 0), 0);
  return (
    <>
      <Link href={`/espace/formations/${id}`} className="no-print mb-4 inline-flex items-center gap-1.5 text-sm text-mute hover:text-ink-900"><ArrowLeft className="size-4" /> {c.data.titre}</Link>
      <Certificate
        kind="Certificat de réussite"
        name={`${user?.prenom || ''} ${user?.nom || ''}`.trim()}
        org={org}
        reference={`LMS-${id.slice(-6).toUpperCase()}-${(p.data._id || '').slice(-4).toUpperCase()}`}
        date={new Date(p.data.termineLe).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
        body={<>a suivi et validé le cours en ligne <strong>« {c.data.titre} »</strong> ({c.data.lecons.length} leçon{c.data.lecons.length > 1 ? 's' : ''}, {minutes} minutes){p.data.quizScore !== null ? <>, avec un score de {p.data.quizScore} % au quiz final</> : ''}.</>}
      />
    </>
  );
}

export default withRouteParams(Certificat, '/espace/formations/[id]/certificat');
