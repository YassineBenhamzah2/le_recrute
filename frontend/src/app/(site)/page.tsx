'use client';
import { SiteHeader } from '@/components/site/SiteHeader';
import { Hero } from '@/components/site/Hero';
import { Faq, ForInstitutions, LastCall, OpenNow, Orgs } from '@/components/site/Sections';
import { Cinema } from '@/components/site/Cinema';
import { Simulator } from '@/components/site/Simulator';
import { Still } from '@/components/site/Still';
import { usePublicData } from '@/lib/public';
import { useTenant } from '@/lib/tenant';

export default function Home() {
  const { open, entreprises, loading, all, tenant } = usePublicData();
  const { single } = useTenant();
  const next = open.find((o) => o.dateLimite);
  return (
    <>
      <SiteHeader overDark />
      <Hero next={next} openCount={loading ? null : open.length} orgs={entreprises} tenant={tenant} />
      <OpenNow offres={open} loading={loading} />
      {!single && <Orgs list={entreprises} />}
      <section id="simulateur" className="dark-zone relative overflow-hidden bg-ink-950 py-24 text-white md:py-32" aria-labelledby="sim-titre">
        {/* la balance, en haut de la section : l'équité avant le calcul */}
        <div aria-hidden className="absolute inset-x-0 top-0 h-[95svh]">
          <Still src="/pages/simulateur" position="66% 40%" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,6,26,.92)_0%,rgba(3,6,26,.5)_45%,rgba(3,6,26,.1)_75%)]" />
          <div className="absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-ink-950 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink-950 via-ink-950/70 to-transparent" />
        </div>
        <div className="relative mx-auto max-w-[1320px] px-5 md:px-8 md:pt-[14vh]">
          <h2 id="sim-titre" className="max-w-3xl font-display text-[clamp(2.3rem,5vw,4.2rem)] font-semibold leading-[0.98]">Votre score, avant même de postuler.</h2>
          <p className="mb-14 mt-5 max-w-xl text-mist md:mb-[16vh]">Bougez les curseurs : le calcul suit le barème du concours choisi, critère par critère.</p>
          <Simulator offres={all} />
        </div>
      </section>
      <Cinema />
      {!single && <ForInstitutions />}
      <Faq />
      <LastCall next={next} />
    </>
  );
}
