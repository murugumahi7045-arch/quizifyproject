import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, User as UserIcon, Menu, Zap, BookOpen, Trophy, Radio } from 'lucide-react';
import Button from './Button';
import Badge from './Badge';
import { getHomeRouteForRole, getRoleLabel } from '../utils/formatters';

const Navbar = ({ onToggleSidebar, showSidebarToggle = true }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="glass-strong border-b border-slate-800/80 sticky top-0 z-40 px-4 sm:px-6 py-3.5 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        {user && showSidebarToggle && (
          <button
            onClick={onToggleSidebar}
            aria-label="Toggle navigation"
            className="md:hidden text-slate-400 hover:text-slate-100 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <Menu size={20} />
          </button>
        )}
        <Link
          to={user ? getHomeRouteForRole(user.role) : '/'}
          className="flex items-center space-x-2.5 group"
        >
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform">
            <Zap size={18} className="text-white" />
          </div>
          <span className="text-xl font-extrabold bg-gradient-to-r from-indigo-300 via-violet-300 to-sky-300 bg-clip-text text-transparent tracking-tight">
            Quizify
          </span>
        </Link>
      </div>

      {/* Quick Top Nav Links */}
      <div className="hidden lg:flex items-center space-x-6 text-sm font-medium text-slate-300">
        <Link to="/quizzes" className="flex items-center space-x-1.5 hover:text-indigo-400 transition-colors">
          <BookOpen size={15} />
          <span>Quiz Library</span>
        </Link>
        <Link to="/live" className="flex items-center space-x-1.5 hover:text-violet-400 transition-colors">
          <Radio size={15} />
          <span>Live Arena</span>
        </Link>
        <Link to="/leaderboard" className="flex items-center space-x-1.5 hover:text-amber-400 transition-colors">
          <Trophy size={15} />
          <span>Leaderboard</span>
        </Link>
      </div>

      <div className="flex items-center space-x-3">
        {user ? (
          <>
            <Badge variant={user.role === 'admin' ? 'danger' : user.role === 'host' ? 'info' : 'primary'} className="hidden sm:inline-flex">
              {getRoleLabel(user.role)}
            </Badge>
            <Link
              to="/profile"
              className="flex items-center space-x-2 text-sm text-slate-300 hover:text-indigo-400 transition-colors px-2 py-1 rounded-lg hover:bg-slate-800/50"
            >
              <div className="h-8 w-8 rounded-full bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-bold text-xs">
                {user.name ? user.name[0].toUpperCase() : <UserIcon size={15} />}
              </div>
              <span className="hidden sm:inline font-semibold max-w-[130px] truncate">{user.name}</span>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="flex items-center space-x-1.5 border-slate-700 text-slate-300 hover:bg-slate-800/80"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </>
        ) : (
          <div className="flex items-center space-x-2.5">
            <Link to="/live" className="sm:hidden">
              <Button variant="outline" size="sm">Join PIN</Button>
            </Link>
            <Link to="/login" className="text-sm font-medium text-slate-300 hover:text-indigo-400 transition-colors px-2">
              Login
            </Link>
            <Link to="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
