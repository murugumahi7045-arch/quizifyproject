import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import QuizEditorForm from '../components/QuizEditorForm';
import api from '../services/api';

const CreateQuiz = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleCreate = async (payload) => {
    setIsSubmitting(true);
    try {
      await api.post('/quizzes', payload);
      navigate('/host/quizzes');
      return { success: true };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to create quiz'
      };
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Link to="/host/quizzes" className="inline-flex items-center space-x-1.5 text-sm text-slate-400 hover:text-indigo-400 mb-2">
              <ArrowLeft size={16} />
              <span>Back to My Quizzes</span>
            </Link>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Create New Quiz</h1>
            <p className="text-sm text-slate-400 mt-1">
              Design questions, assign marks, set timers, and publish to the Quiz Library.
            </p>
          </div>
        </div>

        <QuizEditorForm onSubmit={handleCreate} isSubmitting={isSubmitting} submitLabel="Create" />
      </div>
    </DashboardLayout>
  );
};

export default CreateQuiz;
