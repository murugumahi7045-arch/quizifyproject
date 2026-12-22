import mongoose from 'mongoose';

const LiveGameSchema = new mongoose.Schema(
  {
    pin: {
      type: String,
      required: true,
      unique: true,
      match: [/^\d{6}$/, 'PIN must be a 6-digit number']
    },
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true
    },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: ['waiting', 'question_active', 'question_ended', 'finished'],
      default: 'waiting'
    },
    participationPolicy: {
      type: String,
      enum: ['unlimited_guest', 'one_attempt', 'two_attempts'],
      default: 'unlimited_guest'
    },
    questionTimeLimit: {
      type: Number,
      min: [5, 'Question timer must be at least 5 seconds'],
      max: [180, 'Question timer cannot exceed 180 seconds'],
      default: 20
    },
    autoAdvance: {
      type: Boolean,
      default: false
    },
    currentQuestionIndex: {
      type: Number,
      default: -1
    },
    questionStartedAt: {
      type: Date,
      default: null
    },
    questionEndsAt: {
      type: Date,
      default: null
    },
    startedAt: {
      type: Date,
      default: null
    },
    endedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

LiveGameSchema.index({ hostId: 1, createdAt: -1 });
LiveGameSchema.index({ status: 1 });

export default mongoose.model('LiveGame', LiveGameSchema);
