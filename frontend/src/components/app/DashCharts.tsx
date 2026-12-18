'use client';
import { useId, useState } from 'react';
import { clsx } from 'clsx';

/**
 * Graphiques du tableau de bord (zone de nuit) : SVG pur, sans dépendance.
 * Chaque graphique porte une table invisible pour les lecteurs d'écran.
 */
export type Pt = { k: string; v: number; hint?: string };

/** Courbe monotone (Fritsch–Carlson) : lisse sans dépasser les valeurs réelles. */
function smooth(p: [number, number][]) {
  const n = p.length;
  if (n < 2) return n ? `M${p[0][0]} ${p[0][1]}` : '';
  const m = p.slice(0, -1).map((a, i) => (p[i + 1][1] - a[1]) / (p[i + 1][0] - a[0]));
  const t = p.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (p[i + 1][0] - p[i][0]) / 3;
    d += ` C${(p[i][0] + dx).toFixed(1)} ${(p[i][1] + t[i] * dx).toFixed(1)} ${(p[i + 1][0] - dx).toFixed(1)} ${(p[i + 1][1] - t[i + 1] * dx).toFixed(1)} ${p[i + 1][0].toFixed(1)} ${p[i + 1][1].toFixed(1)}`;
  }
  return d;
}

const niceMax = (v: number) => {
  if (v <= 4) return 4;
  const e = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / (e / 2)) * (e / 2);
};

function SrTable({ label, data, unit = '' }: { label: string; data: Pt[]; unit?: string }) {
  return (
    <table className="sr-only">
      <caption>{label}</caption>
      <tbody>{data.map((d) => <tr key={d.k}><th scope="row">{d.hint || d.k}</th><td>{d.v}{unit}</td></tr>)}</tbody>
    </table>
  );
}

/* ───────── Courbe en aire, survol avec bulle ───────── */
export function AreaChart({ data, label, unit = '', height = 260, axis = true, peak = true, replay }: {
  data: Pt[]; label: string; unit?: string; height?: number; axis?: boolean; peak?: boolean; replay?: string;
}) {
  const gid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [hover, setHover] = useState<number | null>(null);
  const W = 1000, H = 300, n = data.length;
  const max = niceMax(Math.max(0, ...data.map((d) => d.v)));
  const pts: [number, number][] = data.map((d, i) => [n > 1 ? (i / (n - 1)) * W : W / 2, H - (d.v / max) * H * 0.86 - 4]);
  const line = smooth(pts);
  const area = line && `${line} L${W} ${H} L0 ${H} Z`;
  const top = data.reduce((b, d, i) => (d.v > data[b].v ? i : b), 0);
  const ticks = axis ? [0, max / 2, max] : [];
  const step = Math.max(1, Math.ceil(n / 7));
  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1)))));
  };
  const h = hover ?? null;

  return (
    <figure className="flex h-full flex-col">
      <div className={clsx('relative flex-1', axis && 'ml-8')} style={{ minHeight: height }}>
        {ticks.map((t) => (
          <div key={t} aria-hidden className="absolute inset-x-0 border-t border-dashed border-white/10" style={{ bottom: `${(t / max) * 86 + 1.3}%` }}>
            <span className="absolute -left-8 w-6 -translate-y-1/2 text-right text-[0.68rem] text-mist/70 tnum">{Number.isInteger(t) ? t : t.toFixed(1)}</span>
          </div>
        ))}
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <defs>
            <linearGradient id={`a${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#9cabff" stopOpacity=".55" />
              <stop offset="1" stopColor="#3d5bf5" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`l${gid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#9cabff" />
              <stop offset="1" stopColor="#ffffff" />
            </linearGradient>
            <clipPath id={`c${gid}`}><rect key={replay} className="dash-reveal" width={W} height={H + 20} y="-10" /></clipPath>
          </defs>
          <g clipPath={`url(#c${gid})`}>
            <path d={area} fill={`url(#a${gid})`} />
            <path d={line} fill="none" stroke={`url(#l${gid})`} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" className="dash-glow" />
          </g>
          {h !== null && <line x1={pts[h][0]} x2={pts[h][0]} y1={pts[h][1]} y2={H} stroke="#fff" strokeOpacity=".35" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
        </svg>

        {/* le pic, marqué comme sur un relevé */}
        {peak && data[top]?.v > 0 && h === null && (
          <span aria-hidden className="dash-pop absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[0.6rem] font-bold text-ink-900 shadow-[0_0_0_4px_rgba(156,171,255,.25)]" style={{ left: `${(pts[top][0] / W) * 100}%`, top: `${(pts[top][1] / H) * 100}%` }}>↑</span>
        )}
        {h !== null && (
          <>
            <span aria-hidden className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-royal-500 shadow-[0_0_14px_#9cabff]" style={{ left: `${(pts[h][0] / W) * 100}%`, top: `${(pts[h][1] / H) * 100}%` }} />
            <div
              className="pointer-events-none absolute z-10 whitespace-nowrap rounded-xl bg-white/12 px-3 py-2 text-xs text-white ring-1 ring-white/20 backdrop-blur-md"
              style={{ left: `${(pts[h][0] / W) * 100}%`, top: `${(pts[h][1] / H) * 100}%`, transform: `translate(${h > n * 0.7 ? '-100%' : h < n * 0.15 ? '0' : '-50%'}, calc(-100% - 14px))` }}
            >
              <span className="block text-mist">{data[h].hint || data[h].k}</span>
              <span className="font-display text-lg font-semibold tnum">{data[h].v}{unit}</span>
            </div>
          </>
        )}
        <div className="absolute inset-0 cursor-crosshair" onPointerMove={pick} onPointerLeave={() => setHover(null)} />
      </div>
      <div aria-hidden className={clsx('mt-3 flex justify-between text-[0.68rem] text-mist/70 tnum', axis && 'ml-8')}>
        {data.map((d, i) => (
          <span key={d.k} className={clsx('w-0 whitespace-nowrap text-center', i === h && 'font-semibold text-white')} style={{ display: i % step === 0 || i === n - 1 || i === h ? 'flex' : 'none', justifyContent: 'center' }}>{d.k}</span>
        ))}
      </div>
      <SrTable label={label} data={data} unit={unit} />
    </figure>
  );
}

/* ───────── Jauge demi-cercle ───────── */
export function Gauge({ value, label, caption }: { value: number | null; label: string; caption?: string }) {
  const r = 80, C = Math.PI * r;
  const v = value === null ? 0 : Math.max(0, Math.min(1, value));
  const a = Math.PI * (1 - v);
  const kx = 100 + r * Math.cos(a), ky = 100 - r * Math.sin(a);
  return (
    <figure className="relative mx-auto w-full max-w-[15rem]" role="img" aria-label={`${label} : ${value === null ? 'non disponible' : `${Math.round(v * 100)} %`}`}>
      <svg viewBox="0 0 200 116" className="w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id="gauge-g" x1="0" x2="1"><stop offset="0" stopColor="#3d5bf5" /><stop offset="1" stopColor="#fff" /></linearGradient>
        </defs>
        {Array.from({ length: 31 }, (_, i) => {
          const t = Math.PI * (1 - i / 30);
          return <line key={i} x1={100 + 96 * Math.cos(t)} y1={100 - 96 * Math.sin(t)} x2={100 + (i % 5 ? 100 : 104) * Math.cos(t)} y2={100 - (i % 5 ? 100 : 104) * Math.sin(t)} stroke="#fff" strokeOpacity={i / 30 <= v ? 0.55 : 0.12} strokeWidth="1" />;
        })}
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="#fff" strokeOpacity=".1" strokeWidth="12" strokeLinecap="round" />
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="url(#gauge-g)" strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - v)} className="dash-gauge" style={{ '--c': C } as React.CSSProperties} />
        {value !== null && <circle cx={kx} cy={ky} r="7" fill="#fff" className="dash-pop" style={{ filter: 'drop-shadow(0 0 8px #9cabff)' }} />}
      </svg>
      <figcaption className="absolute inset-x-0 bottom-0 text-center">
        <span className="block font-display text-[2.6rem] font-semibold leading-none tnum">{value === null ? '—' : `${Math.round(v * 100)}%`}</span>
        {caption && <span className="mt-1 block text-[0.7rem] text-mist">{caption}</span>}
      </figcaption>
      <div aria-hidden className="mt-1 flex justify-between px-1 text-[0.68rem] text-mist/70"><span>0%</span><span>100%</span></div>
    </figure>
  );
}

/* ───────── Barres capsules ───────── */
export function Capsules({ data, label, unit = '', active }: { data: Pt[]; label: string; unit?: string; active?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.v));
  const on = hover ?? active ?? data.length - 1;
  return (
    <figure className="flex h-full flex-col">
      <div className="relative flex flex-1 items-end gap-3" role="img" aria-label={label} style={{ minHeight: 110 }}>
        <div aria-hidden className="absolute inset-x-0 border-t border-dashed border-white/15" style={{ bottom: `${(data[on]?.v / max) * 88 + 6}%` }} />
        {data.map((d, i) => (
          <button
            key={d.k} type="button" aria-label={`${d.hint || d.k} : ${d.v}${unit}`}
            onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
            className="group relative flex h-full flex-1 items-end outline-none"
          >
            <span
              className={clsx('dash-bar relative block w-full rounded-full transition-[background,box-shadow] duration-300', i === on ? 'bg-gradient-to-b from-white to-royal-200 shadow-[0_0_24px_-4px_#9cabff]' : 'bg-gradient-to-b from-white/30 to-white/[.04]')}
              style={{ height: `${Math.max(6, (d.v / max) * 88 + 6)}%`, animationDelay: `${i * 70}ms` }}
            >
              {i === on && <span className="absolute left-1/2 top-1.5 size-2.5 -translate-x-1/2 rounded-full border-2 border-royal-500 bg-white" />}
            </span>
            {i === on && <span className="absolute -top-1 left-1/2 -translate-x-1/2 -translate-y-full rounded-md bg-white px-1.5 py-0.5 text-[0.68rem] font-semibold text-ink-900 tnum">{d.v}</span>}
          </button>
        ))}
      </div>
      <div aria-hidden className="mt-2 flex gap-3 text-center text-[0.68rem] text-mist/70">
        {data.map((d, i) => <span key={d.k} className={clsx('flex-1 truncate', i === on && 'font-semibold text-white')}>{d.k}</span>)}
      </div>
    </figure>
  );
}

/* ───────── Anneau de répartition ───────── */
export function Donut({ data, label, total }: { data: { k: string; v: number; c: string }[]; label: string; total?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const sum = data.reduce((s, d) => s + d.v, 0);
  const r = 52, C = 2 * Math.PI * r, gap = sum ? 3 : 0;
  let acc = 0;
  const h = hover !== null ? data[hover] : null;
  return (
    <figure className="@container h-full">
      <div className="flex h-full flex-col-reverse items-center gap-4 @[19rem]:flex-row @[19rem]:gap-5">
      <ul className="grid w-full min-w-0 grid-cols-1 gap-y-1.5 text-xs @[19rem]:flex-1 @[19rem]:grid-cols-1 @[19rem]:gap-y-2.5">
        {data.map((d, i) => (
          <li key={d.k}>
            <button type="button" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
              className={clsx('flex w-full items-center gap-2 text-left transition-opacity', hover !== null && hover !== i && 'opacity-40')}>
              <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: d.c }} aria-hidden />
              <span className="min-w-0 flex-1 truncate text-mist">{d.k}</span>
              <span className="font-semibold text-white tnum">{d.v}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="relative size-[7.5rem] shrink-0 @[19rem]:size-[8.5rem]" role="img" aria-label={`${label} : ${data.map((d) => `${d.k} ${d.v}`).join(', ')}`}>
        <svg viewBox="0 0 140 140" className="size-full -rotate-90" aria-hidden>
          <circle cx="70" cy="70" r={r} fill="none" stroke="#fff" strokeOpacity=".06" strokeWidth="22" />
          {sum > 0 && data.map((d, i) => {
            const len = (d.v / sum) * C;
            const seg = (
              <circle key={d.k} cx="70" cy="70" r={r} fill="none" stroke={d.c} strokeWidth={hover === i ? 28 : 22}
                strokeDasharray={`${Math.max(0, len - gap)} ${C}`} strokeDashoffset={-acc}
                className="dash-seg transition-[stroke-width,opacity] duration-300" style={{ opacity: hover === null || hover === i ? 1 : 0.35, animationDelay: `${i * 120}ms` }} />
            );
            acc += len;
            return seg;
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <span>
            <span className="block font-display text-2xl font-semibold leading-none tnum">{h ? h.v : (total ?? sum)}</span>
            <span className="mt-1 block max-w-[5.5rem] truncate text-[0.62rem] text-mist">{h ? h.k : 'dossiers'}</span>
          </span>
        </div>
      </div>
      </div>
    </figure>
  );
}

/* ───────── Micro-courbe des 7 derniers jours ───────── */
export function Spark({ values, label }: { values: number[]; label: string }) {
  const W = 96, H = 30, max = Math.max(1, ...values);
  const pts: [number, number][] = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * (W - 4) + 2, H - 3 - (v / max) * (H - 8)]);
  const up = values[values.length - 1] >= values[0];
  const col = values.every((v) => v === 0) ? '#a9b4e0' : up ? '#5ee0a6' : '#ff7a85';
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[30px] w-24 overflow-visible" role="img" aria-label={label}>
      <path d={smooth(pts)} fill="none" stroke={col} strokeWidth="1.6" strokeLinecap="round" className="dash-spark" pathLength={1} />
      <circle cx={last[0]} cy={last[1]} r="2.6" fill={col} style={{ filter: `drop-shadow(0 0 4px ${col})` }} />
    </svg>
  );
}

/* ───────── Onglets pour zone de nuit ───────── */
export function NightTabs<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-full bg-white/[.06] p-1 ring-1 ring-white/10">
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={clsx('rounded-full px-3 py-1 text-xs font-medium transition-colors duration-200', value === o.value ? 'bg-white text-ink-900 shadow-[0_2px_12px_-2px_rgba(156,171,255,.6)]' : 'text-mist hover:text-white')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
