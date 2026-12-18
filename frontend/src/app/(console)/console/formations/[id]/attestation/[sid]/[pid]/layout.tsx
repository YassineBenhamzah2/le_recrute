import { placeholderParams } from '@/lib/static-routes';

// Export statique : un seul gabarit pour ce segment (voir lib/static-routes).
export const generateStaticParams = placeholderParams('pid');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
