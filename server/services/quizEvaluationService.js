export const sanitizeQuizForStudent = (quizDoc) => {
  const quiz = quizDoc.toObject ? quizDoc.toObject() : { ...quizDoc };
  return {
    ...quiz,
    questions: (quiz.questions || []).map((q, index) => ({
      _id: q._id,
      index,
      questionText: q.questionText,
      options: q.options,
      marks: q.marks,
      timeLimit: q.timeLimit || 0
    }))
  };
};

export const validateQuizForPublish = (quiz) => {
  const errors = [];
  if (!quiz.title || quiz.title.trim().length < 3) {
    errors.push('Quiz title must be at least 3 characters.');
  }
  if (!quiz.questions || quiz.questions.length === 0) {
    errors.push('A quiz must have at least 1 question before it can be published.');
  } else {
    quiz.questions.forEach((q, idx) => {
      if (!q.questionText || !q.questionText.trim()) {
        errors.push(`Question ${idx + 1}: question text is required.`);
      }
      if (!Array.isArray(q.options) || q.options.length !== 4 || q.options.some((opt) => !opt || !opt.trim())) {
        errors.push(`Question ${idx + 1}: all 4 answer options must be non-empty.`);
      }
      if (typeof q.correctAnswer !== 'number' || q.correctAnswer < 0 || q.correctAnswer > 3) {
        errors.push(`Question ${idx + 1}: correct answer must be selected (Option A-D).`);
      }
      if (!q.marks || Number(q.marks) < 1) {
        errors.push(`Question ${idx + 1}: marks must be at least 1.`);
      }
    });
  }
  return errors;
};

export const getPerformanceStatus = (percentage) => {
  if (percentage >= 85) return 'Excellent';
  if (percentage >= 65) return 'Good';
  if (percentage >= 45) return 'Average';
  return 'Needs Improvement';
};

export const evaluateQuizSubmission = ({ quiz, submittedAnswers = [] }) => {
  const answerMap = new Map();

  if (Array.isArray(submittedAnswers)) {
    for (const item of submittedAnswers) {
      if (item && item.questionId) {
        answerMap.set(String(item.questionId), item.selectedOption);
      }
    }
  } else if (submittedAnswers && typeof submittedAnswers === 'object') {
    for (const [qId, opt] of Object.entries(submittedAnswers)) {
      answerMap.set(String(qId), opt);
    }
  }

  let correctAnswers = 0;
  let incorrectAnswers = 0;
  let unansweredQuestions = 0;
  let score = 0;
  let totalMarks = 0;

  const evaluatedAnswers = quiz.questions.map((question) => {
    const qMarks = Number(question.marks) || 1;
    totalMarks += qMarks;

    const rawSelection = answerMap.get(String(question._id));
    const hasValidSelection =
      rawSelection !== null &&
      rawSelection !== undefined &&
      rawSelection !== '' &&
      Number.isInteger(Number(rawSelection)) &&
      Number(rawSelection) >= 0 &&
      Number(rawSelection) <= 3;

    if (!hasValidSelection) {
      unansweredQuestions += 1;
      return {
        questionId: question._id,
        selectedOption: null,
        isCorrect: false,
        marksAwarded: 0
      };
    }

    const selectedOption = Number(rawSelection);
    const isCorrect = selectedOption === question.correctAnswer;

    if (isCorrect) {
      correctAnswers += 1;
      score += qMarks;
    } else {
      incorrectAnswers += 1;
    }

    return {
      questionId: question._id,
      selectedOption,
      isCorrect,
      marksAwarded: isCorrect ? qMarks : 0
    };
  });

  const percentage = totalMarks > 0 ? Number(((score / totalMarks) * 100).toFixed(2)) : 0;
  const performanceStatus = getPerformanceStatus(percentage);

  return {
    answers: evaluatedAnswers,
    totalQuestions: quiz.questions.length,
    correctAnswers,
    incorrectAnswers,
    unansweredQuestions,
    totalMarks,
    score,
    percentage,
    performanceStatus
  };
};
