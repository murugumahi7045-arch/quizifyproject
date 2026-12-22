import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import StudentDashboard from './pages/StudentDashboard';
import QuizLibrary from './pages/QuizLibrary';
import QuizDetails from './pages/QuizDetails';
import QuizAttempt from './pages/QuizAttempt';
import QuizResult from './pages/QuizResult';
import StudentPerformance from './pages/StudentPerformance';
import PlatformLeaderboard from './pages/PlatformLeaderboard';

import HostDashboard from './pages/HostDashboard';
import CreateQuiz from './pages/CreateQuiz';
import EditQuiz from './pages/EditQuiz';
import HostQuizManagement from './pages/HostQuizManagement';
import HostAnalytics from './pages/HostAnalytics';

import LiveLobby from './pages/LiveLobby';
import LiveCompetition from './pages/LiveCompetition';
import LiveLeaderboard from './pages/LiveLeaderboard';

import AdminDashboard from './pages/AdminDashboard';
import AdminUsers from './pages/AdminUsers';
import AdminQuizzes from './pages/AdminQuizzes';

import NotFound from './pages/NotFound';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public & Discovery Routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/quizzes" element={<QuizLibrary />} />
          <Route path="/quizzes/:id" element={<QuizDetails />} />
          <Route path="/leaderboard" element={<PlatformLeaderboard />} />

          {/* Live Competition Routes (supports both guest & authenticated participants) */}
          <Route path="/live" element={<LiveLobby />} />
          <Route path="/live/join/:pin" element={<LiveLobby />} />
          <Route path="/live/lobby/:pin" element={<LiveLobby />} />
          <Route path="/live/play/:pin" element={<LiveCompetition />} />
          <Route path="/live/leaderboard/:pin" element={<LiveLeaderboard />} />

          {/* Protected General & Student Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['student', 'host', 'admin']}>
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/quizzes/:id/attempt"
            element={
              <ProtectedRoute>
                <QuizAttempt />
              </ProtectedRoute>
            }
          />
          <Route
            path="/attempts/:id"
            element={
              <ProtectedRoute>
                <QuizResult />
              </ProtectedRoute>
            }
          />
          <Route
            path="/performance"
            element={
              <ProtectedRoute>
                <StudentPerformance />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Protected Quiz Creator / Host Routes */}
          <Route
            path="/host/dashboard"
            element={
              <ProtectedRoute allowedRoles={['host', 'admin']}>
                <HostDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/host/quizzes"
            element={
              <ProtectedRoute allowedRoles={['host', 'admin']}>
                <HostQuizManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/host/quizzes/create"
            element={
              <ProtectedRoute allowedRoles={['host', 'admin']}>
                <CreateQuiz />
              </ProtectedRoute>
            }
          />
          <Route
            path="/host/quizzes/:id/edit"
            element={
              <ProtectedRoute allowedRoles={['host', 'admin']}>
                <EditQuiz />
              </ProtectedRoute>
            }
          />
          <Route
            path="/host/analytics"
            element={
              <ProtectedRoute allowedRoles={['host', 'admin']}>
                <HostAnalytics />
              </ProtectedRoute>
            }
          />

          {/* Protected Administrator Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminUsers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/quizzes"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminQuizzes />
              </ProtectedRoute>
            }
          />

          {/* 404 Fallback */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
