import path from 'node:path';
import type { NextConfig } from 'next';

// Le backend Express existant (non modifié) tourne sur BACKEND_URL (par défaut :5002).
// Le frontend lui relaie /api, /uploads, /images et /assets.
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5002';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Le dépôt contient plusieurs package-lock.json : la racine est ce dossier.
  turbopack: { root: path.join(__dirname) },
  async rewrites() {
    if (process.env.NEXT_PUBLIC_DEMO === '1') return [];
    return ['/api/:path*', '/uploads/:path*', '/images/:path*', '/assets/:path*'].map((source) => ({
      source,
      destination: `${BACKEND_URL}${source.replace('/:path*', '')}/:path*`,
    }));
  },
};

export default nextConfig;
