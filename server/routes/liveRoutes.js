import express from 'express';
import {
  createLiveGame,
  joinLiveGame,
  getLiveGameByPin,
  getHostLiveGames
} from '../controllers/liveController.js';
import { protect, optionalAuth, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/host/games', protect, authorize('host', 'admin'), getHostLiveGames);
router.post('/create', protect, authorize('host', 'admin'), createLiveGame);
router.post('/join', optionalAuth, joinLiveGame);
router.get('/:pin', optionalAuth, getLiveGameByPin);

export default router;
