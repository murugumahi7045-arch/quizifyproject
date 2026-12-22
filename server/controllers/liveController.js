import Quiz from '../models/Quiz.js';
import LiveGame from '../models/LiveGame.js';
import Participant from '../models/Participant.js';
import { sortLiveLeaderboard } from '../services/leaderboardService.js';

const generateUniquePin = async () => {
  for (let i = 0; i < 15; i += 1) {
    const candidate = String(Math.floor(100000 + Math.random() * 900000));
    const exists = await LiveGame.findOne({ pin: candidate });
    if (!exists) return candidate;
  }
  throw new Error('Unable to generate a unique 6-digit PIN. Please try again.');
};

// @desc    Create a new live competition session
// @route   POST /api/live/create
// @access  Private (host, admin)
export const createLiveGame = async (req, res, next) => {
  try {
    const {
      quizId,
      title,
      participationPolicy = 'unlimited_guest',
      questionTimeLimit = 20,
      autoAdvance = false
    } = req.body;

    if (!quizId) {
      res.status(400);
      throw new Error('Please select a quiz to host');
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      res.status(404);
      throw new Error('Selected quiz not found');
    }

    const isOwner = String(quiz.createdBy) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('You can only host live games for quizzes you created');
    }

    if (!quiz.questions || quiz.questions.length === 0) {
      res.status(400);
      throw new Error('Selected quiz must have at least 1 question');
    }

    if (!['unlimited_guest', 'one_attempt', 'two_attempts'].includes(participationPolicy)) {
      res.status(400);
      throw new Error('Invalid participation policy');
    }

    const pin = await generateUniquePin();

    const liveGame = await LiveGame.create({
      pin,
      quizId: quiz._id,
      hostId: req.user._id,
      title: title && title.trim() ? title.trim() : quiz.title,
      participationPolicy,
      questionTimeLimit: Math.min(180, Math.max(5, Number(questionTimeLimit) || 20)),
      autoAdvance: Boolean(autoAdvance),
      status: 'waiting',
      currentQuestionIndex: -1
    });

    res.status(201).json({
      success: true,
      message: 'Live competition room created',
      data: liveGame
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Join a live competition by 6-digit PIN (enforces backend attempt policy)
// @route   POST /api/live/join
// @access  Public / Optional Auth
export const joinLiveGame = async (req, res, next) => {
  try {
    const { pin, displayName, clientId, participantId } = req.body;

    if (!pin || !/^\d{6}$/.test(String(pin).trim())) {
      res.status(400);
      throw new Error('Please enter a valid 6-digit game PIN');
    }

    const normalizedPin = String(pin).trim();
    const game = await LiveGame.findOne({ pin: normalizedPin }).populate('quizId', 'title totalQuestions');

    if (!game) {
      res.status(404);
      throw new Error('No live competition found with that PIN');
    }

    if (game.status === 'finished') {
      res.status(400);
      throw new Error('This live competition has already ended');
    }

    // Check if reconnecting to an existing participant session
    if (participantId) {
      const existingSession = await Participant.findOne({
        _id: participantId,
        liveGameId: game._id
      });
      if (existingSession) {
        existingSession.isConnected = true;
        await existingSession.save();
        return res.json({
          success: true,
          message: 'Rejoined live competition',
          data: {
            participant: existingSession,
            game: {
              _id: game._id,
              pin: game.pin,
              title: game.title,
              status: game.status,
              participationPolicy: game.participationPolicy,
              questionTimeLimit: game.questionTimeLimit
            }
          }
        });
      }
    }

    // Enforce backend attempt restrictions
    if (game.participationPolicy !== 'unlimited_guest') {
      if (!req.user) {
        res.status(401);
        throw new Error('Please sign in to join this live competition (guest access is disabled by host policy)');
      }

      const maxAttempts = game.participationPolicy === 'one_attempt' ? 1 : 2;
      const existingAttempts = await Participant.countDocuments({
        liveGameId: game._id,
        userId: req.user._id
      });

      if (existingAttempts >= maxAttempts) {
        res.status(403);
        throw new Error(
          `Attempt limit reached: this competition allows at most ${maxAttempts} attempt${maxAttempts > 1 ? 's' : ''} per participant.`
        );
      }

      const chosenName =
        displayName && displayName.trim() ? displayName.trim() : req.user.name;

      const participant = await Participant.create({
        liveGameId: game._id,
        pin: normalizedPin,
        userId: req.user._id,
        clientId: clientId || null,
        displayName: chosenName,
        attemptNumber: existingAttempts + 1,
        isConnected: true
      });

      return res.status(201).json({
        success: true,
        message: 'Joined live competition',
        data: {
          participant,
          game: {
            _id: game._id,
            pin: game.pin,
            title: game.title,
            status: game.status,
            participationPolicy: game.participationPolicy,
            questionTimeLimit: game.questionTimeLimit
          }
        }
      });
    }

    // Unlimited guest policy
    const effectiveName =
      displayName && displayName.trim()
        ? displayName.trim()
        : req.user?.name || '';

    if (!effectiveName) {
      res.status(400);
      throw new Error('Please enter a display name to join');
    }

    const previousGuestCount = req.user
      ? await Participant.countDocuments({ liveGameId: game._id, userId: req.user._id })
      : clientId
      ? await Participant.countDocuments({ liveGameId: game._id, clientId })
      : 0;

    const participant = await Participant.create({
      liveGameId: game._id,
      pin: normalizedPin,
      userId: req.user ? req.user._id : null,
      clientId: clientId || null,
      displayName: effectiveName,
      attemptNumber: previousGuestCount + 1,
      isConnected: true
    });

    res.status(201).json({
      success: true,
      message: 'Joined live competition',
      data: {
        participant,
        game: {
          _id: game._id,
          pin: game.pin,
          title: game.title,
          status: game.status,
          participationPolicy: game.participationPolicy,
          questionTimeLimit: game.questionTimeLimit
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get sanitized live game state & leaderboard by PIN
// @route   GET /api/live/:pin
// @access  Public / Optional Auth
export const getLiveGameByPin = async (req, res, next) => {
  try {
    const pin = String(req.params.pin || '').trim();
    const game = await LiveGame.findOne({ pin })
      .populate('quizId')
      .populate('hostId', 'name email');

    if (!game) {
      res.status(404);
      throw new Error('Live competition not found');
    }

    const participants = await Participant.find({ liveGameId: game._id });
    const leaderboard = sortLiveLeaderboard(participants);

    const quiz = game.quizId;
    const totalQuestions = quiz?.questions?.length || 0;
    let currentQuestion = null;

    if (
      quiz &&
      game.currentQuestionIndex >= 0 &&
      game.currentQuestionIndex < totalQuestions &&
      (game.status === 'question_active' || game.status === 'question_ended')
    ) {
      const q = quiz.questions[game.currentQuestionIndex];
      currentQuestion = {
        index: game.currentQuestionIndex,
        totalQuestions,
        questionId: q._id,
        questionText: q.questionText,
        options: q.options,
        marks: q.marks,
        // Reveal correct answer only when question has ended
        ...(game.status === 'question_ended' ? { correctAnswer: q.correctAnswer, explanation: q.explanation } : {})
      };
    }

    const remainingSeconds =
      game.status === 'question_active' && game.questionEndsAt
        ? Math.max(0, Math.ceil((new Date(game.questionEndsAt).getTime() - Date.now()) / 1000))
        : 0;

    res.json({
      success: true,
      data: {
        _id: game._id,
        pin: game.pin,
        title: game.title,
        status: game.status,
        participationPolicy: game.participationPolicy,
        questionTimeLimit: game.questionTimeLimit,
        autoAdvance: game.autoAdvance,
        currentQuestionIndex: game.currentQuestionIndex,
        totalQuestions,
        remainingSeconds,
        host: game.hostId,
        quizTitle: quiz?.title || game.title,
        currentQuestion,
        participantsCount: participants.length,
        leaderboard
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List live competitions created by current host
// @route   GET /api/live/host/games
// @access  Private (host, admin)
export const getHostLiveGames = async (req, res, next) => {
  try {
    const games = await LiveGame.find({ hostId: req.user._id })
      .populate('quizId', 'title subject totalQuestions')
      .sort({ createdAt: -1 })
      .limit(20);

    const gameIds = games.map((g) => g._id);
    const counts = await Participant.aggregate([
      { $match: { liveGameId: { $in: gameIds } } },
      { $group: { _id: '$liveGameId', count: { $sum: 1 } } }
    ]);

    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    const enriched = games.map((g) => ({
      ...g.toObject(),
      participantsCount: countMap.get(String(g._id)) || 0
    }));

    res.json({
      success: true,
      data: enriched
    });
  } catch (error) {
    next(error);
  }
};
