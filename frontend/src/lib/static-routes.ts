// Export statique (NEXT_STATIC_EXPORT=1) : le site est servi en fichiers par nginx, sans serveur Node.
// Chaque page à paramètre est générée une seule fois avec la valeur « _ » ; le petit chargeur
// (scripts/static-shell.mjs) sert ce gabarit pour toute adresse réelle, et la page relit ses
// vrais paramètres dans l'URL (voir withRouteParams). Sans export, rien de tout cela ne s'applique.
export const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === '1';
export const ROUTE_PLACEHOLDER = '_';

/** generateStaticParams d'un segment dynamique : le gabarit « _ » en export, rien sinon. */
export const placeholderParams = (name: string) => () =>
  STATIC_EXPORT ? [{ [name]: ROUTE_PLACEHOLDER }] : [];
