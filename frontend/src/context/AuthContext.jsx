import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const ROLE_HOME_MAP = {
  STUDENT: '/student/dashboard',
  FACULTY: '/staff/dashboard',
  HOD: '/hod/dashboard',
  ADMINISTRATION: '/administration/dashboard',
  COUNSELLOR: '/counsellor/dashboard',
  PRINCIPAL: '/principal/dashboard',
};

export function getDashboardPathForRole(role) {
  return ROLE_HOME_MAP[role] || '/login';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('unicare_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [studentProfile, setStudentProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('unicare_token')));

  const fetchMe = async () => {
    const token = localStorage.getItem('unicare_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setStudentProfile(data.studentProfile || null);
      localStorage.setItem('unicare_user', JSON.stringify(data.user));
    } catch {
      localStorage.removeItem('unicare_token');
      localStorage.removeItem('unicare_user');
      setUser(null);
      setStudentProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMe();
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('unicare_token', data.token);
    localStorage.setItem('unicare_user', JSON.stringify(data.user));
    setUser(data.user);
    setStudentProfile(data.studentProfile || null);
    return data.user;
  };

  const registerStudent = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('unicare_token', data.token);
    localStorage.setItem('unicare_user', JSON.stringify(data.user));
    setUser(data.user);
    setStudentProfile(data.studentProfile || null);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('unicare_token');
    localStorage.removeItem('unicare_user');
    setUser(null);
    setStudentProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        studentProfile,
        loading,
        login,
        registerStudent,
        logout,
        refreshMe: fetchMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
