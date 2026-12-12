const express = require('express');
const aiController = require('../controllers/aiController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { asyncHandler } = require('../middleware/errorHandler');
const { ALL_STAFF_ROLES } = require('../config/constants');

const router = express.Router();

router.get('/status', asyncHandler(aiController.status));
router.post('/assistant', asyncHandler(aiController.assistantChat));

router.use(authenticate);

router.post('/classify', asyncHandler(aiController.classify));
router.post('/detect-priority', asyncHandler(aiController.detectPriority));
router.post('/recommend-department', asyncHandler(aiController.recommendDepartment));
router.get('/summarize/:caseId', asyncHandler(aiController.summarizeCase));
router.get('/predictive-monitoring', authorizeRoles(...ALL_STAFF_ROLES), asyncHandler(aiController.predictiveMonitoring));

module.exports = router;
