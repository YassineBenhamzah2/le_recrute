'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import {
  Building2, CalendarDays, ChevronDown, ChevronsLeft, ClipboardCheck, FileStack, GraduationCap,
  LayoutDashboard, LayoutTemplate, LogOut, Megaphone, Menu, PlusCircle, Search, Users, X,
} from 'lucide-react';
import { Logo, LogoMark } from '@/components/Logo';
import { Zellige } from '@/components/auth/Zellige';
import { ROLE_LABEL, useAuth } from '@/lib/auth';
import { entNom, initials } from '@/lib/format';

type Item = { href: string; label: string; icon: React.ElementType; roles: string[]; group?: string };
const ALL: Item[] = [
  { href: '/console', label: 'Vue d’ensemble', icon: LayoutDashboard, roles: ['admin', 'maitreOuvrage', 'controleur'] },
  { href: '/console/recrutement', label: 'Nouveau recrutement', icon: PlusCircle, roles: ['admin', 'maitreOuvrage'] },
  { href: '/console/candidatures', label: 'Candidatures', icon: FileStack, roles: ['admin', 'maitreOuvrage'], group: 'Recruter' },
  { href: '/console/controle', label: 'Contrôle', icon: ClipboardCheck, roles: ['admin', 'controleur'], group: 'Recruter' },
  { href: '/console/concours', label: 'Concours', icon: Megaphone, roles: ['admin', 'maitreOuvrage'], group: 'Recruter' },
  { href: '/console/institutions', label: 'Institutions', icon: Building2, roles: ['admin'], group: 'Administrer' },
  { href: '/console/utilisateurs', label: 'Utilisateurs', icon: Users, roles: ['admin'], group: 'Administrer' },
  { href: '/console/formations', label: 'Formations', icon: CalendarDays, roles: ['admin', 'maitreOuvrage'], group: 'Former' },
  { href: '/console/cours', label: 'Cours en ligne', icon: GraduationCap, roles: ['admin', 'maitreOuvrage'], group: 'Former' },
  { href: '/console/contenu', label: 'Contenu du site', icon: LayoutTemplate, roles: ['admin'], group: 'Site public' },
];
const KEY = 'console-rail';
const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * La barre de la console : un panneau de nuit flottant qui se replie en rail d'icônes.
 * La lumière active glisse d'une entrée à l'autre ; la trame de zellige s'allume sous le pointeur.
 */
function Side({ rail, onToggle, onNavigate, mobile = false }: { rail: boolean; onToggle?: () => void; onNavigate?: () => void; mobile?: boolean }) {
  const { user, role, logout } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [shut, setShut] = useState<Record<string, boolean>>({});
  const searchRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const org = entNom(user?.entreprise);
  const s = q.trim().toLowerCase();
  const nav = ALL.filter((n) => role && n.roles.includes(role) && (!s || n.label.toLowerCase().includes(s)));

  // ⌘K / Ctrl+K : chercher dans le menu (déplie le rail au besoin)
  useEffect(() => {
    if (mobile) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (rail) onToggle?.();
        setTimeout(() => searchRef.current?.focus(), rail ? 260 : 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rail, onToggle, mobile]);

  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);
  const showTip = (e: React.SyntheticEvent) => {
    if (!rail) return;
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-tip]');
    if (!el) { setTip(null); return; }
    const r = el.getBoundingClientRect();
    setTip({ text: el.dataset.tip || '', x: r.right + 14, y: r.top + r.height / 2 });
  };
  useEffect(() => { if (!rail) setTip(null); }, [rail]);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = rootRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  // regroupe en sections, en gardant l'ordre
  const sections: { g?: string; items: Item[] }[] = [];
  for (const n of nav) {
    const last = sections[sections.length - 1];
    if (last && last.g === n.group) last.items.push(n);
    else sections.push({ g: n.group, items: [n] });
  }

  return (
    <div
      ref={rootRef}
      onPointerMove={onMove}
      data-rail={rail ? '1' : '0'}
      onPointerOver={showTip}
      onFocusCapture={showTip}
      onPointerLeave={() => setTip(null)}
      onBlurCapture={() => setTip(null)}
      className="side auth-aside dark-zone relative flex h-full flex-col rounded-[28px] bg-ink-900 text-white shadow-[0_30px_60px_-30px_rgba(3,6,26,.9)] ring-1 ring-white/[.06]"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]">
        <div className="side-glow absolute inset-0" />
        <Zellige className="opacity-60" />
      </div>
      {rail && tip && typeof document !== 'undefined' && createPortal(
        <span role="tooltip" className="side-tooltip pointer-events-none fixed z-[100] flex -translate-y-1/2 items-center whitespace-nowrap rounded-xl bg-ink-900 px-3 py-2 text-[0.8rem] font-medium leading-none text-white shadow-[0_12px_32px_-10px_rgba(3,6,26,.9)] ring-1 ring-white/10" style={{ left: tip.x, top: tip.y }}>
          {tip.text}
        </span>,
        document.body,
      )}

      {/* marque */}
      <div className="side-brand relative flex h-[4.5rem] shrink-0 items-center px-[1.35rem]">
        <Link href="/" onClick={onNavigate} className="flex items-center gap-2.5" aria-label="Méritia, accueil">
          <LogoMark size={32} className="side-mark shrink-0" />
          <span className="side-label font-display text-[1.28rem] font-bold leading-none" style={{ letterSpacing: '-0.04em' }}>méritia</span>
        </Link>
      </div>

      {/* recherche */}
      <div className="relative shrink-0 px-3.5">
        {rail ? (
          <button type="button" onClick={() => { onToggle?.(); setTimeout(() => searchRef.current?.focus(), 260); }} className="side-tip grid size-11 w-full place-items-center rounded-2xl bg-white/[.06] text-mist ring-1 ring-white/[.08] transition hover:bg-white/10 hover:text-white" aria-label="Rechercher dans le menu" data-tip="Rechercher">
            <Search className="size-[18px]" />
          </button>
        ) : (
          <label className="flex h-11 items-center gap-2.5 rounded-2xl bg-white/[.06] px-3.5 ring-1 ring-white/[.08] transition focus-within:bg-white/[.09] focus-within:ring-royal-300/50">
            <Search className="size-[18px] shrink-0 text-mist" aria-hidden />
            <span className="sr-only">Rechercher dans le menu</span>
            <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setQ('')} placeholder="Rechercher…" className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-mist/70 focus:outline-none" />
            {!mobile && <kbd className="hidden rounded-md bg-white/[.08] px-1.5 py-0.5 font-sans text-[0.68rem] text-mist sm:block">{isMac() ? '⌘' : 'Ctrl'} K</kbd>}
          </label>
        )}
      </div>

      {/* institution */}
      {org && (
        <div className="relative mx-3.5 mt-3 shrink-0">
          <div className="side-tip side-org flex items-center gap-3 rounded-2xl bg-white/[.04] p-2 ring-1 ring-white/[.07]" data-tip={org}>
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-royal-400 to-royal-700 text-xs font-bold" aria-hidden>{initials(org)}</span>
            <span className="side-label min-w-0 text-xs text-mist">Institution<span className="block truncate text-sm font-medium text-white">{org}</span></span>
          </div>
        </div>
      )}

      {/* navigation */}
      <nav className="side-scroll relative mt-3 flex-1 overflow-y-auto overflow-x-hidden px-3.5 pb-3" aria-label="Console">
        {sections.map(({ g, items }, si) => {
          const closed = !!(g && shut[g] && !s && !rail);
          return (
            <div key={g || `top${si}`} className={clsx(si > 0 && 'mt-2 border-t border-white/[.07] pt-2')}>
              {g && (
                <button
                  type="button"
                  onClick={() => setShut((x) => ({ ...x, [g]: !x[g] }))}
                  aria-expanded={!closed}
                  tabIndex={rail ? -1 : 0}
                  className="side-head flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-white/40 transition hover:text-white/70"
                >
                  <span className="side-label">{g}</span>
                  <ChevronDown className={clsx('side-label size-3.5 transition-transform duration-300', closed && '-rotate-90')} aria-hidden />
                </button>
              )}
              <div className={clsx('grid transition-[grid-template-rows] duration-300 ease-[var(--ease-out)]', closed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]')}>
                <ul className="flex flex-col gap-1 overflow-hidden">
                  {items.map((n, i) => {
                    const on = n.href === '/console' ? path === n.href : path.startsWith(n.href);
                    return (
                      <li key={n.href}>
                        <Link
                          href={n.href}
                          onClick={onNavigate}
                          aria-current={on ? 'page' : undefined}
                          tabIndex={closed ? -1 : 0}
                          data-tip={n.label}
                          className={clsx('side-tip side-item group relative flex h-11 items-center gap-3 rounded-2xl px-3 text-sm font-medium transition-colors', on ? 'text-white' : 'text-mist hover:text-white')}
                          style={{ '--i': i } as React.CSSProperties}
                        >
                          {on && (
                            <motion.span
                              layoutId={mobile ? 'side-on-m' : 'side-on'}
                              className="side-on absolute inset-0 rounded-2xl"
                              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            />
                          )}
                          <span className={clsx('absolute inset-0 rounded-2xl bg-white/[.05] opacity-0 transition-opacity', !on && 'group-hover:opacity-100')} aria-hidden />
                          <n.icon className={clsx('relative size-[19px] shrink-0 transition-transform duration-300 group-hover:scale-110', on && 'drop-shadow-[0_0_8px_rgba(255,255,255,.6)]')} aria-hidden />
                          <span className="side-label relative truncate">{n.label}</span>
                          {on && <span className="side-label relative ml-auto size-1.5 shrink-0 rounded-full bg-signal shadow-[0_0_8px_#ffb020]" aria-hidden />}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          );
        })}
        {!nav.length && <p className="px-3 py-6 text-center text-xs text-mist">Aucune entrée pour « {q} ».</p>}
      </nav>

      {/* compte */}
      <div className="relative shrink-0 p-3.5 pt-0">
        <div className="side-user flex items-center gap-3 rounded-2xl bg-white/[.05] p-2 ring-1 ring-white/[.08]">
          <span className="side-tip relative grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-royal-400 to-royal-700 text-sm font-semibold ring-2 ring-ink-900" data-tip={`${user?.prenom ?? ''} ${user?.nom ?? ''} · ${role ? ROLE_LABEL[role] : ''}`} aria-hidden>
            {initials(`${user?.prenom} ${user?.nom}`)}
            <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-[#5ee0a6] ring-2 ring-ink-900" />
          </span>
          <span className="side-label min-w-0 flex-1"><span className="block truncate text-sm font-medium">{user?.prenom} {user?.nom}</span><span className="block truncate text-xs text-mist">{role && ROLE_LABEL[role]}</span></span>
          <button onClick={() => { logout(); router.push('/'); }} className="side-label grid size-9 shrink-0 place-items-center rounded-full text-mist transition hover:bg-white/10 hover:text-white" aria-label="Se déconnecter"><LogOut className="size-4" /></button>
        </div>
      </div>
    </div>
  );
}

export function ConsoleShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [rail, setRail] = useState(false);
  const [ready, setReady] = useState(false);

  // le choix replié / déplié est gardé d'une visite à l'autre
  useEffect(() => {
    setRail(localStorage.getItem(KEY) === '1');
    requestAnimationFrame(() => setReady(true));
  }, []);
  const toggle = () => setRail((r) => { localStorage.setItem(KEY, r ? '0' : '1'); return !r; });

  // ⌘B / Ctrl+B : replier / déplier
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); toggle(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div
      className={clsx('console-root min-h-dvh bg-paper lg:grid', ready && 'is-ready')}
      style={{ '--side': rail ? '6.25rem' : '17.5rem' } as React.CSSProperties}
    >
      <aside className="no-print sticky top-0 z-30 hidden h-dvh p-3 pr-0 lg:block">
        <div className="relative h-full">
          <Side rail={rail} onToggle={toggle} />
          <button
            type="button"
            onClick={toggle}
            aria-label={rail ? 'Déplier le menu' : 'Replier le menu'}
            aria-expanded={!rail}
            title={`${rail ? 'Déplier' : 'Replier'} (${isMac() ? '⌘' : 'Ctrl'} B)`}
            className="side-knob absolute -right-3.5 top-[2.25rem] z-20 -translate-y-1/2 grid size-7 place-items-center rounded-full bg-white text-ink-900 shadow-[0_4px_14px_-2px_rgba(3,6,26,.45)] ring-1 ring-line transition hover:scale-110 hover:bg-royal-50"
          >
            <ChevronsLeft className={clsx('size-4 transition-transform duration-500 ease-[var(--ease-out)]', rail && 'rotate-180')} />
          </button>
        </div>
      </aside>

      <div className="no-print sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-paper/90 px-4 backdrop-blur lg:hidden">
        <Logo size={26} />
        <button onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-full" aria-label="Ouvrir le menu"><Menu className="size-5" /></button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink-950/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="side-drawer absolute inset-y-0 left-0 w-[290px] p-3"><Side rail={false} mobile onNavigate={() => setOpen(false)} /></div>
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
