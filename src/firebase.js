// Firebase initialisation. All app data lives in Firestore; see src/lib/db.js.
import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported as analyticsSupported } from "firebase/analytics";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase web config is public by design; access is controlled by firestore.rules.
const firebaseConfig = {
  apiKey: "AIzaSyCm1dN4aCE-h8KRgNIQEg-2X7MjlmizyWs",
  authDomain: "findmytutor-b08f9.firebaseapp.com",
  projectId: "findmytutor-b08f9",
  storageBucket: "findmytutor-b08f9.firebasestorage.app",
  messagingSenderId: "519578567328",
  appId: "1:519578567328:web:951a5f3f9dbc8a1c173fc5",
  measurementId: "G-Q2JM4FCJGX"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export { onAuthStateChanged };

export let analytics = null;
analyticsSupported()
  .then((ok) => { if (ok) analytics = getAnalytics(app); })
  .catch(() => { /* analytics is optional */ });

// Turns Firebase auth error codes into messages a person can act on.
export function authErrorMessage(error) {
  const code = error?.code || '';
  const messages = {
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect email or password.',
    'auth/user-not-found': 'No account exists with this email. Create one instead.',
    'auth/email-already-in-use': 'An account already exists with this email. Log in instead.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/invalid-email': 'That email address is not valid.',
    'auth/popup-closed-by-user': 'The Google sign-in window was closed before finishing.',
    'auth/popup-blocked': 'Your browser blocked the sign-in popup. Allow popups and try again.',
    'auth/too-many-requests': 'Too many attempts. Please wait a minute and try again.',
    'auth/network-request-failed': 'Network error. Check your connection and try again.',
  };
  return messages[code] || error?.message || 'Something went wrong. Please try again.';
}

// Google sign-in works for new and existing users alike. Whether the person
// still needs to finish onboarding is decided from their Firestore profile.
export async function loginWithGoogle() {
  try {
    const result = await signInWithPopup(auth, new GoogleAuthProvider());
    return { success: true, user: result.user };
  } catch (error) {
    return { success: false, error: authErrorMessage(error) };
  }
}

export async function loginWithEmail(email, password) {
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return { success: true, user: cred.user };
  } catch (error) {
    return { success: false, error: authErrorMessage(error) };
  }
}

export async function signUpWithEmail(name, email, password) {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name) await updateProfile(cred.user, { displayName: name.trim() });
    return { success: true, user: cred.user };
  } catch (error) {
    return { success: false, error: authErrorMessage(error) };
  }
}

export async function logoutUser() {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error) {
    return { success: false, error: authErrorMessage(error) };
  }
}

export default app;
