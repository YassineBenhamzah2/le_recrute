'use client';
import { clsx } from 'clsx';
import { SiteHeader } from './SiteHeader';
import { Still } from './Still';
import { useReducedMotion } from '@/lib/hooks';

/**
 * En-tête des pages publiques. Avec `image`, c'est un plan de cinéma plein cadre :
 * la photographie (Higgsfield) entre en dézoom, le titre sort du flou, la lumière bleu roi reste.
 */
export function PageTop({
  title,
  children,
  className,
  image,
  position,
  video,
}: {
  title: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  image?: string;
  position?: string;
  /** plan filmé (une seule lecture, puis il reste sur sa dernière image) ; `image` sert de repli */
  video?: { src: string; poster: string };
}) {
  const reduced = useReducedMotion();
  return (
    <>
      <SiteHeader overDark />
      <section
        className={clsx(
          'dark-zone grain relative overflow-hidden bg-ink-950 text-white',
          image ? 'flex min-h-[86svh] items-end pb-14 pt-36 md:min-h-[92svh] md:pb-20' : 'pb-14 pt-36 md:pb-20 md:pt-44',
          className
        )}
      >
        {image ? (
          <>
            {video && !reduced ? (
              <div aria-hidden className="absolute inset-0 overflow-hidden">
                <video
                  className="still-in size-full object-cover"
                  style={{ objectPosition: position }}
                  src={video.src}
                  poster={video.poster}
                  muted
                  playsInline
                  autoPlay
                  preload="auto"
                />
              </div>
            ) : (
              <Still src={image} position={position} priority />
            )}
            {/* étalonnage : lecture à gauche, fondu bas, vignette */}
            <div aria-hidden className={clsx('absolute inset-0', video ? 'bg-[linear-gradient(90deg,rgba(3,6,26,.82)_0%,rgba(3,6,26,.4)_40%,transparent_68%)]' : 'bg-[linear-gradient(90deg,rgba(3,6,26,.92)_0%,rgba(3,6,26,.6)_38%,rgba(3,6,26,.05)_70%)]')} />
            <div aria-hidden className={clsx('absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950 to-transparent', video ? 'h-1/2 via-ink-950/40' : 'h-3/4 via-ink-950/60')} />
            {!video && <div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_40%,transparent_45%,rgba(3,6,26,.7))]" />}
          </>
        ) : (
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_80%_at_85%_0%,rgba(61,91,245,.42),transparent_65%)]" />
        )}
        <div className="relative mx-auto w-full max-w-[1320px] px-5 md:px-8">
          <h1 className="max-w-4xl font-display text-[clamp(2.6rem,6.4vw,5.6rem)] font-semibold leading-[0.95]">
            <span className="word-in inline-block" style={{ animationDelay: '.25s' }}>{title}</span>
          </h1>
          <div className="word-in w-full" style={{ animationDelay: '.55s' }}>{children}</div>
        </div>
      </section>
    </>
  );
}
