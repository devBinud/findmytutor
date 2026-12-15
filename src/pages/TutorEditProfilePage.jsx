import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FaArrowLeft } from 'react-icons/fa6'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { useTutor } from '../lib/hooks'
import { updateTutorProfile, VERIFICATION } from '../lib/db'
import { LoadingState, MessageState, SignInRequired } from '../components/PageState'
import WeeklyHoursEditor from '../components/WeeklyHoursEditor'
import { getWeeklyHours, cleanWeeklyHours, isValidRange } from '../lib/schedule'
import './TutorDashboard.css'
import { useSeo } from '../lib/seo'

const splitList = (text) => text.split(',').map((s) => s.trim()).filter(Boolean);

export default function TutorEditProfilePage() {
  useSeo({ title: 'Edit Profile', noindex: true });
  const { user, profile, role, loading } = useAuth();

  if (loading) return <LoadingState />;
  if (!user) return <SignInRequired next="/tutor/edit-profile" text="Log in with your tutor account to edit your profile." />;
  if (!profile) return <MessageState title="Finish your registration" text="Complete your tutor profile first." actionTo="/get-started" actionLabel="Continue registration" />;
  if (role !== 'tutor') return <MessageState title="Edit profile" text="This page is only for tutor accounts." actionTo="/" actionLabel="Go home" />;
  return <EditProfile uid={user.uid} />;
}

function EditProfile({ uid }) {
  const { tutor, loading } = useTutor(uid);

  if (loading) return <LoadingState text="Loading your profile..." />;
  if (!tutor) {
    return <MessageState title="No tutor profile yet" text="Complete registration to create your teaching profile." actionTo="/get-started" actionLabel="Create profile" />;
  }
  return <EditProfileForm uid={uid} tutor={tutor} />;
}

function EditProfileForm({ uid, tutor }) {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => ({
    title: tutor.title || '',
    location: tutor.location || '',
    hourlyPrice: tutor.hourlyPrice || 0,
    monthlyPrice: tutor.monthlyPrice || 0,
    teachingMode: tutor.teachingMode || 'Both',
    bio: tutor.bio || '',
    subjects: (tutor.subjects || []).join(', '),
    classes: (tutor.classes || []).join(', '),
    qualifications: (tutor.qualifications || []).join(', '),
  }));
  const [weeklyHours, setWeeklyHours] = useState(() => getWeeklyHours(tutor));

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const isVerified = tutor.verificationStatus === VERIFICATION.VERIFIED;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!weeklyHours.every(isValidRange)) {
      toast.error('Check your teaching hours', { description: 'Each end time must be after its start time.' });
      return;
    }
    setSaving(true);
    try {
      await updateTutorProfile(uid, {
        title: form.title.trim(),
        location: form.location.trim(),
        hourlyPrice: Number(form.hourlyPrice),
        monthlyPrice: Number(form.monthlyPrice),
        teachingMode: form.teachingMode,
        bio: form.bio.trim(),
        subjects: splitList(form.subjects),
        classes: splitList(form.classes),
        qualifications: splitList(form.qualifications),
        weeklyHours: cleanWeeklyHours(weeklyHours),
        availableSlots: [], // replaced by weeklyHours
      });
      toast.success('Profile updated', {
        description: isVerified
          ? 'Your changes are live for parents and students.'
          : 'Changes saved. Your profile is still awaiting verification.',
      });
      navigate('/tutor/dashboard');
    } catch (err) {
      toast.error('Could not save profile', { description: err.message });
      setSaving(false);
    }
  };

  return (
    <div className="fmt-dashboard-page">
      <div className="edit-profile-page">
        <Link to="/tutor/dashboard" className="edit-profile-back">
          <FaArrowLeft size={13} /> Back to dashboard
        </Link>

        <div className="edit-profile-head">
          <h1>Edit your profile</h1>
          <p>Keep your details up to date so parents and students can find the right tutor.</p>
        </div>

        <form onSubmit={handleSave} className="edit-profile-box">
          <div className="edit-form-grid">
            <div className="form-group">
              <label htmlFor="ep-title">Professional title</label>
              <input id="ep-title" type="text" value={form.title} onChange={setField('title')} required maxLength={120} placeholder="e.g. Physics Tutor" />
            </div>
            <div className="form-group">
              <label htmlFor="ep-location">City / Area</label>
              <input id="ep-location" type="text" value={form.location} onChange={setField('location')} required maxLength={120} />
            </div>
            <div className="form-group">
              <label htmlFor="ep-hourly">Hourly rate (₹)</label>
              <input id="ep-hourly" type="number" min="0" value={form.hourlyPrice} onChange={setField('hourlyPrice')} required />
            </div>
            <div className="form-group">
              <label htmlFor="ep-monthly">Monthly package (₹)</label>
              <input id="ep-monthly" type="number" min="0" value={form.monthlyPrice} onChange={setField('monthlyPrice')} required />
            </div>
            <div className="form-group">
              <label htmlFor="ep-mode">Teaching mode</label>
              <select id="ep-mode" value={form.teachingMode} onChange={setField('teachingMode')}>
                <option value="Online">Online</option>
                <option value="Offline">Offline</option>
                <option value="Both">Both (Online + Offline)</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="ep-subjects">Subjects (comma separated)</label>
              <input id="ep-subjects" type="text" value={form.subjects} onChange={setField('subjects')} required />
            </div>
            <div className="form-group">
              <label htmlFor="ep-classes">Classes / Levels (comma separated)</label>
              <input id="ep-classes" type="text" value={form.classes} onChange={setField('classes')} />
            </div>
            <div className="form-group">
              <label htmlFor="ep-quals">Qualifications (comma separated)</label>
              <input id="ep-quals" type="text" value={form.qualifications} onChange={setField('qualifications')} placeholder="e.g. B.Sc Mathematics, B.Ed" />
            </div>
            <div className="form-group full-width">
              <label>Weekly teaching hours</label>
              <p className="wh-help">Students pick a demo time from these hours, over the next two weeks. You still accept each request before it is confirmed.</p>
              <WeeklyHoursEditor value={weeklyHours} onChange={setWeeklyHours} />
            </div>
            <div className="form-group full-width">
              <label htmlFor="ep-bio">Bio & teaching philosophy</label>
              <textarea id="ep-bio" rows="5" value={form.bio} onChange={setField('bio')} required maxLength={1500} />
            </div>
          </div>

          <div className="edit-profile-actions">
            <Link to="/tutor/dashboard" className="btn-edit-profile-action">Cancel</Link>
            <button type="submit" className="btn-save-profile" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
