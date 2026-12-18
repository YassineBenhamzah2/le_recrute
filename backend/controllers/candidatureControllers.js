import asyncHandler from 'express-async-handler';
import { entrepriseScope, sameEntreprise } from '../middleware/authMiddleware.js';
import Candidature from '../models/candidatureModel.js';
import User from '../models/userModel.js';
import Offre from '../models/offreModel.js';
import calculateDynamicScore from '../utils/dynamicScoringEngine.js';
import {
  controleAge,
  controleExperience,
  controleExperienceBancaire,
  controleNote,
} from '../utils/controleCondidat.js';

//@desc Create new candidature
//@route POST /api/candidatures
//@access Private
const addCandidature = asyncHandler(async (req, res) => {
  // RÈGLE DE SÉCURITÉ : Interdire aux profils institutionnels (RH, Admins, Contrôleurs) de postuler
  if (
    req.user &&
    (req.user.isMaitreOuvrage ||
      req.user.isAdmin ||
      req.user.isAdministrateur ||
      req.user.isController ||
      req.user.isControlleur ||
      req.user.isControleur1 ||
      req.user.isControleur2 ||
      req.user.role === 'rh' ||
      req.user.role === 'admin')
  ) {
    res.status(403);
    throw new Error(
      'Action non autorisée : Les comptes institutionnels (Recruteurs RH, Administrateurs, Membres de la Commission) ne peuvent pas déposer de candidatures aux concours.'
    );
  }

  const {
    offre: offreId,
    niveauEtude,
    specialite,
    diplome,
    mention,
    dateObtention,
    etablissement,
    methodeNotation,
    annee1,
    annee2,
    annee3,
    semestre1,
    semestre2,
    semestre3,
    semestre4,
    semestre5,
    semestre6,
    moyenneOFFPT,
    situationActuelle,
    disponibilite,
    poste,
    experiences,
    controle1,
    controle2,
    isControl1,
    isControl2,
    conforme,
    eligibilite,
    motif,
    dossier,
    releves,
    copieDiplomes,
    attestationsTravail,
  } = req.body;

  // Récupérer l'offre et ses règles de scoring si spécifiée
  let offreDoc = null;
  if (offreId) {
    offreDoc = await Offre.findById(offreId);
  }
  if (!offreDoc && poste) {
    offreDoc = await Offre.findOne({ titre: poste });
  }

  // Vérifier doublon : un utilisateur ne peut postuler qu'une seule fois à la même offre
  let query = { user: req.user._id };
  if (offreDoc) {
    query.offre = offreDoc._id;
  } else if (poste) {
    query.poste = poste;
  }
  const candidatureExists = await Candidature.findOne(query);

  if (candidatureExists) {
    res.status(400);
    throw new Error(`Vous avez déjà postulé à ce poste (${poste || offreDoc?.titre || 'ce concours'})`);
  }

  // Générer un numéro de dossier unique infalsifiable
  const prefix = offreDoc?.entrepriseSigle || 'REC';
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  const numeroDossier = `${prefix}-${new Date().getFullYear()}-${randomSuffix}`;

  const candidature = new Candidature({
    offre: offreDoc?._id || offreId || null,
    entreprise: offreDoc?.entreprise || null,
    numeroDossier,
    niveauEtude,
    specialite,
    diplome,
    mention,
    dateObtention,
    etablissement,
    methodeNotation: methodeNotation || 'Annees',
    annee1,
    annee2,
    annee3,
    semestre1,
    semestre2,
    semestre3,
    semestre4,
    semestre5,
    semestre6,
    moyenneOFFPT,
    situationActuelle,
    disponibilite,
    poste: poste || offreDoc?.titre || 'Poste Officiel',
    experiences: experiences || [],
    controle1,
    controle2,
    isControl1,
    isControl2,
    conforme,
    eligibilite,
    motif,
    dossier,
    releves,
    copieDiplomes,
    attestationsTravail,
    user: req.user._id,
  });

  const user = await User.findById(req.user._id);

  // Moteur de Scoring Dynamique (Multi-Entreprises & Multi-Barèmes)
  if (offreDoc && offreDoc.scoringRules) {
    try {
      const scoreResult = calculateDynamicScore(
        candidature,
        user,
        offreDoc.scoringRules
      );
      candidature.scoreTotal = scoreResult.scoreTotal;
      candidature.scoreAge = scoreResult.scoreAge;
      candidature.scoreNote = scoreResult.scoreNote;
      candidature.scoreMention = scoreResult.scoreMention;
      candidature.scoreExperience = scoreResult.scoreExperience;
      candidature.scoreDiplome = scoreResult.scoreDiplome;
      candidature.scoreExperienceBancaire = scoreResult.scoreExperience; // rétrocompatibilité
      candidature.scoreDetails = scoreResult.details;
    } catch (scoreErr) {
      console.error('Erreur lors du calcul dynamique du score:', scoreErr);
    }
  } else {
    // Fallback scoring legacy si offre sans règles personnalisées
    candidature.scoreNote = controleNote(
      candidature.methodeNotation,
      candidature.niveauEtude,
      candidature.annee1,
      candidature.annee2,
      candidature.annee3,
      candidature.semestre1,
      candidature.semestre2,
      candidature.semestre3,
      candidature.semestre4,
      candidature.semestre5,
      candidature.semestre6,
      candidature.moyenneOFFPT
    );

    candidature.scoreExperience = controleExperience(experiences || []);
    candidature.scoreExperienceBancaire = controleExperienceBancaire(
      experiences || []
    );

    let userScoreAge = Number(user?.scoreAge);
    if (isNaN(userScoreAge) || userScoreAge === 0) {
      userScoreAge = user?.dateNaissance ? controleAge(user.dateNaissance) : 0;
    }

    const sNote = Number(candidature.scoreNote) || 0;
    const sExp = Number(candidature.scoreExperience) || 0;
    const sExpBanc = Number(candidature.scoreExperienceBancaire) || 0;

    candidature.scoreAge = userScoreAge;
    candidature.scoreNote = sNote;
    candidature.scoreExperience = sExp;
    candidature.scoreExperienceBancaire = sExpBanc;
    candidature.scoreTotal = Number(
      (userScoreAge + sExp + sExpBanc + sNote).toFixed(2)
    );
  }

  const createdCandidature = await candidature.save();
  await createdCandidature.populate('user', '-mdp');
  await createdCandidature.populate('offre');
  await createdCandidature.populate('entreprise');

  const isStaff =
    req.user &&
    (req.user.isAdmin ||
      req.user.isMaitreOuvrage ||
      req.user.isControleur1 ||
      req.user.isControleur2);
  const responseData = createdCandidature.toObject();
  if (!isStaff) {
    delete responseData.scoreTotal;
    delete responseData.scoreAge;
    delete responseData.scoreNote;
    delete responseData.scoreMention;
    delete responseData.scoreExperience;
    delete responseData.scoreDiplome;
    delete responseData.scoreExperienceBancaire;
    delete responseData.scoreDetails;
  }
  res.status(201).json(responseData);
});

//@desc Get candidature by Id
//@route GET /api/candidatures/:id
//@access Private

const getCandidatureById = asyncHandler(async (req, res) => {
  const candidature = await Candidature.findById(req.params.id)
    .populate('user', '-mdp')
    .populate('offre')
    .populate('entreprise');

  // Accès : le candidat à son propre dossier ; l'équipe (admin, RH, contrôleur) aux dossiers de son institution.
  const me = req.user;
  const isOwner = candidature && String((candidature.user && candidature.user._id) || candidature.user) === String(me._id);
  const isTeam = me.isAdmin || me.isMaitreOuvrage || me.isController;
  if (candidature && !isOwner && !(isTeam && sameEntreprise(me, candidature.entreprise))) {
    res.status(404);
    throw new Error('Not Found');
  }

  if (candidature) {
    const isStaff = req.user && (req.user.isAdmin || req.user.isMaitreOuvrage);
    const candidatureObj = candidature.toObject();
    if (!isStaff) {
      delete candidatureObj.scoreTotal;
      delete candidatureObj.scoreAge;
      delete candidatureObj.scoreNote;
      delete candidatureObj.scoreMention;
      delete candidatureObj.scoreExperience;
      delete candidatureObj.scoreDiplome;
      delete candidatureObj.scoreExperienceBancaire;
      delete candidatureObj.scoreDetails;
    }
    res.json(candidatureObj);
  } else {
    res.status(404);
    throw Error('Not Found');
  }
});

//@desc GET logged in user candidatures
//@route GET /api/candidatures/mescandidatures
//@access Private
const getMyCandidatures = asyncHandler(async (req, res) => {
  const isStaff =
    req.user &&
    (req.user.isAdmin ||
      req.user.isMaitreOuvrage ||
      req.user.isControleur1 ||
      req.user.isControleur2);
  let query = Candidature.find({ user: req.user._id });
  if (!isStaff) {
    query = query.select(
      '-scoreTotal -scoreAge -scoreNote -scoreMention -scoreExperience -scoreDiplome -scoreExperienceBancaire -scoreDetails'
    );
  }
  const candidatures = await query
    .populate('offre')
    .populate('entreprise');
  res.json(candidatures);
});

//@desc GET all candidatures
//@route GET /api/candidatures/mescandidatures
//@access Private Admin
const getCandidatures = asyncHandler(async (req, res) => {
  const query = {};
  // Périmètre : un compte rattaché à une institution ne voit qu'elle ; seul un compte
  // sans institution (admin) peut filtrer sur une autre avec ?entreprise=.
  const scope = entrepriseScope(req.user);
  if (scope) query.entreprise = scope;
  else if (req.query.entreprise) query.entreprise = String(req.query.entreprise);
  if (req.query.offre) {
    query.offre = String(req.query.offre);
  }

  const candidatures = await Candidature.find(query)
    .populate('user', '-mdp')
    .populate('offre')
    .populate('entreprise');
  res.json(candidatures);
});

//@desc Update candidatures
//@route PUT /api/candidatures/:id
//@access Private/Admin
// Ce qu'un contrôleur peut écrire : sa décision de contrôle, rien d'autre (ni notes, ni scores).
const CONTROL_FIELDS = ['controle1', 'isControl1', 'conforme', 'dossier', 'controle2', 'isControl2', 'eligibilite', 'motif'];

const updateCandidature = asyncHandler(async (req, res) => {
  const found = await Candidature.findById(req.params.id);
  const candidature = found && sameEntreprise(req.user, found.entreprise) ? found : null;
  if (req.user.isController && !req.user.isAdmin && !req.user.isMaitreOuvrage) {
    req.body = Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => CONTROL_FIELDS.includes(k)));
  }
  if (candidature) {
    candidature.niveauEtude = req.body.niveauEtude || candidature.niveauEtude;
    candidature.specialite = req.body.specialite || candidature.specialite;
    candidature.diplome = req.body.diplome || candidature.diplome;
    candidature.mention = req.body.mention || candidature.mention;
    candidature.dateObtention =
      req.body.dateObtention || candidature.dateObtention;
    candidature.etablissement =
      req.body.etablissement || candidature.etablissement;
    candidature.methodeNotation =
      req.body.methodeNotation || candidature.methodeNotation;
    candidature.annee1 = req.body.annee1 || candidature.annee1;
    candidature.annee2 = req.body.annee2 || candidature.annee2;
    candidature.annee3 = req.body.annee3 || candidature.annee3;
    candidature.semestre1 = req.body.semestre1 || candidature.semestre1;
    candidature.semestre2 = req.body.semestre2 || candidature.semestre2;
    candidature.semestre3 = req.body.semestre3 || candidature.semestre3;
    candidature.semestre4 = req.body.semestre4 || candidature.semestre4;
    candidature.semestre5 = req.body.semestre5 || candidature.semestre5;
    candidature.semestre6 = req.body.semestre6 || candidature.semestre6;
    candidature.moyenneOFFPT =
      req.body.moyenneOFFPT || candidature.moyenneOFFPT;
    candidature.situationActuelle =
      req.body.situationActuelle || candidature.situationActuelle;
    candidature.disponibilite =
      req.body.disponibilite || candidature.disponibilite;
    candidature.conforme = req.body.conforme || candidature.conforme;
    candidature.poste = req.body.poste || candidature.poste;
    candidature.scoreNote = req.body.scoreNote || candidature.scoreNote;
    candidature.scoreExperience =
      req.body.scoreExperience || candidature.scoreExperience;
    candidature.scoreExperienceBancaire =
      req.body.scoreExperienceBancaire || candidature.scoreExperienceBancaire;
    candidature.scoreTotal = req.body.scoreTotal || candidature.scoreTotal;
    candidature.controle1 = req.body.controle1 || candidature.controle1;
    candidature.controle2 = req.body.controle2 || candidature.controle2;
    candidature.isControl1 = req.body.isControl1 || candidature.isControl1;
    candidature.isControl2 = req.body.isControl2 || candidature.isControl2;
    candidature.conforme = req.body.conforme || candidature.conforme;
    candidature.eligibilite = req.body.eligibilite || candidature.eligibilite;
    candidature.motif = req.body.motif || candidature.motif;
    candidature.dossier = req.body.dossier || candidature.dossier;
    candidature.releves = req.body.releves || candidature.releves;
    candidature.copieDiplomes =
      req.body.copieDiplomes || candidature.copieDiplomes;
    candidature.attestationsTravail =
      req.body.attestationsTravail || candidature.attestationsTravail;

    const updatedCandidature = await candidature.save();

    res.json({
      _id: updatedCandidature._id,
      niveauEtude: updatedCandidature.niveauEtude,
      specialite: updatedCandidature.specialite,
      diplome: updatedCandidature.diplome,
      mention: updatedCandidature.mention,
      dateObtention: updatedCandidature.dateObtention,
      etablissement: updatedCandidature.etablissement,
      methodeNotation: updatedCandidature.methodeNotation,
      annee1: updatedCandidature.annee1,
      annee2: updatedCandidature.annee2,
      annee3: updatedCandidature.annee3,
      semestre1: updatedCandidature.semestre1,
      semestre2: updatedCandidature.semestre2,
      semestre3: updatedCandidature.semestre3,
      semestre4: updatedCandidature.semestre4,
      semestre5: updatedCandidature.semestre5,
      semestre6: updatedCandidature.semestre6,
      moyenneOFFPT: updatedCandidature.moyenneOFFPT,
      situationActuelle: updatedCandidature.situationActuelle,
      disponibilite: updatedCandidature.disponibilite,
      conforme: updatedCandidature.conforme,
      poste: updatedCandidature.poste,
      scoreNote: updatedCandidature.scoreNote,
      scoreExperience: updatedCandidature.scoreExperience,
      scoreExperienceBancaire: updatedCandidature.scoreExperienceBancaire,
      scoreTotal: updatedCandidature.scoreTotal,
      controle1: updatedCandidature.controle1,
      controle2: updatedCandidature.controle2,
      isControl1: updatedCandidature.isControl1,
      isControl2: updatedCandidature.isControl2,
      conforme: updatedCandidature.conforme,
      eligibilite: updatedCandidature.eligibilite,
      motif: updatedCandidature.motif,
      dossier: updatedCandidature.dossier,
      releves: updatedCandidature.releves,
      copieDiplomes: updatedCandidature.copieDiplomes,
      attestationsTravail: updatedCandidature.attestationsTravail,
    });
  } else {
    res.status(404);
    throw new Error('User not found');
  }
});

//@desc GET logged in controller candidatures (Premier Contrôle)
//@route GET /api/candidatures/controlleurs/list
//@access Private
const getControllerCandidatures = asyncHandler(async (req, res) => {
  const controllerName = `${req.user.prenom} ${req.user.nom}`;
  const query = {
    $or: [
      { controle1: controllerName },
      { isControl1: false },
      { controle1: null },
      { controle1: '' },
      { controle1: { $exists: false } },
    ],
  };

  // Périmètre : un compte rattaché à une institution ne voit qu'elle ; seul un compte
  // sans institution (admin) peut filtrer sur une autre avec ?entreprise=.
  const scope = entrepriseScope(req.user);
  if (scope) query.entreprise = scope;
  else if (req.query.entreprise) query.entreprise = String(req.query.entreprise);
  if (req.query.offre) {
    query.offre = String(req.query.offre);
  }

  const candidatures = await Candidature.find(query)
    .populate('user', '-mdp')
    .populate('offre')
    .populate('entreprise');
  res.json(candidatures);
});

//@desc GET logged in controller candidatures (Deuxième Contrôle)
//@route GET /api/candidatures/controlleurs/list/2
//@access Private
const getControllerCandidatures2 = asyncHandler(async (req, res) => {
  const controllerName = `${req.user.prenom} ${req.user.nom}`;
  const query = {
    isControl1: true,
    $or: [
      { controle2: controllerName },
      { isControl2: false },
      { controle2: null },
      { controle2: '' },
      { controle2: { $exists: false } },
    ],
  };

  // Périmètre : un compte rattaché à une institution ne voit qu'elle ; seul un compte
  // sans institution (admin) peut filtrer sur une autre avec ?entreprise=.
  const scope = entrepriseScope(req.user);
  if (scope) query.entreprise = scope;
  else if (req.query.entreprise) query.entreprise = String(req.query.entreprise);
  if (req.query.offre) {
    query.offre = String(req.query.offre);
  }

  const candidatures = await Candidature.find(query)
    .populate('user', '-mdp')
    .populate('offre')
    .populate('entreprise');
  res.json(candidatures);
});

export {
  addCandidature,
  getCandidatureById,
  getMyCandidatures,
  getCandidatures,
  updateCandidature,
  getControllerCandidatures,
  getControllerCandidatures2,
};
