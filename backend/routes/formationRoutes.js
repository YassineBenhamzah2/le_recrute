import express from 'express';
import {
  getFormations, getFormation, createFormation, updateFormation, deleteFormation,
  addSession, updateSession, deleteSession, addParticipant, updateParticipant, deleteParticipant, mesSessions,
} from '../controllers/formationControllers.js';
import { protect } from '../middleware/authMiddleware.js';
import { staff } from '../middleware/staffMiddleware.js';

const router = express.Router();

router.get('/mes-sessions', protect, mesSessions);
router.route('/').get(protect, staff, getFormations).post(protect, staff, createFormation);
router.route('/:id').get(protect, staff, getFormation).put(protect, staff, updateFormation).delete(protect, staff, deleteFormation);
router.post('/:id/sessions', protect, staff, addSession);
router.route('/:id/sessions/:sid').put(protect, staff, updateSession).delete(protect, staff, deleteSession);
router.post('/:id/sessions/:sid/participants', protect, staff, addParticipant);
router.route('/:id/sessions/:sid/participants/:pid').put(protect, staff, updateParticipant).delete(protect, staff, deleteParticipant);

export default router;
