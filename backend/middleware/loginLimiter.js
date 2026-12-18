// Limite des tentatives de connexion (force brute), sans dépendance externe.
// Compte les ÉCHECS : 8 par adresse email et 40 par adresse IP sur 15 minutes.
// Une connexion réussie remet le compteur de l'email à zéro.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_EMAIL = 8;
const MAX_PER_IP = 40;
const fails = new Map(); // clé → { n, until }

// X-Real-IP est posé par nginx ($remote_addr) et ne peut pas être forgé par le client,
// contrairement au premier élément de X-Forwarded-For.
const ipOf = (req) => String(req.headers['x-real-ip'] || '').trim() || req.socket.remoteAddress || '?';
const hit = (key) => {
  const now = Date.now();
  const e = fails.get(key);
  if (!e || e.until < now) fails.set(key, { n: 1, until: now + WINDOW_MS });
  else e.n += 1;
};
const blocked = (key, max) => {
  const e = fails.get(key);
  return e && e.until > Date.now() && e.n >= max ? e.until : 0;
};

// ménage périodique pour que la table ne grossisse pas
setInterval(() => {
  const now = Date.now();
  for (const [k, e] of fails) if (e.until < now) fails.delete(k);
}, WINDOW_MS).unref();

export const loginLimiter = (req, res, next) => {
  const email = `e:${String((req.body && req.body.email) || '').trim().toLowerCase()}`;
  const ip = `i:${ipOf(req)}`;
  const until = blocked(email, MAX_PER_EMAIL) || blocked(ip, MAX_PER_IP);
  if (until) {
    const min = Math.ceil((until - Date.now()) / 60000);
    res.setHeader('Retry-After', String(Math.ceil((until - Date.now()) / 1000)));
    return res.status(429).json({ message: `Trop de tentatives de connexion. Réessayez dans ${min} minute${min > 1 ? 's' : ''}.` });
  }
  res.on('finish', () => {
    if (res.statusCode === 401) { hit(email); hit(ip); }
    else if (res.statusCode < 400) fails.delete(email);
  });
  next();
};
