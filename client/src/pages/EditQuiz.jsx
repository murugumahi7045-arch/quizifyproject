import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import QuizEditorForm from '../components/QuizEditorForm';
import Loader from '../components/Loader';
import api from '../services/api';

const EditQuiz = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadQuiz = async () => {
      try {
        const res = await api.get(`/quizzes/${id}`, { params: { mode: 'edit' } });
        setQuiz(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load quiz for editing');
      } finally {
        setLoading(false);
      }
    };
    loadQuiz();
  }, [id]);

  const handleUpdate = async (payload) => {
    setIsSubmitting(true);
    try {
      await api.put(`/quizzes/${id}`, payload);
      navigate('/host/quizzes');
      return { success: true };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to update quiz'
      };
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-80 items-center justify-center">
          <Loader size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <Link to="/host/quizzes" className="inline-flex items-center space-x-1.5 text-sm text-slate-400 hover:text-indigo-400 mb-2">
            <ArrowLeft size={16} />
            <span>Back to My Quizzes</span>
          </Link>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Edit Quiz</h1>
          <p className="text-sm text-slate-400 mt-1">
            Modify questions, options, marks, or publication status.
          </p>
        </div>

        {error ? (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm">
            {error}
          </div>
        ) : (
          <QuizEditorForm
            initialData={quiz}
            onSubmit={handleUpdate}
            isSubmitting={isSubmitting}
            submitLabel="Update"
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default EditQuiz;
