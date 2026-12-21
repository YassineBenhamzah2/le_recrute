'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { Check, ChevronDown, PencilLine, Search, X } from 'lucide-react';
import { Input } from '@/components/ui';
import { ETABLISSEMENTS, etablissementValue, type Etablissement, type TypeDiplome } from '@/lib/etablissements';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/\s+/g, ' ').trim();
const MAX = 60;

/**
 * Choix de l'établissement selon le type de diplôme :
 * Étatique et Reconnu → liste officielle avec recherche (nom, sigle, université, ville),
 * avec une saisie libre en dernier recours ; Privé → saisie libre.
 * Le parent le remonte (key={type}) quand le type change.
 */
export function EtablissementPicker({ type, value, onChange, invalid, id, lycee }: {
  type: TypeDiplome | ''; value: string; onChange: (v: string) => void; invalid?: boolean; id?: string;
  /** Baccalauréat : obtenu dans un lycée, absent des listes de l'enseignement supérieur. */
  lycee?: boolean;
}) {
  const list = type && type !== 'Prive' && !lycee ? ETABLISSEMENTS[type] : null;
  const known = useMemo(() => (list ? list.find((e) => etablissementValue(e) === value) : undefined), [list, value]);
  const [manual, setManual] = useState(false);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  // Une valeur déjà saisie à la main (brouillon) et absente de la liste reste en saisie libre.
  useEffect(() => { if (list && value && !known) setManual(true); }, [list, value, known]);

  const items = useMemo(() => {
    if (!list) return [];
    const t = norm(q);
    if (!t) return list.slice(0, MAX);
    const words = t.split(' ');
    const scored: [number, Etablissement][] = [];
    for (const e of list) {
      const sig = norm(e.sigle);
      const hay = norm(`${e.nom} ${e.sigle} ${e.universite || ''} ${e.ville}`);
      if (!words.every((w) => hay.includes(w))) continue;
      scored.push([sig === t ? 0 : sig.startsWith(t) ? 1 : norm(e.nom).startsWith(t) ? 2 : 3, e]);
    }
    return scored.sort((a, b) => a[0] - b[0]).slice(0, MAX).map(([, e]) => e);
  }, [list, q]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  useEffect(() => { setActive(0); }, [q]);
  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open, listId]);

  if (!type) return <Input id={id} disabled placeholder="Choisissez d’abord le type de diplôme" invalid={invalid} />;

  if (!list || manual) {
    return (
      <div className="space-y-1.5">
        <Input id={id} value={value} invalid={invalid} onChange={(e) => onChange(e.target.value)}
          placeholder={lycee ? 'Nom du lycée et ville' : type === 'Prive' ? 'Nom de l’établissement privé' : 'Nom complet de l’établissement'} />
        {list && (
          <button type="button" onClick={() => { setManual(false); onChange(''); setTimeout(() => input.current?.focus()); }}
            className="text-[0.82rem] font-medium text-royal-700 hover:underline">
            Choisir dans la liste officielle
          </button>
        )}
      </div>
    );
  }

  const pick = (e: Etablissement) => { onChange(etablissementValue(e)); setQ(''); setOpen(false); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(items.length, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Enter' && open) { e.preventDefault(); if (active < items.length) pick(items[active]); else { setManual(true); setOpen(false); } }
    else if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div ref={wrap} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-mute" aria-hidden />
        <input
          ref={input} id={id} role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={open ? `${listId}-${active}` : undefined} aria-invalid={invalid || undefined}
          className={clsx('field pl-10 pr-16', known && !open && 'font-medium')} autoComplete="off"
          value={open ? q : known ? `${known.sigle ? `${known.sigle} — ` : ''}${known.nom}` : q}
          placeholder={type === 'Etatique' ? 'Rechercher : FSJES Agdal, ENSA, EST Salé…' : 'Rechercher : UIR, UIC, HEM, ESCA…'}
          onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }} onKeyDown={onKey}
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
          {value && (
            <button type="button" aria-label="Effacer l’établissement" onClick={() => { onChange(''); setQ(''); input.current?.focus(); }}
              className="grid size-7 place-items-center rounded-full text-mute hover:bg-paper-2 hover:text-ink-900"><X className="size-4" /></button>
          )}
          <ChevronDown className={clsx('size-4 text-mute transition-transform', open && 'rotate-180')} aria-hidden />
        </div>
      </div>
      {known && !open && known.universite && <p className="mt-1.5 text-[0.82rem] text-mute">{known.universite} · {known.ville}</p>}

      {open && (
        <ul id={listId} role="listbox" aria-label="Établissements"
          className="absolute z-30 mt-2 max-h-80 w-full overflow-auto rounded-2xl bg-white p-1.5 shadow-[0_18px_50px_-12px_rgba(16,24,64,.28)] ring-1 ring-line">
          {items.length === 0 && <li className="px-3 py-3 text-sm text-mute">Aucun établissement ne correspond à « {q} ».</li>}
          {items.map((e, i) => {
            const sel = known === e;
            return (
              <li key={`${e.nom}-${e.sigle}`} id={`${listId}-${i}`} role="option" aria-selected={sel}
                onMouseDown={(ev) => ev.preventDefault()} onClick={() => pick(e)} onMouseEnter={() => setActive(i)}
                className={clsx('flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5', i === active && 'bg-royal-50')}>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-snug text-ink-900">{e.nom}</span>
                  <span className="mt-0.5 block truncate text-[0.8rem] text-mute">{[e.sigle, e.universite, e.ville].filter(Boolean).join(' · ')}</span>
                </span>
                {sel && <Check className="mt-0.5 size-4 shrink-0 text-royal-600" aria-hidden />}
              </li>
            );
          })}
          {items.length === MAX && <li className="px-3 py-2 text-[0.8rem] text-mute">Affinez la recherche pour voir plus de résultats.</li>}
          <li id={`${listId}-${items.length}`} role="option" aria-selected={false}
            onMouseDown={(ev) => ev.preventDefault()} onClick={() => { setManual(true); setOpen(false); onChange(''); }} onMouseEnter={() => setActive(items.length)}
            className={clsx('mt-1 flex cursor-pointer items-center gap-2 rounded-xl border-t border-line px-3 py-2.5 text-sm font-medium text-royal-700', active === items.length && 'bg-royal-50')}>
            <PencilLine className="size-4" aria-hidden /> Mon établissement n’est pas dans la liste
          </li>
        </ul>
      )}
    </div>
  );
}
