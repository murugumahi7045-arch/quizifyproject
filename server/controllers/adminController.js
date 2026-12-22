import User from '../models/User.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import LiveGame from '../models/LiveGame.js';

// @desc    Get administrator dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private (admin)
export const getAdminDashboard = async (req, res, next) => {
  try {
    const [
      totalStudents,
      totalHosts,
      activeHosts,
      totalQuizzes,
      publishedQuizzes,
      flaggedQuizzes,
      totalAttempts,
      totalLiveGames,
      activeLiveGames,
      attemptAgg,
      recentUsers,
      recentQuizzes,
      subjectDistribution
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'host' }),
      User.countDocuments({ role: 'host', isActive: true }),
      Quiz.countDocuments(),
      Quiz.countDocuments({ isPublished: true, moderationStatus: 'active' }),
      Quiz.countDocuments({ moderationStatus: 'flagged' }),
      QuizAttempt.countDocuments(),
      LiveGame.countDocuments(),
      LiveGame.countDocuments({ status: { $in: ['waiting', 'question_active', 'question_ended'] } }),
      QuizAttempt.aggregate([
        {
          $group: {
            _id: null,
            avgPercentage: { $avg: '$percentage' },
            totalCorrect: { $sum: '$correctAnswers' },
            totalQuestions: { $sum: '$totalQuestions' }
          }
        }
      ]),
      User.find().sort({ createdAt: -1 }).limit(6),
      Quiz.find().populate('createdBy', 'name email').sort({ createdAt: -1 }).limit(6),
      Quiz.aggregate([
        { $group: { _id: '$subject', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 }
      ])
    ]);

    const agg = attemptAgg[0] || { avgPercentage: 0, totalCorrect: 0, totalQuestions: 0 };
    const platformAvgScore = Number((agg.avgPercentage || 0).toFixed(1));
    const platformAccuracy =
      agg.totalQuestions > 0 ? Number(((agg.totalCorrect / agg.totalQuestions) * 100).toFixed(1)) : 0;

    res.json({
      success: true,
      data: {
        stats: {
          totalStudents,
          totalHosts,
          activeHosts,
          totalQuizzes,
          publishedQuizzes,
          flaggedQuizzes,
          totalAttempts,
          totalLiveGames,
          activeLiveGames,
          platformAvgScore,
          platformAccuracy
        },
        recentUsers,
        recentQuizzes,
        subjectDistribution: subjectDistribution.map((s) => ({
          subject: s._id || 'Other',
          count: s.count
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users with filters & pagination
// @route   GET /api/admin/users
// @access  Private (admin)
export const getAllUsers = async (req, res, next) => {
  try {
    const { role = '', status = '', search = '', page = 1, limit = 12 } = req.query;
    const query = {};

    if (role && ['student', 'host', 'admin'].includes(role)) {
      query.role = role;
    }
    if (status === 'active') query.isActive = true;
    if (status === 'inactive') query.isActive = false;

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: regex }, { email: regex }, { institution: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      User.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.max(1, Math.ceil(total / limitNum))
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Activate or deactivate user/host account
// @route   PUT /api/admin/users/:id/status
// @access  Private (admin)
export const updateUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if (String(user._id) === String(req.user._id)) {
      res.status(400);
      throw new Error('You cannot deactivate your own administrator account');
    }

    const nextStatus = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !user.isActive;
    user.isActive = nextStatus;
    await user.save();

    res.json({
      success: true,
      message: `Account ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all quizzes across platform for admin oversight
// @route   GET /api/admin/quizzes
// @access  Private (admin)
export const getAllQuizzesAdmin = async (req, res, next) => {
  try {
    const { moderationStatus = '', search = '', page = 1, limit = 12 } = req.query;
    const query = {};

    if (moderationStatus && ['active', 'flagged', 'removed'].includes(moderationStatus)) {
      query.moderationStatus = moderationStatus;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ title: regex }, { subject: regex }, { category: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [quizzes, total] = await Promise.all([
      Quiz.find(query)
        .select('-questions.correctAnswer -questions.explanation')
        .populate('createdBy', 'name email role isActive')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Quiz.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        quizzes,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.max(1, Math.ceil(total / limitNum))
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Moderate a quiz (approve/active, flag, remove, or toggle publish)
// @route   PUT /api/admin/quizzes/:id/moderate
// @access  Private (admin)
export const moderateQuiz = async (req, res, next) => {
  try {
    const { moderationStatus, moderationNote, isPublished } = req.body;
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      res.status(404);
      throw new Error('Quiz not found');
    }

    if (moderationStatus && ['active', 'flagged', 'removed'].includes(moderationStatus)) {
      quiz.moderationStatus = moderationStatus;
      if (moderationStatus === 'removed') {
        quiz.isPublished = false;
      }
    }

    if (moderationNote !== undefined) {
      quiz.moderationNote = String(moderationNote).trim();
    }

    if (isPublished !== undefined && quiz.moderationStatus !== 'removed') {
      quiz.isPublished = Boolean(isPublished);
    }

    await quiz.save();

    res.json({
      success: true,
      message: 'Quiz moderation status updated',
      data: quiz
    });
  } catch (error) {
    next(error);
  }
};
