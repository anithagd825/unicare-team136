const express = require('express');
const analyticsController = require('../controllers/analyticsController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

router.get('/dashboard', asyncHandler(analyticsController.getDashboard));
router.get('/feedback', authorizeRoles(ROLES.PRINCIPAL, ROLES.HOD), asyncHandler(analyticsController.getFeedbackSummary));

module.exports = router;
