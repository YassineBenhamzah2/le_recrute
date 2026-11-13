'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import type { SessionUser, User } from './types';

type Role = 'candidat' | 'admin' | 'maitreOuvrage' | 'controleur';

export function roleOf(u?: Pick<User, 'isAdmin' | 'isController' | 'isMaitreOuvrage'> | null): Role | null {
  if (!u) return null;
  if (u.isAdmin) return 'admin';
  if (u.isMaitreOuvrage) return 'maitreOuvrage';
  if (u.isController) return 'controleur';
  return 'candidat';
}
export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Administrateur',
  maitreOuvrage: "Maître d'ouvrage (RH)",
  controleur: 'Commission de contrôle',
  candidat: 'Candidat',
};
export function homeFor(u?: User | null) {
  const r = roleOf(u);
  return r === 'candidat' ? '/espace' : r === 'controleur' ? '/console/controle' : r ? '/console' : '/connexion';
}

interface Ctx {
  user: SessionUser | null;
  ready: boolean;
  role: Role | null;
  login: (email: string, mdp: string) => Promise<SessionUser>;
  register: (data: Record<string, unknown>) => Promise<SessionUser>;
  setSession: (u: Partial<SessionUser>) => void;
  logout: () => void;
}
const AuthCtx = createContext<Ctx | null>(null);
const KEY = 'userInfo'; // même clé que l'ancien frontend : les sessions existantes restent valides

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setUser(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  const persist = useCallback((u: SessionUser | null) => {
    setUser(u);
    try {
      if (u) localStorage.setItem(KEY, JSON.stringify(u));
      else localStorage.removeItem(KEY);
    } catch {}
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      user,
      ready,
      role: roleOf(user),
      login: async (email, mdp) => {
        const u = await api.post<SessionUser>('/api/users/login', { email, mdp });
        persist(u);
        return u;
      },
      register: async (data) => {
        const u = await api.post<SessionUser>('/api/users/register', data);
        persist(u);
        return u;
      },
      setSession: (patch) => {
        if (!user) return;
        persist({ ...user, ...patch, token: patch.token || user.token, entreprise: patch.entreprise ?? user.entreprise });
      },
      logout: () => persist(null),
    }),
    [user, ready, persist],
  );
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const c = useContext(AuthCtx);
  if (!c) throw new Error('useAuth hors AuthProvider');
  return c;
}
