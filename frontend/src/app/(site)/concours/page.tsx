'use client';
import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { PageTop } from '@/components/site/PageTop';
import { ConcoursRow } from '@/components/site/ConcoursRow';
import { Empty, ErrorNote, Segmented, Skeleton } from '@/components/ui';
import { usePublicData } from '@/lib/public';
import { MEDIA_DEFAULTS, useMedias } from '@/lib/cms';
import { isOpen } from '@/lib/format';
import { SECTEURS } from '@/lib/types';

export default function ConcoursPage() {
  const { all, loading, error, reload } = usePublicData();
  const medias = useMedias();
  const [q, setQ] = useState('');
  const [statut, setStatut] = useState<'open' | 'closed' | 'all'>('open');
  const [secteur, setSecteur] = useState('');
  const [ville, setVille] = useState('');
  const [org, setOrg] = useState('');
  useEffect(() => { const v = new URLSearchParams(window.location.search).get('org'); if (v) { setOrg(v); setStatut('all'); } }, []);
  const villes = useMemo(() => [...new Set(all.map((o) => o.ville))].sort(), [all]);
  const counts = useMemo(() => ({ open: all.filter((o) => isOpen(o)).length, closed: all.filter((o) => !isOpen(o)).length }), [all]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return all
      .filter((o) => (statut === 'all' ? true : statut === 'open' ? isOpen(o) : !isOpen(o)))
      .filter((o) => !secteur || o.secteur === secteur)
      .filter((o) => !ville || o.ville === ville)
      .filter((o) => !org || (typeof o.entreprise === 'object' && o.entreprise ? o.entreprise._id : o.entreprise) === org)
      .filter((o) => !s || `${o.titre} ${o.entrepriseNom} ${o.specialite} ${o.niveau}`.toLowerCase().includes(s))
      .sort((a, b) => (a.dateLimite ? +new Date(a.dateLimite) : Infinity) - (b.dateLimite ? +new Date(b.dateLimite) : Infinity));
  }, [all, q, statut, secteur, ville, org]);
  const filtered = !!(q || secteur || ville || org);

  return (
    <>
      <PageTop image="/pages/concours" position="50% 50%" video={{ src: medias.concoursFilm, poster: medias.concoursFilm === MEDIA_DEFAULTS.concoursFilm ? '/pages/concours-poster.jpg' : '' }} title={<>Concours et recrutements <span className="font-serif font-normal italic text-royal-200">ouverts.</span></>}>
        <p className="mt-5 max-w-xl text-mist">Chaque fiche affiche le barème, les pièces à fournir et l’heure exacte de clôture.</p>
        <label className="relative mt-10 block max-w-2xl">
          <span className="sr-only">Rechercher un concours</span>
          <Search className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-mist" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Poste, institution, spécialité…"
            className="h-16 w-full rounded-full bg-white/[.08] pl-14 pr-6 text-lg text-white ring-1 ring-white/15 placeholder:text-mist focus:outline-none focus:ring-2 focus:ring-royal-300" />
        </label>
      </PageTop>
      <section className="mx-auto max-w-[1320px] px-5 pb-28 pt-10 md:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <Segmented value={statut} onChange={setStatut} options={[{ value: 'open', label: 'Ouverts', count: counts.open }, { value: 'closed', label: 'Clôturés', count: counts.closed }, { value: 'all', label: 'Tous' }]} />
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="size-4 text-mute" aria-hidden />
            <select aria-label="Secteur" value={secteur} onChange={(e) => setSecteur(e.target.value)} className="field h-10 min-h-0 w-auto rounded-full py-0 text-sm">
              <option value="">Tous les secteurs</option>
              {SECTEURS.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select aria-label="Ville" value={ville} onChange={(e) => setVille(e.target.value)} className="field h-10 min-h-0 w-auto rounded-full py-0 text-sm">
              <option value="">Toutes les villes</option>
              {villes.map((v) => <option key={v}>{v}</option>)}
            </select>
            {filtered && <button onClick={() => { setQ(''); setSecteur(''); setVille(''); setOrg(''); }} className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm font-medium text-royal-700 hover:bg-royal-50"><X className="size-3.5" /> Effacer</button>}
          </div>
        </div>
        <p className="mt-8 text-sm text-mute tnum" aria-live="polite">{loading ? 'Chargement des concours…' : `${list.length} concours`}</p>
        <div className="mt-3 border-t border-line">
          <ErrorNote error={error} onRetry={reload} />
          {loading ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="my-4 h-16" />) : list.map((o) => <ConcoursRow key={o._id} o={o} />)}
          {!loading && !list.length && (
            <Empty icon={Search} title="Aucun concours ne correspond" action={filtered ? <button className="font-semibold text-royal-700 underline" onClick={() => { setQ(''); setSecteur(''); setVille(''); setOrg(''); }}>Effacer les filtres</button> : undefined}>
              {filtered ? 'Élargissez la recherche ou changez de secteur.' : 'Aucun concours dans cette catégorie pour le moment.'}
            </Empty>
          )}
        </div>
      </section>
    </>
  );
}
