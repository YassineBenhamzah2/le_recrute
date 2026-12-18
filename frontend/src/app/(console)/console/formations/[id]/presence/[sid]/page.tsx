'use client';
import { use } from 'react';
import { withRouteParams } from '@/lib/route-params';
import Link from 'next/link';
import { ArrowLeft, Printer } from 'lucide-react';
import { OrgLogo } from '@/components/site/OrgLogo';
import { Button, Empty, Spinner } from '@/components/ui';
import { useApi } from '@/lib/hooks';
import type { Formation } from '@/lib/modules';
import type { Entreprise } from '@/lib/types';

/** Feuille d'émargement à imprimer pour la session (nom, email, signature). */
function Presence({ params }: { params: Promise<{ id: string; sid: string }> }) {
  const { id, sid } = use(params);
  const { data: f, loading } = useApi<Formation>(`/api/formations/${id}`, [id]);
  if (loading) return <Spinner />;
  const s = f?.sessions.find((x) => x._id === sid);
  if (!f || !s) return <Empty title="Session introuvable" action={<Button href="/console/formations">Retour</Button>} />;
  const org = f.entreprise && typeof f.entreprise === 'object' ? (f.entreprise as Entreprise) : null;
  const rows = [...s.participants, ...Array.from({ length: Math.max(0, Math.min(5, s.places - s.participants.length)) }, () => null)];
  return (
    <>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/console/formations/${id}`} className="inline-flex items-center gap-1.5 text-sm text-mute hover:text-ink-900"><ArrowLeft className="size-4" /> {f.titre}</Link>
        <Button onClick={() => window.print()}><Printer className="size-4" /> Imprimer / PDF</Button>
      </div>
      <article className="print-doc mx-auto max-w-[900px] rounded-2xl bg-white p-8 ring-1 ring-line md:p-12">
        <header className="flex items-start justify-between gap-6 border-b border-line pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-royal-700">Feuille de présence</p>
            <h1 className="mt-2 font-display text-2xl font-semibold">{f.titre}</h1>
            <p className="mt-1 text-sm text-mute">
              {new Date(s.debut).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              {s.lieu ? ` · ${s.lieu}` : ''}{f.formateur ? ` · Formateur : ${f.formateur}` : ''}
            </p>
          </div>
          {org && <OrgLogo e={org} size={48} maxRatio={3} className="shadow-none" />}
        </header>
        <table className="mt-6 w-full border-collapse text-sm">
          <thead><tr className="text-left text-mute"><th className="w-10 py-2 font-medium">#</th><th className="py-2 font-medium">Nom et prénom</th><th className="py-2 font-medium">Email</th><th className="w-48 py-2 font-medium">Signature</th></tr></thead>
          <tbody>
            {rows.map((p, i) => (
              <tr key={i} className="h-14 border-t border-line">
                <td className="tnum text-mute">{i + 1}</td>
                <td className="font-medium">{p?.nom}</td>
                <td className="text-mute">{p?.email}</td>
                <td className="border-l border-line" />
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-8 text-xs text-mute">{s.participants.length} inscrit{s.participants.length > 1 ? 's' : ''} sur {s.places} places.</p>
      </article>
    </>
  );
}

export default withRouteParams(Presence, '/console/formations/[id]/presence/[sid]');
