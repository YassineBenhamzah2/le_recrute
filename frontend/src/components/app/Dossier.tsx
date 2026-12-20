'use client';
import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { ChevronLeft, ChevronRight, Download, ExternalLink, FileText, FileWarning, FileX, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui';
import { fileUrl } from '@/lib/api';
import { typeDiplomeLabel } from '@/lib/etablissements';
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

type DocState =
  | { kind: 'loading' }
  | { kind: 'ready'; src: string; type: 'image' | 'pdf' | 'other'; name: string }
  | { kind: 'error'; title: string; detail: string };

const DOC_ERRORS: Record<number, [string, string]> = {
  401: ['Session expirée', 'Reconnectez-vous pour afficher cette pièce.'],
  403: ['Accès refusé', 'Ce dossier ne relève pas de votre institution.'],
  404: ['Fichier introuvable', 'La pièce n’est plus sur le serveur : le candidat doit la déposer à nouveau.'],
};

const DOC_BROKEN = {
  missing: { title: 'Fichier introuvable', detail: 'La pièce n’est plus sur le serveur : le candidat doit la déposer à nouveau.' },
  empty: { title: 'Fichier vide ou endommagé', detail: 'Le fichier déposé ne contient pas de document lisible : demandez au candidat de le déposer à nouveau.' },
};

/** Charge la pièce (avec le jeton) et en déduit le type réel, quel que soit le nom du fichier. */
function useDoc(url: string): DocState {
  const [state, setState] = useState<DocState>({ kind: 'loading' });
  useEffect(() => {
    let objectUrl = '';
    let alive = true;
    if (!url) return;
    setState({ kind: 'loading' });
    fetch(fileUrl(url), { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          const [title, detail] = DOC_ERRORS[res.status] || ['Aperçu impossible', `Le serveur a répondu ${res.status}. Réessayez ou ouvrez la pièce.`];
          if (alive) setState({ kind: 'error', title, detail });
          return;
        }
        const raw = await res.blob();
        // Le contenu décide du type, pas le nom : %PDF, PNG, JPEG, GIF, WEBP.
        const head = new Uint8Array(await raw.slice(0, 12).arrayBuffer());
        const txt = String.fromCharCode(...head);
        const kind: 'image' | 'pdf' | 'html' | 'other' = txt.startsWith('%PDF') ? 'pdf'
          : (head[0] === 0x89 && txt.slice(1, 4) === 'PNG') || (head[0] === 0xff && head[1] === 0xd8) || txt.startsWith('GIF8') || (txt.startsWith('RIFF') && txt.slice(8, 12) === 'WEBP') ? 'image'
          : /^\s*</.test(txt) ? 'html' : 'other';
        if (kind === 'html') { if (alive) setState({ kind: 'error', ...DOC_BROKEN.missing }); return; }
        if (kind === 'pdf' && raw.size < 300) { if (alive) setState({ kind: 'error', ...DOC_BROKEN.empty }); return; }
        const type = kind;
        const blob = kind === 'pdf' ? new Blob([raw], { type: 'application/pdf' }) : raw;
        objectUrl = URL.createObjectURL(blob);
        if (alive) setState({ kind: 'ready', src: objectUrl, type, name: decodeURIComponent(url.split('?')[0].split('/').pop() || 'piece') });
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => alive && setState({ kind: 'error', title: 'Connexion impossible', detail: 'Vérifiez votre réseau puis réessayez.' }));
    return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [url]);
  return state;
}

export function DocViewer({ docs }: { docs: [string, string | undefined][] }) {
  const [i, setI] = useState(() => Math.max(0, docs.findIndex(([, v]) => !!v)));
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  if (!docs.length) return null;
  const cur = Math.min(i, docs.length - 1);
  const go = (j: number) => { const k = (j + docs.length) % docs.length; setI(k); tabs.current[k]?.focus(); };
  const [label, url] = docs[cur];
  const pane = { label, pos: cur + 1, total: docs.length, onPrev: () => go(cur - 1), onNext: () => go(cur + 1) };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Pièces du dossier"
        onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } }}>
        {docs.map(([l, v], j) => (
          <button key={l} ref={(el) => { tabs.current[j] = el; }} role="tab" aria-selected={cur === j} tabIndex={cur === j ? 0 : -1} onClick={() => setI(j)}
            className={clsx('inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors',
              v ? (cur === j ? 'bg-ink-900 text-white' : 'bg-paper-2 text-mute hover:text-ink-900')
                : (cur === j ? 'border border-dashed border-ink-900 text-ink-900' : 'border border-dashed border-line text-mute hover:text-ink-900'))}>
            {v ? <FileText className="size-3.5" aria-hidden /> : <FileX className="size-3.5" aria-hidden />} {l}
            {!v && <span className="text-xs opacity-80">· manquante</span>}
          </button>
        ))}
      </div>
      {url ? <DocPane key={url} url={url} {...pane} /> : <DocPane key={'none-' + label} url="" {...pane} />}
    </div>
  );
}

function DocPane({ label, url, pos, total, onPrev, onNext }: { label: string; url: string; pos: number; total: number; onPrev: () => void; onNext: () => void }) {
  const doc = useDoc(url);
  const none = !url;
  const btn = 'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ring-1 ring-line transition-colors hover:bg-paper-2 aria-disabled:pointer-events-none aria-disabled:opacity-40';
  return (
    <div className="mt-3 min-w-0 overflow-hidden rounded-2xl ring-1 ring-line" role="tabpanel" aria-label={label}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-white px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-semibold">{label}</span>
          {doc.kind === 'ready' && <span className="hidden rounded-md bg-paper-2 px-1.5 py-0.5 font-mono text-[11px] uppercase text-mute sm:inline">{doc.type === 'other' ? (doc.name.split('.').pop() || 'fichier') : doc.type === 'pdf' ? 'pdf' : 'image'}</span>}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {total > 1 && (
            <>
              <button type="button" onClick={onPrev} className={clsx(btn, 'px-2')} aria-label="Pièce précédente"><ChevronLeft className="size-4" /></button>
              <span className="tnum w-9 text-center text-xs text-mute">{pos}/{total}</span>
              <button type="button" onClick={onNext} className={clsx(btn, 'px-2')} aria-label="Pièce suivante"><ChevronRight className="size-4" /></button>
            </>
          )}
          <a href={doc.kind === 'ready' ? doc.src : undefined} target="_blank" rel="noreferrer" aria-disabled={doc.kind !== 'ready'} className={btn}><ExternalLink className="size-3.5" aria-hidden /> <span className="max-sm:sr-only">Ouvrir</span></a>
          <a href={doc.kind === 'ready' ? doc.src : undefined} download={doc.kind === 'ready' ? doc.name : undefined} aria-disabled={doc.kind !== 'ready'} className={clsx(btn, 'px-2')} aria-label="Télécharger"><Download className="size-3.5" /></a>
        </div>
      </div>
      <div className="grid h-[min(68vh,620px)] min-h-[320px] min-w-0 place-items-center bg-paper-2">
        {none && (
          <div className="max-w-xs px-6 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-full bg-white ring-1 ring-line"><FileX className="size-5 text-mute" aria-hidden /></span>
            <p className="mt-3 font-semibold">Pièce non déposée</p>
            <p className="mt-1 text-sm text-mute">Le candidat n’a pas joint « {label} » à son dossier.</p>
          </div>
        )}
        {!none && doc.kind === 'loading' && (
          <div className="flex flex-col items-center gap-3 text-sm text-mute" role="status"><Loader2 className="size-6 animate-spin text-royal-600" aria-hidden /> Chargement de la pièce…</div>
        )}
        {doc.kind === 'error' && (
          <div className="max-w-xs px-6 text-center" role="alert">
            <span className="mx-auto grid size-11 place-items-center rounded-full bg-white ring-1 ring-line"><FileWarning className="size-5 text-bad" aria-hidden /></span>
            <p className="mt-3 font-semibold">{doc.title}</p>
            <p className="mt-1 text-sm text-mute">{doc.detail}</p>
          </div>
        )}
        {doc.kind === 'ready' && doc.type === 'image' && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={doc.src} alt={label} className="h-full w-full object-contain p-3" />
        )}
        {doc.kind === 'ready' && doc.type === 'pdf' && <iframe src={doc.src} title={label} className="h-full w-full bg-white" />}
        {doc.kind === 'ready' && doc.type === 'other' && (
          <div className="max-w-xs px-6 text-center text-sm text-mute"><FileText className="mx-auto size-8 text-mute" aria-hidden /><p className="mt-2">Aperçu non disponible pour ce format. Utilisez <b className="text-ink-900">Ouvrir</b> ou téléchargez la pièce.</p></div>
        )}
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
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-mute">
          <span>{c.etablissement}</span>
          {c.typeDiplome && <Badge tone={c.typeDiplome === 'Prive' ? 'signal' : c.typeDiplome === 'Reconnu' ? 'royal' : 'ok'}>{c.typeDiplome === 'Prive' ? 'Privé · non reconnu par l’État' : typeDiplomeLabel(c.typeDiplome)}</Badge>}
        </p>
        <p className="text-sm text-mute">Obtenu le {fmtDate(c.dateObtention)} · mention {c.mention?.replace('Tres', 'Très')}</p>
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
  const u = candUser(c);
  return [
    ['CIN recto', c.copieCNI || u.copieCNI],
    ['CIN verso', c.copieCNIVerso || u.copieCNIVerso],
    ['Relevés', c.releves], ['Diplôme', c.copieDiplomes], ['Attestations', c.attestationsTravail],
    ...(c.residence || u.residence ? [['Résidence', c.residence || u.residence] as [string, string]] : []),
  ];
}
