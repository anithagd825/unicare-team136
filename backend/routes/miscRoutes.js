const express = require('express');
const { body } = require('express-validator');
const miscController = require('../controllers/miscController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { validateRequest } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.get('/faqs', asyncHandler(miscController.listFaqs));
router.post('/faqs', authenticate, authorizeRoles(ROLES.PRINCIPAL), asyncHandler(miscController.createFaq));

router.get('/settings', authenticate, authorizeRoles(ROLES.PRINCIPAL), asyncHandler(miscController.listSettings));
router.put('/settings', authenticate, authorizeRoles(ROLES.PRINCIPAL), asyncHandler(miscController.upsertSetting));

router.post(
  '/contact',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('subject').trim().notEmpty().withMessage('Subject is required'),
    body('message').trim().isLength({ min: 10 }).withMessage('Message must be at least 10 characters'),
    validateRequest,
  ],
  asyncHandler(miscController.submitContact)
);

module.exports = router;
