import mongoose from 'mongoose';

const AnswerRecordSchema = new mongoose.Schema(
  {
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
    }
  },
  { _id: false }
);

const QuizAttemptSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true
    },
    attemptNumber: {
      type: Number,
      required: true,
      min: 1
    },
    answers: {
      type: [AnswerRecordSchema],
      default: []
    },
    totalQuestions: {
      type: Number,
      required: true
    },
    correctAnswers: {
      type: Number,
      required: true
    },
    incorrectAnswers: {
      type: Number,
      required: true
    },
    unansweredQuestions: {
      type: Number,
      required: true,
      default: 0
    },
    totalMarks: {
      type: Number,
      required: true
    },
    score: {
      type: Number,
      required: true
    },
    percentage: {
      type: Number,
      required: true
    },
    performanceStatus: {
      type: String,
      enum: ['Excellent', 'Good', 'Average', 'Needs Improvement'],
      required: true
    },
    timeTakenSeconds: {
      type: Number,
      default: 0,
      min: 0
    },
    completedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

QuizAttemptSchema.index({ studentId: 1, completedAt: -1 });
QuizAttemptSchema.index({ studentId: 1, quizId: 1, attemptNumber: 1 });
QuizAttemptSchema.index({ quizId: 1, completedAt: -1 });

export default mongoose.model('QuizAttempt', QuizAttemptSchema);
