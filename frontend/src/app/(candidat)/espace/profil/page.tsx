'use client';
import { ProfileForm } from '@/components/app/ProfileForm';

export default function ProfilPage() {
  return (
    <div className="grid gap-10 lg:grid-cols-[18rem_1fr] lg:gap-16">
      <div>
        <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-semibold leading-none">Mon profil</h1>
        <p className="mt-4 text-sm leading-relaxed text-mute">Ces informations sont reprises dans chaque dossier et sur votre accusé de réception. Vérifiez-les attentivement : la commission les compare à votre CIN.</p>
      </div>
      <div className="rounded-[28px] bg-white p-6 ring-1 ring-line md:p-10"><ProfileForm /></div>
    </div>
  );
}
