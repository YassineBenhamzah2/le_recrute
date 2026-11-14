'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { api } from './api';
import type { Entreprise, Offre } from './types';

/**
 * Mode « une seule institution » (SaaS vendu à un client).
 *
 * En production : NEXT_PUBLIC_TENANT=ABB (sigle ou _id de l'entreprise) au build/déploiement de ce client.
 * Tout le site devient alors celui de l'institution : son logo, ses seuls concours, plus d'annuaire.
 * Sans la variable : portail national multi-institutions.
 *
 * Démo (seulement si la variable n'est pas fixée) : ?tenant=ABB active le mode pour l'onglet, ?tenant= le retire.
 */
const ENV = (process.env.NEXT_PUBLIC_TENANT || '').trim();
const KEY = 'meritia.tenant';

let current: string | null = null;
const subs = new Set<() => void>();

function read(): string {
  if (current !== null) return current;
  if (ENV || typeof window === 'undefined') return (current = ENV);
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.has('tenant')) {
      const v = (q.get('tenant') || '').trim();
      if (v) sessionStorage.setItem(KEY, v);
      else sessionStorage.removeItem(KEY);
    }
    current = sessionStorage.getItem(KEY) || '';
  } catch {
    current = '';
  }
  return current;
}

export function useTenantKey(): string {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => subs.delete(cb); },
    read,
    () => ENV
  );
}

let orgs: Promise<Entreprise[]> | null = null;
function loadOrgs() {
  orgs ||= api.get<Entreprise[]>('/api/entreprises').catch(() => { orgs = null; return []; });
  return orgs;
}

export const matchTenant = (e: Pick<Entreprise, '_id' | 'sigle'>, key: string) =>
  !!key && (e._id === key || e.sigle?.toLowerCase() === key.toLowerCase());

export const offreOrgId = (o: Offre) => (typeof o.entreprise === 'object' && o.entreprise ? o.entreprise._id : (o.entreprise as string)) || '';

/** L'institution cliente, ou null en mode portail national. */
export function useTenant() {
  const key = useTenantKey();
  const [tenant, setTenant] = useState<Entreprise | null>(null);
  const [ready, setReady] = useState(!key);
  useEffect(() => {
    if (!key) { setTenant(null); setReady(true); return; }
    let alive = true;
    loadOrgs().then((l) => { if (alive) { setTenant(l.find((e) => matchTenant(e, key)) || null); setReady(true); } });
    return () => { alive = false; };
  }, [key]);
  return { key, tenant, ready, single: !!key };
}
