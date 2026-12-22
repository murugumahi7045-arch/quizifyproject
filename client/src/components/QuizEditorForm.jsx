import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import Input from './Input';
import Select from './Select';
import Textarea from './Textarea';
import Button from './Button';
import Card from './Card';
import { OPTION_LETTERS } from '../utils/formatters';

const createEmptyQuestion = () => ({
  questionText: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  marks: 1,
  explanation: '',
  timeLimit: 0
});

const QuizEditorForm = ({
  initialData = null,
  onSubmit,
  isSubmitting = false,
  submitLabel = 'Save Quiz'
}) => {
  const [formData, setFormData] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    subject: initialData?.subject || '',
    category: initialData?.category || '',
    difficulty: initialData?.difficulty || 'Medium',
    duration: initialData?.duration ?? 15,
    questionTimeLimit: initialData?.questionTimeLimit ?? 0,
    instructions:
      initialData?.instructions ||
      'Read each question carefully and select the best answer before submitting.',
    allowReview: initialData?.allowReview !== undefined ? initialData.allowReview : true,
    isPublished: initialData?.isPublished || false
  });

  const [questions, setQuestions] = useState(
    initialData?.questions?.length
      ? initialData.questions.map((q) => ({
          _id: q._id,
          questionText: q.questionText || '',
          options: Array.isArray(q.options) && q.options.length === 4 ? [...q.options] : ['', '', '', ''],
          correctAnswer: typeof q.correctAnswer === 'number' ? q.correctAnswer : 0,
          marks: q.marks || 1,
          explanation: q.explanation || '',
          timeLimit: q.timeLimit || 0
        }))
      : [createEmptyQuestion()]
  );

  const [error, setError] = useState('');

  const handleFieldChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    if (error) setError('');
  };

  const updateQuestion = (index, field, value) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === index ? { ...q, [field]: value } : q))
    );
    if (error) setError('');
  };

  const updateOption = (qIndex, optIndex, value) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        const nextOpts = [...q.options];
        nextOpts[optIndex] = value;
        return { ...q, options: nextOpts };
      })
    );
    if (error) setError('');
  };

  const addQuestion = () => {
    setQuestions((prev) => [...prev, createEmptyQuestion()]);
  };

  const removeQuestion = (index) => {
    if (questions.length <= 1) {
      setError('A quiz must retain at least 1 question.');
      return;
    }
    setQuestions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const validateAndSubmit = async (publishTarget) => {
    if (!formData.title.trim() || !formData.description.trim() || !formData.subject.trim() || !formData.category.trim()) {
      setError('Title, description, subject, and category are required.');
      return;
    }

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (!q.questionText.trim()) {
        setError(`Question ${i + 1}: question text is required.`);
        return;
      }
      if (q.options.some((opt) => !opt.trim())) {
        setError(`Question ${i + 1}: all 4 answer options (A, B, C, D) must be filled in.`);
        return;
      }
      if (Number(q.marks) < 1) {
        setError(`Question ${i + 1}: marks must be at least 1.`);
        return;
      }
    }

    const payload = {
      ...formData,
      duration: Number(formData.duration) || 15,
      questionTimeLimit: Number(formData.questionTimeLimit) || 0,
      isPublished: publishTarget,
      questions: questions.map((q) => ({
        ...(q._id ? { _id: q._id } : {}),
        questionText: q.questionText.trim(),
        options: q.options.map((opt) => opt.trim()),
        correctAnswer: Number(q.correctAnswer),
        marks: Number(q.marks) || 1,
        explanation: q.explanation.trim(),
        timeLimit: Number(q.timeLimit) || 0
      }))
    };

    const res = await onSubmit(payload);
    if (res && !res.success && res.message) {
      setError(res.message);
    }
  };

  const totalMarks = questions.reduce((sum, q) => sum + (Number(q.marks) || 1), 0);

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center space-x-2 bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl">
          <AlertCircle size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Quiz Metadata */}
      <Card title="Quiz Configuration" subtitle="Set general details, timing, and review settings.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Input
            label="Quiz Title"
            name="title"
            value={formData.title}
            onChange={handleFieldChange}
            placeholder="e.g., Full-Stack MERN Architecture Assessment"
            required
            className="md:col-span-2"
          />

          <Textarea
            label="Description"
            name="description"
            value={formData.description}
            onChange={handleFieldChange}
            placeholder="Briefly describe what students will be tested on..."
            rows={3}
            required
            className="md:col-span-2"
          />

          <Input
            label="Subject"
            name="subject"
            value={formData.subject}
            onChange={handleFieldChange}
            placeholder="e.g., Web Development, Databases"
            required
          />

          <Input
            label="Category"
            name="category"
            value={formData.category}
            onChange={handleFieldChange}
            placeholder="e.g., Backend Engineering"
            required
          />

          <Select
            label="Difficulty Level"
            name="difficulty"
            value={formData.difficulty}
            onChange={handleFieldChange}
            options={[
              { value: 'Easy', label: 'Easy' },
              { value: 'Medium', label: 'Medium' },
              { value: 'Hard', label: 'Hard' }
            ]}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Total Duration (mins)"
              type="number"
              name="duration"
              min={1}
              max={300}
              value={formData.duration}
              onChange={handleFieldChange}
              required
            />
            <Input
              label="Per-Q Timer (sec, 0=off)"
              type="number"
              name="questionTimeLimit"
              min={0}
              max={300}
              value={formData.questionTimeLimit}
              onChange={handleFieldChange}
            />
          </div>

          <Textarea
            label="Instructions for Students"
            name="instructions"
            value={formData.instructions}
            onChange={handleFieldChange}
            rows={2}
            className="md:col-span-2"
          />

          <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="flex items-center space-x-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                name="allowReview"
                checked={formData.allowReview}
                onChange={handleFieldChange}
                className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-slate-300">
                Allow students to review correct answers & explanations after submission
              </span>
            </label>

            <div className="text-xs font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5 rounded-lg">
              {questions.length} Question{questions.length !== 1 ? 's' : ''} • {totalMarks} Total Marks
            </div>
          </div>
        </div>
      </Card>

      {/* Questions Builder */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-100">Multiple-Choice Questions</h2>
            <p className="text-xs text-slate-400">Add 4 answer options per question and select the correct answer.</p>
          </div>
          <Button variant="secondary" size="sm" onClick={addQuestion} className="space-x-1.5">
            <Plus size={16} />
            <span>Add Question</span>
          </Button>
        </div>

        {questions.map((q, qIdx) => (
          <Card key={qIdx} className="border border-slate-800/90">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <span className="text-sm font-bold text-indigo-300">Question #{qIdx + 1}</span>
                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-2">
                    <label className="text-xs text-slate-400 font-semibold">Marks:</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={q.marks}
                      onChange={(e) => updateQuestion(qIdx, 'marks', Number(e.target.value) || 1)}
                      className="w-16 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 text-center"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeQuestion(qIdx)}
                    className="text-slate-400 hover:text-red-400 p-1.5 rounded-lg hover:bg-red-500/10 transition-colors"
                    title="Delete question"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <Textarea
                label="Question Text"
                rows={2}
                value={q.questionText}
                onChange={(e) => updateQuestion(qIdx, 'questionText', e.target.value)}
                placeholder="Enter your question prompt..."
                required
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {OPTION_LETTERS.map((letter, optIdx) => {
                  const isCorrect = Number(q.correctAnswer) === optIdx;
                  return (
                    <div
                      key={letter}
                      className={`p-3 rounded-xl border transition-all ${
                        isCorrect
                          ? 'bg-emerald-500/10 border-emerald-500/40'
                          : 'bg-slate-900/50 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          Option {letter}
                        </span>
                        <label className="flex items-center space-x-1.5 cursor-pointer text-xs">
                          <input
                            type="radio"
                            name={`correct-${qIdx}`}
                            checked={isCorrect}
                            onChange={() => updateQuestion(qIdx, 'correctAnswer', optIdx)}
                            className="text-emerald-500 focus:ring-emerald-500"
                          />
                          <span className={isCorrect ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
                            Correct Answer
                          </span>
                        </label>
                      </div>
                      <input
                        type="text"
                        value={q.options[optIdx]}
                        onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                        placeholder={`Enter Option ${letter}`}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                    </div>
                  );
                })}
              </div>

              <Input
                label="Explanation (Optional — shown after submission if review is enabled)"
                value={q.explanation}
                onChange={(e) => updateQuestion(qIdx, 'explanation', e.target.value)}
                placeholder="Explain why the correct answer is right..."
              />
            </div>
          </Card>
        ))}
      </div>

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <Button
          variant="secondary"
          onClick={() => validateAndSubmit(false)}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Saving...' : 'Save as Draft'}
        </Button>
        <Button
          variant="primary"
          onClick={() => validateAndSubmit(true)}
          disabled={isSubmitting}
          className="space-x-2"
        >
          <CheckCircle2 size={16} />
          <span>{isSubmitting ? 'Publishing...' : `${submitLabel} & Publish`}</span>
        </Button>
      </div>
    </div>
  );
};

export default QuizEditorForm;
