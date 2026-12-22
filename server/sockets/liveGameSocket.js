import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import LiveGame from '../models/LiveGame.js';
import Participant from '../models/Participant.js';
import { sortLiveLeaderboard } from '../services/leaderboardService.js';

// In-memory server-authoritative timers keyed by game PIN
const activeTimers = new Map();
const autoAdvanceTimeouts = new Map();

const clearGameTimers = (pin) => {
  if (activeTimers.has(pin)) {
    clearInterval(activeTimers.get(pin));
    activeTimers.delete(pin);
  }
  if (autoAdvanceTimeouts.has(pin)) {
    clearTimeout(autoAdvanceTimeouts.get(pin));
    autoAdvanceTimeouts.delete(pin);
  }
};

const roomName = (pin) => `game:${pin}`;

const sanitizeQuestionPayload = (quiz, questionIndex, timeLimitSeconds) => {
  const q = quiz.questions[questionIndex];
  return {
    index: questionIndex,
    totalQuestions: quiz.questions.length,
    questionId: String(q._id),
    questionText: q.questionText,
    options: q.options,
    marks: q.marks,
    timeLimit: timeLimitSeconds
  };
};

const emitLeaderboard = async (io, game) => {
  const participants = await Participant.find({ liveGameId: game._id });
  const leaderboard = sortLiveLeaderboard(participants);
  io.to(roomName(game.pin)).emit('leaderboard_updated', {
    pin: game.pin,
    participantsCount: participants.length,
    connectedCount: participants.filter((p) => p.isConnected).length,
    leaderboard
  });
  return { participants, leaderboard };
};

const finishCurrentQuestion = async (io, pin) => {
  clearGameTimers(pin);

  const game = await LiveGame.findOne({ pin }).populate('quizId');
  if (!game || game.status !== 'question_active') return;

  game.status = 'question_ended';
  await game.save();

  const quiz = game.quizId;
  const q = quiz?.questions?.[game.currentQuestionIndex];
  const { participants, leaderboard } = await emitLeaderboard(io, game);

  const optionCounts = [0, 0, 0, 0];
  for (const p of participants) {
    const ans = p.answers.find((a) => a.questionIndex === game.currentQuestionIndex);
    if (ans && ans.selectedOption !== null && ans.selectedOption >= 0 && ans.selectedOption <= 3) {
      optionCounts[ans.selectedOption] += 1;
    }
  }

  io.to(roomName(pin)).emit('question_ended', {
    pin,
    questionIndex: game.currentQuestionIndex,
    totalQuestions: quiz?.questions?.length || 0,
    correctAnswer: q ? q.correctAnswer : null,
    explanation: q ? q.explanation : '',
    optionCounts,
    leaderboard
  });

  // Auto-advance if configured
  if (game.autoAdvance && quiz) {
    const hasMore = game.currentQuestionIndex + 1 < quiz.questions.length;
    const timeoutId = setTimeout(async () => {
      autoAdvanceTimeouts.delete(pin);
      if (hasMore) {
        await launchQuestion(io, pin, game.currentQuestionIndex + 1);
      } else {
        await finishGame(io, pin);
      }
    }, 4000);
    autoAdvanceTimeouts.set(pin, timeoutId);
  }
};

const launchQuestion = async (io, pin, nextIndex) => {
  clearGameTimers(pin);

  const game = await LiveGame.findOne({ pin }).populate('quizId');
  if (!game || !game.quizId) return;

  const quiz = game.quizId;
  if (nextIndex >= quiz.questions.length) {
    await finishGame(io, pin);
    return;
  }

  const q = quiz.questions[nextIndex];
  const durationSeconds = q.timeLimit && q.timeLimit > 0 ? q.timeLimit : game.questionTimeLimit || 20;
  const now = new Date();
  const endsAt = new Date(now.getTime() + durationSeconds * 1000);

  game.status = 'question_active';
  game.currentQuestionIndex = nextIndex;
  if (!game.startedAt) game.startedAt = now;
  game.questionStartedAt = now;
  game.questionEndsAt = endsAt;
  await game.save();

  const payload = sanitizeQuestionPayload(quiz, nextIndex, durationSeconds);

  io.to(roomName(pin)).emit('new_question', {
    pin,
    question: payload,
    remainingSeconds: durationSeconds,
    questionEndsAt: endsAt.toISOString()
  });

  io.to(roomName(pin)).emit('timer_update', {
    pin,
    questionIndex: nextIndex,
    remainingSeconds: durationSeconds
  });

  const intervalId = setInterval(async () => {
    try {
      const remaining = Math.max(0, Math.ceil((endsAt.getTime() - Date.now()) / 1000));
      io.to(roomName(pin)).emit('timer_update', {
        pin,
        questionIndex: nextIndex,
        remainingSeconds: remaining
      });

      if (remaining <= 0) {
        await finishCurrentQuestion(io, pin);
      }
    } catch (err) {
      console.error(`Timer error for game ${pin}:`, err.message);
      clearGameTimers(pin);
    }
  }, 1000);

  activeTimers.set(pin, intervalId);
};

const finishGame = async (io, pin) => {
  clearGameTimers(pin);

  const game = await LiveGame.findOne({ pin });
  if (!game) return;

  game.status = 'finished';
  game.endedAt = new Date();
  await game.save();

  const { leaderboard } = await emitLeaderboard(io, game);

  io.to(roomName(pin)).emit('game_finished', {
    pin,
    title: game.title,
    endedAt: game.endedAt,
    leaderboard
  });
};

export const setupLiveGameSocket = (io) => {
  // Optional JWT authentication on socket handshake
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_key');
        const user = await User.findById(decoded.id).select('-password');
        if (user && user.isActive) {
          socket.user = user;
        }
      }
    } catch {
      // Allow guest socket connections; host events will check socket.user
    }
    next();
  });

  io.on('connection', (socket) => {
    const verifyHostAccess = async (pin) => {
      if (!socket.user) {
        throw new Error('Authentication required for host controls');
      }
      const game = await LiveGame.findOne({ pin: String(pin || '').trim() }).populate('quizId');
      if (!game) {
        throw new Error('Live game not found');
      }
      if (String(game.hostId) !== String(socket.user._id) && socket.user.role !== 'admin') {
        throw new Error('Only the game host can perform this action');
      }
      return game;
    };

    // Host joins/initializes the live game room
    socket.on('create_game', async ({ pin }, callback) => {
      try {
        const game = await verifyHostAccess(pin);
        socket.join(roomName(game.pin));
        socket.data.hostPin = game.pin;

        const { leaderboard } = await emitLeaderboard(io, game);
        if (callback) {
          callback({
            success: true,
            game: {
              pin: game.pin,
              title: game.title,
              status: game.status,
              currentQuestionIndex: game.currentQuestionIndex,
              totalQuestions: game.quizId?.questions?.length || 0
            },
            leaderboard
          });
        }
      } catch (err) {
        if (callback) callback({ success: false, message: err.message });
      }
    });

    // Participant joins game room with validated participantId
    socket.on('join_game', async ({ pin, participantId }, callback) => {
      try {
        const cleanPin = String(pin || '').trim();
        const game = await LiveGame.findOne({ pin: cleanPin }).populate('quizId');
        if (!game) {
          throw new Error('Live competition not found');
        }

        const participant = await Participant.findOne({
          _id: participantId,
          liveGameId: game._id
        });
        if (!participant) {
          throw new Error('Participant registration not found. Please join with the game PIN first.');
        }

        participant.socketId = socket.id;
        participant.isConnected = true;
        await participant.save();

        socket.join(roomName(cleanPin));
        socket.data.participantId = String(participant._id);
        socket.data.pin = cleanPin;

        const { leaderboard } = await emitLeaderboard(io, game);

        io.to(roomName(cleanPin)).emit('player_joined', {
          pin: cleanPin,
          participant: {
            participantId: String(participant._id),
            displayName: participant.displayName,
            attemptNumber: participant.attemptNumber,
            score: participant.score
          },
          participantsCount: leaderboard.length
        });

        let currentQuestion = null;
        let remainingSeconds = 0;
        if (
          game.status === 'question_active' &&
          game.quizId &&
          game.currentQuestionIndex >= 0 &&
          game.currentQuestionIndex < game.quizId.questions.length
        ) {
          const q = game.quizId.questions[game.currentQuestionIndex];
          const limit = q.timeLimit && q.timeLimit > 0 ? q.timeLimit : game.questionTimeLimit || 20;
          currentQuestion = sanitizeQuestionPayload(game.quizId, game.currentQuestionIndex, limit);
          remainingSeconds = game.questionEndsAt
            ? Math.max(0, Math.ceil((new Date(game.questionEndsAt).getTime() - Date.now()) / 1000))
            : 0;
        }

        if (callback) {
          callback({
            success: true,
            status: game.status,
            currentQuestion,
            remainingSeconds,
            alreadyAnsweredCurrent: participant.answers.some(
              (a) => a.questionIndex === game.currentQuestionIndex
            ),
            leaderboard
          });
        }
      } catch (err) {
        if (callback) callback({ success: false, message: err.message });
      }
    });

    // Host starts the competition (launches question 0)
    socket.on('start_game', async ({ pin }, callback) => {
      try {
        const game = await verifyHostAccess(pin);
        if (game.status === 'finished') {
          throw new Error('This competition has already finished');
        }
        await launchQuestion(io, game.pin, 0);
        if (callback) callback({ success: true });
      } catch (err) {
        if (callback) callback({ success: false, message: err.message });
      }
    });

    // Host advances to next question
    socket.on('next_question', async ({ pin }, callback) => {
      try {
        const game = await verifyHostAccess(pin);
        if (game.status === 'finished') {
          throw new Error('Competition is already finished');
        }
        const nextIdx = game.currentQuestionIndex + 1;
        await launchQuestion(io, game.pin, nextIdx);
        if (callback) callback({ success: true });
      } catch (err) {
        if (callback) callback({ success: false, message: err.message });
      }
    });

    // Host ends active question early
    socket.on('end_question', async ({ pin }, callback) => {
      try {
        const game = await verifyHostAccess(pin);
        await finishCurrentQuestion(io, game.pin);
        if (callback) callback({ success: true });
      } catch (err) {
        if (callback) callback({ success: false, message: err.message });
      }
    });

    // Host ends the entire competition
    socket.on('end_game', async ({ pin }, callback) => {
      try {
        const game = await verifyHostAccess(pin);
        await finishGame(io, game.pin);
        if (callback) callback({ success: true });
      } catch (err) {
        if (callback) callback({ success: false, message: err.message });
      }
    });

    // Participant submits answer to current active question
    socket.on('submit_answer', async ({ pin, participantId, questionIndex, selectedOption }, callback) => {
      try {
        const cleanPin = String(pin || '').trim();
        const game = await LiveGame.findOne({ pin: cleanPin }).populate('quizId');
        if (!game) throw new Error('Live game not found');
        if (game.status !== 'question_active') {
          throw new Error('Question is no longer accepting answers');
        }
        if (Number(questionIndex) !== game.currentQuestionIndex) {
          throw new Error('Invalid or expired question index');
        }
        if (game.questionEndsAt && Date.now() > new Date(game.questionEndsAt).getTime() + 1500) {
          throw new Error('Time has expired for this question');
        }

        const optIndex = Number(selectedOption);
        if (!Number.isInteger(optIndex) || optIndex < 0 || optIndex > 3) {
          throw new Error('Invalid answer option');
        }

        const participant = await Participant.findOne({
          _id: participantId || socket.data.participantId,
          liveGameId: game._id
        });
        if (!participant) {
          throw new Error('Participant not registered in this game');
        }

        const duplicate = participant.answers.some((a) => a.questionIndex === game.currentQuestionIndex);
        if (duplicate) {
          throw new Error('Answer already submitted for this question');
        }

        const question = game.quizId.questions[game.currentQuestionIndex];
        const isCorrect = optIndex === question.correctAnswer;

        const nowMs = Date.now();
        const startedMs = game.questionStartedAt ? new Date(game.questionStartedAt).getTime() : nowMs;
        const endsMs = game.questionEndsAt ? new Date(game.questionEndsAt).getTime() : nowMs;
        const totalWindowMs = Math.max(1000, endsMs - startedMs);
        const responseTimeMs = Math.max(0, Math.min(totalWindowMs, nowMs - startedMs));

        // Server-side authoritative scoring: base marks * 100 + up to 50% speed bonus
        const basePoints = (Number(question.marks) || 1) * 100;
        const remainingRatio = Math.max(0, (endsMs - nowMs) / totalWindowMs);
        const speedBonus = isCorrect ? Math.round(basePoints * 0.5 * remainingRatio) : 0;
        const marksAwarded = isCorrect ? basePoints + speedBonus : 0;

        participant.answers.push({
          questionIndex: game.currentQuestionIndex,
          questionId: question._id,
          selectedOption: optIndex,
          isCorrect,
          marksAwarded,
          responseTimeMs,
          answeredAt: new Date()
        });

        participant.answeredCount += 1;
        participant.totalResponseTimeMs += responseTimeMs;
        if (isCorrect) {
          participant.correctCount += 1;
          participant.score += marksAwarded;
        } else {
          participant.incorrectCount += 1;
        }

        await participant.save();

        socket.emit('answer_submitted', {
          pin: cleanPin,
          questionIndex: game.currentQuestionIndex,
          selectedOption: optIndex,
          isCorrect,
          marksAwarded,
          totalScore: participant.score
        });

        const { participants, leaderboard } = await emitLeaderboard(io, game);
        const answeredCurrentCount = participants.filter((p) =>
          p.answers.some((a) => a.questionIndex === game.currentQuestionIndex)
        ).length;

        io.to(roomName(cleanPin)).emit('score_updated', {
          pin: cleanPin,
          participantId: String(participant._id),
          displayName: participant.displayName,
          score: participant.score,
          answeredCurrentCount,
          totalParticipants: participants.length
        });

        if (callback) {
          callback({
            success: true,
            isCorrect,
            marksAwarded,
            totalScore: participant.score,
            leaderboard
          });
        }
      } catch (err) {
        if (callback) callback({ success: false, message: err.message });
      }
    });

    socket.on('disconnect', async () => {
      try {
        if (socket.data.participantId && socket.data.pin) {
          const participant = await Participant.findById(socket.data.participantId);
          if (participant) {
            participant.isConnected = false;
            await participant.save();

            const game = await LiveGame.findById(participant.liveGameId);
            if (game) {
              await emitLeaderboard(io, game);
              io.to(roomName(socket.data.pin)).emit('player_disconnected', {
                pin: socket.data.pin,
                participantId: String(participant._id),
                displayName: participant.displayName
              });
            }
          }
        }
      } catch (err) {
        console.error('Socket disconnect cleanup error:', err.message);
      }
    });
  });
};
