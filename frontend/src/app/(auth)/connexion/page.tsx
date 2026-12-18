'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button, ErrorNote, Field, Input } from '@/components/ui';
import { homeFor, useAuth } from '@/lib/auth';
import type { ApiError } from '@/lib/api';
import { stage, stageFormProps } from '@/components/auth/authStage';

function Form() {
  const { login } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('next');
  const [email, setEmail] = useState('');
  const [mdp, setMdp] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true); setErr(null); stage.set({ busy: true });
        try {
          const u = await login(email.trim(), mdp);
          stage.set({ ok: true });
          router.push(next && next.startsWith('/') ? next : homeFor(u));
        } catch (x) { setErr(x as ApiError); setBusy(false); stage.set((s) => ({ busy: false, err: s.err + 1 })); }
      }}
      {...stageFormProps}
      className="space-y-5"
    >
      <div>
        <h1 className="font-display text-4xl font-semibold">Se connecter</h1>
        <p className="mt-2 text-mute">Candidats, institutions et commission utilisent le même accès.</p>
      </div>
      <ErrorNote error={err} />
      <Field label="Adresse email" htmlFor="email"><Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.ma" /></Field>
      <Field label="Mot de passe" htmlFor="mdp"><Input id="mdp" type="password" autoComplete="current-password" required value={mdp} onChange={(e) => { setMdp(e.target.value); stage.set({ values: { len: String(e.target.value.length) } }); }} /></Field>
      <Button type="submit" size="lg" loading={busy} className="w-full">{busy ? 'Connexion…' : 'Se connecter'}</Button>
      <p className="text-center text-sm text-mute">Pas encore de compte ? <Link className="font-semibold text-royal-700 underline" href={`/inscription${next ? `?next=${encodeURIComponent(next)}` : ''}`}>Créer mon compte candidat</Link></p>
    </form>
  );
}
export default function ConnexionPage() {
  return <Suspense><Form /></Suspense>;
}
