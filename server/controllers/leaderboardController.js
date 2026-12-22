import { getPlatformLeaderboard } from '../services/leaderboardService.js';

// @desc    Get overall platform leaderboard
// @route   GET /api/leaderboard
// @access  Public / Optional Auth
export const getLeaderboard = async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const data = await getPlatformLeaderboard({
      limit,
      currentUserId: req.user ? req.user._id : null
    });

    res.json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
};
