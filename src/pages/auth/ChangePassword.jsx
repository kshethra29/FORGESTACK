import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function ChangePassword() {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { updatePassword } = useAuth();
  const navigate = useNavigate();

  const handleUpdate = async () => {
    if (!newPassword || !confirmPassword) return;
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    setIsLoading(true);
    setError('');
    
    const { error } = await updatePassword(newPassword);
    
    if (error) {
      setError(error.message);
      setIsLoading(false);
    } else {
      navigate('/me/attendance', { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-void flex items-center justify-center p-4 relative" style={{ backgroundImage: 'var(--glow-cosmic)' }}>
      <div className="card w-full max-w-[440px] p-12 relative z-10">
        <div className="text-center mb-8">
          <h1 className="text-h3 text-primary font-display tracking-tight">Security Required</h1>
          <p className="text-body-sm text-secondary mt-2">Please set a new password for your account before proceeding.</p>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="block text-label text-secondary">NEW PASSWORD</label>
            <input 
              type="password" 
              className="input w-full" 
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-label text-secondary">CONFIRM PASSWORD</label>
            <input 
              type="password" 
              className="input w-full" 
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          {error && <p className="text-caption text-danger-fg text-center">{error}</p>}

          <button 
            type="button"
            onClick={handleUpdate}
            disabled={isLoading || newPassword.length < 6} 
            className="btn-primary w-full mt-4 flex justify-center items-center h-11"
          >
            {isLoading ? 'Updating...' : 'Set Password'}
          </button>
        </div>
      </div>
    </div>
  );
}
