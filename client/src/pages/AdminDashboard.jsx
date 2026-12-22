import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Presentation,
  FileText,
  Activity,
  Radio,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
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
import StatCard from '../components/StatCard';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loader from '../components/Loader';
import api from '../services/api';
import { formatDate, getRoleLabel } from '../utils/formatters';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/admin/dashboard');
        setData(res.data.data);
      } catch (err) {
        console.error('Admin dashboard error:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-80 items-center justify-center">
          <Loader size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  const stats = data?.stats || {};
  const recentUsers = data?.recentUsers || [];
  const recentQuizzes = data?.recentQuizzes || [];
  const subjectDistribution = data?.subjectDistribution || [];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center gap-2.5">
              <ShieldCheck className="text-indigo-400" size={28} />
              <span>Administrator Control Center</span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Monitor platform usage, manage host and student accounts, and oversee quiz quality.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/admin/users">
              <Button variant="secondary" className="space-x-2">
                <Users size={16} />
                <span>Manage Users</span>
              </Button>
            </Link>
            <Link to="/admin/quizzes">
              <Button className="space-x-2">
                <FileText size={16} />
                <span>Moderate Quizzes</span>
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard
            title="Registered Students"
            value={stats.totalStudents ?? 0}
            subtitle="Learner accounts"
            icon={Users}
            accent="indigo"
          />
          <StatCard
            title="Quiz Creators / Hosts"
            value={stats.totalHosts ?? 0}
            subtitle={`${stats.activeHosts ?? 0} active`}
            icon={Presentation}
            accent="sky"
          />
          <StatCard
            title="Total Quizzes"
            value={stats.totalQuizzes ?? 0}
            subtitle={`${stats.publishedQuizzes ?? 0} published`}
            icon={FileText}
            accent="violet"
          />
          <StatCard
            title="Quiz Attempts"
            value={stats.totalAttempts ?? 0}
            subtitle={`Avg score: ${stats.platformAvgScore ?? 0}%`}
            icon={Activity}
            accent="emerald"
          />
          <StatCard
            title="Live Competitions"
            value={stats.totalLiveGames ?? 0}
            subtitle={`${stats.activeLiveGames ?? 0} currently active`}
            icon={Radio}
            accent="amber"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Quizzes by Subject" subtitle="Distribution across content areas" className="lg:col-span-2">
            {subjectDistribution.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="subject" stroke="#94a3b8" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#f1f5f9'
                      }}
                    />
                    <Bar dataKey="count" name="Quizzes" fill="#818cf8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-slate-400 py-16 text-center">No quiz subject data yet.</p>
            )}
          </Card>

          <Card title="Assessment Health" subtitle="Platform-wide metrics">
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                <p className="text-xs text-slate-400">Platform Average Score</p>
                <p className="text-2xl font-extrabold text-indigo-300 mt-1">{stats.platformAvgScore ?? 0}%</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                <p className="text-xs text-slate-400">Platform Accuracy</p>
                <p className="text-2xl font-extrabold text-emerald-400 mt-1">{stats.platformAccuracy ?? 0}%</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                <p className="text-xs text-slate-400">Flagged Quizzes</p>
                <p className="text-2xl font-extrabold text-amber-400 mt-1">{stats.flaggedQuizzes ?? 0}</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card
            title="Recently Registered Users"
            footer={
              <div className="flex justify-end">
                <Link to="/admin/users" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                  <span>View All Users</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            }
          >
            <div className="divide-y divide-slate-800/80">
              {recentUsers.map((u) => (
                <div key={u._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-100 truncate">{u.name}</p>
                    <p className="text-xs text-slate-400 truncate">{u.email}</p>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <Badge variant={u.role === 'admin' ? 'danger' : u.role === 'host' ? 'info' : 'primary'}>
                      {getRoleLabel(u.role)}
                    </Badge>
                    <Badge variant={u.isActive ? 'success' : 'secondary'}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card
            title="Recent Platform Quizzes"
            footer={
              <div className="flex justify-end">
                <Link to="/admin/quizzes" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                  <span>Moderate All Quizzes</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            }
          >
            <div className="divide-y divide-slate-800/80">
              {recentQuizzes.map((q) => (
                <div key={q._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-100 truncate">{q.title}</p>
                    <p className="text-xs text-slate-400 truncate">
                      by {q.createdBy?.name || 'Host'} • {formatDate(q.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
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
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
