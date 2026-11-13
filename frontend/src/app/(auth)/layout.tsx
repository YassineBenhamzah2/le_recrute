import Link from 'next/link';
import { Logo } from '@/components/Logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <aside className="dark-zone grain relative hidden overflow-hidden bg-ink-950 p-12 text-white lg:flex lg:flex-col">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(90%_70%_at_20%_110%,#2347e0,transparent_60%),radial-gradient(60%_50%_at_100%_0%,rgba(111,131,251,.25),transparent_70%)]" />
        <Link href="/" className="relative"><Logo dark /></Link>
        <div className="relative mt-auto">
          <p className="max-w-md font-display text-5xl font-semibold leading-[0.98]">Un dossier. Un barème. <span className="font-serif font-normal italic text-royal-200">Une seule file.</span></p>
          <p className="mt-6 max-w-sm text-mist">Votre compte sert à tous les concours de la plateforme : vos informations sont saisies une fois, reprises à chaque dépôt.</p>
        </div>
      </aside>
      <main id="contenu" className="flex flex-col px-5 py-8 md:px-12">
        <Link href="/" className="lg:hidden"><Logo /></Link>
        <div className="mx-auto my-auto w-full max-w-md py-10">{children}</div>
      </main>
    </div>
  );
}
