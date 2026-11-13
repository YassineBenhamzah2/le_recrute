'use client';
import { useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { PageHead } from '@/components/app/ConsoleShell';
import { Badge, Button, Empty, ErrorNote, Segmented, Skeleton, useToast } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { ROLE_LABEL, roleOf } from '@/lib/auth';
import { useApi } from '@/lib/hooks';
import { entNom, fmtDate } from '@/lib/format';
import type { Entreprise, User } from '@/lib/types';

const TONE = { admin: 'royal', maitreOuvrage: 'signal', controleur: 'ok', candidat: 'neutral' } as const;

export default function UtilisateursPage() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useApi<User[]>('/api/users');
  const ents = useApi<Entreprise[]>('/api/entreprises');
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'all' | 'staff' | 'candidat'>('staff');
  const [busy, setBusy] = useState<string | null>(null);
  const entName = (id: unknown) => entNom(id) || ents.data?.find((e) => e._id === id)?.nom || '';
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (data || [])
      .filter((u) => tab === 'all' || (tab === 'candidat' ? roleOf(u) === 'candidat' : roleOf(u) !== 'candidat'))
      .filter((u) => !s || `${u.prenom} ${u.nom} ${u.email} ${u.cni}`.toLowerCase().includes(s))
      .slice(0, 200);
  }, [data, q, tab]);
  const counts = useMemo(() => ({ staff: (data || []).filter((u) => roleOf(u) !== 'candidat').length, candidat: (data || []).filter((u) => roleOf(u) === 'candidat').length }), [data]);

  const grant = async (u: User, k: 'isController' | 'isMaitreOuvrage' | 'isAdmin') => {
    const label = { isController: 'contrôleur', isMaitreOuvrage: 'maître d’ouvrage', isAdmin: 'administrateur' }[k];
    if (!window.confirm(`Donner le rôle ${label} à ${u.prenom} ${u.nom} ? Ce rôle ne pourra pas être retiré depuis l’interface.`)) return;
    setBusy(u._id);
    try {
      await api.put(`/api/users/${u._id}`, { [k]: true });
      setData((l) => (l || []).map((x) => (x._id === u._id ? { ...x, [k]: true } : x)));
      toast({ tone: 'ok', text: `${u.prenom} ${u.nom} est maintenant ${label}.` });
    } catch (x) { toast({ tone: 'bad', text: (x as ApiError).message }); } finally { setBusy(null); }
  };

  return (
    <>
      <PageHead title="Utilisateurs" sub="Les rôles se cumulent. Un compte institutionnel ne peut plus déposer de candidature." />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented value={tab} onChange={setTab} options={[{ value: 'staff', label: 'Équipes', count: counts.staff }, { value: 'candidat', label: 'Candidats', count: counts.candidat }, { value: 'all', label: 'Tous' }]} />
        <label className="relative"><span className="sr-only">Rechercher</span><Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-mute" aria-hidden /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, email, CIN…" className="field h-10 min-h-0 w-64 rounded-full py-0 pl-10 text-sm" /></label>
      </div>
      <ErrorNote error={error} onRetry={reload} />
      <div className="mt-5 overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="border-b border-line bg-paper/60 text-left text-xs text-mute"><tr><th className="px-4 py-3 font-semibold">Nom</th><th className="px-4 py-3 font-semibold">Rôle</th><th className="px-4 py-3 font-semibold">Institution</th><th className="px-4 py-3 font-semibold">Créé le</th><th className="px-4 py-3 text-right font-semibold">Attribuer un rôle</th></tr></thead>
            <tbody className="divide-y divide-line">
              {loading && Array.from({ length: 5 }).map((_, i) => <tr key={i}><td colSpan={5} className="px-4 py-3"><Skeleton className="h-8" /></td></tr>)}
              {list.map((u) => {
                const r = roleOf(u)!;
                return (
                  <tr key={u._id}>
                    <td className="px-4 py-3"><span className="block font-medium">{u.prenom} {u.nom}</span><span className="text-xs text-mute">{u.email}</span></td>
                    <td className="px-4 py-3"><Badge tone={TONE[r]}>{ROLE_LABEL[r]}</Badge></td>
                    <td className="max-w-56 truncate px-4 py-3 text-mute">{entName(u.entreprise) || '—'}</td>
                    <td className="px-4 py-3 text-mute tnum">{fmtDate(u.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        {!u.isController && <Button size="sm" variant="outline" loading={busy === u._id} onClick={() => grant(u, 'isController')}>Contrôleur</Button>}
                        {!u.isMaitreOuvrage && <Button size="sm" variant="outline" loading={busy === u._id} onClick={() => grant(u, 'isMaitreOuvrage')}>RH</Button>}
                        {!u.isAdmin && <Button size="sm" variant="ghost" loading={busy === u._id} onClick={() => grant(u, 'isAdmin')}>Admin</Button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!loading && !list.length && <Empty icon={Users} title="Aucun utilisateur trouvé" />}
      </div>
    </>
  );
}
