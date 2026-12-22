import mongoose from 'mongoose';

const QuestionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      maxlength: [1000, 'Question text cannot exceed 1000 characters']
    },
    options: {
      type: [String],
      required: [true, 'Four answer options are required'],
      validate: {
        validator: function (arr) {
          return (
            Array.isArray(arr) &&
            arr.length === 4 &&
            arr.every((opt) => typeof opt === 'string' && opt.trim().length > 0)
          );
        },
        message: 'Each question must have exactly 4 non-empty options'
      }
    },
    correctAnswer: {
      type: Number,
      required: [true, 'Correct answer index is required'],
      min: [0, 'Correct answer index must be between 0 and 3'],
      max: [3, 'Correct answer index must be between 0 and 3']
    },
    marks: {
      type: Number,
      required: true,
      min: [1, 'Marks must be at least 1'],
      max: [100, 'Marks cannot exceed 100'],
      default: 1
    },
    explanation: {
      type: String,
      trim: true,
      maxlength: [1000, 'Explanation cannot exceed 1000 characters'],
      default: ''
    },
    timeLimit: {
      type: Number,
      min: [0, 'Question time limit cannot be negative'],
      max: [600, 'Question time limit cannot exceed 600 seconds'],
      default: 0
    }
  },
  { _id: true }
);

const QuizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Quiz title is required'],
      trim: true,
      minlength: [3, 'Quiz title must be at least 3 characters'],
      maxlength: [150, 'Quiz title cannot exceed 150 characters']
    },
    description: {
      type: String,
      required: [true, 'Quiz description is required'],
      trim: true,
      maxlength: [1500, 'Description cannot exceed 1500 characters']
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: [80, 'Subject cannot exceed 80 characters']
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: [80, 'Category cannot exceed 80 characters']
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium'
    },
    questions: {
      type: [QuestionSchema],
      default: []
    },
    duration: {
      type: Number,
      required: [true, 'Quiz duration in minutes is required'],
      min: [1, 'Duration must be at least 1 minute'],
      max: [300, 'Duration cannot exceed 300 minutes'],
      default: 15
    },
    questionTimeLimit: {
      type: Number,
      min: [0, 'Question timer cannot be negative'],
      max: [300, 'Question timer cannot exceed 300 seconds'],
      default: 0
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: [2000, 'Instructions cannot exceed 2000 characters'],
      default: 'Read each question carefully and select the best answer before submitting.'
    },
    allowReview: {
      type: Boolean,
      default: true
    },
    totalQuestions: {
      type: Number,
      default: 0
    },
    totalMarks: {
      type: Number,
      default: 0
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    isPublished: {
      type: Boolean,
      default: false
    },
    moderationStatus: {
      type: String,
      enum: ['active', 'flagged', 'removed'],
      default: 'active'
    },
    moderationNote: {
      type: String,
      trim: true,
      default: ''
    },
    attemptCount: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

QuizSchema.index({ isPublished: 1, moderationStatus: 1, subject: 1, category: 1, difficulty: 1 });
QuizSchema.index({ createdBy: 1, createdAt: -1 });
QuizSchema.index({ title: 'text', description: 'text', subject: 'text', category: 'text' });

// Automatically compute totalQuestions and totalMarks before save
QuizSchema.pre('save', function (next) {
  const qs = Array.isArray(this.questions) ? this.questions : [];
  this.totalQuestions = qs.length;
  this.totalMarks = qs.reduce((sum, q) => sum + (Number(q.marks) || 1), 0);
  next();
});

export default mongoose.model('Quiz', QuizSchema);
