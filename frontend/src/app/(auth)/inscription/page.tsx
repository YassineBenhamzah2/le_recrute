'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button, ErrorNote, Field, Input } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import type { ApiError } from '@/lib/api';
import { stage, stageFormProps } from '@/components/auth/authStage';

function Form() {
  const { register } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('next');
  const [f, setF] = useState({ prenom: '', nom: '', cni: '', email: '', dateNaissance: '', dateObtentionBac: '', mdp: '', mdp2: '' });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  // la fiche à gauche suit la saisie ; les mots de passe ne quittent jamais le formulaire
  useEffect(() => {
    const { mdp, mdp2, ...rest } = f;
    stage.set({ values: { ...rest, mdpLen: String(mdp.length), match: mdp && mdp === mdp2 ? '1' : '' } });
  }, [f]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const validate = () => {
    const e: Record<string, string> = {};
    if (!f.prenom.trim()) e.prenom = 'Indiquez votre prénom';
    if (!f.nom.trim()) e.nom = 'Indiquez votre nom';
    if (!/^[A-Za-z]{1,2}\d{3,7}$/.test(f.cni.trim())) e.cni = 'Format attendu : 1 ou 2 lettres puis des chiffres (ex : AB123456)';
    if (!f.dateNaissance) e.dateNaissance = 'Indiquez votre date de naissance';
    if (!f.dateObtentionBac) e.dateObtentionBac = 'Indiquez la date d’obtention du bac';
    if (f.mdp.length < 8) e.mdp = '8 caractères minimum';
    if (f.mdp !== f.mdp2) e.mdp2 = 'Les deux mots de passe ne correspondent pas';
    setErrs(e);
    return !Object.keys(e).length;
  };

  return (
    <form
      noValidate
      onSubmit={async (ev) => {
        ev.preventDefault();
        if (!validate()) return;
        setBusy(true); setErr(null); stage.set({ busy: true });
        try {
          const { mdp2, ...data } = f;
          await register({ ...data, cni: f.cni.trim().toUpperCase(), email: f.email.trim().toLowerCase() });
          stage.set({ ok: true });
          router.push(next && next.startsWith('/') ? next : '/espace/profil?bienvenue=1');
        } catch (x) { setErr(x as ApiError); setBusy(false); stage.set((s) => ({ busy: false, err: s.err + 1 })); }
      }}
      {...stageFormProps}
      className="space-y-5"
    >
      <div>
        <h1 className="font-display text-4xl font-semibold">Créer mon compte</h1>
        <p className="mt-2 text-mute">Deux minutes. Vous compléterez le reste de votre profil au premier dépôt.</p>
      </div>
      <ErrorNote error={err} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Prénom" required error={errs.prenom} htmlFor="prenom"><Input id="prenom" autoComplete="given-name" value={f.prenom} onChange={set('prenom')} invalid={!!errs.prenom} /></Field>
        <Field label="Nom" required error={errs.nom} htmlFor="nom"><Input id="nom" autoComplete="family-name" value={f.nom} onChange={set('nom')} invalid={!!errs.nom} /></Field>
      </div>
      <Field label="Numéro de CIN" required error={errs.cni} htmlFor="cni"><Input id="cni" value={f.cni} onChange={set('cni')} placeholder="AB123456" invalid={!!errs.cni} className="uppercase" /></Field>
      <Field label="Adresse email" required htmlFor="email"><Input id="email" type="email" autoComplete="email" required value={f.email} onChange={set('email')} placeholder="vous@exemple.ma" /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date de naissance" required error={errs.dateNaissance} htmlFor="dn"><Input id="dn" type="date" value={f.dateNaissance} onChange={set('dateNaissance')} invalid={!!errs.dateNaissance} /></Field>
        <Field label="Obtention du bac" required error={errs.dateObtentionBac} htmlFor="bac"><Input id="bac" type="date" value={f.dateObtentionBac} onChange={set('dateObtentionBac')} invalid={!!errs.dateObtentionBac} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Mot de passe" required error={errs.mdp} hint="8 caractères minimum" htmlFor="mdp"><Input id="mdp" type="password" autoComplete="new-password" value={f.mdp} onChange={set('mdp')} invalid={!!errs.mdp} /></Field>
        <Field label="Confirmation" required error={errs.mdp2} htmlFor="mdp2"><Input id="mdp2" type="password" autoComplete="new-password" value={f.mdp2} onChange={set('mdp2')} invalid={!!errs.mdp2} /></Field>
      </div>
      <p className="text-xs leading-relaxed text-mute">En créant votre compte, vous acceptez le traitement de vos données pour vos candidatures, conformément à la loi 09-08 (CNDP).</p>
      <Button type="submit" size="lg" loading={busy} className="w-full">{busy ? 'Création…' : 'Créer mon compte'}</Button>
      <p className="text-center text-sm text-mute">Déjà inscrit ? <Link className="font-semibold text-royal-700 underline" href="/connexion">Se connecter</Link></p>
    </form>
  );
}
export default function InscriptionPage() {
  return <Suspense><Form /></Suspense>;
}
