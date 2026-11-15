import asyncHandler from 'express-async-handler';
import Contenu from '../models/contenuModel.js';

const CLES = ['site', 'accueil', 'medias'];

// @desc  Lire un bloc de contenu (public : le site l'affiche)
// @route GET /api/cms/:cle
const getContenu = asyncHandler(async (req, res) => {
  const doc = await Contenu.findOne({ cle: req.params.cle });
  res.json({ cle: req.params.cle, data: doc ? doc.data : {}, updatedAt: doc ? doc.updatedAt : null });
});

// @desc  Enregistrer un bloc de contenu
// @route PUT /api/cms/:cle  (admin / RH)
const putContenu = asyncHandler(async (req, res) => {
  const { cle } = req.params;
  if (!CLES.includes(cle)) {
    res.status(400);
    throw new Error('Bloc de contenu inconnu.');
  }
  const data = req.body && typeof req.body.data === 'object' && req.body.data ? req.body.data : {};
  const doc = await Contenu.findOneAndUpdate(
    { cle },
    { cle, data, majPar: req.user._id },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  res.json({ cle, data: doc.data, updatedAt: doc.updatedAt });
});

// @desc  Téléverser une image ou une vidéo pour le site
// @route POST /api/cms/media  (admin / RH)
const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('Aucun fichier reçu.');
  }
  res.status(201).json({ url: `/uploads/${req.file.filename}`, type: req.file.mimetype, size: req.file.size });
});

export { getContenu, putContenu, uploadMedia };
