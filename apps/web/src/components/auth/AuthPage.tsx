import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { AcidSquares } from '../common/AcidSquares';
import { Logo } from '../common/Logo';

interface AuthPageProps {
  initialTab?: 'login' | 'register';
  onSuccess: () => void;
  onBackToExplore: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialTab = 'login',
  onSuccess,
  onBackToExplore
}) => {
  const { login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [roleType, setRoleType] = useState<'customer' | 'organiser'>('customer');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgName, setOrgName] = useState('');
  const [orgDesc, setOrgDesc] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);
  const [forgotSent, setForgotSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isPasswordValid = password.length >= (tab === 'register' ? 8 : 1);

  const handleQuickDevLogin = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrorMessage(null);
    setLoading(true);

    const res = await login(demoEmail, demoPass);
    if (res.success) {
      onSuccess();
    } else {
      setErrorMessage(res.error || 'Failed to sign in');
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessInfo(null);

    if (!isEmailValid) {
      setErrorMessage('Please provide a valid email address.');
      return;
    }

    if (!isPasswordValid) {
      setErrorMessage(tab === 'register' ? 'Password must be at least 8 characters.' : 'Password is required.');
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
      const res = await register(
        name,
        email,
        password,
        roleType === 'organiser' ? orgName : undefined,
        roleType === 'organiser' ? orgDesc : undefined
      );

      if (res.success) {
        if (roleType === 'organiser') {
          setSuccessInfo(
            'Your account and organiser application have been submitted! An administrator will review your application shortly.'
          );
          setTimeout(() => {
            onSuccess();
          }, 2000);
        } else {
          onSuccess();
        }
      } else {
        setErrorMessage(res.error || 'Failed to create account.');
      }
    }

    setLoading(false);
  };

  return (
    <div className="split-auth-page">
      <div className="auth-visual-panel">
        <div className="auth-visual-ambient-backdrop">
          <AcidSquares
            color1="#E4292A"
            color2="#7F1D1D"
            color3="#FFFFFF"
            detail="medium"
            speed={0.6}
            waveDepth={0.8}
            zoom={1.2}
            density={8.0}
            glow={1.1}
            exposure={2600}
            spread={0.3}
            mouseInteraction={true}
            mouseStrength={0.15}
            mouseRadius={0.35}
            grain={true}
            grainIntensity={0.04}
          />
        </div>
        <div className="auth-visual-overlay" />

        <div className="auth-visual-content">
          <div className="auth-brand-badge">
            <Logo size="lg" />
          </div>

          <div className="auth-headline-block">
            <h1 className="auth-main-tagline">
              Book your next experience <span className="text-gradient-red">in seconds.</span>
            </h1>
            <p className="auth-sub-tagline">
              From live concert arena tours to IMAX 70mm blockbusters and cricket derbies, reserve your seats in real time.
            </p>
          </div>

          <div className="auth-feature-points-row">
            <div className="auth-feature-item">
              <span className="feat-icon">⚡</span>
              <span className="feat-text">Sub-millisecond Redis Lock Engine</span>
            </div>
            <div className="auth-feature-item">
              <span className="feat-icon">🔒</span>
              <span className="feat-text">Cryptographically Signed Passes</span>
            </div>
            <div className="auth-feature-item">
              <span className="feat-icon">🎟️</span>
              <span className="feat-text">Fair FIFO Waitlist Allocation</span>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-form-container">
          <div className="auth-panel-top-controls">
            <button
              type="button"
              className="button button-sm button-ghost auth-back-btn"
              onClick={onBackToExplore}
            >
              ← Back
            </button>

            <button
              type="button"
              className="theme-toggle-btn"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
          </div>

          <div className="auth-form-header">
            <h2 className="auth-form-title">
              {tab === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="auth-form-subtitle">
              {tab === 'login'
                ? 'Sign in to access your tickets, wishlist, and rewards.'
                : 'Join millions of event lovers and book verified passes.'}
            </p>
          </div>

          <div className="auth-segmented-tabs">
            <button
              type="button"
              className={`auth-segment-btn ${tab === 'login' ? 'active' : ''}`}
              onClick={() => {
                setTab('login');
                setErrorMessage(null);
                setSuccessInfo(null);
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-segment-btn ${tab === 'register' ? 'active' : ''}`}
              onClick={() => {
                setTab('register');
                setErrorMessage(null);
                setSuccessInfo(null);
              }}
            >
              Create Account
            </button>
          </div>

          {errorMessage && <div className="error-banner">{errorMessage}</div>}
          {successInfo && <div className="success-banner">{successInfo}</div>}
          {forgotSent && (
            <div className="success-banner">
              Password reset link has been dispatched to your email.
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-unified-form">
            {tab === 'register' && (
              <>
                <div className="role-switch-wrapper">
                  <span className="role-switch-label">Registering as:</span>
                  <div className="role-choice-pill-group">
                    <button
                      type="button"
                      className={`role-choice-btn ${roleType === 'customer' ? 'active' : ''}`}
                      onClick={() => setRoleType('customer')}
                    >
                      👤 Customer
                    </button>
                    <button
                      type="button"
                      className={`role-choice-btn ${roleType === 'organiser' ? 'active' : ''}`}
                      onClick={() => setRoleType('organiser')}
                    >
                      🏢 Event Organiser
                    </button>
                  </div>
                </div>

                {roleType === 'organiser' && (
                  <div className="organiser-approval-note">
                    <span className="note-icon">ℹ️</span>
                    <span>
                      Organiser accounts require administrator verification before publishing events.
                    </span>
                  </div>
                )}

                <div className="form-field">
                  <label htmlFor="auth-name">Full Name</label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    placeholder="Jane Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="auth-input-control"
                  />
                </div>

                {roleType === 'organiser' && (
                  <>
                    <div className="form-field">
                      <label htmlFor="auth-org-name">Organization / Company Name</label>
                      <input
                        id="auth-org-name"
                        type="text"
                        required
                        placeholder="Apex Live Entertainment Pvt Ltd"
                        value={orgName}
                        onChange={(e) => setOrgName(e.target.value)}
                        className="auth-input-control"
                      />
                    </div>

                    <div className="form-field">
                      <label htmlFor="auth-org-desc">Organization Bio / Profile</label>
                      <textarea
                        id="auth-org-desc"
                        rows={2}
                        placeholder="Premier live events producer specializing in arena concerts and theatrical tours..."
                        value={orgDesc}
                        onChange={(e) => setOrgDesc(e.target.value)}
                        className="auth-input-control"
                      />
                    </div>
                  </>
                )}
              </>
            )}

            <div className="form-field">
              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailTouched(true);
                }}
                onBlur={() => setEmailTouched(true)}
                className={`auth-input-control ${
                  emailTouched && email && !isEmailValid ? 'input-invalid' : ''
                }`}
              />
              {emailTouched && email && !isEmailValid && (
                <span className="field-error-text">Please enter a valid email format</span>
              )}
            </div>

            <div className="form-field">
              <div className="password-label-row">
                <label htmlFor="auth-password">Password</label>
                {tab === 'login' && (
                  <button
                    type="button"
                    className="forgot-password-btn"
                    onClick={() => setForgotSent(true)}
                  >
                    Forgot password?
                  </button>
                )}
              </div>

              <div className="password-input-wrapper">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordTouched(true);
                  }}
                  onBlur={() => setPasswordTouched(true)}
                  className={`auth-input-control ${
                    passwordTouched && password && !isPasswordValid ? 'input-invalid' : ''
                  }`}
                />
                <button
                  type="button"
                  className="password-toggle-eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>

              {passwordTouched && password && !isPasswordValid && (
                <span className="field-error-text">Password must be at least {tab === 'register' ? '8' : '1'} characters</span>
              )}
            </div>

            <button
              type="submit"
              className="button button-full auth-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <span className="auth-spinner-label">
                  <span className="auth-spinner" /> Processing...
                </span>
              ) : tab === 'login' ? (
                'Sign In to TicketVault'
              ) : roleType === 'organiser' ? (
                'Submit Organiser Application'
              ) : (
                'Create Customer Account'
              )}
            </button>
          </form>

          <div className="auth-footer-toggle">
            {tab === 'login' ? (
              <p>
                Don't have an account?{' '}
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setTab('register');
                    setErrorMessage(null);
                  }}
                >
                  Create an account
                </button>
              </p>
            ) : (
              <p>
                Already have an account?{' '}
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setTab('login');
                    setErrorMessage(null);
                  }}
                >
                  Sign in here
                </button>
              </p>
            )}
          </div>

          {import.meta.env.DEV && (
            <details className="dev-demo-drawer">
              <summary className="dev-demo-summary">🛠️ Local Dev Quick Logins</summary>
              <div className="dev-demo-buttons-grid">
                <button
                  type="button"
                  className="dev-demo-btn"
                  onClick={() => handleQuickDevLogin('admin@admin.com', 'admin123')}
                  disabled={loading}
                >
                  👑 Admin
                </button>
                <button
                  type="button"
                  className="dev-demo-btn"
                  onClick={() => handleQuickDevLogin('organiser@ticketvault.com', 'Organiser@123456')}
                  disabled={loading}
                >
                  🎭 Organiser
                </button>
                <button
                  type="button"
                  className="dev-demo-btn"
                  onClick={() => handleQuickDevLogin('customer@ticketvault.com', 'Customer@123456')}
                  disabled={loading}
                >
                  🎟️ Customer
                </button>
              </div>
            </details>
          )}
        </div>
      </div>
    </div>
  );
};
