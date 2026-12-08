import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { FaApple, FaEnvelope, FaLock, FaCircleExclamation, FaEye, FaEyeSlash, FaUser } from 'react-icons/fa6';
import { FcGoogle } from 'react-icons/fc';
import { db, loginWithGoogle, loginWithEmail, signUpWithEmail } from '../firebase';
import { useAuth, homeForRole } from '../context/AuthContext';
import { recordLogin, ROLES } from '../lib/db';
import { toast } from 'sonner';
import './LoginPage.css';
import { useSeo } from '../lib/seo'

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
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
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
      toast.success('Welcome to FindMyTutor!', { description: 'One quick question to finish setting up your account.' });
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

  const handleAppleLogin = () => {
    const msg = 'Apple Sign-In is not available yet. Please use Google or email.';
    setError(msg);
    toast.info('Apple Sign-In', { description: msg });
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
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
    setShowEmailForm(m === 'signup' || showEmailForm);
  };

  const isSignup = mode === 'signup';

  return (
    <div className="tutorful-login-wrapper">
      <div className="tutorful-login-top">
        <Link to="/" className="tutorful-login-brand">
          <span className="tutorful-login-brand-text">findmy<span>tutor</span></span>
        </Link>
      </div>

      <div className="tutorful-login-card">
        <h1 className="tutorful-login-title">
          {isSignup ? 'Create your FindMyTutor account' : 'Login to FindMyTutor'}
        </h1>

        {error && (
          <div className="tutorful-login-alert">
            <FaCircleExclamation size={16} />
            <div style={{ flex: 1 }}>{error}</div>
          </div>
        )}

        <div className="tutorful-social-btns">
          <button type="button" className="tutorful-btn-outline" onClick={handleGoogle} disabled={busy}>
            <FcGoogle size={20} className="social-icon" />
            <span>Continue with Google</span>
          </button>

          <button type="button" className="tutorful-btn-outline" onClick={handleAppleLogin} disabled={busy}>
            <FaApple size={20} className="social-icon" color="#000" />
            <span>Continue with Apple</span>
          </button>
        </div>

        <div className="tutorful-divider"><span>or</span></div>

        {!showEmailForm ? (
          <button type="button" className="tutorful-btn-green" onClick={() => setShowEmailForm(true)}>
            {isSignup ? 'Sign up with email' : 'Login with email'}
          </button>
        ) : (
          <form onSubmit={handleEmailSubmit} className="tutorful-email-form">
            {isSignup && (
              <div className="tutorful-input-group">
                <label>Full Name</label>
                <div className="tutorful-input-wrapper">
                  <FaUser className="input-icon" />
                  <input type="text" placeholder="e.g. Rupali Baruah" value={name}
                    onChange={(e) => setName(e.target.value)} required autoComplete="name" />
                </div>
              </div>
            )}

            <div className="tutorful-input-group">
              <label>Email</label>
              <div className="tutorful-input-wrapper">
                <FaEnvelope className="input-icon" />
                <input type="email" placeholder="name@example.com" value={email}
                  onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
              </div>
            </div>

            <div className="tutorful-input-group">
              <label>Password</label>
              <div className="tutorful-input-wrapper">
                <FaLock className="input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={isSignup ? 'At least 6 characters' : 'Enter password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                />
                <button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            <button type="submit" className="tutorful-btn-green" disabled={busy} style={{ marginTop: '0.75rem' }}>
              {busy ? 'Please wait...' : isSignup ? 'Create account' : 'Sign in'}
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
              <button type="button" className="tutorful-link-green" style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit' }} onClick={() => switchMode('signup')}>Sign up free</button>
            </>
          )}
        </p>
      </div>

      <div className="tutorful-login-bottom-help">
        Need help?{' '}
        <a href="https://wa.me/917002974378" target="_blank" rel="noopener noreferrer" className="tutorful-bottom-help-link">
          Contact us
        </a>
      </div>
    </div>
  );
}
