import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const [role, setRole] = useState('mentor'); // 'mentor' | 'student'
  const [identifier, setIdentifier] = useState(''); // email or USN
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { loginMentor, loginStudent } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    // Optional: prevent default if forms are used, but we rely on click per anti-pattern rules
    if (e) e.preventDefault();
    if (!identifier || !password) return;

    setError('');
    setIsLoading(true);

    let res;
    if (role === 'mentor') {
      res = await loginMentor(identifier, password);
    } else {
      res = await loginStudent(identifier, password);
      if (!res.error && identifier.trim().toLowerCase() === password.trim().toLowerCase()) {
        navigate('/change-password');
        return; // intercept before standard redirect
      }
    }

    if (res.error) {
      setError(res.error.message);
      setIsLoading(false);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-void flex items-center justify-center p-4" style={{ backgroundImage: 'var(--glow-cosmic)' }}>
      <div className="card w-full max-w-[440px] p-12 relative z-10">
        <div className="text-center mb-10">
          <h1 className="text-h2 text-primary font-display font-medium tracking-tight">ForgeTrack</h1>
          <p className="text-body-sm text-secondary mt-2">Attendance & Materials Portal</p>
        </div>

        <div className="flex gap-2 p-1 bg-surface-inset rounded-lg mb-8 border border-default">
          <button 
            type="button"
            className={`flex-1 py-2 text-label rounded-md transition-all ${role === 'mentor' ? 'bg-surface-raised text-primary shadow-raised border border-subtle' : 'text-secondary hover:text-primary'} `}
            onClick={() => setRole('mentor')}
          >
            MENTOR LOGIN
          </button>
          <button 
            type="button"
            className={`flex-1 py-2 text-label rounded-md transition-all ${role === 'student' ? 'bg-surface-raised text-primary shadow-raised border border-subtle' : 'text-secondary hover:text-primary'}`}
            onClick={() => setRole('student')}
          >
            STUDENT LOGIN
          </button>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="block text-label text-secondary">
              {role === 'mentor' ? 'EMAIL ADDRESS' : 'STUDENT USN'}
            </label>
            <input 
              type="text" 
              className="input w-full" 
              placeholder={role === 'mentor' ? 'e.g. nischay@theboringpeople.in' : 'e.g. 4SH24CS001'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
          </div>

                <div className="space-y-1">
                  <label className="text-label text-secondary block">PASSWORD</label>
                  <input
                    type="password"
                    className="input w-full"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  {role === 'mentor' && (
                    <div className="flex justify-end pt-1">
                      <button 
                        type="button" 
                        onClick={() => navigate('/forgot-password')}
                        className="text-caption text-secondary hover:text-accent-glow underline decoration-subtle underline-offset-2 transition-colors"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}
                </div>

          {error && <p className="text-caption text-danger-fg text-center">{error}</p>}

          <button 
            type="button"
            onClick={handleLogin}
            disabled={isLoading} 
            className="btn-primary w-full mt-4 flex items-center justify-center gap-2"
          >
            {isLoading ? 'Authenticating...' : 'Sign In'}
          </button>
        </div>
      </div>
    </div>
  );
}
