// Types alignés exactement sur les modèles Mongoose du backend (backend/models/*.js).

export type Secteur =
  | 'Secteur Bancaire'
  | 'Concours Public / Ministère'
  | 'Industrie & Mines'
  | 'Assurance & Finance'
  | 'Autre';

export const SECTEURS: Secteur[] = [
  'Secteur Bancaire',
  'Concours Public / Ministère',
  'Industrie & Mines',
  'Assurance & Finance',
  'Autre',
];

export interface Entreprise {
  _id: string;
  nom: string;
  sigle: string;
  secteur: Secteur;
  description?: string;
  logo?: string;
  logoRecu?: string;
  couleurPrimaire?: string;
  enteteRecu?: string;
  piedRecu?: string;
  siteWeb?: string;
  adresse?: string;
  actif?: boolean;
  createdAt?: string;
}

export interface Tranche {
  min: number;
  max: number;
  points: number;
}
export interface TrancheNote {
  minNote: number;
  points: number;
}

export interface ScoringRules {
  maxScore: number;
  age: { actif: boolean; poidsMax: number; tranches: Tranche[] };
  note: { actif: boolean; poidsMax: number; modeCalcul: 'tranches' | 'proportionnel'; tranches: TrancheNote[] };
  mention: {
    actif: boolean;
    poidsMax: number;
    points: { tresBien: number; bien: number; assezBien: number; passable: number };
  };
  experience: {
    actif: boolean;
    poidsMax: number;
    nomSpecialite: string;
    pointsParMoisSpecialite: number;
    pointsParMoisAutre: number;
    maxMois: number;
  };
  diplome: { actif: boolean; poidsMax: number; pointsParNiveau: { bac2: number; bac3: number; bac5: number; doctorat?: number } };
}

export type StatutOffre = 'En cours' | 'Clôturé';

export interface Offre {
  _id: string;
  titre: string;
  entreprise?: Entreprise | string | null;
  entrepriseNom: string;
  entrepriseSigle: string;
  entrepriseLogo?: string;
  entrepriseCouleur?: string;
  secteur: string;
  ville: string;
  niveau: string;
  postes: number;
  specialite: string;
  statut: StatutOffre;
  description?: string;
  profilRecherche?: string;
  dateLimite?: string | null;
  pdfUrl?: string;
  scoringRules?: ScoringRules;
  createdAt?: string;
}

export interface User {
  _id: string;
  civilite?: 'Monsieur' | 'Madame';
  prenom: string;
  nom: string;
  dateNaissance?: string;
  lieuNaissance?: string;
  email: string;
  cni?: string;
  dateObtentionBac?: string;
  nationalite?: string;
  phone?: string;
  adresse?: string;
  ville?: string;
  codePostale?: string;
  scoreAge?: number;
  copieCNI?: string;
  copieCNIVerso?: string;
  residence?: string;
  isAdmin: boolean;
  isController: boolean;
  isMaitreOuvrage: boolean;
  entreprise?: Entreprise | string | null;
  createdAt?: string;
}

export interface SessionUser extends User {
  token: string;
}

// La valeur enregistrée est lue telle quelle par le moteur de score du serveur
// (mots-clés bac+2, bac+3, licence, bac+5, master, doctorat) : ne pas la renommer.
export type NiveauEtude = 'Bac' | 'Bac+1' | 'Bac+2' | 'Bac+3' | 'Bac+3 PRO' | 'Bac+4 (Licence 4 ans / Maîtrise)' | 'Bac+5' | 'Bac+6 (Master+ / Mastère spécialisé)' | 'Bac+7 (Doctorat en médecine / pharmacie)' | 'Bac+8 (Doctorat)';
export const NIVEAUX: { value: NiveauEtude; label: string; short: string }[] = [
  { value: 'Bac', short: 'Bac', label: 'Bac — Baccalauréat' },
  { value: 'Bac+1', short: 'Bac +1', label: 'Bac +1 — Qualification professionnelle' },
  { value: 'Bac+2', short: 'Bac +2', label: 'Bac +2 — DEUG, DUT, BTS, DTS OFPPT' },
  { value: 'Bac+3', short: 'Bac +3', label: 'Bac +3 — Licence fondamentale' },
  { value: 'Bac+3 PRO', short: 'Bac +3 PRO', label: 'Bac +3 PRO — Licence professionnelle' },
  { value: 'Bac+4 (Licence 4 ans / Maîtrise)', short: 'Bac +4', label: 'Bac +4 — Maîtrise, licence 4 ans' },
  { value: 'Bac+5', short: 'Bac +5', label: "Bac +5 — Master, ingénieur d'État" },
  { value: 'Bac+6 (Master+ / Mastère spécialisé)', short: 'Bac +6', label: 'Bac +6 — Mastère spécialisé, expertise comptable' },
  { value: 'Bac+7 (Doctorat en médecine / pharmacie)', short: 'Bac +7', label: 'Bac +7 — Doctorat en médecine, pharmacie' },
  { value: 'Bac+8 (Doctorat)', short: 'Bac +8', label: 'Bac +8 — Doctorat (PhD)' },
];
export const niveauShort = (v?: string) => NIVEAUX.find((n) => n.value === v)?.short || v || '';

export const MENTIONS = ['Passable', 'Assez Bien', 'Bien', 'Tres Bien'] as const;
export const METHODES = [
  { value: 'Annees', label: 'Moyennes annuelles' },
  { value: 'Semestres', label: 'Notes par semestre' },
  { value: 'Moyenne générale (OFPPT)', label: 'Moyenne générale (OFPPT)' },
] as const;
export const SITUATIONS = ['En poste', 'Recherche emploi', 'Fonctionnaire'] as const;
export const DISPONIBILITES = ['Immediate', 'Dans un mois', 'Dans deux mois'] as const;

export interface Experience {
  _id?: string;
  domaine: string;
  fonctionOccupee: string;
  entreprise: string;
  dateDebut: string;
  dateFin: string;
  enPoste?: boolean;
}

export type Motif = 'NENA' | 'NEA' | 'NED' | 'NEP';
export type ManqueDossier = 'NEP-CIN' | 'NEP-AR' | 'NEP-DIP' | 'NEP-AE' | 'NEP-RN' | 'NEP-AT';
export const MOTIFS: Motif[] = ['NENA', 'NEA', 'NED', 'NEP'];
export const MANQUES: ManqueDossier[] = ['NEP-CIN', 'NEP-AR', 'NEP-DIP', 'NEP-AE', 'NEP-RN', 'NEP-AT'];

export interface Candidature {
  _id: string;
  user: User | string;
  offre?: Offre | string | null;
  entreprise?: Entreprise | string | null;
  numeroDossier?: string;
  poste?: string;
  niveauEtude: string;
  specialite: string;
  diplome: string;
  mention: string;
  dateObtention: string;
  etablissement: string;
  typeDiplome?: 'Etatique' | 'Reconnu' | 'Prive';
  methodeNotation: string;
  annee1?: number;
  annee2?: number;
  annee3?: number;
  semestre1?: number;
  semestre2?: number;
  semestre3?: number;
  semestre4?: number;
  semestre5?: number;
  semestre6?: number;
  moyenneOFFPT?: number;
  situationActuelle: string;
  disponibilite: string;
  experiences: Experience[];
  scoreAge?: number;
  scoreNote?: number;
  scoreMention?: number;
  scoreExperience?: number;
  scoreExperienceBancaire?: number;
  scoreDiplome?: number;
  scoreTotal?: number;
  scoreDetails?: string[];
  controle1?: string;
  controle2?: string;
  isControl1: boolean;
  isControl2: boolean;
  conforme?: 'CONFORME' | 'NON CONFORME';
  eligibilite?: 'ELIGIBLE' | 'NON ELIGIBLE';
  motif?: Motif;
  dossier?: ManqueDossier;
  releves?: string;
  copieDiplomes?: string;
  attestationsTravail?: string;
  copieCNI?: string;
  copieCNIVerso?: string;
  residence?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UploadResult {
  success: boolean;
  url: string;
  fileName: string;
  originalName: string;
  size: number;
  mimetype: string;
}
