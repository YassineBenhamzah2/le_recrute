// Faux serveur de démonstration : mêmes routes et mêmes règles que backend/ (Express),
// données d'exemple fictives conservées dans le navigateur. Activé par NEXT_PUBLIC_DEMO=1.
import { ApiError } from './api';
import { computeScore, DEFAULT_RULES } from './scoring';
import type { Candidature, Entreprise, Offre, SessionUser, User } from './types';

interface DB {
  users: (User & { mdp: string })[];
  entreprises: Entreprise[];
  offres: Offre[];
  candidatures: Candidature[];
}

const KEY = 'meritia-demo-db-v3';
const day = 86400000;
let mem: DB | null = null;

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}
const id = (p: string, i: number) => `${p}${String(i).padStart(22 - p.length, '0')}`.slice(0, 24).padEnd(24, '0');

function seed(): DB {
  const now = Date.now();
  const entreprises: Entreprise[] = [
    { _id: id('e1', 1), nom: 'Banque Atlas Populaire', sigle: 'BAP', secteur: 'Secteur Bancaire', couleurPrimaire: '#2347E0', adresse: 'Rabat', description: 'Établissement bancaire fictif utilisé pour la démonstration.', actif: true, enteteRecu: 'Royaume du Maroc - Portail National de Recrutement', piedRecu: 'Ce document officiel fait foi de dépôt de candidature. Conforme à la loi 09-08 (CNDP).' },
    { _id: id('e2', 2), nom: 'Ministère de la Transition Numérique (exemple)', sigle: 'MTN', secteur: 'Concours Public / Ministère', couleurPrimaire: '#0E7C66', adresse: 'Rabat', actif: true },
    { _id: id('e3', 3), nom: 'Office Chérifien des Ressources (exemple)', sigle: 'OCR', secteur: 'Industrie & Mines', couleurPrimaire: '#B45309', adresse: 'Khouribga', actif: true },
    { _id: id('e4', 4), nom: 'Mutuelle Assurances du Nord (exemple)', sigle: 'MAN', secteur: 'Assurance & Finance', couleurPrimaire: '#7C3AED', adresse: 'Tanger', actif: true },
    { _id: id('e5', 5), nom: 'Agence Urbaine de Salé (exemple)', sigle: 'AUS', secteur: 'Concours Public / Ministère', couleurPrimaire: '#BE123C', adresse: 'Salé', actif: true },
  ];
  const mk = (i: number, e: Entreprise, t: Partial<Offre>, dl: number, statut: Offre['statut'] = 'En cours'): Offre => ({
    _id: id('o', i), titre: '', entreprise: e._id, entrepriseNom: e.nom, entrepriseSigle: e.sigle,
    entrepriseCouleur: e.couleurPrimaire, secteur: e.secteur, ville: 'Réseau National', niveau: 'Bac +2 / Bac +3',
    postes: 10, specialite: 'Réseau Agences Bancaires', statut, description: '', profilRecherche: '',
    dateLimite: new Date(now + dl).toISOString(), scoringRules: structuredClone(DEFAULT_RULES),
    createdAt: new Date(now - 12 * day + i * 3600000).toISOString(), ...t,
  });
  const offres: Offre[] = [
    mk(1, entreprises[0], { titre: 'Conseiller clientèle — Réseau agences', postes: 120, ville: 'Réseau National', niveau: 'Bac +2 / Bac +3',
      description: "Accueil et conseil des clients particuliers, ouverture de comptes, commercialisation des produits d'épargne et de crédit.",
      profilRecherche: 'Bac +2 ou Bac +3 en gestion, banque, finance ou commerce. Sens du contact, rigueur, maîtrise du français et de l\'arabe.' }, 2 * day + 7 * 3600000),
    mk(2, entreprises[1], { titre: 'Ingénieur d\'État — Systèmes d\'information', postes: 35, ville: 'Rabat', niveau: 'Bac +5', specialite: 'Informatique',
      description: 'Conception et pilotage des projets de transformation numérique des services publics.',
      profilRecherche: "Diplôme d'ingénieur d'État ou master en informatique. Âge maximum 45 ans.",
      scoringRules: { ...structuredClone(DEFAULT_RULES), experience: { ...DEFAULT_RULES.experience, nomSpecialite: 'Informatique' } } }, 5 * day + 3 * 3600000),
    mk(3, entreprises[2], { titre: 'Technicien de maintenance industrielle', postes: 60, ville: 'Khouribga', niveau: 'Bac +2', specialite: 'Maintenance',
      description: 'Maintenance préventive et curative des installations de traitement.', profilRecherche: 'DUT, BTS ou DTS OFPPT en électromécanique ou maintenance.',
      scoringRules: { ...structuredClone(DEFAULT_RULES), experience: { ...DEFAULT_RULES.experience, nomSpecialite: 'Maintenance' } } }, 9 * day),
    mk(4, entreprises[3], { titre: 'Chargé de souscription', postes: 18, ville: 'Tanger', niveau: 'Bac +3', specialite: 'Assurance',
      description: 'Analyse des risques et tarification des contrats.', profilRecherche: 'Licence en assurance, finance ou actuariat.',
      scoringRules: { ...structuredClone(DEFAULT_RULES), mention: { ...DEFAULT_RULES.mention, actif: true }, experience: { ...DEFAULT_RULES.experience, nomSpecialite: 'Assurance' } } }, 18 * day),
    mk(5, entreprises[4], { titre: 'Architecte urbaniste', postes: 6, ville: 'Salé', niveau: 'Bac +5', specialite: 'Urbanisme',
      description: "Instruction des dossiers d'autorisation et études d'aménagement.", profilRecherche: "Diplôme d'architecte (ENA) ou master en urbanisme." }, 30 * day),
    mk(6, entreprises[0], { titre: 'Analyste risques de crédit', postes: 12, ville: 'Casablanca', niveau: 'Bac +5', specialite: 'Finance',
      description: 'Analyse financière des dossiers de crédit entreprises.', profilRecherche: 'Master en finance ou école de commerce.' }, -6 * day, 'Clôturé'),
  ];
  const users: DB['users'] = [
    { _id: id('u', 1), prenom: 'Salma', nom: 'Admin', email: 'admin@demo.ma', mdp: 'demo1234', isAdmin: true, isController: false, isMaitreOuvrage: false, dateObtentionBac: '2010-06-01' },
    { _id: id('u', 2), prenom: 'Karim', nom: 'Bennani', email: 'rh@demo.ma', mdp: 'demo1234', isAdmin: false, isController: false, isMaitreOuvrage: true, entreprise: entreprises[0]._id, dateObtentionBac: '2008-06-01' },
    { _id: id('u', 3), prenom: 'Nadia', nom: 'Alaoui', email: 'controle@demo.ma', mdp: 'demo1234', isAdmin: false, isController: true, isMaitreOuvrage: false, dateObtentionBac: '2009-06-01' },
    { _id: id('u', 4), civilite: 'Monsieur', prenom: 'Yassine', nom: 'El Idrissi', email: 'candidat@demo.ma', mdp: 'demo1234', isAdmin: false, isController: false, isMaitreOuvrage: false,
      dateNaissance: '2000-03-28', lieuNaissance: 'Salé', nationalite: 'Marocaine', cni: 'AE123456', phone: '0612345678', adresse: '12 rue des Orangers', ville: 'Salé', codePostale: '11000', dateObtentionBac: '2018-06-30', copieCNI: '' },
  ];
  const prenoms = ['Imane', 'Omar', 'Hajar', 'Mehdi', 'Kawtar', 'Anas', 'Sara', 'Hamza', 'Zineb', 'Ayoub', 'Meryem', 'Adam', 'Rania', 'Ilyas', 'Salma', 'Reda', 'Nour', 'Amine', 'Ghita', 'Soufiane'];
  const noms = ['Berrada', 'Tazi', 'Fassi', 'Chraibi', 'Amrani', 'Benjelloun', 'Lahlou', 'Kettani', 'Ouazzani', 'Sqalli', 'Naciri', 'Bouzidi', 'Mansouri', 'Raji', 'Hilali'];
  const r = rng(42);
  const candidatures: Candidature[] = [];
  for (let i = 0; i < 64; i++) {
    const uid = id('c', 100 + i);
    const birthYear = 1990 + Math.floor(r() * 14);
    const u: DB['users'][number] = {
      _id: uid, civilite: r() > 0.5 ? 'Madame' : 'Monsieur', prenom: prenoms[i % prenoms.length], nom: noms[Math.floor(r() * noms.length)],
      email: `candidat${i}@exemple.ma`, mdp: 'x', isAdmin: false, isController: false, isMaitreOuvrage: false,
      dateNaissance: `${birthYear}-0${1 + Math.floor(r() * 9)}-1${Math.floor(r() * 9)}`, cni: `X${100000 + i * 37}`,
      ville: ['Rabat', 'Salé', 'Casablanca', 'Fès', 'Tanger', 'Agadir', 'Oujda'][Math.floor(r() * 7)], phone: '06' + String(10000000 + i * 1234).slice(0, 8),
      dateObtentionBac: `${birthYear + 18}-06-30`, nationalite: 'Marocaine',
    };
    users.push(u);
    const o = offres[i % 5 === 4 ? 1 : i % 4];
    const niv = ['Bac+2', 'Bac+3', 'Bac+3 PRO', 'Bac+5'][Math.floor(r() * 4)];
    const a = () => Number((10 + r() * 7.5).toFixed(2));
    const months = Math.floor(r() * 50);
    const c: Candidature = {
      _id: id('k', 200 + i), user: uid, offre: o._id, entreprise: o.entreprise as string, poste: o.titre,
      numeroDossier: `${o.entrepriseSigle}-2026-${String(100000 + Math.floor(r() * 899999))}`,
      niveauEtude: niv, specialite: 'Banque', diplome: niv === 'Bac+5' ? 'Master' : niv === 'Bac+2' ? 'DUT' : 'Licence', mention: ['Passable', 'Assez Bien', 'Bien', 'Tres Bien'][Math.floor(r() * 4)],
      dateObtention: '2023-07-01', etablissement: ['ENCG Settat', 'FSJES Agdal', 'EST Salé', 'ISCAE', 'ENSIAS', 'OFPPT ISTA'][Math.floor(r() * 6)],
      methodeNotation: 'Annees', annee1: a(), annee2: a(), annee3: a(), situationActuelle: months > 0 ? 'En poste' : 'Recherche emploi', disponibilite: 'Immediate',
      experiences: months > 0 ? [{ domaine: r() > 0.4 ? 'Spécialité directe' : 'Autre', fonctionOccupee: 'Chargé de clientèle', entreprise: 'Entreprise privée', dateDebut: new Date(now - months * 30 * day).toISOString().slice(0, 10), dateFin: "Aujourd'hui", enPoste: true }] : [],
      isControl1: i < 30, isControl2: i < 14, controle1: i < 30 ? 'Nadia Alaoui' : undefined, controle2: i < 14 ? 'Nadia Alaoui' : undefined,
      conforme: i < 30 ? (i % 7 === 3 ? 'NON CONFORME' : 'CONFORME') : undefined,
      eligibilite: i < 30 ? (i % 7 === 3 || i % 9 === 5 ? 'NON ELIGIBLE' : 'ELIGIBLE') : undefined,
      motif: i % 7 === 3 ? 'NEP' : i % 9 === 5 ? 'NEA' : undefined, dossier: i % 7 === 3 ? 'NEP-RN' : undefined,
      releves: '/demo/releves.pdf', copieDiplomes: '/demo/diplome.pdf', attestationsTravail: months > 0 ? '/demo/attestation.pdf' : undefined,
      createdAt: new Date(now - r() * 10 * day).toISOString(),
    };
    applyScore(c, u, o);
    candidatures.push(c);
  }
  return { users, entreprises, offres, candidatures };
}

function applyScore(c: Candidature, u: User, o?: Offre) {
  const s = computeScore(c, u.dateNaissance, o?.scoringRules || DEFAULT_RULES);
  const get = (k: string) => s.lines.find((l) => l.key === k)?.points || 0;
  c.scoreTotal = s.total; c.scoreAge = get('age'); c.scoreNote = get('note'); c.scoreMention = get('mention');
  c.scoreExperience = get('experience'); c.scoreExperienceBancaire = get('experience'); c.scoreDiplome = get('diplome');
  c.scoreDetails = s.lines.map((l) => `${l.label} (${l.detail}) : +${l.points} pts`);
}

function db(): DB {
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return (mem = JSON.parse(raw));
  } catch {}
  mem = seed();
  save();
  return mem;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {}
}
export function resetDemo() {
  mem = seed(); save();
}

const strip = ({ mdp, ...u }: User & { mdp?: string }) => u;
const fail = (status: number, msg: string, errors?: Record<string, string>): never => { throw new ApiError(msg, status, errors); };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function populateEntreprise(d: DB, e: unknown) {
  return typeof e === 'string' ? d.entreprises.find((x) => x._id === e) || e : e;
}
function populateCand(d: DB, c: Candidature, staff: boolean): Candidature {
  const user = d.users.find((u) => u._id === c.user);
  const offre = d.offres.find((o) => o._id === c.offre);
  const out: Candidature = {
    ...c, user: user ? strip(user) : c.user,
    offre: offre ? { ...offre, entreprise: populateEntreprise(d, offre.entreprise) as Entreprise } : c.offre,
    entreprise: populateEntreprise(d, c.entreprise) as Entreprise,
  };
  if (!staff) {
    delete out.scoreTotal; delete out.scoreAge; delete out.scoreNote; delete out.scoreMention;
    delete out.scoreExperience; delete out.scoreDiplome; delete out.scoreExperienceBancaire; delete out.scoreDetails;
  }
  return out;
}

export async function demoFetch<T>(method: string, path: string, body: unknown, token: string | null): Promise<T> {
  await wait(180 + Math.random() * 220);
  const d = db();
  const [p, qs] = path.split('?');
  const q = new URLSearchParams(qs || '');
  const b = (body || {}) as Record<string, any>;
  const me = token ? d.users.find((u) => u._id === token) : undefined;
  const protect = () => me || fail(401, 'Connectez-vous pour continuer.');
  const admin = () => { const u = protect(); if (!(u.isAdmin || u.isMaitreOuvrage || u.isController)) fail(401, "Votre compte n'a pas accès à cette action."); return u; };
  const staff = !!me && (me.isAdmin || me.isMaitreOuvrage);
  const session = (u: DB['users'][number]): SessionUser => ({ ...(strip(u) as User), entreprise: populateEntreprise(d, u.entreprise) as Entreprise, token: u._id });
  const done = <R>(v: R) => { save(); return structuredClone(v) as unknown as T; };
  const seg = p.split('/').filter(Boolean).slice(1); // ['users','login']

  // ---------- users
  if (seg[0] === 'users') {
    if (seg[1] === 'login' && method === 'POST') {
      const u = d.users.find((x) => x.email === b.email && x.mdp === b.mdp);
      return u ? done(session(u)) : fail(401, 'Email ou mot de passe incorrect.');
    }
    if (seg[1] === 'register' && method === 'POST') {
      if (d.users.some((x) => x.email === b.email)) fail(400, 'Un compte existe déjà avec cet email. Connectez-vous.');
      const u = { _id: id('n', d.users.length + Date.now() % 100000), isAdmin: false, isController: false, isMaitreOuvrage: false, ...b } as DB['users'][number];
      d.users.push(u);
      return done(session(u));
    }
    if (seg[1] === 'profile') {
      const u = protect();
      if (method === 'GET') return done(session(u));
      const errors: Record<string, string> = {};
      const need: [string, string][] = [['civilite', 'La civilité est obligatoire'], ['nom', 'Le nom est obligatoire'], ['prenom', 'Le prénom est obligatoire'], ['dateNaissance', 'La date de naissance est obligatoire'], ['lieuNaissance', 'Le lieu de naissance est obligatoire'], ['nationalite', 'La nationalité est obligatoire'], ['phone', 'Le téléphone est obligatoire'], ['cni', 'Le numéro de CNI est obligatoire'], ['adresse', "L'adresse est obligatoire"], ['ville', 'La ville est obligatoire'], ['codePostale', 'Le code postal est obligatoire'], ['copieCNI', 'La copie de la CNI est obligatoire']];
      for (const [k, m] of need) if (!b[k] && !(u as any)[k]) errors[k] = m;
      if (b.phone && !/^(?:(?:\+|00)212|0)[5-7]\d{8}$/.test(String(b.phone).replace(/\s+/g, ''))) errors.phone = 'Numéro marocain invalide (ex : 0612345678)';
      if (b.codePostale && !/^\d{5}$/.test(String(b.codePostale).trim())) errors.codePostale = 'Le code postal compte 5 chiffres (ex : 20000)';
      if (Object.keys(errors).length) fail(400, 'Complétez les champs obligatoires signalés.', errors);
      Object.assign(u, Object.fromEntries(Object.entries(b).filter(([, v]) => v !== '' && v !== undefined)));
      return done(session(u));
    }
    if (!seg[1] && method === 'GET') { admin(); return done(d.users.map(strip)); }
    if (seg[1] && method === 'PUT') {
      protect();
      const u = d.users.find((x) => x._id === seg[1]) || fail(404, 'Utilisateur introuvable');
      for (const k of ['isAdmin', 'isController', 'isMaitreOuvrage']) if (b[k]) (u as any)[k] = true; // même logique que le backend (|| : on ne peut que activer)
      for (const k of ['prenom', 'nom', 'email', 'phone', 'ville']) if (b[k]) (u as any)[k] = b[k];
      return done(session(u));
    }
  }

  // ---------- entreprises
  if (seg[0] === 'entreprises') {
    if (!seg[1] && method === 'GET') return done(d.entreprises.filter((e) => e.actif !== false).sort((a, z) => a.nom.localeCompare(z.nom)));
    if (!seg[1] && method === 'POST') {
      admin();
      if (d.entreprises.some((e) => e.nom === b.nom)) fail(400, 'Une organisation avec ce nom existe déjà');
      const e: Entreprise = { _id: id('e', Date.now() % 1e6), actif: true, couleurPrimaire: '#003366', logo: '', ...b, sigle: String(b.sigle || '').toUpperCase() } as Entreprise;
      d.entreprises.push(e);
      let createdAccount = null;
      if (b.adminEmail && b.adminPassword && !d.users.some((u) => u.email === b.adminEmail)) {
        d.users.push({ _id: id('r', Date.now() % 1e6), prenom: b.adminPrenom || 'Responsable RH', nom: b.adminNom || e.nom, email: b.adminEmail, mdp: b.adminPassword, isAdmin: false, isController: false, isMaitreOuvrage: true, entreprise: e._id });
        createdAccount = { email: b.adminEmail, nom: `${b.adminPrenom || 'Responsable RH'} ${b.adminNom || e.nom}`, role: "Maître d'Ouvrage (RH)" };
      }
      return done({ ...e, createdAccount });
    }
    const e = d.entreprises.find((x) => x._id === seg[1]) || fail(404, 'Organisation non trouvée');
    if (method === 'GET') return done(e);
    if (method === 'PUT') { admin(); Object.assign(e, Object.fromEntries(Object.entries(b).filter(([, v]) => v !== '' && v !== undefined))); return done(e); }
  }

  // ---------- offres
  if (seg[0] === 'offres') {
    const pop = (o: Offre) => ({ ...o, entreprise: populateEntreprise(d, o.entreprise) });
    if (!seg[1] && method === 'GET') return done([...d.offres].sort((a, z) => (z.createdAt || '').localeCompare(a.createdAt || '')).map(pop));
    if (!seg[1] && method === 'POST') {
      const u = admin();
      if (!b.titre) fail(400, 'Le titre du poste est requis');
      const eid = b.entreprise || (typeof u.entreprise === 'string' ? u.entreprise : null);
      const e = d.entreprises.find((x) => x._id === eid);
      const o: Offre = { ...(seed().offres[0]), _id: id('o', Date.now() % 1e7), ...b, entreprise: eid, entrepriseNom: e?.nom || 'Institution Recruteuse', entrepriseSigle: e?.sigle || 'REC', entrepriseCouleur: e?.couleurPrimaire || '#1D4ED8', secteur: b.secteur || e?.secteur || 'Secteur Bancaire', postes: Number(b.postes) || 1, scoringRules: b.scoringRules || structuredClone(DEFAULT_RULES), createdAt: new Date().toISOString() };
      d.offres.push(o);
      return done(o);
    }
    const key = decodeURIComponent(seg[1]);
    const o = d.offres.find((x) => x._id === key || x.titre === key) || fail(404, 'Offre introuvable');
    if (method === 'GET') return done(pop(o));
    if (method === 'DELETE') { admin(); d.offres = d.offres.filter((x) => x !== o); return done({ message: 'Offre supprimée avec succès' }); }
    if (method === 'PUT') {
      admin();
      if (b.entreprise && b.entreprise !== o.entreprise) { const e = d.entreprises.find((x) => x._id === b.entreprise); if (e) Object.assign(o, { entreprise: e._id, entrepriseNom: e.nom, entrepriseSigle: e.sigle, entrepriseCouleur: e.couleurPrimaire }); }
      const { entreprise: _e, ...rest } = b;
      Object.assign(o, Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)));
      if (b.postes !== undefined) o.postes = Number(b.postes);
      return done(o);
    }
  }

  // ---------- candidatures
  if (seg[0] === 'candidatures') {
    const u = protect();
    const scope = (list: Candidature[]) => {
      let l = list;
      const ent = q.get('entreprise') || (!u.isAdmin && u.entreprise ? String(u.entreprise) : '');
      if (ent) l = l.filter((c) => c.entreprise === ent);
      if (q.get('offre')) l = l.filter((c) => c.offre === q.get('offre'));
      return l;
    };
    if (!seg[1] && method === 'POST') {
      if (u.isAdmin || u.isController || u.isMaitreOuvrage) fail(403, 'Action non autorisée : les comptes institutionnels ne peuvent pas déposer de candidature.');
      const o = d.offres.find((x) => x._id === b.offre) || d.offres.find((x) => x.titre === b.poste);
      if (d.candidatures.some((c) => c.user === u._id && (o ? c.offre === o._id : c.poste === b.poste))) fail(400, `Vous avez déjà postulé à ce poste (${b.poste || o?.titre})`);
      const c: Candidature = { ...(b as Candidature), _id: id('k', Date.now() % 1e8), user: u._id, offre: o?._id || null, entreprise: (o?.entreprise as string) || null, poste: b.poste || o?.titre || 'Poste Officiel', numeroDossier: `${o?.entrepriseSigle || 'REC'}-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`, experiences: b.experiences || [], isControl1: false, isControl2: false, methodeNotation: b.methodeNotation || 'Annees', createdAt: new Date().toISOString() };
      applyScore(c, u, o);
      d.candidatures.push(c);
      return done(populateCand(d, c, staff));
    }
    if (!seg[1] && method === 'GET') { admin(); return done(scope(d.candidatures).map((c) => populateCand(d, c, true))); }
    if (seg[1] === 'mescandidatures') return done(d.candidatures.filter((c) => c.user === u._id).map((c) => populateCand(d, c, staff)));
    if (seg[1] === 'controlleurs') {
      const name = `${u.prenom} ${u.nom}`;
      const second = seg[3] === '2';
      const l = d.candidatures.filter((c) => second
        ? c.isControl1 && (c.controle2 === name || !c.isControl2 || !c.controle2)
        : c.controle1 === name || !c.isControl1 || !c.controle1);
      return done(scope(l).map((c) => populateCand(d, c, true)));
    }
    const c = d.candidatures.find((x) => x._id === seg[1]) || fail(404, 'Not Found');
    if (method === 'GET') return done(populateCand(d, c, staff));
    if (method === 'PUT') { admin(); for (const [k, v] of Object.entries(b)) if (v) (c as any)[k] = v; return done(populateCand(d, c, true)); }
  }

  // ---------- upload
  if (seg[0] === 'upload' && method === 'POST') {
    const f = (body as FormData).get('file') as File;
    const url = await new Promise<string>((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.readAsDataURL(f); });
    return done({ success: true, url, filePath: url, fileName: f.name, originalName: f.name, size: f.size, mimetype: f.type });
  }

  return fail(404, `Route introuvable : ${method} ${path}`);
}
