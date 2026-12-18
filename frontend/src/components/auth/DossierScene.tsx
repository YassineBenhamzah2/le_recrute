'use client';
import { useStage } from './authStage';

/**
 * « Un soir, un dossier. »
 * La fiche candidat se remplit pendant que la personne tape : nom, CIN (masquée),
 * email, dates, accès. Un anneau compte les champs ; le tampon tombe quand tout est prêt.
 * La même fiche resservira à chaque concours : les fiches fantômes derrière le disent.
 */
const fmt = (d?: string) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.split('-').reverse().join(' / ') : '');
const maskCin = (c: string) => {
  const v = c.trim().toUpperCase();
  if (v.length <= 4) return v;
  return v.slice(0, 2) + '•'.repeat(v.length - 4) + v.slice(-2);
};
const ref = (c: string) => {
  let h = 7;
  for (const ch of c.toUpperCase()) h = (h * 31 + ch.charCodeAt(0)) % 99991;
  return `N° ${new Date().getFullYear()}-${String(h).padStart(5, '0')}`;
};

export function DossierScene() {
  const v = useStage((s) => s.values);
  const focus = useStage((s) => s.focus);
  const busy = useStage((s) => s.busy);
  const ok = useStage((s) => s.ok);

  const prenom = (v.prenom ?? '').trim();
  const nom = (v.nom ?? '').trim();
  const cin = (v.cni ?? '').trim();
  const email = (v.email ?? '').trim();
  const mdpLen = Number(v.mdpLen ?? 0);
  const checks = {
    prenom: !!prenom,
    nom: !!nom,
    cni: /^[A-Za-z]{1,2}\d{3,7}$/.test(cin),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
    dn: !!v.dateNaissance,
    bac: !!v.dateObtentionBac,
    mdp: mdpLen >= 8,
    mdp2: v.match === '1' && mdpLen >= 8,
  };
  const done = Object.values(checks).filter(Boolean).length;
  const all = done === 8;
  const initials = ((prenom[0] ?? '') + (nom[0] ?? '')).toUpperCase();
  const C = 2 * Math.PI * 30;

  const rows: { id: string[]; k: string; val: string; ok: boolean; ph: string }[] = [
    { id: ['cni'], k: 'CIN', val: maskCin(cin), ok: checks.cni, ph: 'AB••••56' },
    { id: ['email'], k: 'Email', val: email, ok: checks.email, ph: 'vous@exemple.ma' },
    { id: ['dn'], k: 'Né(e) le', val: fmt(v.dateNaissance), ok: checks.dn, ph: 'jj / mm / aaaa' },
    { id: ['bac'], k: 'Bac', val: fmt(v.dateObtentionBac), ok: checks.bac, ph: 'jj / mm / aaaa' },
  ];

  return (
    <div className="absolute inset-x-0 top-[8%] bottom-[30%] flex items-center justify-center [perspective:1400px]">
      <div aria-hidden className="porte-halo absolute aspect-square w-[min(70%,30rem)] rounded-full" style={{ '--glow': all ? 1 : 0.35 + done * 0.06 } as React.CSSProperties} />

      <div className={`dossier-stack relative w-[min(82%,25rem)] ${busy || ok ? 'is-sent' : ''}`}>
        {/* les fiches des concours suivants : la même, reprise */}
        <div aria-hidden className="dossier-ghost absolute inset-0 rounded-[26px]" style={{ '--i': 2 } as React.CSSProperties} />
        <div aria-hidden className="dossier-ghost absolute inset-0 rounded-[26px]" style={{ '--i': 1 } as React.CSSProperties} />

        <div className="dossier-card relative overflow-hidden rounded-[26px] p-7" role="img" aria-label={`Aperçu de votre dossier : ${done} champs sur 8 remplis`}>
          <div aria-hidden className="dossier-sheen absolute inset-0" />

          <div className="relative flex items-center justify-between font-mono text-[0.66rem] uppercase tracking-[0.22em] text-mist">
            <span>Dossier candidat</span>
            <span className="tnum">{cin ? ref(cin) : 'N° —'}</span>
          </div>

          <div className="relative mt-6 flex items-center gap-5">
            <div className="relative grid size-[72px] shrink-0 place-items-center">
              <svg viewBox="0 0 72 72" className="absolute inset-0 -rotate-90" aria-hidden>
                <circle cx="36" cy="36" r="30" fill="none" stroke="#fff" strokeOpacity=".1" strokeWidth="3" />
                <circle
                  cx="36" cy="36" r="30" fill="none" stroke={all ? '#ffffff' : '#9cabff'} strokeWidth="3" strokeLinecap="round"
                  strokeDasharray={C} strokeDashoffset={C * (1 - done / 8)}
                  style={{ transition: 'stroke-dashoffset .7s var(--ease-out), stroke .4s' }}
                />
              </svg>
              <span key={initials} className="dossier-pop font-display text-2xl font-semibold text-white">
                {initials || <span className="text-white/30">?</span>}
              </span>
            </div>
            <div className="min-w-0">
              <p className={`dossier-name truncate font-display text-[1.7rem] font-semibold leading-tight ${focus === 'prenom' || focus === 'nom' ? 'is-focus' : ''}`}>
                {prenom || nom ? (
                  <>{prenom} <span className="uppercase">{nom}</span></>
                ) : (
                  <span className="font-serif text-[1.8rem] font-normal italic text-white/35">Votre nom ici</span>
                )}
              </p>
              <p className="tnum mt-1 text-sm text-mist">{done} / 8 · {all ? 'prêt à déposer' : 'en cours'}</p>
            </div>
          </div>

          <dl className="relative mt-7 divide-y divide-white/[0.07] border-y border-white/[0.07]">
            {rows.map((r) => (
              <div key={r.k} className={`dossier-row flex items-center gap-3 py-3 ${r.id.includes(focus ?? '') ? 'is-focus' : ''}`}>
                <dt className="w-20 shrink-0 font-mono text-[0.66rem] uppercase tracking-[0.18em] text-mist">{r.k}</dt>
                <dd className="min-w-0 flex-1 truncate text-[0.95rem] text-white">
                  {r.val ? <span className="dossier-pop inline-block">{r.val}</span> : <span className="text-white/25">{r.ph}</span>}
                </dd>
                <span aria-hidden className={`dossier-dot ${r.ok ? 'is-on' : ''}`} />
              </div>
            ))}
          </dl>

          <div className={`dossier-row relative mt-4 flex items-center gap-3 ${focus === 'mdp' || focus === 'mdp2' ? 'is-focus' : ''}`}>
            <span className="w-20 shrink-0 font-mono text-[0.66rem] uppercase tracking-[0.18em] text-mist">Accès</span>
            <span className="flex flex-1 gap-1.5" aria-hidden>
              {Array.from({ length: 8 }, (_, i) => (
                <span key={i} className={`dossier-seg ${i < mdpLen ? 'is-on' : ''} ${checks.mdp2 ? 'is-match' : ''}`} />
              ))}
            </span>
            <span aria-hidden className={`dossier-dot ${checks.mdp2 ? 'is-on' : ''}`} />
          </div>

        </div>
        {all && (
          <svg viewBox="0 0 120 120" className="dossier-stamp absolute -right-14 -bottom-16 z-10 size-32 drop-shadow-[0_8px_24px_rgba(3,6,26,.8)]" aria-hidden>
            <defs><path id="st-c" d="M60 60m-42 0a42 42 0 1 1 84 0a42 42 0 1 1-84 0" /></defs>
            <circle cx="60" cy="60" r="52" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.5" />
            <circle cx="60" cy="60" r="33" fill="none" stroke="#fff" strokeOpacity=".5" />
            <text fill="#fff" fontSize="10.5" letterSpacing="3.2" fontFamily="var(--font-mono)">
              <textPath href="#st-c">PRÊT · À DÉPOSER · PRÊT · À DÉPOSER ·</textPath>
            </text>
            <path d="M47 60l9 9 17-19" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
    </div>
  );
}
