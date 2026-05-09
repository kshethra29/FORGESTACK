import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { ShieldAlert } from 'lucide-react';

export default function Forbidden403() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleReturn = () => {
    if (user?.role === 'mentor') navigate('/dashboard');
    else if (user?.role === 'student') navigate('/me/attendance');
    else navigate('/login');
  };

  return (
    <div className="min-h-screen bg-void flex items-center justify-center p-4 relative" style={{ backgroundImage: 'var(--glow-cosmic)' }}>
      <div className="card max-w-[480px] w-full p-12 text-center relative z-10 flex flex-col items-center">
        <div className="w-16 h-16 rounded-full bg-danger-bg flex items-center justify-center mb-6">
          <ShieldAlert className="w-8 h-8 text-danger-fg" strokeWidth={1.5} />
        </div>
        <h1 className="text-display-sm text-primary font-display mb-2 tracking-tight">Access Denied</h1>
        <p className="text-body text-secondary mb-8">
          You don't have permission to access this page. Please return to your designated portal.
        </p>
        <button 
          onClick={handleReturn}
          className="btn-secondary w-full"
        >
          Return to Portal
        </button>
      </div>
    </div>
  );
}
