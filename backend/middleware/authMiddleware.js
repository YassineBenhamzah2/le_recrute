import jwt from 'jsonwebtoken';
import asyncHandler from 'express-async-handler';
import User from '../models/userModel.js';

const protect = asyncHandler(async (req, res, next) => {
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      req.user = await User.findById(decoded.id).select('-mdp');
    } catch (error) {
      res.status(401);
      throw new Error('Not authorized, token failed');
    }
  }

  if (!token) {
    res.status(401);
    throw new Error('Not authorized, no token');
  }
  if (!req.user) {
    // jeton valide mais compte supprimé
    res.status(401);
    throw new Error('Not authorized, token failed');
  }

  next();
});

const admin = (req, res, next) => {
  if (
    req.user &&
    (req.user.isAdmin ||
      req.user.isMaitreOuvrage ||
      req.user.isController ||
      req.user.isControleur ||
      req.user.isControleur1 ||
      req.user.isControleur2)
  ) {
    next();
  } else {
    res.status(401);
    throw new Error('Not Authorized as an admin');
  }
};

// Administrateur au sens strict (le middleware `admin` laisse aussi passer RH et contrôleurs).
const strictAdmin = (req, res, next) => {
  if (req.user && req.user.isAdmin) return next();
  res.status(403);
  throw new Error('Cette action est réservée aux administrateurs.');
};

// Files de contrôle : contrôleurs et administrateurs uniquement.
const controllerOnly = (req, res, next) => {
  if (req.user && (req.user.isController || req.user.isAdmin)) return next();
  res.status(403);
  throw new Error('Cette action est réservée aux contrôleurs.');
};

// Périmètre d'un compte : null = toutes les institutions (admin, ou compte sans institution),
// sinon l'id de son institution. Un paramètre ?entreprise= ne peut pas l'élargir.
const entrepriseScope = (user) => (!user || user.isAdmin || !user.entreprise ? null : String(user.entreprise._id || user.entreprise));
const sameEntreprise = (user, ent) => {
  const scope = entrepriseScope(user);
  return !scope || String((ent && ent._id) || ent || '') === scope;
};

export { protect, admin, strictAdmin, controllerOnly, entrepriseScope, sameEntreprise };
