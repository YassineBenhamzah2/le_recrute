'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { STEPS } from './Sections';

/**
 * « Du dépôt au classement », en film : cinq plans plein écran.
 * La scène est en CSS sticky (pas de pin GSAP) ; ScrollTrigger ne fait que lire la progression.
 *
 * Images : public/cinema/01.jpg … 05.jpg (16:9, ~2400 px, sans texte ni logo).
 * Tant qu'une image manque, le plan affiche son cadre lumineux en CSS.
 */
const PLANS = [
  { line: ['Un', 'soir,', 'un', 'dossier.'], light: '20% 70%' },
  { line: ['Le', 'score', 'tombe', 'à', 'la', 'seconde.'], light: '80% 30%' },
  { line: ['Un', 'premier', 'regard.'], light: '30% 20%' },
  { line: ['Puis', 'un', 'second.'], light: '70% 75%' },
  { line: ['Classés', 'au', 'mérite.'], light: '50% 100%' },
];

const N = PLANS.length;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function Cinema() {
  const root = useRef<HTMLElement>(null);
  const [missing, setMissing] = useState<Record<number, boolean>>({});
  const [reduced, setReduced] = useState(false);

  useLayoutEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    if (mq.matches || !root.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const el = root.current;
    const plans = [...el.querySelectorAll<HTMLElement>('[data-plan]')];
    const bars = [...el.querySelectorAll<HTMLElement>('[data-bar]')];
    const ticks = [...el.querySelectorAll<HTMLElement>('[data-tick]')];
    const counter = el.querySelector<HTMLElement>('[data-count]');

    const render = (p: number) => {
      // Bandes cinéma : se referment à l'entrée, se rouvrent à la sortie.
      const frame = Math.min(clamp(p / 0.06), clamp((1 - p) / 0.06));
      bars.forEach((b) => (b.style.transform = `scaleY(${frame})`));

      const pos = p * N; // 0 … N
      plans.forEach((plan, i) => {
        const local = pos - i; // <0 avant, 0..1 pendant, >1 après
        const fadeIn = clamp(local / 0.18 + 1); // arrive un peu avant son tour
        const fadeOut = i === N - 1 ? 1 : clamp((1 - local) / 0.18);
        const vis = Math.min(fadeIn, fadeOut);
        plan.style.opacity = String(vis);
        plan.style.visibility = vis <= 0.001 ? 'hidden' : 'visible';
        const img = plan.querySelector<HTMLElement>('[data-still]');
        if (img) img.style.transform = `scale(${1.14 - clamp(local) * 0.12})`;
        const words = plan.querySelectorAll<HTMLElement>('[data-word]');
        words.forEach((w, k) => {
          const t = clamp((local - 0.05 - k * 0.07) / 0.18);
          w.style.opacity = String(t);
          w.style.filter = `blur(${(1 - t) * 14}px)`;
          w.style.transform = `translateY(${(1 - t) * 0.35}em)`;
        });
        const insert = plan.querySelector<HTMLElement>('[data-insert]');
        if (insert) {
          const t = clamp((local - 0.3) / 0.2);
          insert.style.opacity = String(t);
          insert.style.transform = `translateY(${(1 - t) * 40}px)`;
        }
      });
      const current = Math.min(N - 1, Math.floor(pos));
      ticks.forEach((t, i) => t.setAttribute('data-state', i < current ? 'done' : i === current ? 'on' : 'off'));
      if (counter) counter.textContent = String(current + 1);
    };

    const st = ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: (s) => render(s.progress) });
    render(0);
    return () => st.kill();
  }, []);

  return (
    <section
      id="parcours"
      ref={root}
      className="dark-zone relative bg-ink-950 text-white"
      style={{ height: reduced ? 'auto' : `${N * 110 + 20}vh` }}
      aria-labelledby="parcours-titre"
    >
      <h2 id="parcours-titre" className="sr-only">Du dépôt au classement, en cinq étapes</h2>

      <div className={reduced ? 'relative' : 'sticky top-0 h-[100svh] overflow-hidden'}>
        {PLANS.map((plan, i) => {
          const step = STEPS[i];
          return (
            <article
              key={i}
              data-plan
              className={reduced ? 'relative min-h-[100svh] overflow-hidden' : 'absolute inset-0'}
              style={reduced ? undefined : { opacity: i === 0 ? 1 : 0 }}
              aria-label={`Étape ${i + 1} sur ${N} : ${step.t}`}
            >
              {/* Le plan : photographie, ou son cadre lumineux tant qu'elle n'est pas fournie */}
              <div className="absolute inset-0 overflow-hidden">
                <div
                  data-still
                  className="absolute inset-0 will-change-transform"
                  style={{
                    background: `radial-gradient(70% 70% at ${plan.light}, rgba(61,91,245,.55), rgba(35,71,224,.12) 45%, transparent 75%), radial-gradient(120% 90% at 50% 120%, #0b1336, #03061a 70%)`,
                  }}
                >
                  {!missing[i] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/cinema/0${i + 1}.jpg`}
                      srcSet={`/cinema/0${i + 1}-m.jpg 1100w, /cinema/0${i + 1}.jpg 2400w`}
                      sizes="100vw"
                      alt=""
                      className="size-full object-cover"
                      loading={i === 0 ? 'eager' : 'lazy'}
                      onError={() => setMissing((m) => ({ ...m, [i]: true }))}
                    />
                  )}
                </div>
                {/* étalonnage : vignette + dégradé de lecture + grain */}
                <div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_45%,transparent_40%,rgba(3,6,26,.85))]" />
                <div aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink-950/95 via-ink-950/50 to-transparent" />
                <div aria-hidden className="grain absolute inset-0" />
              </div>

              {/* Texte du plan */}
              <div className="relative mx-auto flex h-full max-w-[1320px] flex-col justify-end px-5 pb-[14vh] md:px-8">
                <div className="grid items-end gap-10 lg:grid-cols-[1.25fr_.75fr]">
                  <div>
                    <p className="font-display text-sm font-semibold text-royal-300 tnum">
                      Étape {i + 1} sur {N} · {step.t}
                    </p>
                    <p className="mt-4 font-display text-[clamp(2.6rem,7.2vw,6.4rem)] font-semibold leading-[0.95]" aria-hidden>
                      {plan.line.map((w, k) => (
                        <span key={k} data-word className="inline-block will-change-[transform,filter,opacity]" style={reduced ? undefined : { opacity: 0 }}>
                          {w}&nbsp;
                        </span>
                      ))}
                    </p>
                    <p className="sr-only">{plan.line.join(' ')}</p>
                    <p className="mt-6 max-w-xl text-[1.02rem] leading-relaxed text-mist">{step.d}</p>
                  </div>
                  <div data-insert className="hidden max-w-[400px] justify-self-end lg:block" style={reduced ? undefined : { opacity: 0 }}>
                    {step.v}
                  </div>
                </div>
              </div>
            </article>
          );
        })}

        {!reduced && (
          <>
            {/* Bandes cinéma */}
            <div aria-hidden data-bar className="pointer-events-none absolute inset-x-0 top-0 h-[7vh] origin-top bg-black" />
            <div aria-hidden data-bar className="pointer-events-none absolute inset-x-0 bottom-0 h-[7vh] origin-bottom bg-black" />
            {/* Réticule + compteur de plans */}
            <div aria-hidden className="pointer-events-none absolute right-5 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex md:right-8">
              <span className="font-display text-xs font-semibold text-white/70 tnum">
                <span data-count>1</span>/{N}
              </span>
              {PLANS.map((_, i) => (
                <span
                  key={i}
                  data-tick
                  data-state={i === 0 ? 'on' : 'off'}
                  className="h-8 w-[2px] rounded-full bg-white/20 transition-colors duration-300 data-[state=done]:bg-royal-400 data-[state=on]:bg-white"
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
