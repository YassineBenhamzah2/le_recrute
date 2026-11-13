'use client';
import { useMemo } from 'react';
import { useApi } from './hooks';
import { useAuth } from './auth';
import type { Candidature, Offre } from './types';

const idOf = (x: unknown) => (x && typeof x === 'object' ? (x as { _id: string })._id : (x as string) || '');

/** Candidatures et concours dans le périmètre du compte (le backend scope déjà les candidatures par institution). */
export function useScope() {
  const { user, role } = useAuth();
  const cands = useApi<Candidature[]>(role === 'controleur' ? null : '/api/candidatures', [user?._id]);
  const offres = useApi<Offre[]>('/api/offres');
  const entId = idOf(user?.entreprise);
  const myOffres = useMemo(() => (offres.data || []).filter((o) => role === 'admin' || !entId || idOf(o.entreprise) === entId), [offres.data, role, entId]);
  return { cands, offres, myOffres, entId, role };
}
export { idOf };
