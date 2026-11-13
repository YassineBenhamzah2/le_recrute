'use client';
import { useMemo } from 'react';
import { useApi } from './hooks';
import { isOpen } from './format';
import type { Entreprise, Offre } from './types';

export function usePublicData() {
  const offres = useApi<Offre[]>('/api/offres');
  const ents = useApi<Entreprise[]>('/api/entreprises');
  const open = useMemo(() => {
    const now = Date.now();
    return (offres.data || [])
      .filter((o) => isOpen(o, now))
      .sort((a, b) => (a.dateLimite ? new Date(a.dateLimite).getTime() : Infinity) - (b.dateLimite ? new Date(b.dateLimite).getTime() : Infinity));
  }, [offres.data]);
  return { all: offres.data || [], open, entreprises: ents.data || [], loading: offres.loading, error: offres.error, reload: offres.reload };
}
