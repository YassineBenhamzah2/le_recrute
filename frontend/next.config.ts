import path from 'node:path';
import type { NextConfig } from 'next';

// Le backend Express existant (non modifié) tourne sur BACKEND_URL (par défaut :5002).
// Le frontend lui relaie /api, /uploads, /images et /assets.
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5002';

// NEXT_STATIC_EXPORT=1 : site en fichiers statiques (dossier out/), servi par nginx qui relaie
// lui-même /api et /uploads au backend. C'est le mode du déploiement VPS (voir deploy.sh).
const STATIC_EXPORT = process.env.NEXT_STATIC_EXPORT === '1';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Le dépôt contient plusieurs package-lock.json : la racine est ce dossier.
  turbopack: { root: path.join(__dirname) },
  env: { NEXT_PUBLIC_STATIC_EXPORT: STATIC_EXPORT ? '1' : '' },
  ...(STATIC_EXPORT
    ? { output: 'export' as const, trailingSlash: true, distDir: 'out' }
    : {
        async rewrites() {
          if (process.env.NEXT_PUBLIC_DEMO === '1') return [];
          return ['/api/:path*', '/uploads/:path*', '/images/:path*', '/assets/:path*'].map((source) => ({
            source,
            destination: `${BACKEND_URL}${source.replace('/:path*', '')}/:path*`,
          }));
        },
      }),
};

export default nextConfig;
