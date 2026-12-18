import { useId } from 'react';

/**
 * Trame de zellige : étoiles à huit branches (khatam) reliées par une grille,
 * tracées au fil de lumière. Une couche très discrète partout, une couche vive
 * révélée par la lumière qui suit le pointeur (--mx / --my posés par le parent).
 */
const R = 26;
const star = Array.from({ length: 16 }, (_, k) => {
  const a = (k * Math.PI) / 8 - Math.PI / 2;
  const r = k % 2 ? R * 0.765 : R;
  return `${(40 + r * Math.cos(a)).toFixed(2)},${(40 + r * Math.sin(a)).toFixed(2)}`;
}).join(' ');

function Tile({ id }: { id: string }) {
  return (
    <pattern id={id} width="80" height="80" patternUnits="userSpaceOnUse">
      <polygon points={star} fill="none" stroke="currentColor" strokeWidth=".9" />
      <rect x="31" y="31" width="18" height="18" transform="rotate(45 40 40)" fill="none" stroke="currentColor" strokeWidth=".7" />
      <path d="M40 0v14M40 66v14M0 40h14M66 40h14" stroke="currentColor" strokeWidth=".7" />
      <path d="M0 0l12 12M80 0L68 12M0 80l12-12M80 80L68 68" stroke="currentColor" strokeWidth=".6" />
    </pattern>
  );
}

export function Zellige({ className = '' }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const a = `zl-a${uid}`, b = `zl-b${uid}`;
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 ${className}`}>
      <svg className="zellige-drift absolute -inset-20 h-[calc(100%+10rem)] w-[calc(100%+10rem)] text-royal-300 opacity-[0.07]">
        <defs><Tile id={a} /></defs>
        <rect width="100%" height="100%" fill={`url(#${a})`} />
      </svg>
      <div className="zellige-lit absolute inset-0 overflow-hidden">
        <svg className="zellige-drift absolute -inset-20 h-[calc(100%+10rem)] w-[calc(100%+10rem)] text-royal-200">
          <defs><Tile id={b} /></defs>
          <rect width="100%" height="100%" fill={`url(#${b})`} />
        </svg>
      </div>
    </div>
  );
}
