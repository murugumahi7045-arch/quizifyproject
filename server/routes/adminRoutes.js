import express from 'express';
import {
  getAdminDashboard,
  getAllUsers,
  updateUserStatus,
  getAllQuizzesAdmin,
  moderateQuiz
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', getAllUsers);
router.put('/users/:id/status', updateUserStatus);
router.get('/quizzes', getAllQuizzesAdmin);
router.put('/quizzes/:id/moderate', moderateQuiz);

export default router;
