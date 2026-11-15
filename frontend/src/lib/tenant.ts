'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { api } from './api';
import type { Entreprise, Offre } from './types';

/**
 * Mode « une seule institution » (SaaS vendu à un client).
 *
 * Ordre de priorité :
 *  1. NEXT_PUBLIC_TENANT (au build) : verrouille un déploiement sur un client ;
 *  2. ?tenant=ABB dans l'adresse (démo, pour l'onglet ; ?tenant= le retire) ;
 *  3. le choix fait dans la console : CMS → « Institution active » (/api/cms/site).
 * Sans rien : portail national multi-institutions.
 */
const ENV = (process.env.NEXT_PUBLIC_TENANT || '').trim();
export const TENANT_LOCKED = !!ENV;
const KEY = 'meritia.tenant';
const CMS_KEY = 'meritia.tenant.cms';

let current: string | null = null;
let fromCms: string | null = null;
let asked = false;
const subs = new Set<() => void>();

function sessionValue(): string | null {
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.has('tenant')) {
      const v = (q.get('tenant') || '').trim();
      if (v) sessionStorage.setItem(KEY, v);
      else sessionStorage.setItem(KEY, '-');
    }
    const v = sessionStorage.getItem(KEY);
    return v === null ? null : v === '-' ? '' : v;
  } catch {
    return null;
  }
}

/** Relit le choix de la console (après un enregistrement dans le CMS, par exemple). */
export function refreshTenant() {
  if (ENV || typeof window === 'undefined') return;
  asked = true;
  api
    .get<{ data?: { tenant?: string } }>('/api/cms/site')
    .then((r) => {
      fromCms = (r?.data?.tenant || '').trim();
      try { localStorage.setItem(CMS_KEY, fromCms); } catch { /* stockage indisponible */ }
      const next = sessionValue() ?? fromCms;
      if (next !== current) { current = next; subs.forEach((f) => f()); }
    })
    .catch(() => {});
}

function read(): string {
  if (current !== null) return current;
  if (ENV || typeof window === 'undefined') return (current = ENV);
  const s = sessionValue();
  if (fromCms === null) {
    try { fromCms = localStorage.getItem(CMS_KEY); } catch { fromCms = null; }
  }
  current = s ?? fromCms ?? '';
  if (!asked) queueMicrotask(refreshTenant);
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
