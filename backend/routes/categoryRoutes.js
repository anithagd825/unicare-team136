const express = require('express');
const { body } = require('express-validator');
const categoryController = require('../controllers/categoryController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { validateRequest } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.get('/', asyncHandler(categoryController.listCategories));

router.post(
  '/',
  authenticate,
  authorizeRoles(ROLES.PRINCIPAL),
  [body('name').trim().notEmpty().withMessage('Category name is required'), validateRequest],
  asyncHandler(categoryController.createCategory)
);

router.patch('/:id', authenticate, authorizeRoles(ROLES.PRINCIPAL), asyncHandler(categoryController.updateCategory));

module.exports = router;
