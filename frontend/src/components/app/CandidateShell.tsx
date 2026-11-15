'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { LogOut } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useAuth } from '@/lib/auth';
import { initials } from '@/lib/format';

const NAV = [
  { href: '/espace', label: 'Tableau de bord' },
  { href: '/espace/formations', label: 'Mes formations' },
  { href: '/espace/profil', label: 'Mon profil' },
  { href: '/concours', label: 'Concours ouverts' },
];

export function CandidateShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const path = usePathname();
  const router = useRouter();
  return (
    <div className="min-h-dvh bg-paper">
      <header className="no-print sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-6 px-5 md:px-8">
          <Link href="/" aria-label="Accueil"><BrandLogo size={30} /></Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Espace candidat">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={clsx('rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors', path === n.href ? 'bg-white text-ink-900 shadow-[0_1px_4px_rgba(3,6,26,.08)] ring-1 ring-line' : 'text-mute hover:text-ink-900')}>{n.label}</Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-right text-sm sm:block"><span className="block font-medium leading-tight">{user?.prenom} {user?.nom}</span><span className="text-xs text-mute">Candidat</span></span>
            <span className="grid size-9 place-items-center rounded-full bg-royal-600 text-sm font-semibold text-white" aria-hidden>{initials(`${user?.prenom} ${user?.nom}`)}</span>
            <button onClick={() => { logout(); router.push('/'); }} className="grid size-9 place-items-center rounded-full text-mute hover:bg-paper-2 hover:text-ink-900" aria-label="Se déconnecter"><LogOut className="size-4" /></button>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden" aria-label="Espace candidat mobile">
          {NAV.map((n) => <Link key={n.href} href={n.href} className={clsx('whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium', path === n.href ? 'bg-white ring-1 ring-line' : 'text-mute')}>{n.label}</Link>)}
        </nav>
      </header>
      <main id="contenu" className="mx-auto max-w-[1240px] px-5 pb-24 pt-10 md:px-8">{children}</main>
    </div>
  );
}
