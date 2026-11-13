'use client';
import { SiteHeader } from '@/components/site/SiteHeader';
import { Simulator } from '@/components/site/Simulator';
import { usePublicData } from '@/lib/public';

export default function SimulateurPage() {
  const { all } = usePublicData();
  return (
    <>
      <SiteHeader overDark />
      <section className="dark-zone grain relative min-h-[100svh] overflow-hidden bg-ink-950 pb-24 pt-36 text-white">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_50%_at_80%_0%,rgba(61,91,245,.38),transparent_70%)]" />
        <div className="relative mx-auto max-w-[1320px] px-5 md:px-8">
          <h1 className="max-w-3xl font-display text-[clamp(2.6rem,6vw,5rem)] font-semibold leading-[0.95]">Simulez votre score au barème.</h1>
          <p className="mb-14 mt-5 max-w-xl text-mist">Choisissez un concours ouvert pour appliquer son barème, ou gardez le barème standard. Aucune donnée n’est enregistrée.</p>
          <Simulator offres={all} />
        </div>
      </section>
    </>
  );
}
