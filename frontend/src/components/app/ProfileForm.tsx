'use client';
import { useEffect, useState } from 'react';
import { Button, ErrorNote, Field, FileDrop, Input, Select, Spinner, useToast } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/hooks';
import type { SessionUser, User } from '@/lib/types';

type F = Pick<User, 'civilite' | 'prenom' | 'nom' | 'dateNaissance' | 'lieuNaissance' | 'nationalite' | 'cni' | 'copieCNI' | 'email' | 'phone' | 'adresse' | 'ville' | 'codePostale'>;
const toDateInput = (d?: string) => {
  if (!d) return '';
  const m = d.match(/^(\d{1,2})[\s/.-](\d{1,2})[\s/.-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return d.slice(0, 10);
};

export function ProfileForm({ onSaved, submitLabel = 'Enregistrer mon profil', compact }: { onSaved?: (u: User) => void; submitLabel?: string; compact?: boolean }) {
  const { setSession } = useAuth();
  const toast = useToast();
  const { data, loading } = useApi<User>('/api/users/profile');
  const [f, setF] = useState<F | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [err, setErr] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (data && !f)
      setF({
        civilite: data.civilite, prenom: data.prenom || '', nom: data.nom || '', dateNaissance: toDateInput(data.dateNaissance), lieuNaissance: data.lieuNaissance || '',
        nationalite: data.nationalite || 'Marocaine', cni: data.cni || '', copieCNI: data.copieCNI || '', email: data.email || '', phone: data.phone || '',
        adresse: data.adresse || '', ville: data.ville || '', codePostale: data.codePostale || '',
      });
  }, [data, f]);
  if (loading || !f) return <Spinner label="Chargement du profil…" />;
  const set = (k: keyof F) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { setF({ ...f, [k]: e.target.value }); setErrs((x) => ({ ...x, [k]: '' })); };

  const validate = () => {
    const e: Record<string, string> = {};
    const req: [keyof F, string][] = [['civilite', 'Choisissez Madame ou Monsieur'], ['prenom', 'Indiquez votre prénom'], ['nom', 'Indiquez votre nom'], ['dateNaissance', 'Indiquez votre date de naissance'], ['lieuNaissance', 'Indiquez votre lieu de naissance'], ['nationalite', 'Indiquez votre nationalité'], ['cni', 'Indiquez votre numéro de CIN'], ['copieCNI', 'Déposez la copie de votre CIN'], ['phone', 'Indiquez votre téléphone'], ['adresse', 'Indiquez votre adresse'], ['ville', 'Indiquez votre ville'], ['codePostale', 'Indiquez votre code postal']];
    for (const [k, m] of req) if (!String(f[k] || '').trim()) e[k] = m;
    if (f.phone && !/^(?:(?:\+|00)212|0)[5-7]\d{8}$/.test(f.phone.replace(/\s+/g, ''))) e.phone = 'Numéro marocain attendu, ex : 0612345678';
    if (f.codePostale && !/^\d{5}$/.test(f.codePostale.trim())) e.codePostale = '5 chiffres, ex : 20000';
    setErrs(e);
    return !Object.keys(e).length;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) { toast({ tone: 'bad', text: 'Quelques champs sont à compléter.' }); return; }
    setBusy(true); setErr(null);
    try {
      const u = await api.put<SessionUser>('/api/users/profile', { ...f, cni: f.cni?.toUpperCase(), phone: f.phone?.replace(/\s+/g, '') });
      setSession(u);
      toast({ tone: 'ok', text: 'Profil enregistré.' });
      onSaved?.(u);
    } catch (x) {
      const e = x as ApiError;
      setErr(e);
      if (e.fields) setErrs(e.fields);
    } finally { setBusy(false); }
  };

  const g = compact ? 'grid gap-5 md:grid-cols-2' : 'grid gap-5 md:grid-cols-2';
  return (
    <form onSubmit={submit} noValidate className="space-y-10">
      <ErrorNote error={err} />
      <fieldset className="space-y-5">
        <legend className="font-display text-lg font-semibold">Identité</legend>
        <div className={g}>
          <Field label="Civilité" required error={errs.civilite} htmlFor="civ">
            <Select id="civ" value={f.civilite || ''} onChange={set('civilite')} invalid={!!errs.civilite}><option value="">Choisir…</option><option>Madame</option><option>Monsieur</option></Select>
          </Field>
          <Field label="Nationalité" required error={errs.nationalite} htmlFor="nat"><Input id="nat" value={f.nationalite} onChange={set('nationalite')} invalid={!!errs.nationalite} /></Field>
          <Field label="Prénom" required error={errs.prenom} htmlFor="pr"><Input id="pr" autoComplete="given-name" value={f.prenom} onChange={set('prenom')} invalid={!!errs.prenom} /></Field>
          <Field label="Nom" required error={errs.nom} htmlFor="no"><Input id="no" autoComplete="family-name" value={f.nom} onChange={set('nom')} invalid={!!errs.nom} /></Field>
          <Field label="Date de naissance" required error={errs.dateNaissance} htmlFor="dn"><Input id="dn" type="date" value={f.dateNaissance} onChange={set('dateNaissance')} invalid={!!errs.dateNaissance} /></Field>
          <Field label="Lieu de naissance" required error={errs.lieuNaissance} htmlFor="ln"><Input id="ln" value={f.lieuNaissance} onChange={set('lieuNaissance')} invalid={!!errs.lieuNaissance} /></Field>
          <Field label="Numéro de CIN" required error={errs.cni} htmlFor="cni"><Input id="cni" className="uppercase" value={f.cni} onChange={set('cni')} invalid={!!errs.cni} /></Field>
        </div>
        <FileDrop label="Copie de la CIN (recto-verso)" required value={f.copieCNI} error={errs.copieCNI} onChange={(url) => { setF({ ...f, copieCNI: url }); setErrs((x) => ({ ...x, copieCNI: '' })); }} />
      </fieldset>
      <fieldset className="space-y-5">
        <legend className="font-display text-lg font-semibold">Coordonnées</legend>
        <div className={g}>
          <Field label="Adresse email" htmlFor="em"><Input id="em" type="email" value={f.email} onChange={set('email')} autoComplete="email" /></Field>
          <Field label="Téléphone mobile" required error={errs.phone} htmlFor="ph" hint="Format marocain : 06 ou 07"><Input id="ph" type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} invalid={!!errs.phone} placeholder="0612345678" /></Field>
          <Field label="Adresse" required error={errs.adresse} htmlFor="ad" className="md:col-span-2"><Input id="ad" autoComplete="street-address" value={f.adresse} onChange={set('adresse')} invalid={!!errs.adresse} /></Field>
          <Field label="Ville" required error={errs.ville} htmlFor="vi"><Input id="vi" autoComplete="address-level2" value={f.ville} onChange={set('ville')} invalid={!!errs.ville} /></Field>
          <Field label="Code postal" required error={errs.codePostale} htmlFor="cp"><Input id="cp" inputMode="numeric" autoComplete="postal-code" value={f.codePostale} onChange={set('codePostale')} invalid={!!errs.codePostale} placeholder="11000" /></Field>
        </div>
      </fieldset>
      <div className="flex justify-end"><Button type="submit" size="lg" loading={busy}>{busy ? 'Enregistrement…' : submitLabel}</Button></div>
    </form>
  );
}
