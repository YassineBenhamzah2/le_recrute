'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandLogo } from '@/components/BrandLogo';
import { Still } from '@/components/site/Still';

const SCENES = {
  connexion: {
    src: '/pages/auth-connexion',
    position: '55% 30%',
    line: <>Une porte, <span className="font-serif font-normal italic text-royal-200">la même pour tous.</span></>,
    sub: 'Candidats, institutions et commission entrent par le même accès. Chacun voit ce qui le concerne, rien de plus.',
  },
  inscription: {
    src: '/cinema/01',
    position: '42% 40%',
    line: <>Un soir, <span className="font-serif font-normal italic text-royal-200">un dossier.</span></>,
    sub: 'Votre compte sert à tous les concours de la plateforme : vos informations sont saisies une fois, reprises à chaque dépôt.',
  },
} as const;

export function AuthAside() {
  const path = usePathname();
  const s = path?.startsWith('/inscription') ? SCENES.inscription : SCENES.connexion;
  return (
    <>
    {/* mobile : le même plan, en bandeau */}
    <div aria-hidden className="dark-zone relative h-44 overflow-hidden bg-ink-950 lg:hidden">
      <Still key={`m${s.src}`} src={s.src} mobile={false} position={s.position} parallax={0} priority />
      <div className="absolute inset-0 bg-gradient-to-t from-paper via-paper/10 to-transparent" />
    </div>
    <aside className="dark-zone grain relative hidden overflow-hidden bg-ink-950 p-12 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
      <Still key={s.src} src={s.src} mobile={false} position={s.position} parallax={0} priority />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,6,26,.55)_0%,transparent_30%,rgba(3,6,26,.35)_55%,rgba(3,6,26,.95)_100%)]" />
      <Link href="/" className="relative w-fit"><BrandLogo dark /></Link>
      <div key={path} className="relative mt-auto">
        <p className="word-in max-w-md font-display text-5xl font-semibold leading-[0.98]" style={{ animationDelay: '.3s' }}>{s.line}</p>
        <p className="word-in mt-6 max-w-sm text-white/80" style={{ animationDelay: '.55s' }}>{s.sub}</p>
      </div>
    </aside>
    </>
  );
}
