import express from 'express';
import dotenv from 'dotenv';
import colors from 'colors';
import morgan from 'morgan';
import connectDB from './config/db.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import 'moment/locale/fr.js';
import path from 'path';
import fs from 'fs';
import cors from 'cors';
import { uploadsGuard } from './middleware/uploadsGuard.js';

import userRoutes from './routes/userRoutes.js';
import candidatureRoutes from './routes/candidatureRoutes.js';
import offreRoutes from './routes/offreRoutes.js';
import entrepriseRoutes from './routes/entrepriseRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import cmsRoutes from './routes/cmsRoutes.js';
import formationRoutes from './routes/formationRoutes.js';
import coursRoutes from './routes/coursRoutes.js';

//Load the env variables
dotenv.config();
dotenv.config({ path: path.resolve('backend', '.env') });
// Pas de secret par défaut : sans JWT_SECRET, n'importe qui pourrait forger un jeton.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('JWT_SECRET manquant ou trop court (16 caractères minimum). Définissez-le dans .env. Arrêt du serveur.');
  process.exit(1);
}

//connect the database
connectDB();

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/users', userRoutes);
app.use('/api/candidatures', candidatureRoutes);
app.use('/api/offres', offreRoutes);
app.use('/api/entreprises', entrepriseRoutes);
app.use('/api/upload', uploadRoutes);
// Modules ajoutés : CMS (contenu du site), TMS (formations présentielles), LMS (cours en ligne)
app.use('/api/cms', cmsRoutes);
app.use('/api/formations', formationRoutes);
app.use('/api/cours', coursRoutes);

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

const __dirname = path.resolve();

// Configuration avancée pour servir les fichiers téléversés (PDF & Images) avec affichage inline
const staticUploadOptions = {
  setHeaders: (res, filePath) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    const lower = filePath.toLowerCase();
    if (lower.endsWith('.pdf')) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline; filename="' + path.basename(filePath) + '"');
    } else if (lower.endsWith('.png')) {
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Disposition', 'inline');
    } else if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Content-Disposition', 'inline');
    }
  },
};

// Pièces des candidats : contrôle d'accès avant de servir le fichier (médias du site et logos restent publics).
app.use('/uploads', uploadsGuard);
app.use('/uploads', express.static(path.join(__dirname, '/uploads'), staticUploadOptions));
app.use('/uploads', express.static(path.join(__dirname, 'backend', 'uploads'), staticUploadOptions));
app.use('/uploads', express.static(path.join(__dirname, 'frontend', 'public', 'uploads'), staticUploadOptions));
app.use('/images', express.static(path.join(__dirname, '../frontend/public/images')));
app.use('/images', express.static(path.join(__dirname, 'frontend', 'public', 'images')));
app.use('/assets', express.static(path.join(__dirname, '../frontend/public/assets')));
app.use('/assets', express.static(path.join(__dirname, 'frontend', 'public', 'assets')));

// Service direct du Worker PDF (garantit un chargement sans faille quel que soit le port ou l'hôte)
app.get('/pdf.worker.min.js', (req, res) => {
  const candidates = [
    path.join(__dirname, 'frontend', 'public', 'pdf.worker.min.js'),
    path.join(__dirname, 'frontend', 'build', 'pdf.worker.min.js'),
    path.join(__dirname, 'uploads', 'pdf.worker.min.js'),
    path.join(__dirname, 'frontend', 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.min.js'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) {
      res.setHeader('Content-Type', 'application/javascript');
      res.setHeader('Access-Control-Allow-Origin', '*');
      return res.sendFile(c);
    }
  }
  res.status(404).send('Worker not found');
});


const frontendBuild = path.join(__dirname, 'frontend', 'build', 'index.html');
const frontendBuildAlt = path.join(__dirname, '../frontend/build', 'index.html');

if (process.env.NODE_ENV === 'production' && (fs.existsSync(frontendBuild) || fs.existsSync(frontendBuildAlt))) {
  const buildDir = fs.existsSync(frontendBuild) ? path.join(__dirname, 'frontend', 'build') : path.join(__dirname, '../frontend', 'build');
  app.use(express.static(buildDir));
  app.get('*', (req, res) =>
    res.sendFile(path.join(buildDir, 'index.html'))
  );
} else {
  app.get('/', (req, res) => {
    res.json({ status: 'success', message: 'API Recrutement is running....' });
  });
}

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5002;
const HOST = process.env.HOST || '127.0.0.1';

app.listen(PORT, HOST, () => {
  console.log(
    `Server is running in ${process.env.NODE_ENV} mode in port ${PORT}`.yellow
      .bold
  );
});
