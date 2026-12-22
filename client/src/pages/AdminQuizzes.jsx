import React, { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, AlertTriangle, Trash2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import SearchBar from '../components/SearchBar';
import Select from '../components/Select';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import api from '../services/api';
import { formatDate } from '../utils/formatters';

const AdminQuizzes = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [search, setSearch] = useState('');
  const [modFilter, setModFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/quizzes', {
        params: {
          search: search.trim(),
          moderationStatus: modFilter,
          page,
          limit: 12
        }
      });
      setQuizzes(res.data.data.quizzes);
      setPagination(res.data.data.pagination);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load quizzes' });
    } finally {
      setLoading(false);
    }
  }, [search, modFilter, page]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const handleModerate = async (quizId, moderationStatus) => {
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.put(`/admin/quizzes/${quizId}/moderate`, {
        moderationStatus
      });
      setFeedback({ type: 'success', text: res.data.message });
      loadQuizzes();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Moderation action failed'
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Quiz Content Moderation</h1>
          <p className="text-sm text-slate-400 mt-1">
            Review all quizzes across creators, flag inappropriate content, or remove invalid assessments.
          </p>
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

        <div className="glass rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-8">
            <SearchBar
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search quizzes by title, subject, or category..."
            />
          </div>
          <div className="md:col-span-4">
            <Select
              value={modFilter}
              onChange={(e) => {
                setModFilter(e.target.value);
                setPage(1);
              }}
              placeholder="All Moderation States"
              options={[
                { value: 'active', label: 'Active' },
                { value: 'flagged', label: 'Flagged' },
                { value: 'removed', label: 'Removed' }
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
              headers={['Quiz', 'Creator', 'Published', 'Moderation', 'Created', 'Actions']}
              data={quizzes}
              emptyMessage="No quizzes found."
              renderRow={(q) => (
                <tr key={q._id} className="hover:bg-slate-800/30">
                  <td className="px-5 py-4">
                    <p className="text-sm font-bold text-slate-100">{q.title}</p>
                    <p className="text-xs text-slate-400">
                      {q.subject} • {q.totalQuestions} Qs • {q.attemptCount || 0} attempts
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-xs font-semibold text-slate-200">{q.createdBy?.name || 'Host'}</p>
                    <p className="text-[11px] text-slate-400">{q.createdBy?.email}</p>
                  </td>
                  <td className="px-5 py-4">
                    <Badge variant={q.isPublished ? 'success' : 'secondary'}>
                      {q.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                  </td>
                  <td className="px-5 py-4">
                    <Badge
                      variant={
                        q.moderationStatus === 'active'
                          ? 'success'
                          : q.moderationStatus === 'flagged'
                          ? 'warning'
                          : 'danger'
                      }
                    >
                      {q.moderationStatus}
                    </Badge>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-400">{formatDate(q.createdAt)}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center space-x-2">
                      {q.moderationStatus !== 'active' && (
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => handleModerate(q._id, 'active')}
                          title="Approve / Restore"
                        >
                          <ShieldCheck size={14} />
                        </Button>
                      )}
                      {q.moderationStatus !== 'flagged' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleModerate(q._id, 'flagged')}
                          title="Flag for review"
                        >
                          <AlertTriangle size={14} className="text-amber-400" />
                        </Button>
                      )}
                      {q.moderationStatus !== 'removed' && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleModerate(q._id, 'removed')}
                          title="Remove from platform"
                        >
                          <Trash2 size={14} />
                        </Button>
                      )}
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
    </DashboardLayout>
  );
};

export default AdminQuizzes;
