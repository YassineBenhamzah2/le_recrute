// Accès « équipe » pour les modules CMS / TMS / LMS : administrateur ou RH (maître d'ouvrage).
// Plus strict que `admin` (qui laisse aussi passer les contrôleurs).
const staff = (req, res, next) => {
  if (req.user && (req.user.isAdmin || req.user.isMaitreOuvrage)) return next();
  res.status(403);
  throw new Error("Cette action est réservée à l'administration et aux RH.");
};

const isStaff = (user) => !!(user && (user.isAdmin || user.isMaitreOuvrage));

// Périmètre : un RH ne voit que son institution ; l'administrateur voit tout.
const scopeFilter = (user) =>
  user && !user.isAdmin && user.isMaitreOuvrage && user.entreprise ? { entreprise: user.entreprise } : {};

export { staff, isStaff, scopeFilter };
