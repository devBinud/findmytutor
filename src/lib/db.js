// FindMyTutor data layer. Every read and write to Firestore goes through here.
//
// Collections (security in /firestore.rules):
//   users/{uid}                     private account: role, name, email, phone
//   tutors/{uid}                    public tutor profile (doc id = tutor's auth uid)
//   bookings/{id}                   demo bookings: parent <-> tutor (no phone/email here)
//   bookingContacts/{bookingId}     the parent's phone + email for a booking; the tutor can read
//                                   it only after unlocking the booking
//   slotHolds/{tutorUid_slotKey}    public "this demo time is taken" marker (no personal data);
//                                   its id makes a second booking of the same time impossible
//   wallets/{tutorUid}              a tutor's unlocks: free unlocks used, credits left
//   creditTopups/{id}               every credit change an admin makes (payments, refunds)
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

// Business model: a tutor pays when they accept a demo request and see the parent's contact
// details (an "unlock"), not after the student enrolls. The first FREE_UNLOCKS are free; after
// that each unlock uses 1 credit. Credits are bought from FindMyTutor (UPI / WhatsApp for now)
// and added by an admin. FREE_UNLOCKS must match freeUnlocks() in firestore.rules.
export const FREE_UNLOCKS = 2;
export const UNLOCK_PRICE = 29;
export const SUPPORT_WHATSAPP = '919706393924';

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

// Hides phone numbers, emails and WhatsApp links in free text (chat, booking notes), so contact
// details are shared through an unlock rather than around it. A nudge, not a guarantee.
const PHONE_RE = /(?:\+?\d[\s\-()]*){10,}/g;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const WHATSAPP_LINK_RE = /(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\/\S*/gi;

export function maskContactInfo(text = '') {
  return text
    .replace(WHATSAPP_LINK_RE, '[link hidden]')
    .replace(EMAIL_RE, '[email hidden]')
    .replace(PHONE_RE, (m) => (/\s$/.test(m) ? '[number hidden] ' : '[number hidden]'));
}

export const enrolledCount = (bookings = []) => bookings.filter((b) => b.status === BOOKING_STATUS.FINALIZED).length;

// What one more unlock would cost this tutor right now.
export function unlockQuote(wallet) {
  const freeUsed = wallet?.freeUsed || 0;
  const credits = wallet?.credits || 0;
  const freeLeft = Math.max(0, FREE_UNLOCKS - freeUsed);
  if (freeLeft > 0) return { type: 'free', freeLeft, credits, canUnlock: true };
  return { type: 'credit', freeLeft: 0, credits, canUnlock: credits >= 1 };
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
  'demoVideoUrl', 'availableSlots', 'weeklyHours', 'languages',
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

// Updates a tutor's private account name/phone in users/{uid} (role stays unchanged, allowed by rules).
export async function updateTutorAccountDetails(userId, { name, phone }) {
  const data = { updatedAt: serverTimestamp() };
  if (typeof name === 'string') data.name = name.trim();
  if (typeof phone === 'string') data.phone = phone.trim();
  await updateDoc(doc(db, 'users', userId), data);
}

// Helper: delete an array of DocumentReferences safely within Firestore's 500-op batch limit.
async function deleteRefsInBatches(refs) {
  const unique = new Map();
  refs.forEach((ref) => {
    if (ref?.path) unique.set(ref.path, ref);
  });
  const list = Array.from(unique.values());
  const CHUNK = 400;
  for (let i = 0; i < list.length; i += CHUNK) {
    const batch = writeBatch(db);
    list.slice(i, i + CHUNK).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

// Admin only (enforced by firestore.rules). Removes the user's account, tutor profile (if any),
// and their associated bookings, booking contacts, slot holds, reviews, and requirements.
// Note: Firebase Auth login credentials cannot be deleted from browser code (requires Admin SDK
// or Firebase Console -> Authentication).
export async function deleteUserAccount(userId) {
  const refs = [doc(db, 'users', userId), doc(db, 'tutors', userId)];

  const [asParent, asTutor, reviewsBy, reviewsFor, reqs] = await Promise.all([
    getDocs(query(collection(db, 'bookings'), where('parentUid', '==', userId))),
    getDocs(query(collection(db, 'bookings'), where('tutorId', '==', userId))),
    getDocs(query(collection(db, 'reviews'), where('authorUid', '==', userId))),
    getDocs(query(collection(db, 'reviews'), where('tutorId', '==', userId))),
    getDocs(query(collection(db, 'requirements'), where('parentUid', '==', userId))),
  ]);

  const seenBookings = new Set();
  [...asParent.docs, ...asTutor.docs].forEach((snap) => {
    if (seenBookings.has(snap.id)) return;
    seenBookings.add(snap.id);
    const data = snap.data();
    refs.push(snap.ref);
    refs.push(doc(db, 'bookingContacts', snap.id));
    refs.push(doc(db, 'reviews', snap.id));
    if (data?.slotHoldId) refs.push(doc(db, 'slotHolds', data.slotHoldId));
  });

  [...reviewsBy.docs, ...reviewsFor.docs, ...reqs.docs].forEach((snap) => refs.push(snap.ref));

  await deleteRefsInBatches(refs);
}

// Admin only: deletes a booking along with its contact record, slot hold, and review.
export async function deleteBookingAdmin(booking) {
  const refs = [
    doc(db, 'bookings', booking.id),
    doc(db, 'bookingContacts', booking.id),
    doc(db, 'reviews', booking.id),
  ];
  if (booking.slotHoldId) refs.push(doc(db, 'slotHolds', booking.slotHoldId));
  await deleteRefsInBatches(refs);
}

// Admin only: deletes a tuition requirement.
export async function deleteRequirementAdmin(requirementId) {
  await deleteRefsInBatches([doc(db, 'requirements', requirementId)]);
}

export async function setTutorVerification(tutorId, status) {
  await updateDoc(doc(db, 'tutors', tutorId), {
    verificationStatus: status,
    verifiedAt: status === VERIFICATION.VERIFIED ? serverTimestamp() : null,
    updatedAt: serverTimestamp(),
  });
}

// ------------------------------------------------------------------ bookings

export class SlotTakenError extends Error {
  constructor() {
    super('Someone just booked this time. Please pick another one.');
    this.name = 'SlotTakenError';
  }
}

export const slotHoldId = (tutorId, key) => `${tutorId}_${key}`;

// Taken demo times for one tutor (public; holds carry no personal details).
export function subscribeTutorSlotHolds(tutorId, onData, onError) {
  const q = query(collection(db, 'slotHolds'), where('tutorId', '==', tutorId));
  return onSnapshot(q, (snap) => onData(snap.docs.map(withId)), onError);
}

// The booking (visible to the tutor straight away) and the parent's contact details (visible
// to the tutor only after they unlock it) are written together. A time picked from the
// tutor's hours (slotKey + slotStart) is held in the same batch; a time the student suggests
// (customTime) is not held, because the tutor has not offered it.
export async function createBooking({ phone, email, notes, durationMins, ...data }) {
  const bookingRef = doc(collection(db, 'bookings'));
  const batch = writeBatch(db);
  const holdId = data.slotKey && !data.customTime ? slotHoldId(data.tutorId, data.slotKey) : null;
  if (holdId) {
    const existing = await getDoc(doc(db, 'slotHolds', holdId));
    if (existing.exists()) throw new SlotTakenError();
    batch.set(doc(db, 'slotHolds', holdId), {
      tutorId: data.tutorId,
      slotKey: data.slotKey,
      start: data.slotStart,
      durationMins,
      bookingId: bookingRef.id,
      createdAt: serverTimestamp(),
    });
  }
  batch.set(bookingRef, {
    ...data,
    ...(holdId ? { slotHoldId: holdId } : {}),
    notes: maskContactInfo(notes || ''),
    status: BOOKING_STATUS.REQUESTED,
    unlocked: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'bookingContacts', bookingRef.id), {
    parentUid: data.parentUid,
    tutorId: data.tutorId,
    phone: (phone || '').trim(),
    email: (email || '').trim(),
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (err) {
    // The hold already exists: another student booked this time a moment ago.
    if (holdId && err.code === 'permission-denied' && (await getDoc(doc(db, 'slotHolds', holdId))).exists()) {
      throw new SlotTakenError();
    }
    throw err;
  }
  return bookingRef.id;
}

export async function getBookingContact(bookingId) {
  const snap = await getDoc(doc(db, 'bookingContacts', bookingId));
  return snap.exists() ? withId(snap) : null;
}

export function subscribeAllBookingContacts(onData, onError) {
  return onSnapshot(collection(db, 'bookingContacts'), (snap) => onData(snap.docs.map(withId)), onError);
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

// Takes the booking itself, so a cancelled booking can free its held demo time in the same batch.
export async function updateBookingStatus(booking, status) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'bookings', booking.id), { status, updatedAt: serverTimestamp() });
  if (status === BOOKING_STATUS.CANCELLED && booking.slotHoldId) {
    const holdRef = doc(db, 'slotHolds', booking.slotHoldId);
    if ((await getDoc(holdRef)).exists()) batch.delete(holdRef);
  }
  await batch.commit();
}

// ------------------------------------------------------------------- wallets

export function subscribeWallet(tutorId, onData, onError) {
  return onSnapshot(doc(db, 'wallets', tutorId), (snap) => onData(snap.exists() ? withId(snap) : null), onError);
}

export function subscribeAllWallets(onData, onError) {
  return onSnapshot(collection(db, 'wallets'), (snap) => onData(snap.docs.map(withId)), onError);
}

// Creates the tutor's empty wallet the first time it is needed.
export async function ensureWallet(tutorId) {
  const ref = doc(db, 'wallets', tutorId);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, { credits: 0, freeUsed: 0, unlocks: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }
}

export class NoCreditsError extends Error {
  constructor() {
    super('You have used your free unlocks and have no credits left.');
    this.name = 'NoCreditsError';
  }
}

// Tutor accepts a demo request: spends 1 free unlock (or 1 credit) and the booking becomes
// unlocked, so its contact details become readable. Both writes succeed or neither does,
// and firestore.rules checks the arithmetic.
export async function unlockBooking(tutorId, bookingId) {
  await ensureWallet(tutorId);
  const walletRef = doc(db, 'wallets', tutorId);
  const bookingRef = doc(db, 'bookings', bookingId);
  return runTransaction(db, async (tx) => {
    const [walletSnap, bookingSnap] = await Promise.all([tx.get(walletRef), tx.get(bookingRef)]);
    if (!bookingSnap.exists()) throw new Error('This request no longer exists.');
    if (bookingSnap.data().unlocked) return { alreadyUnlocked: true };
    const wallet = walletSnap.data();
    const quote = unlockQuote(wallet);
    if (!quote.canUnlock) throw new NoCreditsError();
    const free = quote.type === 'free';
    tx.update(walletRef, {
      unlocks: (wallet.unlocks || 0) + 1,
      freeUsed: free ? wallet.freeUsed + 1 : wallet.freeUsed,
      credits: free ? wallet.credits : wallet.credits - 1,
      lastUnlockedBooking: bookingId,
      updatedAt: serverTimestamp(),
    });
    tx.update(bookingRef, {
      unlocked: true,
      unlockType: quote.type,
      unlockedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { type: quote.type };
  });
}

// Admin only. Adds (or, with a negative number, removes) credits and records why.
export async function adjustCredits({ tutorId, credits, amountPaid = 0, note = '', adminUid }) {
  const change = Math.trunc(Number(credits));
  if (!change) throw new Error('Enter a number of credits.');
  const walletRef = doc(db, 'wallets', tutorId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(walletRef);
    const current = snap.exists() ? snap.data().credits || 0 : 0;
    const next = current + change;
    if (next < 0) throw new Error(`This tutor only has ${current} credit${current === 1 ? '' : 's'}.`);
    if (snap.exists()) {
      tx.update(walletRef, { credits: next, updatedAt: serverTimestamp() });
    } else {
      tx.set(walletRef, { credits: next, freeUsed: 0, unlocks: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    tx.set(doc(collection(db, 'creditTopups')), {
      tutorId,
      credits: change,
      amountPaid: Number(amountPaid) || 0,
      note: note.trim(),
      adminUid,
      createdAt: serverTimestamp(),
    });
  });
}

export function subscribeAllTopups(onData, onError) {
  return onSnapshot(collection(db, 'creditTopups'), (snap) => onData(snap.docs.map(withId).sort(byNewest)), onError);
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

// ------------------------------------------------------------ support messages

export async function createSupportMessage({ name = '', contact = '', topic = 'Other', message = '', page = '' }) {
  const ref = await addDoc(collection(db, 'supportMessages'), {
    name: name.trim().slice(0, 100),
    contact: contact.trim().slice(0, 140),
    topic: topic.trim().slice(0, 80),
    message: message.trim().slice(0, 1200),
    page: page.slice(0, 120),
    status: 'Open',
    createdAt: serverTimestamp(),
  });
  return ref.id;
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
  const body = maskContactInfo(text.trim());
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
