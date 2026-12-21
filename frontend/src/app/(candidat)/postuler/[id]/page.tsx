'use client';
import { use, useEffect, useMemo, useState } from 'react';
import { withRouteParams } from '@/lib/route-params';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { clsx } from 'clsx';
import { ArrowLeft, ArrowRight, Briefcase, Check, GraduationCap, Plus, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { ProfileForm } from '@/components/app/ProfileForm';
import { EtablissementPicker } from '@/components/app/EtablissementPicker';
import { AUTRE, DIPLOMES_FLAT, SPECIALITES, diplomesPour, SPECIALITES_FLAT } from '@/lib/diplomes';
import { TYPES_DIPLOME, typeDiplomeLabel, type TypeDiplome } from '@/lib/etablissements';
import { OrgMark } from '@/components/site/ConcoursRow';
import { Badge, Button, Countdown, Empty, ErrorNote, Field, FileDrop, Input, Select, Spinner, useToast } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/hooks';
import { fmtDate, isOpen } from '@/lib/format';
import { computeScore, DEFAULT_RULES, rawNote } from '@/lib/scoring';
import { DISPONIBILITES, METHODES, MENTIONS, NIVEAUX, SITUATIONS, type Candidature, type Experience, type Offre, type User } from '@/lib/types';

interface Draft {
  niveauEtude: string; specialite: string; diplome: string; mention: string; dateObtention: string; typeDiplome: TypeDiplome | ''; etablissement: string; methodeNotation: string;
  annee1: string; annee2: string; annee3: string; semestre1: string; semestre2: string; semestre3: string; semestre4: string; semestre5: string; semestre6: string; moyenneOFFPT: string;
  releves: string; copieDiplomes: string;
  situationActuelle: string; disponibilite: string; experiences: Experience[]; attestationsTravail: string;
}
const EMPTY: Draft = {
  niveauEtude: '', specialite: '', diplome: '', mention: '', dateObtention: '', typeDiplome: '', etablissement: '', methodeNotation: 'Annees',
  annee1: '', annee2: '', annee3: '', semestre1: '', semestre2: '', semestre3: '', semestre4: '', semestre5: '', semestre6: '', moyenneOFFPT: '',
  releves: '', copieDiplomes: '', situationActuelle: '', disponibilite: '', experiences: [], attestationsTravail: '',
};
const STEPS = [
  { k: 'identite', l: 'Identité', icon: UserRound },
  { k: 'formation', l: 'Formation', icon: GraduationCap },
  { k: 'experience', l: 'Expérience', icon: Briefcase },
  { k: 'envoi', l: 'Vérification', icon: ShieldCheck },
] as const;

function gradeFields(d: Draft): [keyof Draft, string][] {
  if (d.niveauEtude === 'Bac+3 PRO') return [['semestre5', 'Semestre 5'], ['semestre6', 'Semestre 6']];
  // Bac et Bac+1 : une moyenne générale. Au-delà de Bac+3 : la dernière année (le serveur
  // retient la moyenne des semestres 5 et 6 pour ces niveaux).
  if (d.niveauEtude === 'Bac' || d.niveauEtude === 'Bac+1') return [['moyenneOFFPT', 'Moyenne générale']];
  if (!['Bac+2', 'Bac+3'].includes(d.niveauEtude)) return [['semestre5', 'Dernière année · 1er semestre'], ['semestre6', 'Dernière année · 2nd semestre']];
  const three = d.niveauEtude === 'Bac+3';
  if (d.methodeNotation === 'Annees') return three ? [['annee1', '1re année'], ['annee2', '2e année'], ['annee3', '3e année']] : [['annee1', '1re année'], ['annee2', '2e année']];
  if (d.methodeNotation === 'Semestres') return (three ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4]).map((i) => [`semestre${i}` as keyof Draft, `Semestre ${i}`]);
  return [['moyenneOFFPT', 'Moyenne générale']];
}
const num = (v: string) => (v === '' ? 0 : Number(String(v).replace(',', '.')) || 0);

function PostulerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const { data: o, loading } = useApi<Offre>(`/api/offres/${id}`, [id]);
  const profile = useApi<User>('/api/users/profile');
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(EMPTY);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [certify, setCertify] = useState(false);
  const [autre, setAutre] = useState({ diplome: false, specialite: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const key = `meritia-draft-${id}-${user?._id}`;

  useEffect(() => { try { const r = localStorage.getItem(key); if (r) setD({ ...EMPTY, ...JSON.parse(r) }); } catch {} }, [key]);
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(d)); } catch {} }, [d, key]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [step]);

  const payloadNotes = useMemo(() => ({
    niveauEtude: d.niveauEtude, methodeNotation: ['Bac', 'Bac+1'].includes(d.niveauEtude) ? 'Moyenne générale (OFPPT)' : ['Bac+2', 'Bac+3'].includes(d.niveauEtude) ? d.methodeNotation : 'Semestres',
    annee1: num(d.annee1), annee2: num(d.annee2), annee3: num(d.annee3), semestre1: num(d.semestre1), semestre2: num(d.semestre2), semestre3: num(d.semestre3),
    semestre4: num(d.semestre4), semestre5: num(d.semestre5), semestre6: num(d.semestre6), moyenneOFFPT: num(d.moyenneOFFPT), mention: d.mention, experiences: d.experiences,
  }), [d]);
  const estimate = useMemo(() => computeScore(payloadNotes, profile.data?.dateNaissance, o?.scoringRules || DEFAULT_RULES), [payloadNotes, profile.data?.dateNaissance, o?.scoringRules]);

  if (loading) return <Spinner />;
  if (!o) return <Empty title="Concours introuvable" action={<Button href="/concours">Voir les concours</Button>} />;
  if (!isOpen(o)) return <Empty title="Ce concours est clôturé" action={<Button href="/concours">Voir les concours ouverts</Button>}>Le dépôt a fermé le {fmtDate(o.dateLimite, true)}.</Empty>;

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => { setD((x) => ({ ...x, [k]: v })); setErrs((e) => ({ ...e, [k]: '' })); };
  const inp = (k: keyof Draft) => ({ value: d[k] as string, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => set(k, e.target.value as never), invalid: !!errs[k] });

  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 1) {
      for (const [k, m] of [['niveauEtude', 'Choisissez votre niveau'], ['specialite', 'Choisissez votre spécialité'], ['diplome', 'Indiquez l’intitulé du diplôme'], ['mention', 'Choisissez la mention'], ['dateObtention', 'Indiquez la date d’obtention'], ['typeDiplome', 'Choisissez le type de diplôme'], ['etablissement', 'Indiquez l’établissement']] as const)
        if (!d[k]) e[k] = m;
      for (const [k] of gradeFields(d)) { const v = num(d[k] as string); if (d[k] === '' || v < 0 || v > 20) e[k] = 'Note entre 0 et 20'; }
      if (!d.releves) e.releves = 'Déposez vos relevés de notes';
      if (!d.copieDiplomes) e.copieDiplomes = 'Déposez la copie du diplôme';
    }
    if (s === 2) {
      if (!d.situationActuelle) e.situationActuelle = 'Choisissez votre situation';
      if (!d.disponibilite) e.disponibilite = 'Choisissez votre disponibilité';
      d.experiences.forEach((x, i) => {
        if (!x.fonctionOccupee || !x.entreprise || !x.dateDebut || (!x.enPoste && !x.dateFin)) e[`exp${i}`] = 'Complétez fonction, employeur et dates';
        else if (!x.enPoste && x.dateFin < x.dateDebut) e[`exp${i}`] = 'La date de fin précède la date de début';
      });
      if (d.experiences.length && !d.attestationsTravail) e.attestationsTravail = 'Déposez vos attestations de travail';
    }
    setErrs(e);
    if (Object.keys(e).length) toast({ tone: 'bad', text: 'Quelques champs sont à compléter.' });
    return !Object.keys(e).length;
  };
  const next = () => { if (validate(step)) setStep((s) => Math.min(3, s + 1)); };

  const submit = async () => {
    setBusy(true); setErr(null);
    try {
      const c = await api.post<Candidature>('/api/candidatures', {
        offre: o._id, poste: o.titre, ...payloadNotes,
        specialite: d.specialite, diplome: d.diplome, dateObtention: d.dateObtention, typeDiplome: d.typeDiplome, etablissement: d.etablissement,
        situationActuelle: d.situationActuelle, disponibilite: d.disponibilite,
        experiences: d.experiences.map((x) => ({ ...x, dateFin: x.enPoste ? "Aujourd'hui" : x.dateFin })),
        releves: d.releves, copieDiplomes: d.copieDiplomes, attestationsTravail: d.attestationsTravail || undefined,
      });
      try { localStorage.removeItem(key); } catch {}
      router.push(`/espace/candidatures/${c._id}?depose=1`);
    } catch (x) { setErr(x as ApiError); setBusy(false); }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
      <div className="min-w-0">
        <Link href={`/concours/${o._id}`} className="inline-flex items-center gap-2 text-sm text-mute hover:text-ink-900"><ArrowLeft className="size-4" /> Fiche du concours</Link>
        <h1 className="mt-4 font-display text-[clamp(1.9rem,4vw,2.8rem)] font-semibold leading-tight">Déposer mon dossier</h1>
        <ol className="mt-8 grid grid-cols-4 gap-2" aria-label="Étapes du dépôt">
          {STEPS.map((s, i) => (
            <li key={s.k}>
              <button type="button" disabled={i > step} onClick={() => i < step && setStep(i)} className="w-full text-left disabled:cursor-default" aria-current={i === step ? 'step' : undefined}>
                <span className="block h-1 overflow-hidden rounded-full bg-paper-2"><motion.span className="block h-full bg-royal-600" animate={{ width: i <= step ? '100%' : '0%' }} transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }} /></span>
                <span className={clsx('mt-2.5 flex items-center gap-2 text-sm font-medium', i === step ? 'text-ink-900' : i < step ? 'text-royal-700' : 'text-mute')}>
                  {i < step ? <Check className="size-4" aria-hidden /> : <s.icon className="size-4" aria-hidden />}<span className="hidden sm:inline">{s.l}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-8 rounded-[28px] bg-white p-6 ring-1 ring-line md:p-10">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }} transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}>
              {step === 0 && (
                <>
                  <h2 className="mb-1 font-display text-2xl font-semibold">Vos informations personnelles</h2>
                  <p className="mb-8 text-sm text-mute">Reprises de votre profil. Toute modification met votre profil à jour.</p>
                  <ProfileForm compact submitLabel="Enregistrer et continuer" onSaved={() => { profile.reload(); setStep(1); }} />
                </>
              )}

              {step === 1 && (
                <div className="space-y-8">
                  <div><h2 className="font-display text-2xl font-semibold">Votre diplôme et vos notes</h2><p className="mt-1 text-sm text-mute">Saisissez les notes telles qu’elles figurent sur vos relevés : la commission les vérifie.</p></div>
                  <div className="grid gap-5 md:grid-cols-2">
                    <Field label="Niveau d’études" required error={errs.niveauEtude} className="md:col-span-2"><Select {...inp('niveauEtude')} onChange={(e) => { const v = e.target.value; setD((x) => ({ ...x, niveauEtude: v, diplome: DIPLOMES_FLAT.includes(x.diplome) && !diplomesPour(v).some((g) => g.items.includes(x.diplome)) ? '' : x.diplome, etablissement: (x.niveauEtude === 'Bac') !== (v === 'Bac') ? '' : x.etablissement })); setErrs((x) => ({ ...x, niveauEtude: '' })); }}><option value="">Choisir…</option>{NIVEAUX.map((n) => <option key={n.value} value={n.value}>{n.label}</option>)}</Select></Field>
                    {([['diplome', 'Intitulé du diplôme', diplomesPour(d.niveauEtude).map((g) => ({ g: g.niveau, items: g.items })), DIPLOMES_FLAT, 'Autre diplôme…', 'Intitulé exact du diplôme'],
                      ['specialite', 'Spécialité', SPECIALITES.map((g) => ({ g: g.domaine, items: g.items })), SPECIALITES_FLAT, 'Autre spécialité…', 'Votre spécialité']] as const).map(([k, label, groups, flat, autreLabel, ph]) => {
                      const free = autre[k] || (!!d[k] && !(flat as readonly string[]).includes(d[k]));
                      return (
                        <Field key={k} label={label} required error={errs[k]} htmlFor={k}>
                          <Select id={k} invalid={!!errs[k]} value={free ? AUTRE : d[k]}
                            onChange={(e) => { const v = e.target.value; setAutre((a) => ({ ...a, [k]: v === AUTRE })); set(k, v === AUTRE ? '' : v); }}>
                            <option value="">Choisir…</option>
                            {groups.map((g) => <optgroup key={g.g} label={g.g}>{g.items.map((x) => <option key={x} value={x}>{x}</option>)}</optgroup>)}
                            <option value={AUTRE}>{autreLabel}</option>
                          </Select>
                          {free && <Input aria-label={`${label} (saisie libre)`} className="mt-2" value={d[k]} invalid={!!errs[k]} onChange={(e) => set(k, e.target.value)} placeholder={ph} autoFocus={autre[k]} />}
                        </Field>
                      );
                    })}
                    <fieldset className="md:col-span-2">
                      <legend className="text-sm font-medium text-ink-800">Type de diplôme <span className="text-royal-600" aria-hidden>*</span></legend>
                      <div className="mt-1.5 grid gap-2 sm:grid-cols-3" role="radiogroup">
                        {TYPES_DIPLOME.map((t) => {
                          const on = d.typeDiplome === t.value;
                          return (
                            <label key={t.value} className={clsx('flex cursor-pointer flex-col gap-0.5 rounded-xl px-4 py-3 ring-1 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-royal-500', on ? 'bg-royal-50 ring-royal-500' : errs.typeDiplome ? 'ring-bad' : 'ring-line hover:ring-royal-200')}>
                              <input type="radio" name="typeDiplome" value={t.value} checked={on} className="sr-only"
                                onChange={() => { setD((x) => ({ ...x, typeDiplome: t.value, etablissement: x.typeDiplome === t.value ? x.etablissement : '' })); setErrs((e) => ({ ...e, typeDiplome: '', etablissement: '' })); }} />
                              <span className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                                <span className={clsx('grid size-4 place-items-center rounded-full ring-1', on ? 'bg-royal-600 ring-royal-600' : 'ring-line')}>{on && <span className="size-1.5 rounded-full bg-white" />}</span>{t.label}
                              </span>
                              <span className="pl-6 text-[0.8rem] leading-snug text-mute">{t.hint}</span>
                            </label>
                          );
                        })}
                      </div>
                      {errs.typeDiplome && <p className="mt-1.5 text-[0.82rem] text-bad" role="alert">{errs.typeDiplome}</p>}
                    </fieldset>
                    <Field label="Établissement" required error={errs.etablissement} htmlFor="etablissement" className="md:col-span-2"
                      hint={d.niveauEtude === 'Bac' ? 'Lycée où vous avez obtenu le baccalauréat' : d.typeDiplome === 'Etatique' ? 'Universités, facultés et écoles publiques marocaines' : d.typeDiplome === 'Reconnu' ? 'Universités et écoles privées reconnues par l’État' : d.typeDiplome === 'Prive' ? 'Établissement privé non reconnu par l’État' : undefined}>
                      <EtablissementPicker key={`${d.typeDiplome}-${d.niveauEtude === 'Bac'}`} id="etablissement" type={d.typeDiplome} lycee={d.niveauEtude === 'Bac'} value={d.etablissement} invalid={!!errs.etablissement} onChange={(v) => set('etablissement', v)} />
                    </Field>
                    <Field label="Date d’obtention" required error={errs.dateObtention}><Input type="date" {...inp('dateObtention')} /></Field>
                    <Field label="Mention" required error={errs.mention}><Select {...inp('mention')}><option value="">Choisir…</option>{MENTIONS.map((m) => <option key={m} value={m}>{m.replace('Tres', 'Très')}</option>)}</Select></Field>
                    {['Bac+2', 'Bac+3'].includes(d.niveauEtude) && (
                      <Field label="Vos relevés sont présentés par" required><Select {...inp('methodeNotation')}>{METHODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</Select></Field>
                    )}
                  </div>
                  {d.niveauEtude && (
                    <div className="rounded-2xl bg-paper p-5">
                      <div className="flex items-baseline justify-between"><p className="font-medium">Notes sur 20</p><p className="text-sm text-mute tnum">Moyenne retenue : <span className="font-semibold text-ink-900">{rawNote(payloadNotes).toFixed(2).replace('.', ',')}</span></p></div>
                      <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
                        {gradeFields(d).map(([k, l]) => (
                          <Field key={k} label={l} error={errs[k]}><Input inputMode="decimal" {...inp(k)} placeholder="ex. 14,25" className="tnum" /></Field>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="grid gap-5 md:grid-cols-2">
                    <FileDrop label="Relevés de notes" required value={d.releves} error={errs.releves} onChange={(u) => set('releves', u)} hint="Un seul PDF regroupant tous les relevés" />
                    <FileDrop label="Copie du diplôme" required value={d.copieDiplomes} error={errs.copieDiplomes} onChange={(u) => set('copieDiplomes', u)} hint="Ou attestation de réussite" />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-8">
                  <div><h2 className="font-display text-2xl font-semibold">Votre expérience</h2><p className="mt-1 text-sm text-mute">L’expérience en {(o.scoringRules || DEFAULT_RULES).experience.nomSpecialite.toLowerCase()} compte à plein taux dans le barème de ce concours.</p></div>
                  <div className="grid gap-5 md:grid-cols-2">
                    <Field label="Situation actuelle" required error={errs.situationActuelle}><Select {...inp('situationActuelle')}><option value="">Choisir…</option>{SITUATIONS.map((s) => <option key={s}>{s}</option>)}</Select></Field>
                    <Field label="Disponibilité" required error={errs.disponibilite}><Select {...inp('disponibilite')}><option value="">Choisir…</option>{DISPONIBILITES.map((s) => <option key={s} value={s}>{s === 'Immediate' ? 'Immédiate' : s}</option>)}</Select></Field>
                  </div>
                  <div className="space-y-4">
                    {d.experiences.map((x, i) => {
                      const upd = (p: Partial<Experience>) => { const list = [...d.experiences]; list[i] = { ...x, ...p }; set('experiences', list); setErrs((e) => ({ ...e, [`exp${i}`]: '' })); };
                      return (
                        <div key={i} className={clsx('rounded-2xl p-5 ring-1', errs[`exp${i}`] ? 'ring-bad' : 'ring-line')}>
                          <div className="mb-4 flex items-center justify-between"><p className="font-medium">Expérience {i + 1}</p><button type="button" onClick={() => set('experiences', d.experiences.filter((_, j) => j !== i))} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-bad hover:bg-[#fdecee]"><Trash2 className="size-3.5" /> Retirer</button></div>
                          <div className="grid gap-4 md:grid-cols-2">
                            <Field label="Nature"><Select value={x.domaine} onChange={(e) => upd({ domaine: e.target.value })}><option value="Spécialité directe">Dans la spécialité du concours</option><option value="Autre">Autre domaine</option></Select></Field>
                            <Field label="Fonction occupée"><Input value={x.fonctionOccupee} onChange={(e) => upd({ fonctionOccupee: e.target.value })} /></Field>
                            <Field label="Employeur"><Input value={x.entreprise} onChange={(e) => upd({ entreprise: e.target.value })} /></Field>
                            <div className="grid grid-cols-2 gap-3">
                              <Field label="Début"><Input type="date" value={x.dateDebut} onChange={(e) => upd({ dateDebut: e.target.value })} /></Field>
                              <Field label="Fin"><Input type="date" value={x.enPoste ? '' : x.dateFin} disabled={x.enPoste} onChange={(e) => upd({ dateFin: e.target.value })} /></Field>
                            </div>
                          </div>
                          <label className="mt-4 inline-flex items-center gap-2.5 text-sm"><input type="checkbox" className="size-4 accent-royal-600" checked={!!x.enPoste} onChange={(e) => upd({ enPoste: e.target.checked, dateFin: e.target.checked ? "Aujourd'hui" : '' })} /> J’occupe toujours ce poste</label>
                          {errs[`exp${i}`] && <p className="mt-3 text-sm text-bad" role="alert">{errs[`exp${i}`]}</p>}
                        </div>
                      );
                    })}
                    <button type="button" onClick={() => set('experiences', [...d.experiences, { domaine: 'Spécialité directe', fonctionOccupee: '', entreprise: '', dateDebut: '', dateFin: '', enPoste: false }])}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line py-5 text-sm font-semibold text-royal-700 transition hover:border-royal-300 hover:bg-royal-50">
                      <Plus className="size-4" /> Ajouter une expérience
                    </button>
                    {!d.experiences.length && <p className="text-center text-sm text-mute">Pas d’expérience ? Continuez : ce critère comptera 0 point.</p>}
                  </div>
                  {d.experiences.length > 0 && <FileDrop label="Attestations de travail" required value={d.attestationsTravail} error={errs.attestationsTravail} onChange={(u) => set('attestationsTravail', u)} hint="Un seul PDF regroupant toutes les attestations" />}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-8">
                  <div><h2 className="font-display text-2xl font-semibold">Vérifiez avant l’envoi</h2><p className="mt-1 text-sm text-mute">Après l’envoi, le dossier est verrouillé. Vous ne pourrez plus le modifier ni redéposer pour ce concours.</p></div>
                  <dl className="divide-y divide-line rounded-2xl ring-1 ring-line">
                    {[
                      ['Candidat', `${profile.data?.civilite || ''} ${profile.data?.prenom} ${profile.data?.nom} · CIN ${profile.data?.cni}`],
                      ['Formation', `${d.niveauEtude} · ${d.diplome}`],
                      ['Établissement', `${d.etablissement} · ${typeDiplomeLabel(d.typeDiplome)}`],
                      ['Mention et moyenne', `${d.mention.replace('Tres', 'Très')} · ${rawNote(payloadNotes).toFixed(2).replace('.', ',')} / 20`],
                      ['Situation', `${d.situationActuelle} · disponibilité ${d.disponibilite === 'Immediate' ? 'immédiate' : d.disponibilite.toLowerCase()}`],
                      ['Expériences', d.experiences.length ? d.experiences.map((x) => `${x.fonctionOccupee} (${x.entreprise})`).join(' · ') : 'Aucune'],
                      ['Pièces', [profile.data?.copieCNI && 'CIN', d.releves && 'relevés', d.copieDiplomes && 'diplôme', d.attestationsTravail && 'attestations'].filter(Boolean).join(', ')],
                    ].map(([t, v]) => (
                      <div key={t} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[11rem_1fr]"><dt className="text-sm text-mute">{t}</dt><dd className="text-sm font-medium">{v}</dd></div>
                    ))}
                  </dl>
                  <label className="flex items-start gap-3 rounded-2xl bg-paper p-4 text-sm">
                    <input type="checkbox" className="mt-0.5 size-4 accent-royal-600" checked={certify} onChange={(e) => setCertify(e.target.checked)} />
                    <span>Je certifie l’exactitude des informations et des pièces fournies. Toute fausse déclaration entraîne l’exclusion du concours.</span>
                  </label>
                  <ErrorNote error={err} />
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {step > 0 && (
            <div className="mt-10 flex items-center justify-between border-t border-line pt-6">
              <Button variant="ghost" onClick={() => setStep((s) => s - 1)}><ArrowLeft className="size-4" /> Retour</Button>
              {step < 3 ? <Button onClick={next}>Continuer <ArrowRight className="size-4" /></Button> : <Button size="lg" onClick={submit} loading={busy} disabled={!certify}>{busy ? 'Envoi du dossier…' : 'Envoyer mon dossier'}</Button>}
            </div>
          )}
        </div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-[28px] bg-ink-900 p-6 text-white">
          <div className="flex items-center gap-3"><OrgMark sigle={o.entrepriseSigle} color={o.entrepriseCouleur} size={40} /><p className="text-sm text-mist">{o.entrepriseNom}</p></div>
          <p className="mt-4 font-display text-xl font-semibold leading-snug">{o.titre}</p>
          <p className="mt-5 text-xs uppercase tracking-[0.14em] text-mist">Clôture dans</p>
          <Countdown to={o.dateLimite} className="mt-2 text-signal" />
        </div>
        {step > 0 && d.niveauEtude && (
          <div className="rounded-[28px] bg-white p-6 ring-1 ring-line">
            <div className="flex items-center justify-between"><p className="text-sm font-medium text-mute">Score estimé</p><Badge tone="royal">Estimation</Badge></div>
            <p className="mt-2 font-display text-5xl font-semibold tnum">{estimate.total.toFixed(1).replace('.', ',')}<span className="text-lg text-mute"> / {estimate.max}</span></p>
            <ul className="mt-4 space-y-2 text-sm">
              {estimate.lines.map((l) => <li key={l.key} className="flex justify-between"><span className="text-mute">{l.label}</span><span className="font-medium tnum">{l.points.toString().replace('.', ',')} / {l.max}</span></li>)}
            </ul>
            <p className="mt-4 text-xs text-mute">Calculé ici avec les règles du serveur. Le score officiel est fixé au dépôt puis contrôlé par la commission.</p>
          </div>
        )}
      </aside>
    </div>
  );
}

export default withRouteParams(PostulerPage, '/postuler/[id]');
