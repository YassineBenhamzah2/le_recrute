'use client';
import { clsx } from 'clsx';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, FileText, Loader2, UploadCloud, X } from 'lucide-react';
import { createContext, forwardRef, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { fileUrl, uploadFile, ApiError } from '@/lib/api';
import { pad, remaining } from '@/lib/format';
import { useNow } from '@/lib/hooks';

/* ---------------- Button ---------------- */
type Variant = 'primary' | 'light' | 'dark' | 'ghost' | 'outline' | 'danger' | 'signal';
const variants: Record<Variant, string> = {
  primary: 'bg-royal-600 text-white hover:bg-royal-700 shadow-[0_8px_24px_-10px_rgba(35,71,224,.7)]',
  light: 'bg-white text-ink-900 hover:bg-royal-50 shadow-[0_8px_30px_-12px_rgba(0,0,0,.5)]',
  dark: 'bg-ink-900 text-white hover:bg-ink-700',
  ghost: 'text-current hover:bg-current/[.07]',
  outline: 'border border-line bg-white text-ink-900 hover:border-royal-300 hover:bg-royal-50',
  danger: 'bg-bad text-white hover:brightness-110',
  signal: 'bg-signal text-ink-950 hover:brightness-105',
};
const sizes = { sm: 'h-9 px-3.5 text-sm gap-1.5', md: 'h-11 px-5 text-[0.95rem] gap-2', lg: 'h-14 px-7 text-base gap-2.5' };

interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: keyof typeof sizes;
  loading?: boolean;
  href?: string;
}
export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button(
  { variant = 'primary', size = 'md', loading, href, className, children, disabled, ...rest },
  ref,
) {
  const cls = clsx(
    'relative inline-flex select-none items-center justify-center whitespace-nowrap rounded-full font-semibold',
    'transition-[background-color,transform,box-shadow,color,border-color] duration-200 ease-[var(--ease-out)] active:scale-[0.97]',
    'disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100',
    variants[variant], sizes[size], className,
  );
  if (href)
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  return (
    <button ref={ref} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});

/* ---------------- Field ---------------- */
export function Field({ label, hint, error, required, children, className, htmlFor }: {
  label: string; hint?: string; error?: string; required?: boolean; children: React.ReactNode; className?: string; htmlFor?: string;
}) {
  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink-800">
        {label} {required && <span className="text-royal-600" aria-hidden>*</span>}
      </label>
      {children}
      {error ? (
        <p className="flex items-center gap-1.5 text-[0.82rem] text-bad" role="alert">
          <AlertCircle className="size-3.5 shrink-0" aria-hidden /> {error}
        </p>
      ) : hint ? (
        <p className="text-[0.82rem] text-mute">{hint}</p>
      ) : null}
    </div>
  );
}
export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...p }, ref) {
    return <input ref={ref} className={clsx('field', className)} aria-invalid={invalid || undefined} {...p} />;
  },
);
export function Select({ className, invalid, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select className={clsx('field', className)} aria-invalid={invalid || undefined} {...p}>
      {children}
    </select>
  );
}
export function Textarea({ className, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={clsx('field min-h-28 resize-y', className)} {...p} />;
}

/* ---------------- Badge ---------------- */
const tones = {
  royal: 'bg-royal-50 text-royal-700 ring-royal-200',
  ok: 'bg-[#e7f6ef] text-ok ring-[#bfe6d3]',
  bad: 'bg-[#fdecee] text-bad ring-[#f5c6cb]',
  signal: 'bg-[#fff4dc] text-[#8a5600] ring-[#ffe0a3]',
  neutral: 'bg-paper-2 text-mute ring-line',
  night: 'bg-white/10 text-white ring-white/15',
};
export function Badge({ tone = 'neutral', children, className, dot }: { tone?: keyof typeof tones; children: React.ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', tones[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

/* ---------------- Countdown ---------------- */
export function Countdown({ to, compact, className }: { to?: string | null; compact?: boolean; className?: string }) {
  const now = useNow(1000);
  if (!to) return <span className={className}>Sans date limite</span>;
  if (now === null) return <span className={clsx('tnum opacity-0', className)}>00 j 00 h</span>;
  const r = remaining(to, now)!;
  if (r.closed) return <span className={className}>Clôturé</span>;
  if (compact)
    return (
      <span className={clsx('tnum', className)}>
        {r.d > 0 ? `${r.d} j ${pad(r.h)} h` : `${pad(r.h)} h ${pad(r.m)} min ${pad(r.s)} s`}
      </span>
    );
  const parts: [number, string][] = [[r.d, 'jours'], [r.h, 'heures'], [r.m, 'min'], [r.s, 'sec']];
  return (
    <span className={clsx('inline-flex items-end gap-3 tnum', className)} role="timer" aria-label={`Clôture dans ${r.d} jours ${r.h} heures`}>
      {parts.map(([v, l]) => (
        <span key={l} className="flex flex-col items-center">
          <span className="font-display text-[clamp(1.6rem,3.2vw,2.6rem)] font-semibold leading-none">{pad(v)}</span>
          <span className="mt-1 text-[0.68rem] font-medium uppercase tracking-[0.14em] opacity-70">{l}</span>
        </span>
      ))}
    </span>
  );
}

/* ---------------- Spinner / Skeleton / Empty ---------------- */
export function Spinner({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-mute" role="status">
      <Loader2 className="size-4 animate-spin text-royal-600" aria-hidden /> {label}
    </div>
  );
}
export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse rounded-xl bg-paper-2', className)} />;
}
export function Empty({ icon: Icon = FileText, title, children, action }: { icon?: React.ElementType; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-royal-50 text-royal-600"><Icon className="size-5" aria-hidden /></span>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      {children && <p className="mt-1.5 max-w-md text-sm text-mute">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
export function ErrorNote({ error, onRetry }: { error: { message: string } | null; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <div role="alert" className="flex items-start gap-3 rounded-2xl bg-[#fdecee] px-4 py-3 text-sm text-bad">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span className="flex-1">{error.message}</span>
      {onRetry && <button className="font-semibold underline" onClick={onRetry}>Réessayer</button>}
    </div>
  );
}

/* ---------------- Toast ---------------- */
type Toast = { id: number; tone: 'ok' | 'bad'; text: string };
const ToastCtx = createContext<(t: Omit<Toast, 'id'>) => void>(() => {});
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { ...t, id }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[90] flex flex-col items-center gap-2 px-4" aria-live="polite">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-full bg-ink-900 py-2.5 pl-3.5 pr-5 text-sm text-white shadow-[0_18px_40px_-14px_rgba(3,6,26,.6)]">
              {t.tone === 'ok' ? <CheckCircle2 className="size-4 text-[#4ade80]" aria-hidden /> : <AlertCircle className="size-4 text-[#fb7185]" aria-hidden />}
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/* ---------------- Drawer ---------------- */
export function Drawer({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', f);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', f); document.body.style.overflow = ''; };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-ink-950/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} />
          <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 40 }}
            className={clsx('absolute inset-y-0 right-0 flex w-full flex-col bg-paper shadow-[-30px_0_60px_-30px_rgba(3,6,26,.4)]', wide ? 'max-w-3xl' : 'max-w-xl')}>
            <header className="flex items-center justify-between border-b border-line bg-white px-6 py-4">
              <h2 className="font-display text-lg font-semibold">{title}</h2>
              <button onClick={onClose} className="grid size-9 place-items-center rounded-full hover:bg-paper-2" aria-label="Fermer"><X className="size-4" /></button>
            </header>
            <div className="flex-1 overflow-y-auto">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Upload ---------------- */
export function FileDrop({ value, onChange, label, hint, error, required }: {
  value?: string; onChange: (url: string) => void; label: string; hint?: string; error?: string; required?: boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  const [name, setName] = useState<string>();
  const [over, setOver] = useState(false);
  const send = async (f?: File | null) => {
    if (!f) return;
    setBusy(true); setErr(undefined);
    try {
      const r = await uploadFile(f);
      setName(r.originalName);
      onChange(r.url);
    } catch (e) {
      setErr((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  };
  const shown = err || error;
  return (
    <Field label={label} hint={hint} error={shown} required={required} htmlFor={id}>
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files?.[0]); }}
        className={clsx('flex items-center gap-3 rounded-2xl border border-dashed px-4 py-3.5 transition-colors duration-200',
          over ? 'border-royal-500 bg-royal-50' : value ? 'border-[#bfe6d3] bg-[#f3fbf7]' : shown ? 'border-bad bg-white' : 'border-line bg-white hover:border-royal-300')}
      >
        <span className={clsx('grid size-10 shrink-0 place-items-center rounded-xl', value ? 'bg-[#e7f6ef] text-ok' : 'bg-royal-50 text-royal-600')}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : value ? <CheckCircle2 className="size-4" aria-hidden /> : <UploadCloud className="size-4" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1 text-sm">
          {busy ? <p className="font-medium">Envoi en cours…</p> : value ? (
            <a href={fileUrl(value)} target="_blank" rel="noreferrer" className="block truncate font-medium text-ink-900 underline">{name || 'Document déposé'}</a>
          ) : (
            <p className="text-mute"><span className="font-medium text-ink-900">Glissez le fichier ici</span> ou choisissez-le · PDF, JPG, PNG · 15 Mo max</p>
          )}
        </div>
        <input ref={input} id={id} type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" onChange={(e) => send(e.target.files?.[0])} />
        <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()} disabled={busy}>{value ? 'Remplacer' : 'Choisir'}</Button>
      </div>
    </Field>
  );
}

/* ---------------- Segmented ---------------- */
export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[]; className?: string }) {
  return (
    <div role="tablist" className={clsx('inline-flex rounded-full bg-paper-2 p-1', className)}>
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={clsx('relative whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors', value === o.value ? 'text-ink-900' : 'text-mute hover:text-ink-900')}>
          {value === o.value && <motion.span layoutId={`seg-${options.map((x) => x.value).join()}`} className="absolute inset-0 rounded-full bg-white shadow-[0_2px_8px_-2px_rgba(3,6,26,.15)]" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          <span className="relative">{o.label}{o.count !== undefined && <span className="ml-1.5 tnum text-mute">{o.count}</span>}</span>
        </button>
      ))}
    </div>
  );
}
