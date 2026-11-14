import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { AuthAside } from '@/components/auth/AuthAside';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <AuthAside />
      <main id="contenu" className="flex flex-col px-5 py-8 md:px-12">
        <Link href="/" className="lg:hidden"><Logo /></Link>
        <div className="mx-auto my-auto w-full max-w-md py-10">{children}</div>
      </main>
    </div>
  );
}
