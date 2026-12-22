import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  BookOpen,
  BarChart3,
  Trophy,
  Radio,
  PlusCircle,
  FolderKanban,
  ShieldCheck,
  Users,
  FileCheck2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../utils/formatters';

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();

  const studentLinks = [
    { name: 'Student Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Quiz Library', path: '/quizzes', icon: BookOpen },
    { name: 'My Performance', path: '/performance', icon: BarChart3 },
    { name: 'Live Quiz Arena', path: '/live', icon: Radio },
    { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
    { name: 'Profile', path: '/profile', icon: User }
  ];

  const hostLinks = [
    { name: 'Host Dashboard', path: '/host/dashboard', icon: LayoutDashboard },
    { name: 'Create Quiz', path: '/host/quizzes/create', icon: PlusCircle },
    { name: 'Manage Quizzes', path: '/host/quizzes', icon: FolderKanban },
    { name: 'Host Analytics', path: '/host/analytics', icon: BarChart3 },
    { name: 'Live Quiz Arena', path: '/live', icon: Radio },
    { name: 'Quiz Library', path: '/quizzes', icon: BookOpen },
    { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
    { name: 'Profile', path: '/profile', icon: User }
  ];

  const adminLinks = [
    { name: 'Admin Dashboard', path: '/admin/dashboard', icon: ShieldCheck },
    { name: 'User Management', path: '/admin/users', icon: Users },
    { name: 'Content Moderation', path: '/admin/quizzes', icon: FileCheck2 },
    { name: 'Quiz Library', path: '/quizzes', icon: BookOpen },
    { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
    { name: 'Profile', path: '/profile', icon: User }
  ];

  const links =
    user?.role === 'admin' ? adminLinks : user?.role === 'host' ? hostLinks : studentLinks;

  return (
    <aside
      className={`fixed md:sticky top-[65px] left-0 h-[calc(100vh-65px)] w-64 glass-strong border-r border-slate-800/80 transition-transform duration-300 z-30 md:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="p-5 flex flex-col h-full justify-between overflow-y-auto">
        <div className="space-y-6">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest px-3 block mb-3">
              Navigation
            </span>
            <nav className="space-y-1">
              {links.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    end={link.path === '/host/quizzes'}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? 'bg-gradient-to-r from-indigo-600/20 to-violet-600/10 text-indigo-300 border border-indigo-500/30 shadow-sm'
                          : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100 border border-transparent'
                      }`
                    }
                  >
                    <Icon size={17} />
                    <span>{link.name}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        {user && (
          <div className="border-t border-slate-800/80 pt-4 mt-4">
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
              <p className="text-xs font-semibold text-slate-200 truncate">{user.name}</p>
              <p className="text-[11px] text-indigo-400 font-medium mt-0.5">{getRoleLabel(user.role)}</p>
              <p className="text-[11px] text-slate-500 truncate mt-1">{user.email}</p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
