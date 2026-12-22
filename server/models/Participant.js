import mongoose from 'mongoose';

const LiveAnswerSchema = new mongoose.Schema(
  {
    questionIndex: {
      type: Number,
      required: true
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    selectedOption: {
      type: Number,
      default: null
    },
    isCorrect: {
      type: Boolean,
      required: true
    },
    marksAwarded: {
      type: Number,
      required: true,
      default: 0
    },
    responseTimeMs: {
      type: Number,
      default: 0
    },
    answeredAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const ParticipantSchema = new mongoose.Schema(
  {
    liveGameId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LiveGame',
      required: true
    },
    pin: {
      type: String,
      required: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    clientId: {
      type: String,
      default: null
    },
    displayName: {
      type: String,
      required: [true, 'Display name is required'],
      trim: true,
      minlength: [1, 'Display name is required'],
      maxlength: [40, 'Display name cannot exceed 40 characters']
    },
    attemptNumber: {
      type: Number,
      default: 1,
      min: 1
    },
    socketId: {
      type: String,
      default: null
    },
    isConnected: {
      type: Boolean,
      default: true
    },
    score: {
      type: Number,
      default: 0
    },
    correctCount: {
      type: Number,
      default: 0
    },
    incorrectCount: {
      type: Number,
      default: 0
    },
    answeredCount: {
      type: Number,
      default: 0
    },
    totalResponseTimeMs: {
      type: Number,
      default: 0
    },
    answers: {
      type: [LiveAnswerSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

ParticipantSchema.index({ liveGameId: 1, userId: 1 });
ParticipantSchema.index({ liveGameId: 1, clientId: 1 });
ParticipantSchema.index({ pin: 1, score: -1 });

export default mongoose.model('Participant', ParticipantSchema);
