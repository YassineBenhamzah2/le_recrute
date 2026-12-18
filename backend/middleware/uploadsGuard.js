import path from 'path';
import jwt from 'jsonwebtoken';
import asyncHandler from 'express-async-handler';
import User from '../models/userModel.js';
import Candidature from '../models/candidatureModel.js';
import Offre from '../models/offreModel.js';
import Entreprise from '../models/entrepriseModel.js';
import { sameEntreprise } from './authMiddleware.js';

/**
 * Contrôle d'accès des fichiers téléversés (/uploads/...).
 *
 * Publics : médias du site (cms_…), PDF des concours, logos des institutions.
 * Privés (pièces des candidats : CIN, relevés, diplômes, attestations) :
 *   - le propriétaire du fichier (préfixe u<id>_ ou fichier rattaché à son compte / ses dossiers) ;
 *   - l'administrateur ;
 *   - RH et contrôleurs, pour les dossiers de leur institution.
 * Le jeton vient de l'en-tête Authorization, ou de ?t= / ?token= (pour <iframe>, <img> et les liens « Ouvrir »).
 */
const deny = (res, status, message) => res.status(status).json({ message });
// champs qui portent des pièces (comparaison exacte avec l'URL, jamais par expression régulière)
const CAND_FIELDS = ['releves', 'copieDiplomes', 'attestationsTravail', 'copieCNI', 'copieCNIVerso'];
const USER_FIELDS = ['copieCNI', 'copieCNIVerso', 'residence'];

export const uploadsGuard = asyncHandler(async (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return deny(res, 405, 'Méthode non autorisée.');
  let name;
  try { name = path.basename(decodeURIComponent(req.path)); } catch { return deny(res, 400, 'Chemin invalide.'); }
  if (!name || name.startsWith('.')) return deny(res, 404, 'Fichier introuvable.');
  const url = `/uploads/${name}`;

  // 1. fichiers publics
  if (name.startsWith('cms_')) return next();
  if ((await Offre.exists({ pdfUrl: url })) || (await Entreprise.exists({ $or: [{ logo: url }, { logoRecu: url }] }))) return next();

  // 2. identifier la personne
  const header = req.headers.authorization || '';
  const q = typeof req.query.t === 'string' ? req.query.t : typeof req.query.token === 'string' ? req.query.token : '';
  const raw = header.startsWith('Bearer ') ? header.slice(7) : q;
  if (!raw) return deny(res, 401, 'Connectez-vous pour ouvrir ce document.');
  let user = null;
  try {
    const { id } = jwt.verify(raw, process.env.JWT_SECRET);
    user = await User.findById(id).select('_id isAdmin isController isMaitreOuvrage entreprise copieCNI copieCNIVerso residence');
  } catch { /* jeton invalide */ }
  if (!user) return deny(res, 401, 'Votre session a expiré. Reconnectez-vous.');

  // 3. qui peut l'ouvrir
  if (user.isAdmin) return next();
  // propriétaire : préfixe u<id>_ (dev) ou segment _u<id>_ (fichiers téléversés par l'ancienne version)
  if (name.startsWith(`u${user._id}_`) || name.includes(`_u${user._id}_`)) return next();
  if ([user.copieCNI, user.copieCNIVerso, user.residence].includes(url)) return next();

  const docs = await Candidature.find({ $or: CAND_FIELDS.map((f) => ({ [f]: url })) }).select('user entreprise');
  if (docs.some((c) => String(c.user) === String(user._id))) return next();

  if (user.isController || user.isMaitreOuvrage) {
    if (docs.some((c) => sameEntreprise(user, c.entreprise))) return next();
    // copie de CIN d'un candidat : visible si ce candidat a un dossier dans l'institution
    const owners = await User.find({ $or: USER_FIELDS.map((f) => ({ [f]: url })) }).select('_id');
    if (owners.length) {
      const theirs = await Candidature.find({ user: { $in: owners.map((o) => o._id) } }).select('entreprise');
      if (theirs.some((c) => sameEntreprise(user, c.entreprise))) return next();
    }
  }
  return deny(res, 403, "Vous n'avez pas accès à ce document.");
});
