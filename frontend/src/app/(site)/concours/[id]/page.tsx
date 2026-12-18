'use client';
import { use, useMemo } from 'react';
import { withRouteParams } from '@/lib/route-params';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Calculator, CalendarClock, Download, FileText, GraduationCap, MapPin, Users } from 'lucide-react';
import { SiteHeader } from '@/components/site/SiteHeader';
import { OrgLogo } from '@/components/site/OrgLogo';
import { Badge, Button, Countdown, Empty, Spinner } from '@/components/ui';
import { useApi } from '@/lib/hooks';
import { fileUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fmtDate, fmtNum, isOpen, urgency } from '@/lib/format';
import { DEFAULT_RULES } from '@/lib/scoring';
import type { Candidature, Offre } from '@/lib/types';

const PIECES = [
  ['Copie de la CIN', 'Recto et verso, lisible'],
  ['Relevés de notes', 'Toutes les années ou tous les semestres du diplôme'],
  ['Copie du diplôme', 'Ou attestation de réussite'],
  ['Attestations de travail', 'Pour chaque expérience déclarée'],
];

function ConcoursDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: o, loading, error } = useApi<Offre>(`/api/offres/${encodeURIComponent(id)}`, [id]);
  const { user, role } = useAuth();
  const mine = useApi<Candidature[]>(user && role === 'candidat' ? '/api/candidatures/mescandidatures' : null, [user?._id]);
  const existing = useMemo(() => mine.data?.find((c) => (typeof c.offre === 'object' && c.offre ? c.offre._id : c.offre) === o?._id), [mine.data, o?._id]);

  if (loading) return (<><SiteHeader /><div className="pt-40"><Spinner /></div></>);
  if (error || !o) return (<><SiteHeader /><div className="pt-32"><Empty title="Concours introuvable" action={<Button href="/concours">Voir les concours ouverts</Button>}>Le lien est peut-être ancien ou le concours a été retiré.</Empty></div></>);

  const rules = o.scoringRules || DEFAULT_RULES;
  const open = isOpen(o);
  const u = urgency(o);
  const crit = [
    rules.age?.actif !== false && { l: 'Âge', max: rules.age.poidsMax, d: 'Plein barème de 18 à 24 ans, 70 % de 25 à 28 ans, 30 % de 29 à 35 ans.' },
    rules.note?.actif !== false && { l: 'Moyenne académique', max: rules.note.poidsMax, d: '100 % dès 16/20, 75 % dès 14, 50 % dès 12, 25 % dès 10.' },
    rules.mention?.actif && { l: 'Mention', max: rules.mention.poidsMax, d: 'Très bien 100 %, bien 75 %, passable 25 %.' },
    rules.experience?.actif !== false && { l: 'Expérience', max: rules.experience.poidsMax, d: `Au prorata sur ${rules.experience.maxMois} mois. Expérience en ${rules.experience.nomSpecialite} : plein taux ; autre expérience : 30 %.` },
    rules.diplome?.actif !== false && { l: 'Niveau de diplôme', max: rules.diplome.poidsMax, d: 'Bac +5 100 %, Bac +3 75 %, Bac +2 50 %.' },
  ].filter(Boolean) as { l: string; max: number; d: string }[];

  const cta = (() => {
    if (!open) return <Button disabled size="lg" className="w-full">Dépôt clôturé</Button>;
    if (existing) return <Button href={`/espace/candidatures/${existing._id}`} size="lg" variant="dark" className="w-full">Voir mon dossier déposé</Button>;
    if (user && role !== 'candidat') return <p className="rounded-2xl bg-paper-2 p-4 text-sm text-mute">Les comptes institutionnels ne peuvent pas déposer de candidature.</p>;
    return <Button href={user ? `/postuler/${o._id}` : `/connexion?next=/postuler/${o._id}`} size="lg" className="w-full">Déposer mon dossier <ArrowRight className="size-4" /></Button>;
  })();

  return (
    <>
      <SiteHeader overDark />
      <section className="dark-zone grain relative overflow-hidden bg-ink-950 pb-16 pt-32 text-white md:pt-40">
        <div aria-hidden className="absolute inset-0" style={{ background: `radial-gradient(70% 90% at 90% 0%, color-mix(in oklab, ${o.entrepriseCouleur || '#2347e0'} 55%, transparent), transparent 65%)` }} />
        <div className="relative mx-auto max-w-[1320px] px-5 md:px-8">
          <Link href="/concours" className="inline-flex items-center gap-2 text-sm text-mist hover:text-white"><ArrowLeft className="size-4" /> Tous les concours</Link>
          <Link href={`/institutions/${typeof o.entreprise === 'object' && o.entreprise ? o.entreprise._id : o.entreprise}`} className="group mt-8 flex w-fit items-center gap-4">
            <OrgLogo e={{ logo: o.entrepriseLogo, sigle: o.entrepriseSigle, couleurPrimaire: o.entrepriseCouleur, nom: o.entrepriseNom }} size={56} />
            <div>
              <p className="font-medium underline-offset-4 group-hover:underline">{o.entrepriseNom}</p>
              <p className="text-sm text-mist">{o.secteur} · voir son espace recrutement</p>
            </div>
          </Link>
          <h1 className="mt-6 max-w-4xl font-display text-[clamp(2.4rem,5.6vw,4.6rem)] font-semibold leading-[0.96]">{o.titre}</h1>
          <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-mist">
            <span className="inline-flex items-center gap-2"><MapPin className="size-4" aria-hidden />{o.ville}</span>
            <span className="inline-flex items-center gap-2"><GraduationCap className="size-4" aria-hidden />{o.niveau}</span>
            <span className="inline-flex items-center gap-2 tnum"><Users className="size-4" aria-hidden />{fmtNum(o.postes)} poste{o.postes > 1 ? 's' : ''} à pourvoir</span>
            <span className="inline-flex items-center gap-2"><CalendarClock className="size-4" aria-hidden />Clôture le {fmtDate(o.dateLimite, true)}</span>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1320px] gap-12 px-5 py-14 md:px-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
        <article className="min-w-0 space-y-14">
          {o.description && (
            <section>
              <h2 className="font-display text-2xl font-semibold">Missions</h2>
              <p className="mt-4 max-w-[68ch] whitespace-pre-line leading-relaxed text-ink-800">{o.description}</p>
            </section>
          )}
          {o.profilRecherche && (
            <section>
              <h2 className="font-display text-2xl font-semibold">Profil recherché</h2>
              <p className="mt-4 max-w-[68ch] whitespace-pre-line leading-relaxed text-ink-800">{o.profilRecherche}</p>
              <p className="mt-3 text-sm text-mute">Spécialité : {o.specialite}</p>
            </section>
          )}
          <section>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold">Barème de sélection</h2>
              <Link href="/simulateur" className="inline-flex items-center gap-2 text-sm font-semibold text-royal-700 hover:underline"><Calculator className="size-4" /> Simuler mon score</Link>
            </div>
            <div className="mt-5 overflow-hidden rounded-3xl bg-white ring-1 ring-line">
              {crit.map((c) => (
                <div key={c.l} className="grid gap-1 border-b border-line px-6 py-4 last:border-0 sm:grid-cols-[1fr_auto] sm:gap-6">
                  <div>
                    <p className="font-semibold">{c.l}</p>
                    <p className="text-sm text-mute">{c.d}</p>
                  </div>
                  <p className="font-display text-xl font-semibold tnum sm:text-right">{c.max} <span className="text-sm font-normal text-mute">pts</span></p>
                </div>
              ))}
              <div className="flex items-center justify-between bg-paper-2 px-6 py-4">
                <span className="font-semibold">Score maximum</span>
                <span className="font-display text-xl font-semibold tnum">{rules.maxScore} pts</span>
              </div>
            </div>
          </section>
          <section>
            <h2 className="font-display text-2xl font-semibold">Pièces à préparer</h2>
            <ul className="mt-5 grid gap-px overflow-hidden rounded-3xl bg-line ring-1 ring-line sm:grid-cols-2">
              {PIECES.map(([t, d]) => (
                <li key={t} className="flex gap-3 bg-white p-5"><FileText className="mt-0.5 size-5 shrink-0 text-royal-600" aria-hidden /><span><span className="block font-medium">{t}</span><span className="text-sm text-mute">{d}</span></span></li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-mute">PDF, JPG ou PNG · 15 Mo maximum par fichier.</p>
          </section>
        </article>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[28px] bg-white p-6 shadow-[0_30px_70px_-40px_rgba(6,11,36,.45)] ring-1 ring-line">
            {open ? (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-mute">Clôture du dépôt dans</p>
                  {u === 'hot' && <Badge tone="signal" dot>Derniers jours</Badge>}
                </div>
                <Countdown to={o.dateLimite} className={u === 'hot' ? 'mt-4 text-[#8a5600]' : 'mt-4 text-ink-900'} />
              </>
            ) : (
              <p className="font-display text-xl font-semibold">Ce concours est clôturé.</p>
            )}
            <div className="mt-6 grid grid-cols-2 gap-3 border-y border-line py-4 text-sm">
              <div><p className="text-mute">Postes</p><p className="font-display text-xl font-semibold tnum">{fmtNum(o.postes)}</p></div>
              <div><p className="text-mute">Niveau</p><p className="font-medium">{o.niveau}</p></div>
            </div>
            <div className="mt-6">{cta}</div>
            {o.pdfUrl && (
              <a href={fileUrl(o.pdfUrl)} target="_blank" rel="noreferrer" className="mt-3 flex h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold text-royal-700 hover:bg-royal-50">
                <Download className="size-4" /> Avis de concours (PDF)
              </a>
            )}
            <p className="mt-4 text-center text-xs text-mute">Un seul dépôt par candidat. Vérifiez vos pièces avant l’envoi.</p>
          </div>
        </aside>
      </div>
    </>
  );
}

export default withRouteParams(ConcoursDetail, '/concours/[id]');
