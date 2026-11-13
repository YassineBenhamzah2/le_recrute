import type { Candidature, User } from './types';

export const MOTIF_LABEL: Record<string, string> = {
  NENA: 'NENA — niveau académique non admis',
  NEA: 'NEA — condition d’âge non remplie',
  NED: 'NED — diplôme non conforme au concours',
  NEP: 'NEP — pièce(s) manquante(s)',
};
export const MANQUE_LABEL: Record<string, string> = {
  'NEP-CIN': 'Copie de la CIN',
  'NEP-AR': 'Attestation de réussite',
  'NEP-DIP': 'Copie du diplôme',
  'NEP-AE': 'Attestation d’expérience',
  'NEP-RN': 'Relevés de notes',
  'NEP-AT': 'Attestation de travail',
};

export type Phase = 'depose' | 'controle1' | 'controle2' | 'retenu' | 'non-retenu';
export function phaseOf(c: Candidature): Phase {
  if (c.conforme === 'NON CONFORME' || c.eligibilite === 'NON ELIGIBLE') return 'non-retenu';
  if (c.isControl2 && c.eligibilite === 'ELIGIBLE') return 'retenu';
  if (c.isControl1) return 'controle2';
  return 'controle1';
}
export const PHASE_LABEL: Record<Phase, string> = {
  depose: 'Déposé',
  controle1: 'En premier contrôle',
  controle2: 'En second contrôle',
  retenu: 'Éligible',
  'non-retenu': 'Non retenu',
};
export const PHASE_TONE: Record<Phase, 'royal' | 'signal' | 'ok' | 'bad' | 'neutral'> = {
  depose: 'neutral', controle1: 'royal', controle2: 'signal', retenu: 'ok', 'non-retenu': 'bad',
};

export function steps(c: Candidature) {
  const p = phaseOf(c);
  const refused = p === 'non-retenu';
  return [
    { k: 'depot', l: 'Dossier déposé', done: true, d: c.numeroDossier || '' },
    { k: 'score', l: 'Score calculé', done: true, d: 'Au barème du concours' },
    { k: 'c1', l: 'Premier contrôle', done: c.isControl1, d: c.isControl1 ? (c.conforme === 'NON CONFORME' ? 'Non conforme' : 'Conforme') : 'En attente', bad: c.conforme === 'NON CONFORME' },
    { k: 'c2', l: 'Second contrôle', done: c.isControl2, d: c.isControl2 ? (c.eligibilite === 'NON ELIGIBLE' ? 'Non éligible' : 'Éligible') : c.isControl1 ? 'En cours' : 'À venir', bad: c.eligibilite === 'NON ELIGIBLE' },
    { k: 'res', l: 'Résultat', done: p === 'retenu' || refused, d: p === 'retenu' ? 'Dossier retenu pour le classement' : refused ? 'Dossier non retenu' : 'À venir', bad: refused },
  ];
}

export const PROFILE_FIELDS: [keyof User, string][] = [
  ['civilite', 'Civilité'], ['prenom', 'Prénom'], ['nom', 'Nom'], ['dateNaissance', 'Date de naissance'], ['lieuNaissance', 'Lieu de naissance'],
  ['nationalite', 'Nationalité'], ['cni', 'Numéro de CIN'], ['copieCNI', 'Copie de la CIN'], ['phone', 'Téléphone'], ['adresse', 'Adresse'], ['ville', 'Ville'], ['codePostale', 'Code postal'],
];

