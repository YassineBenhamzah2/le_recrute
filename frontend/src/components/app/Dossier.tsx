'use client';
import { useState } from 'react';
import { clsx } from 'clsx';
import { ExternalLink, FileText } from 'lucide-react';
import { Badge } from '@/components/ui';
import { fileUrl } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { MANQUE_LABEL, MOTIF_LABEL, PHASE_LABEL, PHASE_TONE, phaseOf } from '@/lib/status';
import type { Candidature, User } from '@/lib/types';

export function candUser(c: Candidature) { return (typeof c.user === 'object' ? c.user : {}) as User; }
export function candOffreTitle(c: Candidature) { return c.poste || (typeof c.offre === 'object' && c.offre ? c.offre.titre : ''); }

export function ScoreBreakdown({ c }: { c: Candidature }) {
  const parts = [
    ['Âge', c.scoreAge], ['Moyenne', c.scoreNote], ['Mention', c.scoreMention], ['Expérience', c.scoreExperience], ['Diplôme', c.scoreDiplome],
  ].filter(([, v]) => v !== undefined && v !== null) as [string, number][];
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="text-sm text-mute">Score au barème</p>
        <p className="font-display text-3xl font-semibold tnum">{(c.scoreTotal ?? 0).toFixed(2).replace('.', ',')}</p>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-2">
        {parts.map(([l, v]) => (
          <div key={l} className="rounded-xl bg-paper px-2.5 py-2"><p className="truncate text-[0.7rem] text-mute">{l}</p><p className="font-semibold tnum">{Number(v).toFixed(1).replace('.', ',')}</p></div>
        ))}
      </div>
      {!!c.scoreDetails?.length && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium text-royal-700">Détail du calcul</summary>
          <ul className="mt-2 space-y-1 text-mute">{c.scoreDetails.map((d) => <li key={d}>{d}</li>)}</ul>
        </details>
      )}
    </div>
  );
}

export function DocViewer({ docs }: { docs: [string, string | undefined][] }) {
  const list = docs.filter(([, v]) => !!v) as [string, string][];
  const [i, setI] = useState(0);
  if (!list.length) return <p className="rounded-2xl bg-paper p-6 text-center text-sm text-mute">Aucune pièce déposée.</p>;
  const [label, url] = list[Math.min(i, list.length - 1)];
  const src = fileUrl(url);
  const isImg = /\.(png|jpe?g)$/i.test(url) || url.startsWith('data:image');
  return (
    <div>
      <div className="flex flex-wrap gap-1.5" role="tablist">
        {list.map(([l], j) => (
          <button key={l} role="tab" aria-selected={i === j} onClick={() => setI(j)}
            className={clsx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors', i === j ? 'bg-ink-900 text-white' : 'bg-paper-2 text-mute hover:text-ink-900')}>
            <FileText className="size-3.5" aria-hidden /> {l}
          </button>
        ))}
      </div>
      <div className="relative mt-3 overflow-hidden rounded-2xl bg-paper-2 ring-1 ring-line">
        {isImg ? <img src={src} alt={label} className="max-h-[560px] w-full object-contain" /> : <iframe src={src} title={label} className="h-[560px] w-full bg-white" />}
        <a href={src} target="_blank" rel="noreferrer" className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold shadow"><ExternalLink className="size-3.5" /> Ouvrir</a>
      </div>
    </div>
  );
}

export function DossierSummary({ c }: { c: Candidature }) {
  const u = candUser(c);
  const ph = phaseOf(c);
  const notes = [['A1', c.annee1], ['A2', c.annee2], ['A3', c.annee3], ['S1', c.semestre1], ['S2', c.semestre2], ['S3', c.semestre3], ['S4', c.semestre4], ['S5', c.semestre5], ['S6', c.semestre6], ['Moy.', c.moyenneOFFPT]].filter(([, v]) => Number(v) > 0);
  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-sm text-mute">{c.numeroDossier}</p>
          <p className="font-display text-2xl font-semibold">{u.civilite === 'Madame' ? 'Mme' : u.civilite === 'Monsieur' ? 'M.' : ''} {u.prenom} {u.nom?.toUpperCase()}</p>
          <p className="text-sm text-mute">{candOffreTitle(c)} · déposé le {fmtDate(c.createdAt, true)}</p>
        </div>
        <Badge tone={PHASE_TONE[ph]} dot>{PHASE_LABEL[ph]}</Badge>
      </div>
      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
        {[['CIN', u.cni], ['Naissance', `${fmtDate(u.dateNaissance)}${u.lieuNaissance ? ` · ${u.lieuNaissance}` : ''}`], ['Téléphone', u.phone], ['Email', u.email], ['Ville', u.ville], ['Nationalité', u.nationalite]].map(([t, v]) => (
          <div key={t}><dt className="text-mute">{t}</dt><dd className="truncate font-medium">{v || '—'}</dd></div>
        ))}
      </dl>
      <div className="rounded-2xl bg-white p-5 ring-1 ring-line">
        <p className="text-sm font-semibold">Formation</p>
        <p className="mt-1 text-sm">{c.niveauEtude} · {c.diplome} · {c.specialite}</p>
        <p className="text-sm text-mute">{c.etablissement} · {fmtDate(c.dateObtention)} · mention {c.mention?.replace('Tres', 'Très')}</p>
        {notes.length > 0 && <p className="mt-3 flex flex-wrap gap-1.5">{notes.map(([l, v]) => <span key={l as string} className="rounded-lg bg-paper px-2 py-1 text-xs tnum"><span className="text-mute">{l}</span> <span className="font-semibold">{String(v).replace('.', ',')}</span></span>)}</p>}
      </div>
      <div className="rounded-2xl bg-white p-5 ring-1 ring-line">
        <p className="text-sm font-semibold">Expérience · {c.situationActuelle} · disponibilité {c.disponibilite === 'Immediate' ? 'immédiate' : c.disponibilite?.toLowerCase()}</p>
        {c.experiences?.length ? (
          <ul className="mt-2 divide-y divide-line text-sm">
            {c.experiences.map((x, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2 py-2"><span><span className="font-medium">{x.fonctionOccupee}</span> · {x.entreprise} <Badge tone={x.domaine === 'Autre' ? 'neutral' : 'royal'} className="ml-1">{x.domaine === 'Autre' ? 'Autre' : 'Spécialité'}</Badge></span><span className="text-mute tnum">{fmtDate(x.dateDebut)} → {x.enPoste ? 'en poste' : fmtDate(x.dateFin)}</span></li>
            ))}
          </ul>
        ) : <p className="mt-1 text-sm text-mute">Aucune expérience déclarée.</p>}
      </div>
      {c.scoreTotal !== undefined && <div className="rounded-2xl bg-white p-5 ring-1 ring-line"><ScoreBreakdown c={c} /></div>}
      {(c.isControl1 || c.isControl2) && (
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-2xl bg-white p-4 ring-1 ring-line"><p className="text-mute">Contrôle 1{c.controle1 && c.controle1 !== '-' ? ` · ${c.controle1}` : ''}</p><p className="font-semibold">{c.conforme || 'En attente'}{c.dossier ? ` · ${MANQUE_LABEL[c.dossier] || c.dossier}` : ''}</p></div>
          <div className="rounded-2xl bg-white p-4 ring-1 ring-line"><p className="text-mute">Contrôle 2{c.controle2 && c.controle2 !== '-' ? ` · ${c.controle2}` : ''}</p><p className="font-semibold">{c.eligibilite || 'En attente'}{c.motif ? ` · ${MOTIF_LABEL[c.motif] || c.motif}` : ''}</p></div>
        </div>
      )}
    </div>
  );
}

export function docsOf(c: Candidature): [string, string | undefined][] {
  return [['CIN', candUser(c).copieCNI], ['Relevés', c.releves], ['Diplôme', c.copieDiplomes], ['Attestations', c.attestationsTravail]];
}
