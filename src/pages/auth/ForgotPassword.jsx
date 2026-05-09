import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleReset = async () => {
    if (!email) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);
    setError(null);

    // Using standard Supabase auth reset logic.
    // The user will receive an email with a secure redirect.
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/change-password',
    });

    setLoading(false);

    if (resetError) {
      setError(resetError.message);
    } else {
      setSuccess(true);
    }
  };

  return (
    <div className="min-h-screen bg-void flex flex-col items-center justify-center p-4" style={{ backgroundImage: 'var(--glow-cosmic)' }}>
      <div className="card w-full max-w-[420px] p-10 relative z-10 flex flex-col items-center">

        {success ? (
          <div className="flex flex-col items-center text-center space-y-4 animate-in zoom-in duration-500">
            <div className="w-16 h-16 rounded-full bg-success-bg flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-success-fg" />
            </div>
            <h2 className="text-display-sm text-primary">Check your email</h2>
            <p className="text-body text-secondary">
              We have sent a password reset link to <strong>{email}</strong>.
            </p>
            <button
              className="btn-secondary w-full mt-6"
              onClick={() => navigate('/login')}
            >
              Return to Login
            </button>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center">
            <h1 className="text-h2 font-display text-primary mb-2">Reset Password</h1>
            <p className="text-body-sm text-secondary text-center mb-8">
              Enter the email address associated with your mentor account and we'll send you a secure link to reset your password.
            </p>

            <div className="w-full space-y-4">
              <div className="space-y-1">
                <label className="text-label text-secondary block">EMAIL ADDRESS</label>
                <input
                  type="email"
                  className="input w-full"
                  placeholder="mentor@theboringpeople.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
              </div>

              {error && (
                <p className="text-caption font-medium text-danger-fg text-center">{error}</p>
              )}

              <button
                type="button"
                className="btn-primary w-full mt-2"
                onClick={handleReset}
                disabled={loading}
              >
                {loading ? 'Sending link...' : 'Send Reset Link'}
              </button>

              <div className="text-center mt-6">
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="text-caption text-secondary hover:text-primary transition-colors"
                >
                  ← Back to Login
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
