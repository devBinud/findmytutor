import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import {
  FaCheck,
  FaCircleExclamation,
  FaEnvelope,
  FaEye,
  FaEyeSlash,
  FaLock,
  FaUser,
} from 'react-icons/fa6';
import { FcGoogle } from 'react-icons/fc';
import { db, loginWithGoogle, loginWithEmail, signUpWithEmail } from '../firebase';
import { useAuth, homeForRole } from '../context/AuthContext';
import { recordLogin, ROLES } from '../lib/db';
import SupportContactModal from '../components/SupportContactModal';
import { toast } from 'sonner';
import './LoginPage.css';
import { useSeo } from '../lib/seo';

// Only allow in-app redirects (never to another site).
function safeNext(next) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '';
}

export default function LoginPage() {
  useSeo({ title: 'Log in or Sign up', noindex: true });
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get('next'));
  const [mode, setMode] = useState(searchParams.get('mode') === 'signup' ? 'signup' : 'login');
  const [showEmailForm, setShowEmailForm] = useState(searchParams.get('mode') === 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [supportOpen, setSupportOpen] = useState(false);
  const navigate = useNavigate();
  const { user, profile, loading } = useAuth();

  // Already signed in: send them where they belong.
  useEffect(() => {
    if (loading || busy || !user) return;
    if (profile) navigate(next || homeForRole(profile.role), { replace: true });
    else navigate(`/get-started${next ? `?next=${encodeURIComponent(next)}` : ''}`, { replace: true });
  }, [user, profile, loading, busy, next, navigate]);

  // New accounts go to onboarding to pick a role; existing ones go to their home.
  const routeAfterAuth = async (signedInUser) => {
    const snap = await getDoc(doc(db, 'users', signedInUser.uid));
    recordLogin(signedInUser);
    const role = snap.exists() ? snap.data().role : null;
    if (role && role !== ROLES.PENDING) {
      toast.success(`Welcome back, ${signedInUser.displayName?.split(' ')[0] || 'there'}!`);
      navigate(next || homeForRole(role), { replace: true });
    } else {
      toast.success('Welcome to FindMyTutor!', {
        description: 'One quick step left to finish setting up your account.',
      });
      navigate(`/get-started${next ? `?next=${encodeURIComponent(next)}` : ''}`, { replace: true });
    }
  };

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    const res = await loginWithGoogle();
    if (res.success) {
      try { await routeAfterAuth(res.user); } catch (e) { setError(e.message); }
    } else {
      setError(res.error);
    }
    setBusy(false);
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup') {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter your password.');
        return;
      }
    }

    setBusy(true);
    const res = mode === 'signup'
      ? await signUpWithEmail(name, email, password)
      : await loginWithEmail(email, password);
    if (res.success) {
      try { await routeAfterAuth(res.user); } catch (err) { setError(err.message); }
    } else {
      setError(res.error);
    }
    setBusy(false);
  };

  const switchMode = (m) => {
    setMode(m);
    setError('');
    setPassword('');
    setConfirmPassword('');
    setShowEmailForm(m === 'signup' || showEmailForm);
  };

  const isSignup = mode === 'signup';
  const passwordsEntered = isSignup && password.length > 0 && confirmPassword.length > 0;
  const passwordsMatch = passwordsEntered && password === confirmPassword;

  return (
    <div className="tutorful-login-wrapper">
      <div className="tutorful-login-top">
        <Link to="/" className="tutorful-login-brand">
          <span className="tutorful-login-brand-text">findmy<span>tutor</span></span>
        </Link>
      </div>

      <div className="tutorful-login-card">
        {/* Clear mode switcher */}
        <div className="auth-mode-tabs" role="tablist" aria-label="Account action">
          <button
            type="button"
            role="tab"
            aria-selected={!isSignup}
            className={`auth-mode-tab ${!isSignup ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isSignup}
            className={`auth-mode-tab ${isSignup ? 'active' : ''}`}
            onClick={() => switchMode('signup')}
          >
            Create account
          </button>
        </div>

        <h1 className="tutorful-login-title">
          {isSignup ? 'Create your free account' : 'Welcome back'}
        </h1>
        <p className="auth-subtitle">
          {isSignup
            ? 'Step 1 of 2: set up your login. Next, you’ll choose Parent, Student, or Tutor.'
            : 'Log in to manage your classes, bookings, and messages.'}
        </p>

        {isSignup && (
          <div className="auth-flow-steps" aria-label="Signup steps">
            <span className="auth-flow-step is-active">
              <span className="auth-step-dot">1</span> Account details
            </span>
            <span className="auth-flow-line" aria-hidden="true" />
            <span className="auth-flow-step">
              <span className="auth-step-dot">2</span> Choose role
            </span>
          </div>
        )}

        {error && (
          <div className="tutorful-login-alert" role="alert">
            <FaCircleExclamation size={16} />
            <div style={{ flex: 1 }}>{error}</div>
          </div>
        )}

        <div className="tutorful-social-btns">
          <button type="button" className="tutorful-btn-outline" onClick={handleGoogle} disabled={busy}>
            <FcGoogle size={20} className="social-icon" />
            <span>Continue with Google</span>
          </button>
        </div>

        <div className="tutorful-divider"><span>or use email</span></div>

        {!showEmailForm ? (
          <button type="button" className="tutorful-btn-green" onClick={() => setShowEmailForm(true)}>
            {isSignup ? 'Sign up with email' : 'Login with email'}
          </button>
        ) : (
          <form onSubmit={handleEmailSubmit} className="tutorful-email-form">
            {isSignup && (
              <div className="tutorful-input-group">
                <label htmlFor="auth-name">Full Name *</label>
                <div className="tutorful-input-wrapper">
                  <FaUser className="input-icon" />
                  <input
                    id="auth-name"
                    type="text"
                    placeholder="e.g. Rupali Baruah"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    autoComplete="name"
                  />
                </div>
              </div>
            )}

            <div className="tutorful-input-group">
              <label htmlFor="auth-email">Email Address *</label>
              <div className="tutorful-input-wrapper">
                <FaEnvelope className="input-icon" />
                <input
                  id="auth-email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="tutorful-input-group">
              <label htmlFor="auth-password">Password *</label>
              <div className="tutorful-input-wrapper">
                <FaLock className="input-icon" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={isSignup ? 'At least 6 characters' : 'Enter password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            {isSignup && (
              <div className="tutorful-input-group">
                <label htmlFor="auth-confirm-password">Confirm Password *</label>
                <div className="tutorful-input-wrapper">
                  <FaLock className="input-icon" />
                  <input
                    id="auth-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className={passwordsEntered ? (passwordsMatch ? 'input-match' : 'input-mismatch') : ''}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                {passwordsEntered && (
                  <p className={`auth-password-hint ${passwordsMatch ? 'is-ok' : 'is-error'}`}>
                    {passwordsMatch ? <><FaCheck size={11} /> Passwords match</> : 'Passwords do not match'}
                  </p>
                )}
              </div>
            )}

            <button type="submit" className="tutorful-btn-green" disabled={busy} style={{ marginTop: '0.5rem' }}>
              {busy ? 'Please wait...' : isSignup ? 'Create account & continue' : 'Sign in'}
            </button>
          </form>
        )}

        <p className="tutorful-card-footer-text">
          {isSignup ? (
            <>Already have an account?{' '}
              <button type="button" className="tutorful-link-green" style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit' }} onClick={() => switchMode('login')}>Log in</button>
            </>
          ) : (
            <>Don&apos;t have an account?{' '}
              <button type="button" className="tutorful-link-green" style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit' }} onClick={() => switchMode('signup')}>Create account</button>
            </>
          )}
        </p>
      </div>

      <div className="tutorful-login-bottom-help">
        Need help?{' '}
        <button
          type="button"
          className="tutorful-bottom-help-link"
          style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit' }}
          onClick={() => setSupportOpen(true)}
        >
          Contact us
        </button>
      </div>

      {supportOpen && (
        <SupportContactModal
          onClose={() => setSupportOpen(false)}
          defaultEmail={email}
          defaultName={name}
        />
      )}
    </div>
  );
}
