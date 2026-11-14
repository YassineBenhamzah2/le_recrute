'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useTenant } from '@/lib/tenant';
import { Button } from '@/components/ui';
import { homeFor, useAuth } from '@/lib/auth';

const BASE_NAV = [
  { href: '/concours', label: 'Concours' },
  { href: '/simulateur', label: 'Simulateur de score' },
  { href: '/institutions', label: 'Institutions' },
  { href: '/#parcours', label: 'Comment ça marche' },
];

export function SiteHeader({ overDark = false }: { overDark?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const { user, ready } = useAuth();
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 24);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);
  useEffect(() => setOpen(false), [path]);
  const dark = overDark && !scrolled;
  const { single, tenant } = useTenant();
  // une seule institution : pas d'annuaire, le lien mène à sa page
  const NAV = single ? BASE_NAV.map((n) => (n.href === '/institutions' ? { href: tenant ? `/institutions/${tenant._id}` : '/institutions', label: tenant ? `L’institution` : n.label } : n)) : BASE_NAV;

  return (
    <header className={clsx('no-print fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,color] duration-300',
      dark ? 'text-white' : 'text-ink-900',
      scrolled && (overDark ? 'bg-ink-900/80 text-white shadow-[0_1px_0_rgba(255,255,255,.06)] backdrop-blur-xl' : 'bg-paper/85 shadow-[0_1px_0_var(--color-line)] backdrop-blur-xl'))}>
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-ink-900">Aller au contenu</a>
      <div className="mx-auto flex h-[72px] max-w-[1320px] items-center gap-8 px-5 md:px-8">
        <Link href="/" aria-label="Accueil"><BrandLogo dark={dark || (scrolled && overDark)} /></Link>
        <nav className="hidden flex-1 items-center gap-1 lg:flex" aria-label="Navigation principale">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={clsx('rounded-full px-3.5 py-2 text-[0.92rem] font-medium transition-colors',
              path === n.href ? 'bg-current/10' : 'opacity-80 hover:bg-current/[.07] hover:opacity-100')}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {ready && user ? (
            <Button href={homeFor(user)} variant={dark || overDark ? 'light' : 'primary'} size="sm">Mon espace <ArrowUpRight className="size-4" /></Button>
          ) : (
            <>
              <Link href="/connexion" className="rounded-full px-4 py-2 text-[0.92rem] font-medium opacity-85 hover:opacity-100">Se connecter</Link>
              <Button href="/inscription" variant={dark || overDark ? 'light' : 'primary'} size="sm">Créer mon compte</Button>
            </>
          )}
        </div>
        <button className="ml-auto grid size-11 place-items-center rounded-full lg:hidden" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" aria-expanded={open}>
          <Menu className="size-5" />
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div className="dark-zone fixed inset-0 z-[60] flex flex-col bg-ink-900 px-6 pb-8 pt-5 text-white lg:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.45, ease: [0.77, 0, 0.175, 1] }}>
            <div className="flex items-center justify-between">
              <BrandLogo dark />
              <button className="grid size-11 place-items-center rounded-full bg-white/10" onClick={() => setOpen(false)} aria-label="Fermer le menu"><X className="size-5" /></button>
            </div>
            <nav className="mt-12 flex flex-col" aria-label="Navigation mobile">
              {[{ href: '/', label: 'Accueil' }, ...NAV].map((n, i) => (
                <motion.div key={n.href} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + i * 0.05, duration: 0.4, ease: [0.23, 1, 0.32, 1] }}>
                  <Link href={n.href} className="block border-b border-white/10 py-4 font-display text-3xl font-semibold">{n.label}</Link>
                </motion.div>
              ))}
            </nav>
            <div className="mt-auto grid gap-3">
              {user ? <Button href={homeFor(user)} variant="light" size="lg">Mon espace</Button> : (
                <>
                  <Button href="/inscription" variant="light" size="lg">Créer mon compte</Button>
                  <Button href="/connexion" variant="ghost" size="lg" className="text-white">Se connecter</Button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
