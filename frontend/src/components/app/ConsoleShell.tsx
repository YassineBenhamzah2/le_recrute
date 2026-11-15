'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { clsx } from 'clsx';
import { Building2, CalendarDays, ClipboardCheck, FileStack, GraduationCap, LayoutDashboard, LayoutTemplate, LogOut, Megaphone, Menu, PlusCircle, Users, X } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { ROLE_LABEL, useAuth } from '@/lib/auth';
import { entNom, initials } from '@/lib/format';

const ALL = [
  { href: '/console', label: 'Vue d’ensemble', icon: LayoutDashboard, roles: ['admin', 'maitreOuvrage', 'controleur'] },
  { href: '/console/recrutement', label: 'Nouveau recrutement', icon: PlusCircle, roles: ['admin', 'maitreOuvrage'] },
  { href: '/console/candidatures', label: 'Candidatures', icon: FileStack, roles: ['admin', 'maitreOuvrage'] },
  { href: '/console/controle', label: 'Contrôle', icon: ClipboardCheck, roles: ['admin', 'controleur'] },
  { href: '/console/concours', label: 'Concours', icon: Megaphone, roles: ['admin', 'maitreOuvrage'] },
  { href: '/console/institutions', label: 'Institutions', icon: Building2, roles: ['admin'] },
  { href: '/console/utilisateurs', label: 'Utilisateurs', icon: Users, roles: ['admin'] },
  { href: '/console/formations', label: 'Formations', icon: CalendarDays, roles: ['admin', 'maitreOuvrage'], group: 'Former' },
  { href: '/console/cours', label: 'Cours en ligne', icon: GraduationCap, roles: ['admin', 'maitreOuvrage'], group: 'Former' },
  { href: '/console/contenu', label: 'Contenu du site', icon: LayoutTemplate, roles: ['admin'], group: 'Site' },
];

export function ConsoleShell({ children }: { children: React.ReactNode }) {
  const { user, role, logout } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const nav = ALL.filter((n) => role && n.roles.includes(role));
  const org = entNom(user?.entreprise);

  const side = (
    <div className="dark-zone flex h-full flex-col bg-ink-900 px-4 pb-5 pt-6 text-white">
      <Link href="/" className="px-2"><Logo dark size={30} /></Link>
      {org && <p className="mx-2 mt-6 rounded-xl bg-white/[.06] px-3 py-2.5 text-xs text-mist ring-1 ring-white/10">Institution<span className="mt-0.5 block truncate text-sm font-medium text-white">{org}</span></p>}
      <nav className="mt-6 flex flex-col gap-1" aria-label="Console">
        {nav.map((n, i) => {
          const on = n.href === '/console' ? path === n.href : path.startsWith(n.href);
          const g = (n as { group?: string }).group;
          const head = g && g !== (nav[i - 1] as { group?: string } | undefined)?.group;
          return (
            <div key={n.href}>
            {head && <p className="mx-3 mb-1 mt-5 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-white/40">{g === 'Former' ? 'Former' : 'Site public'}</p>}
            <Link href={n.href} onClick={() => setOpen(false)}
              className={clsx('group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors', on ? 'bg-white/10 text-white' : 'text-mist hover:bg-white/[.05] hover:text-white')}>
              {on && <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-royal-400" aria-hidden />}
              <n.icon className="size-[18px]" aria-hidden /> {n.label}
            </Link>
            </div>
          );
        })}
      </nav>
      <div className="mt-auto flex items-center gap-3 rounded-2xl bg-white/[.04] p-3 ring-1 ring-white/10">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-royal-600 text-sm font-semibold" aria-hidden>{initials(`${user?.prenom} ${user?.nom}`)}</span>
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{user?.prenom} {user?.nom}</span><span className="block truncate text-xs text-mist">{role && ROLE_LABEL[role]}</span></span>
        <button onClick={() => { logout(); router.push('/'); }} className="grid size-9 place-items-center rounded-full text-mist hover:bg-white/10 hover:text-white" aria-label="Se déconnecter"><LogOut className="size-4" /></button>
      </div>
    </div>
  );

  return (
    <div className="console-root min-h-dvh bg-paper lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="no-print sticky top-0 hidden h-dvh lg:block">{side}</aside>
      <div className="no-print sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-paper/90 px-4 backdrop-blur lg:hidden">
        <Logo size={26} />
        <button onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-full" aria-label="Ouvrir le menu"><Menu className="size-5" /></button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink-950/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[280px]">{side}</div>
          <button onClick={() => setOpen(false)} className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white" aria-label="Fermer le menu"><X className="size-5" /></button>
        </div>
      )}
      <main id="contenu" className="min-w-0 px-5 pb-20 pt-8 md:px-10 md:pt-10">{children}</main>
    </div>
  );
}

export function PageHead({ title, sub, actions }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        <h1 className="font-display text-[clamp(1.8rem,3.4vw,2.6rem)] font-semibold leading-none">{title}</h1>
        {sub && <p className="mt-3 max-w-2xl text-sm text-mute">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
