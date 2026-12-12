import { Router } from 'express';
import {
  createCase,
  getCases,
  getCaseById,
  assignCase,
  updateCaseStatus,
  updateCasePriority,
  scheduleFollowUp,
  submitStudentFeedback,
} from '../controllers/caseController.js';
import { addComment } from '../controllers/commentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireStaff } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', getCases);
router.post('/', createCase);
router.get('/:id', getCaseById);

router.patch('/:id/assign', requireStaff, assignCase);
router.patch('/:id/status', requireStaff, updateCaseStatus);
router.patch('/:id/priority', requireStaff, updateCasePriority);
router.patch('/:id/followup', requireStaff, scheduleFollowUp);
router.post('/:id/feedback', submitStudentFeedback);
router.post('/:id/comments', addComment);

export default router;
