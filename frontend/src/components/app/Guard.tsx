'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { homeFor, useAuth } from '@/lib/auth';
import { Spinner } from '@/components/ui';

type Role = 'candidat' | 'admin' | 'maitreOuvrage' | 'controleur';

/** Garde côté client : même logique que l'ancien ProtectedRoute (allowedRoles). Le backend reste l'autorité. */
export function Guard({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user, ready, role } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const ok = !!user && !!role && roles.includes(role);
  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace(`/connexion?next=${encodeURIComponent(path)}`);
    else if (!ok) router.replace(homeFor(user));
  }, [ready, user, ok, router, path]);
  if (!ready || !ok) return <div className="grid min-h-dvh place-items-center"><Spinner label="Vérification de votre accès…" /></div>;
  return <>{children}</>;
}
