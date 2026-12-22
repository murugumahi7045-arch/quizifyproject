import express from 'express';
import {
  submitQuizAttempt,
  getAttemptHistory,
  getStudentPerformance,
  getAttemptById
} from '../controllers/attemptController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/submit', protect, submitQuizAttempt);
router.get('/history', protect, getAttemptHistory);
router.get('/performance', protect, getStudentPerformance);
router.get('/:id', protect, getAttemptById);

export default router;
