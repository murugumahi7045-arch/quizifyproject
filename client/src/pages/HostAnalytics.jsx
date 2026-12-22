import React, { useEffect, useState, useCallback } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Select from '../components/Select';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import api from '../services/api';
import { formatDateTime, getStatusVariant } from '../utils/formatters';

const HostAnalytics = () => {
  const [selectedQuizId, setSelectedQuizId] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/host/analytics', {
        params: selectedQuizId ? { quizId: selectedQuizId } : {}
      });
      setData(res.data.data);
    } catch (err) {
      console.error('Failed to load host analytics:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedQuizId]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading && !data) {
    return (
      <DashboardLayout>
        <div className="flex h-80 items-center justify-center">
          <Loader size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  const quizBreakdown = data?.quizBreakdown || [];
  const participantAttempts = data?.participantAttempts || [];
  const quizzes = data?.quizzes || [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Quiz & Participant Analytics</h1>
            <p className="text-sm text-slate-400 mt-1">
              Evaluate pass rates, average scores, and individual participant submissions.
            </p>
          </div>
          <div className="w-full sm:w-72">
            <Select
              value={selectedQuizId}
              onChange={(e) => setSelectedQuizId(e.target.value)}
              placeholder="All Created Quizzes"
              options={quizzes.map((q) => ({ value: q._id, label: q.title }))}
            />
          </div>
        </div>

        {/* Quiz Score Comparison Chart */}
        <Card title="Quiz Performance Comparison" subtitle="Average percentage and pass rate across your quizzes">
          {quizBreakdown.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={quizBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="title" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      color: '#f1f5f9'
                    }}
                  />
                  <Bar dataKey="averagePercentage" name="Avg Score %" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="passRate" name="Pass Rate %" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-400 py-12 text-center">No quiz statistics available yet.</p>
          )}
        </Card>

        {/* Per-Quiz Summary */}
        <Card title="Quiz Statistics Summary">
          <Table
            headers={['Quiz Title', 'Subject', 'Status', 'Attempts', 'Avg Score', 'Highest', 'Pass Rate']}
            data={quizBreakdown}
            emptyMessage="No quizzes created yet."
            renderRow={(q) => (
              <tr key={q.quizId} className="hover:bg-slate-800/30">
                <td className="px-5 py-3.5 text-sm font-bold text-slate-100">{q.title}</td>
                <td className="px-5 py-3.5 text-xs text-slate-300">{q.subject}</td>
                <td className="px-5 py-3.5">
                  <Badge variant={q.isPublished ? 'success' : 'secondary'}>
                    {q.isPublished ? 'Published' : 'Draft'}
                  </Badge>
                </td>
                <td className="px-5 py-3.5 text-sm text-slate-200">{q.attempts}</td>
                <td className="px-5 py-3.5 text-sm font-semibold text-indigo-300">{q.averagePercentage}%</td>
                <td className="px-5 py-3.5 text-sm text-emerald-400">{q.highestPercentage}%</td>
                <td className="px-5 py-3.5 text-sm text-slate-200">{q.passRate}%</td>
              </tr>
            )}
          />
        </Card>

        {/* Participant Submissions */}
        <Card title="Participant Performance Log">
          <Table
            headers={['Student', 'Quiz', 'Attempt', 'Marks', 'Percentage', 'Status', 'Completed']}
            data={participantAttempts}
            emptyMessage="No participant attempts recorded yet."
            renderRow={(att) => (
              <tr key={att._id} className="hover:bg-slate-800/30">
                <td className="px-5 py-3.5">
                  <p className="text-sm font-semibold text-slate-100">{att.studentId?.name || 'Student'}</p>
                  <p className="text-xs text-slate-400">{att.studentId?.email}</p>
                </td>
                <td className="px-5 py-3.5 text-sm text-slate-300">{att.quizId?.title || '-'}</td>
                <td className="px-5 py-3.5 text-sm text-slate-400">#{att.attemptNumber}</td>
                <td className="px-5 py-3.5 text-sm text-slate-200">
                  {att.score}/{att.totalMarks}
                </td>
                <td className="px-5 py-3.5 text-sm font-bold text-indigo-300">{att.percentage}%</td>
                <td className="px-5 py-3.5">
                  <Badge variant={getStatusVariant(att.performanceStatus)}>{att.performanceStatus}</Badge>
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-400">{formatDateTime(att.completedAt)}</td>
              </tr>
            )}
          />
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default HostAnalytics;
