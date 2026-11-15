'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion } from 'motion/react';
import { ArrowDown, ArrowRight, ShieldCheck } from 'lucide-react';
import { Button, Countdown } from '@/components/ui';
import { useReducedMotion } from '@/lib/hooks';
import type { Entreprise, Offre } from '@/lib/types';
import { OrgLogo } from './OrgLogo';

const HeroScene = dynamic(() => import('./HeroScene').then((m) => m.HeroScene), { ssr: false });
const HeroProduct = dynamic(() => import('./HeroProduct').then((m) => m.HeroProduct), { ssr: false });

const ease = [0.23, 1, 0.32, 1] as const;
// Le film du parcours (Higgsfield) : quatre plans, coupes à 2,83 s, 5,46 s et 8,21 s.
const CHAPTERS = [
  { at: 0, t: 'Le dépôt', d: 'Un soir, le dossier part. Le score tombe à la seconde.' },
  { at: 2.83, t: 'Le concours', d: 'Les mêmes épreuves, la même règle pour tous.' },
  { at: 5.46, t: 'La commission', d: 'Deux contrôles. Chaque refus porte son motif.' },
  { at: 8.21, t: 'Le classement', d: 'Classés au mérite. La porte s’ouvre.' },
];
const FILM_END = 12.04;
// fenêtre [a,b] de visibilité d'une phase, avec fondu de largeur f
const win = (p: number, a: number, b: number, f = 0.06) =>
  Math.max(0, Math.min(1, (p - a) / f, (b - p) / f));

export function Hero({ next, openCount, orgs = [], tenant }: { next?: Offre; openCount: number | null; orgs?: Entreprise[]; tenant?: Entreprise }) {
  const short = tenant ? (tenant.nom.length <= 18 ? tenant.nom : tenant.sigle) : '';
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const phases = useRef<(HTMLDivElement | null)[]>([]);
  const reduced = useReducedMotion();
  const product = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const film = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const finale = useRef<HTMLDivElement>(null);
  const finaleVideo = useRef<HTMLVideoElement>(null);
  const chapters = useRef<HTMLDivElement>(null);
  const [hasVideo, setHasVideo] = useState(true);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const [chapter, setChapter] = useState(0);
  const chapterRef = useRef(0);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = section.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = reduced ? 0 : Math.min(1, Math.max(0, -r.top / total));
      progress.current = p;
      const vis = [win(p, -1, 0.2, 0.08), win(p, 0.3, 0.52), win(p, 0.56, 0.76), win(p, 0.86, 2, 0.08)];
      phases.current.forEach((ph, i) => {
        if (!ph) return;
        const v = vis[i];
        ph.style.opacity = String(v);
        ph.style.transform = `translate3d(0, ${(1 - v) * (i === 0 ? -18 : 22)}px, 0)`;
        ph.style.filter = v < 1 ? `blur(${(1 - v) * 8}px)` : 'none';
        ph.style.pointerEvents = v > 0.6 ? 'auto' : 'none';
        ph.setAttribute('aria-hidden', v < 0.5 ? 'true' : 'false');
      });
      // la caméra pousse vers la ligne de lumière, puis le film s'efface derrière la console
      const dim = Math.min(1, Math.max(0, (p - 0.1) / 0.25));
      if (film.current) {
        film.current.style.transform = `scale(${1 + p * 0.35})`;
        film.current.style.opacity = String(1 - dim * 0.72 - win(p, 0.72, 2, 0.12) * 0.24);
      }
      const fin = win(p, 0.78, 2, 0.1);
      if (scene.current) scene.current.style.opacity = String(dim * (1 - fin));
      if (finale.current) {
        finale.current.style.opacity = String(fin);
        finale.current.style.visibility = fin > 0.001 ? 'visible' : 'hidden';
        finale.current.style.transform = `scale(${1.08 - fin * 0.08})`;
        const fv = finaleVideo.current;
        if (fv && !reduced) {
          // une seule lecture à chaque arrivée dans la phase ; on rembobine quand on la quitte
          if (fin > 0.01 && fv.paused && !fv.ended) fv.play().catch(() => {});
          else if (fin <= 0.01 && (fv.currentTime > 0 || !fv.paused)) { fv.pause(); fv.currentTime = 0; }
        }
      }
      if (chapters.current) {
        const c = 1 - Math.min(1, Math.max(0, (p - 0.04) / 0.1));
        chapters.current.style.opacity = String(c);
        chapters.current.style.visibility = c < 0.01 ? 'hidden' : 'visible';
      }
      if (product.current) {
        const v = win(p, 0.2, 0.8, 0.08);
        product.current.style.opacity = String(v);
        product.current.style.transform = `translate3d(0, ${(1 - v) * -30}px, 0) scale(${0.96 + v * 0.04})`;
        product.current.style.pointerEvents = v > 0.6 ? 'auto' : 'none';
      }
      const vid = video.current;
      if (vid) {
        // chapitres synchronisés sur le film
        const ct = vid.currentTime;
        let c = 0;
        CHAPTERS.forEach((ch, i) => { if (ct >= ch.at) c = i; });
        bars.current.forEach((b, i) => {
          if (!b) return;
          const a = CHAPTERS[i].at, z = CHAPTERS[i + 1]?.at ?? FILM_END;
          b.style.transform = `scaleX(${Math.min(1, Math.max(0, (ct - a) / (z - a)))})`;
        });
        if (c !== chapterRef.current) { chapterRef.current = c; setChapter(c); }
      }
      if (vid && !reduced) {
        if (p < 0.98 && vid.paused) vid.play().catch(() => {});
        else if (p >= 0.98 && !vid.paused) vid.pause();
      }
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  return (
    <section ref={section} className={reduced ? 'relative' : 'relative h-[340vh]'} aria-label="Présentation">
      <div className="dark-zone grain sticky top-0 h-[100svh] overflow-hidden bg-ink-950 text-white">
        {/* Le film du parcours (Higgsfield) : le dépôt, le concours, la commission, le classement.
            Décalé vers la droite sur grand écran pour laisser la place au titre.
            Au défilement, la caméra pousse et le film s'éteint : la console prend le relais. */}
        <div ref={film} aria-hidden className="absolute inset-0 origin-[64%_50%] will-change-[transform,opacity]">
          {hasVideo ? (
            <video
              ref={video}
              className="still-in absolute inset-y-0 left-0 h-full w-full object-cover md:left-[14%] md:[mask-image:linear-gradient(90deg,transparent,#000_18%)]"
              src="/hero/parcours.mp4"
              poster="/hero/parcours-poster.jpg"
              muted
              loop
              playsInline
              autoPlay={!reduced}
              preload="auto"
              onError={() => setHasVideo(false)}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/hero/parcours-poster.jpg" alt="" className="still-in absolute inset-y-0 left-0 h-full w-full object-cover md:left-[14%] md:[mask-image:linear-gradient(90deg,transparent,#000_18%)]" />
          )}
        </div>
        {/* Plan final (Higgsfield) : la porte s'ouvre. Elle sort de la nuit vers l'aube, recrutée.
            Ralenti, joué une fois à l'entrée de la phase, puis il reste sur sa dernière image. */}
        <div ref={finale} aria-hidden className="absolute inset-0 opacity-0" style={{ visibility: 'hidden' }}>
          <video
            ref={finaleVideo}
            className="absolute inset-y-0 left-0 h-full w-full object-cover object-[50%_40%] md:left-[20%] md:[mask-image:linear-gradient(90deg,transparent,#000_22%)]"
            src="/hero/porte.mp4"
            poster="/hero/porte-poster.jpg"
            muted
            playsInline
            preload="none"
          />
          <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_70%_40%,transparent_40%,rgba(3,6,26,.55))]" />
        </div>
        <div ref={scene} aria-hidden className="absolute inset-0 opacity-0 mix-blend-screen">
          <HeroScene progressRef={progress} reduced={reduced} />
        </div>
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,6,26,.35)_0%,rgba(3,6,26,.55)_50%,rgba(3,6,26,.85)_100%)] md:bg-[linear-gradient(90deg,rgba(3,6,26,.88)_0%,rgba(3,6,26,.5)_36%,rgba(3,6,26,0)_62%)]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink-950 to-transparent" />

        <div className="relative mx-auto flex h-full max-w-[1320px] flex-col px-5 pb-8 pt-[110px] md:px-8">
          {/* Phase 0 : la promesse */}
          <div ref={(e) => { phases.current[0] = e; }} className="absolute inset-x-5 top-[16vh] max-w-[46rem] md:inset-x-8 md:top-[17vh] lg:max-w-[40rem]">
            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay: 0.05 }}
              className="mb-7 inline-flex items-center gap-2.5 rounded-full bg-white/[.07] py-1.5 pl-2 pr-4 text-sm text-white/90 ring-1 ring-white/15 backdrop-blur-md">
              {tenant ? (
                <>
                  <OrgLogo e={tenant} size={30} maxRatio={3} className="rounded-full shadow-none ring-0" />
                  Recrutement public chez {tenant.nom}
                </>
              ) : (
                <>
                  <span className="grid size-6 place-items-center rounded-full bg-royal-600 text-[0.62rem] font-bold" aria-hidden>MA</span>
                  Portail national des concours et recrutements publics
                </>
              )}
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 28, filter: 'blur(10px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 1.1, ease, delay: 0.15 }}
              className="font-display text-[clamp(2.9rem,7.4vw,6rem)] font-semibold leading-[0.95] lg:text-[clamp(3.2rem,5.4vw,5.3rem)]">
              {tenant ? <>Rejoindre {short}, </> : <>Le recrutement public, </>}
              <span className="font-serif font-normal italic text-royal-200" style={{ letterSpacing: '-0.02em' }}>au mérite.</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease, delay: 0.45 }}
              className="mt-7 max-w-[34rem] text-[1.08rem] leading-relaxed text-mist md:text-lg">
              {tenant ? `${tenant.nom} publie ici ses concours et recrutements.` : 'Ministères, banques publiques, offices et agences publient ici leurs concours.'} Chaque dossier reçoit son score au barème officiel dès le dépôt, puis passe deux contrôles de la commission. Personne ne contourne la file.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease, delay: 0.6 }} className="mt-9 flex flex-wrap gap-3">
              <Button href="/concours" variant="light" size="lg">
                Voir les concours ouverts{openCount !== null && <span className="rounded-full bg-royal-600 px-2 py-0.5 text-xs text-white tnum">{openCount}</span>}
              </Button>
              <Button href="/simulateur" variant="ghost" size="lg" className="text-white ring-1 ring-white/20 hover:bg-white/10">Calculer mon score</Button>
            </motion.div>
            {!tenant && orgs.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease, delay: 0.8 }} className="mt-10 hidden md:block">
                <p className="text-sm text-mist">Ils recrutent ici, chacun avec son espace · <Link href="/institutions" className="font-medium text-white underline-offset-4 hover:underline">toutes les institutions</Link></p>
                <ul className="mt-3 flex flex-wrap items-center gap-2.5">
                  {orgs.slice(0, 5).map((e) => (
                    <li key={e._id}>
                      <Link href={`/institutions/${e._id}`} title={e.nom} className="block rounded-[14px] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:-translate-y-0.5">
                        <OrgLogo e={e} size={42} />
                        <span className="sr-only">{e.nom}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}
          </div>

          {/* Le produit : console de la commission + espace candidat */}
          <div ref={product} className="pointer-events-none absolute right-8 top-[24vh] hidden w-[min(40vw,540px)] opacity-0 lg:block 2xl:right-0">
            <HeroProduct reduced={reduced} title={next?.titre} />
          </div>

          {/* Phases 1 à 3 : le récit du classement */}
          <div ref={(e) => { phases.current[1] = e; }} className="absolute inset-x-5 top-[30vh] opacity-0 md:inset-x-8 md:top-[36vh] lg:right-auto lg:max-w-[min(44vw,36rem)]">
            <p className="font-display text-[clamp(2.4rem,6vw,5rem)] font-semibold leading-none">Des milliers de dossiers.</p>
            <p className="mt-4 max-w-md text-mist">Chaque point est une candidature déposée, horodatée et numérotée.</p>
          </div>
          <div ref={(e) => { phases.current[2] = e; }} className="absolute inset-x-5 top-[30vh] opacity-0 md:inset-x-8 md:top-[36vh] lg:right-auto lg:max-w-[min(44vw,36rem)]">
            <p className="font-display text-[clamp(2.4rem,6vw,5rem)] font-semibold leading-none">Un seul barème.</p>
            <p className="mt-4 max-w-md text-mist">Âge, moyenne, mention, expérience, diplôme : les mêmes règles, appliquées à tous, publiées avant l'ouverture.</p>
          </div>
          <div ref={(e) => { phases.current[3] = e; }} className="absolute inset-x-5 bottom-[15vh] max-w-[40rem] opacity-0 md:inset-x-8 md:bottom-[17vh]">
            <p className="font-display text-[clamp(2.2rem,5.4vw,4.6rem)] font-semibold leading-[0.96]">
              Et un classement que <span className="font-serif font-normal italic text-signal" style={{ letterSpacing: '-0.02em' }}>chacun peut vérifier.</span>
            </p>
            <p className="mt-5 max-w-md text-mist">Votre numéro de dossier, votre score, votre rang : le même relevé pour tous, horodaté au dépôt.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-5">
              <Button href="/concours" variant="light" size="lg">Postuler maintenant <ArrowRight className="size-4" /></Button>
              {/* le relevé (exemple) */}
              <div className="w-full max-w-[22rem] rounded-2xl bg-ink-900/55 p-4 ring-1 ring-white/12 backdrop-blur-xl sm:w-auto" aria-label="Exemple de relevé de candidature">
                <div className="flex items-center justify-between gap-6 text-[0.7rem] text-mist">
                  <span>Relevé de dossier · exemple</span>
                  <span className="inline-flex items-center gap-1 text-[#6fe0b0]"><ShieldCheck className="size-3.5" aria-hidden /> Vérifié</span>
                </div>
                <p className="mt-1.5 font-mono text-sm font-semibold tracking-wide">BAP-2026-482913</p>
                <div className="mt-3 grid grid-cols-3 gap-4 border-t border-white/10 pt-3">
                  <p><span className="block text-[0.68rem] text-mist">Score</span><span className="font-display text-lg font-semibold tnum">74,50</span></p>
                  <p><span className="block text-[0.68rem] text-mist">Rang</span><span className="font-display text-lg font-semibold tnum">12<span className="text-xs font-normal text-mist"> / 1 284</span></span></p>
                  <p><span className="block text-[0.68rem] text-mist">Contrôles</span><span className="font-display text-lg font-semibold text-signal">C1 · C2</span></p>
                </div>
              </div>
            </div>
          </div>

          {/* bandeau bas : la prochaine clôture, en direct */}
          <div className="mt-auto flex items-end justify-between gap-6">
            {next ? (
              <Link href={`/concours/${next._id}`} className="group flex max-w-[34rem] items-center gap-4 rounded-2xl bg-white/[.06] p-3 pr-5 ring-1 ring-white/10 backdrop-blur-md transition hover:bg-white/10">
                <span className="relative flex size-2.5 shrink-0" aria-hidden>
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-signal opacity-70" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-signal" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs text-mist">Prochaine clôture · {next.entrepriseSigle}</span>
                  <span className="block truncate text-sm font-medium">{next.titre}</span>
                </span>
                <Countdown to={next.dateLimite} compact className="ml-auto shrink-0 font-display text-lg font-semibold text-signal" />
              </Link>
            ) : <span />}
            {hasVideo && (
              <div ref={chapters} className="hidden w-[min(30rem,40vw)] lg:block" aria-hidden>
                <p key={chapter} className="word-in font-display text-lg font-semibold">
                  <span className="mr-2 text-royal-300 tnum">{chapter + 1}/4</span>{CHAPTERS[chapter].t}
                </p>
                <p key={`d${chapter}`} className="word-in mt-1 text-sm text-mist" style={{ animationDelay: '.08s' }}>{CHAPTERS[chapter].d}</p>
                <div className="mt-3 grid grid-cols-4 gap-1.5">
                  {CHAPTERS.map((c, i) => (
                    <span key={c.t} className="h-[3px] overflow-hidden rounded-full bg-white/20">
                      <span ref={(el) => { bars.current[i] = el; }} className="block h-full origin-left scale-x-0 rounded-full bg-white" />
                    </span>
                  ))}
                </div>
                <p className="mt-3 flex items-center gap-2 text-xs text-mist"><ArrowDown className="size-3.5 animate-bounce" /> Défilez : la console de la commission</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
