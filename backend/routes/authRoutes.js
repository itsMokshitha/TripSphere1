import { Router } from 'express';
import {
  register,
  login,
  logout,
  me,
  adminStatus,
  claimAdmin,
} from '../controllers/authController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', authMiddleware, me);
router.get('/admin-status', adminStatus);
router.post('/claim-admin', claimAdmin);

export default router;
