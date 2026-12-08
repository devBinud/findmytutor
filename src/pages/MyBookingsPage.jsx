import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FaCalendarCheck, FaClipboardList, FaCommentDots, FaStar } from 'react-icons/fa6'
import { toast } from 'sonner'
import { useAuth, homeForRole } from '../context/AuthContext'
import {
  subscribeParentBookings, subscribeParentRequirements, updateBookingStatus, updateRequirementStatus,
  formatDate, BOOKING_STATUS, REVIEWABLE_STATUSES, LEARNER_ROLES,
} from '../lib/db'
import { LoadingState, MessageState, SignInRequired } from '../components/PageState'
import './TutorDashboard.css'
import { useSeo } from '../lib/seo'

const CANCELLABLE = [BOOKING_STATUS.REQUESTED, BOOKING_STATUS.CONFIRMED];

export default function MyBookingsPage() {
  useSeo({ title: 'My Bookings', noindex: true });
  const { user, profile, role, loading } = useAuth();
  if (loading) return <LoadingState />;
  if (!user) return <SignInRequired next="/my-bookings" />;
  if (!profile) return <MessageState title="Finish setting up your account" actionTo="/get-started" actionLabel="Continue" />;
  if (!LEARNER_ROLES.includes(role)) {
    return <MessageState title="My Bookings" text="This page is for parent and student accounts." actionTo={homeForRole(role)} actionLabel="Go to my dashboard" />;
  }
  return <Bookings uid={user.uid} name={profile.name} />;
}

function Bookings({ uid, name }) {
  const [bookings, setBookings] = useState(null);
  const [requirements, setRequirements] = useState([]);

  useEffect(() => subscribeParentBookings(uid, setBookings, (e) => { console.warn(e); setBookings([]); }), [uid]);
  useEffect(() => subscribeParentRequirements(uid, setRequirements, (e) => console.warn(e)), [uid]);

  const cancelBooking = async (b) => {
    if (!window.confirm(`Cancel your demo request with ${b.tutorName}?`)) return;
    try {
      await updateBookingStatus(b.id, BOOKING_STATUS.CANCELLED);
      toast.success('Booking cancelled');
    } catch (err) {
      toast.error('Could not cancel', { description: err.message });
    }
  };

  const closeRequirement = async (r) => {
    try {
      await updateRequirementStatus(r.id, 'Closed');
      toast.success('Requirement closed');
    } catch (err) {
      toast.error('Could not update', { description: err.message });
    }
  };

  return (
    <div className="fmt-dashboard-page">
      <div className="fmt-container-inner">
        <div className="dashboard-header-card">
          <div className="dash-title-block">
            <h2>Hello{name ? `, ${name.split(' ')[0]}` : ''}!</h2>
            <p className="dash-sub">Track your demo classes and tuition requirements.</p>
          </div>
          <Link to="/tutors" className="btn-edit-profile-action"><span>Find more tutors</span></Link>
        </div>

        <div className="dashboard-section">
          <div className="section-header-flex">
            <div className="section-title-wrap">
              <div className="section-title-icon"><FaCalendarCheck size={18} /></div>
              <h3>My Demo Bookings</h3>
            </div>
            <span className="total-badge">{bookings?.length || 0}</span>
          </div>

          {bookings === null ? (
            <LoadingState text="Loading bookings..." />
          ) : bookings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#64748B' }}>
              <p style={{ fontWeight: 600 }}>No demo bookings yet.</p>
              <Link to="/tutors" className="btn-primary">Browse verified tutors</Link>
            </div>
          ) : (
            <div className="bookings-table-wrapper">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Tutor</th>
                    <th>Subject & Grade</th>
                    <th>Slot & Mode</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <Link to={`/tutor/${b.tutorId}`} className="user-name-cell">{b.tutorName}</Link>
                        <div className="cell-sub">Requested {formatDate(b.createdAt) || 'just now'}</div>
                      </td>
                      <td>
                        <span className="subject-tag">{b.subject}</span>
                        <div className="cell-sub">{b.studentName ? `${b.studentName} · ` : ''}{b.grade}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#1E293B' }}>{b.timeSlot}</div>
                        <div className="cell-sub">{b.mode}</div>
                      </td>
                      <td>
                        <span className={`status-pill ${b.status.replace(/\s+/g, '-').toLowerCase()}`}>{b.status}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                          <Link to={`/chat?tutorId=${b.tutorId}`} className="cell-sub" title="Message tutor">
                            <FaCommentDots /> Message
                          </Link>
                          {REVIEWABLE_STATUSES.includes(b.status) && (
                            <Link to={`/tutor/${b.tutorId}`} className="cell-sub" title="Write a review">
                              <FaStar /> Review
                            </Link>
                          )}
                          {CANCELLABLE.includes(b.status) && (
                            <button type="button" className="status-select-btn" onClick={() => cancelBooking(b)}>Cancel</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="dashboard-section">
          <div className="section-header-flex">
            <div className="section-title-wrap">
              <div className="section-title-icon"><FaClipboardList size={18} /></div>
              <h3>My Tuition Requirements</h3>
            </div>
            <Link to="/post-requirement" className="total-badge">+ Post new</Link>
          </div>

          {requirements.length === 0 ? (
            <p style={{ color: '#64748B', padding: '1rem 0' }}>
              No requirements posted. <Link to="/post-requirement">Tell us what you need</Link> and our team can help match a tutor.
            </p>
          ) : (
            <div className="bookings-table-wrapper">
              <table className="dash-table">
                <thead>
                  <tr><th>Posted</th><th>Need</th><th>Mode & Area</th><th>Start</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {requirements.map((r) => (
                    <tr key={r.id}>
                      <td>{formatDate(r.createdAt) || 'Just now'}</td>
                      <td>
                        <div className="user-name-cell">{r.subject || r.level}</div>
                        {r.subject && <div className="cell-sub">{r.level}</div>}
                      </td>
                      <td>
                        <div>{r.learningMode}</div>
                        {r.location && <div className="cell-sub">{r.location}</div>}
                      </td>
                      <td>{r.startDate}</td>
                      <td><span className="status-pill">{r.status}</span></td>
                      <td>
                        {r.status === 'Open' && (
                          <button type="button" className="status-select-btn" onClick={() => closeRequirement(r)}>Close</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
