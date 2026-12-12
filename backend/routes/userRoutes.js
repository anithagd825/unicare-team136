const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { validateRequest } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES, ALL_STAFF_ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

router.get('/staff', authorizeRoles(...ALL_STAFF_ROLES), asyncHandler(userController.listAssignableStaff));
router.get('/', authorizeRoles(ROLES.PRINCIPAL), asyncHandler(userController.listUsers));

router.post(
  '/',
  authorizeRoles(ROLES.PRINCIPAL),
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('role').isIn(Object.values(ROLES)).withMessage('Invalid role'),
    validateRequest,
  ],
  asyncHandler(userController.createUser)
);

router.patch('/:id', authorizeRoles(ROLES.PRINCIPAL), asyncHandler(userController.updateUser));

module.exports = router;
