import type { Entreprise, Offre } from './types';

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export function fmtDate(d?: string | Date | null, withTime = false) {
  if (!d) return '—';
  const x = new Date(d);
  if (isNaN(x.getTime())) return String(d);
  const s = `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
  return withTime ? `${s} · ${String(x.getHours()).padStart(2, '0')}h${String(x.getMinutes()).padStart(2, '0')}` : s;
}
export const fmtNum = (n: number) => new Intl.NumberFormat('fr-FR').format(n);

export interface Remaining { ms: number; d: number; h: number; m: number; s: number; closed: boolean }
export function remaining(target?: string | null, now = Date.now()): Remaining | null {
  if (!target) return null;
  const ms = new Date(target).getTime() - now;
  if (isNaN(ms)) return null;
  const c = Math.max(0, ms);
  return { ms, closed: ms <= 0, d: Math.floor(c / 86400000), h: Math.floor((c / 3600000) % 24), m: Math.floor((c / 60000) % 60), s: Math.floor((c / 1000) % 60) };
}
export const pad = (n: number) => String(n).padStart(2, '0');

export function isOpen(o: Offre, now = Date.now()) {
  if (o.statut === 'Clôturé') return false;
  if (o.dateLimite && new Date(o.dateLimite).getTime() < now) return false;
  return true;
}
export function urgency(o: Offre, now = Date.now()): 'closed' | 'hot' | 'soon' | 'open' {
  if (!isOpen(o, now)) return 'closed';
  const r = remaining(o.dateLimite, now);
  if (!r) return 'open';
  if (r.ms < 3 * 86400000) return 'hot';
  if (r.ms < 10 * 86400000) return 'soon';
  return 'open';
}
export function entNom(e: unknown, fallback = ''): string {
  return e && typeof e === 'object' ? (e as Entreprise).nom : fallback;
}
export function initials(s?: string) {
  return (s || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
}
