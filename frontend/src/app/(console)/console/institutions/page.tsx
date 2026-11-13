'use client';
import { useState } from 'react';
import { Building2, Pencil, Plus } from 'lucide-react';
import { PageHead } from '@/components/app/ConsoleShell';
import { OrgMark } from '@/components/site/ConcoursRow';
import { Badge, Button, Drawer, Empty, ErrorNote, Field, FileDrop, Input, Select, Skeleton, Textarea, useToast } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { SECTEURS, type Entreprise } from '@/lib/types';

type F = Partial<Entreprise> & { adminEmail?: string; adminPassword?: string; adminPrenom?: string; adminNom?: string };

export default function InstitutionsAdmin() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi<Entreprise[]>('/api/entreprises');
  const [f, setF] = useState<F | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const isNew = f && !f._id;
  const set = (k: keyof F) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = async () => {
    if (!f?.nom || !f.sigle) return setErr(new ApiError('Le nom et le sigle sont obligatoires.', 400));
    setBusy(true); setErr(null);
    try {
      if (f._id) await api.put(`/api/entreprises/${f._id}`, f);
      else {
        const r = await api.post<Entreprise & { createdAccount?: { email: string } | null }>('/api/entreprises', f);
        if (r.createdAccount) toast({ tone: 'ok', text: `Compte RH créé : ${r.createdAccount.email}` });
      }
      toast({ tone: 'ok', text: f._id ? 'Institution mise à jour.' : 'Institution créée.' });
      setF(null); reload();
    } catch (x) { setErr(x as ApiError); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHead title="Institutions" sub="Chaque institution a sa marque, son accusé de réception et son responsable RH." actions={<Button onClick={() => { setErr(null); setF({ secteur: 'Secteur Bancaire', couleurPrimaire: '#2347e0', actif: true }); }}><Plus className="size-4" /> Ajouter une institution</Button>} />
      <ErrorNote error={error} onRetry={reload} />
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {loading && Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40" />)}
        {(data || []).map((e) => (
          <article key={e._id} className="flex flex-col rounded-[24px] bg-white p-6 ring-1 ring-line">
            <div className="flex items-start gap-4">
              <OrgMark sigle={e.sigle} color={e.couleurPrimaire} size={52} />
              <div className="min-w-0 flex-1"><h2 className="font-display text-lg font-semibold leading-snug">{e.nom}</h2><p className="text-sm text-mute">{e.secteur}</p></div>
              <button onClick={() => { setErr(null); setF({ ...e }); }} className="grid size-9 place-items-center rounded-full text-mute hover:bg-paper-2 hover:text-ink-900" aria-label={`Modifier ${e.nom}`}><Pencil className="size-4" /></button>
            </div>
            <p className="mt-4 line-clamp-2 text-sm text-mute">{e.description || 'Aucune description.'}</p>
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-5 text-xs">
              <Badge tone={e.actif === false ? 'neutral' : 'ok'} dot>{e.actif === false ? 'Inactive' : 'Active'}</Badge>
              <span className="inline-flex items-center gap-1.5 text-mute"><span className="size-3 rounded-full ring-1 ring-line" style={{ background: e.couleurPrimaire }} />{e.couleurPrimaire}</span>
              {e.adresse && <span className="text-mute">· {e.adresse}</span>}
            </div>
          </article>
        ))}
      </div>
      {!loading && !data?.length && <Empty icon={Building2} title="Aucune institution">Ajoutez la première pour publier ses concours.</Empty>}

      <Drawer open={!!f} onClose={() => setF(null)} title={isNew ? 'Nouvelle institution' : 'Modifier l’institution'}>
        {f && (
          <div className="space-y-8 p-6">
            <ErrorNote error={err} />
            <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
              <Field label="Nom" required><Input value={f.nom || ''} onChange={set('nom')} /></Field>
              <Field label="Sigle" required><Input value={f.sigle || ''} onChange={set('sigle')} className="uppercase" maxLength={8} /></Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Secteur"><Select value={f.secteur} onChange={set('secteur')}>{SECTEURS.map((s) => <option key={s}>{s}</option>)}</Select></Field>
              <Field label="Couleur principale">
                <div className="flex gap-2"><input type="color" value={f.couleurPrimaire || '#2347e0'} onChange={set('couleurPrimaire')} className="h-[46px] w-14 cursor-pointer rounded-xl border border-line bg-white p-1" aria-label="Choisir la couleur" /><Input value={f.couleurPrimaire || ''} onChange={set('couleurPrimaire')} className="font-mono" /></div>
              </Field>
              <Field label="Ville / adresse"><Input value={f.adresse || ''} onChange={set('adresse')} /></Field>
              <Field label="Site web"><Input value={f.siteWeb || ''} onChange={set('siteWeb')} placeholder="https://" /></Field>
            </div>
            <Field label="Description"><Textarea value={f.description || ''} onChange={set('description')} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <FileDrop label="Logo" value={f.logo} onChange={(u) => setF({ ...f, logo: u })} />
              <FileDrop label="Logo de l’accusé" value={f.logoRecu} onChange={(u) => setF({ ...f, logoRecu: u })} />
            </div>
            <fieldset className="space-y-4">
              <legend className="font-display text-lg font-semibold">Accusé de réception</legend>
              <Field label="Entête"><Input value={f.enteteRecu || ''} onChange={set('enteteRecu')} placeholder="Royaume du Maroc - Portail National de Recrutement" /></Field>
              <Field label="Pied de page"><Textarea value={f.piedRecu || ''} onChange={set('piedRecu')} placeholder="Ce document officiel fait foi de dépôt de candidature…" /></Field>
            </fieldset>
            {isNew ? (
              <fieldset className="space-y-4 rounded-2xl bg-paper p-5">
                <legend className="px-1 font-display text-lg font-semibold">Compte du responsable RH</legend>
                <p className="text-sm text-mute">Facultatif. Crée un compte maître d’ouvrage limité à cette institution.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Prénom"><Input value={f.adminPrenom || ''} onChange={set('adminPrenom')} /></Field>
                  <Field label="Nom"><Input value={f.adminNom || ''} onChange={set('adminNom')} /></Field>
                  <Field label="Email"><Input type="email" value={f.adminEmail || ''} onChange={set('adminEmail')} /></Field>
                  <Field label="Mot de passe provisoire"><Input type="text" value={f.adminPassword || ''} onChange={set('adminPassword')} /></Field>
                </div>
              </fieldset>
            ) : (
              <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-royal-600" checked={f.actif !== false} onChange={(e) => setF({ ...f, actif: e.target.checked })} /> Institution active (visible publiquement)</label>
            )}
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setF(null)}>Annuler</Button><Button onClick={save} loading={busy}>{isNew ? 'Créer l’institution' : 'Enregistrer'}</Button></div>
          </div>
        )}
      </Drawer>
    </>
  );
}
