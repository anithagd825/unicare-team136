const express = require('express');
const { body } = require('express-validator');
const followUpController = require('../controllers/followUpController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { validateRequest } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const { ALL_STAFF_ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

router.get('/', asyncHandler(followUpController.listFollowUps));

router.post(
  '/',
  authorizeRoles(...ALL_STAFF_ROLES),
  [
    body('caseId').notEmpty().withMessage('Case ID is required'),
    body('scheduledFor').isISO8601().withMessage('Valid follow-up date is required'),
    body('topic').trim().notEmpty().withMessage('Follow-up topic is required'),
    validateRequest,
  ],
  asyncHandler(followUpController.createFollowUp)
);

router.patch('/:id', authorizeRoles(...ALL_STAFF_ROLES), asyncHandler(followUpController.updateFollowUp));

module.exports = router;
