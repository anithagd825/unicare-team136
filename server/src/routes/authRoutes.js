import { Router } from 'express';
import {
  registerStudent,
  login,
  getMe,
  updateMe,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/register', registerStudent);
router.post('/login', login);
router.get('/me', protect, getMe);
router.patch('/me', protect, updateMe);

export default router;
