const express = require('express');
const documentController = require('../controllers/documentController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { upload } = require('../middleware/upload');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES, ALL_STAFF_ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

router.get(
  '/verification',
  authorizeRoles(ROLES.ADMINISTRATION, ROLES.PRINCIPAL, ROLES.HOD, ROLES.FACULTY),
  asyncHandler(documentController.listDocumentsForVerification)
);

router.post(
  '/case/:caseId',
  upload.array('files', 5),
  asyncHandler(documentController.uploadDocuments)
);

router.patch(
  '/:id/verify',
  authorizeRoles(ROLES.ADMINISTRATION, ROLES.HOD, ROLES.PRINCIPAL, ROLES.FACULTY),
  asyncHandler(documentController.verifyDocument)
);

router.get('/:id/download', asyncHandler(documentController.downloadDocument));

module.exports = router;
