'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion } from 'motion/react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Button, Countdown } from '@/components/ui';
import { useReducedMotion } from '@/lib/hooks';
import type { Entreprise, Offre } from '@/lib/types';
import { OrgLogo } from './OrgLogo';

const HeroScene = dynamic(() => import('./HeroScene').then((m) => m.HeroScene), { ssr: false });
const HeroProduct = dynamic(() => import('./HeroProduct').then((m) => m.HeroProduct), { ssr: false });

const ease = [0.23, 1, 0.32, 1] as const;
// fenêtre [a,b] de visibilité d'une phase, avec fondu de largeur f
const win = (p: number, a: number, b: number, f = 0.06) =>
  Math.max(0, Math.min(1, (p - a) / f, (b - p) / f));

export function Hero({ next, openCount, orgs = [] }: { next?: Offre; openCount: number | null; orgs?: Entreprise[] }) {
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const phases = useRef<(HTMLDivElement | null)[]>([]);
  const reduced = useReducedMotion();
  const product = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const film = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [hasVideo, setHasVideo] = useState(true);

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
        film.current.style.opacity = String(1 - dim * 0.72);
      }
      if (scene.current) scene.current.style.opacity = String(0.4 + dim * 0.6);
      if (product.current) {
        const v = win(p, 0.2, 0.8, 0.08);
        product.current.style.opacity = String(v);
        product.current.style.transform = `translate3d(0, ${(1 - v) * -30}px, 0) scale(${0.96 + v * 0.04})`;
        product.current.style.pointerEvents = v > 0.6 ? 'auto' : 'none';
      }
      const vid = video.current;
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
        {/* Le film (Higgsfield) : des milliers de lumières qui s'alignent en une seule ligne.
            Au défilement, la caméra pousse vers la ligne et s'éteint : la console prend le relais. */}
        <div ref={film} aria-hidden className="absolute inset-0 origin-[62%_55%] will-change-[transform,opacity]">
          {hasVideo ? (
            <video
              ref={video}
              className="still-in absolute inset-0 size-full object-cover object-[74%_50%] md:object-[64%_50%]"
              src="/hero/hero.mp4"
              poster="/hero/hero-poster.jpg"
              muted
              loop
              playsInline
              autoPlay={!reduced}
              preload="auto"
              onError={() => setHasVideo(false)}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/hero/hero-still.jpg" alt="" className="still-in absolute inset-0 size-full object-cover object-[74%_50%] md:object-[64%_50%]" />
          )}
        </div>
        <div ref={scene} aria-hidden className="absolute inset-0 opacity-40 mix-blend-screen">
          <HeroScene progressRef={progress} reduced={reduced} />
        </div>
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,6,26,.35)_0%,rgba(3,6,26,.55)_50%,rgba(3,6,26,.85)_100%)] md:bg-[linear-gradient(90deg,rgba(3,6,26,.88)_0%,rgba(3,6,26,.5)_36%,rgba(3,6,26,0)_62%)]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink-950 to-transparent" />

        <div className="relative mx-auto flex h-full max-w-[1320px] flex-col px-5 pb-8 pt-[110px] md:px-8">
          {/* Phase 0 : la promesse */}
          <div ref={(e) => { phases.current[0] = e; }} className="absolute inset-x-5 top-[16vh] max-w-[46rem] md:inset-x-8 md:top-[17vh] lg:max-w-[40rem]">
            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay: 0.05 }}
              className="mb-7 inline-flex items-center gap-2.5 rounded-full bg-white/[.07] py-1.5 pl-2 pr-4 text-sm text-white/90 ring-1 ring-white/15 backdrop-blur-md">
              <span className="grid size-6 place-items-center rounded-full bg-royal-600 text-[0.62rem] font-bold" aria-hidden>MA</span>
              Portail national des concours et recrutements publics
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 28, filter: 'blur(10px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 1.1, ease, delay: 0.15 }}
              className="font-display text-[clamp(2.9rem,7.4vw,6rem)] font-semibold leading-[0.95] lg:text-[clamp(3.2rem,5.4vw,5.3rem)]">
              Le recrutement public, <span className="font-serif font-normal italic text-royal-200" style={{ letterSpacing: '-0.02em' }}>au mérite.</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease, delay: 0.45 }}
              className="mt-7 max-w-[34rem] text-[1.08rem] leading-relaxed text-mist md:text-lg">
              Ministères, banques publiques, offices et agences publient ici leurs concours. Chaque dossier reçoit son score au barème officiel dès le dépôt, puis passe deux contrôles de la commission. Personne ne contourne la file.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease, delay: 0.6 }} className="mt-9 flex flex-wrap gap-3">
              <Button href="/concours" variant="light" size="lg">
                Voir les concours ouverts{openCount !== null && <span className="rounded-full bg-royal-600 px-2 py-0.5 text-xs text-white tnum">{openCount}</span>}
              </Button>
              <Button href="/simulateur" variant="ghost" size="lg" className="text-white ring-1 ring-white/20 hover:bg-white/10">Calculer mon score</Button>
            </motion.div>
            {orgs.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease, delay: 0.8 }} className="mt-10 hidden md:block">
                <p className="text-sm text-mist">Ils recrutent ici, chacun avec son espace :</p>
                <ul className="mt-3 flex flex-wrap items-center gap-2.5">
                  {orgs.slice(0, 5).map((e) => (
                    <li key={e._id}>
                      <Link href={`/institutions/${e._id}`} title={e.nom} className="block rounded-[14px] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:-translate-y-0.5">
                        <OrgLogo e={e} size={42} />
                        <span className="sr-only">{e.nom}</span>
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link href="/institutions" className="ml-1 inline-flex h-[42px] items-center gap-1.5 rounded-[14px] px-3 text-sm font-medium text-white/90 ring-1 ring-white/15 transition-colors hover:bg-white/10">
                      Toutes <ArrowRight className="size-3.5" aria-hidden />
                    </Link>
                  </li>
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
          <div ref={(e) => { phases.current[3] = e; }} className="absolute inset-x-5 bottom-[16vh] max-w-xl opacity-0 md:inset-x-8 md:bottom-[20vh]">
            <p className="font-display text-[clamp(2.2rem,5.4vw,4.4rem)] font-semibold leading-[0.98]">
              Et un classement que <span className="text-signal">chacun peut vérifier.</span>
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button href="/concours" variant="light" size="lg">Postuler maintenant <ArrowRight className="size-4" /></Button>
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
            <span className="hidden items-center gap-2 text-xs text-mist md:flex" aria-hidden><ArrowDown className="size-3.5 animate-bounce" /> Défilez : la console de la commission</span>
          </div>
        </div>
      </div>
    </section>
  );
}
