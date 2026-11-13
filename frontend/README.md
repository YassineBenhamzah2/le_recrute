# Méritia — frontend (Next.js 16 · React 19 · TypeScript · Tailwind v4)

Nouveau frontend de la plateforme de recrutement public, branché **sans modification** sur le backend Express/MongoDB existant (`backend/` du dépôt `le_recrute`).

> « Méritia » est un nom de travail. Le nom apparaît dans `src/components/Logo.tsx`, `src/app/layout.tsx`, `src/app/icon.svg` et `brand/`.

## Démarrer

```bash
npm install
cp .env.example .env.local

# 1) Avec le vrai backend (le backend tourne sur :5002, comme aujourd'hui)
npm run dev            # http://localhost:3000 — /api et /uploads sont relayés vers BACKEND_URL

# 2) Démo sans backend (données d'exemple dans le navigateur, 4 comptes de test)
npm run dev:demo
```

Comptes de démonstration (mode démo uniquement, mot de passe `demo1234`) : `candidat@demo.ma`, `rh@demo.ma`, `controle@demo.ma`, `admin@demo.ma`.

Production : `npm run build && npm start`. Derrière nginx, servez Next sur `:3000` et gardez `/api` et `/uploads` vers Express, ou laissez Next relayer (rewrites dans `next.config.ts`).

## Pages

| Route | Rôle | Endpoints utilisés |
|---|---|---|
| `/` | Public · héros WebGL, concours qui ferment, simulateur, parcours, FAQ | `GET /api/offres`, `GET /api/entreprises` |
| `/concours`, `/concours/[id]` | Public · catalogue filtrable, fiche, barème, compte à rebours | `GET /api/offres`, `GET /api/offres/:id` |
| `/simulateur` | Public · score au barème (moteur porté à l'identique depuis `dynamicScoringEngine.js`) | — |
| `/institutions` | Public | `GET /api/entreprises` |
| `/connexion`, `/inscription` | Public | `POST /api/users/login`, `POST /api/users/register` |
| `/espace`, `/espace/profil` | Candidat | `GET/PUT /api/users/profile`, `GET /api/candidatures/mescandidatures` |
| `/postuler/[id]` | Candidat · dépôt en 4 étapes, brouillon auto | `PUT /api/users/profile`, `POST /api/upload`, `POST /api/candidatures` |
| `/espace/candidatures/[id]` | Candidat · suivi + accusé imprimable avec QR | `GET /api/candidatures/:id` |
| `/console` | Admin, RH, contrôleur | `GET /api/candidatures`, `GET /api/offres` |
| `/console/candidatures` | Admin, RH · tri par score, export CSV, dossier, décision | `GET /api/candidatures`, `PUT /api/candidatures/:id` |
| `/console/controle` | Admin, contrôleur · files contrôle 1 et 2 | `GET /api/candidatures/controlleurs/list(/2)`, `PUT /api/candidatures/:id` |
| `/console/concours` | Admin, RH · publication + éditeur de barème | `POST/PUT/DELETE /api/offres` |
| `/console/institutions` | Admin · marque, accusé, compte RH | `GET/POST/PUT /api/entreprises` |
| `/console/utilisateurs` | Admin · attribution des rôles | `GET /api/users`, `PUT /api/users/:id` |

La session reste dans `localStorage.userInfo` (même clé que l'ancien frontend).

## Structure

```
src/app/(site)        pages publiques (Lenis + GSAP)
src/app/(auth)        connexion, inscription
src/app/(candidat)    espace candidat + dépôt
src/app/(console)     console institution / commission
src/components        ui/, site/, app/, Logo
src/lib               api (client + mode démo), scoring (moteur), types (= modèles Mongoose), auth, status
brand/                logo clair / sombre (PNG) + symbole SVG
```

## Remarques sur le backend (non modifié)

- `POST /api/users/register` accepte `isAdmin`, `isController`, `isMaitreOuvrage` venant du client : n'importe qui peut s'inscrire administrateur.
- `PUT /api/users/:id` n'exige qu'une connexion : un candidat peut se donner un rôle, sur n'importe quel compte.
- `GET /api/candidatures/:id` ne vérifie pas que le dossier appartient au demandeur.
- `JWT_SECRET` a une valeur de repli codée en dur dans `server.js`.
- Les mises à jour utilisent `req.body.x || ancienne valeur` : on ne peut pas effacer un motif ou repasser un contrôle à « non fait ».
- Les libellés des codes NENA / NEA / NED / NEP et NEP-* sont une interprétation (`src/lib/status.ts`) : à valider avec la commission.
