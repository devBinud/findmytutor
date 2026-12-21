import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FaArrowLeft, FaCamera } from 'react-icons/fa6'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { useTutor } from '../lib/hooks'
import { updateTutorAccountDetails, updateTutorProfile, VERIFICATION } from '../lib/db'
import { processAvatarFile } from '../lib/imageUpload'
import Avatar from '../components/Avatar'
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
  return <EditProfile uid={user.uid} profile={profile} />;
}

function EditProfile({ uid, profile }) {
  const { tutor, loading } = useTutor(uid);

  if (loading) return <LoadingState text="Loading your profile..." />;
  if (!tutor) {
    return <MessageState title="No tutor profile yet" text="Complete registration to create your teaching profile." actionTo="/get-started" actionLabel="Create profile" />;
  }
  return <EditProfileForm uid={uid} profile={profile} tutor={tutor} />;
}

function EditProfileForm({ uid, profile, tutor }) {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [form, setForm] = useState(() => ({
    name: tutor.name || profile.name || '',
    phone: profile.phone || '',
    photo: tutor.photo || '',
    title: tutor.title || '',
    location: tutor.location || '',
    experience: tutor.experience ?? 0,
    hourlyPrice: tutor.hourlyPrice || 0,
    monthlyPrice: tutor.monthlyPrice || 0,
    teachingMode: tutor.teachingMode || 'Both',
    bio: tutor.bio || '',
    subjects: (tutor.subjects || []).join(', '),
    classes: (tutor.classes || []).join(', '),
    qualifications: (tutor.qualifications || []).join(', '),
    languages: (tutor.languages || []).join(', '),
  }));
  const [weeklyHours, setWeeklyHours] = useState(() => getWeeklyHours(tutor));

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const isVerified = tutor.verificationStatus === VERIFICATION.VERIFIED;

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoUploading(true);
    try {
      const dataUrl = await processAvatarFile(file);
      setForm((f) => ({ ...f, photo: dataUrl }));
      toast.success('Photo ready', { description: 'Tap Save changes to update your profile photo.' });
    } catch (err) {
      toast.error('Could not upload photo', { description: err.message });
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Please enter your full name');
      return;
    }
    if (!form.photo) {
      toast.error('Profile photo required', { description: 'Please upload a clear profile photo.' });
      return;
    }
    if (!weeklyHours.every(isValidRange)) {
      toast.error('Check your teaching hours', { description: 'Each end time must be after its start time.' });
      return;
    }
    setSaving(true);
    try {
      const name = form.name.trim();
      const phone = form.phone.trim();
      await Promise.all([
        updateTutorProfile(uid, {
          name,
          photo: form.photo,
          title: form.title.trim(),
          location: form.location.trim(),
          experience: Math.max(0, Number(form.experience) || 0),
          hourlyPrice: Math.max(0, Number(form.hourlyPrice) || 0),
          monthlyPrice: Math.max(0, Number(form.monthlyPrice) || 0),
          teachingMode: form.teachingMode,
          bio: form.bio.trim(),
          subjects: splitList(form.subjects),
          classes: splitList(form.classes),
          qualifications: splitList(form.qualifications),
          languages: splitList(form.languages),
          weeklyHours: cleanWeeklyHours(weeklyHours),
          availableSlots: [], // replaced by weeklyHours
        }),
        updateTutorAccountDetails(uid, { name, phone }),
      ]);
      toast.success('Profile updated', {
        description: isVerified
          ? 'Your changes are live for parents and students.'
          : 'Changes saved. Your profile is still awaiting verification.',
      });
      navigate('/tutor/dashboard');
    } catch (err) {
      console.error('Could not save tutor profile:', err);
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
          <div className="ep-photo-row">
            <Avatar src={form.photo} name={form.name} size={76} className="ep-photo-avatar" />
            <div className="ep-photo-info">
              <strong>Profile photo *</strong>
              <p className="ep-photo-hint">A clear, well-lit headshot helps parents trust your profile. JPG, PNG or WebP.</p>
              <label className="ep-photo-btn">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  disabled={photoUploading}
                  hidden
                />
                <FaCamera size={12} />
                <span>{photoUploading ? 'Processing...' : form.photo ? 'Change photo' : 'Upload photo'}</span>
              </label>
            </div>
          </div>

          <div className="edit-form-grid">
            <div className="form-group">
              <label htmlFor="ep-name">Full name *</label>
              <input id="ep-name" type="text" value={form.name} onChange={setField('name')} required maxLength={120} />
            </div>
            <div className="form-group">
              <label htmlFor="ep-phone">Phone / WhatsApp number</label>
              <input id="ep-phone" type="tel" value={form.phone} onChange={setField('phone')} maxLength={20} placeholder="e.g. 9864012345" />
            </div>
            <div className="form-group">
              <label htmlFor="ep-title">Professional title</label>
              <input id="ep-title" type="text" value={form.title} onChange={setField('title')} required maxLength={120} placeholder="e.g. Physics Tutor" />
            </div>
            <div className="form-group">
              <label htmlFor="ep-location">City / Area</label>
              <input id="ep-location" type="text" value={form.location} onChange={setField('location')} required maxLength={120} />
            </div>
            <div className="form-group">
              <label htmlFor="ep-experience">Experience (years)</label>
              <input id="ep-experience" type="number" min="0" max="60" value={form.experience} onChange={setField('experience')} />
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
            <div className="form-group">
              <label htmlFor="ep-langs">Languages (comma separated)</label>
              <input id="ep-langs" type="text" value={form.languages} onChange={setField('languages')} placeholder="e.g. English, Assamese, Hindi" />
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
            <button type="submit" className="btn-save-profile" disabled={saving || photoUploading}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
