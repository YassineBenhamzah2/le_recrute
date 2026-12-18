'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandLogo } from '@/components/BrandLogo';
import { Zellige } from './Zellige';
import { PorteScene } from './PorteScene';
import { DossierScene } from './DossierScene';
import { stage, useStage } from './authStage';

const SCENES = {
  connexion: {
    line: <>Une porte, <span className="font-serif font-normal italic text-royal-200">la même pour tous.</span></>,
    sub: 'Candidats, institutions et commission entrent par le même accès. Chacun voit ce qui le concerne, rien de plus.',
  },
  inscription: {
    line: <>Un soir, <span className="font-serif font-normal italic text-royal-200">un dossier.</span></>,
    sub: 'Votre compte sert à tous les concours de la plateforme : vos informations sont saisies une fois, reprises à chaque dépôt.',
  },
} as const;

export function AuthAside() {
  const path = usePathname();
  const isInscription = !!path?.startsWith('/inscription');
  const s = isInscription ? SCENES.inscription : SCENES.connexion;
  const ref = useRef<HTMLElement>(null);

  // nouvelle page = nouvelle scène, état remis à zéro
  useEffect(() => { stage.reset(); }, [path]);

  // la lumière suit le pointeur (variables CSS, sans re-rendu)
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    el.style.setProperty('--px', ((x / r.width) * 2 - 1).toFixed(3));
    el.style.setProperty('--py', ((y / r.height) * 2 - 1).toFixed(3));
  };

  return (
    <>
      {/* mobile : un bandeau vivant, la même trame et l'état du formulaire */}
      <MobileBand isInscription={isInscription} />

      <aside
        ref={ref}
        onPointerMove={onMove}
        className="auth-aside dark-zone grain relative hidden overflow-hidden bg-ink-950 p-12 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col"
      >
        <div aria-hidden className="auth-aurora absolute inset-0" />
        <Zellige />
        {isInscription ? <DossierScene /> : <PorteScene />}

        <Link href="/" className="relative z-10 w-fit"><BrandLogo dark /></Link>
        <div key={path} className="relative z-10 mt-auto">
          <p className="word-in max-w-md font-display text-5xl font-semibold leading-[0.98]" style={{ animationDelay: '.3s' }}>{s.line}</p>
          <p className="word-in mt-6 max-w-sm text-white/80" style={{ animationDelay: '.55s' }}>{s.sub}</p>
        </div>
      </aside>
    </>
  );
}

function MobileBand({ isInscription }: { isInscription: boolean }) {
  const focus = useStage((x) => x.focus);
  const busy = useStage((x) => x.busy);
  const v = useStage((x) => x.values);
  const filled = isInscription
    ? ['prenom', 'nom', 'cni', 'email', 'dateNaissance', 'dateObtentionBac'].filter((k) => (v[k] ?? '').trim()).length + (Number(v.mdpLen ?? 0) >= 8 ? 1 : 0) + (v.match === '1' ? 1 : 0)
    : 0;
  return (
    <div aria-hidden className="auth-aside dark-zone relative h-36 overflow-hidden bg-ink-950 lg:hidden">
      <div className="auth-aurora absolute inset-0" />
      <Zellige />
      <div className={`auth-band-glow absolute inset-x-0 bottom-0 h-20 ${focus || busy ? 'is-on' : ''}`} />
      <div className="absolute inset-0 bg-gradient-to-t from-paper via-transparent to-transparent" />
      {isInscription && (
        <div className="absolute inset-x-6 bottom-5 h-1 overflow-hidden rounded-full bg-ink-900/10">
          <div className="h-full rounded-full bg-royal-600 transition-[width] duration-700 ease-[var(--ease-out)]" style={{ width: `${(filled / 8) * 100}%` }} />
        </div>
      )}
    </div>
  );
}
