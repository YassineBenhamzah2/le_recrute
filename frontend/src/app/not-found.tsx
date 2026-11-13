import { Button } from '@/components/ui';
import { LogoMark } from '@/components/Logo';

export default function NotFound() {
  return (
    <main className="dark-zone grain relative grid min-h-dvh place-items-center overflow-hidden bg-ink-950 px-6 text-center text-white">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_100%,#2347e0,transparent_70%)]" />
      <div className="relative">
        <LogoMark size={56} className="mx-auto" />
        <h1 className="mt-8 font-display text-6xl font-semibold">Page introuvable.</h1>
        <p className="mx-auto mt-4 max-w-md text-mist">Le lien est peut-être ancien. Les concours ouverts, eux, sont toujours là.</p>
        <div className="mt-8 flex justify-center gap-3"><Button href="/concours" variant="light">Voir les concours</Button><Button href="/" variant="ghost" className="text-white ring-1 ring-white/20">Accueil</Button></div>
      </div>
    </main>
  );
}
