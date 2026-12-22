import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  HelpCircle,
  Users,
  Activity,
  TrendingUp,
  PlusCircle,
  Radio,
  ArrowRight
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loader from '../components/Loader';
import api from '../services/api';
import { formatDateTime, getStatusVariant } from '../utils/formatters';

const HostDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/host/dashboard');
        setData(res.data.data);
      } catch (err) {
        console.error('Host dashboard error:', err);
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
  const recentQuizzes = data?.recentQuizzes || [];
  const recentAttempts = data?.recentAttempts || [];
  const recentLiveGames = data?.recentLiveGames || [];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Quiz Creator & Host Studio
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Build interactive assessments, launch real-time competitions, and inspect learner scores.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/host/quizzes">
              <Button variant="secondary" className="space-x-2">
                <Radio size={16} className="text-violet-400" />
                <span>Host Live Game</span>
              </Button>
            </Link>
            <Link to="/host/quizzes/create">
              <Button className="space-x-2">
                <PlusCircle size={16} />
                <span>Create New Quiz</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Host KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard
            title="Quizzes Created"
            value={stats.totalQuizzes ?? 0}
            subtitle={`${stats.publishedQuizzes ?? 0} published`}
            icon={FileText}
            accent="indigo"
          />
          <StatCard
            title="Total Questions"
            value={stats.totalQuestions ?? 0}
            subtitle="Across your quizzes"
            icon={HelpCircle}
            accent="sky"
          />
          <StatCard
            title="Total Participants"
            value={stats.totalParticipants ?? 0}
            subtitle="Students & live players"
            icon={Users}
            accent="violet"
          />
          <StatCard
            title="Quiz Attempts"
            value={stats.totalAttempts ?? 0}
            subtitle="Evaluated submissions"
            icon={Activity}
            accent="amber"
          />
          <StatCard
            title="Avg Participant Score"
            value={`${stats.averageParticipantScore ?? 0}%`}
            subtitle="Mean score across attempts"
            icon={TrendingUp}
            accent="emerald"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Quizzes */}
          <Card
            title="Your Recent Quizzes"
            subtitle="Manage drafts, publishing, or launch a live room"
            footer={
              <div className="flex justify-end">
                <Link to="/host/quizzes" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                  <span>Manage All Quizzes</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            }
          >
            {recentQuizzes.length > 0 ? (
              <div className="divide-y divide-slate-800/80">
                {recentQuizzes.map((quiz) => (
                  <div key={quiz._id} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-100 truncate">{quiz.title}</p>
                      <p className="text-xs text-slate-400">
                        {quiz.subject} • {quiz.totalQuestions} Qs • {quiz.totalMarks} marks
                      </p>
                    </div>
                    <div className="flex items-center space-x-2 shrink-0">
                      <Badge variant={quiz.isPublished ? 'success' : 'secondary'}>
                        {quiz.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/host/quizzes/${quiz._id}/edit`)}
                      >
                        Edit
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-sm text-slate-400">
                You haven’t created any quizzes yet.
              </div>
            )}
          </Card>

          {/* Recent Participant Attempts */}
          <Card
            title="Recent Participant Submissions"
            subtitle="Latest automated grading results on your quizzes"
            footer={
              <div className="flex justify-end">
                <Link to="/host/analytics" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                  <span>Open Detailed Analytics</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            }
          >
            {recentAttempts.length > 0 ? (
              <div className="divide-y divide-slate-800/80">
                {recentAttempts.map((att) => (
                  <div key={att._id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-100 truncate">
                        {att.studentId?.name || 'Student'}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {att.quizId?.title || 'Quiz'} • {formatDateTime(att.completedAt)}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2 shrink-0">
                      <span className="text-sm font-bold text-slate-200">{att.percentage}%</span>
                      <Badge variant={getStatusVariant(att.performanceStatus)}>
                        {att.performanceStatus}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-sm text-slate-400">
                No student submissions yet.
              </div>
            )}
          </Card>
        </div>

        {/* Recent Live Sessions */}
        {recentLiveGames.length > 0 && (
          <Card title="Recent Live Competitions" subtitle="Re-enter an active lobby or inspect live leaderboard">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentLiveGames.map((game) => (
                <div
                  key={game._id}
                  className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-lg font-extrabold text-indigo-300 tracking-widest">
                        PIN {game.pin}
                      </span>
                      <Badge variant={game.status === 'finished' ? 'secondary' : 'success'}>
                        {game.status}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-slate-100 mt-1 truncate">{game.title}</p>
                  </div>
                  <Link
                    to={game.status === 'finished' ? `/live/leaderboard/${game.pin}` : `/live/play/${game.pin}`}
                  >
                    <Button variant="outline" size="sm" className="w-full">
                      {game.status === 'finished' ? 'View Final Standings' : 'Open Host Console'}
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default HostDashboard;
