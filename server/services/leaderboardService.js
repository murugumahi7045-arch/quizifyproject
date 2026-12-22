import QuizAttempt from '../models/QuizAttempt.js';

export const getPlatformLeaderboard = async ({ limit = 50, currentUserId = null } = {}) => {
  const aggregated = await QuizAttempt.aggregate([
    {
      $group: {
        _id: '$studentId',
        totalScore: { $sum: '$score' },
        totalMarksPossible: { $sum: '$totalMarks' },
        averagePercentage: { $avg: '$percentage' },
        highestPercentage: { $max: '$percentage' },
        totalAttempts: { $sum: 1 },
        totalCorrect: { $sum: '$correctAnswers' },
        totalQuestions: { $sum: '$totalQuestions' },
        avgTimeSeconds: { $avg: '$timeTakenSeconds' },
        lastActivity: { $max: '$completedAt' }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user'
      }
    },
    { $unwind: '$user' },
    {
      $match: {
        'user.isActive': true
      }
    },
    {
      $addFields: {
        accuracy: {
          $cond: [
            { $gt: ['$totalQuestions', 0] },
            { $multiply: [{ $divide: ['$totalCorrect', '$totalQuestions'] }, 100] },
            0
          ]
        }
      }
    },
    {
      $sort: {
        totalScore: -1,
        averagePercentage: -1,
        accuracy: -1,
        avgTimeSeconds: 1,
        totalAttempts: -1
      }
    },
    {
      $project: {
        _id: 0,
        userId: '$_id',
        name: '$user.name',
        institution: '$user.institution',
        role: '$user.role',
        totalScore: { $round: ['$totalScore', 1] },
        averagePercentage: { $round: ['$averagePercentage', 1] },
        highestPercentage: { $round: ['$highestPercentage', 1] },
        accuracy: { $round: ['$accuracy', 1] },
        totalAttempts: 1,
        avgTimeSeconds: { $round: ['$avgTimeSeconds', 0] },
        lastActivity: 1
      }
    }
  ]);

  const ranked = aggregated.map((entry, idx) => ({
    rank: idx + 1,
    ...entry
  }));

  let currentUserRank = null;
  if (currentUserId) {
    currentUserRank = ranked.find((r) => String(r.userId) === String(currentUserId)) || null;
  }

  return {
    leaderboard: ranked.slice(0, limit),
    totalParticipants: ranked.length,
    currentUserRank
  };
};

export const sortLiveLeaderboard = (participants = []) => {
  const sorted = [...participants].sort((a, b) => {
    if ((b.score || 0) !== (a.score || 0)) {
      return (b.score || 0) - (a.score || 0);
    }
    if ((b.correctCount || 0) !== (a.correctCount || 0)) {
      return (b.correctCount || 0) - (a.correctCount || 0);
    }
    if ((a.totalResponseTimeMs || 0) !== (b.totalResponseTimeMs || 0)) {
      return (a.totalResponseTimeMs || 0) - (b.totalResponseTimeMs || 0);
    }
    return (a.displayName || '').localeCompare(b.displayName || '');
  });

  return sorted.map((p, index) => {
    const answered = p.answeredCount || 0;
    const accuracy = answered > 0 ? Number((((p.correctCount || 0) / answered) * 100).toFixed(1)) : 0;
    return {
      rank: index + 1,
      participantId: String(p._id),
      userId: p.userId ? String(p.userId) : null,
      displayName: p.displayName,
      attemptNumber: p.attemptNumber || 1,
      score: p.score || 0,
      correctCount: p.correctCount || 0,
      incorrectCount: p.incorrectCount || 0,
      answeredCount: answered,
      accuracy,
      totalResponseTimeMs: p.totalResponseTimeMs || 0,
      isConnected: Boolean(p.isConnected)
    };
  });
};
