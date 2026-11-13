'use client';
import { SiteHeader } from '@/components/site/SiteHeader';
import { Hero } from '@/components/site/Hero';
import { Faq, ForInstitutions, LastCall, OpenNow, Orgs } from '@/components/site/Sections';
import { Cinema } from '@/components/site/Cinema';
import { Simulator } from '@/components/site/Simulator';
import { usePublicData } from '@/lib/public';

export default function Home() {
  const { open, entreprises, loading, all } = usePublicData();
  const next = open.find((o) => o.dateLimite);
  return (
    <>
      <SiteHeader overDark />
      <Hero next={next} openCount={loading ? null : open.length} />
      <OpenNow offres={open} loading={loading} />
      <Orgs list={entreprises} />
      <section id="simulateur" className="dark-zone relative overflow-hidden bg-ink-950 py-24 text-white md:py-32" aria-labelledby="sim-titre">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_50%_at_90%_10%,rgba(61,91,245,.32),transparent_70%)]" />
        <div className="relative mx-auto max-w-[1320px] px-5 md:px-8">
          <h2 id="sim-titre" className="max-w-3xl font-display text-[clamp(2.3rem,5vw,4.2rem)] font-semibold leading-[0.98]">Votre score, avant même de postuler.</h2>
          <p className="mb-14 mt-5 max-w-xl text-mist">Bougez les curseurs : le calcul suit le barème du concours choisi, critère par critère.</p>
          <Simulator offres={all} />
        </div>
      </section>
      <Cinema />
      <ForInstitutions />
      <Faq />
      <LastCall next={next} />
    </>
  );
}
