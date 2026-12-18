'use client';
import { useMemo, useSyncExternalStore, type ComponentType } from 'react';
import { STATIC_EXPORT } from './static-routes';

type Params = Record<string, string>;
const subscribe = () => () => {};

// Promesse déjà résolue : use() la lit sans suspendre.
function resolved<T>(value: T): Promise<T> {
  return Object.assign(Promise.resolve(value), { status: 'fulfilled', value });
}

/** Lit les segments [x] du motif (ex. « /concours/[id] ») dans le chemin réel. */
export function matchRoute(pattern: string, pathname: string): Params {
  const segs = pathname.split('/').filter(Boolean);
  const out: Params = {};
  pattern.split('/').filter(Boolean).forEach((s, i) => {
    const m = /^\[(.+)\]$/.exec(s);
    if (m) {
      try { out[m[1]] = decodeURIComponent(segs[i] || ''); } catch { out[m[1]] = segs[i] || ''; }
    }
  });
  return out;
}

/**
 * En export statique, la page reçoit les paramètres de l'URL réelle au lieu de ceux du gabarit.
 * Elle n'est montée qu'après l'hydratation, donc ses requêtes partent avec le bon identifiant.
 */
export function withRouteParams<P extends Params>(Page: ComponentType<{ params: Promise<P> }>, pattern: string) {
  if (!STATIC_EXPORT) return Page;
  function RoutedPage() {
    const pathname = useSyncExternalStore(subscribe, () => window.location.pathname, () => null);
    const params = useMemo(() => (pathname === null ? null : resolved(matchRoute(pattern, pathname) as P)), [pathname]);
    return params ? <Page params={params} /> : null;
  }
  RoutedPage.displayName = `Routed(${Page.displayName || Page.name || 'Page'})`;
  return RoutedPage;
}
