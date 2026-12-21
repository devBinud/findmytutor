import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FaCalendarCheck,
  FaUserCheck,
  FaPen,
  FaShieldHalved,
  FaLocationDot,
  FaGraduationCap,
  FaGift,
  FaStar,
  FaPhone,
  FaWhatsapp,
  FaCommentDots,
  FaHourglassHalf,
  FaCircleXmark,
  FaCheck,
  FaLock,
  FaLockOpen,
  FaWallet,
  FaXmark
} from 'react-icons/fa6'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { useTutor } from '../lib/hooks'
import {
  subscribeTutorBookings, updateBookingStatus, tutorRating, formatDate,
  subscribeWallet, ensureWallet, unlockBooking, getBookingContact, unlockQuote, enrolledCount, NoCreditsError,
  BOOKING_STATUS, VERIFICATION, FREE_UNLOCKS, UNLOCK_PRICE, SUPPORT_WHATSAPP,
} from '../lib/db'
import Avatar from '../components/Avatar'
import { LoadingState, MessageState, SignInRequired } from '../components/PageState'
import './TutorDashboard.css'
import { useSeo } from '../lib/seo'

const buyCreditsUrl = (name) => `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(
  `Hi FindMyTutor, I am ${name || 'a tutor'}. I would like to buy credits to accept more student requests.`
)}`;

// Shown instead of the dashboard until the tutor's profile is verified.
function VerificationStatus({ tutor }) {
  const rejected = tutor.verificationStatus === VERIFICATION.REJECTED;
  const firstName = (tutor.name || '').split(' ')[0] || 'there';
  const helpText = rejected
    ? 'Hi, my FindMyTutor tutor profile was not approved. I would like to update my details.'
    : 'Hi, I registered as a tutor on FindMyTutor and have a question about my profile verification.';
  const helpUrl = `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(helpText)}`;

  return (
    <div className="fmt-dashboard-page verify-page">
      <div className={`verify-card ${rejected ? 'is-rejected' : ''}`}>
        <div className="verify-icon">
          {rejected ? <FaCircleXmark size={30} /> : <FaHourglassHalf size={28} />}
        </div>

        <span className="verify-pill">
          {rejected ? 'Verification not approved' : 'Verification in progress'}
        </span>

        <h1 className="verify-title">
          {rejected ? `Sorry, ${firstName}` : `Thanks, ${firstName}!`}
        </h1>
        <p className="verify-text">
          {rejected
            ? 'We could not approve your tutor profile with the details provided. Message us on WhatsApp and we will help you update them.'
            : 'Our team is reviewing your tutor profile. Once it is verified, parents and students can find you in search and book demo classes.'}
        </p>

        {!rejected && (
          <ol className="verify-steps">
            <li className="done">
              <span className="verify-step-dot"><FaCheck size={11} /></span>
              <span>Profile submitted</span>
            </li>
            <li className="current">
              <span className="verify-step-dot" />
              <span>Our team verifies your details</span>
            </li>
            <li>
              <span className="verify-step-dot" />
              <span>Your profile goes live in search</span>
            </li>
          </ol>
        )}

        <div className="verify-actions">
          <Link to="/tutor/edit-profile" className="btn-edit-profile-action primary verify-edit-btn">
            <FaPen size={13} />
            <span>Edit my profile</span>
          </Link>
          <a href={helpUrl} target="_blank" rel="noopener noreferrer" className="verify-help-btn">
            <FaWhatsapp size={18} />
            <span>{rejected ? 'Message us on WhatsApp' : 'Questions? Chat with us'}</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export default function TutorDashboard() {
  useSeo({ title: 'Tutor Dashboard', noindex: true });
  const { user, profile, role, loading } = useAuth();

  if (loading) return <LoadingState />;
  if (!user) return <SignInRequired next="/tutor/dashboard" text="Log in with your tutor account to see your dashboard." />;
  if (!profile) return <MessageState title="Finish your registration" text="Complete your tutor profile to open your dashboard." actionTo="/get-started" actionLabel="Continue registration" />;
  if (role !== 'tutor') return <MessageState title="Tutor dashboard" text="This area is only for tutor accounts." actionTo="/" actionLabel="Go home" />;
  return <Dashboard uid={user.uid} phone={profile.phone} />;
}

function Dashboard({ uid, phone }) {
  const { tutor, loading } = useTutor(uid);
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [wallet, setWallet] = useState(null);
  const [contacts, setContacts] = useState({});
  const [toUnlock, setToUnlock] = useState(null);

  useEffect(() => subscribeTutorBookings(
    uid,
    (list) => { setBookings(list); setBookingsLoading(false); },
    (err) => { console.warn('Bookings failed to load:', err); setBookingsLoading(false); }
  ), [uid]);

  useEffect(() => {
    ensureWallet(uid).catch((err) => console.warn('Could not create wallet:', err));
    return subscribeWallet(uid, setWallet, (err) => console.warn('Wallet failed to load:', err));
  }, [uid]);

  // Contact details of unlocked requests (readable only once unlocked).
  useEffect(() => {
    const missing = bookings.filter((b) => b.unlocked && !(b.id in contacts));
    if (!missing.length) return;
    let cancelled = false;
    Promise.all(missing.map((b) => getBookingContact(b.id).then((c) => [b.id, c]).catch(() => [b.id, null])))
      .then((pairs) => { if (!cancelled) setContacts((prev) => ({ ...prev, ...Object.fromEntries(pairs) })); });
    return () => { cancelled = true; };
  }, [bookings, contacts]);

  if (loading) return <LoadingState text="Loading your dashboard..." />;
  if (!tutor) {
    return <MessageState title="No tutor profile yet" text="Complete registration to create your teaching profile." actionTo="/get-started" actionLabel="Create profile" />;
  }

  const rating = tutorRating(tutor);
  const isVerified = tutor.verificationStatus === VERIFICATION.VERIFIED;
  if (!isVerified) return <VerificationStatus tutor={tutor} />;

  const quote = unlockQuote(wallet);
  const enrolled = enrolledCount(bookings);
  const newRequests = bookings.filter((b) => !b.unlocked && b.status === BOOKING_STATUS.REQUESTED).length;

  const handleUpdateStatus = async (booking, newStatus) => {
    try {
      await updateBookingStatus(booking, newStatus);
      toast.info('Status updated', { description: `${booking.studentName || 'Booking'} is now "${newStatus}".` });
    } catch (err) {
      toast.error('Could not update status', { description: err.message });
    }
  };

  const handleDecline = async (booking) => {
    if (!window.confirm(`Decline the demo request from ${booking.studentName || booking.parentName || 'this student'}? This is free and cannot be undone.`)) return;
    try {
      await updateBookingStatus(booking, BOOKING_STATUS.CANCELLED);
      toast.info('Request declined');
    } catch (err) {
      toast.error('Could not decline the request', { description: err.message });
    }
  };

  return (
    <div className="fmt-dashboard-page">
      <div className="fmt-container-inner">
        {/* PROFILE CARD: cover band, photo on top, details, actions */}
        <div className="dash-profile-card">
          <div className="dash-profile-cover" />
          <div className="dash-profile-body">
            <div className="dash-profile-avatar">
              <Avatar src={tutor.photo} name={tutor.name} className="dash-avatar" />
            </div>

            <div className="dash-profile-info">
              <span className="dash-welcome">Welcome back</span>
              <h2 className="dash-profile-name">{tutor.name}</h2>
              <p className="dash-sub">
                {tutor.title}
                {tutor.location && <><span className="dash-dot">•</span><FaLocationDot size={12} /> {tutor.location}</>}
              </p>
              <div className="dash-badges-row">
                <span className="dash-badge verified">
                  <FaShieldHalved /> {tutor.verificationStatus}
                </span>
                <span className="dash-badge rating">
                  <FaStar size={11} color="#D97706" /> {rating.label} ({rating.count} Reviews)
                </span>
                <span className="dash-badge mode">{tutor.teachingMode}</span>
                {phone && <span className="dash-badge mode"><FaPhone size={10} /> {phone}</span>}
              </div>
            </div>

            <div className="dash-profile-actions">
              <Link to={`/tutor/${uid}`} className="btn-edit-profile-action">
                <span>View Public Profile</span>
              </Link>
              <Link to="/tutor/edit-profile" className="btn-edit-profile-action primary">
                <FaPen />
                <span>Edit Profile</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Older profiles still use fixed demo slots: ask the tutor to set real weekly hours. */}
        {!Array.isArray(tutor.weeklyHours) && (
          <div className="hours-nudge">
            <div>
              <strong>Set your weekly teaching hours</strong>
              <p>Students now pick a demo date and time from your hours. Until you set them, they see the old fixed slots on your profile.</p>
            </div>
            <Link to="/tutor/edit-profile" className="btn-edit-profile-action primary">Set hours</Link>
          </div>
        )}

        {/* UNLOCKS, CREDITS & ENROLMENTS */}
        <div className="metrics-grid">
          <div className="metric-card highlight-green">
            <div className="metric-icon"><FaGift size={20} /></div>
            <div className="metric-details">
              <span className="metric-lbl">Free requests</span>
              <span className="metric-val">{quote.freeLeft} <small className="metric-val-small">of {FREE_UNLOCKS} left</small></span>
              <p className={`metric-sub ${quote.freeLeft > 0 ? 'success' : ''}`}>
                {quote.freeLeft > 0 ? 'Accept your first requests free' : 'Free requests used'}
              </p>
            </div>
          </div>

          <div className="metric-card highlight-gold">
            <div className="metric-icon"><FaWallet size={20} /></div>
            <div className="metric-details">
              <span className="metric-lbl">Credits</span>
              <span className="metric-val">{quote.credits}</span>
              <p className="metric-sub">₹{UNLOCK_PRICE} each · 1 credit = 1 request</p>
              <a href={buyCreditsUrl(tutor.name)} target="_blank" rel="noopener noreferrer" className="buy-credits-link">
                <FaWhatsapp size={13} /> Buy credits
              </a>
            </div>
          </div>

          <div className="metric-card highlight-blue">
            <div className="metric-icon"><FaUserCheck size={20} /></div>
            <div className="metric-details">
              <span className="metric-lbl">Students enrolled</span>
              <span className="metric-val">{enrolled}</span>
              <p className="metric-sub">0% commission on your tuition fees</p>
            </div>
          </div>
        </div>

        {/* DEMO REQUESTS */}
        <div className="dashboard-section">
          <div className="section-header-flex">
            <div className="section-title-wrap">
              <div className="section-title-icon">
                <FaCalendarCheck size={18} />
              </div>
              <h3>Demo requests</h3>
            </div>
            <span className="total-badge">
              {newRequests > 0 ? `${newRequests} new` : `${bookings.length} ${bookings.length === 1 ? 'request' : 'requests'}`}
            </span>
          </div>

          <p className="unlock-explainer">
            <FaLock size={11} /> A parent&apos;s phone number is shown once you accept their request.
            {quote.freeLeft > 0
              ? ` Your next ${quote.freeLeft === 1 ? 'request is' : `${quote.freeLeft} requests are`} free.`
              : ` Each request uses 1 credit (₹${UNLOCK_PRICE}). Declining is always free.`}
          </p>

          {bookingsLoading ? (
            <LoadingState text="Loading requests..." />
          ) : bookings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
              <FaGraduationCap size={36} style={{ color: '#CBD5E1', marginBottom: '0.75rem' }} />
              <p style={{ margin: 0, fontWeight: 600 }}>
                No demo requests yet.
              </p>
            </div>
          ) : (
            <div className="bookings-table-wrapper">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Requested</th>
                    <th>Student & Parent</th>
                    <th>Subject & Grade</th>
                    <th>Slot & Mode</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => {
                    const contact = contacts[b.id];
                    const digits = (contact?.phone || '').replace(/\D/g, '').slice(-10);
                    const declined = b.status === BOOKING_STATUS.CANCELLED;
                    return (
                      <tr key={b.id} className={!b.unlocked && !declined ? 'row-locked' : ''}>
                        <td>
                          <span className="ref-id-badge">{formatDate(b.createdAt, true) || 'Just now'}</span>
                        </td>
                        <td>
                          <div className="student-cell">
                            <div className="student-avatar-initial">
                              {(b.studentName || b.parentName || 'S').charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="user-name-cell">{b.studentName || b.parentName}</div>
                              {b.parentName && <div className="cell-sub">Parent: {b.parentName}</div>}
                              {b.unlocked ? (
                                digits ? (
                                  <div className="contact-links">
                                    <a href={`tel:+91${digits}`} title="Call"><FaPhone size={11} /> {digits}</a>
                                    <a href={`https://wa.me/91${digits}`} target="_blank" rel="noopener noreferrer" title="WhatsApp"><FaWhatsapp size={13} /></a>
                                    <Link to={`/chat?booking=${b.id}`} title="Message"><FaCommentDots size={12} /></Link>
                                  </div>
                                ) : (
                                  <div className="cell-sub">{contact === undefined ? 'Loading contact…' : 'Contact unavailable, please message us'}</div>
                                )
                              ) : !declined && (
                                <div className="contact-hidden"><FaLock size={10} /> Contact hidden</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="subject-tag">{b.subject}</span>
                          <div className="cell-sub">{b.grade}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: '#1E293B' }}>{b.timeSlot}</div>
                          <div className="cell-sub">{b.mode}</div>
                          {b.notes && <div className="cell-sub" title={b.notes} style={{ maxWidth: 220, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>“{b.notes}”</div>}
                        </td>
                        <td>
                          <span className={`status-pill ${b.status.replace(/\s+/g, '-').toLowerCase()}`}>
                            {declined && !b.unlocked ? 'Declined' : b.status}
                          </span>
                        </td>
                        <td>
                          {declined ? (
                            <span className="cell-sub">—</span>
                          ) : !b.unlocked ? (
                            <div className="unlock-actions">
                              <button type="button" className="btn-accept-request" onClick={() => setToUnlock(b)}>
                                <FaLockOpen size={12} /> Accept
                              </button>
                              <button type="button" className="btn-decline-request" onClick={() => handleDecline(b)}>
                                Decline
                              </button>
                            </div>
                          ) : (
                            <select
                              className="status-select-btn"
                              value={b.status}
                              onChange={(e) => handleUpdateStatus(b, e.target.value)}
                            >
                              <option value={BOOKING_STATUS.REQUESTED}>Demo Requested</option>
                              <option value={BOOKING_STATUS.CONFIRMED}>Confirm Demo Slot</option>
                              <option value={BOOKING_STATUS.COMPLETED}>Mark Demo Completed</option>
                              <option value={BOOKING_STATUS.INTERESTED}>Student Interested</option>
                              <option value={BOOKING_STATUS.FINALIZED}>Student Enrolled</option>
                              <option value={BOOKING_STATUS.NOT_CONVERTED}>Not Converted</option>
                              <option value={BOOKING_STATUS.CANCELLED}>Cancel Booking</option>
                            </select>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {toUnlock && (
        <UnlockDialog
          booking={toUnlock}
          quote={quote}
          uid={uid}
          tutorName={tutor.name}
          onClose={() => setToUnlock(null)}
        />
      )}
    </div>
  )
}

// Confirms what accepting a request costs before spending a free unlock or a credit.
function UnlockDialog({ booking, quote, uid, tutorName, onClose }) {
  const [busy, setBusy] = useState(false);
  const who = booking.studentName || booking.parentName || 'this student';

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const handleUnlock = async () => {
    setBusy(true);
    try {
      const res = await unlockBooking(uid, booking.id);
      toast.success('Request accepted', {
        description: res?.type === 'free'
          ? `This one was free. You can now call or message ${who}.`
          : `1 credit used. You can now call or message ${who}.`,
      });
      onClose();
    } catch (err) {
      toast.error(err instanceof NoCreditsError ? 'No credits left' : 'Could not accept the request', { description: err.message });
      setBusy(false);
    }
  };

  return (
    <div className="unlock-overlay" onClick={() => !busy && onClose()}>
      <div className="unlock-dialog" role="dialog" aria-modal="true" aria-labelledby="unlock-title" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="unlock-close" onClick={onClose} aria-label="Close" disabled={busy}><FaXmark /></button>
        <div className="unlock-icon"><FaLockOpen size={22} /></div>
        <h2 id="unlock-title">Accept this request?</h2>
        <p className="unlock-summary">
          <strong>{who}</strong> · {booking.subject} ({booking.grade}) · {booking.timeSlot}
        </p>

        {quote.canUnlock ? (
          <>
            <div className={`unlock-cost ${quote.type}`}>
              {quote.type === 'free' ? (
                <>
                  <strong>Free</strong>
                  <span>This uses 1 of your free requests. {quote.freeLeft - 1 > 0 ? `${quote.freeLeft - 1} more free after this.` : 'It is your last free one.'}</span>
                </>
              ) : (
                <>
                  <strong>1 credit (₹{UNLOCK_PRICE})</strong>
                  <span>You will have {quote.credits - 1} credit{quote.credits - 1 === 1 ? '' : 's'} left.</span>
                </>
              )}
            </div>
            <p className="unlock-note">You will see the parent&apos;s phone number and can call, WhatsApp or message them. If the request turns out to be fake, tell us and we will return the credit.</p>
            <div className="unlock-buttons">
              <button type="button" className="btn-decline-request" onClick={onClose} disabled={busy}>Not now</button>
              <button type="button" className="btn-accept-request" onClick={handleUnlock} disabled={busy}>
                {busy ? 'Accepting…' : 'Accept & see contact'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="unlock-cost empty">
              <strong>No credits left</strong>
              <span>You have used your {FREE_UNLOCKS} free requests. Each new request costs 1 credit (₹{UNLOCK_PRICE}).</span>
            </div>
            <p className="unlock-note">Message us on WhatsApp to buy credits. We add them to your account as soon as your payment arrives.</p>
            <div className="unlock-buttons">
              <button type="button" className="btn-decline-request" onClick={onClose}>Close</button>
              <a href={buyCreditsUrl(tutorName)} target="_blank" rel="noopener noreferrer" className="btn-accept-request">
                <FaWhatsapp size={14} /> Buy credits
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
