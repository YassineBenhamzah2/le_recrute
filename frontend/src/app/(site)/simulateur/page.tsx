'use client';
import { SiteHeader } from '@/components/site/SiteHeader';
import { Simulator } from '@/components/site/Simulator';
import { Still } from '@/components/site/Still';
import { usePublicData } from '@/lib/public';

export default function SimulateurPage() {
  const { all } = usePublicData();
  return (
    <>
      <SiteHeader overDark />
      <section className="dark-zone grain relative min-h-[100svh] overflow-hidden bg-ink-950 pb-24 pt-36 text-white md:pt-[30vh]">
        {/* La balance : l'équité, en lumière bleu roi */}
        <div aria-hidden className="absolute inset-x-0 top-0 h-[100svh]">
          <Still src="/pages/simulateur" position="62% 40%" priority />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,6,26,.9)_0%,rgba(3,6,26,.45)_45%,rgba(3,6,26,.1)_75%)]" />
          <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink-950 via-ink-950/70 to-transparent" />
        </div>
        <div className="relative mx-auto max-w-[1320px] px-5 md:px-8">
          <h1 className="max-w-3xl font-display text-[clamp(2.6rem,6.4vw,5.6rem)] font-semibold leading-[0.95]">
            <span className="word-in inline-block" style={{ animationDelay: '.25s' }}>Simulez votre score <span className="font-serif font-normal italic text-royal-200">au barème.</span></span>
          </h1>
          <p className="word-in mb-14 mt-5 max-w-xl text-mist md:mb-[18vh]" style={{ animationDelay: '.55s' }}>Choisissez un concours ouvert pour appliquer son barème, ou gardez le barème standard. Aucune donnée n’est enregistrée.</p>
          <Simulator offres={all} />
        </div>
      </section>
    </>
  );
}
