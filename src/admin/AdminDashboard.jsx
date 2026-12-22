import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaCalendarCheck, FaFileCsv, FaMagnifyingGlass, FaEye, FaXmark, FaCheck,
  FaCoins, FaShieldHalved, FaGraduationCap, FaClipboardList, FaBan,
  FaTrashCan, FaTriangleExclamation, FaPlus,
} from 'react-icons/fa6';
import { toast } from 'sonner';
import AdminLayout from './AdminLayout';
import { useAuth } from '../context/AuthContext';
import {
  subscribeAllTutors, subscribeAllBookings, subscribeAllRequirements, subscribeAllUsers, setTutorVerification,
  deleteUserAccount, deleteBookingAdmin, deleteRequirementAdmin, subscribeAllWallets, subscribeAllBookingContacts, subscribeAllTopups, adjustCredits,
  updateRequirementStatus, tutorRating, formatDate, enrolledCount,
  BOOKING_STATUS, VERIFICATION, FREE_UNLOCKS, UNLOCK_PRICE,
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
  const [wallets, setWallets] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [topups, setTopups] = useState([]);
  const [creditsFor, setCreditsFor] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('All');
  const [selectedTutor, setSelectedTutor] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);

  // Keep the skeleton up until every list has answered once (with data or an error).
  const [loaded, setLoaded] = useState({});
  const ready = ['users', 'tutors', 'bookings', 'requirements', 'wallets', 'contacts', 'topups'].every((k) => loaded[k]);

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
      subscribeAllWallets(...track('wallets', setWallets)),
      subscribeAllBookingContacts(...track('contacts', setContacts)),
      subscribeAllTopups(...track('topups', setTopups)),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const tutorsById = useMemo(() => Object.fromEntries(tutors.map((t) => [t.id, t])), [tutors]);
  const usersById = useMemo(() => Object.fromEntries(users.map((u) => [u.id, u])), [users]);
  const walletsById = useMemo(() => Object.fromEntries(wallets.map((w) => [w.id, w])), [wallets]);
  const contactsById = useMemo(() => Object.fromEntries(contacts.map((c) => [c.id, c])), [contacts]);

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
    return {
      totalTutors: tutors.length,
      verifiedTutors: tutors.filter((t) => t.verificationStatus === VERIFICATION.VERIFIED).length,
      pendingTutors: tutors.filter((t) => t.verificationStatus === VERIFICATION.PENDING).length,
      totalBookings: bookings.length,
      finalized: bookings.filter((b) => b.status === BOOKING_STATUS.FINALIZED).length,
      openRequirements: requirements.filter((r) => r.status === 'Open').length,
      paidUnlocks: bookings.filter((b) => b.unlockType === 'credit').length,
      creditSales: topups.reduce((sum, t) => sum + (t.credits > 0 ? Number(t.amountPaid) || 0 : 0), 0),
    };
  }, [tutors, bookings, requirements, topups]);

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
        ['Booking ID', 'Created', 'Tutor', 'Parent', 'Student', 'Phone', 'Subject', 'Grade', 'Mode', 'Slot', 'Status', 'Tutor accepted'],
        bookings.map((b) => [b.id, formatDate(b.createdAt, true), b.tutorName, b.parentName, b.studentName, contactsById[b.id]?.phone || b.phone, b.subject, b.grade, b.mode, b.timeSlot, b.status, b.unlocked ? `Accepted (${b.unlockType})` : 'Not accepted']));
    } else if (activeTab === 'requirements') {
      downloadCsv(`FindMyTutor_Requirements_${date}.csv`,
        ['ID', 'Posted', 'Name', 'Email', 'Phone', 'Role', 'Level', 'Subject', 'Mode', 'Area', 'Start', 'Budget', 'Notes', 'Status'],
        requirements.map((r) => [r.id, formatDate(r.createdAt, true), r.parentName, r.parentEmail, r.parentPhone, r.role, r.level, r.subject, r.learningMode, r.location, r.startDate, r.budget, r.notes, r.status]));
    } else {
      downloadCsv(`FindMyTutor_Tutors_${date}.csv`,
        ['Tutor ID', 'Name', 'Title', 'Location', 'Rating', 'Reviews', 'Hourly Price', 'Verification', 'Requests accepted', 'Free used', 'Credits left', 'Students enrolled'],
        tutors.map((t) => {
          const w = walletsById[t.id] || {};
          return [t.id, t.name, t.title, t.location, tutorRating(t).label, t.reviewCount || 0, t.hourlyPrice, t.verificationStatus, w.unlocks || 0, w.freeUsed || 0, w.credits || 0, enrolledCount(bookingsByTutor[t.id])];
        }));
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
            <p className="stat-label">Credit sales ({metrics.paidUnlocks} paid requests)</p>
            <h3 className="stat-value">₹{metrics.creditSales}</h3>
          </div>
        </div>
      </div>

      {activeTab === 'users' && <UsersTable users={users} tutorsById={tutorsById} onReviewTutor={reviewTutor} />}
      {activeTab === 'bookings' && <BookingsTable bookings={bookings} contactsById={contactsById} />}
      {activeTab === 'requirements' && <RequirementsTable requirements={requirements} />}
      {activeTab === 'settings' && (
        <div className="admin-table-container" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginTop: 0 }}>Platform Rules</h3>
          <ul style={{ lineHeight: 1.8, color: '#334155' }}>
            <li>New tutors start as <strong>Pending</strong> and are hidden from search until verified here.</li>
            <li>A tutor sees a parent&apos;s phone number only after accepting the demo request. Each tutor&apos;s first {FREE_UNLOCKS} accepted requests are free; after that each one uses 1 credit (₹{UNLOCK_PRICE}). Declining is free.</li>
            <li>Tutors buy credits by messaging you on WhatsApp and paying by UPI. Add their credits in <strong>Tutors &amp; Verification → + Credits</strong>. Use a negative number to correct a mistake, and add a credit back (note: &quot;Refund&quot;) if a request was fake.</li>
            <li>Phone numbers, emails and WhatsApp links typed into chat messages or booking notes are hidden automatically.</li>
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
                  <th>Requests & Credits</th>
                  <th>Verification</th>
                  <th style={{ textAlign: 'center' }}>Admin Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredTutors.length === 0 && (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>No tutors found.</td></tr>
                )}
                {filteredTutors.map((t, idx) => {
                  const w = walletsById[t.id] || {};
                  const freeLeft = Math.max(0, FREE_UNLOCKS - (w.freeUsed || 0));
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
                        <div className="admin-credit-cell">
                          <div>
                            <div style={{ fontWeight: 600 }}>{w.credits || 0} credit{(w.credits || 0) === 1 ? '' : 's'}</div>
                            <div style={{ fontSize: '0.75rem', color: freeLeft > 0 ? '#10B981' : '#64748B' }}>
                              {w.unlocks || 0} accepted · {freeLeft} free left
                            </div>
                          </div>
                          <button type="button" className="table-btn-pill view" onClick={() => setCreditsFor(t)} title="Add or remove credits">
                            <FaPlus size={10} /> Credits
                          </button>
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
                          <button
                            type="button"
                            className="admin-icon-btn danger"
                            onClick={() => setUserToDelete(usersById[t.id] || { id: t.id, name: t.name, role: 'tutor' })}
                            title="Delete tutor"
                            aria-label={`Delete ${t.name || 'tutor'}`}
                          >
                            <FaTrashCan />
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
                <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                  <label>Credit history</label>
                  {topups.filter((x) => x.tutorId === selectedTutor.id).length === 0 ? (
                    <p>No credits added yet.</p>
                  ) : (
                    <ul className="admin-credit-history">
                      {topups.filter((x) => x.tutorId === selectedTutor.id).map((x) => (
                        <li key={x.id}>
                          <span className={x.credits > 0 ? 'plus' : 'minus'}>{x.credits > 0 ? `+${x.credits}` : x.credits} credits</span>
                          {x.amountPaid ? ` · ₹${x.amountPaid}` : ''}
                          {x.note ? ` · ${x.note}` : ''}
                          <span className="when"> · {formatDate(x.createdAt, true)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {creditsFor && (
        <CreditsDialog tutor={creditsFor} wallet={walletsById[creditsFor.id]} onClose={() => setCreditsFor(null)} />
      )}

      {userToDelete && (
        <ConfirmDeleteUser user={userToDelete} onClose={() => setUserToDelete(null)} />
      )}
    </AdminLayout>
  );
}

// Admin adds credits after a tutor pays (or removes them to correct a mistake).
function CreditsDialog({ tutor, wallet, onClose }) {
  const { user } = useAuth();
  const [credits, setCredits] = useState(5);
  const [amount, setAmount] = useState(5 * UNLOCK_PRICE);
  const [amountTouched, setAmountTouched] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const current = wallet?.credits || 0;
  const change = Math.trunc(Number(credits)) || 0;

  const setCreditCount = (value) => {
    setCredits(value);
    if (!amountTouched) setAmount(Math.max(0, (Math.trunc(Number(value)) || 0) * UNLOCK_PRICE));
  };

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adjustCredits({ tutorId: tutor.id, credits: change, amountPaid: change > 0 ? amount : 0, note, adminUid: user.uid });
      toast.success(change > 0 ? `${change} credit${change === 1 ? '' : 's'} added` : `${-change} credit${change === -1 ? '' : 's'} removed`, {
        description: `${tutor.name} now has ${current + change} credit${current + change === 1 ? '' : 's'}.`,
      });
      onClose();
    } catch (err) {
      toast.error('Could not update credits', { description: err.message });
      setBusy(false);
    }
  };

  return (
    <div className="admin-modal-overlay" onClick={() => !busy && onClose()}>
      <form className="admin-modal admin-credits-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit} role="dialog" aria-modal="true" aria-labelledby="credits-title">
        <div className="admin-modal-header">
          <h2 id="credits-title">Credits for {tutor.name}</h2>
          <button type="button" className="admin-modal-close" onClick={onClose} aria-label="Close"><FaXmark /></button>
        </div>
        <div className="admin-modal-body">
          <p className="admin-credits-current">
            Current balance: <strong>{current} credit{current === 1 ? '' : 's'}</strong>
            {' '}· {Math.max(0, FREE_UNLOCKS - (wallet?.freeUsed || 0))} free request{FREE_UNLOCKS - (wallet?.freeUsed || 0) === 1 ? '' : 's'} left
          </p>

          <label className="admin-form-label" htmlFor="credits-count">Credits to add</label>
          <div className="admin-credits-quick">
            {[1, 5, 10, 20].map((n) => (
              <button type="button" key={n} className={`table-btn-pill ${change === n ? 'view active' : ''}`} onClick={() => setCreditCount(n)}>+{n}</button>
            ))}
          </div>
          <input id="credits-count" type="number" className="admin-form-input plain" value={credits} onChange={(e) => setCreditCount(e.target.value)} step="1" />
          <p className="admin-credits-hint">Use a negative number (e.g. -1) to remove credits added by mistake.</p>

          {change > 0 && (
            <>
              <label className="admin-form-label" htmlFor="credits-amount">Amount received (₹)</label>
              <input id="credits-amount" type="number" min="0" className="admin-form-input plain" value={amount} onChange={(e) => { setAmountTouched(true); setAmount(e.target.value); }} />
              <p className="admin-credits-hint">Enter 0 for free or refunded credits.</p>
            </>
          )}

          <label className="admin-form-label" htmlFor="credits-note">Note (optional)</label>
          <input id="credits-note" type="text" className="admin-form-input plain" maxLength={140} placeholder="e.g. UPI ref 4821, or Refund: fake request" value={note} onChange={(e) => setNote(e.target.value)} />

          <div className="admin-confirm-actions" style={{ marginTop: '1.25rem' }}>
            <button type="button" className="admin-btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
            <button type="submit" className="admin-btn-primary-solid" disabled={busy || !change || current + change < 0}>
              {busy ? 'Saving…' : change >= 0 ? `Add ${change || ''} credit${change === 1 ? '' : 's'}` : `Remove ${-change} credit${change === -1 ? '' : 's'}`}
            </button>
          </div>
        </div>
      </form>
    </div>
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
            {' '}This permanently removes their account
            {user.role === 'tutor' ? ', tutor profile,' : ''} demo bookings, reviews, and requirements.
          </p>
          <p className="admin-confirm-note">
            Note: deleting their sign-in email from Firebase Authentication requires a server Admin SDK endpoint or Firebase Console → Authentication.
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

function BookingsTable({ bookings, contactsById }) {
  const handleDeleteBooking = async (b) => {
    if (!window.confirm(`Delete booking for ${b.studentName || b.parentName || 'this student'} with ${b.tutorName}? This cannot be undone.`)) return;
    try {
      await deleteBookingAdmin(b);
      toast.success('Booking deleted');
    } catch (err) {
      toast.error('Could not delete booking', { description: err.message });
    }
  };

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
            <th>Tutor accepted</th>
            <th className="align-right">Action</th>
          </tr>
        </thead>
        <tbody>
          {bookings.length === 0 && (
            <tr><td colSpan={9} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>No bookings yet.</td></tr>
          )}
          {bookings.map((b) => (
            <tr key={b.id}>
              <td>{formatDate(b.createdAt, true)}</td>
              <td><strong>{b.tutorName}</strong></td>
              <td>
                <div>{b.parentName || '—'}</div>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>{b.studentName}</div>
              </td>
              <td>{contactsById[b.id]?.phone || b.phone || '—'}</td>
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
              <td>
                {b.unlocked
                  ? <span className="admin-verify-pill verified">{b.unlockType === 'credit' ? 'Yes · 1 credit' : 'Yes · free'}</span>
                  : <span className="admin-verify-pill none">Not yet</span>}
              </td>
              <td>
                <div className="admin-row-actions">
                  <button
                    type="button"
                    className="admin-icon-btn danger"
                    onClick={() => handleDeleteBooking(b)}
                    title="Delete booking"
                    aria-label="Delete booking"
                  >
                    <FaTrashCan />
                  </button>
                </div>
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

  const handleDeleteReq = async (r) => {
    if (!window.confirm(`Delete requirement from ${r.parentName || 'this user'}? This cannot be undone.`)) return;
    try {
      await deleteRequirementAdmin(r.id);
      toast.success('Requirement deleted');
    } catch (err) {
      toast.error('Could not delete requirement', { description: err.message });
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
            <th className="align-right">Action</th>
          </tr>
        </thead>
        <tbody>
          {requirements.length === 0 && (
            <tr><td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>No tuition requirements yet.</td></tr>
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
              <td>
                <div className="admin-row-actions">
                  <button
                    type="button"
                    className="admin-icon-btn danger"
                    onClick={() => handleDeleteReq(r)}
                    title="Delete requirement"
                    aria-label="Delete requirement"
                  >
                    <FaTrashCan />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
