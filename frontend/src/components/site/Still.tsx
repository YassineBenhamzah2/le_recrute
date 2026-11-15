'use client';
import { useEffect, useRef } from 'react';
import { clsx } from 'clsx';

/**
 * Un plan photographique plein cadre (images Higgsfield, étalonnage commun).
 * - entrée : léger dézoom (1.12 → 1) au chargement ;
 * - défilement : parallaxe douce tant que le plan est à l'écran.
 * `src` = « /pages/concours » → charge concours.jpg (et concours-m.jpg sous 760 px si `mobile`).
 */
export function Still({
  src,
  mobile = true,
  position = '50% 50%',
  parallax = 0.18,
  className,
  priority,
  flip,
}: {
  src: string;
  mobile?: boolean;
  position?: string;
  parallax?: number;
  className?: string;
  priority?: boolean;
  /** miroir horizontal, pour placer le sujet du côté opposé au texte */
  flip?: boolean;
}) {
  const full = /\.(jpe?g|png|webp)(\?.*)?$/i.test(src);
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !parallax) return;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = box.current;
      if (!el || !img.current) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const p = (window.innerHeight - r.top) / (window.innerHeight + r.height); // 0 → 1 pendant la traversée
      img.current.style.transform = `translate3d(0, ${(p - 0.5) * parallax * r.height}px, 0)`;
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [parallax]);

  return (
    <div ref={box} aria-hidden className={clsx('absolute inset-0 overflow-hidden', className)}>
      <div ref={img} className="absolute -inset-y-[12%] inset-x-0 will-change-transform">
        <picture className="block size-full" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
          {mobile && !full && <source media="(max-width: 760px)" srcSet={`${src}-m.jpg`} />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={full ? src : `${src}.jpg`}
            alt=""
            className="still-in size-full object-cover"
            style={{ objectPosition: position }}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
          />
        </picture>
      </div>
    </div>
  );
}
