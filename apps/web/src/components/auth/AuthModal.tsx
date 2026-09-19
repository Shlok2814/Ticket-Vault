import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title?: string;
  subtitle?: string;
  initialTab?: 'login' | 'register';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  title = 'Sign In to Proceed',
  subtitle = 'Please sign in or create an account to complete your booking. Your selected seats remain safely reserved.',
  initialTab = 'login'
}) => {
  const { login, register } = useAuth();

  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isPasswordValid = password.length >= (tab === 'register' ? 6 : 1);

  const handleQuickLogin = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrorMessage(null);
    setLoading(true);

    const res = await login(demoEmail, demoPass);
    if (res.success) {
      onSuccess();
    } else {
      setErrorMessage(res.error || 'Failed to sign in.');
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isEmailValid) {
      setErrorMessage('Please provide a valid email address.');
      return;
    }

    if (!isPasswordValid) {
      setErrorMessage(tab === 'register' ? 'Password must be at least 6 characters.' : 'Password is required.');
      return;
    }

    setLoading(true);

    if (tab === 'login') {
      const res = await login(email, password);
      if (res.success) {
        onSuccess();
      } else {
        setErrorMessage(res.error || 'Invalid email or password.');
      }
    } else {
      const res = await register(name || 'Customer', email, password);
      if (res.success) {
        onSuccess();
      } else {
        setErrorMessage(res.error || 'Registration failed. Please try again.');
      }
    }

    setLoading(false);
  };

  return (
    <div className="modal-backdrop auth-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-content auth-modal-content card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{title}</h2>
            <p className="modal-subtitle" style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              {subtitle}
            </p>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Close modal">
            ✕
          </button>
        </div>

        <div className="auth-modal-tabs-row" style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
          <button
            type="button"
            className={`button button-sm ${tab === 'login' ? 'button-danger' : 'button-outline'}`}
            style={{ flex: 1 }}
            onClick={() => {
              setTab('login');
              setErrorMessage(null);
            }}
          >
            🔑 Sign In
          </button>
          <button
            type="button"
            className={`button button-sm ${tab === 'register' ? 'button-danger' : 'button-outline'}`}
            style={{ flex: 1 }}
            onClick={() => {
              setTab('register');
              setErrorMessage(null);
            }}
          >
            ✨ Create Account
          </button>
        </div>

        {errorMessage && (
          <div className="error-banner" style={{ marginBottom: '1rem', padding: '0.75rem', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: 'var(--radius-sm)', color: '#fca5a5', fontSize: '0.85rem' }}>
            ⚠️ {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {tab === 'register' && (
            <div className="form-field">
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.35rem', display: 'block' }}>
                Full Name
              </label>
              <input
                type="text"
                required
                placeholder="Alex Morgan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ width: '100%', padding: '0.65rem 0.85rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)' }}
              />
            </div>
          )}

          <div className="form-field">
            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.35rem', display: 'block' }}>
              Email Address
            </label>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ width: '100%', padding: '0.65rem 0.85rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)' }}
            />
          </div>

          <div className="form-field">
            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.35rem', display: 'flex', justifyContent: 'space-between' }}>
              <span>Password</span>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.75rem', cursor: 'pointer' }}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ width: '100%', padding: '0.65rem 0.85rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)' }}
            />
          </div>

          <button
            type="submit"
            className="button button-danger button-full"
            disabled={loading}
            style={{ marginTop: '0.5rem', padding: '0.75rem', fontWeight: 800 }}
          >
            {loading ? 'Processing...' : tab === 'login' ? 'Sign In & Continue to Payment →' : 'Create Account & Continue →'}
          </button>
        </form>

        <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.5rem', textAlign: 'center' }}>
            ⚡ OR INSTANT 1-CLICK DEMO LOGIN
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
            <button
              type="button"
              className="button button-sm button-outline"
              onClick={() => handleQuickLogin('customer@ticketvault.dev', 'password123')}
              style={{ fontSize: '0.72rem', padding: '0.4rem 0.2rem' }}
            >
              👤 Customer
            </button>
            <button
              type="button"
              className="button button-sm button-outline"
              onClick={() => handleQuickLogin('organiser@ticketvault.dev', 'password123')}
              style={{ fontSize: '0.72rem', padding: '0.4rem 0.2rem' }}
            >
              🎭 Organiser
            </button>
            <button
              type="button"
              className="button button-sm button-outline"
              onClick={() => handleQuickLogin('admin@ticketvault.dev', 'password123')}
              style={{ fontSize: '0.72rem', padding: '0.4rem 0.2rem' }}
            >
              🛡️ Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
