import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import RoleGuard from './components/ui/RoleGuard';

// Direct Imports for all scaffolded pages
import DevTokens from './pages/DevTokens';
import Login from './pages/auth/Login';
import ChangePassword from './pages/auth/ChangePassword';
import ForgotPassword from './pages/auth/ForgotPassword';
import Forbidden403 from './pages/common/Forbidden403';

// Mentor Pages
import Dashboard from './pages/mentor/Dashboard';
import Attendance from './pages/mentor/Attendance';
import History from './pages/mentor/History';
import Materials from './pages/mentor/Materials';
import Upload from './pages/mentor/Upload';

// Student Pages
import MyAttendance from './pages/student/MyAttendance';
import Upcoming from './pages/student/Upcoming';
import MyMaterials from './pages/student/MyMaterials';
import { useAuth } from './contexts/AuthContext';

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'mentor') return <Navigate to="/dashboard" replace />;
  return <Navigate to="/me/attendance" replace />;
}

function App() {
  return (
    <Routes>
      <Route path="/dev-tokens" element={<div className="app-main"><DevTokens /></div>} />
      <Route path="/login" element={<Login />} />
      <Route path="/change-password" element={<ChangePassword />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/403" element={<Forbidden403 />} />
      
      {/* Role Protected Routes */}
      <Route element={<RoleGuard><MainLayout /></RoleGuard>}>
        <Route path="/" element={<HomeRedirect />} />
        
        {/* Mentor Routes */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/history" element={<History />} />
        <Route path="/materials" element={<Materials />} />
        <Route path="/upload" element={<Upload />} />
        
        {/* Student Routes */}
        <Route path="/me/attendance" element={<MyAttendance />} />
        <Route path="/me/upcoming" element={<Upcoming />} />
        <Route path="/me/materials" element={<MyMaterials />} />
      </Route>
    </Routes>
  );
}

export default App;
