'use client';
import { AuthProvider } from '@/lib/auth';
import { ToastProvider } from '@/components/ui';
import { DemoBar } from '@/components/DemoBar';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ToastProvider>
        {children}
        <DemoBar />
      </ToastProvider>
    </AuthProvider>
  );
}
