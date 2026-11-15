// Types des modules CMS / TMS / LMS (alignés sur backend/models/{contenu,formation,cours,progression}Model.js).
import type { Entreprise } from './types';

type OrgRef = Pick<Entreprise, '_id' | 'nom' | 'sigle' | 'logo' | 'couleurPrimaire'> | string | null;

export interface Participant { _id: string; nom: string; email?: string; present: boolean | null; createdAt?: string }
export interface SessionFormation {
  _id: string; debut: string; fin?: string; lieu?: string; places: number;
  statut: 'Planifiée' | 'Terminée' | 'Annulée'; participants: Participant[];
}
export interface Formation {
  _id: string; titre: string; theme?: string; description?: string; formateur?: string; dureeHeures: number;
  modalite: 'Présentiel' | 'À distance' | 'Hybride'; entreprise?: OrgRef; sessions: SessionFormation[]; createdAt?: string;
}
export interface MaSession {
  formation: Pick<Formation, '_id' | 'titre' | 'theme' | 'formateur' | 'dureeHeures' | 'modalite'> & { entreprise?: OrgRef };
  session: Pick<SessionFormation, '_id' | 'debut' | 'fin' | 'lieu' | 'statut'>;
  participant: Pick<Participant, '_id' | 'nom' | 'present'>;
}

export interface Lecon { _id?: string; titre: string; type: 'texte' | 'video' | 'pdf'; contenu?: string; url?: string; dureeMinutes: number }
export interface Question { _id?: string; question: string; options: string[]; bonne?: number }
export interface Cours {
  _id: string; titre: string; description?: string; theme?: string; couverture?: string; publie: boolean;
  entreprise?: OrgRef; lecons: Lecon[]; quiz: { seuil: number; questions: Question[] }; createdAt?: string;
}
export interface Progression { _id?: string; cours: string; leconsTerminees: string[]; quizScore: number | null; quizTentatives: number; termineLe: string | null }
export interface SuiviLigne {
  _id: string; cours: { _id: string; titre: string }; user: { _id: string; prenom: string; nom: string; email: string } | null;
  pourcentage: number; quizScore: number | null; termineLe: string | null; majLe: string;
}

export const coursTermine = (c: Pick<Cours, 'lecons' | 'quiz'>, p?: Progression | null) => !!p?.termineLe;
export const coursPourcentage = (c: Pick<Cours, 'lecons'>, p?: Progression | null) => {
  const n = c.lecons.length || 1;
  return Math.round((Math.min(p?.leconsTerminees.length || 0, n) / n) * 100);
};
