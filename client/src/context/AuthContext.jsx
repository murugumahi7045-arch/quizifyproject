import { createContext, useState, useEffect, useContext, useCallback } from 'react';
import api, { getStoredToken, clearStoredAuth } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('user') || sessionStorage.getItem('user');
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState('');

  const persistAuth = (token, userData, rememberMe = true) => {
    clearStoredAuth();
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem('token', token);
    storage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    setSessionExpiredMessage('');
  };

  const logout = useCallback((expired = false) => {
    clearStoredAuth();
    setUser(null);
    if (expired) {
      setSessionExpiredMessage('Your session has expired. Please sign in again.');
    } else {
      setSessionExpiredMessage('');
    }
  }, []);

  useEffect(() => {
    const handleExpired = () => logout(true);
    window.addEventListener('quizify:session-expired', handleExpired);
    return () => window.removeEventListener('quizify:session-expired', handleExpired);
  }, [logout]);

  useEffect(() => {
    const checkUserLoggedIn = async () => {
      const storedToken = getStoredToken();
      if (storedToken) {
        try {
          const response = await api.get('/auth/me');
          const freshUser = response.data.data;
          setUser(freshUser);
          const storage = localStorage.getItem('token') ? localStorage : sessionStorage;
          storage.setItem('user', JSON.stringify(freshUser));
        } catch (error) {
          console.error('Session verification failed:', error?.response?.data?.message || error.message);
          logout(true);
        }
      }
      setLoading(false);
    };

    checkUserLoggedIn();
  }, [logout]);

  const login = async (email, password, rememberMe = true) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, ...userData } = response.data.data;
      persistAuth(token, userData, rememberMe);
      return { success: true, user: userData };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed'
      };
    }
  };

  const register = async ({ name, email, password, confirmPassword, role = 'student', institution = '' }) => {
    try {
      const response = await api.post('/auth/register', {
        name,
        email,
        password,
        confirmPassword,
        role,
        institution
      });
      const { token, ...userData } = response.data.data;
      persistAuth(token, userData, true);
      return { success: true, user: userData };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed'
      };
    }
  };

  const updateUserState = (updatedUser) => {
    setUser(updatedUser);
    const storage = localStorage.getItem('token') ? localStorage : sessionStorage;
    storage.setItem('user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionExpiredMessage,
        clearSessionExpiredMessage: () => setSessionExpiredMessage(''),
        login,
        register,
        logout: () => logout(false),
        updateUserState
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
