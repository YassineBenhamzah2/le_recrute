import express from 'express';
import {
  getCours, getCoursById, createCours, updateCours, deleteCours,
  getMaProgression, terminerLecon, passerQuiz, mesProgressions, suivi,
} from '../controllers/coursControllers.js';
import { protect } from '../middleware/authMiddleware.js';
import { staff } from '../middleware/staffMiddleware.js';

const router = express.Router();

router.get('/mes-progressions', protect, mesProgressions);
router.get('/suivi', protect, staff, suivi);
router.route('/').get(protect, getCours).post(protect, staff, createCours);
router.route('/:id').get(protect, getCoursById).put(protect, staff, updateCours).delete(protect, staff, deleteCours);
router.get('/:id/progression', protect, getMaProgression);
router.post('/:id/lecons/:lid/terminer', protect, terminerLecon);
router.post('/:id/quiz', protect, passerQuiz);

export default router;
