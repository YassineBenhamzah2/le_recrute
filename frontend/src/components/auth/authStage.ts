'use client';
import { useSyncExternalStore } from 'react';

/**
 * Le lien entre le formulaire (à droite) et la scène (à gauche).
 * Les pages d'auth y écrivent ce que fait la personne ; la scène y réagit.
 * Un petit store hors React : la scène peut le lire dans sa boucle d'animation sans re-rendu.
 */
export type AuthStage = {
  focus: string | null;   // id du champ actif
  pulse: number;          // +1 à chaque frappe
  busy: boolean;          // envoi en cours
  ok: boolean;            // connexion / création réussie
  err: number;            // +1 à chaque échec
  values: Record<string, string>;
};

const initial: AuthStage = { focus: null, pulse: 0, busy: false, ok: false, err: 0, values: {} };
let state: AuthStage = initial;
const subs = new Set<() => void>();

export const stage = {
  get: () => state,
  set(patch: Partial<AuthStage> | ((s: AuthStage) => Partial<AuthStage>)) {
    const p = typeof patch === 'function' ? patch(state) : patch;
    state = { ...state, ...p };
    subs.forEach((f) => f());
  },
  reset() { state = initial; subs.forEach((f) => f()); },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};

export function useStage<T>(pick: (s: AuthStage) => T): T {
  return useSyncExternalStore(stage.subscribe, () => pick(state), () => pick(initial));
}

/** Props à poser sur le <form> : suivent le champ actif et les frappes. */
export const stageFormProps = {
  onFocusCapture: (e: React.FocusEvent<HTMLFormElement>) => {
    const id = (e.target as HTMLElement).id;
    if (id) stage.set({ focus: id });
  },
  onBlurCapture: () => stage.set({ focus: null }),
  onInputCapture: () => stage.set((s) => ({ pulse: s.pulse + 1 })),
};
