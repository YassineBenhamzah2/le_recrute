'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CalendarClock, Check, CheckCircle2, ExternalLink, Minus, Plus, Search, Trash2, Users } from 'lucide-react';
import { PageHead } from '@/components/app/ConsoleShell';
import { OrgLogo } from '@/components/site/OrgLogo';
import { Button, ErrorNote, Input, Select, Skeleton, Textarea, useToast } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useScope } from '@/lib/console';
import { useApi } from '@/lib/hooks';
import { fmtNum } from '@/lib/format';
import { DEFAULT_RULES } from '@/lib/scoring';
import { useTenantKey, matchTenant } from '@/lib/tenant';
import type { Entreprise, Secteur } from '@/lib/types';

/**
 * « Nouveau recrutement » : l'admin dit, en trois gestes, qui recrute, quels postes et combien, jusqu'à quand.
 * Chaque poste devient un concours (POST /api/offres, route existante), avec le barème standard.
 */
type Role = { key: number; titre: string; postes: number; niveau: string; ville: string };

const NIVEAUX = ['Bac +2', 'Bac +2 / Bac +3', 'Bac +3', 'Bac +3 / Bac +5', 'Bac +5'];

const SUGGESTIONS: Record<Secteur | 'Autre', { titre: string; niveau: string }[]> = {
  'Secteur Bancaire': [
    { titre: 'Guichetiers', niveau: 'Bac +2 / Bac +3' },
    { titre: 'Conseillers Clientèle', niveau: 'Bac +3 / Bac +5' },
    { titre: 'Chargés d’Affaires Entreprises', niveau: 'Bac +5' },
    { titre: 'Analystes Risques', niveau: 'Bac +5' },
    { titre: 'Auditeurs Internes', niveau: 'Bac +5' },
    { titre: 'Ingénieurs Informatique', niveau: 'Bac +5' },
    { titre: 'Chefs d’Agence', niveau: 'Bac +5' },
  ],
  'Concours Public / Ministère': [
    { titre: 'Administrateurs', niveau: 'Bac +5' },
    { titre: 'Techniciens', niveau: 'Bac +2' },
    { titre: 'Inspecteurs', niveau: 'Bac +5' },
    { titre: 'Ingénieurs d’État', niveau: 'Bac +5' },
    { titre: 'Secrétaires de direction', niveau: 'Bac +2 / Bac +3' },
  ],
  'Industrie & Mines': [
    { titre: 'Ingénieurs Procédés', niveau: 'Bac +5' },
    { titre: 'Techniciens de Maintenance', niveau: 'Bac +2' },
    { titre: 'Responsables HSE', niveau: 'Bac +5' },
    { titre: 'Opérateurs de Production', niveau: 'Bac +2' },
  ],
  'Assurance & Finance': [
    { titre: 'Actuaires', niveau: 'Bac +5' },
    { titre: 'Gestionnaires Sinistres', niveau: 'Bac +3' },
    { titre: 'Conseillers Commerciaux', niveau: 'Bac +3 / Bac +5' },
    { titre: 'Contrôleurs de Gestion', niveau: 'Bac +5' },
  ],
  Autre: [
    { titre: 'Assistants Administratifs', niveau: 'Bac +2' },
    { titre: 'Chargés de Mission', niveau: 'Bac +5' },
    { titre: 'Techniciens', niveau: 'Bac +2' },
  ],
};

const QUICK = [
  { label: '2 semaines', days: 14 },
  { label: '1 mois', days: 30 },
  { label: '6 semaines', days: 42 },
  { label: '2 mois', days: 60 },
];

const toInputDate = (d: Date) => {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
};
const longDate = (s: string) =>
  new Date(`${s}T23:59:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

let seq = 1;
const newRole = (r: Partial<Role> = {}): Role => ({ key: seq++, titre: '', postes: 1, niveau: 'Bac +2 / Bac +3', ville: 'Réseau National', ...r });

export default function NouveauRecrutement() {
  const { role } = useAuth();
  const toast = useToast();
  const { entId } = useScope();
  const tenantKey = useTenantKey();
  const ents = useApi<Entreprise[]>('/api/entreprises');

  const [org, setOrg] = useState('');
  const [q, setQ] = useState('');
  const [roles, setRoles] = useState<Role[]>([newRole()]);
  const [date, setDate] = useState(() => toInputDate(new Date(Date.now() + 30 * 864e5)));
  const [description, setDescription] = useState('');
  const [showDesc, setShowDesc] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const [published, setPublished] = useState<{ org: Entreprise; roles: Role[]; date: string } | null>(null);

  // Le RH ne recrute que pour son institution ; en mode « une seule institution », elle est choisie d'office.
  const locked = role === 'maitreOuvrage' && !!entId;
  const list = useMemo(() => {
    const all = ents.data || [];
    const scoped = locked ? all.filter((e) => e._id === entId) : tenantKey ? all.filter((e) => matchTenant(e, tenantKey)) : all;
    const s = q.trim().toLowerCase();
    return s ? scoped.filter((e) => `${e.nom} ${e.sigle} ${e.secteur}`.toLowerCase().includes(s)) : scoped;
  }, [ents.data, locked, entId, tenantKey, q]);
  useEffect(() => {
    if (!org && list.length === 1) setOrg(list[0]._id);
  }, [list, org]);

  const chosen = (ents.data || []).find((e) => e._id === org);
  const total = roles.reduce((n, r) => n + (r.titre.trim() ? r.postes : 0), 0);
  const filled = roles.filter((r) => r.titre.trim());
  const days = Math.max(0, Math.ceil((new Date(`${date}T23:59:00`).getTime() - Date.now()) / 864e5));
  const sugg = SUGGESTIONS[(chosen?.secteur as Secteur) || 'Autre'] || SUGGESTIONS.Autre;

  const setRole = (key: number, patch: Partial<Role>) => setRoles((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const addSuggestion = (s: { titre: string; niveau: string }) =>
    setRoles((rs) => {
      if (rs.some((r) => r.titre.trim().toLowerCase() === s.titre.toLowerCase())) return rs;
      const empty = rs.find((r) => !r.titre.trim());
      return empty ? rs.map((r) => (r.key === empty.key ? { ...r, titre: s.titre, niveau: s.niveau } : r)) : [...rs, newRole(s)];
    });

  const publish = async () => {
    const e: Record<string, string> = {};
    if (!org) e.org = 'Choisissez l’institution qui recrute.';
    if (!filled.length) e.roles = 'Ajoutez au moins un poste avec son intitulé.';
    if (!date || days < 1) e.date = 'Choisissez une date de clôture dans le futur.';
    setErrs(e);
    if (Object.keys(e).length || !chosen) {
      document.getElementById(e.org ? 'etape-1' : e.roles ? 'etape-2' : 'etape-3')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setErr(null);
    setBusy({ done: 0, total: filled.length });
    try {
      for (let i = 0; i < filled.length; i++) {
        const r = filled[i];
        await api.post('/api/offres', {
          titre: r.titre.trim(),
          entreprise: org,
          secteur: chosen.secteur,
          specialite: r.titre.trim(),
          ville: r.ville.trim() || 'Réseau National',
          niveau: r.niveau,
          postes: r.postes,
          statut: 'En cours',
          dateLimite: new Date(`${date}T23:59:00`).toISOString(),
          description: description.trim(),
          scoringRules: structuredClone(DEFAULT_RULES),
        });
        setBusy({ done: i + 1, total: filled.length });
      }
      setPublished({ org: chosen, roles: filled, date });
      toast({ tone: 'ok', text: `${filled.length} concours publiés pour ${chosen.sigle}.` });
    } catch (x) {
      setErr(x as ApiError);
    } finally {
      setBusy(null);
    }
  };

  const restart = () => {
    setPublished(null);
    setRoles([newRole()]);
    setDescription('');
    setShowDesc(false);
    setErrs({});
    if (!locked && !tenantKey) setOrg('');
  };

  if (published) {
    const n = published.roles.reduce((a, r) => a + r.postes, 0);
    return (
      <div className="mx-auto max-w-2xl py-10 text-center">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }} className="mx-auto grid size-20 place-items-center rounded-full bg-ok/10 text-ok">
          <CheckCircle2 className="size-10" aria-hidden />
        </motion.div>
        <h1 className="mt-6 font-display text-4xl font-semibold leading-tight">Le recrutement est en ligne.</h1>
        <p className="mt-3 text-mute">
          {published.org.nom} recrute <strong className="text-ink-900">{fmtNum(n)} personne{n > 1 ? 's' : ''}</strong> sur {published.roles.length} poste{published.roles.length > 1 ? 's' : ''}. Dépôts ouverts jusqu’au {longDate(published.date)}, 23 h 59.
        </p>
        <ul className="mx-auto mt-8 max-w-md divide-y divide-line rounded-2xl bg-white text-left ring-1 ring-line">
          {published.roles.map((r) => (
            <li key={r.key} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <span className="min-w-0"><span className="block truncate font-medium">{r.titre}</span><span className="text-xs text-mute">{r.niveau} · {r.ville}</span></span>
              <span className="shrink-0 font-display text-lg font-semibold tnum">{r.postes}</span>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button href={`/institutions/${published.org._id}`}>Voir sur le site <ExternalLink className="size-4" /></Button>
          <Button href="/console/concours" variant="outline">Gérer les concours</Button>
          <Button variant="ghost" onClick={restart}>Nouveau recrutement</Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHead title="Nouveau recrutement" sub="Trois étapes : qui recrute, quels postes et combien de personnes, jusqu’à quand. Chaque poste devient un concours publié avec le barème standard." />

      <div className="grid gap-8 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          {/* 1. L'institution */}
          <section id="etape-1" className="scroll-mt-6 rounded-3xl bg-white p-6 ring-1 ring-line md:p-8" aria-labelledby="t1">
            <Step n={1} done={!!org} id="t1" title="Quelle institution recrute ?" />
            {!locked && !tenantKey && (
              <label className="relative mt-5 block max-w-sm">
                <span className="sr-only">Rechercher une institution</span>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-mute" aria-hidden />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher…" className="pl-10" />
              </label>
            )}
            <div role="radiogroup" aria-label="Institution" className="mt-5 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {ents.loading && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[92px] rounded-2xl" />)}
              {list.map((e) => {
                const on = org === e._id;
                return (
                  <button
                    key={e._id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={locked}
                    onClick={() => { setOrg(e._id); setErrs((x) => ({ ...x, org: '' })); }}
                    className={clsx(
                      'relative flex items-center gap-4 rounded-2xl p-4 text-left ring-1 transition-[box-shadow,background-color] duration-200',
                      on ? 'bg-royal-50/70 ring-2 ring-royal-500' : 'bg-paper/60 ring-line hover:bg-white hover:ring-royal-200'
                    )}
                  >
                    <OrgLogo e={e} size={52} maxRatio={2.2} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{e.nom}</span>
                      <span className="block truncate text-xs text-mute">{e.secteur}</span>
                    </span>
                    {on && <span className="absolute right-3 top-3 grid size-6 place-items-center rounded-full bg-royal-600 text-white"><Check className="size-3.5" strokeWidth={3} aria-hidden /></span>}
                  </button>
                );
              })}
            </div>
            {!ents.loading && !list.length && <p className="mt-4 text-sm text-mute">Aucune institution trouvée.</p>}
            {errs.org && <p className="mt-3 text-sm font-medium text-bad">{errs.org}</p>}
            {role === 'admin' && !tenantKey && (
              <p className="mt-4 text-sm text-mute">Elle n’est pas dans la liste ? <Link href="/console/institutions" className="font-semibold text-royal-700 underline">Ajouter une institution</Link></p>
            )}
          </section>

          {/* 2. Les postes */}
          <section id="etape-2" className="scroll-mt-6 rounded-3xl bg-white p-6 ring-1 ring-line md:p-8" aria-labelledby="t2">
            <Step n={2} done={filled.length > 0} id="t2" title="Quels postes, et combien de personnes ?" />
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="mr-1 self-center text-sm text-mute">Ajout rapide :</span>
              {sugg.map((s) => {
                const used = roles.some((r) => r.titre.trim().toLowerCase() === s.titre.toLowerCase());
                return (
                  <button key={s.titre} type="button" onClick={() => addSuggestion(s)} disabled={used}
                    className={clsx('inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium ring-1 transition-colors',
                      used ? 'bg-royal-50 text-royal-700 ring-royal-200' : 'bg-white text-ink-800 ring-line hover:bg-paper hover:ring-royal-300')}>
                    {used ? <Check className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />} {s.titre}
                  </button>
                );
              })}
            </div>

            <ul className="mt-2 space-y-3">
              <AnimatePresence initial={false}>
                {roles.map((r, i) => (
                  <motion.li key={r.key} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }}
                    className="grid grid-cols-2 gap-x-3 gap-y-3 rounded-2xl bg-paper/70 p-4 ring-1 ring-line md:grid-cols-[minmax(0,1fr)_9.5rem_minmax(0,11rem)_minmax(0,11rem)_2.5rem] md:items-end">
                    <label className="col-span-2 flex flex-col gap-1 md:col-span-1"><span className="text-xs font-medium text-mute">Intitulé du poste</span>
                    <Input aria-label={`Intitulé du poste ${i + 1}`} placeholder="Ex. Conseillers Clientèle" value={r.titre} onChange={(e) => { setRole(r.key, { titre: e.target.value }); setErrs((x) => ({ ...x, roles: '' })); }} /></label>
                    <div className="col-span-2 flex flex-col gap-1 md:col-span-1"><span className="text-xs font-medium text-mute">Personnes</span>
                    <div className="flex h-[46px] items-center justify-between rounded-xl bg-white ring-1 ring-line">
                      <button type="button" className="grid size-[46px] place-items-center rounded-l-xl text-mute hover:bg-paper hover:text-ink-900 disabled:opacity-40" onClick={() => setRole(r.key, { postes: Math.max(1, r.postes - 1) })} disabled={r.postes <= 1} aria-label="Une personne de moins"><Minus className="size-4" /></button>
                      <input aria-label={`Nombre de personnes, poste ${i + 1}`} inputMode="numeric" value={r.postes}
                        onChange={(e) => setRole(r.key, { postes: Math.max(1, Math.min(9999, Number(e.target.value.replace(/\D/g, '')) || 1)) })}
                        className="w-12 bg-transparent text-center font-display text-lg font-semibold tnum focus:outline-none" />
                      <button type="button" className="grid size-[46px] place-items-center rounded-r-xl text-mute hover:bg-paper hover:text-ink-900" onClick={() => setRole(r.key, { postes: r.postes + 1 })} aria-label="Une personne de plus"><Plus className="size-4" /></button>
                    </div></div>
                    <label className="flex flex-col gap-1"><span className="text-xs font-medium text-mute">Niveau demandé</span>
                    <Select aria-label={`Niveau, poste ${i + 1}`} value={r.niveau} onChange={(e) => setRole(r.key, { niveau: e.target.value })}>
                      {NIVEAUX.map((n) => <option key={n}>{n}</option>)}
                    </Select></label>
                    <label className="flex flex-col gap-1"><span className="text-xs font-medium text-mute">Lieu</span>
                    <Input aria-label={`Lieu, poste ${i + 1}`} value={r.ville} onChange={(e) => setRole(r.key, { ville: e.target.value })} placeholder="Ville(s)" /></label>
                    <button type="button" onClick={() => setRoles((rs) => (rs.length > 1 ? rs.filter((x) => x.key !== r.key) : [newRole()]))}
                      className="col-span-2 grid size-10 place-items-center justify-self-end self-end rounded-full md:col-span-1 text-mute hover:bg-bad/10 hover:text-bad" aria-label={`Retirer le poste ${i + 1}`}>
                      <Trash2 className="size-4" />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <button type="button" onClick={() => setRoles((rs) => [...rs, newRole()])} className="mt-4 inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-royal-700 ring-1 ring-dashed ring-royal-300 hover:bg-royal-50">
              <Plus className="size-4" aria-hidden /> Ajouter un poste
            </button>
            {errs.roles && <p className="mt-3 text-sm font-medium text-bad">{errs.roles}</p>}
          </section>

          {/* 3. Le calendrier */}
          <section id="etape-3" className="scroll-mt-6 rounded-3xl bg-white p-6 ring-1 ring-line md:p-8" aria-labelledby="t3">
            <Step n={3} done={days >= 1} id="t3" title="Jusqu’à quand les candidats peuvent déposer ?" />
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {QUICK.map((k) => {
                const d = toInputDate(new Date(Date.now() + k.days * 864e5));
                return (
                  <button key={k.days} type="button" onClick={() => { setDate(d); setErrs((x) => ({ ...x, date: '' })); }}
                    className={clsx('h-10 rounded-full px-4 text-sm font-medium ring-1 transition-colors', date === d ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white ring-line hover:ring-royal-300')}>
                    {k.label}
                  </button>
                );
              })}
              <label className="ml-1 inline-flex items-center gap-2 text-sm text-mute">
                ou le
                <Input type="date" value={date} min={toInputDate(new Date(Date.now() + 864e5))} onChange={(e) => setDate(e.target.value)} className="h-10 min-h-0 w-auto" aria-label="Date de clôture" />
              </label>
            </div>
            <p className="mt-4 flex items-start gap-2 text-sm text-ink-800">
              <CalendarClock className="mt-0.5 size-4 shrink-0 text-royal-600" aria-hidden />
              <span>{days >= 1 ? <>Ouverture dès la publication, clôture le <strong className="font-semibold">{longDate(date)}</strong> à 23 h 59 · {days} jour{days > 1 ? 's' : ''} pour postuler.</> : 'Choisissez une date dans le futur.'}</span>
            </p>
            {errs.date && <p className="mt-2 text-sm font-medium text-bad">{errs.date}</p>}

            {showDesc ? (
              <div className="mt-6">
                <label htmlFor="desc" className="text-sm font-medium">Présentation commune (facultatif)</label>
                <Textarea id="desc" className="mt-1.5" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Quelques lignes sur l’institution et ce recrutement, affichées sur chaque fiche." />
              </div>
            ) : (
              <button type="button" onClick={() => setShowDesc(true)} className="mt-6 text-sm font-semibold text-royal-700 underline">Ajouter une présentation (facultatif)</button>
            )}
          </section>
        </div>

        {/* Récapitulatif */}
        <aside className="2xl:sticky 2xl:top-8 2xl:self-start" aria-label="Récapitulatif">
          <div className="dark-zone overflow-hidden rounded-3xl bg-ink-900 text-white shadow-[0_30px_60px_-30px_rgba(3,6,26,.6)]">
            <div className="relative p-6">
              <div aria-hidden className="absolute inset-0 opacity-60" style={{ background: `radial-gradient(80% 90% at 100% 0%, ${chosen?.couleurPrimaire || '#2347e0'}, transparent 70%)` }} />
              <div className="relative">
                {chosen ? <OrgLogo e={chosen} size={48} maxRatio={2.6} /> : <span className="grid h-12 w-28 place-items-center rounded-[14px] bg-white/10 text-xs text-mist">Institution</span>}
                <p className="mt-5 text-sm text-mist">{chosen ? `${chosen.nom} recrute` : 'L’institution recrute'}</p>
                <p className="mt-1 flex items-baseline gap-2 font-display">
                  <motion.span key={total} initial={{ opacity: 0.4, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-6xl font-semibold tnum">{fmtNum(total)}</motion.span>
                  <span className="text-lg text-white/80">personne{total > 1 ? 's' : ''}</span>
                </p>
                <p className="text-sm text-mist">sur {filled.length} poste{filled.length > 1 ? 's' : ''}</p>
              </div>
            </div>
            <ul className="divide-y divide-white/10 border-y border-white/10">
              {filled.length ? filled.map((r) => (
                <li key={r.key} className="flex items-center justify-between gap-3 px-6 py-3 text-sm">
                  <span className="min-w-0 truncate">{r.titre}</span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold tnum"><Users className="size-3.5 text-mist" aria-hidden />{r.postes}</span>
                </li>
              )) : <li className="px-6 py-4 text-sm text-mist">Les postes apparaîtront ici.</li>}
            </ul>
            <div className="space-y-4 p-6">
              <p className="text-sm text-mist">
                {days >= 1 ? <>Clôture le <span className="text-white">{longDate(date)}</span>, 23 h 59.</> : 'Date de clôture à choisir.'}
                <span className="mt-1 block text-xs">Barème standard appliqué. Modifiable ensuite dans Concours.</span>
              </p>
              <ErrorNote error={err} />
              <Button size="lg" variant="light" className="w-full" onClick={publish} loading={!!busy} disabled={!!busy}>
                {busy ? `Publication ${busy.done}/${busy.total}…` : <>Publier le recrutement <ArrowRight className="size-4" /></>}
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

function Step({ n, title, done, id }: { n: number; title: string; done: boolean; id: string }) {
  return (
    <h2 id={id} className="flex items-center gap-3 font-display text-xl font-semibold md:text-2xl">
      <span className={clsx('grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors', done ? 'bg-ok text-white' : 'bg-royal-600 text-white')}>
        {done ? <Check className="size-4" strokeWidth={3} aria-hidden /> : n}
      </span>
      {title}
    </h2>
  );
}
