// Portage TypeScript fidèle de backend/utils/dynamicScoringEngine.js.
// Le simulateur public et l'aperçu du dossier donnent donc exactement le score
// que le serveur calculera au dépôt.
import type { Experience, ScoringRules } from './types';

export const DEFAULT_RULES: ScoringRules = {
  maxScore: 100,
  age: {
    actif: true,
    poidsMax: 10,
    tranches: [
      { min: 18, max: 24, points: 10 },
      { min: 25, max: 28, points: 7 },
      { min: 29, max: 32, points: 4 },
      { min: 33, max: 45, points: 0 },
    ],
  },
  note: {
    actif: true,
    poidsMax: 40,
    modeCalcul: 'tranches',
    tranches: [
      { minNote: 16, points: 40 },
      { minNote: 15, points: 35 },
      { minNote: 14, points: 30 },
      { minNote: 13, points: 25 },
      { minNote: 12, points: 20 },
      { minNote: 10, points: 10 },
    ],
  },
  mention: { actif: false, poidsMax: 20, points: { tresBien: 20, bien: 15, assezBien: 10, passable: 5 } },
  experience: {
    actif: true,
    poidsMax: 30,
    nomSpecialite: 'Bancaire',
    pointsParMoisSpecialite: 0.625,
    pointsParMoisAutre: 0.2,
    maxMois: 48,
  },
  diplome: { actif: true, poidsMax: 20, pointsParNiveau: { bac2: 10, bac3: 15, bac5: 20 } },
};

export interface NotesInput {
  niveauEtude: string;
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
  mention?: string;
  experiences?: Experience[];
}

const n = (v: unknown) => Number(v) || 0;
const r2 = (v: number) => Number(v.toFixed(2));

function parseDate(d?: string | null): Date | null {
  if (!d) return null;
  const s = String(d).trim().toLowerCase();
  if (s.includes('aujourd') || s.includes('ce jour') || s.includes('actuel') || s.includes('poste')) return new Date();
  const m = s.match(/^(\d{1,2})[\s/.-](\d{1,2})[\s/.-](\d{4})$/);
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  const t = new Date(d);
  return isNaN(t.getTime()) ? null : t;
}

function monthsBetween(a: Date, b: Date) {
  return (b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24 * 30.4375);
}

export function ageFrom(dateNaissance?: string | null): number {
  const d = parseDate(dateNaissance);
  if (!d) return 0;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

export function rawNote(c: NotesInput): number {
  const { niveauEtude, methodeNotation } = c;
  let note = 0;
  if (niveauEtude === 'Bac+3' || niveauEtude === 'BAC+3 PRO') {
    if (methodeNotation === 'Annees') note = (n(c.annee1) + n(c.annee2) + n(c.annee3)) / 3;
    else if (methodeNotation === 'Semestres')
      note = (n(c.semestre1) + n(c.semestre2) + n(c.semestre3) + n(c.semestre4) + n(c.semestre5) + n(c.semestre6)) / 6;
    else note = n(c.moyenneOFFPT);
  } else if (niveauEtude === 'Bac+2') {
    if (methodeNotation === 'Annees') note = (n(c.annee1) + n(c.annee2)) / 2;
    else if (methodeNotation === 'Semestres')
      note = (n(c.semestre1) + n(c.semestre2) + n(c.semestre3) + n(c.semestre4)) / 4;
    else note = n(c.moyenneOFFPT);
  } else {
    note = n(c.semestre5) + n(c.semestre6) > 0 ? (n(c.semestre5) + n(c.semestre6)) / 2 : n(c.moyenneOFFPT);
  }
  return isNaN(note) ? 0 : r2(note);
}

export interface ScoreLine {
  key: 'age' | 'note' | 'mention' | 'experience' | 'diplome';
  label: string;
  points: number;
  max: number;
  detail: string;
  actif: boolean;
}
export interface ScoreResult {
  total: number;
  max: number;
  lines: ScoreLine[];
  age: number;
  note: number;
}

export function computeScore(c: NotesInput, dateNaissance: string | undefined, rules: ScoringRules = DEFAULT_RULES): ScoreResult {
  const lines: ScoreLine[] = [];
  const age = ageFrom(dateNaissance);

  // 1. Âge
  {
    const max = n(rules.age?.poidsMax) || 10;
    let pts = 0;
    let detail = '';
    if (rules.age && rules.age.actif !== false) {
      if (age >= 18 && age <= 24) { pts = max; detail = `${age} ans · tranche 18–24`; }
      else if (age >= 25 && age <= 28) { pts = r2(max * 0.7); detail = `${age} ans · tranche 25–28`; }
      else if (age >= 29 && age <= 35) { pts = r2(max * 0.3); detail = `${age} ans · tranche 29–35`; }
      else detail = age ? `${age} ans · hors tranches` : 'Date de naissance manquante';
    } else detail = 'Critère désactivé';
    lines.push({ key: 'age', label: 'Âge', points: pts, max, detail, actif: rules.age?.actif !== false });
  }

  // 2. Note
  const note = rawNote(c);
  {
    const max = n(rules.note?.poidsMax) || 40;
    let pts = 0;
    if (rules.note && rules.note.actif !== false) {
      if (note >= 16) pts = max;
      else if (note >= 14) pts = r2(max * 0.75);
      else if (note >= 12) pts = r2(max * 0.5);
      else if (note >= 10) pts = r2(max * 0.25);
    }
    lines.push({
      key: 'note', label: 'Moyenne académique', points: pts, max,
      detail: rules.note?.actif !== false ? `${note.toFixed(2)} / 20` : 'Critère désactivé',
      actif: rules.note?.actif !== false,
    });
  }

  // 3. Mention
  if (rules.mention && rules.mention.actif) {
    const max = n(rules.mention.poidsMax) || 20;
    const m = (c.mention || '').toLowerCase().trim();
    let pts = 0;
    if (m.includes('très bien') || m.includes('tres bien')) pts = max;
    else if (m.includes('bien')) pts = r2(max * 0.75);
    else if (m.includes('passable')) pts = r2(max * 0.25);
    lines.push({ key: 'mention', label: 'Mention', points: pts, max, detail: c.mention || 'Non spécifiée', actif: true });
  }

  // 4. Expérience
  if (rules.experience && rules.experience.actif !== false) {
    const nomSpec = (rules.experience.nomSpecialite || 'bancaire').toLowerCase();
    const maxMois = n(rules.experience.maxMois) || 48;
    const max = n(rules.experience.poidsMax) || 30;
    const ptsSpec = max / maxMois;
    const ptsAutre = ptsSpec * 0.3;
    let moisSpec = 0;
    let moisAutre = 0;
    for (const e of c.experiences || []) {
      const debut = parseDate(e.dateDebut);
      const fin = e.enPoste || String(e.dateFin).toLowerCase().includes('aujourd') ? new Date() : parseDate(e.dateFin);
      if (debut && fin && fin > debut) {
        const d = monthsBetween(debut, fin);
        const domaine = (e.domaine || '').toLowerCase();
        const ctx = `${e.fonctionOccupee || ''} ${e.entreprise || ''}`.toLowerCase();
        const direct =
          domaine.includes(nomSpec) || domaine.includes('directe') || domaine.includes('spécialité') ||
          domaine.includes('specialite') || ctx.includes(nomSpec);
        if (direct) moisSpec += d; else moisAutre += d;
      }
    }
    const totalMois = Math.min(moisSpec + moisAutre, maxMois);
    const pts = r2(Math.min(moisSpec * ptsSpec + Math.max(0, totalMois - moisSpec) * ptsAutre, max));
    lines.push({
      key: 'experience', label: 'Expérience', points: pts, max,
      detail: `${Math.round(moisSpec)} mois ${rules.experience.nomSpecialite || 'spécialité'} · ${Math.round(moisAutre)} mois autres`,
      actif: true,
    });
  }

  // 5. Diplôme
  if (rules.diplome && rules.diplome.actif !== false) {
    const max = n(rules.diplome.poidsMax) || 20;
    const niv = (c.niveauEtude || '').toLowerCase();
    let pts = 0;
    if (niv.includes('doctorat') || niv.includes('phd')) pts = rules.diplome.pointsParNiveau?.doctorat !== undefined ? Math.min(n(rules.diplome.pointsParNiveau.doctorat), max) : max;
    else if (niv.includes('bac+5') || niv.includes('master') || niv.includes('ingénieur')) pts = max;
    else if (niv.includes('bac+3') || niv.includes('licence')) pts = r2(max * 0.75);
    else if (niv.includes('bac+2') || niv.includes('dut') || niv.includes('bts') || niv.includes('ofppt')) pts = r2(max * 0.5);
    lines.push({ key: 'diplome', label: 'Diplôme', points: pts, max, detail: c.niveauEtude || '—', actif: true });
  }

  const max = n(rules.maxScore) || 100;
  const total = r2(Math.min(max, lines.reduce((s, l) => s + l.points, 0)));
  return { total, max, lines, age, note };
}
