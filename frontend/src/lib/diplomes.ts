// Référentiels des diplômes et des spécialités (système marocain LMD, formation
// professionnelle et grandes écoles). Des valeurs normalisées permettent de filtrer
// les candidatures par diplôme et par spécialité.

export const DIPLOMES: { niveau: string; items: string[] }[] = [
  { niveau: 'Bac', items: ['Baccalauréat', 'Baccalauréat professionnel'] },
  { niveau: 'Bac +1', items: ['Certificat de qualification professionnelle', 'Diplôme de qualification (OFPPT)'] },
  {
    niveau: 'Bac +2',
    items: [
      'DEUG — Diplôme d’Études Universitaires Générales',
      'DEUP — Diplôme d’Études Universitaires Professionnelles',
      'DEUST — Diplôme d’Études Universitaires Scientifiques et Techniques',
      'DUT — Diplôme Universitaire de Technologie',
      'BTS — Brevet de Technicien Supérieur',
      'DTS — Diplôme de Technicien Spécialisé (OFPPT)',
      'Classes préparatoires aux grandes écoles (CPGE)',
    ],
  },
  {
    niveau: 'Bac +3',
    items: [
      'Licence fondamentale',
      'Licence professionnelle',
      'Licence en sciences et techniques (LST)',
      'Licence d’excellence',
      'Bachelor',
    ],
  },
  { niveau: 'Bac +4', items: ['Maîtrise', 'Licence (ancien régime, 4 ans)', 'Diplôme d’État d’infirmier ou de technicien de santé'] },
  {
    niveau: 'Bac +5',
    items: [
      'Master',
      'Master spécialisé',
      'Master of Business Administration (MBA)',
      'Diplôme d’ingénieur d’État',
      'Diplôme de l’ENCG',
      'Diplôme de l’ISCAE (Grande École)',
      'Diplôme d’architecte',
      'Diplôme d’études supérieures approfondies (DESA)',
      'Diplôme d’études supérieures spécialisées (DESS)',
    ],
  },
  { niveau: 'Bac +6', items: ['Mastère spécialisé', 'Diplôme d’expert-comptable', 'Doctorat en médecine dentaire'] },
  { niveau: 'Bac +7', items: ['Doctorat en médecine', 'Doctorat en pharmacie', 'Doctorat vétérinaire'] },
  { niveau: 'Bac +8', items: ['Doctorat (PhD)', 'Doctorat national', 'Diplôme de médecin spécialiste'] },
];

export const SPECIALITES: { domaine: string; items: string[] }[] = [
  {
    domaine: 'Économie, gestion et commerce',
    items: [
      "Gestion d'Entreprises", 'Economie', 'Administration des Affaires', 'Administration des Entreprises',
      'Commerce', 'Commerce international', 'Marketing', 'Marketing digital', 'Relations clientèle',
      'Management', 'Entrepreneuriat', 'Logistique et transport', 'Achats et supply chain', 'Ressources humaines',
    ],
  },
  {
    domaine: 'Banque, finance et comptabilité',
    items: [
      'Banque', 'Finance', 'Banque et assurance', 'Finance islamique (participative)', 'Assurance',
      'Comptabilité', 'Audit', 'Contrôle de Gestion', 'Fiscalité', 'Actuariat', 'Ingénierie financière',
    ],
  },
  {
    domaine: 'Droit et sciences politiques',
    items: ['Droit privé', 'Droit public', 'Droit des affaires', 'Sciences politiques', 'Relations internationales', 'Études islamiques (Charia)'],
  },
  {
    domaine: 'Informatique et numérique',
    items: [
      'Informatique de Gestion ou assimilé', 'Génie informatique', 'Développement logiciel', 'Réseaux et télécommunications',
      'Systèmes d’information', 'Cybersécurité', 'Data science et intelligence artificielle', 'Big data', 'Multimédia et web',
    ],
  },
  {
    domaine: 'Ingénierie et industrie',
    items: [
      'Génie civil', 'Génie électrique', 'Génie mécanique', 'Électromécanique', 'Génie industriel', 'Génie des procédés',
      'Génie chimique', 'Énergies renouvelables', 'Mines et géologie', 'Topographie', 'Mécatronique', 'Aéronautique',
      'Automatisme et informatique industrielle', 'Maintenance industrielle', 'Qualité, hygiène, sécurité, environnement (QHSE)',
    ],
  },
  {
    domaine: 'Sciences',
    items: ['Mathématiques', 'Statistique', 'Physique', 'Chimie', 'Biologie', 'Sciences de la Terre', 'Environnement', 'Agronomie', 'Agroalimentaire'],
  },
  {
    domaine: 'Santé',
    items: ['Médecine', 'Pharmacie', 'Médecine dentaire', 'Soins infirmiers', 'Techniques de santé', 'Médecine vétérinaire'],
  },
  {
    domaine: 'Lettres, langues et sciences humaines',
    items: [
      'Langue et littérature arabes', 'Langue et littérature françaises', 'Langue et littérature anglaises', 'Études amazighes',
      'Traduction', 'Histoire et géographie', 'Philosophie', 'Sociologie', 'Psychologie', 'Sciences de l’éducation',
      'Communication', 'Journalisme', 'Tourisme et hôtellerie', 'Architecture', 'Urbanisme et aménagement',
    ],
  },
];

export const DIPLOMES_FLAT = DIPLOMES.flatMap((g) => g.items);
export const SPECIALITES_FLAT = SPECIALITES.flatMap((g) => g.items);
export const AUTRE = '__autre__';

/**
 * Diplômes proposés pour un niveau d'études (valeur de NIVEAUX) : seul le groupe
 * du niveau choisi s'affiche, pour qu'un « Bac +2 » ne puisse pas déclarer un Master.
 * Bac +3 et Bac +3 PRO se partagent le groupe « Bac +3 ».
 */
export function diplomesPour(niveau: string): { niveau: string; items: string[] }[] {
  if (!niveau) return DIPLOMES;
  if (niveau === 'Bac+3 PRO') return [{ niveau: 'Bac +3 PRO', items: ['Licence professionnelle', 'Bachelor'] }];
  if (niveau === 'Bac+3') return [{ niveau: 'Bac +3', items: DIPLOMES.find((g) => g.niveau === 'Bac +3')!.items.filter((x) => x !== 'Licence professionnelle') }];
  const m = niveau.match(/^Bac(?:\+(\d))?/);
  const g = m && DIPLOMES.find((x) => x.niveau === (m[1] ? `Bac +${m[1]}` : 'Bac'));
  return g ? [g] : DIPLOMES;
}
