import { createContext, useContext, useEffect, useState } from 'react';
import { auth, onAuthStateChanged } from '../firebase';
import { subscribeUserProfile } from '../lib/db';

const AuthContext = createContext({ user: null, profile: null, role: null, loading: true });

// Tracks the Firebase Auth user and their Firestore profile (users/{uid}) together.
// profile === null after loading means the person signed in but has not finished onboarding.
export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, profile: null, loading: true });

  useEffect(() => {
    let unsubProfile = () => {};
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      unsubProfile();
      if (!user) {
        setState({ user: null, profile: null, loading: false });
        return;
      }
      setState((s) => ({ ...s, user, loading: true }));
      unsubProfile = subscribeUserProfile(
        user.uid,
        (profile) => setState({ user, profile, loading: false }),
        (err) => {
          console.warn('Could not load user profile:', err);
          setState({ user, profile: null, loading: false });
        }
      );
    });
    return () => { unsubProfile(); unsubAuth(); };
  }, []);

  const value = { ...state, role: state.profile?.role || null };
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
  if (role) return '/my-bookings';
  return '/get-started';
}
