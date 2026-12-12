const express = require('express');
const studentController = require('../controllers/studentController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES, ALL_STAFF_ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

router.get('/', authorizeRoles(...ALL_STAFF_ROLES), asyncHandler(studentController.listStudents));
router.put('/profile', authorizeRoles(ROLES.STUDENT), asyncHandler(studentController.updateMyProfile));
router.get('/:studentUserId/unified', asyncHandler(studentController.getUnifiedStudentProfile));

module.exports = router;
