import { SiteFooter } from '@/components/site/SiteFooter';
import { SmoothScroll } from '@/components/site/SmoothScroll';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <main id="contenu">{children}</main>
      <SiteFooter />
    </>
  );
}
