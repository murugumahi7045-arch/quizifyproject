import express from 'express';
import {
  getHostDashboard,
  getHostQuizzes,
  getHostAnalytics
} from '../controllers/hostController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('host', 'admin'));

router.get('/dashboard', getHostDashboard);
router.get('/quizzes', getHostQuizzes);
router.get('/analytics', getHostAnalytics);

export default router;
