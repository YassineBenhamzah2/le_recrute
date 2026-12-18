import express from 'express';
import {
  authUser,
  getUserProfile,
  getUsers,
  registerUser,
  updateUser,
  updateUserProfile,
} from '../controllers/userControllers.js';

import { admin, protect, strictAdmin } from '../middleware/authMiddleware.js';
import { loginLimiter } from '../middleware/loginLimiter.js';

const router = express.Router();

router.route('/').get(protect, strictAdmin, getUsers);

router.route('/register').post(registerUser);

router.route('/login').post(loginLimiter, authUser);

router
  .route('/profile')
  .get(protect, getUserProfile)
  .put(protect, updateUserProfile);

// Réservé aux administrateurs : le contrôleur refuse aussi les RH et contrôleurs (voir updateUser).
router.route('/:id').put(protect, admin, updateUser);

// router.route('/forgotpassword').post(forgotPassword);
// router.put('/resetpassword/:resetToken', resetPassword);

export default router;
