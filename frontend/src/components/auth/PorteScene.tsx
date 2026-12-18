'use client';
import { useEffect, useRef } from 'react';
import { stage, useStage, type AuthStage } from './authStage';

/**
 * « Une porte, la même pour tous. »
 * Un arc outrepassé sous son alfiz, entrouvert : un filet de lumière passe entre les battants.
 * Trois flux (candidats, institutions, commission) convergent vers le même seuil.
 * La porte écoute le formulaire : elle s'éclaire au focus, ses perles s'allument au fil
 * du mot de passe, elle tremble à l'erreur et s'ouvre à l'envoi.
 */
const CX = 200, CY = 236, BASE = 548, K = (25 * Math.PI) / 180;
const pt = (r: number, a: number) => [CX + r * Math.cos(a), CY + r * Math.sin(a)] as const;
function arch(r: number, closed = false) {
  const [lx, ly] = pt(r, Math.PI - K);
  const [rx, ry] = pt(r, K);
  return `M${lx.toFixed(1)} ${BASE} V${ly.toFixed(1)} A${r} ${r} 0 1 1 ${rx.toFixed(1)} ${ry.toFixed(1)} V${BASE}${closed ? 'Z' : ''}`;
}
const R_OUT = 152, R_MID = 135, R_IN = 118;
const BEADS = Array.from({ length: 15 }, (_, i) => {
  const a = Math.PI - K + ((Math.PI + 2 * K) * (i + 0.5)) / 15;
  const [x, y] = pt(R_MID, a);
  return [Math.round(x * 100) / 100, Math.round(y * 100) / 100] as const;
});
const L_EDGE = CX - R_IN, R_EDGE = CX + R_IN;

export const glowOf = (s: Pick<AuthStage, 'focus' | 'busy' | 'ok'>) =>
  s.ok || s.busy ? 1 : s.focus === 'mdp' ? 0.85 : s.focus ? 0.62 : 0.34;

const SOURCES = [
  { label: 'Candidats', x: 0, y: 0.66, c: [156, 171, 255] },
  { label: 'Institutions', x: 1, y: 0.42, c: [255, 255, 255] },
  { label: 'Commission', x: 0.82, y: 0, c: [195, 205, 255] },
] as const;

export function PorteScene() {
  const focus = useStage((s) => s.focus);
  const busy = useStage((s) => s.busy);
  const ok = useStage((s) => s.ok);
  const err = useStage((s) => s.err);
  const pulse = useStage((s) => s.pulse);
  const len = useStage((s) => Number(s.values.len ?? 0));
  const glow = glowOf({ focus, busy, ok });
  // écartement des battants : entrouvert au repos, ouvert à l'envoi
  const leaf = ok || busy ? 0.1 : 1 - glow * 0.16;

  const rootRef = useRef<HTMLDivElement>(null);
  const doorRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // l'erreur : la porte se referme d'un coup sec
  useEffect(() => {
    if (!err || !doorRef.current) return;
    doorRef.current.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }],
      { duration: 420, easing: 'cubic-bezier(.36,.07,.19,.97)' },
    );
  }, [err]);

  // les flux de lumière
  useEffect(() => {
    const cv = canvasRef.current, root = rootRef.current, door = doorRef.current;
    if (!cv || !root || !door) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, tx = 0, ty = 0, raf = 0;
    const measure = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = root.getBoundingClientRect();
      w = r.width; h = r.height;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const d = door.getBoundingClientRect();
      tx = d.left - r.left + d.width * 0.5;
      ty = d.top - r.top + d.height * (470 / 580);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);

    type P = { s: number; t: number; v: number; bend: number; size: number };
    const ps: P[] = [];
    const spawn = (s: number, t = 0): P => ({ s, t, v: 0.0022 + Math.random() * 0.0028, bend: (Math.random() - 0.5) * 0.9, size: 0.6 + Math.random() * 1.4 });
    for (let i = 0; i < 90; i++) ps.push(spawn(i % 3, Math.random()));

    let speed = 1;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!w || document.hidden) return;
      const st = stage.get();
      const g = glowOf(st);
      speed += ((0.55 + g * 1.6) - speed) * 0.05;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of ps) {
        const src = SOURCES[p.s];
        const sx = src.x * w, sy = src.y * h;
        // contrôle de la courbe : un coude qui varie par particule
        const mx = (sx + tx) / 2 + (ty - sy) * p.bend * 0.5;
        const my = (sy + ty) / 2 + (sx - tx) * p.bend * 0.5;
        p.t += p.v * speed;
        if (p.t >= 1) Object.assign(p, spawn(p.s));
        const t = p.t, u = 1 - t;
        const x = u * u * sx + 2 * u * t * mx + t * t * tx;
        const y = u * u * sy + 2 * u * t * my + t * t * ty;
        const t2 = Math.max(0, t - 0.03), u2 = 1 - t2;
        const x2 = u2 * u2 * sx + 2 * u2 * t2 * mx + t2 * t2 * tx;
        const y2 = u2 * u2 * sy + 2 * u2 * t2 * my + t2 * t2 * ty;
        const a = Math.sin(Math.PI * Math.min(1, t * 1.08)) * (0.25 + g * 0.6);
        const [r, gg, b] = src.c;
        ctx.strokeStyle = `rgba(${r},${gg},${b},${a.toFixed(3)})`;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x, y); ctx.stroke();
      }
    };
    if (!reduce) raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  return (
    <div ref={rootRef} className="porte absolute inset-0" style={{ '--glow': glow } as React.CSSProperties}>
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />

      {SOURCES.map((s) => (
        <span
          key={s.label}
          aria-hidden
          className="porte-label absolute font-mono text-[0.68rem] uppercase tracking-[0.2em] text-mist"
          style={{
            left: s.x === 1 ? undefined : `${s.x * 100}%`, right: s.x === 1 ? 0 : undefined, top: `${s.y * 100}%`,
            transform: s.y === 0 ? 'translate(-50%, 4.5rem)' : s.x === 0 ? 'translate(3rem,-50%)' : 'translate(-3rem,-50%)',
          }}
        >
          {s.label}
        </span>
      ))}

      <div className="absolute inset-x-0 top-[9%] bottom-[30%] flex items-center justify-center">
        <div aria-hidden className="porte-halo absolute aspect-square w-[min(70%,30rem)] rounded-full" />
        <div ref={doorRef} className="relative aspect-[400/580] h-full max-h-[34rem] max-w-[80%]">
          <svg viewBox="0 0 400 580" className="h-full w-full overflow-visible" aria-hidden>
            <defs>
              <linearGradient id="pt-light" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stopColor="#fff" />
                <stop offset=".45" stopColor="#c3cdff" />
                <stop offset="1" stopColor="#3d5bf5" />
              </linearGradient>
              <linearGradient id="pt-leaf" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#060b24" />
                <stop offset="1" stopColor="#141e4a" />
              </linearGradient>
              <radialGradient id="pt-floor" cx=".5" cy=".5" r=".5">
                <stop offset="0" stopColor="#dfe5ff" stopOpacity=".9" />
                <stop offset="1" stopColor="#3d5bf5" stopOpacity="0" />
              </radialGradient>
              <clipPath id="pt-open"><path d={arch(R_IN, true)} /></clipPath>
            </defs>

            {/* la lumière derrière la porte, et ce qu'elle jette au sol */}
            <ellipse className="porte-floor" cx={CX} cy={BASE} rx="190" ry="26" fill="url(#pt-floor)" />
            <path d={arch(R_IN, true)} fill="url(#pt-light)" className="porte-light" />
            <g clipPath="url(#pt-open)" className="porte-rays">
              {[-60, -28, 0, 28, 60].map((o, i) => (
                <rect key={o} x={CX + o - 1} y="90" width="2" height="460" fill="#fff" style={{ animationDelay: `${i * 0.7}s` }} />
              ))}
            </g>

            {/* les deux battants */}
            <g clipPath="url(#pt-open)">
              {[0, 1].map((side) => (
                <g
                  key={side}
                  className="porte-leaf"
                  style={{ transformOrigin: `${side ? R_EDGE : L_EDGE}px 0px`, transform: `scaleX(${leaf})` }}
                >
                  <rect x={side ? CX : L_EDGE} y="80" width={R_IN} height="480" fill="url(#pt-leaf)" />
                  <rect x={side ? CX + 16 : L_EDGE + 16} y="140" width={R_IN - 32} height="170" rx="4" fill="none" stroke="#6f83fb" strokeOpacity=".22" />
                  <rect x={side ? CX + 16 : L_EDGE + 16} y="330" width={R_IN - 32} height="190" rx="4" fill="none" stroke="#6f83fb" strokeOpacity=".22" />
                  {[0, 1, 2, 3, 4, 5].map((k) => (
                    <circle key={k} cx={side ? CX + 30 + (k % 2) * (R_IN - 60) : L_EDGE + 30 + (k % 2) * (R_IN - 60)} cy={170 + Math.floor(k / 2) * 150} r="2.2" fill="#9cabff" fillOpacity=".35" />
                  ))}
                </g>
              ))}
            </g>

            {/* l'architecture : alfiz, arcs, perles */}
            <rect className="porte-draw" pathLength={1} x="30" y="56" width="340" height={BASE - 56} rx="2" fill="none" stroke="#9cabff" strokeOpacity=".28" />
            <path className="porte-draw" pathLength={1} d={arch(R_OUT)} fill="none" stroke="#c3cdff" strokeOpacity=".55" strokeWidth="1.2" style={{ animationDelay: '.2s' }} />
            <path className="porte-draw porte-arc" pathLength={1} d={arch(R_IN)} fill="none" stroke="#eef1ff" strokeWidth="2" style={{ animationDelay: '.45s' }} />
            {BEADS.map(([x, y], i) => (
              <circle
                key={i}
                cx={x} cy={y} r="3.2"
                className={`porte-bead ${i < len ? 'is-on' : ''}`}
                style={{ animationDelay: `${0.9 + i * 0.04}s` }}
              />
            ))}
            <line x1="12" y1={BASE} x2="388" y2={BASE} stroke="#c3cdff" strokeOpacity=".35" className="porte-draw" pathLength={1} />

            {/* une frappe = une onde qui part du seuil */}
            {pulse > 0 && <ellipse key={pulse} className="porte-ring" cx={CX} cy={BASE} rx="40" ry="8" fill="none" stroke="#c3cdff" />}
          </svg>
          {ok && <div aria-hidden className="porte-flash absolute inset-0" />}
        </div>
      </div>
    </div>
  );
}
