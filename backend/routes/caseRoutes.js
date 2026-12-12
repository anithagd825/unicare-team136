const express = require('express');
const { body } = require('express-validator');
const caseController = require('../controllers/caseController');
const commentController = require('../controllers/commentController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { validateRequest } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES, ALL_STAFF_ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

router.get('/', asyncHandler(caseController.listCases));

router.post(
  '/',
  authorizeRoles(ROLES.STUDENT),
  [
    body('title').trim().isLength({ min: 4 }).withMessage('Case title must be at least 4 characters'),
    body('description').trim().isLength({ min: 10 }).withMessage('Case description must be at least 10 characters'),
    validateRequest,
  ],
  asyncHandler(caseController.createCase)
);

router.get('/:id', asyncHandler(caseController.getCaseById));

router.patch('/:id', authorizeRoles(...ALL_STAFF_ROLES), asyncHandler(caseController.updateCase));

router.post(
  '/:id/assign',
  authorizeRoles(ROLES.HOD, ROLES.PRINCIPAL, ROLES.ADMINISTRATION, ROLES.COUNSELLOR),
  [body('staffId').notEmpty().withMessage('Staff ID is required'), validateRequest],
  asyncHandler(caseController.assignStaff)
);

router.post(
  '/:id/approve-resolution',
  authorizeRoles(ROLES.HOD, ROLES.PRINCIPAL, ROLES.COUNSELLOR),
  asyncHandler(caseController.approveResolution)
);

router.post(
  '/:id/collaborate',
  authorizeRoles(...ALL_STAFF_ROLES),
  [body('departmentId').notEmpty().withMessage('Target department is required'), validateRequest],
  asyncHandler(caseController.requestDepartmentCollaboration)
);

router.post(
  '/:id/related',
  authorizeRoles(...ALL_STAFF_ROLES),
  [body('targetCaseId').notEmpty().withMessage('Target case ID is required'), validateRequest],
  asyncHandler(caseController.linkRelatedCase)
);

router.post(
  '/:id/feedback',
  authorizeRoles(ROLES.STUDENT),
  [body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'), validateRequest],
  asyncHandler(caseController.submitFeedback)
);

router.post(
  '/:caseId/comments',
  [body('content').trim().notEmpty().withMessage('Comment cannot be empty'), validateRequest],
  asyncHandler(commentController.addComment)
);

module.exports = router;
