// FindMyTutor data layer. Every read and write to Firestore goes through here.
//
// Collections (security in /firestore.rules):
//   users/{uid}                     private account: role, name, email, phone
//   tutors/{uid}                    public tutor profile (doc id = tutor's auth uid)
//   bookings/{id}                   demo bookings: parent <-> tutor
//   reviews/{bookingId}             one review per booking, only after a demo took place
//   requirements/{id}               tuition requirements posted by parents/students
//   conversations/{parentUid_tutorUid}            chat thread metadata
//   conversations/{id}/messages/{id}              chat messages

import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc,
  onSnapshot, query, where, orderBy, writeBatch, serverTimestamp, increment, runTransaction,
} from 'firebase/firestore';
import { db } from '../firebase';

// ---------------------------------------------------------------- constants

// PENDING = signed up but has not yet said whether they are a parent, student or tutor.
export const ROLES = { PENDING: 'pending', PARENT: 'parent', STUDENT: 'student', TUTOR: 'tutor', ORG: 'org', ADMIN: 'admin' };
export const LEARNER_ROLES = [ROLES.PARENT, ROLES.STUDENT, ROLES.ORG];

export const BOOKING_STATUS = {
  REQUESTED: 'Demo Requested',
  CONFIRMED: 'Demo Confirmed',
  COMPLETED: 'Demo Completed',
  INTERESTED: 'Interested',
  FINALIZED: 'Deal Finalized',
  NOT_CONVERTED: 'Not Converted',
  CANCELLED: 'Cancelled',
};

// A review is allowed only once the demo has actually happened (business rule: genuine interactions only).
export const REVIEWABLE_STATUSES = [
  BOOKING_STATUS.COMPLETED, BOOKING_STATUS.INTERESTED, BOOKING_STATUS.FINALIZED, BOOKING_STATUS.NOT_CONVERTED,
];

export const VERIFICATION = { PENDING: 'Pending', VERIFIED: 'Verified', REJECTED: 'Rejected' };

export const FREE_CONNECTIONS = 2;
export const CONNECTION_FEE = 29;

// ------------------------------------------------------------------ helpers

const withId = (snap) => ({ id: snap.id, ...snap.data() });

export function toDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') return ts.toDate();
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(ts, withTime = false) {
  const d = toDate(ts);
  if (!d) return '';
  return withTime
    ? d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

const byNewest = (a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0);

// Average rating computed from the aggregate the review batch maintains.
export function tutorRating(tutor) {
  const count = tutor?.reviewCount || 0;
  if (!count) return { value: null, count: 0, label: 'New' };
  const value = (tutor.ratingSum || 0) / count;
  return { value, count, label: value.toFixed(1) };
}

// "2 free connections, then a fee" summary, derived from finalized bookings.
// Nothing is charged automatically; payments are not wired up yet.
export function connectionSummary(bookings = []) {
  const finalized = bookings.filter((b) => b.status === BOOKING_STATUS.FINALIZED).length;
  const freeUsed = Math.min(FREE_CONNECTIONS, finalized);
  return {
    finalized,
    freeUsed,
    freeRemaining: FREE_CONNECTIONS - freeUsed,
    paidCount: Math.max(0, finalized - FREE_CONNECTIONS),
    feeAmount: CONNECTION_FEE,
  };
}

// --------------------------------------------------------------------- users

export function subscribeUserProfile(uid, onData, onError) {
  return onSnapshot(doc(db, 'users', uid), (snap) => onData(snap.exists() ? withId(snap) : null), onError);
}

const signInMethod = (user) => {
  const id = user.providerData?.[0]?.providerId || '';
  if (id === 'google.com') return 'Google';
  if (id === 'password') return 'Email';
  return id || 'Unknown';
};

// Records every account the moment it first signs in, before onboarding, so admins can see
// people who signed up but never finished. A transaction makes sure an existing record
// (e.g. one onboarding just wrote) is never overwritten.
export async function ensureAccountRecord(user) {
  const ref = doc(db, 'users', user.uid);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists()) return;
    tx.set(ref, {
      uid: user.uid,
      name: (user.displayName || '').trim(),
      email: user.email || '',
      photoURL: user.photoURL || '',
      signInMethod: signInMethod(user),
      role: ROLES.PENDING,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    });
  });
}

// Stamps the time of each login. Best effort: never blocks signing in.
export async function recordLogin(user) {
  try {
    await updateDoc(doc(db, 'users', user.uid), { lastLoginAt: serverTimestamp(), signInMethod: signInMethod(user) });
  } catch { /* the record may not exist yet; ensureAccountRecord creates it */ }
}

// Fields written when a person finishes onboarding with a role.
function accountFields(user, { name, phone }) {
  const data = {
    uid: user.uid,
    name: (name || user.displayName || '').trim(),
    email: user.email || '',
    photoURL: user.photoURL || '',
    signInMethod: signInMethod(user),
    updatedAt: serverTimestamp(),
  };
  if (phone) data.phone = phone.trim();
  return data;
}

// Saves the role chosen in onboarding. A role can only be chosen once (pending -> role);
// firestore.rules refuses any later change.
export async function saveUserProfile(user, { role, name, phone }) {
  const ref = doc(db, 'users', user.uid);
  const existing = await getDoc(ref);
  const data = accountFields(user, { name, phone });
  if (!existing.exists()) {
    await setDoc(ref, { ...data, role, createdAt: serverTimestamp(), onboardedAt: serverTimestamp(), lastLoginAt: serverTimestamp() });
  } else if (existing.data().role === ROLES.PENDING) {
    await updateDoc(ref, { ...data, role, onboardedAt: serverTimestamp() });
  } else {
    await updateDoc(ref, data);
  }
}

// Admin only (enforced by rules).
export function subscribeAllUsers(onData, onError) {
  return onSnapshot(collection(db, 'users'), (snap) => onData(snap.docs.map(withId).sort(byNewest)), onError);
}

// -------------------------------------------------------------------- tutors

export const TUTOR_EDITABLE_FIELDS = [
  'name', 'title', 'photo', 'location', 'experience', 'classes', 'subjects', 'qualifications',
  'achievements', 'bio', 'teachingMode', 'hourlyPrice', 'monthlyPrice', 'freeDemo', 'demoDuration',
  'availableSlots', 'languages',
];

// New tutors always start as Pending: the Verified badge is only given by an admin after checks.
export async function registerTutor(user, { phone, ...profile }) {
  const userRef = doc(db, 'users', user.uid);
  const existing = await getDoc(userRef);
  const batch = writeBatch(db);

  const account = { ...accountFields(user, { name: profile.name, phone }), phone: (phone || '').trim() };
  if (!existing.exists()) {
    batch.set(userRef, { ...account, role: ROLES.TUTOR, createdAt: serverTimestamp(), onboardedAt: serverTimestamp(), lastLoginAt: serverTimestamp() });
  } else if (existing.data().role === ROLES.PENDING) {
    batch.update(userRef, { ...account, role: ROLES.TUTOR, onboardedAt: serverTimestamp() });
  } else {
    batch.update(userRef, account);
  }

  const clean = Object.fromEntries(Object.entries(profile).filter(([k]) => TUTOR_EDITABLE_FIELDS.includes(k)));
  batch.set(doc(db, 'tutors', user.uid), {
    ...clean,
    verificationStatus: VERIFICATION.PENDING,
    ratingSum: 0,
    reviewCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function getTutor(tutorId) {
  const snap = await getDoc(doc(db, 'tutors', tutorId));
  return snap.exists() ? withId(snap) : null;
}

export function subscribeTutor(tutorId, onData, onError) {
  return onSnapshot(doc(db, 'tutors', tutorId), (snap) => onData(snap.exists() ? withId(snap) : null), onError);
}

// Public listing: verified tutors only.
export function subscribeVerifiedTutors(onData, onError) {
  const q = query(collection(db, 'tutors'), where('verificationStatus', '==', VERIFICATION.VERIFIED));
  return onSnapshot(q, (snap) => onData(snap.docs.map(withId).sort(byNewest)), onError);
}

export function subscribeAllTutors(onData, onError) {
  return onSnapshot(collection(db, 'tutors'), (snap) => onData(snap.docs.map(withId).sort(byNewest)), onError);
}

export async function updateTutorProfile(tutorId, fields) {
  const clean = Object.fromEntries(Object.entries(fields).filter(([k]) => TUTOR_EDITABLE_FIELDS.includes(k)));
  await updateDoc(doc(db, 'tutors', tutorId), { ...clean, updatedAt: serverTimestamp() });
}

// Admin only (enforced by rules).
// Admin only. Removes a person's account record and, if they have one, their tutor profile,
// in one batch. Their Firebase Auth login cannot be removed from the browser: if they sign
// in again they get a fresh "pending" record. Bookings, reviews and requirements are kept.
export async function deleteUserAccount(userId) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', userId));
  batch.delete(doc(db, 'tutors', userId));
  await batch.commit();
}

export async function setTutorVerification(tutorId, status) {
  await updateDoc(doc(db, 'tutors', tutorId), {
    verificationStatus: status,
    verifiedAt: status === VERIFICATION.VERIFIED ? serverTimestamp() : null,
    updatedAt: serverTimestamp(),
  });
}

// ------------------------------------------------------------------ bookings

export async function createBooking(data) {
  const ref = await addDoc(collection(db, 'bookings'), {
    ...data,
    status: BOOKING_STATUS.REQUESTED,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export function subscribeTutorBookings(tutorId, onData, onError) {
  const q = query(collection(db, 'bookings'), where('tutorId', '==', tutorId));
  return onSnapshot(q, (snap) => onData(snap.docs.map(withId).sort(byNewest)), onError);
}

export function subscribeParentBookings(parentUid, onData, onError) {
  const q = query(collection(db, 'bookings'), where('parentUid', '==', parentUid));
  return onSnapshot(q, (snap) => onData(snap.docs.map(withId).sort(byNewest)), onError);
}

export async function getParentBookingsForTutor(parentUid, tutorId) {
  const q = query(collection(db, 'bookings'), where('parentUid', '==', parentUid), where('tutorId', '==', tutorId));
  const snap = await getDocs(q);
  return snap.docs.map(withId).sort(byNewest);
}

export function subscribeAllBookings(onData, onError) {
  return onSnapshot(collection(db, 'bookings'), (snap) => onData(snap.docs.map(withId).sort(byNewest)), onError);
}

export async function updateBookingStatus(bookingId, status) {
  await updateDoc(doc(db, 'bookings', bookingId), { status, updatedAt: serverTimestamp() });
}

// ------------------------------------------------------------------- reviews

export function subscribeTutorReviews(tutorId, onData, onError) {
  const q = query(collection(db, 'reviews'), where('tutorId', '==', tutorId));
  return onSnapshot(q, (snap) => onData(snap.docs.map(withId).sort(byNewest)), onError);
}

// Writes the review and updates the tutor's rating aggregate in one atomic batch.
// The review id is the booking id, so each booking can be reviewed once.
export async function submitReview({ booking, authorName, rating, comment }) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'reviews', booking.id), {
    tutorId: booking.tutorId,
    bookingId: booking.id,
    authorUid: booking.parentUid,
    authorName,
    rating: Number(rating),
    comment: comment.trim(),
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'tutors', booking.tutorId), {
    ratingSum: increment(Number(rating)),
    reviewCount: increment(1),
    lastReviewId: booking.id,
  });
  await batch.commit();
}

// -------------------------------------------------------------- requirements

export async function createRequirement(data) {
  const ref = await addDoc(collection(db, 'requirements'), {
    ...data,
    status: 'Open',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export function subscribeParentRequirements(parentUid, onData, onError) {
  const q = query(collection(db, 'requirements'), where('parentUid', '==', parentUid));
  return onSnapshot(q, (snap) => onData(snap.docs.map(withId).sort(byNewest)), onError);
}

export function subscribeAllRequirements(onData, onError) {
  return onSnapshot(collection(db, 'requirements'), (snap) => onData(snap.docs.map(withId).sort(byNewest)), onError);
}

export async function updateRequirementStatus(requirementId, status) {
  await updateDoc(doc(db, 'requirements', requirementId), { status, updatedAt: serverTimestamp() });
}

// ------------------------------------------------------------- conversations

export const conversationId = (parentUid, tutorId) => `${parentUid}_${tutorId}`;

async function createConversationIfMissing(fields) {
  const id = conversationId(fields.parentUid, fields.tutorId);
  const ref = doc(db, 'conversations', id);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      participants: [fields.parentUid, fields.tutorId],
      lastMessage: '',
      lastSenderUid: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...fields,
    });
  }
  return id;
}

// Parent/student opens (or reuses) the thread with a tutor.
export function ensureConversation({ parent, tutor }) {
  return createConversationIfMissing({
    parentUid: parent.uid,
    parentName: parent.name || 'Parent / Student',
    tutorId: tutor.id,
    tutorName: tutor.name,
    tutorPhoto: tutor.photo || '',
  });
}

// Tutor opens (or reuses) the thread with a parent who booked them.
// Rules only allow this when the referenced booking links the two.
export async function ensureConversationForBooking(bookingId) {
  const snap = await getDoc(doc(db, 'bookings', bookingId));
  if (!snap.exists()) throw new Error('Booking not found');
  const b = snap.data();
  const tutor = await getTutor(b.tutorId);
  return createConversationIfMissing({
    parentUid: b.parentUid,
    parentName: b.parentName || b.studentName || 'Parent / Student',
    tutorId: b.tutorId,
    tutorName: b.tutorName,
    tutorPhoto: tutor?.photo || '',
    bookingId,
  });
}

export function subscribeMyConversations(uid, onData, onError) {
  const q = query(collection(db, 'conversations'), where('participants', 'array-contains', uid));
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map(withId);
    list.sort((a, b) => (toDate(b.updatedAt)?.getTime() || 0) - (toDate(a.updatedAt)?.getTime() || 0));
    onData(list);
  }, onError);
}

export function subscribeMessages(convId, onData, onError) {
  const q = query(collection(db, 'conversations', convId, 'messages'), orderBy('createdAt', 'asc'));
  return onSnapshot(q, (snap) => onData(snap.docs.map(withId)), onError);
}

export async function sendMessage(convId, senderUid, text) {
  const body = text.trim();
  if (!body) return;
  const batch = writeBatch(db);
  batch.set(doc(collection(db, 'conversations', convId, 'messages')), {
    senderUid,
    text: body,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'conversations', convId), {
    lastMessage: body.slice(0, 140),
    lastSenderUid: senderUid,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}
