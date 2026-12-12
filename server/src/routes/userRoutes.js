import { Router } from 'express';
import {
  getStaffDirectory,
  getAllUsers,
  createUserByAdmin,
  updateUserByAdmin,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRoles, requireStaff } from '../middleware/roleMiddleware.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.use(protect);

router.get('/staff', requireStaff, getStaffDirectory);
router.get('/', requireRoles(ROLES.ADMIN, ROLES.PRINCIPAL), getAllUsers);
router.post('/', requireRoles(ROLES.ADMIN), createUserByAdmin);
router.patch('/:id', requireRoles(ROLES.ADMIN), updateUserByAdmin);

export default router;
