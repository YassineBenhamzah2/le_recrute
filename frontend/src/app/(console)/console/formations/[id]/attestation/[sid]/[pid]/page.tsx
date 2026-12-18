'use client';
import { use } from 'react';
import { withRouteParams } from '@/lib/route-params';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Certificate } from '@/components/app/Certificate';
import { Button, Empty, Spinner } from '@/components/ui';
import { useApi } from '@/lib/hooks';
import type { Formation } from '@/lib/modules';
import type { Entreprise } from '@/lib/types';

function Attestation({ params }: { params: Promise<{ id: string; sid: string; pid: string }> }) {
  const { id, sid, pid } = use(params);
  const { data: f, loading } = useApi<Formation>(`/api/formations/${id}`, [id]);
  if (loading) return <Spinner />;
  const s = f?.sessions.find((x) => x._id === sid);
  const p = s?.participants.find((x) => x._id === pid);
  if (!f || !s || !p) return <Empty title="Attestation introuvable" action={<Button href="/console/formations">Retour</Button>} />;
  if (p.present !== true) return <Empty title="Présence non confirmée" action={<Button href={`/console/formations/${id}`}>Noter la présence</Button>}>L’attestation se délivre une fois la présence confirmée.</Empty>;
  const org = f.entreprise && typeof f.entreprise === 'object' ? (f.entreprise as Entreprise) : null;
  const d = new Date(s.debut);
  return (
    <>
      <Link href={`/console/formations/${id}`} className="no-print mb-4 inline-flex items-center gap-1.5 text-sm text-mute hover:text-ink-900"><ArrowLeft className="size-4" /> {f.titre}</Link>
      <Certificate
        kind="Attestation de présence"
        name={p.nom}
        org={org}
        reference={`TMS-${s._id.slice(-6).toUpperCase()}-${p._id.slice(-4).toUpperCase()}`}
        date={new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
        body={<>a suivi la formation <strong>« {f.titre} »</strong>{f.formateur ? <>, animée par {f.formateur},</> : ''} le {d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}{s.lieu ? <> à {s.lieu}</> : ''}, d’une durée de {f.dureeHeures} heure{f.dureeHeures > 1 ? 's' : ''}.</>}
      />
    </>
  );
}

export default withRouteParams(Attestation, '/console/formations/[id]/attestation/[sid]/[pid]');
