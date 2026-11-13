'use client';
import { Guard } from '@/components/app/Guard';
import { CandidateShell } from '@/components/app/CandidateShell';

export default function CandidatLayout({ children }: { children: React.ReactNode }) {
  return (
    <Guard roles={['candidat']}>
      <CandidateShell>{children}</CandidateShell>
    </Guard>
  );
}
