'use client';
import { Field, Input, Select, Textarea } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/hooks';
import type { Formation } from '@/lib/modules';
import type { Entreprise } from '@/lib/types';

export type FormationDraft = { titre: string; theme: string; formateur: string; dureeHeures: string; modalite: Formation['modalite']; description: string; entreprise: string };

export const blankFormation = (): FormationDraft => ({ titre: '', theme: '', formateur: '', dureeHeures: '7', modalite: 'Présentiel', description: '', entreprise: '' });

export const draftOf = (f: Formation): FormationDraft => ({
  titre: f.titre, theme: f.theme || '', formateur: f.formateur || '', dureeHeures: String(f.dureeHeures ?? 7), modalite: f.modalite,
  description: f.description || '', entreprise: f.entreprise && typeof f.entreprise === 'object' ? f.entreprise._id : (f.entreprise as string) || '',
});

const THEMES = ['Accueil & relation client', 'Produits bancaires', 'Conformité & risques', 'Management', 'Outils informatiques', 'Sécurité', 'Intégration des nouvelles recrues'];

export function FormationForm({ value: v, onChange }: { value: FormationDraft; onChange: (v: FormationDraft) => void }) {
  const { role } = useAuth();
  const ents = useApi<Entreprise[]>(role === 'admin' ? '/api/entreprises' : null);
  const set = (k: keyof FormationDraft, x: string) => onChange({ ...v, [k]: x });
  return (
    <div className="grid gap-4">
      <Field label="Titre de la formation" required htmlFor="f-titre"><Input id="f-titre" value={v.titre} onChange={(e) => set('titre', e.target.value)} placeholder="Ex. Accueil et conseil au guichet" /></Field>
      <Field label="Thème" htmlFor="f-theme">
        <Input id="f-theme" list="f-themes" value={v.theme} onChange={(e) => set('theme', e.target.value)} placeholder="Choisir ou écrire" />
        <datalist id="f-themes">{THEMES.map((t) => <option key={t} value={t} />)}</datalist>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Formateur" htmlFor="f-form"><Input id="f-form" value={v.formateur} onChange={(e) => set('formateur', e.target.value)} placeholder="Nom du formateur" /></Field>
        <Field label="Durée (heures)" htmlFor="f-duree"><Input id="f-duree" inputMode="numeric" value={v.dureeHeures} onChange={(e) => set('dureeHeures', e.target.value.replace(/[^\d]/g, ''))} /></Field>
      </div>
      <Field label="Modalité" htmlFor="f-mod">
        <Select id="f-mod" value={v.modalite} onChange={(e) => set('modalite', e.target.value)}>
          <option>Présentiel</option><option>À distance</option><option>Hybride</option>
        </Select>
      </Field>
      {role === 'admin' && (
        <Field label="Institution" htmlFor="f-ent">
          <Select id="f-ent" value={v.entreprise} onChange={(e) => set('entreprise', e.target.value)}>
            <option value="">Toutes / non précisée</option>
            {(ents.data || []).map((e) => <option key={e._id} value={e._id}>{e.nom}</option>)}
          </Select>
        </Field>
      )}
      <Field label="Programme" htmlFor="f-desc"><Textarea id="f-desc" value={v.description} onChange={(e) => set('description', e.target.value)} placeholder="Objectifs, contenu, public visé…" /></Field>
    </div>
  );
}
