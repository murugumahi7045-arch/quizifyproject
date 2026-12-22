import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  Edit,
  Trash2,
  Globe,
  EyeOff,
  Radio
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import SearchBar from '../components/SearchBar';
import Select from '../components/Select';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Table from '../components/Table';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import Modal from '../components/Modal';
import Input from '../components/Input';
import Loader from '../components/Loader';
import api from '../services/api';
import { formatDate, getDifficultyVariant } from '../utils/formatters';

const HostQuizManagement = () => {
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [liveTarget, setLiveTarget] = useState(null);
  const [liveConfig, setLiveConfig] = useState({
    title: '',
    participationPolicy: 'unlimited_guest',
    questionTimeLimit: 20,
    autoAdvance: true
  });
  const [creatingLive, setCreatingLive] = useState(false);

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/host/quizzes', {
        params: { search: search.trim(), status: statusFilter, page, limit: 10 }
      });
      setQuizzes(res.data.data.quizzes);
      setPagination(res.data.data.pagination);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load quizzes' });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const handleTogglePublish = async (quiz) => {
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.patch(`/quizzes/${quiz._id}/publish`, {
        isPublished: !quiz.isPublished
      });
      setFeedback({ type: 'success', text: res.data.message });
      loadQuizzes();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update publication status'
      });
    }
  };

  const handleDeleteQuiz = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/quizzes/${deleteTarget._id}`);
      setFeedback({ type: 'success', text: 'Quiz deleted successfully.' });
      setDeleteTarget(null);
      loadQuizzes();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete quiz'
      });
      setDeleteTarget(null);
    }
  };

  const openLiveModal = (quiz) => {
    setLiveTarget(quiz);
    setLiveConfig({
      title: `${quiz.title} — Live Battle`,
      participationPolicy: 'unlimited_guest',
      questionTimeLimit: quiz.questionTimeLimit > 0 ? quiz.questionTimeLimit : 20,
      autoAdvance: true
    });
  };

  const handleCreateLiveGame = async (e) => {
    e.preventDefault();
    if (!liveTarget) return;
    setCreatingLive(true);
    try {
      const res = await api.post('/live/create', {
        quizId: liveTarget._id,
        ...liveConfig,
        questionTimeLimit: Number(liveConfig.questionTimeLimit) || 20
      });
      const pin = res.data.data.pin;
      setLiveTarget(null);
      navigate(`/live/lobby/${pin}`);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to launch live competition'
      });
      setLiveTarget(null);
    } finally {
      setCreatingLive(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Manage My Quizzes</h1>
            <p className="text-sm text-slate-400 mt-1">
              Edit assessments, publish to the library, or launch live Socket.IO competitions.
            </p>
          </div>
          <Link to="/host/quizzes/create">
            <Button className="space-x-2">
              <PlusCircle size={16} />
              <span>Create Quiz</span>
            </Button>
          </Link>
        </div>

        {feedback.text && (
          <div
            className={`text-sm px-4 py-3 rounded-xl border ${
              feedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-red-500/10 border-red-500/30 text-red-400'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="glass rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-8">
            <SearchBar
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search your quizzes by title, subject, or category..."
            />
          </div>
          <div className="md:col-span-4">
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              placeholder="All Statuses"
              options={[
                { value: 'published', label: 'Published Only' },
                { value: 'draft', label: 'Drafts Only' }
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader size="lg" />
          </div>
        ) : (
          <Card>
            <Table
              headers={['Quiz', 'Difficulty', 'Qs / Marks', 'Status', 'Attempts', 'Created', 'Actions']}
              data={quizzes}
              emptyMessage="No quizzes found. Click Create Quiz to get started."
              renderRow={(quiz) => (
                <tr key={quiz._id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-5 py-4">
                    <p className="text-sm font-bold text-slate-100">{quiz.title}</p>
                    <p className="text-xs text-slate-400">
                      {quiz.subject} • {quiz.category}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <Badge variant={getDifficultyVariant(quiz.difficulty)}>{quiz.difficulty}</Badge>
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-300">
                    {quiz.totalQuestions} Qs / {quiz.totalMarks} pts
                  </td>
                  <td className="px-5 py-4">
                    <Badge variant={quiz.isPublished ? 'success' : 'secondary'}>
                      {quiz.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-300">{quiz.attemptCount || 0}</td>
                  <td className="px-5 py-4 text-xs text-slate-400">{formatDate(quiz.createdAt)}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => openLiveModal(quiz)}
                        title="Launch Live Competition"
                        className="space-x-1"
                      >
                        <Radio size={13} />
                        <span>Live</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleTogglePublish(quiz)}
                        title={quiz.isPublished ? 'Unpublish' : 'Publish'}
                      >
                        {quiz.isPublished ? <EyeOff size={14} /> : <Globe size={14} />}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/host/quizzes/${quiz._id}/edit`)}
                        title="Edit Quiz"
                      >
                        <Edit size={14} />
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setDeleteTarget(quiz)}
                        title="Delete Quiz"
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </td>
                </tr>
              )}
            />
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(p) => setPage(p)}
              className="mt-4"
            />
          </Card>
        )}
      </div>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Quiz?"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        confirmText="Delete Quiz"
        onConfirm={handleDeleteQuiz}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Launch Live Competition Modal */}
      <Modal
        isOpen={Boolean(liveTarget)}
        onClose={() => setLiveTarget(null)}
        title="Launch Live Quiz Competition"
        size="md"
      >
        <form onSubmit={handleCreateLiveGame} className="space-y-4">
          <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-200">
            Quiz: <strong>{liveTarget?.title}</strong> ({liveTarget?.totalQuestions} questions)
          </div>

          <Input
            label="Session Title"
            value={liveConfig.title}
            onChange={(e) => setLiveConfig((p) => ({ ...p, title: e.target.value }))}
            required
          />

          <Select
            label="Participation & Attempt Policy"
            value={liveConfig.participationPolicy}
            onChange={(e) => setLiveConfig((p) => ({ ...p, participationPolicy: e.target.value }))}
            options={[
              { value: 'unlimited_guest', label: 'A. Unlimited Guest Participation' },
              { value: 'one_attempt', label: 'B. One Attempt Per Participant (Sign-In Required)' },
              { value: 'two_attempts', label: 'C. Two Attempts Per Participant (Sign-In Required)' }
            ]}
            required
          />

          <Input
            label="Seconds Per Question"
            type="number"
            min={5}
            max={180}
            value={liveConfig.questionTimeLimit}
            onChange={(e) => setLiveConfig((p) => ({ ...p, questionTimeLimit: e.target.value }))}
            required
          />

          <label className="flex items-center space-x-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={liveConfig.autoAdvance}
              onChange={(e) => setLiveConfig((p) => ({ ...p, autoAdvance: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-sm text-slate-300">
              Automatically advance to next question after timer expires
            </span>
          </label>

          <div className="flex justify-end space-x-3 pt-3 border-t border-slate-800">
            <Button variant="outline" onClick={() => setLiveTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creatingLive} className="space-x-2">
              <Radio size={15} />
              <span>{creatingLive ? 'Generating PIN...' : 'Generate 6-Digit PIN'}</span>
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default HostQuizManagement;
