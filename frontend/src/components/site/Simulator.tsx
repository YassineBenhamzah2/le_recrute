'use client';
import { useEffect, useMemo, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { clsx } from 'clsx';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui';
import { computeScore, DEFAULT_RULES } from '@/lib/scoring';
import { isOpen } from '@/lib/format';
import { NIVEAUX, type Offre } from '@/lib/types';

const COLORS: Record<string, string> = {
  age: '#9cabff',
  note: '#3d5bf5',
  mention: '#c3cdff',
  experience: '#6f83fb',
  diplome: '#ffb020',
};

function Slider({ label, value, min, max, step = 1, onChange, unit, format }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; unit?: string; format?: (v: number) => string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-sm">
        <span className="text-mist">{label}</span>
        <span className="font-display text-lg font-semibold tnum text-white">{format ? format(value) : value}{unit && <span className="ml-1 text-sm font-normal text-mist">{unit}</span>}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        className="range mt-3 h-11 w-full cursor-pointer appearance-none bg-transparent [&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-thumb]:-mt-[9px] [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_4px_14px_rgba(0,0,0,.45)] [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full"
        style={{ ['--p' as string]: `${pct}%`, background: 'transparent' }}
      />
    </label>
  );
}

function Total({ value }: { value: number }) {
  const mv = useMotionValue(0);
  const txt = useTransform(mv, (v) => v.toFixed(1).replace('.', ','));
  useEffect(() => {
    const c = animate(mv, value, { duration: 0.6, ease: [0.23, 1, 0.32, 1] });
    return c.stop;
  }, [value, mv]);
  return <motion.span className="tnum">{txt}</motion.span>;
}

export function Simulator({ offres = [] }: { offres?: Offre[] }) {
  const open = useMemo(() => offres.filter((o) => isOpen(o)), [offres]);
  const [offreId, setOffreId] = useState<string>('');
  const [age, setAge] = useState(26);
  const [niveau, setNiveau] = useState('Bac+3');
  const [moyenne, setMoyenne] = useState(13.5);
  const [mention, setMention] = useState('Bien');
  const [moisSpec, setMoisSpec] = useState(12);
  const [moisAutre, setMoisAutre] = useState(6);

  const offre = open.find((o) => o._id === offreId);
  const rules = offre?.scoringRules || DEFAULT_RULES;
  const specName = rules.experience?.nomSpecialite || 'spécialité';

  const result = useMemo(() => {
    const now = new Date();
    const birth = new Date(now.getFullYear() - age, now.getMonth(), now.getDate() - 1).toISOString().slice(0, 10);
    const ago = (m: number) => new Date(now.getTime() - m * 30.44 * 86400000).toISOString().slice(0, 10);
    const today = now.toISOString().slice(0, 10);
    const experiences = [
      ...(moisSpec ? [{ domaine: 'Spécialité directe', fonctionOccupee: specName, entreprise: '', dateDebut: ago(moisSpec + moisAutre), dateFin: ago(moisAutre) }] : []),
      ...(moisAutre ? [{ domaine: 'Autre', fonctionOccupee: '', entreprise: '', dateDebut: ago(moisAutre), dateFin: today }] : []),
    ];
    return computeScore({ niveauEtude: niveau, methodeNotation: 'Moyenne générale (OFPPT)', moyenneOFFPT: moyenne, mention, experiences }, birth, rules);
  }, [age, niveau, moyenne, mention, moisSpec, moisAutre, rules, specName]);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
      <form className="space-y-7" onSubmit={(e) => e.preventDefault()} aria-label="Votre profil">
        <label className="block">
          <span className="text-sm text-mist">Barème appliqué</span>
          <select value={offreId} onChange={(e) => setOffreId(e.target.value)}
            className="mt-2 h-12 w-full appearance-none rounded-xl border border-white/15 bg-white/[.06] px-4 text-white outline-none transition focus:border-royal-300">
            <option value="" className="text-ink-900">Barème standard de la plateforme</option>
            {open.map((o) => <option key={o._id} value={o._id} className="text-ink-900">{o.titre} — {o.entrepriseSigle}</option>)}
          </select>
        </label>
        <Slider label="Votre âge" value={age} min={18} max={45} onChange={setAge} unit="ans" />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm text-mist">Niveau d'études</span>
            <select value={niveau} onChange={(e) => setNiveau(e.target.value)} className="mt-2 h-12 w-full appearance-none rounded-xl border border-white/15 bg-white/[.06] px-4 text-white outline-none focus:border-royal-300">
              {NIVEAUX.map((n) => <option key={n.value} value={n.value} className="text-ink-900">{n.value.replace('+', ' +')}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-sm text-mist">Mention</span>
            <select value={mention} onChange={(e) => setMention(e.target.value)} className="mt-2 h-12 w-full appearance-none rounded-xl border border-white/15 bg-white/[.06] px-4 text-white outline-none focus:border-royal-300">
              {['Passable', 'Assez Bien', 'Bien', 'Tres Bien'].map((m) => <option key={m} value={m} className="text-ink-900">{m.replace('Tres', 'Très')}</option>)}
            </select>
          </label>
        </div>
        <Slider label="Moyenne générale" value={moyenne} min={8} max={20} step={0.25} onChange={setMoyenne} unit="/ 20" format={(v) => v.toFixed(2).replace('.', ',')} />
        <Slider label={`Expérience en ${specName.toLowerCase()}`} value={moisSpec} min={0} max={60} onChange={setMoisSpec} unit="mois" />
        <Slider label="Autre expérience" value={moisAutre} min={0} max={60} onChange={setMoisAutre} unit="mois" />
      </form>

      <div className="lg:sticky lg:top-28 lg:self-start">
        <p className="text-sm text-mist">Votre score estimé</p>
        <p className="mt-1 font-display font-semibold leading-none text-white" aria-live="polite">
          <span className="text-[clamp(4.5rem,11vw,8.5rem)]"><Total value={result.total} /></span>
          <span className="ml-2 text-2xl text-mist">/ {result.max}</span>
        </p>
        <div className="mt-8 flex h-3 overflow-hidden rounded-full bg-white/10" aria-hidden>
          {result.lines.map((l) => (
            <motion.span key={l.key} className="h-full" style={{ background: COLORS[l.key] }} animate={{ width: `${(l.points / result.max) * 100}%` }} transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }} />
          ))}
        </div>
        <ul className="mt-6 divide-y divide-white/10 border-y border-white/10">
          {result.lines.map((l) => (
            <li key={l.key} className="flex items-center gap-4 py-3.5">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: COLORS[l.key] }} aria-hidden />
              <span className="flex-1">
                <span className="block text-[0.95rem] font-medium text-white">{l.label}</span>
                <span className="block text-sm text-mist">{l.detail}</span>
              </span>
              <span className={clsx('text-right tnum', l.actif ? 'text-white' : 'text-mist')}>
                <span className="font-display text-lg font-semibold">{l.points.toString().replace('.', ',')}</span>
                <span className="text-sm text-mist"> / {l.max}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-mist">
          Calcul identique à celui du serveur au moment du dépôt. Le score officiel reste celui de votre dossier contrôlé par la commission.
        </p>
        <Button href={offre ? `/concours/${offre._id}` : '/concours'} variant="light" size="lg" className="mt-7">
          {offre ? 'Voir ce concours' : 'Trouver un concours'} <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
