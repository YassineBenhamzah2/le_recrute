'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FlaskConical, X } from 'lucide-react';
import { IS_DEMO } from '@/lib/api';
import { homeFor, useAuth } from '@/lib/auth';

const ACCOUNTS = [
  ['candidat@demo.ma', 'Candidat'],
  ['rh@demo.ma', "Maître d'ouvrage"],
  ['controle@demo.ma', 'Contrôleur'],
  ['admin@demo.ma', 'Administrateur'],
] as const;

/** Visible uniquement en mode démo : rappelle que les données sont des exemples et ouvre les comptes de test. */
export function DemoBar() {
  const [open, setOpen] = useState(false);
  const { login, logout } = useAuth();
  const router = useRouter();
  if (!IS_DEMO) return null;
  return (
    <div className="no-print fixed bottom-4 right-4 z-[70] flex flex-col items-end">
      {open && (
        <div className="mb-2 w-64 rounded-2xl bg-ink-900 p-3 text-white shadow-[0_20px_50px_-15px_rgba(3,6,26,.7)]">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="text-xs text-mist">Comptes de démonstration</p>
            <button onClick={() => setOpen(false)} aria-label="Fermer"><X className="size-3.5" /></button>
          </div>
          {ACCOUNTS.map(([email, label]) => (
            <button key={email} className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm hover:bg-white/10"
              onClick={async () => { const u = await login(email, 'demo1234'); setOpen(false); router.push(homeFor(u)); }}>
              <span>{label}</span><span className="text-xs text-mist">{email.split('@')[0]}</span>
            </button>
          ))}
          <button className="mt-1 w-full rounded-xl px-2.5 py-2 text-left text-sm text-mist hover:bg-white/10" onClick={() => { logout(); setOpen(false); router.push('/'); }}>Se déconnecter</button>
        </div>
      )}
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-full bg-ink-900/90 px-3.5 py-2 text-xs font-medium text-white shadow-lg backdrop-blur">
        <FlaskConical className="size-3.5 text-signal" aria-hidden /> Démo · données d'exemple
      </button>
    </div>
  );
}
