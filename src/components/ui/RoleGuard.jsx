import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export default function RoleGuard({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="app-main flex items-center justify-center p-8"><p className="text-secondary text-body-lg">Authenticating...</p></div>;

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const mentorOnlyPaths = ['/dashboard', '/attendance', '/history', '/materials', '/upload'];
  const isMentorPath = mentorOnlyPaths.some(p => location.pathname.startsWith(p));

  if (isMentorPath && user.role !== 'mentor') {
    return <Navigate to="/403" replace />;
  }

  const studentOnlyPaths = ['/me'];
  const isStudentPath = studentOnlyPaths.some(p => location.pathname.startsWith(p));

  if (isStudentPath && user.role !== 'student') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
