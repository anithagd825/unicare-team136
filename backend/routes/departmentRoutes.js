const express = require('express');
const { body } = require('express-validator');
const departmentController = require('../controllers/departmentController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { validateRequest } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.get('/', asyncHandler(departmentController.listDepartments));

router.post(
  '/',
  authenticate,
  authorizeRoles(ROLES.PRINCIPAL),
  [
    body('name').trim().notEmpty().withMessage('Department name is required'),
    body('code').trim().notEmpty().withMessage('Department code is required'),
    validateRequest,
  ],
  asyncHandler(departmentController.createDepartment)
);

router.patch('/:id', authenticate, authorizeRoles(ROLES.PRINCIPAL), asyncHandler(departmentController.updateDepartment));

module.exports = router;
