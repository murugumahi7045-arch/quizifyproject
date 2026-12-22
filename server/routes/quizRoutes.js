import express from 'express';
import {
  getQuizzes,
  getQuizById,
  createQuiz,
  updateQuiz,
  togglePublishQuiz,
  deleteQuiz
} from '../controllers/quizController.js';
import { protect, optionalAuth, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getQuizzes);
router.get('/:id', optionalAuth, getQuizById);
router.post('/', protect, authorize('host', 'admin'), createQuiz);
router.put('/:id', protect, authorize('host', 'admin'), updateQuiz);
router.patch('/:id/publish', protect, authorize('host', 'admin'), togglePublishQuiz);
router.delete('/:id', protect, authorize('host', 'admin'), deleteQuiz);

export default router;
