import Link from 'next/link';
import { Logo } from '@/components/Logo';

export function SiteFooter() {
  const cols = [
    { t: 'Candidats', l: [['Concours ouverts', '/concours'], ['Simulateur de score', '/simulateur'], ['Créer mon compte', '/inscription'], ['Mon espace', '/espace']] },
    { t: 'Institutions', l: [['Organisations inscrites', '/institutions'], ['Console de recrutement', '/console'], ['Commission de contrôle', '/console/controle']] },
    { t: 'Plateforme', l: [['Comment ça marche', '/#parcours'], ['Questions fréquentes', '/#faq'], ['Se connecter', '/connexion']] },
  ];
  return (
    <footer className="no-print dark-zone relative overflow-hidden bg-ink-950 text-white">
      <div className="mx-auto max-w-[1320px] px-5 pb-10 pt-20 md:px-8">
        <div className="grid gap-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo dark />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-mist">
              La plateforme des concours et recrutements publics : publication, dépôt, score au barème et double contrôle de la commission.
            </p>
          </div>
          {cols.map((c) => (
            <div key={c.t}>
              <h3 className="text-sm font-semibold">{c.t}</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-mist">
                {c.l.map(([label, href]) => (
                  <li key={href}><Link className="transition-colors hover:text-white" href={href}>{label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p aria-hidden className="mt-20 select-none font-display text-[clamp(4.5rem,17vw,15rem)] font-bold leading-[0.8] text-white/[.06]" style={{ letterSpacing: '-0.06em' }}>méritia</p>
        <div className="mt-8 flex flex-col justify-between gap-3 border-t border-white/10 pt-6 text-xs text-mist md:flex-row">
          <p>Données personnelles traitées conformément à la loi 09-08 (CNDP).</p>
          <p>© {new Date().getFullYear()} Méritia · Plateforme de recrutement public</p>
        </div>
      </div>
    </footer>
  );
}
