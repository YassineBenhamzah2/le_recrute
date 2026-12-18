import express from 'express';
import {
  getEntreprises,
  getEntrepriseById,
  createEntreprise,
  updateEntreprise,
} from '../controllers/entrepriseControllers.js';
import { protect, strictAdmin } from '../middleware/authMiddleware.js';
import { staff } from '../middleware/staffMiddleware.js';

const router = express.Router();

// Créer une institution : administrateur. Modifier : administrateur, ou RH pour la sienne.
router.route('/').get(getEntreprises).post(protect, strictAdmin, createEntreprise);
router.route('/:id').get(getEntrepriseById).put(protect, staff, updateEntreprise);

export default router;
