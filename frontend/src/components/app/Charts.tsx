'use client';
import { useState } from 'react';

/** Barres simple série : marques fines, extrémité arrondie 4px ancrée à la base, survol par barre, table accessible. */
export function Bars({ data, label, height = 180, unit = '' }: { data: { k: string; v: number; hint?: string }[]; label: string; height?: number; unit?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.v));
  const ticks = [...new Set([0, Math.round(max / 2), max])];
  return (
    <figure>
      <div className="relative" style={{ height }} role="img" aria-label={label}>
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 flex items-center gap-2" style={{ bottom: `${(t / max) * 100}%` }}>
            <span className="w-6 -translate-y-1/2 text-right text-[0.68rem] text-mute tnum">{t}</span>
            <span className="h-px flex-1 -translate-y-1/2 bg-line" />
          </div>
        ))}
        <div className="absolute inset-y-0 left-8 right-0 flex items-end gap-[2px]">
          {data.map((d, i) => (
            <div key={d.k} className="group relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <div className="w-full rounded-t-[4px] bg-royal-600 transition-[background-color] duration-150" style={{ height: `${(d.v / max) * 100}%`, minHeight: d.v ? 2 : 0, background: hover === null || hover === i ? undefined : 'var(--color-royal-200)' }} />
              {hover === i && (
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink-900 px-2.5 py-1.5 text-xs text-white shadow-lg">
                  <span className="text-mist">{d.hint || d.k}</span> · <span className="font-semibold tnum">{d.v}{unit}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="ml-8 mt-2 flex gap-[2px] text-[0.68rem] text-mute">
        {data.map((d, i) => <span key={d.k} className="flex-1 truncate text-center tnum">{i % Math.ceil(data.length / 7) === 0 ? d.k : ''}</span>)}
      </div>
      <div className="relative h-0 overflow-hidden"><table className="sr-only"><caption>{label}</caption><tbody>{data.map((d) => <tr key={d.k}><th>{d.hint || d.k}</th><td>{d.v}</td></tr>)}</tbody></table></div>
    </figure>
  );
}
