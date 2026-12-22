import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FaArrowLeft, FaCamera } from 'react-icons/fa6'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { useTutor } from '../lib/hooks'
import { updateTutorAccountDetails, updateTutorProfile, VERIFICATION } from '../lib/db'
import { SUBJECT_CATEGORIES } from '../lib/subjects'
import { processAvatarFile } from '../lib/imageUpload'
import { isValidHttpUrl, normalizeVideoUrl } from '../lib/video'
import Avatar from '../components/Avatar'
import TagChipEditor from '../components/TagChipEditor'
import TutorCard from '../components/TutorCard'
import { LoadingState, MessageState, SignInRequired } from '../components/PageState'
import WeeklyHoursEditor from '../components/WeeklyHoursEditor'
import { getWeeklyHours, cleanWeeklyHours, isValidRange } from '../lib/schedule'
import './TutorDashboard.css'
import { useSeo } from '../lib/seo'

const SUBJECT_SUGGESTIONS = SUBJECT_CATEGORIES.map((c) => c.title)
const CLASS_SUGGESTIONS = [
  'Pre-Nursery–KG',
  'Class 1–5',
  'Class 6–8',
  'Class 9–10',
  'Class 11–12',
  'Board Prep',
  'JEE / NEET',
  'College / Adults',
]
const LANGUAGE_SUGGESTIONS = ['English', 'Assamese', 'Hindi', 'Bengali', 'Bodo', 'Urdu']
const QUALIFICATION_SUGGESTIONS = ['B.Sc', 'M.Sc', 'B.Tech', 'M.Tech', 'B.Ed', 'B.A', 'M.A', 'B.Com', 'PhD']

export default function TutorEditProfilePage() {
  useSeo({ title: 'Edit Profile', noindex: true })
  const { user, profile, role, loading } = useAuth()

  if (loading) return <LoadingState />
  if (!user) return <SignInRequired next="/tutor/edit-profile" text="Log in with your tutor account to edit your profile." />
  if (!profile) return <MessageState title="Finish your registration" text="Complete your tutor profile first." actionTo="/get-started" actionLabel="Continue registration" />
  if (role !== 'tutor') return <MessageState title="Edit profile" text="This page is only for tutor accounts." actionTo="/" actionLabel="Go home" />
  return <EditProfile uid={user.uid} profile={profile} />
}

function EditProfile({ uid, profile }) {
  const { tutor, loading } = useTutor(uid)

  if (loading) return <LoadingState text="Loading your profile..." />
  if (!tutor) {
    return <MessageState title="No tutor profile yet" text="Complete registration to create your teaching profile." actionTo="/get-started" actionLabel="Create profile" />
  }
  return <EditProfileForm uid={uid} profile={profile} tutor={tutor} />
}

function EditProfileForm({ uid, profile, tutor }) {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [photoUploading, setPhotoUploading] = useState(false)
  const [form, setForm] = useState(() => ({
    name: tutor.name || profile.name || '',
    phone: profile.phone || '',
    photo: tutor.photo || '',
    title: tutor.title || '',
    location: tutor.location || '',
    experience: tutor.experience ?? 0,
    hourlyPrice: tutor.hourlyPrice ?? 0,
    monthlyPrice: tutor.monthlyPrice ?? 0,
    teachingMode: tutor.teachingMode || 'Both',
    freeDemo: tutor.freeDemo !== false,
    demoDuration: tutor.demoDuration || '45 mins',
    demoVideoUrl: tutor.demoVideoUrl || '',
    bio: tutor.bio || '',
    subjects: Array.isArray(tutor.subjects) ? tutor.subjects.filter(Boolean) : [],
    classes: Array.isArray(tutor.classes) ? tutor.classes.filter(Boolean) : [],
    qualifications: Array.isArray(tutor.qualifications) ? tutor.qualifications.filter(Boolean) : [],
    languages: Array.isArray(tutor.languages) ? tutor.languages.filter(Boolean) : [],
    achievements: Array.isArray(tutor.achievements) ? tutor.achievements.filter(Boolean) : [],
  }))
  const [weeklyHours, setWeeklyHours] = useState(() => getWeeklyHours(tutor))

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const isVerified = tutor.verificationStatus === VERIFICATION.VERIFIED

  // Live preview mirroring exactly what students & parents see on Home and /tutors.
  const previewTutor = useMemo(
    () => ({
      ...tutor,
      name: form.name || 'Your Name',
      photo: form.photo,
      title: form.title,
      location: form.location,
      experience: Number(form.experience) || 0,
      hourlyPrice: Number(form.hourlyPrice) || 0,
      monthlyPrice: Number(form.monthlyPrice) || 0,
      teachingMode: form.teachingMode,
      freeDemo: form.freeDemo,
      demoDuration: form.demoDuration,
      bio: form.bio,
      subjects: form.subjects,
      classes: form.classes,
      qualifications: form.qualifications,
      languages: form.languages,
      achievements: form.achievements,
    }),
    [tutor, form]
  )

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoUploading(true)
    try {
      const dataUrl = await processAvatarFile(file)
      setForm((f) => ({ ...f, photo: dataUrl }))
      toast.success('Photo ready', { description: 'Tap Save changes to update your profile photo.' })
    } catch (err) {
      toast.error('Could not upload photo', { description: err.message })
    } finally {
      setPhotoUploading(false)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error('Please enter your full name')
      return
    }
    if (!form.photo) {
      toast.error('Profile photo required', { description: 'Please upload a clear profile photo.' })
      return
    }
    if (form.subjects.length === 0) {
      toast.error('Add at least one subject', { description: 'Pick a subject from quick add or type your own.' })
      return
    }
    if (form.classes.length === 0) {
      toast.error('Add at least one class or level', { description: 'Let students know which grades you teach.' })
      return
    }
    if (form.demoVideoUrl.trim() && !isValidHttpUrl(form.demoVideoUrl)) {
      toast.error('Invalid demo video link', {
        description: 'Please enter a valid YouTube, Google Drive, or Loom link (or leave it blank).',
      })
      return
    }
    if (!weeklyHours.every(isValidRange)) {
      toast.error('Check your teaching hours', { description: 'Each end time must be after its start time.' })
      return
    }
    setSaving(true)
    try {
      const name = form.name.trim()
      const phone = form.phone.trim()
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
          freeDemo: Boolean(form.freeDemo),
          demoDuration: form.demoDuration,
          demoVideoUrl: normalizeVideoUrl(form.demoVideoUrl),
          bio: form.bio.trim(),
          subjects: form.subjects,
          classes: form.classes,
          qualifications: form.qualifications,
          languages: form.languages,
          achievements: form.achievements,
          weeklyHours: cleanWeeklyHours(weeklyHours),
          availableSlots: [], // replaced by weeklyHours
        }),
        updateTutorAccountDetails(uid, { name, phone }),
      ])
      toast.success('Profile updated', {
        description: isVerified
          ? 'Your changes are live on the homepage and tutor search.'
          : 'Changes saved. Your profile is still awaiting verification.',
      })
      navigate('/tutor/dashboard')
    } catch (err) {
      console.error('Could not save tutor profile:', err)
      toast.error('Could not save profile', { description: err.message })
      setSaving(false)
    }
  }

  return (
    <div className="fmt-dashboard-page">
      <div className="edit-profile-page edit-profile-wide">
        <Link to="/tutor/dashboard" className="edit-profile-back">
          <FaArrowLeft size={13} /> Back to dashboard
        </Link>

        <div className="edit-profile-head">
          <h1>Edit your profile</h1>
          <p>Everything you update here is shown on your public card across the homepage and tutor search.</p>
        </div>

        {/* LIVE CARD PREVIEW */}
        <section className="ep-preview-section" aria-label="Live tutor card preview">
          <span className="ep-preview-label">Live preview — how parents & students see you</span>
          <TutorCard tutor={previewTutor} isPreview />
        </section>

        <form onSubmit={handleSave} className="edit-profile-box">
          {/* SECTION 1: PHOTO & IDENTITY */}
          <div className="ep-section">
            <h2 className="ep-section-title">Photo & Identity</h2>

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
                  <span>{photoUploading ? 'Uploading...' : form.photo ? 'Change photo' : 'Upload photo'}</span>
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
                <label htmlFor="ep-title">Professional title *</label>
                <input id="ep-title" type="text" value={form.title} onChange={setField('title')} required maxLength={120} placeholder="e.g. Physics & Maths Tutor" />
              </div>
              <div className="form-group">
                <label htmlFor="ep-location">City / Area *</label>
                <input id="ep-location" type="text" value={form.location} onChange={setField('location')} required maxLength={120} placeholder="e.g. Guwahati, Assam" />
              </div>
              <div className="form-group">
                <label htmlFor="ep-experience">Experience (years)</label>
                <input id="ep-experience" type="number" min="0" max="60" value={form.experience} onChange={setField('experience')} />
              </div>
              <div className="form-group">
                <label htmlFor="ep-mode">Teaching mode</label>
                <select id="ep-mode" value={form.teachingMode} onChange={setField('teachingMode')}>
                  <option value="Online">Online only</option>
                  <option value="Offline">In-person / Offline only</option>
                  <option value="Both">Both (Online + In-person)</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECTION 2: SUBJECTS, CLASSES, LANGUAGES & CREDENTIALS */}
          <div className="ep-section">
            <h2 className="ep-section-title">Subjects, Classes & Credentials</h2>

            <div className="ep-chips-stack">
              <TagChipEditor
                id="ep-subjects"
                label="Subjects you teach"
                helper="Your first subject is highlighted on your card. Add as many as you teach."
                values={form.subjects}
                onChange={(subjects) => setForm((f) => ({ ...f, subjects }))}
                suggestions={SUBJECT_SUGGESTIONS}
                placeholder="Type a subject (e.g. Trigonometry) and press Add"
                required
                tone="emerald"
              />

              <TagChipEditor
                id="ep-classes"
                label="Classes / Levels you teach"
                helper="Shown under “Teaches” on your card so parents know the right age group."
                values={form.classes}
                onChange={(classes) => setForm((f) => ({ ...f, classes }))}
                suggestions={CLASS_SUGGESTIONS}
                placeholder="Type a class (e.g. Class 10 SEBA) and press Add"
                required
                tone="mint"
              />

              <TagChipEditor
                id="ep-languages"
                label="Languages you speak"
                helper="Shown as “Speaks …” on your card."
                values={form.languages}
                onChange={(languages) => setForm((f) => ({ ...f, languages }))}
                suggestions={LANGUAGE_SUGGESTIONS}
                placeholder="Type a language and press Add"
                tone="slate"
              />

              <TagChipEditor
                id="ep-quals"
                label="Degrees / Qualifications"
                helper="Shown on your card and full profile to build trust."
                values={form.qualifications}
                onChange={(qualifications) => setForm((f) => ({ ...f, qualifications }))}
                suggestions={QUALIFICATION_SUGGESTIONS}
                placeholder="e.g. B.Sc Physics (Gauhati University)"
                tone="slate"
              />

              <TagChipEditor
                id="ep-achievements"
                label="Achievements / Highlights (optional)"
                helper="Displayed on your full profile page."
                values={form.achievements}
                onChange={(achievements) => setForm((f) => ({ ...f, achievements }))}
                placeholder="e.g. 95%+ average board score for students"
                tone="amber"
              />
            </div>
          </div>

          {/* SECTION 3: PRICING & DEMO SETTINGS */}
          <div className="ep-section">
            <h2 className="ep-section-title">Pricing & Free Demo</h2>

            <div className="edit-form-grid">
              <div className="form-group">
                <label htmlFor="ep-hourly">Hourly rate (₹) *</label>
                <input id="ep-hourly" type="number" min="0" value={form.hourlyPrice} onChange={setField('hourlyPrice')} required />
              </div>
              <div className="form-group">
                <label htmlFor="ep-monthly">Monthly package (₹) *</label>
                <input id="ep-monthly" type="number" min="0" value={form.monthlyPrice} onChange={setField('monthlyPrice')} required />
              </div>
              <div className="form-group">
                <label htmlFor="ep-demo-duration">Demo class duration</label>
                <select id="ep-demo-duration" value={form.demoDuration} onChange={setField('demoDuration')}>
                  <option value="30 mins">30 mins</option>
                  <option value="45 mins">45 mins</option>
                  <option value="60 mins">60 mins</option>
                </select>
              </div>
              <div className="form-group">
                <label className="ep-toggle-card" htmlFor="ep-free-demo">
                  <span>
                    <strong>Offer a Free Demo Class</strong>
                    <small>Shows the “Free demo” badge on your card</small>
                  </span>
                  <input
                    id="ep-free-demo"
                    type="checkbox"
                    checked={form.freeDemo}
                    onChange={(e) => setForm((f) => ({ ...f, freeDemo: e.target.checked }))}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* SECTION 4: WEEKLY HOURS & BIO */}
          <div className="ep-section">
            <h2 className="ep-section-title">Availability & Bio</h2>

            <div className="form-group full-width" style={{ marginBottom: '1.35rem' }}>
              <label>Weekly teaching hours</label>
              <p className="wh-help">Students pick a demo time from these hours, over the next two weeks. You still accept each request before it is confirmed.</p>
              <WeeklyHoursEditor value={weeklyHours} onChange={setWeeklyHours} />
            </div>

            <div className="form-group full-width">
              <div className="ep-bio-label-row">
                <label htmlFor="ep-bio">Bio & teaching philosophy *</label>
                <span className="ep-char-count">{form.bio.length} / 1500</span>
              </div>
              <textarea
                id="ep-bio"
                rows="4"
                value={form.bio}
                onChange={setField('bio')}
                required
                maxLength={1500}
                placeholder="Write a clear, friendly summary of how you help students succeed…"
              />
            </div>
            <div className="form-group full-width" style={{ marginTop: '1.1rem' }}>
              <label htmlFor="ep-demo-video">Demo / Intro video link (optional)</label>
              <input
                id="ep-demo-video"
                type="text"
                value={form.demoVideoUrl}
                onChange={setField('demoVideoUrl')}
                maxLength={400}
                placeholder="e.g. https://youtube.com/watch?v=... or Google Drive / Loom link"
              />
              <p className="wh-help" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
                YouTube links embed directly on your profile page. Other links show as a clickable button.
              </p>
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
  )
}
