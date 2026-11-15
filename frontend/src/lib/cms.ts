'use client';
import { useEffect, useState } from 'react';
import { api } from './api';

/**
 * CMS : le contenu du site, modifiable depuis la console (/console/contenu).
 * Chaque champ vide retombe sur le texte ou le média d'origine du site.
 */
export type CmsSite = { tenant?: string };
export type CmsAccueil = {
  badge?: string; titre?: string; titreAccent?: string; sousTitre?: string;
  finaleTitre?: string; finaleAccent?: string; finaleTexte?: string;
  faq?: { q: string; r: string }[];
};
export type CmsMedias = { heroFilm?: string; finaleFilm?: string; concoursFilm?: string; dernierAppelImage?: string };
type Blocks = { site: CmsSite; accueil: CmsAccueil; medias: CmsMedias };

export const MEDIA_DEFAULTS: Required<CmsMedias> = {
  heroFilm: '/hero/parcours.mp4',
  finaleFilm: '/hero/classement.mp4',
  concoursFilm: '/pages/concours.mp4',
  dernierAppelImage: '/cinema/01.jpg',
};

const cache: Partial<Record<keyof Blocks, Promise<unknown>>> = {};
const subs = new Set<() => void>();

export function loadCms<K extends keyof Blocks>(cle: K): Promise<Blocks[K]> {
  cache[cle] ||= api
    .get<{ data: Blocks[K] }>(`/api/cms/${cle}`)
    .then((r) => (r && r.data) || ({} as Blocks[K]))
    .catch(() => ({} as Blocks[K]));
  return cache[cle] as Promise<Blocks[K]>;
}

/** Après un enregistrement dans la console : on relit et on prévient les écrans ouverts. */
export function refreshCms(cle?: keyof Blocks) {
  if (cle) delete cache[cle];
  else (Object.keys(cache) as (keyof Blocks)[]).forEach((k) => delete cache[k]);
  subs.forEach((f) => f());
}

export function useCms<K extends keyof Blocks>(cle: K): Blocks[K] | null {
  const [data, setData] = useState<Blocks[K] | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const f = () => setTick((t) => t + 1);
    subs.add(f);
    return () => { subs.delete(f); };
  }, []);
  useEffect(() => {
    let alive = true;
    loadCms(cle).then((d) => alive && setData(d));
    return () => { alive = false; };
  }, [cle, tick]);
  return data;
}

/** Médias : la valeur du CMS si elle existe, sinon celle d'origine. */
export function useMedias(): Required<CmsMedias> {
  const m = useCms('medias');
  return {
    heroFilm: m?.heroFilm || MEDIA_DEFAULTS.heroFilm,
    finaleFilm: m?.finaleFilm || MEDIA_DEFAULTS.finaleFilm,
    concoursFilm: m?.concoursFilm || MEDIA_DEFAULTS.concoursFilm,
    dernierAppelImage: m?.dernierAppelImage || MEDIA_DEFAULTS.dernierAppelImage,
  };
}
