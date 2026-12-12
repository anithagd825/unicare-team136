import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('unicare_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('unicare_token');
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .getMe()
      .then((data) => {
        setUser(data.user);
        localStorage.setItem('unicare_user', JSON.stringify(data.user));
      })
      .catch(() => {
        localStorage.removeItem('unicare_token');
        localStorage.removeItem('unicare_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    localStorage.setItem('unicare_token', data.token);
    localStorage.setItem('unicare_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    localStorage.setItem('unicare_token', data.token);
    localStorage.setItem('unicare_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('unicare_token');
    localStorage.removeItem('unicare_user');
    setUser(null);
  };

  const refreshUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('unicare_user', JSON.stringify(updatedUser));
  };

  const isStaff = Boolean(user && user.role !== 'student');

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isStaff,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
