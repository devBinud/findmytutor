import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FaCalendarCheck,
  FaCircleCheck,
  FaCoins,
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
  FaCheck
} from 'react-icons/fa6'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { useTutor } from '../lib/hooks'
import {
  subscribeTutorBookings, updateBookingStatus, connectionSummary, tutorRating,
  formatDate, BOOKING_STATUS, VERIFICATION, FREE_CONNECTIONS,
} from '../lib/db'
import Avatar from '../components/Avatar'
import { LoadingState, MessageState, SignInRequired } from '../components/PageState'
import './TutorDashboard.css'
import { useSeo } from '../lib/seo'

const SUPPORT_WHATSAPP = '919706393924';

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

        <a href={helpUrl} target="_blank" rel="noopener noreferrer" className="verify-help-btn">
          <FaWhatsapp size={18} />
          <span>{rejected ? 'Message us on WhatsApp' : 'Questions? Chat with us'}</span>
        </a>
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

  useEffect(() => subscribeTutorBookings(
    uid,
    (list) => { setBookings(list); setBookingsLoading(false); },
    (err) => { console.warn('Bookings failed to load:', err); setBookingsLoading(false); }
  ), [uid]);

  if (loading) return <LoadingState text="Loading your dashboard..." />;
  if (!tutor) {
    return <MessageState title="No tutor profile yet" text="Complete registration to create your teaching profile." actionTo="/get-started" actionLabel="Create profile" />;
  }

  const summary = connectionSummary(bookings);
  const rating = tutorRating(tutor);
  const isVerified = tutor.verificationStatus === VERIFICATION.VERIFIED;
  if (!isVerified) return <VerificationStatus tutor={tutor} />;

  const handleUpdateStatus = async (booking, newStatus) => {
    try {
      await updateBookingStatus(booking.id, newStatus);
      if (newStatus === BOOKING_STATUS.FINALIZED) {
        const isFree = summary.finalized < FREE_CONNECTIONS;
        toast.success('Deal finalized', {
          description: isFree
            ? 'This connection is free under your first 2 free connections.'
            : `You have used your free connections. A ₹${summary.feeAmount} connection fee applies to this one.`
        });
      } else {
        toast.info('Status updated', { description: `${booking.studentName || 'Booking'} is now "${newStatus}".` });
      }
    } catch (err) {
      toast.error('Could not update status', { description: err.message });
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

        {/* METRICS & CONNECTION ALLOWANCE CARDS */}
        <div className="metrics-grid">
          <div className="metric-card highlight-blue">
            <div className="metric-icon"><FaUserCheck size={20} /></div>
            <div className="metric-details">
              <span className="metric-lbl">Total Connections</span>
              <span className="metric-val">{summary.finalized}</span>
              <p className="metric-sub">Students who enrolled with you</p>
            </div>
          </div>

          <div className="metric-card highlight-green">
            <div className="metric-icon"><FaCircleCheck size={20} /></div>
            <div className="metric-details">
              <span className="metric-lbl">Free Allowance Used</span>
              <span className="metric-val">{summary.freeUsed} / {FREE_CONNECTIONS} FREE</span>
              <p className={`metric-sub ${summary.freeRemaining > 0 ? 'success' : ''}`}>
                {summary.freeRemaining > 0 ? (
                  <>
                    <FaGift size={13} />
                    <span>{summary.freeRemaining} free connection{summary.freeRemaining === 1 ? '' : 's'} remaining</span>
                  </>
                ) : (
                  <span>Both free connections used</span>
                )}
              </p>
            </div>
          </div>

          <div className="metric-card highlight-gold">
            <div className="metric-icon"><FaCoins size={20} /></div>
            <div className="metric-details">
              <span className="metric-lbl">Connection Fee Rule</span>
              <span className="metric-val">₹{summary.feeAmount} <small style={{ fontSize: '0.85rem', color: '#64748B' }}>/ connection</small></span>
              <p className="metric-sub">Only after your first 2 free. 0% monthly commission.</p>
            </div>
          </div>
        </div>

        {/* DEMO BOOKINGS & ENQUIRIES PIPELINE */}
        <div className="dashboard-section">
          <div className="section-header-flex">
            <div className="section-title-wrap">
              <div className="section-title-icon">
                <FaCalendarCheck size={18} />
              </div>
              <h3>Demo Class Enquiries & Booking Pipeline</h3>
            </div>
            <span className="total-badge">{bookings.length} {bookings.length === 1 ? 'Booking' : 'Bookings'}</span>
          </div>

          {bookingsLoading ? (
            <LoadingState text="Loading bookings..." />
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
                    <th>Action Lifecycle</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => {
                    const digits = (b.phone || '').replace(/\D/g, '').slice(-10);
                    return (
                      <tr key={b.id}>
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
                              {digits && (
                                <div className="cell-sub" style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                                  <a href={`tel:+91${digits}`} title="Call"><FaPhone size={11} /> {digits}</a>
                                  <a href={`https://wa.me/91${digits}`} target="_blank" rel="noopener noreferrer" title="WhatsApp"><FaWhatsapp size={13} /></a>
                                  <Link to={`/chat?booking=${b.id}`} title="Message"><FaCommentDots size={12} /></Link>
                                </div>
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
                            {b.status}
                          </span>
                        </td>
                        <td>
                          {b.status === BOOKING_STATUS.CANCELLED ? (
                            <span className="cell-sub">Cancelled</span>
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
                              <option value={BOOKING_STATUS.FINALIZED}>Finalize Deal (Enroll)</option>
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
    </div>
  )
}
