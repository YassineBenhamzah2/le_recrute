'use client';
import { Guard } from '@/components/app/Guard';
import { ConsoleShell } from '@/components/app/ConsoleShell';

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <Guard roles={['admin', 'maitreOuvrage', 'controleur']}>
      <ConsoleShell>{children}</ConsoleShell>
    </Guard>
  );
}
