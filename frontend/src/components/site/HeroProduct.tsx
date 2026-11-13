'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Pause, Play, ShieldCheck } from 'lucide-react';
import { clsx } from 'clsx';

/**
 * Aperçu du produit dans le héros : la console de la commission (à gauche)
 * et l'espace candidat sur mobile (devant). Données d'exemple, animées en boucle :
 * un dossier arrive, reçoit son score, passe les deux contrôles, le classement se réordonne.
 */
type Row = { id: string; score: number; c1: boolean; c2: boolean; fresh?: boolean };

const SEED: Row[] = [
  { id: 'BAP-2026-482913', score: 78.4, c1: true, c2: true },
  { id: 'BAP-2026-119054', score: 74.1, c1: true, c2: true },
  { id: 'BAP-2026-660287', score: 71.75, c1: true, c2: false },
  { id: 'BAP-2026-301446', score: 69.2, c1: true, c2: false },
  { id: 'BAP-2026-957120', score: 63.8, c1: false, c2: false },
];
const ARRIVALS = [76.6, 66.4, 81.2, 59.9, 72.3, 68.7];
const ease = [0.23, 1, 0.32, 1] as const;
const fmt = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });

function rid() {
  return `BAP-2026-${String(Math.floor(100000 + Math.random() * 899999))}`;
}

export function HeroProduct({ reduced, title }: { reduced: boolean; title?: string }) {
  const [rows, setRows] = useState<Row[]>(SEED);
  const [paused, setPaused] = useState(false);
  const [mine, setMine] = useState({ score: 0, step: 0 });
  const k = useRef(0);

  useEffect(() => {
    if (reduced || paused) return;
    const id = window.setInterval(() => {
      const score = ARRIVALS[k.current % ARRIVALS.length];
      k.current += 1;
      setRows((cur) => {
        // les dossiers avancent d'un contrôle, un nouveau arrive, on reclasse
        const advanced = cur.map((r) => ({ ...r, fresh: false, c2: r.c2 || r.c1, c1: true }));
        const next = [...advanced, { id: rid(), score, c1: false, c2: false, fresh: true }];
        return next.sort((a, b) => b.score - a.score).slice(0, 5);
      });
      setMine((m) => ({ score: 74.5, step: (m.step + 1) % 4 }));
    }, 3200);
    return () => window.clearInterval(id);
  }, [reduced, paused]);

  useEffect(() => {
    setMine({ score: 74.5, step: reduced ? 3 : 1 });
  }, [reduced]);

  return (
    <div className="relative w-full max-w-[540px]">
      {/* Console */}
      <div className="overflow-hidden rounded-[22px] bg-[#0b1336]/80 shadow-[0_50px_120px_-40px_rgba(0,0,0,.9),0_0_0_1px_rgba(255,255,255,.08)] backdrop-blur-xl">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
          <span className="flex gap-1.5" aria-hidden>
            <i className="size-2.5 rounded-full bg-white/15" />
            <i className="size-2.5 rounded-full bg-white/15" />
            <i className="size-2.5 rounded-full bg-white/15" />
          </span>
          <span className="ml-2 truncate text-xs text-mist">Console de la commission · aperçu</span>
          {!reduced && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="ml-auto grid size-7 place-items-center rounded-full text-mist ring-1 ring-white/15 transition hover:bg-white/10 hover:text-white"
              aria-label={paused ? 'Relancer l’aperçu' : 'Mettre l’aperçu en pause'}
            >
              {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
            </button>
          )}
        </div>

        <div className="p-5">
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-mist">Classement en direct</p>
              <p className="mt-0.5 truncate font-display text-lg font-semibold">{title || 'Chargés de clientèle'}</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ok/15 px-2.5 py-1 text-xs font-medium text-[#6fe0b0]">
              <span className="size-1.5 rounded-full bg-[#6fe0b0]" aria-hidden /> Dépôts ouverts
            </span>
          </div>

          <div className="mt-4 grid grid-cols-[1.4rem_1fr_6.5rem_4.5rem] gap-3 px-2 text-[0.7rem] text-mist">
            <span>#</span>
            <span>Dossier</span>
            <span>Contrôles</span>
            <span className="text-right">Score</span>
          </div>
          <ol className="mt-1.5 space-y-1.5">
            <AnimatePresence initial={false}>
              {rows.map((r, i) => (
                <motion.li
                  key={r.id}
                  layout={!reduced}
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.25 } }}
                  transition={{ duration: 0.6, ease }}
                  className={clsx(
                    'grid grid-cols-[1.4rem_1fr_6.5rem_4.5rem] items-center gap-3 rounded-xl px-2 py-2.5 text-sm',
                    r.fresh ? 'bg-royal-600/25 ring-1 ring-royal-400/50' : 'bg-white/[.04]'
                  )}
                >
                  <span className={clsx('grid size-5 place-items-center rounded-full text-[0.65rem] font-bold tnum', i === 0 ? 'bg-signal text-ink-950' : 'bg-white/10 text-mist')}>{i + 1}</span>
                  <span className="truncate font-mono text-[0.78rem] text-white/90">{r.id}</span>
                  <span className="flex gap-1.5">
                    <Visa on={r.c1} label="C1" />
                    <Visa on={r.c2} label="C2" />
                  </span>
                  <span className="text-right font-display font-semibold tnum">{fmt(r.score)}</span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
          <p className="mt-4 flex items-center gap-2 text-xs text-mist">
            <ShieldCheck className="size-3.5 text-royal-300" aria-hidden />
            Score calculé au dépôt, selon le barème publié du concours.
          </p>
        </div>
      </div>

      {/* Espace candidat (mobile) */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease, delay: 0.9 }}
        className="absolute -bottom-24 -left-12 w-[200px] rounded-[30px] bg-white p-2 text-ink-900 shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)] xl:-left-16"
        aria-hidden
      >
        <div className="rounded-[24px] bg-paper p-4">
          <p className="text-[0.68rem] text-mute">Mon dossier · exemple</p>
          <p className="mt-0.5 font-mono text-[0.72rem] font-semibold">BAP-2026-482913</p>
          <p className="mt-3 font-display text-4xl font-semibold tnum">
            {fmt(mine.score)}
            <span className="text-sm text-mute"> /100</span>
          </p>
          <div className="mt-3 space-y-1.5 text-[0.74rem]">
            {['Dossier déposé', 'Contrôle 1', 'Contrôle 2', 'Éligible'].map((s, i) => (
              <p key={s} className="flex items-center gap-2">
                <span className={clsx('grid size-4 place-items-center rounded-full transition-colors duration-500', i <= mine.step ? 'bg-ok text-white' : 'bg-line text-transparent')}>
                  <Check className="size-2.5" strokeWidth={3.5} />
                </span>
                <span className={i <= mine.step ? 'text-ink-900' : 'text-mute'}>{s}</span>
              </p>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function Visa({ on, label }: { on: boolean; label: string }) {
  return (
    <span
      className={clsx(
        'inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[0.66rem] font-semibold transition-colors duration-500',
        on ? 'bg-royal-500/25 text-royal-200' : 'bg-white/[.05] text-white/35'
      )}
    >
      {on ? <Check className="size-3" strokeWidth={3} aria-hidden /> : <span className="size-3 rounded-full border border-current" aria-hidden />}
      {label}
    </span>
  );
}
