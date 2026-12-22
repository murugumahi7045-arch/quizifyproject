import Quiz from '../models/Quiz.js';
import { sanitizeQuizForStudent, validateQuizForPublish } from '../services/quizEvaluationService.js';

// @desc    Get published quizzes for Quiz Library (with search, filters, pagination)
// @route   GET /api/quizzes
// @access  Public / Authenticated
export const getQuizzes = async (req, res, next) => {
  try {
    const {
      search = '',
      subject = '',
      category = '',
      difficulty = '',
      page = 1,
      limit = 9
    } = req.query;

    const query = {
      isPublished: true,
      moderationStatus: 'active'
    };

    if (subject) query.subject = subject;
    if (category) query.category = category;
    if (difficulty && ['Easy', 'Medium', 'Hard'].includes(difficulty)) {
      query.difficulty = difficulty;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { title: regex },
        { description: regex },
        { subject: regex },
        { category: regex }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));
    const skip = (pageNum - 1) * limitNum;

    const [quizzes, total, subjects, categories] = await Promise.all([
      Quiz.find(query)
        .select('-questions.correctAnswer -questions.explanation')
        .populate('createdBy', 'name institution')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Quiz.countDocuments(query),
      Quiz.distinct('subject', { isPublished: true, moderationStatus: 'active' }),
      Quiz.distinct('category', { isPublished: true, moderationStatus: 'active' })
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
        },
        filters: {
          subjects: subjects.sort(),
          categories: categories.sort(),
          difficulties: ['Easy', 'Medium', 'Hard']
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single quiz (sanitized unless creator/admin in edit mode)
// @route   GET /api/quizzes/:id
// @access  Public / Optional Auth
export const getQuizById = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id).populate('createdBy', 'name email institution');

    if (!quiz) {
      res.status(404);
      throw new Error('Quiz not found');
    }

    const isOwner = req.user && String(quiz.createdBy?._id || quiz.createdBy) === String(req.user._id);
    const isAdmin = req.user && req.user.role === 'admin';
    const isEditMode = req.query.mode === 'edit';

    if ((!quiz.isPublished || quiz.moderationStatus !== 'active') && !isOwner && !isAdmin) {
      res.status(403);
      throw new Error('This quiz is not currently available');
    }

    if (isEditMode && (isOwner || isAdmin)) {
      return res.json({
        success: true,
        data: quiz
      });
    }

    res.json({
      success: true,
      data: sanitizeQuizForStudent(quiz)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new quiz
// @route   POST /api/quizzes
// @access  Private (host, admin)
export const createQuiz = async (req, res, next) => {
  try {
    const {
      title,
      description,
      subject,
      category,
      difficulty,
      questions,
      duration,
      questionTimeLimit,
      instructions,
      allowReview,
      isPublished
    } = req.body;

    const quiz = new Quiz({
      title,
      description,
      subject,
      category,
      difficulty: difficulty || 'Medium',
      questions: Array.isArray(questions) ? questions : [],
      duration: Number(duration) || 15,
      questionTimeLimit: Number(questionTimeLimit) || 0,
      instructions: instructions || undefined,
      allowReview: allowReview !== undefined ? Boolean(allowReview) : true,
      createdBy: req.user._id,
      isPublished: false
    });

    if (isPublished) {
      const validationErrors = validateQuizForPublish(quiz);
      if (validationErrors.length > 0) {
        res.status(400);
        throw new Error(validationErrors[0]);
      }
      quiz.isPublished = true;
    }

    await quiz.save();

    res.status(201).json({
      success: true,
      message: quiz.isPublished ? 'Quiz created and published successfully' : 'Quiz draft saved successfully',
      data: quiz
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an existing quiz
// @route   PUT /api/quizzes/:id
// @access  Private (host owner, admin)
export const updateQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      res.status(404);
      throw new Error('Quiz not found');
    }

    const isOwner = String(quiz.createdBy) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to edit this quiz');
    }

    const updatableFields = [
      'title',
      'description',
      'subject',
      'category',
      'difficulty',
      'questions',
      'duration',
      'questionTimeLimit',
      'instructions',
      'allowReview'
    ];

    updatableFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        quiz[field] = req.body[field];
      }
    });

    if (req.body.isPublished !== undefined) {
      if (req.body.isPublished) {
        const validationErrors = validateQuizForPublish(quiz);
        if (validationErrors.length > 0) {
          res.status(400);
          throw new Error(validationErrors[0]);
        }
        quiz.isPublished = true;
      } else {
        quiz.isPublished = false;
      }
    } else if (quiz.isPublished) {
      const validationErrors = validateQuizForPublish(quiz);
      if (validationErrors.length > 0) {
        res.status(400);
        throw new Error(validationErrors[0]);
      }
    }

    await quiz.save();

    res.json({
      success: true,
      message: 'Quiz updated successfully',
      data: quiz
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Publish or unpublish a quiz
// @route   PATCH /api/quizzes/:id/publish
// @access  Private (host owner, admin)
export const togglePublishQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      res.status(404);
      throw new Error('Quiz not found');
    }

    const isOwner = String(quiz.createdBy) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to modify this quiz');
    }

    const nextState = req.body.isPublished !== undefined ? Boolean(req.body.isPublished) : !quiz.isPublished;

    if (nextState) {
      if (quiz.moderationStatus === 'removed') {
        res.status(403);
        throw new Error('Removed quizzes cannot be published');
      }
      const validationErrors = validateQuizForPublish(quiz);
      if (validationErrors.length > 0) {
        res.status(400);
        throw new Error(validationErrors[0]);
      }
    }

    quiz.isPublished = nextState;
    await quiz.save();

    res.json({
      success: true,
      message: quiz.isPublished ? 'Quiz published successfully' : 'Quiz unpublished (moved to draft)',
      data: quiz
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a quiz
// @route   DELETE /api/quizzes/:id
// @access  Private (host owner, admin)
export const deleteQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      res.status(404);
      throw new Error('Quiz not found');
    }

    const isOwner = String(quiz.createdBy) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to delete this quiz');
    }

    await quiz.deleteOne();

    res.json({
      success: true,
      message: 'Quiz deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
