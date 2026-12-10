import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { FaLock, FaUser, FaCircleExclamation, FaEye, FaEyeSlash, FaShieldHalved } from 'react-icons/fa6';
import logoImg from '../assets/logo.png';
import { db, loginWithEmail, logoutUser } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { recordLogin } from '../lib/db';
import './admin.css';
import { useSeo } from '../lib/seo'

// Admin access = a Firebase Auth account whose users/{uid} document has role "admin".
// That role can only be set from the Firebase console (firestore.rules block it from the app).
export default function AdminLogin() {
  useSeo({ title: 'Admin Login', noindex: true });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { role, loading } = useAuth();

  useEffect(() => {
    if (!loading && role === 'admin') navigate('/admin', { replace: true });
  }, [loading, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await loginWithEmail(email, password);
    if (!res.success) {
      setError(res.error);
      setBusy(false);
      return;
    }
    try {
      const snap = await getDoc(doc(db, 'users', res.user.uid));
      if (snap.exists() && snap.data().role === 'admin') {
        recordLogin(res.user);
        navigate('/admin', { replace: true });
      } else {
        // Say exactly what is wrong, so the record can be fixed in the Firebase console.
        const uid = res.user.uid;
        const found = snap.exists() ? snap.data().role : undefined;
        await logoutUser();
        setError(snap.exists()
          ? `This account does not have admin access. Its role in Firestore (users/${uid}) is "${found ?? 'not set'}"; it must be "admin".`
          : `This account does not have admin access. There is no Firestore record at users/${uid}.`);
      }
    } catch (err) {
      await logoutUser();
      setError(err.message);
    }
    setBusy(false);
  };

  return (
    <div className="admin-login-container">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <h1 className="admin-logo-wrapper">
            <img src={logoImg} alt="FindMyTutor Admin" className="admin-login-logo" />
          </h1>
          <p className="admin-login-subtitle">Sign in to the admin panel to manage tutors, demo bookings & requirements</p>
        </div>

        {error && (
          <div className="admin-error-box">
            <FaCircleExclamation />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="admin-form-group">
            <label className="admin-form-label">Admin Email</label>
            <div className="admin-input-wrapper">
              <FaUser className="admin-input-icon" />
              <input
                type="email"
                className="admin-form-input"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
              />
            </div>
          </div>

          <div className="admin-form-group">
            <label className="admin-form-label">Password</label>
            <div className="admin-input-wrapper">
              <FaLock className="admin-input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                className="admin-form-input has-right-icon"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="admin-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          </div>

          <button type="submit" className="admin-btn-primary" style={{ marginTop: '1rem' }} disabled={busy}>
            <FaShieldHalved style={{ marginRight: '6px' }} /> {busy ? 'Signing in...' : 'Sign In to Admin Panel'}
          </button>
        </form>
      </div>
    </div>
  );
}
