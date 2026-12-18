'use client';
import Link from 'next/link';
import { Still } from './Still';
import { MEDIA_DEFAULTS, useCms, useMedias } from '@/lib/cms';
import { OrgLogo } from './OrgLogo';
import { useLayoutEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, FileCheck2, Minus, Plus, QrCode, ShieldCheck, Stamp } from 'lucide-react';
import { Button, Countdown, Skeleton } from '@/components/ui';
import { ConcoursRow, OrgMark } from './ConcoursRow';
import { DEFAULT_RULES } from '@/lib/scoring';
import type { Entreprise, Offre } from '@/lib/types';

const ease = [0.23, 1, 0.32, 1] as const;

export function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-12% 0px' }} transition={{ duration: 0.8, ease, delay }}>
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ Concours ouverts */
export function OpenNow({ offres, loading }: { offres: Offre[]; loading: boolean }) {
  return (
    <section className="relative bg-paper py-24 md:py-32" aria-labelledby="ouverts">
      <div className="mx-auto max-w-[1320px] px-5 md:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <Reveal>
            <h2 id="ouverts" className="max-w-2xl font-display text-[clamp(2.3rem,5vw,4.2rem)] font-semibold leading-[0.98]">
              Ils ferment bientôt. <span className="text-mute">Le vôtre aussi.</span>
            </h2>
            <p className="mt-5 max-w-xl text-mute">Les concours ouverts, triés par date de clôture. Passé l’heure limite, le dépôt se ferme pour tout le monde.</p>
          </Reveal>
          <Button href="/concours" variant="outline">Tous les concours <ArrowRight className="size-4" /></Button>
        </div>
        <div className="mt-12 border-t border-line">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="my-4 h-16" />)
            : offres.slice(0, 5).map((o, i) => (
                <Reveal key={o._id} delay={i * 0.05}><ConcoursRow o={o} /></Reveal>
              ))}
          {!loading && offres.length === 0 && <p className="py-12 text-center text-mute">Aucun concours ouvert pour le moment. Les institutions publient régulièrement : revenez bientôt.</p>}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Parcours horizontal */
const card = 'rounded-2xl bg-white p-5 text-ink-900 shadow-[0_30px_60px_-30px_rgba(3,6,26,.6)]';
export const STEPS = [
  {
    t: 'Vous déposez',
    d: 'Profil, diplômes et notes, expériences, pièces justificatives. Un seul dépôt par concours, verrouillé à l’envoi.',
    v: (
      <div className={card}>
        <p className="text-xs text-mute">Accusé de réception · exemple</p>
        <p className="mt-1 font-mono text-xl font-semibold tracking-tight">BAP-2026-482913</p>
        <div className="mt-4 flex items-center gap-3 border-t border-line pt-4 text-sm">
          <QrCode className="size-9 text-ink-900" aria-hidden />
          <span className="text-mute">Numéro unique, horodaté, vérifiable par QR code.</span>
        </div>
      </div>
    ),
  },
  {
    t: 'Le score tombe',
    d: 'Le serveur applique le barème du concours à la seconde du dépôt. Les points de chaque critère restent au dossier.',
    v: (
      <div className={card}>
        {([['Âge', 7, 10], ['Moyenne', 20, 40], ['Expérience', 11.3, 30], ['Diplôme', 15, 20]] as const).map(([l, v, m]) => (
          <div key={l} className="mb-3 last:mb-0">
            <div className="flex justify-between text-sm"><span>{l}</span><span className="tnum text-mute">{String(v).replace('.', ',')} / {m}</span></div>
            <div className="mt-1.5 h-1.5 rounded-full bg-paper-2"><div className="h-full rounded-full bg-royal-600" style={{ width: `${(v / m) * 100}%` }} /></div>
          </div>
        ))}
        <p className="mt-4 border-t border-line pt-3 text-right font-display text-2xl font-semibold tnum">53,3 <span className="text-base text-mute">/ 100</span></p>
      </div>
    ),
  },
  {
    t: 'Premier contrôle',
    d: 'Un membre de la commission ouvre chaque pièce : CIN, relevés, diplôme, attestations. Il déclare le dossier conforme ou signale la pièce manquante.',
    v: (
      <div className={clsx(card, 'relative')}>
        {['Copie CIN', 'Relevés de notes', 'Copie du diplôme', 'Attestation de travail'].map((x) => (
          <p key={x} className="flex items-center gap-2.5 border-b border-line py-2.5 text-sm last:border-0"><Check className="size-4 text-ok" aria-hidden />{x}</p>
        ))}
        <span className="absolute -right-3 -top-4 rotate-[8deg] rounded-lg border-2 border-ok bg-white px-3 py-1 font-display text-sm font-bold tracking-wider text-ok">CONFORME</span>
      </div>
    ),
  },
  {
    t: 'Second regard',
    d: 'Un second contrôle statue sur l’éligibilité. En cas de refus, le motif est obligatoire : âge, niveau, diplôme ou pièce manquante.',
    v: (
      <div className={card}>
        <div className="flex items-center gap-3 text-sm"><Stamp className="size-4 text-royal-600" aria-hidden /> Contrôle 1 · validé</div>
        <div className="mt-3 flex items-center gap-3 text-sm"><ShieldCheck className="size-4 text-royal-600" aria-hidden /> Contrôle 2 · validé</div>
        <span className="mt-5 inline-block rotate-[-4deg] rounded-lg border-2 border-royal-600 px-3 py-1 font-display text-sm font-bold tracking-wider text-royal-600">ÉLIGIBLE</span>
      </div>
    ),
  },
  {
    t: 'Le classement',
    d: 'Les dossiers conformes et éligibles sont classés par score. L’institution convoque dans l’ordre ; la trace de chaque décision reste au dossier.',
    v: (
      <ol className={clsx(card, 'p-3')}>
        {([['BAP-…-482913', 78.4], ['BAP-…-119054', 74.1], ['BAP-…-660287', 71.75], ['BAP-…-301446', 69.2]] as const).map(([n, s], i) => (
          <li key={n} className={clsx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm', i === 0 && 'bg-[#fff4dc]')}>
            <span className={clsx('grid size-6 place-items-center rounded-full text-xs font-bold tnum', i === 0 ? 'bg-signal text-ink-950' : 'bg-paper-2 text-mute')}>{i + 1}</span>
            <span className="flex-1 font-mono text-[0.8rem]">{n}</span>
            <span className="font-semibold tnum">{String(s).replace('.', ',')}</span>
          </li>
        ))}
      </ol>
    ),
  },
];

export function Parcours() {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  // useLayoutEffect : GSAP retire son pin-spacer AVANT que React ne démonte la section
  // (sinon « removeChild: the node to be removed is not a child of this node »).
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const t = track.current!;
      const dist = () => t.scrollWidth - window.innerWidth + 64;
      const tw = gsap.to(t, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: wrap.current, start: 'top top', end: () => `+=${dist()}`, scrub: 0.6, pin: true, invalidateOnRefresh: true } });
      gsap.utils.toArray<HTMLElement>('[data-step]').forEach((el) => {
        gsap.fromTo(el.querySelector('[data-visual]'), { y: 60, rotate: -3, opacity: 0.25 }, { y: 0, rotate: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: el, containerAnimation: tw, start: 'left 95%', end: 'left 50%', scrub: true } });
      });
    });
    return () => mm.revert();
  }, []);
  return (
    <section id="parcours" className="dark-zone relative overflow-hidden bg-ink-900 text-white" aria-labelledby="parcours-titre">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_60%_at_20%_0%,rgba(35,71,224,.35),transparent_70%)]" />
      {/* GSAP épingle ce div (enveloppé dans un pin-spacer), jamais la <section> gérée par React */}
      <div ref={wrap} className="relative flex min-h-[100svh] flex-col justify-center py-24">
        <div className="mx-auto w-full max-w-[1320px] px-5 md:px-8">
          <h2 id="parcours-titre" className="max-w-3xl font-display text-[clamp(2.3rem,5vw,4.2rem)] font-semibold leading-[0.98]">Du dépôt au classement, sans angle mort.</h2>
          <p className="mt-5 max-w-xl text-mist">Cinq étapes, toujours dans le même ordre. Vous suivez la vôtre depuis votre espace.</p>
        </div>
        <div ref={track} className="mt-14 flex flex-col gap-6 px-5 md:px-8 lg:w-max lg:flex-row lg:gap-8 lg:pl-[max(2rem,calc((100vw-1320px)/2+2rem))]">
          {STEPS.map((s, i) => (
            <article key={s.t} data-step className="flex flex-col gap-8 rounded-[28px] bg-white/[.04] p-7 ring-1 ring-white/10 lg:w-[400px]">
              <div>
                <p className="font-display text-sm font-semibold text-royal-300 tnum">Étape {i + 1} sur 5</p>
                <h3 className="mt-2 font-display text-3xl font-semibold">{s.t}</h3>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-mist">{s.d}</p>
              </div>
              <div data-visual className="mt-auto">{s.v}</div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Institutions */
const CRIT = [
  { k: 'age', l: 'Âge', w: DEFAULT_RULES.age.poidsMax, c: '#9cabff' },
  { k: 'note', l: 'Moyenne', w: DEFAULT_RULES.note.poidsMax, c: '#3d5bf5' },
  { k: 'mention', l: 'Mention', w: DEFAULT_RULES.mention.poidsMax, c: '#1a2f8f' },
  { k: 'experience', l: 'Expérience', w: DEFAULT_RULES.experience.poidsMax, c: '#6f83fb' },
  { k: 'diplome', l: 'Diplôme', w: DEFAULT_RULES.diplome.poidsMax, c: '#ffb020' },
];
export function ForInstitutions() {
  const [on, setOn] = useState<Record<string, boolean>>({ age: true, note: true, mention: false, experience: true, diplome: true });
  const [w, setW] = useState<Record<string, number>>(Object.fromEntries(CRIT.map((c) => [c.k, c.w])));
  const total = CRIT.reduce((s, c) => s + (on[c.k] ? w[c.k] : 0), 0);
  const rows = [
    ['Un barème par concours', 'Activez les critères, fixez leur poids, nommez la spécialité qui compte pleinement dans l’expérience.'],
    ['Plusieurs institutions, une plateforme', 'Chaque organisation a ses couleurs, son logo, l’entête et le pied de son accusé de réception.'],
    ['La commission en double regard', 'Contrôle 1 puis contrôle 2, avec le nom du contrôleur, la conformité, l’éligibilité et le motif au dossier.'],
    ['Le périmètre de chaque compte', 'Le maître d’ouvrage ne voit que les candidatures de son institution. L’administrateur voit tout.'],
  ];
  return (
    <section className="bg-paper py-24 md:py-32" aria-labelledby="institutions-titre">
      <div className="mx-auto grid max-w-[1320px] gap-14 px-5 md:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div>
          <Reveal>
            <h2 id="institutions-titre" className="font-display text-[clamp(2.3rem,5vw,4.2rem)] font-semibold leading-[0.98]">Votre concours, vos règles. Écrites avant l’ouverture.</h2>
            <p className="mt-5 max-w-lg text-mute">Pour les ministères, banques, offices et agences qui recrutent par concours : publiez, fixez le barème, laissez la commission trancher.</p>
          </Reveal>
          <dl className="mt-12 border-t border-line">
            {rows.map(([t, d], i) => (
              <Reveal key={t} delay={i * 0.06}>
                <div className="grid gap-1 border-b border-line py-5 md:grid-cols-[14rem_1fr] md:gap-6">
                  <dt className="font-display text-lg font-semibold leading-snug">{t}</dt>
                  <dd className="text-[0.95rem] text-mute">{d}</dd>
                </div>
              </Reveal>
            ))}
          </dl>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button href="/connexion">Ouvrir la console</Button>
            <Button href="/institutions" variant="outline">Institutions inscrites</Button>
          </div>
        </div>

        <Reveal className="lg:pt-6">
          <div className="rounded-[28px] bg-white p-6 shadow-[0_40px_80px_-40px_rgba(6,11,36,.35)] ring-1 ring-line md:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-mute">Barème du concours</p>
                <p className="font-display text-xl font-semibold">Essayez : ajustez les poids</p>
              </div>
              <span className={clsx('rounded-full px-3 py-1 text-sm font-semibold tnum', total === 100 ? 'bg-[#e7f6ef] text-ok' : 'bg-[#fff4dc] text-[#8a5600]')}>{total} / 100</span>
            </div>
            <div className="mt-6 flex h-4 overflow-hidden rounded-full bg-paper-2" aria-hidden>
              {CRIT.map((c) => (
                <motion.span key={c.k} style={{ background: c.c }} animate={{ width: on[c.k] ? `${(w[c.k] / Math.max(100, total)) * 100}%` : '0%' }} transition={{ duration: 0.45, ease }} />
              ))}
            </div>
            <ul className="mt-6 divide-y divide-line">
              {CRIT.map((c) => (
                <li key={c.k} className="flex items-center gap-3 py-2.5">
                  <button type="button" role="switch" aria-checked={on[c.k]} aria-label={`Critère ${c.l}`} onClick={() => setOn((o) => ({ ...o, [c.k]: !o[c.k] }))}
                    className={clsx('relative h-6 w-10 shrink-0 rounded-full transition-colors duration-200', on[c.k] ? 'bg-royal-600' : 'bg-line')}>
                    <span className={clsx('absolute left-0 top-0.5 size-5 rounded-full bg-white shadow transition-transform duration-200 ease-[var(--ease-out)]', on[c.k] ? 'translate-x-[18px]' : 'translate-x-0.5')} />
                  </button>
                  <span className="size-2.5 rounded-full" style={{ background: c.c }} aria-hidden />
                  <span className={clsx('flex-1 text-[0.95rem]', !on[c.k] && 'text-mute line-through decoration-line')}>{c.l}</span>
                  <div className="flex items-center gap-1">
                    <button type="button" aria-label={`Réduire ${c.l}`} disabled={!on[c.k] || w[c.k] <= 0} onClick={() => setW((x) => ({ ...x, [c.k]: x[c.k] - 5 }))} className="grid size-10 place-items-center rounded-full hover:bg-paper-2 disabled:opacity-30"><Minus className="size-3.5" /></button>
                    <span className="w-14 text-center font-semibold tnum">{on[c.k] ? w[c.k] : 0} pts</span>
                    <button type="button" aria-label={`Augmenter ${c.l}`} disabled={!on[c.k] || w[c.k] >= 60} onClick={() => setW((x) => ({ ...x, [c.k]: x[c.k] + 5 }))} className="grid size-10 place-items-center rounded-full hover:bg-paper-2 disabled:opacity-30"><Plus className="size-3.5" /></button>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex items-center gap-2 text-sm text-mute"><FileCheck2 className="size-4 shrink-0 text-royal-600" aria-hidden /> Les candidats voient ce barème sur la fiche du concours avant de postuler.</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Organisations */
export function Orgs({ list }: { list: Entreprise[] }) {
  if (!list.length) return null;
  const items = Array.from({ length: Math.max(2, Math.ceil(12 / list.length)) }, () => list).flat();
  return (
    <section className="overflow-hidden border-y border-line bg-white py-9" aria-label="Institutions qui recrutent sur Recruteo">
      <div className="flex w-max animate-marquee gap-12 hover:[animation-play-state:paused]">
        {[...items, ...items].map((e, i) => (
          <Link key={i} href={`/institutions/${e._id}`} tabIndex={i < list.length ? 0 : -1} aria-hidden={i >= list.length || undefined} className="flex items-center gap-3 whitespace-nowrap text-mute transition-colors hover:text-ink-900">
            <OrgLogo e={e} size={40} />
            <span className="text-[0.95rem] font-medium">{e.nom}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ FAQ */
export const FAQ_DEFAUT: [string, string][] = [
  ['Qui peut postuler ?', 'Toute personne qui crée un compte candidat et remplit les conditions du concours. Les comptes institutionnels (RH, administrateurs, commission) ne peuvent pas déposer de dossier : le serveur le refuse.'],
  ['Comment mon score est-il calculé ?', 'Chaque concours publie son barème : âge, moyenne académique, mention, expérience et niveau de diplôme, chacun avec un poids maximum. Le calcul se fait au dépôt. Le simulateur applique exactement les mêmes règles.'],
  ['Puis-je postuler deux fois au même concours ?', 'Non. Un seul dossier par concours et par candidat. Vous pouvez en revanche postuler à plusieurs concours.'],
  ['Quels documents préparer ?', 'Copie de la CIN, relevés de notes, copie des diplômes et, si vous avez de l’expérience, les attestations de travail. PDF, JPG ou PNG, 15 Mo maximum par fichier.'],
  ['Que veulent dire « conforme » et « éligible » ?', 'Conforme : les pièces demandées sont présentes et lisibles (premier contrôle). Éligible : le profil remplit les conditions du concours (second contrôle). En cas de refus, le motif est inscrit au dossier.'],
  ['Comment prouver que j’ai déposé ?', 'À l’envoi, vous recevez un accusé de réception avec un numéro de dossier unique et un QR code. Il reste téléchargeable depuis votre espace.'],
  ['Que deviennent mes données ?', 'Elles servent uniquement au traitement de vos candidatures, conformément à la loi 09-08 relative à la protection des données personnelles (CNDP).'],
];
export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const cms = useCms('accueil');
  const FAQ: [string, string][] = cms?.faq?.length ? cms.faq.filter((x) => x.q.trim()).map((x) => [x.q, x.r]) : FAQ_DEFAUT;
  return (
    <section id="faq" className="bg-paper py-24 md:py-32" aria-labelledby="faq-titre">
      <div className="mx-auto grid max-w-[1320px] gap-12 px-5 md:px-8 lg:grid-cols-[0.8fr_1.2fr]">
        <h2 id="faq-titre" className="font-display text-[clamp(2.3rem,5vw,4.2rem)] font-semibold leading-[0.98]">Les questions qu’on nous pose.</h2>
        <div className="border-t border-line">
          {FAQ.map(([q, a], i) => (
            <div key={q} className="border-b border-line">
              <h3>
                <button className="flex w-full items-center justify-between gap-6 py-5 text-left font-display text-lg font-semibold md:text-xl" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                  {q}
                  <span className={clsx('grid size-9 shrink-0 place-items-center rounded-full border border-line transition-[transform,background-color,color] duration-300', open === i && 'rotate-45 bg-ink-900 text-white')} aria-hidden><Plus className="size-4" /></span>
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease }} className="overflow-hidden">
                    <p className="max-w-2xl pb-6 text-mute">{a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Dernier appel */
export function LastCall({ next }: { next?: Offre }) {
  const medias = useMedias();
  const custom = medias.dernierAppelImage !== MEDIA_DEFAULTS.dernierAppelImage;
  return (
    <section className="dark-zone grain relative flex min-h-[100svh] items-center overflow-hidden bg-ink-950 text-white" aria-labelledby="dernier-appel">
      {/* le dernier soir avant la clôture : elle dépose son dossier (image en miroir : elle regarde le compte à rebours) */}
      <Still src={custom ? medias.dernierAppelImage : '/cinema/01'} flip={!custom} position="50% 45%" parallax={0.2} />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,6,26,.94)_0%,rgba(3,6,26,.72)_38%,rgba(3,6,26,.1)_66%)] max-md:bg-[linear-gradient(180deg,rgba(3,6,26,.55)_0%,rgba(3,6,26,.9)_60%)]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink-950 to-transparent" />
      <div className="relative mx-auto w-full max-w-[1320px] px-5 py-24 md:px-8 md:py-32">
        {next ? (
          <div className="max-w-[40rem]">
            <p className="inline-flex items-center gap-2.5 text-signal">
              <span className="relative flex size-2.5" aria-hidden>
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-signal opacity-70" />
                <span className="relative inline-flex size-2.5 rounded-full bg-signal" />
              </span>
              Dernier appel
            </p>
            <h2 id="dernier-appel" className="mt-4 font-display text-[clamp(2.6rem,6vw,5.4rem)] font-semibold leading-[0.95]">
              Le dépôt <span className="font-serif font-normal italic text-royal-200" style={{ letterSpacing: '-0.02em' }}>ferme dans</span>
            </h2>
            <Countdown to={next.dateLimite} className="mt-8 text-white" />
            <Link href={`/concours/${next._id}`} className="group mt-10 block max-w-xl rounded-2xl bg-white/[.06] p-5 ring-1 ring-white/12 backdrop-blur-md transition hover:bg-white/10">
              <span className="block text-sm text-mist">{next.entrepriseNom} · {next.postes} poste{next.postes > 1 ? 's' : ''}</span>
              <span className="mt-1 block font-display text-xl font-semibold leading-snug md:text-2xl">{next.titre}</span>
            </Link>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href={`/postuler/${next._id}`} variant="light" size="lg">Déposer mon dossier <ArrowRight className="size-4" /></Button>
              <Button href={`/concours/${next._id}`} variant="ghost" size="lg" className="text-white ring-1 ring-white/25 hover:bg-white/10">Lire la fiche</Button>
            </div>
          </div>
        ) : (
          <>
            <h2 id="dernier-appel" className="max-w-3xl font-display text-[clamp(2.4rem,6vw,5.2rem)] font-semibold leading-[0.95]">Le prochain concours se prépare maintenant.</h2>
            <Button href="/inscription" variant="light" size="lg" className="mt-10">Créer mon compte</Button>
          </>
        )}
      </div>
    </section>
  );
}
