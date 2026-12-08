import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FaClipboardList } from 'react-icons/fa6'
import { toast } from 'sonner'
import { useAuth, homeForRole } from '../context/AuthContext'
import { createRequirement, LEARNER_ROLES } from '../lib/db'
import { LoadingState, MessageState, SignInRequired } from '../components/PageState'
import './TutorDashboard.css'
import { useSeo } from '../lib/seo'

const LEVELS = [
  'Primary & Middle School (Class 1 - 8)',
  'Secondary (Class 9 - 10)',
  'Higher Secondary (Class 11 - 12)',
  'Competitive Exams (NEET / JEE / Olympiads)',
  'Language & Communication Skills',
  'Extra Curricular (Coding, Vedic Math, Music, Arts)',
  'College / Other',
];

// A parent or student asks the team to help find a tutor. Who they are comes from their account.
export default function PostRequirementPage() {
  useSeo({ title: 'Post a Tuition Requirement', noindex: true });
  const { user, profile, role, loading } = useAuth();
  if (loading) return <LoadingState />;
  if (!user) return <SignInRequired next="/post-requirement" text="Log in so we can contact you about tutors that match." />;
  if (!profile) {
    return <MessageState title="One quick step first" text="Tell us whether you are a parent or student." actionTo="/get-started?next=%2Fpost-requirement" actionLabel="Continue" />;
  }
  if (!LEARNER_ROLES.includes(role)) {
    return <MessageState title="For parents and students" text="Tutor and admin accounts cannot post tuition requirements." actionTo={homeForRole(role)} actionLabel="Go to my dashboard" />;
  }
  return <RequirementForm user={user} profile={profile} />;
}

function RequirementForm({ user, profile }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    level: LEVELS[1],
    subject: '',
    learningMode: 'Online 1-on-1',
    location: '',
    startDate: 'Immediately / This Week',
    budget: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createRequirement({
        parentUid: user.uid,
        parentName: profile.name || user.displayName || '',
        parentEmail: user.email || '',
        parentPhone: profile.phone || '',
        role: profile.role,
        level: form.level,
        subject: form.subject.trim(),
        learningMode: form.learningMode,
        location: form.location.trim(),
        startDate: form.startDate,
        budget: form.budget.trim(),
        notes: form.notes.trim(),
      });
      toast.success('Requirement posted', { description: 'Our team will get in touch with matching tutors.' });
      navigate('/my-bookings');
    } catch (err) {
      toast.error('Could not post requirement', { description: err.message });
      setSaving(false);
    }
  };

  return (
    <div className="fmt-dashboard-page">
      <div className="fmt-container-inner" style={{ maxWidth: 860 }}>
        <div className="edit-profile-box">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FaClipboardList color="#047857" /> Post a Tuition Requirement
          </h3>
          <p style={{ color: '#64748B', marginTop: 0 }}>
            Tell us what you need and our team will help match a verified tutor. We&apos;ll contact you at{' '}
            <strong>{user.email}</strong>.
          </p>

          <form onSubmit={handleSubmit} className="edit-form-grid">
            <div className="form-group">
              <label>Level *</label>
              <select value={form.level} onChange={set('level')}>
                {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Subject(s) *</label>
              <input type="text" value={form.subject} onChange={set('subject')} required maxLength={120} placeholder="e.g. Maths & Physics" />
            </div>
            <div className="form-group">
              <label>Mode</label>
              <select value={form.learningMode} onChange={set('learningMode')}>
                <option value="Online 1-on-1">Online 1-on-1</option>
                <option value="Offline / Home Tutor">Home tutor / In-person</option>
                <option value="Both / Flexible">Flexible (either)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Area / City</label>
              <input type="text" value={form.location} onChange={set('location')} maxLength={120} placeholder="e.g. Beltola, Guwahati" />
            </div>
            <div className="form-group">
              <label>When to start</label>
              <select value={form.startDate} onChange={set('startDate')}>
                <option>Immediately / This Week</option>
                <option>In the next 2 weeks</option>
                <option>Next Month</option>
                <option>Just exploring</option>
              </select>
            </div>
            <div className="form-group">
              <label>Monthly budget (optional)</label>
              <input type="text" value={form.budget} onChange={set('budget')} maxLength={40} placeholder="e.g. ₹3,000 - ₹4,000" />
            </div>
            <div className="form-group full-width">
              <label>Anything else? (optional)</label>
              <textarea rows="3" value={form.notes} onChange={set('notes')} maxLength={1000} placeholder="Preferred timings, board (CBSE / SEBA), topics to focus on..." />
            </div>
            <div className="form-group full-width" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
              <button type="submit" className="btn-save-profile" disabled={saving}>
                {saving ? 'Posting...' : 'Post Requirement'}
              </button>
              <Link to="/tutors" className="btn-secondary">Browse tutors instead</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
