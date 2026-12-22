import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import LiveGame from '../models/LiveGame.js';
import Participant from '../models/Participant.js';

// @desc    Get host dashboard KPIs and recent activity
// @route   GET /api/host/dashboard
// @access  Private (host, admin)
export const getHostDashboard = async (req, res, next) => {
  try {
    const hostQuizzes = await Quiz.find({ createdBy: req.user._id }).sort({ createdAt: -1 });
    const quizIds = hostQuizzes.map((q) => q._id);

    const [attempts, liveGames] = await Promise.all([
      QuizAttempt.find({ quizId: { $in: quizIds } })
        .populate('studentId', 'name email')
        .populate('quizId', 'title subject')
        .sort({ completedAt: -1 }),
      LiveGame.find({ hostId: req.user._id })
        .populate('quizId', 'title')
        .sort({ createdAt: -1 })
        .limit(5)
    ]);

    const liveGameIds = liveGames.map((g) => g._id);
    const liveParticipants = await Participant.find({ liveGameId: { $in: liveGameIds } }).select('userId displayName liveGameId');

    const totalQuizzes = hostQuizzes.length;
    const publishedQuizzes = hostQuizzes.filter((q) => q.isPublished).length;
    const totalQuestions = hostQuizzes.reduce((sum, q) => sum + (q.totalQuestions || 0), 0);
    const totalAttempts = attempts.length;

    const uniqueStudentIds = new Set(
      attempts.filter((a) => a.studentId).map((a) => String(a.studentId._id))
    );
    const totalParticipants = uniqueStudentIds.size + liveParticipants.length;

    const averageParticipantScore =
      totalAttempts > 0
        ? Number((attempts.reduce((sum, a) => sum + a.percentage, 0) / totalAttempts).toFixed(1))
        : 0;

    res.json({
      success: true,
      data: {
        stats: {
          totalQuizzes,
          publishedQuizzes,
          totalQuestions,
          totalParticipants,
          totalAttempts,
          averageParticipantScore
        },
        recentQuizzes: hostQuizzes.slice(0, 6),
        recentAttempts: attempts.slice(0, 8),
        recentLiveGames: liveGames
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get quizzes created by current host
// @route   GET /api/host/quizzes
// @access  Private (host, admin)
export const getHostQuizzes = async (req, res, next) => {
  try {
    const { search = '', status = '', page = 1, limit = 10 } = req.query;
    const query = { createdBy: req.user._id };

    if (status === 'published') query.isPublished = true;
    if (status === 'draft') query.isPublished = false;

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ title: regex }, { subject: regex }, { category: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [quizzes, total] = await Promise.all([
      Quiz.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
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

// @desc    Get quiz-level & participant-level analytics for host
// @route   GET /api/host/analytics
// @access  Private (host, admin)
export const getHostAnalytics = async (req, res, next) => {
  try {
    const { quizId } = req.query;
    const hostQuizzes = await Quiz.find({ createdBy: req.user._id }).sort({ createdAt: -1 });
    const quizIds = hostQuizzes.map((q) => q._id);

    const attemptFilter = { quizId: { $in: quizIds } };
    if (quizId && quizIds.some((id) => String(id) === String(quizId))) {
      attemptFilter.quizId = quizId;
    }

    const attempts = await QuizAttempt.find(attemptFilter)
      .populate('studentId', 'name email institution')
      .populate('quizId', 'title subject difficulty totalMarks')
      .sort({ completedAt: -1 });

    const quizStatsMap = new Map();
    for (const quiz of hostQuizzes) {
      quizStatsMap.set(String(quiz._id), {
        quizId: quiz._id,
        title: quiz.title,
        subject: quiz.subject,
        difficulty: quiz.difficulty,
        isPublished: quiz.isPublished,
        attempts: 0,
        sumPercentage: 0,
        highestPercentage: 0,
        passedCount: 0
      });
    }

    for (const attempt of attempts) {
      const qId = String(attempt.quizId?._id || attempt.quizId);
      const entry = quizStatsMap.get(qId);
      if (entry) {
        entry.attempts += 1;
        entry.sumPercentage += attempt.percentage;
        if (attempt.percentage > entry.highestPercentage) {
          entry.highestPercentage = attempt.percentage;
        }
        if (attempt.percentage >= 50) {
          entry.passedCount += 1;
        }
      }
    }

    const quizBreakdown = Array.from(quizStatsMap.values()).map((q) => ({
      quizId: q.quizId,
      title: q.title,
      subject: q.subject,
      difficulty: q.difficulty,
      isPublished: q.isPublished,
      attempts: q.attempts,
      averagePercentage: q.attempts > 0 ? Number((q.sumPercentage / q.attempts).toFixed(1)) : 0,
      highestPercentage: Number(q.highestPercentage.toFixed(1)),
      passRate: q.attempts > 0 ? Number(((q.passedCount / q.attempts) * 100).toFixed(1)) : 0
    }));

    res.json({
      success: true,
      data: {
        quizzes: hostQuizzes.map((q) => ({ _id: q._id, title: q.title })),
        quizBreakdown,
        participantAttempts: attempts.slice(0, 50)
      }
    });
  } catch (error) {
    next(error);
  }
};
