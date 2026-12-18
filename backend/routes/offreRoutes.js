import express from 'express';
import {
  getOffres,
  getOffreById,
  createOffre,
  deleteOffre,
  updateOffre,
} from '../controllers/offreControllers.js';
import { protect } from '../middleware/authMiddleware.js';
import { staff } from '../middleware/staffMiddleware.js';

const router = express.Router();

// Publier / modifier / supprimer : administrateur ou RH (dans son institution), pas les contrôleurs.
router.route('/').get(getOffres).post(protect, staff, createOffre);
router
  .route('/:id')
  .get(getOffreById)
  .delete(protect, staff, deleteOffre)
  .put(protect, staff, updateOffre);

export default router;
