import { useState } from 'react'
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom'
import { FaCircleCheck } from 'react-icons/fa6'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { useTutor } from '../lib/hooks'
import { createBooking, tutorRating, LEARNER_ROLES, VERIFICATION } from '../lib/db'
import Avatar from '../components/Avatar'
import { LoadingState, MessageState, SignInRequired } from '../components/PageState'
import { useSeo } from '../lib/seo'

export default function DemoBookingPage() {
  useSeo({ title: 'Book a Free Demo Class', noindex: true });
  const { tutorId } = useParams();
  const { user, profile, role, loading: authLoading } = useAuth();
  const { tutor, loading } = useTutor(tutorId);

  if (authLoading || loading) return <LoadingState />;
  if (!tutor || tutor.verificationStatus !== VERIFICATION.VERIFIED) {
    return <MessageState title="Tutor not available" text="This tutor cannot take bookings right now." actionTo="/tutors" actionLabel="Browse verified tutors" />;
  }
  if (!user) {
    return <SignInRequired next={`/book-demo/${tutorId}`} text={`Create a free account to book a demo with ${tutor.name}. It takes a few seconds with Google.`} />;
  }
  if (!profile) {
    return <MessageState title="Finish setting up your account" text="Tell us whether you are a parent or student first." actionTo={`/get-started?next=${encodeURIComponent(`/book-demo/${tutorId}`)}`} actionLabel="Continue" />;
  }
  if (!LEARNER_ROLES.includes(role)) {
    return <MessageState title="Bookings are for parents and students" text="Tutor and admin accounts cannot book demo classes." actionTo="/tutors" actionLabel="Back to tutors" />;
  }
  return <BookingForm tutor={tutor} user={user} profile={profile} />;
}

function BookingForm({ tutor, user, profile }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const slots = tutor.availableSlots || [];
  const preselectedSlot = searchParams.get('slot') || slots[0] || '';

  // Form State (prefilled from the account)
  const [studentName, setStudentName] = useState(profile.role === 'student' ? (profile.name || '') : '');
  const [parentName, setParentName] = useState(profile.role === 'student' ? '' : (profile.name || ''));
  const [phone, setPhone] = useState(profile.phone || '');
  const [email, setEmail] = useState(user.email || '');
  const [grade, setGrade] = useState('Class 9');
  const [subject, setSubject] = useState((tutor.subjects || [])[0] || '');
  const [mode, setMode] = useState(tutor.teachingMode === 'Both' ? 'Online' : tutor.teachingMode);
  const [selectedSlot, setSelectedSlot] = useState(preselectedSlot);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Submitted Booking State
  const [submittedBooking, setSubmittedBooking] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSlot) {
      toast.error('Please choose a demo time slot');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').slice(-10))) {
      toast.error('Please enter a valid 10-digit mobile number');
      return;
    }

    const booking = {
      tutorId: tutor.id,
      tutorName: tutor.name,
      parentUid: user.uid,
      parentName: parentName.trim(),
      studentName: studentName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      subject,
      grade,
      mode,
      timeSlot: selectedSlot,
      notes: notes.trim(),
    };

    setSubmitting(true);
    try {
      const id = await createBooking(booking);
      setSubmittedBooking({ ...booking, id, status: 'Demo Requested' });
    } catch (err) {
      console.error('Booking failed:', err);
      toast.error('Could not send your booking request', { description: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const statusSteps = [
    { title: 'Demo Requested', desc: 'Request submitted by parent/student' },
    { title: 'Demo Confirmed', desc: 'Tutor accepts requested slot' },
    { title: 'Demo Completed', desc: 'Demo class conducted' },
    { title: 'Deal Finalized', desc: 'Student enrolled for ongoing classes' }
  ];

  return (
    <div className="fmt-booking-page">
      <div className="fmt-container-inner">
        {!submittedBooking ? (
          <div className="booking-form-wrapper">
            <div className="booking-header">
              <span className="kicker-tag">Free {tutor.demoDuration || '45 min'} Trial</span>
              <h1>Book a Demo Class with {tutor.name}</h1>
              <p>Try before committing. Discuss goals, check teaching methodology, and decide with 100% confidence.</p>
            </div>

            <div className="booking-content-grid">
              <form onSubmit={handleSubmit} className="booking-main-form">
                <h3 className="form-section-title">Student & Parent Information</h3>
                
                <div className="form-row-2">
                  <div className="form-group">
                    <label>Student Name *</label>
                    <input 
                      type="text" 
                      required 
                      placeholder="e.g. Aarav Baruah"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Parent / Guardian Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Rupali Baruah"
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label>Phone / WhatsApp Number *</label>
                    <input 
                      type="tel" 
                      required 
                      placeholder="e.g. 9864012345"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input 
                      type="email" 
                      placeholder="e.g. aarav@gmail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <h3 className="form-section-title" style={{ marginTop: '1.25rem' }}>Academic & Slot Details</h3>

                <div className="form-row-3">
                  <div className="form-group">
                    <label>Class / Grade</label>
                    <select value={grade} onChange={(e) => setGrade(e.target.value)}>
                      <option value="Class 6-8">Class 6 - 8</option>
                      <option value="Class 9">Class 9</option>
                      <option value="Class 10">Class 10 (Board)</option>
                      <option value="Class 11">Class 11</option>
                      <option value="Class 12">Class 12 (Board)</option>
                      <option value="JEE/NEET">JEE / NEET Prep</option>
                      <option value="Coding">Coding / Beginners</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Focus Subject</label>
                    <select value={subject} onChange={(e) => setSubject(e.target.value)}>
                      {(tutor.subjects || []).map((sub, i) => (
                        <option key={i} value={sub}>{sub}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Class Mode</label>
                    <select value={mode} onChange={(e) => setMode(e.target.value)}>
                      <option value="Online">Online Class (Video)</option>
                      <option value="Offline">Offline / In-Person</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Select Preferred Demo Time Slot *</label>
                  <div className="slot-select-pills">
                    {slots.map((slot, i) => (
                      <button
                        key={i}
                        type="button"
                        className={`slot-pill ${selectedSlot === slot ? 'active' : ''}`}
                        onClick={() => setSelectedSlot(slot)}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label>Learning Concerns / Topics to Cover</label>
                  <textarea 
                    rows="3"
                    placeholder="e.g. Needs help with Quadratic Equations and Exam Strategy..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn-primary btn-lg btn-full mt-2" disabled={submitting}>
                  <FaCircleCheck style={{ marginRight: '6px' }} /> {submitting ? 'Sending request...' : 'Confirm Demo Class Request'}
                </button>
              </form>

              {/* TUTOR SUMMARY SIDEBAR */}
              <div className="tutor-mini-card-sidebar">
                <Avatar src={tutor.photo} name={tutor.name} className="tutor-sidebar-avatar" />
                <h3 className="tutor-sidebar-name">{tutor.name}</h3>
                <p className="tutor-sidebar-title">{tutor.title}</p>
                
                <div className="tutor-sidebar-meta">
                  <span className="sidebar-meta-item verified">Verified Tutor</span>
                  <span className="sidebar-meta-dot">•</span>
                  <span className="sidebar-meta-item rating">★ {tutorRating(tutor).label}</span>
                </div>

                <div className="tutor-sidebar-rate-line">
                  <span className="rate-val">₹{tutor.hourlyPrice}<small style={{ fontSize: '0.85rem', color: '#64748B', fontWeight: '500' }}>/hr</small></span>
                  <span className="rate-free-badge">Free Demo Class</span>
                </div>

                <p className="tutor-sidebar-note">
                  No payment required. Free {tutor.demoDuration || '45-minute'} demo with zero obligation to continue.
                  Your phone number is shared only with {tutor.name}, and only once they accept your request.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* SUCCESS CONFIRMATION & LIVE STATUS TRACKER */
          <div className="booking-success-wrapper">
            <div className="success-banner">
              <FaCircleCheck size={56} color="#10B981" />
              <h2>Demo Class Requested Successfully!</h2>
              <p className="booking-id-text">Booking Reference ID: <strong>{submittedBooking.id.slice(0, 8).toUpperCase()}</strong></p>
            </div>

            <div className="status-tracker-card">
              <h3>Live Booking Status Lifecycle</h3>
              <div className="status-stepper">
                {statusSteps.map((step, idx) => {
                  const isCurrent = step.title === submittedBooking.status;
                  const isPassed = idx === 0;
                  return (
                    <div key={idx} className={`stepper-item ${isPassed ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}>
                      <div className="step-circle">{idx + 1}</div>
                      <div className="step-content">
                        <h4>{step.title}</h4>
                        <p>{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="booking-details-summary">
              <h3>Booking Details Summary</h3>
              <div className="summary-grid">
                <div><strong>Tutor:</strong> {submittedBooking.tutorName}</div>
                <div><strong>Student:</strong> {submittedBooking.studentName}</div>
                <div><strong>Subject:</strong> {submittedBooking.subject} ({submittedBooking.grade})</div>
                <div><strong>Slot:</strong> {submittedBooking.timeSlot}</div>
                <div><strong>Mode:</strong> {submittedBooking.mode}</div>
                <div><strong>Phone:</strong> {submittedBooking.phone}</div>
              </div>
            </div>

            <div className="success-actions">
              <button onClick={() => navigate(`/chat?tutorId=${tutor.id}`)} className="btn-primary">
                Chat with {tutor.name} Now
              </button>
              <Link to="/my-bookings" className="btn-secondary">
                Track in My Bookings
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
