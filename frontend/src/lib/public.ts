'use client';
import { useMemo } from 'react';
import { useApi } from './hooks';
import { isOpen } from './format';
import { matchTenant, offreOrgId, useTenantKey } from './tenant';
import type { Entreprise, Offre } from './types';

export function usePublicData() {
  const offres = useApi<Offre[]>('/api/offres');
  const ents = useApi<Entreprise[]>('/api/entreprises');
  const key = useTenantKey();
  // mode une seule institution : on ne garde que ses concours
  const entreprises = useMemo(() => (key ? (ents.data || []).filter((e) => matchTenant(e, key)) : ents.data || []), [ents.data, key]);
  const all = useMemo(() => {
    const list = offres.data || [];
    if (!key) return list;
    const ids = new Set(entreprises.map((e) => e._id));
    return list.filter((o) => ids.has(offreOrgId(o)) || o.entrepriseSigle?.toLowerCase() === key.toLowerCase());
  }, [offres.data, entreprises, key]);
  const open = useMemo(() => {
    const now = Date.now();
    return all
      .filter((o) => isOpen(o, now))
      .sort((a, b) => (a.dateLimite ? new Date(a.dateLimite).getTime() : Infinity) - (b.dateLimite ? new Date(b.dateLimite).getTime() : Infinity));
  }, [all]);
  return {
    all,
    open,
    entreprises,
    tenant: key ? entreprises[0] : undefined,
    loading: offres.loading || (!!key && ents.loading),
    error: offres.error,
    reload: offres.reload,
  };
}
