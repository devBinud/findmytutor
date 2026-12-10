import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaCalendarCheck, FaFileCsv, FaMagnifyingGlass, FaEye, FaXmark, FaCheck,
  FaCoins, FaShieldHalved, FaGraduationCap, FaClipboardList, FaBan,
  FaTrashCan, FaTriangleExclamation,
} from 'react-icons/fa6';
import { toast } from 'sonner';
import AdminLayout from './AdminLayout';
import { useAuth } from '../context/AuthContext';
import {
  subscribeAllTutors, subscribeAllBookings, subscribeAllRequirements, subscribeAllUsers, setTutorVerification,
  deleteUserAccount,
  updateRequirementStatus, connectionSummary, tutorRating, formatDate,
  BOOKING_STATUS, VERIFICATION, CONNECTION_FEE,
} from '../lib/db';
import Avatar from '../components/Avatar';
import AdminSkeleton from './AdminSkeleton';
import './admin.css';
import { useSeo } from '../lib/seo'

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

function downloadCsv(filename, headers, rows) {
  const content = [headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function AdminDashboard() {
  useSeo({ title: 'Admin', noindex: true });
  const navigate = useNavigate();
  const { role, loading } = useAuth();

  useEffect(() => {
    if (!loading && role !== 'admin') navigate('/admin/login', { replace: true });
  }, [loading, role, navigate]);

  if (loading || role !== 'admin') return <AdminSkeleton />;
  return <AdminPanel />;
}

function AdminPanel() {
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [requirements, setRequirements] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('All');
  const [selectedTutor, setSelectedTutor] = useState(null);

  // Keep the skeleton up until every list has answered once (with data or an error).
  const [loaded, setLoaded] = useState({});
  const ready = ['users', 'tutors', 'bookings', 'requirements'].every((k) => loaded[k]);

  useEffect(() => {
    const track = (what, setter) => [
      (data) => { setter(data); setLoaded((l) => (l[what] ? l : { ...l, [what]: true })); },
      (err) => {
        console.warn(`${what} failed to load:`, err);
        toast.error(`Could not load ${what}`, { description: err.message });
        setLoaded((l) => ({ ...l, [what]: true }));
      },
    ];
    const unsubs = [
      subscribeAllUsers(...track('users', setUsers)),
      subscribeAllTutors(...track('tutors', setTutors)),
      subscribeAllBookings(...track('bookings', setBookings)),
      subscribeAllRequirements(...track('requirements', setRequirements)),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const tutorsById = useMemo(() => Object.fromEntries(tutors.map((t) => [t.id, t])), [tutors]);

  // From the Users table: open Tutors & Verification showing just this tutor.
  const reviewTutor = (tutor) => {
    setVerificationFilter('All');
    setSearchQuery(tutor.name || '');
    setActiveTab('tutors');
  };

  const bookingsByTutor = useMemo(() => {
    const map = {};
    bookings.forEach((b) => { (map[b.tutorId] ||= []).push(b); });
    return map;
  }, [bookings]);

  const metrics = useMemo(() => {
    let paidConnections = 0;
    Object.values(bookingsByTutor).forEach((list) => { paidConnections += connectionSummary(list).paidCount; });
    return {
      totalTutors: tutors.length,
      verifiedTutors: tutors.filter((t) => t.verificationStatus === VERIFICATION.VERIFIED).length,
      pendingTutors: tutors.filter((t) => t.verificationStatus === VERIFICATION.PENDING).length,
      totalBookings: bookings.length,
      finalized: bookings.filter((b) => b.status === BOOKING_STATUS.FINALIZED).length,
      openRequirements: requirements.filter((r) => r.status === 'Open').length,
      feesDue: paidConnections * CONNECTION_FEE,
    };
  }, [tutors, bookings, requirements, bookingsByTutor]);

  const handleVerifyTutor = async (tutor, status) => {
    try {
      await setTutorVerification(tutor.id, status);
      toast.success(`${tutor.name}: ${status}`);
    } catch (err) {
      toast.error('Could not update verification', { description: err.message });
    }
  };

  const filteredTutors = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return tutors.filter((t) => {
      const matchesVerification = verificationFilter === 'All' || t.verificationStatus === verificationFilter;
      const hay = `${t.name} ${t.title} ${t.location} ${(t.subjects || []).join(' ')}`.toLowerCase();
      return matchesVerification && hay.includes(q);
    });
  }, [tutors, searchQuery, verificationFilter]);

  const handleExportCSV = () => {
    const date = new Date().toISOString().slice(0, 10);
    if (activeTab === 'users') {
      downloadCsv(`FindMyTutor_Users_${date}.csv`,
        ['User ID', 'Name', 'Email', 'Phone', 'Role', 'Sign-in Method', 'Joined', 'Setup Completed', 'Last Login'],
        users.map((u) => [u.id, u.name, u.email, u.phone, ROLE_LABEL[u.role] || u.role, u.signInMethod, formatDate(u.createdAt, true), formatDate(u.onboardedAt, true), formatDate(u.lastLoginAt, true)]));
    } else if (activeTab === 'bookings') {
      downloadCsv(`FindMyTutor_Bookings_${date}.csv`,
        ['Booking ID', 'Created', 'Tutor', 'Parent', 'Student', 'Phone', 'Subject', 'Grade', 'Mode', 'Slot', 'Status'],
        bookings.map((b) => [b.id, formatDate(b.createdAt, true), b.tutorName, b.parentName, b.studentName, b.phone, b.subject, b.grade, b.mode, b.timeSlot, b.status]));
    } else if (activeTab === 'requirements') {
      downloadCsv(`FindMyTutor_Requirements_${date}.csv`,
        ['ID', 'Posted', 'Name', 'Email', 'Phone', 'Role', 'Level', 'Subject', 'Mode', 'Area', 'Start', 'Budget', 'Notes', 'Status'],
        requirements.map((r) => [r.id, formatDate(r.createdAt, true), r.parentName, r.parentEmail, r.parentPhone, r.role, r.level, r.subject, r.learningMode, r.location, r.startDate, r.budget, r.notes, r.status]));
    } else {
      downloadCsv(`FindMyTutor_Tutors_${date}.csv`,
        ['Tutor ID', 'Name', 'Title', 'Location', 'Rating', 'Reviews', 'Hourly Price', 'Verification', 'Finalized Connections'],
        tutors.map((t) => [t.id, t.name, t.title, t.location, tutorRating(t).label, t.reviewCount || 0, t.hourlyPrice, t.verificationStatus, connectionSummary(bookingsByTutor[t.id]).finalized]));
    }
  };

  if (!ready) return <AdminSkeleton />;

  return (
    <AdminLayout activeTab={activeTab} onTabChange={setActiveTab}>
      <div className="admin-page-header">
        <div className="admin-header-title">
          <h1>FindMyTutor Admin Control Center</h1>
          <p>Tutor verification, demo bookings, requirements & connection fees</p>
        </div>
        <div className="admin-actions-group">
          <button onClick={handleExportCSV} className="admin-btn-secondary">
            <FaFileCsv /> Export {{ users: 'Users', bookings: 'Bookings', requirements: 'Requirements' }[activeTab] || 'Tutors'} CSV
          </button>
        </div>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card ref-style">
          <div className="admin-stat-icon total-blue"><FaGraduationCap /></div>
          <div className="admin-stat-info">
            <p className="stat-label">Tutors ({metrics.pendingTutors} pending)</p>
            <h3 className="stat-value">{metrics.totalTutors}</h3>
          </div>
        </div>
        <div className="admin-stat-card ref-style">
          <div className="admin-stat-icon confirmed-green"><FaShieldHalved /></div>
          <div className="admin-stat-info">
            <p className="stat-label">Verified Tutors</p>
            <h3 className="stat-value">{metrics.verifiedTutors}</h3>
          </div>
        </div>
        <div className="admin-stat-card ref-style">
          <div className="admin-stat-icon pending-pink"><FaCalendarCheck /></div>
          <div className="admin-stat-info">
            <p className="stat-label">Demo Bookings ({metrics.finalized} enrolled)</p>
            <h3 className="stat-value">{metrics.totalBookings}</h3>
          </div>
        </div>
        <div className="admin-stat-card ref-style">
          <div className="admin-stat-icon confirmed-green"><FaCoins /></div>
          <div className="admin-stat-info">
            <p className="stat-label">Connection Fees Due (not collected)</p>
            <h3 className="stat-value">₹{metrics.feesDue}</h3>
          </div>
        </div>
      </div>

      {activeTab === 'users' && <UsersTable users={users} tutorsById={tutorsById} onReviewTutor={reviewTutor} />}
      {activeTab === 'bookings' && <BookingsTable bookings={bookings} />}
      {activeTab === 'requirements' && <RequirementsTable requirements={requirements} />}
      {activeTab === 'settings' && (
        <div className="admin-table-container" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginTop: 0 }}>Platform Rules</h3>
          <ul style={{ lineHeight: 1.8, color: '#334155' }}>
            <li>New tutors start as <strong>Pending</strong> and are hidden from search until verified here.</li>
            <li>First 2 finalized connections per tutor are free; ₹{CONNECTION_FEE} per connection after that (payments not yet integrated).</li>
            <li>Reviews can only be written by a parent whose demo with that tutor has taken place, once per booking.</li>
            <li>Parent phone numbers are visible only to the tutor they booked, and to admins.</li>
            <li>Admin access is granted by setting <code>role: &quot;admin&quot;</code> on a user document in the Firebase console.</li>
          </ul>
        </div>
      )}

      {activeTab === 'tutors' && (
        <>
          <div className="admin-controls-card">
            <div className="admin-search-box">
              <FaMagnifyingGlass className="admin-search-icon" />
              <input
                type="text"
                placeholder="Search tutor name, subject, or location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="admin-filter-group">
              <label style={{ fontSize: '0.85rem', color: '#64748B', fontWeight: '600' }}>Verification Filter:</label>
              <select className="admin-select" value={verificationFilter} onChange={(e) => setVerificationFilter(e.target.value)}>
                <option value="All">All Tutors ({tutors.length})</option>
                <option value={VERIFICATION.PENDING}>Pending ({metrics.pendingTutors})</option>
                <option value={VERIFICATION.VERIFIED}>Verified ({metrics.verifiedTutors})</option>
                <option value={VERIFICATION.REJECTED}>Rejected</option>
              </select>
            </div>
          </div>

          <div className="admin-table-container">
            <table className="admin-table bordered-grid-table">
              <thead>
                <tr>
                  <th style={{ width: '60px' }}>SL</th>
                  <th>Tutor Name & Subject</th>
                  <th>Location & Mode</th>
                  <th>Pricing</th>
                  <th>Connections (2 Free)</th>
                  <th>Verification</th>
                  <th style={{ textAlign: 'center' }}>Admin Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredTutors.length === 0 && (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>No tutors found.</td></tr>
                )}
                {filteredTutors.map((t, idx) => {
                  const summary = connectionSummary(bookingsByTutor[t.id]);
                  return (
                    <tr key={t.id}>
                      <td>{idx + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <Avatar src={t.photo} name={t.name} size={36} className="admin-avatar" />
                          <div>
                            <strong style={{ color: '#0F172A' }}>{t.name}</strong>
                            <div style={{ fontSize: '0.78rem', color: '#64748B' }}>{t.title}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>{t.location}</div>
                        <span className="slot-badge">{t.teachingMode}</span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>₹{t.hourlyPrice}/hr</div>
                        <div style={{ fontSize: '0.78rem', color: '#10B981' }}>₹{t.monthlyPrice}/mo</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{summary.finalized} Enrolled</div>
                        <div style={{ fontSize: '0.75rem', color: summary.freeRemaining > 0 ? '#10B981' : '#EF4444' }}>
                          {summary.freeUsed}/2 free used{summary.paidCount ? ` · ${summary.paidCount} paid` : ''}
                        </div>
                      </td>
                      <td>
                        <span className={`status-pill ${t.verificationStatus === VERIFICATION.VERIFIED ? 'Confirmed' : 'Pending'}`}>
                          {t.verificationStatus}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons" style={{ justifyContent: 'center' }}>
                          {t.verificationStatus !== VERIFICATION.VERIFIED ? (
                            <button onClick={() => handleVerifyTutor(t, VERIFICATION.VERIFIED)} className="table-btn-pill view">
                              <FaCheck /> Verify
                            </button>
                          ) : (
                            <button onClick={() => handleVerifyTutor(t, VERIFICATION.PENDING)} className="table-btn-pill delete">
                              Revoke
                            </button>
                          )}
                          {t.verificationStatus === VERIFICATION.PENDING && (
                            <button onClick={() => handleVerifyTutor(t, VERIFICATION.REJECTED)} className="table-btn-pill delete">
                              <FaBan /> Reject
                            </button>
                          )}
                          <button onClick={() => setSelectedTutor(t)} className="table-btn-pill view">
                            <FaEye /> Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selectedTutor && (
        <div className="admin-modal-overlay" onClick={() => setSelectedTutor(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h2>Tutor Record - {selectedTutor.name}</h2>
              <button className="admin-modal-close" onClick={() => setSelectedTutor(null)}>
                <FaXmark />
              </button>
            </div>
            <div className="admin-modal-body">
              <div className="details-grid">
                <div className="detail-item"><label>Title</label><p>{selectedTutor.title}</p></div>
                <div className="detail-item"><label>Location</label><p>{selectedTutor.location}</p></div>
                <div className="detail-item"><label>Rating</label><p>★ {tutorRating(selectedTutor).label} ({selectedTutor.reviewCount || 0} Reviews)</p></div>
                <div className="detail-item"><label>Experience</label><p>{selectedTutor.experience || 0} years</p></div>
                <div className="detail-item"><label>Qualifications</label><p>{(selectedTutor.qualifications || []).join(', ') || '—'}</p></div>
                <div className="detail-item"><label>Subjects</label><p>{(selectedTutor.subjects || []).join(', ')}</p></div>
                <div className="detail-item"><label>Classes</label><p>{(selectedTutor.classes || []).join(', ')}</p></div>
                <div className="detail-item"><label>Registered</label><p>{formatDate(selectedTutor.createdAt) || '—'}</p></div>
                <div className="detail-item" style={{ gridColumn: '1 / -1' }}><label>Bio</label><p>{selectedTutor.bio}</p></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

const ROLE_LABEL = {
  pending: 'Setup not finished',
  parent: 'Parent',
  student: 'Student',
  org: 'School / Org',
  tutor: 'Tutor',
  admin: 'Admin',
};

const VERIFY_STYLE = {
  [VERIFICATION.PENDING]: { label: 'Pending verification', className: 'pending' },
  [VERIFICATION.VERIFIED]: { label: 'Verified', className: 'verified' },
  [VERIFICATION.REJECTED]: { label: 'Rejected', className: 'rejected' },
};

// Verification state for tutors; nothing to show for other roles.
function UserStatus({ user, tutor }) {
  if (user.role !== 'tutor') return <span className="admin-cell-sub">—</span>;
  if (!tutor) return <span className="admin-verify-pill none">No tutor profile</span>;
  const v = VERIFY_STYLE[tutor.verificationStatus] || { label: tutor.verificationStatus || 'Unknown', className: 'none' };
  return <span className={`admin-verify-pill ${v.className}`}>{v.label}</span>;
}

function UsersTable({ users, tutorsById, onReviewTutor }) {
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [userToDelete, setUserToDelete] = useState(null);

  const counts = useMemo(() => {
    const c = { All: users.length };
    users.forEach((u) => { c[u.role] = (c[u.role] || 0) + 1; });
    return c;
  }, [users]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return users.filter((u) => {
      const matchesRole = roleFilter === 'All' || u.role === roleFilter;
      const hay = `${u.name || ''} ${u.email || ''} ${u.phone || ''}`.toLowerCase();
      return matchesRole && hay.includes(q);
    });
  }, [users, search, roleFilter]);

  return (
    <>
      <div className="admin-controls-card">
        <div className="admin-search-box">
          <FaMagnifyingGlass className="admin-search-icon" />
          <input
            type="text"
            placeholder="Search name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="admin-filter-group">
          <label style={{ fontSize: '0.85rem', color: '#64748B', fontWeight: '600' }}>Role:</label>
          <select className="admin-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="All">All users ({counts.All || 0})</option>
            {Object.keys(ROLE_LABEL).map((r) => (
              <option key={r} value={r}>{ROLE_LABEL[r]} ({counts[r] || 0})</option>
            ))}
          </select>
        </div>
      </div>

      <div className="admin-table-container">
        <table className="admin-table bordered-grid-table users-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Verification</th>
              <th>Joined</th>
              <th>Last login</th>
              <th className="align-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="admin-empty-row">No users found.</td></tr>
            )}
            {filtered.map((u) => {
              const isMe = u.id === currentUser?.uid;
              const tutor = tutorsById[u.id];
              const needsReview = u.role === 'tutor' && tutor && tutor.verificationStatus !== VERIFICATION.VERIFIED;
              return (
                <tr key={u.id}>
                  <td>
                    <div className="admin-user-cell">
                      <Avatar src={u.photoURL} name={u.name || u.email || '?'} size={40} className="admin-avatar" />
                      <div className="admin-user-text">
                        <div className="admin-user-name">
                          {u.name || 'No name'}
                          {isMe && <span className="admin-you-tag">You</span>}
                        </div>
                        {u.email && <a className="admin-user-email" href={`mailto:${u.email}`}>{u.email}</a>}
                      </div>
                    </div>
                  </td>
                  <td>
                    {u.phone
                      ? <a className="admin-cell-main" href={`tel:${u.phone}`}>{u.phone}</a>
                      : <span className="admin-cell-sub">—</span>}
                  </td>
                  <td>
                    <span className={`admin-role-pill ${u.role || 'unknown'}`}>
                      {ROLE_LABEL[u.role] || u.role || 'Unknown'}
                    </span>
                  </td>
                  <td>
                    <UserStatus user={u} tutor={tutor} />
                  </td>
                  <td>
                    <div className="admin-cell-main">{formatDate(u.createdAt, true) || '—'}</div>
                    {u.signInMethod && <div className="admin-cell-sub">via {u.signInMethod}</div>}
                  </td>
                  <td>
                    <div className="admin-cell-main">{formatDate(u.lastLoginAt, true) || 'Never'}</div>
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      {needsReview && (
                        <button type="button" className="admin-review-btn" onClick={() => onReviewTutor(tutor)}>
                          Review
                        </button>
                      )}
                      {!isMe && (
                        <button
                          type="button"
                          className="admin-icon-btn danger"
                          onClick={() => setUserToDelete(u)}
                          title="Delete user"
                          aria-label={`Delete ${u.name || u.email || 'user'}`}
                        >
                          <FaTrashCan />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {userToDelete && (
        <ConfirmDeleteUser user={userToDelete} onClose={() => setUserToDelete(null)} />
      )}
    </>
  );
}

function ConfirmDeleteUser({ user, onClose }) {
  const [busy, setBusy] = useState(false);
  const cancelRef = useRef(null);
  const label = user.name || user.email || 'this user';

  // Start on "Cancel" so Enter never deletes by accident; Escape closes.
  useEffect(() => { cancelRef.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const handleDelete = async () => {
    setBusy(true);
    try {
      await deleteUserAccount(user.id);
      toast.success('User deleted', { description: `${label} has been removed.` });
      onClose();
    } catch (err) {
      toast.error('Could not delete user', { description: err.message });
      setBusy(false);
    }
  };

  return (
    <div className="admin-modal-overlay" onClick={() => !busy && onClose()}>
      <div
        className="admin-modal admin-confirm-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        aria-describedby="confirm-delete-desc"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="admin-confirm-icon"><FaTriangleExclamation /></div>
        <h2 id="confirm-delete-title">Delete this user?</h2>
        <div id="confirm-delete-desc">
          <p className="admin-confirm-text">
            You are about to delete <strong>{label}</strong>
            {user.name && user.email ? <> ({user.email})</> : null}
            {user.role ? <>, {ROLE_LABEL[user.role] || user.role}</> : null}.
            {user.role === 'tutor' && ' Their tutor profile will also be removed from search.'}
            {' '}This cannot be undone.
          </p>
          <p className="admin-confirm-note">
            Their demo bookings, reviews and requirements are kept. Their login is not removed:
            if they sign in again they will have to set up their account from the start. To block
            them completely, also delete them in Firebase Console → Authentication.
          </p>
        </div>
        <div className="admin-confirm-actions">
          <button ref={cancelRef} type="button" className="admin-btn-secondary" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="admin-btn-danger" onClick={handleDelete} disabled={busy}>
            <FaTrashCan /> {busy ? 'Deleting...' : 'Yes, delete user'}
          </button>
        </div>
      </div>
    </div>
  );
}

function BookingsTable({ bookings }) {
  return (
    <div className="admin-table-container">
      <table className="admin-table bordered-grid-table">
        <thead>
          <tr>
            <th>Created</th>
            <th>Tutor</th>
            <th>Parent / Student</th>
            <th>Phone</th>
            <th>Subject & Grade</th>
            <th>Slot & Mode</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {bookings.length === 0 && (
            <tr><td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>No bookings yet.</td></tr>
          )}
          {bookings.map((b) => (
            <tr key={b.id}>
              <td>{formatDate(b.createdAt, true)}</td>
              <td><strong>{b.tutorName}</strong></td>
              <td>
                <div>{b.parentName || '—'}</div>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>{b.studentName}</div>
              </td>
              <td>{b.phone}</td>
              <td>
                <div>{b.subject}</div>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>{b.grade}</div>
              </td>
              <td>
                <div>{b.timeSlot}</div>
                <span className="slot-badge">{b.mode}</span>
              </td>
              <td>
                <span className={`status-pill ${b.status === BOOKING_STATUS.FINALIZED || b.status === BOOKING_STATUS.CONFIRMED ? 'Confirmed' : 'Pending'}`}>
                  {b.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RequirementsTable({ requirements }) {
  const setStatus = async (r, status) => {
    try {
      await updateRequirementStatus(r.id, status);
    } catch (err) {
      toast.error('Could not update requirement', { description: err.message });
    }
  };

  return (
    <div className="admin-table-container">
      <table className="admin-table bordered-grid-table">
        <thead>
          <tr>
            <th>Posted</th>
            <th><FaClipboardList /> Name & Role</th>
            <th>Need</th>
            <th>Mode & Area</th>
            <th>Start</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {requirements.length === 0 && (
            <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>No tuition requirements yet.</td></tr>
          )}
          {requirements.map((r) => (
            <tr key={r.id}>
              <td>{formatDate(r.createdAt, true)}</td>
              <td>
                <div><strong>{r.parentName || '—'}</strong></div>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                  <span style={{ textTransform: 'capitalize' }}>{r.role}</span>
                  {r.parentEmail && <> · <a href={`mailto:${r.parentEmail}`}>{r.parentEmail}</a></>}
                  {r.parentPhone && <> · <a href={`tel:${r.parentPhone}`}>{r.parentPhone}</a></>}
                </div>
              </td>
              <td>
                <div><strong>{r.subject || r.level}</strong></div>
                {r.subject && <div style={{ fontSize: '0.78rem', color: '#64748B' }}>{r.level}</div>}
                {r.budget && <div style={{ fontSize: '0.78rem', color: '#10B981' }}>Budget: {r.budget}</div>}
                {r.notes && <div style={{ fontSize: '0.78rem', color: '#64748B', maxWidth: 260 }} title={r.notes}>“{r.notes.length > 80 ? `${r.notes.slice(0, 80)}…` : r.notes}”</div>}
              </td>
              <td>
                <div>{r.learningMode}</div>
                {r.location && <div style={{ fontSize: '0.78rem', color: '#64748B' }}>{r.location}</div>}
              </td>
              <td>{r.startDate}</td>
              <td>
                <select className="admin-select" value={r.status} onChange={(e) => setStatus(r, e.target.value)}>
                  <option value="Open">Open</option>
                  <option value="Matched">Matched</option>
                  <option value="Closed">Closed</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
