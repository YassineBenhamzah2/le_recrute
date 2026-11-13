import { clsx } from 'clsx';
import { SiteHeader } from './SiteHeader';

export function PageTop({ title, children, className }: { title: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <>
      <SiteHeader overDark />
      <section className={clsx('dark-zone grain relative overflow-hidden bg-ink-950 pb-14 pt-36 text-white md:pb-20 md:pt-44', className)}>
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_80%_at_85%_0%,rgba(61,91,245,.42),transparent_65%)]" />
        <div className="relative mx-auto max-w-[1320px] px-5 md:px-8">
          <h1 className="max-w-4xl font-display text-[clamp(2.6rem,6vw,5rem)] font-semibold leading-[0.95]">{title}</h1>
          {children}
        </div>
      </section>
    </>
  );
}
