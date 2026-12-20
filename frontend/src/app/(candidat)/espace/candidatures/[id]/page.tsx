'use client';
import { use, useEffect, useState } from 'react';
import { withRouteParams } from '@/lib/route-params';
import Link from 'next/link';
import QRCode from 'qrcode';
import { motion } from 'motion/react';
import { clsx } from 'clsx';
import { ArrowLeft, Check, CircleDashed, FileText, Printer, X } from 'lucide-react';
import { Badge, Button, Empty, Spinner } from '@/components/ui';
import { LogoMark } from '@/components/Logo';
import { useApi } from '@/lib/hooks';
import { fileUrl } from '@/lib/api';
import { typeDiplomeLabel } from '@/lib/etablissements';
import { fmtDate } from '@/lib/format';
import { MANQUE_LABEL, MOTIF_LABEL, PHASE_LABEL, PHASE_TONE, phaseOf, steps } from '@/lib/status';
import type { Candidature, Entreprise, Offre, User } from '@/lib/types';

function CandidatureDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: c, loading } = useApi<Candidature>(`/api/candidatures/${id}`, [id]);
  const [qr, setQr] = useState('');
  const [fresh, setFresh] = useState(false);
  useEffect(() => { setFresh(new URLSearchParams(window.location.search).get('depose') === '1'); }, []);
  useEffect(() => {
    if (!c) return;
    const u = c.user as User;
    QRCode.toDataURL(`RECRUTEO|${c.numeroDossier}|${u?.cni || ''}|${c.createdAt?.slice(0, 10) || ''}`, { margin: 0, width: 220, color: { dark: '#060b24', light: '#ffffff' } }).then(setQr);
  }, [c]);

  if (loading) return <Spinner />;
  if (!c) return <Empty title="Dossier introuvable" action={<Button href="/espace">Retour à mon espace</Button>} />;
  const o = (typeof c.offre === 'object' ? c.offre : null) as Offre | null;
  const e = (typeof c.entreprise === 'object' && c.entreprise ? c.entreprise : typeof o?.entreprise === 'object' ? o?.entreprise : null) as Entreprise | null;
  const u = c.user as User;
  const ph = phaseOf(c);
  const color = e?.couleurPrimaire || o?.entrepriseCouleur || '#2347e0';

  return (
    <div className="space-y-10">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <Link href="/espace" className="inline-flex items-center gap-2 text-sm text-mute hover:text-ink-900"><ArrowLeft className="size-4" /> Mon espace</Link>
        <Button variant="outline" onClick={() => window.print()}><Printer className="size-4" /> Imprimer l’accusé</Button>
      </div>

      {fresh && (
        <motion.div initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
          className="no-print dark-zone relative overflow-hidden rounded-[28px] bg-royal-700 p-7 text-white md:p-9">
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_90%_at_100%_0%,#3d5bf5,transparent_70%)]" />
          <div className="relative flex flex-wrap items-center gap-5">
            <span className="grid size-14 place-items-center rounded-full bg-white text-royal-700"><Check className="size-7" strokeWidth={2.5} aria-hidden /></span>
            <div>
              <p className="font-display text-2xl font-semibold">Dossier déposé.</p>
              <p className="text-royal-100">Conservez votre numéro : <span className="font-mono font-semibold text-white">{c.numeroDossier}</span>. Le premier contrôle commence.</p>
            </div>
          </div>
        </motion.div>
      )}

      <div className="no-print grid gap-8 lg:grid-cols-[1fr_1.15fr]">
        <section className="rounded-[28px] bg-white p-6 ring-1 ring-line md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-mute">{o?.entrepriseNom}</p>
              <h1 className="font-display text-2xl font-semibold leading-tight">{c.poste}</h1>
            </div>
            <Badge tone={PHASE_TONE[ph]} dot>{PHASE_LABEL[ph]}</Badge>
          </div>
          <ol className="mt-8 space-y-0">
            {steps(c).map((s, i, arr) => (
              <li key={s.k} className="relative flex gap-4 pb-6 last:pb-0">
                {i < arr.length - 1 && <span className={clsx('absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px', s.done ? 'bg-royal-300' : 'bg-line')} aria-hidden />}
                <span className={clsx('grid size-8 shrink-0 place-items-center rounded-full', s.bad ? 'bg-[#fdecee] text-bad' : s.done ? 'bg-royal-600 text-white' : 'bg-paper-2 text-mute')}>
                  {s.bad ? <X className="size-4" /> : s.done ? <Check className="size-4" /> : <CircleDashed className="size-4" />}
                </span>
                <div className="pt-1"><p className="font-medium">{s.l}</p><p className="text-sm text-mute">{s.d}</p></div>
              </li>
            ))}
          </ol>
          {(c.motif || c.dossier) && (
            <div className="mt-6 rounded-2xl bg-[#fdecee] p-4 text-sm text-bad">
              {c.motif && <p><span className="font-semibold">Motif :</span> {MOTIF_LABEL[c.motif] || c.motif}</p>}
              {c.dossier && <p className="mt-1"><span className="font-semibold">Pièce manquante :</span> {MANQUE_LABEL[c.dossier] || c.dossier}</p>}
            </div>
          )}
        </section>
        <section className="rounded-[28px] bg-white p-6 ring-1 ring-line md:p-8">
          <h2 className="font-display text-xl font-semibold">Contenu du dossier</h2>
          <dl className="mt-5 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
            {[['Niveau', c.niveauEtude], ['Spécialité', c.specialite], ['Diplôme', c.diplome], ['Mention', c.mention?.replace('Tres', 'Très')], ['Établissement', c.typeDiplome ? `${c.etablissement} · ${typeDiplomeLabel(c.typeDiplome)}` : c.etablissement], ['Obtention', fmtDate(c.dateObtention)], ['Situation', c.situationActuelle], ['Disponibilité', c.disponibilite === 'Immediate' ? 'Immédiate' : c.disponibilite]].map(([t, v]) => (
              <div key={t}><dt className="text-mute">{t}</dt><dd className="font-medium">{v || '—'}</dd></div>
            ))}
          </dl>
          <h3 className="mt-8 text-sm font-semibold">Pièces déposées</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {[['Copie CIN', u?.copieCNI], ['Relevés de notes', c.releves], ['Copie du diplôme', c.copieDiplomes], ['Attestations de travail', c.attestationsTravail]].filter(([, v]) => v).map(([l, v]) => (
              <li key={l}><a href={fileUrl(v)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-paper px-3.5 py-2 text-sm font-medium ring-1 ring-line hover:ring-royal-300"><FileText className="size-4 text-royal-600" /> {l}</a></li>
            ))}
          </ul>
        </section>
      </div>

      {/* Accusé de réception imprimable, aux couleurs de l'institution */}
      <section aria-label="Accusé de réception" className="mx-auto max-w-[820px] overflow-hidden rounded-[20px] bg-white shadow-[0_40px_80px_-40px_rgba(6,11,36,.35)] ring-1 ring-line print:max-w-none print:rounded-none print:shadow-none print:ring-0">
        <div className="h-2" style={{ background: color }} />
        <div className="p-8 md:p-12">
          <div className="flex items-start justify-between gap-6 border-b border-line pb-6">
            <div className="flex items-center gap-4">
              {e?.logoRecu || e?.logo ? <img src={fileUrl(e.logoRecu || e.logo)} alt="" className="h-12 w-auto" /> : <LogoMark size={44} />}
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-mute">{e?.enteteRecu || 'Royaume du Maroc - Portail National de Recrutement'}</p>
                <p className="font-display text-lg font-semibold">{e?.nom || o?.entrepriseNom}</p>
              </div>
            </div>
            {qr && <img src={qr} alt={`QR code du dossier ${c.numeroDossier}`} className="size-24" />}
          </div>
          <h2 className="mt-8 font-display text-3xl font-semibold">Accusé de réception de candidature</h2>
          <p className="mt-2 font-mono text-xl font-semibold" style={{ color }}>{c.numeroDossier}</p>
          <dl className="mt-8 grid gap-x-10 gap-y-4 text-sm sm:grid-cols-2">
            {[['Candidat', `${u?.civilite || ''} ${u?.prenom || ''} ${(u?.nom || '').toUpperCase()}`], ['CIN', u?.cni], ['Date de naissance', fmtDate(u?.dateNaissance)], ['Email', u?.email], ['Téléphone', u?.phone], ['Adresse', [u?.adresse, u?.ville].filter(Boolean).join(', ')], ['Poste', c.poste], ['Déposé le', fmtDate(c.createdAt, true)]].map(([t, v]) => (
              <div key={t} className="border-b border-line pb-3"><dt className="text-xs uppercase tracking-[0.1em] text-mute">{t}</dt><dd className="mt-1 font-medium">{v || '—'}</dd></div>
            ))}
          </dl>
          <p className="mt-10 text-xs leading-relaxed text-mute">{e?.piedRecu || 'Ce document officiel fait foi de dépôt de candidature. Conforme à la loi 09-08 (CNDP).'}</p>
        </div>
      </section>
    </div>
  );
}

export default withRouteParams(CandidatureDetail, '/espace/candidatures/[id]');
