import { Router } from 'express';
import { getAnalyticsOverview } from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);
router.get('/overview', getAnalyticsOverview);

export default router;
