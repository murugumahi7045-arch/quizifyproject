import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { evaluateQuizSubmission } from '../services/quizEvaluationService.js';
import { getPlatformLeaderboard } from '../services/leaderboardService.js';

// @desc    Submit quiz attempt for automated evaluation
// @route   POST /api/attempts/submit
// @access  Private
export const submitQuizAttempt = async (req, res, next) => {
  try {
    const { quizId, answers = [], timeTakenSeconds = 0 } = req.body;

    if (!quizId) {
      res.status(400);
      throw new Error('quizId is required');
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      res.status(404);
      throw new Error('Quiz not found');
    }

    if (!quiz.isPublished || quiz.moderationStatus !== 'active') {
      res.status(403);
      throw new Error('This quiz is not available for submissions');
    }

    const previousAttempts = await QuizAttempt.countDocuments({
      studentId: req.user._id,
      quizId: quiz._id
    });

    const evaluation = evaluateQuizSubmission({
      quiz,
      submittedAnswers: answers
    });

    const attempt = await QuizAttempt.create({
      studentId: req.user._id,
      quizId: quiz._id,
      attemptNumber: previousAttempts + 1,
      answers: evaluation.answers,
      totalQuestions: evaluation.totalQuestions,
      correctAnswers: evaluation.correctAnswers,
      incorrectAnswers: evaluation.incorrectAnswers,
      unansweredQuestions: evaluation.unansweredQuestions,
      totalMarks: evaluation.totalMarks,
      score: evaluation.score,
      percentage: evaluation.percentage,
      performanceStatus: evaluation.performanceStatus,
      timeTakenSeconds: Math.max(0, Number(timeTakenSeconds) || 0),
      completedAt: new Date()
    });

    await Quiz.findByIdAndUpdate(quiz._id, { $inc: { attemptCount: 1 } });

    res.status(201).json({
      success: true,
      message: 'Quiz submitted and evaluated successfully',
      data: {
        attemptId: attempt._id,
        quizTitle: quiz.title,
        allowReview: quiz.allowReview,
        ...evaluation,
        attemptNumber: attempt.attemptNumber,
        timeTakenSeconds: attempt.timeTakenSeconds,
        completedAt: attempt.completedAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get paginated attempt history for current student
// @route   GET /api/attempts/history
// @access  Private
export const getAttemptHistory = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const [attempts, total] = await Promise.all([
      QuizAttempt.find({ studentId: req.user._id })
        .populate('quizId', 'title subject category difficulty duration totalMarks allowReview')
        .sort({ completedAt: -1 })
        .skip(skip)
        .limit(limit),
      QuizAttempt.countDocuments({ studentId: req.user._id })
    ]);

    res.json({
      success: true,
      data: {
        attempts,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit))
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get student dashboard & performance analytics
// @route   GET /api/attempts/performance
// @access  Private
export const getStudentPerformance = async (req, res, next) => {
  try {
    const [totalQuizzesAvailable, allAttempts, availableQuizzes, leaderboardInfo] = await Promise.all([
      Quiz.countDocuments({ isPublished: true, moderationStatus: 'active' }),
      QuizAttempt.find({ studentId: req.user._id })
        .populate('quizId', 'title subject category difficulty totalMarks')
        .sort({ completedAt: 1 }),
      Quiz.find({ isPublished: true, moderationStatus: 'active' })
        .select('-questions.correctAnswer -questions.explanation')
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .limit(6),
      getPlatformLeaderboard({ limit: 100, currentUserId: req.user._id })
    ]);

    const totalAttempts = allAttempts.length;
    const uniqueQuizIds = new Set(
      allAttempts.filter((a) => a.quizId).map((a) => String(a.quizId._id))
    );
    const quizzesAttempted = uniqueQuizIds.size;

    let sumPercentage = 0;
    let highestScore = 0;
    let totalCorrect = 0;
    let totalQuestions = 0;
    const subjectMap = new Map();

    const scoreTrend = allAttempts.map((a, idx) => {
      sumPercentage += a.percentage;
      if (a.percentage > highestScore) highestScore = a.percentage;
      totalCorrect += a.correctAnswers;
      totalQuestions += a.totalQuestions;

      const subject = a.quizId?.subject || 'General';
      if (!subjectMap.has(subject)) {
        subjectMap.set(subject, {
          subject,
          attempts: 0,
          sumPercentage: 0,
          correct: 0,
          questions: 0
        });
      }
      const sEntry = subjectMap.get(subject);
      sEntry.attempts += 1;
      sEntry.sumPercentage += a.percentage;
      sEntry.correct += a.correctAnswers;
      sEntry.questions += a.totalQuestions;

      return {
        attemptLabel: `#${idx + 1}`,
        quizTitle: a.quizId?.title || 'Quiz',
        percentage: a.percentage,
        score: a.score,
        totalMarks: a.totalMarks,
        completedAt: a.completedAt
      };
    });

    const averageScore = totalAttempts > 0 ? Number((sumPercentage / totalAttempts).toFixed(1)) : 0;
    const overallAccuracy = totalQuestions > 0 ? Number(((totalCorrect / totalQuestions) * 100).toFixed(1)) : 0;

    const subjectPerformance = Array.from(subjectMap.values()).map((s) => ({
      subject: s.subject,
      attempts: s.attempts,
      averagePercentage: Number((s.sumPercentage / s.attempts).toFixed(1)),
      accuracy: s.questions > 0 ? Number(((s.correct / s.questions) * 100).toFixed(1)) : 0
    }));

    const recentActivity = [...allAttempts].reverse().slice(0, 6);

    const [subjects, difficulties] = await Promise.all([
      Quiz.distinct('subject', { isPublished: true, moderationStatus: 'active' }),
      Quiz.aggregate([
        { $match: { isPublished: true, moderationStatus: 'active' } },
        { $group: { _id: '$difficulty', count: { $sum: 1 } } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        summary: {
          totalQuizzesAvailable,
          quizzesAttempted,
          totalAttempts,
          averageScore,
          highestScore: Number(highestScore.toFixed(1)),
          overallAccuracy,
          personalRank: leaderboardInfo.currentUserRank?.rank || null,
          totalLeaderboardParticipants: leaderboardInfo.totalParticipants
        },
        recentActivity,
        availableQuizzes,
        subjectPerformance,
        scoreTrend,
        subjects: subjects.sort(),
        difficultyBreakdown: difficulties.map((d) => ({ difficulty: d._id, count: d.count }))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single attempt result details (respects quiz.allowReview)
// @route   GET /api/attempts/:id
// @access  Private
export const getAttemptById = async (req, res, next) => {
  try {
    const attempt = await QuizAttempt.findById(req.params.id)
      .populate('studentId', 'name email')
      .populate('quizId');

    if (!attempt) {
      res.status(404);
      throw new Error('Quiz attempt not found');
    }

    const isStudentOwner = String(attempt.studentId._id) === String(req.user._id);
    const isQuizHost = attempt.quizId && String(attempt.quizId.createdBy) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isStudentOwner && !isQuizHost && !isAdmin) {
      res.status(403);
      throw new Error('Not authorized to view this attempt');
    }

    const quiz = attempt.quizId;
    const canReview = (quiz && quiz.allowReview) || isQuizHost || isAdmin;

    let reviewQuestions = [];
    if (quiz && canReview) {
      const answerLookup = new Map(
        attempt.answers.map((a) => [String(a.questionId), a])
      );
      reviewQuestions = quiz.questions.map((q, index) => {
        const record = answerLookup.get(String(q._id));
        return {
          index: index + 1,
          questionId: q._id,
          questionText: q.questionText,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          marks: q.marks,
          selectedOption: record ? record.selectedOption : null,
          isCorrect: record ? record.isCorrect : false,
          marksAwarded: record ? record.marksAwarded : 0
        };
      });
    }

    res.json({
      success: true,
      data: {
        _id: attempt._id,
        studentName: attempt.studentId?.name || 'Student',
        quizId: quiz?._id || null,
        quizTitle: quiz?.title || 'Deleted Quiz',
        subject: quiz?.subject || '-',
        category: quiz?.category || '-',
        difficulty: quiz?.difficulty || '-',
        allowReview: Boolean(canReview),
        attemptNumber: attempt.attemptNumber,
        totalQuestions: attempt.totalQuestions,
        correctAnswers: attempt.correctAnswers,
        incorrectAnswers: attempt.incorrectAnswers,
        unansweredQuestions: attempt.unansweredQuestions,
        totalMarks: attempt.totalMarks,
        score: attempt.score,
        percentage: attempt.percentage,
        performanceStatus: attempt.performanceStatus,
        timeTakenSeconds: attempt.timeTakenSeconds,
        completedAt: attempt.completedAt,
        reviewQuestions
      }
    });
  } catch (error) {
    next(error);
  }
};
