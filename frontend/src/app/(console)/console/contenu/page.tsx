'use client';
import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { ArrowDown, ArrowUp, Check, ExternalLink, Globe2, ImageIcon, Lock, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { PageHead } from '@/components/app/ConsoleShell';
import { OrgLogo } from '@/components/site/OrgLogo';
import { FAQ_DEFAUT } from '@/components/site/Sections';
import { Button, ErrorNote, Input, Skeleton, Textarea, useToast } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { MEDIA_DEFAULTS, loadCms, refreshCms, type CmsAccueil, type CmsMedias } from '@/lib/cms';
import { useApi } from '@/lib/hooks';
import { matchTenant, refreshTenant, TENANT_LOCKED, useTenantKey } from '@/lib/tenant';
import type { Entreprise } from '@/lib/types';

/** CMS : ce que le public voit, modifiable ici, sans développeur. Chaque champ vide garde le texte d'origine. */
const TEXTES: { k: keyof CmsAccueil; label: string; placeholder: string; long?: boolean }[] = [
  { k: 'badge', label: 'Bandeau au-dessus du titre', placeholder: 'Recrutement public chez … / Portail national des concours et recrutements publics' },
  { k: 'titre', label: 'Titre principal', placeholder: 'Rejoindre Al Barid Bank,' },
  { k: 'titreAccent', label: 'Fin du titre (en couleur)', placeholder: 'au mérite.' },
  { k: 'sousTitre', label: 'Phrase sous le titre', placeholder: 'Al Barid Bank publie ici ses concours et recrutements. Chaque dossier reçoit son score…', long: true },
  { k: 'finaleTitre', label: 'Dernier écran du héros : titre', placeholder: 'Et un classement que' },
  { k: 'finaleAccent', label: 'Dernier écran : fin du titre (en couleur)', placeholder: 'chacun peut vérifier.' },
  { k: 'finaleTexte', label: 'Dernier écran : phrase', placeholder: 'Chaque dossier a son numéro, son score au barème et ses deux contrôles…', long: true },
];

const MEDIAS: { k: keyof CmsMedias; label: string; where: string; kind: 'video' | 'image' }[] = [
  { k: 'heroFilm', label: 'Film d’ouverture', where: 'Accueil, premier écran', kind: 'video' },
  { k: 'finaleFilm', label: 'Film du classement', where: 'Accueil, fin du premier écran', kind: 'video' },
  { k: 'concoursFilm', label: 'Film de la page Concours', where: 'Page Concours, en-tête', kind: 'video' },
  { k: 'dernierAppelImage', label: 'Image du dernier appel', where: 'Accueil, avant le pied de page', kind: 'image' },
];

export default function ContenuPage() {
  const { role } = useAuth();
  const toast = useToast();
  const ents = useApi<Entreprise[]>('/api/entreprises');
  const activeKey = useTenantKey();
  const [ready, setReady] = useState(false);
  const [accueil, setAccueil] = useState<CmsAccueil>({});
  const [medias, setMedias] = useState<CmsMedias>({});
  const [faq, setFaq] = useState<{ q: string; r: string }[]>([]);
  const [tenant, setTenant] = useState('');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);

  useEffect(() => {
    Promise.all([loadCms('site'), loadCms('accueil'), loadCms('medias')]).then(([s, a, m]) => {
      setTenant(s.tenant || '');
      setAccueil(a || {});
      setMedias(m || {});
      setFaq(a?.faq?.length ? a.faq : FAQ_DEFAUT.map(([q, r]) => ({ q, r })));
      setReady(true);
    });
  }, []);

  const touch = () => setDirty(true);

  const saveTenant = async (v: string) => {
    setTenant(v);
    try {
      await api.put('/api/cms/site', { data: { tenant: v } });
      refreshCms('site');
      refreshTenant();
      const e = (ents.data || []).find((x) => matchTenant(x, v));
      toast({ tone: 'ok', text: v ? `Le site est maintenant celui de ${e?.nom || v}.` : 'Le site redevient le portail national.' });
    } catch (x) {
      setErr(x as ApiError);
    }
  };

  const save = async () => {
    setBusy(true); setErr(null);
    try {
      const cleanFaq = faq.filter((x) => x.q.trim() && x.r.trim());
      const same = JSON.stringify(cleanFaq) === JSON.stringify(FAQ_DEFAUT.map(([q, r]) => ({ q, r })));
      await api.put('/api/cms/accueil', { data: { ...accueil, faq: same ? [] : cleanFaq } });
      await api.put('/api/cms/medias', { data: medias });
      refreshCms();
      setDirty(false);
      toast({ tone: 'ok', text: 'Contenu publié sur le site.' });
    } catch (x) {
      setErr(x as ApiError);
    } finally {
      setBusy(false);
    }
  };

  if (role !== 'admin' && role !== 'maitreOuvrage') return null;

  return (
    <>
      <PageHead
        title="Contenu du site"
        sub="Ce que le public voit : l’institution affichée, les textes de l’accueil, les questions fréquentes, les films et les images. Un champ laissé vide garde le texte d’origine."
        actions={<Button href="/" variant="outline">Voir le site <ExternalLink className="size-4" /></Button>}
      />

      {!ready ? (
        <div className="space-y-6">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-56 rounded-3xl" />)}</div>
      ) : (
        <div className="space-y-6 pb-28">
          {/* Institution active */}
          <Card title="Institution affichée sur le site" sub="Le site public devient celui de l’institution choisie : son logo, ses seuls concours. « Portail national » montre toutes les institutions.">
            {TENANT_LOCKED ? (
              <p className="flex items-center gap-2 rounded-2xl bg-paper px-4 py-3 text-sm text-mute ring-1 ring-line">
                <Lock className="size-4" aria-hidden /> Ce déploiement est verrouillé sur « {activeKey} » par sa configuration (NEXT_PUBLIC_TENANT).
              </p>
            ) : (
              <div role="radiogroup" aria-label="Institution affichée" className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
                <Choice on={!tenant} onClick={() => saveTenant('')}>
                  <span className="grid size-[46px] shrink-0 place-items-center rounded-[14px] bg-royal-600 text-white"><Globe2 className="size-5" aria-hidden /></span>
                  <span className="min-w-0"><span className="block font-semibold">Portail national</span><span className="text-xs text-mute">Toutes les institutions</span></span>
                </Choice>
                {(ents.data || []).map((e) => (
                  <Choice key={e._id} on={matchTenant(e, tenant)} onClick={() => saveTenant(e.sigle)}>
                    <OrgLogo e={e} size={46} maxRatio={2} />
                    <span className="min-w-0"><span className="block truncate font-semibold">{e.nom}</span><span className="text-xs text-mute">{e.secteur}</span></span>
                  </Choice>
                ))}
              </div>
            )}
          </Card>

          {/* Textes */}
          <Card title="Textes de la page d’accueil" sub="Le texte grisé dans chaque champ est celui affiché aujourd’hui.">
            <div className="grid gap-5 md:grid-cols-2">
              {TEXTES.map((f) => (
                <label key={f.k} className={clsx('flex flex-col gap-1.5', f.long && 'md:col-span-2')}>
                  <span className="text-sm font-medium">{f.label}</span>
                  {f.long ? (
                    <Textarea className="min-h-20" value={(accueil[f.k] as string) || ''} placeholder={f.placeholder} onChange={(e) => { setAccueil((a) => ({ ...a, [f.k]: e.target.value })); touch(); }} />
                  ) : (
                    <Input value={(accueil[f.k] as string) || ''} placeholder={f.placeholder} onChange={(e) => { setAccueil((a) => ({ ...a, [f.k]: e.target.value })); touch(); }} />
                  )}
                </label>
              ))}
            </div>
            {(accueil.titre || accueil.titreAccent) && (
              <div className="dark-zone mt-6 rounded-2xl bg-ink-950 p-6 text-white">
                <p className="text-xs text-mist">Aperçu du titre</p>
                <p className="mt-2 font-display text-4xl font-semibold leading-tight">
                  {accueil.titre} <span className="font-serif font-normal italic text-royal-200">{accueil.titreAccent}</span>
                </p>
              </div>
            )}
          </Card>

          {/* FAQ */}
          <Card title="Questions fréquentes" sub="Affichées en bas de l’accueil, dans cet ordre.">
            <ol className="space-y-3">
              {faq.map((x, i) => (
                <li key={i} className="rounded-2xl bg-paper/70 p-4 ring-1 ring-line">
                  <div className="flex items-start gap-3">
                    <span className="mt-2.5 grid size-6 shrink-0 place-items-center rounded-full bg-white text-xs font-semibold ring-1 ring-line tnum">{i + 1}</span>
                    <div className="grid min-w-0 flex-1 gap-2">
                      <Input aria-label={`Question ${i + 1}`} value={x.q} placeholder="La question" onChange={(e) => { setFaq((f) => f.map((y, j) => (j === i ? { ...y, q: e.target.value } : y))); touch(); }} />
                      <Textarea aria-label={`Réponse ${i + 1}`} className="min-h-20" value={x.r} placeholder="La réponse" onChange={(e) => { setFaq((f) => f.map((y, j) => (j === i ? { ...y, r: e.target.value } : y))); touch(); }} />
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      <IconBtn label="Monter" disabled={i === 0} onClick={() => { setFaq((f) => { const n = [...f]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; }); touch(); }}><ArrowUp className="size-4" /></IconBtn>
                      <IconBtn label="Descendre" disabled={i === faq.length - 1} onClick={() => { setFaq((f) => { const n = [...f]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; return n; }); touch(); }}><ArrowDown className="size-4" /></IconBtn>
                      <IconBtn label="Supprimer" danger onClick={() => { setFaq((f) => f.filter((_, j) => j !== i)); touch(); }}><Trash2 className="size-4" /></IconBtn>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => { setFaq((f) => [...f, { q: '', r: '' }]); touch(); }}><Plus className="size-4" /> Ajouter une question</Button>
              <Button variant="ghost" onClick={() => { setFaq(FAQ_DEFAUT.map(([q, r]) => ({ q, r }))); touch(); }}><RotateCcw className="size-4" /> Revenir aux questions d’origine</Button>
            </div>
          </Card>

          {/* Médias */}
          <Card title="Films et images" sub="MP4 ou WEBM pour les films (80 Mo maximum), JPG, PNG ou WEBP pour les images. Les films se lisent sans le son.">
            <div className="grid gap-5 md:grid-cols-2">
              {MEDIAS.map((m) => (
                <MediaSlot
                  key={m.k}
                  label={m.label}
                  where={m.where}
                  kind={m.kind}
                  value={medias[m.k] || ''}
                  fallback={MEDIA_DEFAULTS[m.k]}
                  onChange={(url) => { setMedias((x) => ({ ...x, [m.k]: url })); touch(); }}
                />
              ))}
            </div>
          </Card>

          <ErrorNote error={err} />
        </div>
      )}

      {/* Barre d'enregistrement */}
      <div className={clsx('fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/90 backdrop-blur-xl transition-transform duration-300 lg:left-[260px]', dirty ? 'translate-y-0' : 'translate-y-full')}>
        <div className="flex items-center justify-between gap-4 px-5 py-3 md:px-10">
          <p className="text-sm text-mute">Modifications non publiées.</p>
          <Button onClick={save} loading={busy} disabled={busy}>{busy ? 'Publication…' : 'Publier sur le site'}</Button>
        </div>
      </div>
    </>
  );
}

function Card({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-6 ring-1 ring-line md:p-8">
      <h2 className="font-display text-xl font-semibold md:text-2xl">{title}</h2>
      {sub && <p className="mt-1.5 max-w-3xl text-sm text-mute">{sub}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onClick}
      className={clsx('relative flex items-center gap-3.5 rounded-2xl p-3.5 text-left ring-1 transition-[box-shadow,background-color]', on ? 'bg-royal-50/70 ring-2 ring-royal-500' : 'bg-paper/60 ring-line hover:bg-white hover:ring-royal-200')}>
      {children}
      {on && <span className="absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full bg-royal-600 text-white"><Check className="size-3" strokeWidth={3} aria-hidden /></span>}
    </button>
  );
}

function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className={clsx('grid size-9 place-items-center rounded-full text-mute transition-colors disabled:opacity-30', danger ? 'hover:bg-bad/10 hover:text-bad' : 'hover:bg-white hover:text-ink-900')}>
      {children}
    </button>
  );
}

function MediaSlot({ label, where, kind, value, fallback, onChange }: { label: string; where: string; kind: 'video' | 'image'; value: string; fallback: string; onChange: (url: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const src = value || fallback;
  const upload = async (file: File) => {
    setErr('');
    const okType = kind === 'video' ? /^video\/(mp4|webm)$/.test(file.type) : /^image\/(jpeg|png|webp)$/.test(file.type);
    if (!okType) { setErr(kind === 'video' ? 'Choisissez un film MP4 ou WEBM.' : 'Choisissez une image JPG, PNG ou WEBP.'); return; }
    if (file.size > 80 * 1024 * 1024) { setErr('Le fichier dépasse 80 Mo. Compressez-le puis réessayez.'); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await api.post<{ url: string }>('/api/cms/media', fd);
      onChange(r.url);
    } catch (x) {
      setErr((x as ApiError).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="overflow-hidden rounded-2xl ring-1 ring-line">
      <div className="relative aspect-video bg-ink-950">
        {kind === 'video' ? (
          <video key={src} src={src} className="size-full object-cover" muted loop playsInline autoPlay preload="metadata" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="size-full object-cover" />
        )}
        <span className={clsx('absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold', value ? 'bg-royal-600 text-white' : 'bg-white/85 text-ink-900')}>{value ? 'Personnalisé' : 'Original'}</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4">
        <div className="min-w-0">
          <p className="font-semibold">{label}</p>
          <p className="text-xs text-mute">{where}</p>
        </div>
        <div className="flex gap-2">
          {value && <Button size="sm" variant="ghost" onClick={() => onChange('')}><RotateCcw className="size-3.5" /> Original</Button>}
          <Button size="sm" variant="outline" onClick={() => input.current?.click()} loading={busy} disabled={busy}>
            {busy ? 'Envoi…' : <>{kind === 'video' ? <Upload className="size-3.5" /> : <ImageIcon className="size-3.5" />} Remplacer</>}
          </Button>
        </div>
        <input ref={input} type="file" hidden accept={kind === 'video' ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp'} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
        {err && <p className="w-full text-sm font-medium text-bad">{err}</p>}
      </div>
    </div>
  );
}
