import { createContext, useContext, useEffect, useState } from 'react';
import { auth, onAuthStateChanged } from '../firebase';
import { subscribeUserProfile, ensureAccountRecord, ROLES } from '../lib/db';

const AuthContext = createContext({ user: null, profile: null, account: null, role: null, loading: true });

// Tracks the Firebase Auth user and their Firestore record (users/{uid}) together.
//   account: the raw record, including people who signed up but have not picked a role yet.
//   profile: the record once onboarding is done (null while role is still "pending").
// So profile === null after loading means "signed in, still needs onboarding".
export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, account: null, loading: true });

  useEffect(() => {
    let unsubProfile = () => {};
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      unsubProfile();
      if (!user) {
        setState({ user: null, account: null, loading: false });
        return;
      }
      setState((s) => ({ ...s, user, loading: true }));
      unsubProfile = subscribeUserProfile(
        user.uid,
        (account) => {
          // First sign-in: record the account right away so admins can see every signup.
          if (!account) {
            ensureAccountRecord(user).catch((err) => console.warn('Could not record account:', err));
          }
          setState({ user, account, loading: false });
        },
        (err) => {
          console.warn('Could not load user profile:', err);
          setState({ user, account: null, loading: false });
        }
      );
    });
    return () => { unsubProfile(); unsubAuth(); };
  }, []);

  const onboarded = state.account && state.account.role && state.account.role !== ROLES.PENDING;
  const profile = onboarded ? state.account : null;
  const value = { ...state, profile, role: profile?.role || null };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}

// Where a signed-in person should land, based on their role.
// eslint-disable-next-line react-refresh/only-export-components
export function homeForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'tutor') return '/tutor/dashboard';
  if (role && role !== ROLES.PENDING) return '/my-bookings';
  return '/get-started';
}
