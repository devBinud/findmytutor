import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { FaArrowLeft, FaCamera, FaStar } from 'react-icons/fa6'
import { toast } from 'sonner'
import { useAuth, homeForRole } from '../context/AuthContext'
import { registerTutor, saveUserProfile, LEARNER_ROLES, ROLES } from '../lib/db'
import { SUBJECT_CATEGORIES } from '../lib/subjects'
import { processAvatarFile } from '../lib/imageUpload'
import { isValidHttpUrl, normalizeVideoUrl } from '../lib/video'
import TagChipEditor from '../components/TagChipEditor'
import SupportContactModal from '../components/SupportContactModal'
import WeeklyHoursEditor from '../components/WeeklyHoursEditor'
import { cleanWeeklyHours, isValidRange } from '../lib/schedule'
import './GetStartedOnboarding.css'
import './TutorDashboard.css'
import { useSeo } from '../lib/seo'

const EXPERIENCE_YEARS = {
  '1 - 3 years experience': 2,
  '4 - 7 years experience': 5,
  '8+ years senior teacher': 8,
  'College Graduate / Fresher': 0,
};

const CLASS_SUGGESTIONS = [
  'Pre-Nursery–KG',
  'Class 1–5',
  'Class 6–8',
  'Class 9–10',
  'Class 11–12',
  'Board Prep',
  'JEE / NEET',
  'College / Adults',
];

const LANGUAGE_SUGGESTIONS = ['English', 'Assamese', 'Hindi', 'Bengali', 'Bodo', 'Urdu'];

export default function GetStartedOnboarding() {
  useSeo({ title: 'Get Started', noindex: true });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawNext = searchParams.get('next') || '';
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '';
  const { user, profile, loading } = useAuth();

  // Only people without a profile belong here. Everyone else already told us who they are.
  useEffect(() => {
    if (loading) return;
    if (!user) {
      const qs = searchParams.toString();
      const back = `/get-started${qs ? `?${qs}` : ''}`;
      navigate(`/login?mode=signup&next=${encodeURIComponent(back)}`, { replace: true });
    } else if (profile) {
      const dest = LEARNER_ROLES.includes(profile.role) ? (next || '/tutors') : homeForRole(profile.role);
      navigate(dest, { replace: true });
    }
  }, [loading, user, profile, next, navigate, searchParams]);

  if (loading || !user || profile) return null;
  const startAsTutor = searchParams.get('as') === 'tutor';
  return <OnboardingFlow user={user} next={next} startAsTutor={startAsTutor} />;
}

// Step 1: "Who are you?" (parents/students are done after this).
// Steps 2-6: tutor registration, which builds the complete public tutor profile.
function OnboardingFlow({ user, next, startAsTutor }) {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  // "Create Tutor Profile" links arrive with ?as=tutor and skip the role question.
  const [step, setStep] = useState(startAsTutor ? 2 : 1);
  const [direction, setDirection] = useState(1);

  const [formData, setFormData] = useState({
    userType: startAsTutor ? ROLES.TUTOR : '',
    tutorName: user.displayName || '',
    tutorPhoto: user.photoURL || '',
    tutorPhone: '',
    tutorEmail: user.email || '',
    tutorSubject: '',
    tutorClasses: ['Class 9–10', 'Class 11–12'],
    tutorLanguages: ['English', 'Assamese', 'Hindi'],
    tutorQualification: '',
    tutorExperience: '1 - 3 years experience',
    tutorMode: 'Both',
    tutorLocation: 'Guwahati, Assam',
    tutorHourlyPrice: '500',
    tutorMonthlyPrice: '3500',
    tutorBio: '',
    tutorDemoVideoUrl: '',
    // Mon-Fri 4-7 PM to start with; the tutor adjusts it on the last step.
    tutorWeeklyHours: [1, 2, 3, 4, 5].map((day) => ({ day, start: '16:00', end: '19:00' })),
  });

  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [supportOpen, setSupportOpen] = useState(false);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError('');
    setPhotoUploading(true);
    try {
      const dataUrl = await processAvatarFile(file);
      setFormData((prev) => ({ ...prev, tutorPhoto: dataUrl }));
    } catch (err) {
      setPhotoError(err.message);
      toast.error('Could not upload photo', { description: err.message });
    } finally {
      setPhotoUploading(false);
    }
  };

  const isTutor = formData.userType === ROLES.TUTOR;
  const totalSteps = 6;
  const firstStep = startAsTutor ? 2 : 1;

  // Parents, students and schools: save the role and carry on to where they were going.
  const saveLearner = async (role) => {
    if (saving) return;
    setSaving(true);
    try {
      await saveUserProfile(user, { role, name: user.displayName || '' });
      toast.success(`Welcome${user.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}!`, {
        description: 'Your account is ready.',
      });
      navigate(next || '/tutors', { replace: true });
    } catch (err) {
      console.error('Saving account failed:', err);
      toast.error('Could not save your details', { description: err.message });
      setSaving(false);
    }
  };

  const nextStep = (key, value) => {
    if (key === 'userType' && LEARNER_ROLES.includes(value)) {
      saveLearner(value);
      return;
    }
    setFormData((prev) => ({ ...prev, [key]: value }));
    setDirection(1);

    if (step < totalSteps) {
      setStep((prev) => prev + 1);
    } else {
      registerAsTutor({ ...formData, [key]: value });
    }
  };

  const handleCustomNext = (e) => {
    if (e) e.preventDefault();
    if (step === 2 && !formData.tutorPhoto) {
      setPhotoError('Please upload a profile photo to continue.');
      toast.error('Profile photo required', {
        description: 'Parents and students trust tutors with a clear profile photo.',
      });
      return;
    }
    if (step === 4) {
      if (!formData.tutorQualification.trim()) {
        toast.error('Please enter your qualification or degree');
        return;
      }
      if (!formData.tutorClasses.length) {
        toast.error('Please add at least one class or level you teach');
        return;
      }
    }
    if (step === 5 && formData.tutorDemoVideoUrl.trim() && !isValidHttpUrl(formData.tutorDemoVideoUrl)) {
      toast.error('Invalid demo video link', {
        description: 'Please enter a valid YouTube, Google Drive, or Loom link (or leave it blank).',
      });
      return;
    }
    if (step === totalSteps) {
      const hours = formData.tutorWeeklyHours;
      if (!hours.length) {
        toast.error('Add at least one day you can teach');
        return;
      }
      if (!hours.every(isValidRange)) {
        toast.error('Check your hours', { description: 'Each end time must be after its start time.' });
        return;
      }
    }
    setDirection(1);
    if (step < totalSteps) {
      setStep((prev) => prev + 1);
    } else {
      registerAsTutor(formData);
    }
  };

  const prevStep = () => {
    if (step > firstStep) {
      setDirection(-1);
      setStep((prev) => prev - 1);
    }
  };

  const registerAsTutor = async (finalData) => {
    if (saving) return;
    if (!finalData.tutorPhoto) {
      setPhotoError('Please upload a profile photo before submitting.');
      setDirection(-1);
      setStep(2);
      toast.error('Profile photo required', {
        description: 'Upload a clear profile photo to finish your tutor registration.',
      });
      return;
    }
    setSaving(true);
    try {
      const name = (finalData.tutorName || user.displayName || '').trim();
      const subject = finalData.tutorSubject || 'Mathematics';
      const hourly = Math.max(0, Number(finalData.tutorHourlyPrice) || 500);
      const monthly = Math.max(0, Number(finalData.tutorMonthlyPrice) || hourly * 7);
      const quals = finalData.tutorQualification
        .split(',')
        .map((q) => q.trim())
        .filter(Boolean);
      const demoVideoUrl = normalizeVideoUrl(finalData.tutorDemoVideoUrl);
      await registerTutor(user, {
        phone: finalData.tutorPhone,
        name,
        title: `${subject} Tutor`,
        photo: finalData.tutorPhoto,
        location: finalData.tutorLocation || 'Guwahati, Assam',
        experience: EXPERIENCE_YEARS[finalData.tutorExperience] ?? 1,
        classes: finalData.tutorClasses.length ? finalData.tutorClasses : ['Class 9–10'],
        subjects: [subject],
        qualifications: quals,
        achievements: [],
        bio: finalData.tutorBio || `Tutor based in ${finalData.tutorLocation || 'Assam'} teaching ${subject}.`,
        teachingMode: finalData.tutorMode || 'Both',
        hourlyPrice: hourly,
        monthlyPrice: monthly,
        freeDemo: true,
        demoDuration: '45 mins',
        ...(demoVideoUrl ? { demoVideoUrl } : {}),
        weeklyHours: cleanWeeklyHours(finalData.tutorWeeklyHours),
        languages: finalData.tutorLanguages.length ? finalData.tutorLanguages : ['English', 'Assamese', 'Hindi'],
      });
      toast.success('Tutor profile submitted', {
        description: 'Our team will verify your details. Your profile appears in search once verified.',
      });
      navigate('/tutor/dashboard', { replace: true });
    } catch (err) {
      console.error('Tutor registration failed:', err);
      toast.error('Could not save your details', { description: err.message });
      setSaving(false);
    }
  };

  const slideVariants = {
    enter: (dir) => ({
      x: dir > 0 ? 120 : -120,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: {
        x: { type: 'spring', stiffness: 320, damping: 30 },
        opacity: { duration: 0.25 },
      },
    },
    exit: (dir) => ({
      x: dir > 0 ? -120 : 120,
      opacity: 0,
      transition: {
        x: { type: 'spring', stiffness: 320, damping: 30 },
        opacity: { duration: 0.2 },
      },
    }),
  };

  const progressPercent = (step / totalSteps) * 100;

  return (
    <div className="onboarding-page-wrapper">
      {/* Top Header Bar */}
      <header className="onboarding-top-bar">
        <div className="onboarding-header-content">
          <Link to="/" className="onboarding-brand">
            <span className="onboarding-brand-name">findmy<span>tutor</span></span>
          </Link>

          <div className="onboarding-trust-badge">
            <div className="trust-stars-row">
              <FaStar color="#047857" size={13} />
              <FaStar color="#047857" size={13} />
              <FaStar color="#047857" size={13} />
              <FaStar color="#047857" size={13} />
              <FaStar color="#047857" size={13} />
            </div>
            <span className="trust-text">Verified Tutors: <strong>Excellent 4.9/5</strong></span>
          </div>
        </div>

        {/* Dynamic Progress Bar */}
        <div className="onboarding-progress-track">
          <div
            className="onboarding-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Main Form Content Area */}
      <main className="onboarding-body">
        <div className="onboarding-container">
          <div className="onboarding-title-area">
            <h1 className="onboarding-main-title">
              {isTutor ? 'Register as a Verified Teacher' : 'Welcome to FindMyTutor'}
            </h1>
            <p className="onboarding-sub-title">
              {isTutor
                ? 'Join Assam’s premier tutoring network. Your first 2 student requests are free.'
                : 'One quick question so we can set up the right account for you.'}
            </p>
          </div>

          {isTutor && (
            <div className="onboarding-step-indicator">
              Step {step - 1} of {totalSteps - 1}
            </div>
          )}

          <div className="onboarding-card-frame">
            <AnimatePresence mode="wait" custom={direction}>
              {/* STEP 1: WHO ARE YOU? */}
              {step === 1 && (
                <motion.div
                  key="step1"
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="onboarding-step-card"
                >
                  <h2 className="onboarding-question">Who are you?</h2>

                  <div className="onboarding-options-list">
                    <button
                      type="button"
                      className={`onboarding-choice-btn ${formData.userType === 'parent' ? 'selected' : ''}`}
                      onClick={() => nextStep('userType', 'parent')}
                    >
                      <span>I&apos;m a Parent or Guardian</span>
                    </button>

                    <button
                      type="button"
                      className={`onboarding-choice-btn ${formData.userType === 'student' ? 'selected' : ''}`}
                      onClick={() => nextStep('userType', 'student')}
                    >
                      <span>I&apos;m a Student</span>
                    </button>

                    <button
                      type="button"
                      className={`onboarding-choice-btn ${formData.userType === 'tutor' ? 'selected' : ''}`}
                      onClick={() => nextStep('userType', 'tutor')}
                    >
                      <span>I&apos;m a Tutor (Want to teach)</span>
                    </button>

                    <button
                      type="button"
                      className={`onboarding-choice-btn ${formData.userType === 'org' ? 'selected' : ''}`}
                      onClick={() => nextStep('userType', 'org')}
                    >
                      <span>School / Organisation</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {/* STEP 2: TUTOR PHOTO & CONTACT INFO */}
              {step === 2 && (
                <motion.div
                  key="step2"
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="onboarding-step-card"
                >
                  <div className="tutor-custom-form-block">
                    <h2 className="onboarding-question">Tell us about yourself</h2>
                    <form onSubmit={handleCustomNext} className="onboarding-input-grid">
                      {/* REQUIRED PROFILE PHOTO */}
                      <div className="onboarding-input-group">
                        <label>Profile Photo *</label>
                        <div className={`onboarding-photo-picker ${photoError ? 'has-error' : ''}`}>
                          <div className="onboarding-photo-preview">
                            {formData.tutorPhoto ? (
                              <img
                                src={formData.tutorPhoto}
                                alt="Profile preview"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <FaCamera size={22} aria-hidden="true" />
                            )}
                          </div>

                          <div className="onboarding-photo-meta">
                            <p className="onboarding-photo-title">
                              {formData.tutorPhoto ? 'Photo added' : 'Upload a clear headshot'}
                            </p>
                            <p className="onboarding-photo-hint">
                              JPG, PNG or WebP. Required so parents can recognize you.
                            </p>
                            <label className="onboarding-photo-btn">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handlePhotoChange}
                                disabled={photoUploading}
                                hidden
                              />
                              <span>
                                {photoUploading
                                  ? 'Uploading...'
                                  : formData.tutorPhoto
                                    ? 'Change photo'
                                    : 'Choose photo'}
                              </span>
                            </label>
                          </div>
                        </div>
                        {photoError && <p className="onboarding-photo-error">{photoError}</p>}
                      </div>

                      <div className="onboarding-input-group">
                        <label htmlFor="ob-name">Full Name *</label>
                        <input
                          id="ob-name"
                          type="text"
                          required
                          placeholder="e.g. Rahul Sharma"
                          value={formData.tutorName}
                          onChange={(e) => setFormData((prev) => ({ ...prev, tutorName: e.target.value }))}
                        />
                      </div>

                      <div className="onboarding-input-group">
                        <label htmlFor="ob-phone">Phone / WhatsApp Number *</label>
                        <input
                          id="ob-phone"
                          type="tel"
                          required
                          placeholder="e.g. 9864012345"
                          value={formData.tutorPhone}
                          onChange={(e) => setFormData((prev) => ({ ...prev, tutorPhone: e.target.value }))}
                        />
                      </div>

                      <div className="onboarding-input-group">
                        <label htmlFor="ob-email">Email Address *</label>
                        <input
                          id="ob-email"
                          type="email"
                          required
                          placeholder="e.g. rahul@example.com"
                          value={formData.tutorEmail}
                          readOnly={!!user?.email}
                          onChange={(e) => setFormData((prev) => ({ ...prev, tutorEmail: e.target.value }))}
                        />
                      </div>

                      <button type="submit" className="onboarding-continue-btn" disabled={photoUploading}>
                        Continue to Teaching Subject
                      </button>
                    </form>
                  </div>
                </motion.div>
              )}

              {/* STEP 3: TUTOR MAIN SUBJECT */}
              {step === 3 && (
                <motion.div
                  key="step3"
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="onboarding-step-card"
                >
                  <div className="tutor-custom-form-block">
                    <h2 className="onboarding-question">What do you mainly teach?</h2>
                    <p style={{ textAlign: 'center', color: '#64748B', margin: '-0.5rem 0 1rem' }}>
                      Pick your main area. You can add more subjects later from Edit Profile.
                    </p>
                    <div className="onboarding-options-list onboarding-options-grid">
                      {SUBJECT_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          className={`onboarding-choice-btn ${formData.tutorSubject === cat.title ? 'selected' : ''}`}
                          onClick={() => nextStep('tutorSubject', cat.title)}
                        >
                          <span>{cat.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* STEP 4: QUALIFICATION, EXPERIENCE, CLASSES & LANGUAGES */}
              {step === 4 && (
                <motion.div
                  key="step4"
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="onboarding-step-card"
                >
                  <div className="tutor-custom-form-block">
                    <h2 className="onboarding-question">Qualification & Experience</h2>
                    <form onSubmit={handleCustomNext} className="onboarding-input-grid">
                      <div className="onboarding-input-group">
                        <label htmlFor="ob-qualification">Highest Qualification / Degree *</label>
                        <input
                          id="ob-qualification"
                          type="text"
                          required
                          maxLength={140}
                          placeholder="e.g. B.Sc Physics, B.Ed (comma separate if multiple)"
                          value={formData.tutorQualification}
                          onChange={(e) => setFormData((prev) => ({ ...prev, tutorQualification: e.target.value }))}
                        />
                      </div>

                      <div className="onboarding-input-group">
                        <label htmlFor="ob-experience">Teaching Experience *</label>
                        <select
                          id="ob-experience"
                          value={formData.tutorExperience}
                          onChange={(e) => setFormData((prev) => ({ ...prev, tutorExperience: e.target.value }))}
                        >
                          <option value="College Graduate / Fresher">College Graduate / Fresher</option>
                          <option value="1 - 3 years experience">1 - 3 Years of Private Tuition</option>
                          <option value="4 - 7 years experience">4 - 7 Years of Teaching Experience</option>
                          <option value="8+ years senior teacher">8+ Years (Senior Educator / Professor)</option>
                        </select>
                      </div>

                      <TagChipEditor
                        id="ob-classes"
                        label="Classes / Levels you teach"
                        values={formData.tutorClasses}
                        onChange={(classes) => setFormData((prev) => ({ ...prev, tutorClasses: classes }))}
                        suggestions={CLASS_SUGGESTIONS}
                        placeholder="Type a class (e.g. Class 10 SEBA)"
                        required
                        tone="mint"
                      />

                      <TagChipEditor
                        id="ob-languages"
                        label="Languages you speak"
                        values={formData.tutorLanguages}
                        onChange={(languages) => setFormData((prev) => ({ ...prev, tutorLanguages: languages }))}
                        suggestions={LANGUAGE_SUGGESTIONS}
                        placeholder="Type a language and press Add"
                        tone="slate"
                      />

                      <button type="submit" className="onboarding-continue-btn">
                        Continue to Location & Rates
                      </button>
                    </form>
                  </div>
                </motion.div>
              )}

              {/* STEP 5: LOCATION, MODE, PRICING, BIO & OPTIONAL DEMO VIDEO */}
              {step === 5 && (
                <motion.div
                  key="step5"
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="onboarding-step-card"
                >
                  <div className="tutor-custom-form-block">
                    <h2 className="onboarding-question">Location, Mode, Rates & Bio</h2>
                    <form onSubmit={handleCustomNext} className="onboarding-input-grid">
                      <div className="onboarding-input-group">
                        <label htmlFor="ob-location">Preferred City / Area *</label>
                        <select
                          id="ob-location"
                          value={formData.tutorLocation}
                          onChange={(e) => setFormData((prev) => ({ ...prev, tutorLocation: e.target.value }))}
                        >
                          <option value="Guwahati, Assam">Guwahati, Assam</option>
                          <option value="Dibrugarh, Assam">Dibrugarh, Assam</option>
                          <option value="Jorhat, Assam">Jorhat, Assam</option>
                          <option value="Silchar, Assam">Silchar, Assam</option>
                          <option value="Tezpur, Assam">Tezpur, Assam</option>
                          <option value="Nagaon, Assam">Nagaon, Assam</option>
                          <option value="Tinsukia, Assam">Tinsukia, Assam</option>
                          <option value="Online Pan-India">Online Pan-India</option>
                        </select>
                      </div>

                      <div className="onboarding-input-group">
                        <label htmlFor="ob-mode">Teaching Mode *</label>
                        <select
                          id="ob-mode"
                          value={formData.tutorMode}
                          onChange={(e) => setFormData((prev) => ({ ...prev, tutorMode: e.target.value }))}
                        >
                          <option value="Both">Both (Online + In-person)</option>
                          <option value="Online">Online only</option>
                          <option value="Offline">In-person / Home Tuition only</option>
                        </select>
                      </div>

                      <div className="onboarding-two-col">
                        <div className="onboarding-input-group">
                          <label htmlFor="ob-hourly">Hourly Rate (₹ / hr) *</label>
                          <input
                            id="ob-hourly"
                            type="number"
                            min="0"
                            required
                            placeholder="e.g. 500"
                            value={formData.tutorHourlyPrice}
                            onChange={(e) => setFormData((prev) => ({ ...prev, tutorHourlyPrice: e.target.value }))}
                          />
                        </div>

                        <div className="onboarding-input-group">
                          <label htmlFor="ob-monthly">Monthly Package (₹ / mo)</label>
                          <input
                            id="ob-monthly"
                            type="number"
                            min="0"
                            placeholder="e.g. 3500"
                            value={formData.tutorMonthlyPrice}
                            onChange={(e) => setFormData((prev) => ({ ...prev, tutorMonthlyPrice: e.target.value }))}
                          />
                        </div>
                      </div>

                      <div className="onboarding-input-group">
                        <label htmlFor="ob-bio">Short Teaching Bio / Philosophy *</label>
                        <textarea
                          id="ob-bio"
                          rows="3"
                          required
                          maxLength={1500}
                          placeholder="e.g. Experienced educator dedicated to helping students build strong fundamentals and score top grades."
                          value={formData.tutorBio}
                          onChange={(e) => setFormData((prev) => ({ ...prev, tutorBio: e.target.value }))}
                        />
                      </div>

                      <div className="onboarding-input-group">
                        <label htmlFor="ob-demo-video">Demo / Intro Video Link (Optional)</label>
                        <input
                          id="ob-demo-video"
                          type="text"
                          placeholder="e.g. https://youtube.com/watch?v=... or Google Drive link"
                          value={formData.tutorDemoVideoUrl}
                          onChange={(e) => setFormData((prev) => ({ ...prev, tutorDemoVideoUrl: e.target.value }))}
                        />
                        <p className="onboarding-field-hint">
                          Share a short 1–2 min teaching clip to stand out to parents (optional).
                        </p>
                      </div>

                      <button type="submit" className="onboarding-continue-btn">
                        Continue to Teaching Hours
                      </button>
                    </form>
                  </div>
                </motion.div>
              )}

              {/* STEP 6: WEEKLY TEACHING HOURS */}
              {step === 6 && (
                <motion.div
                  key="step6"
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="onboarding-step-card"
                >
                  <div className="tutor-custom-form-block">
                    <h2 className="onboarding-question">When can you teach?</h2>
                    <p className="wh-help onboarding-wh-help">
                      Students book free demo classes inside these hours. You accept each request first, and you can change your hours any time.
                    </p>
                    <form onSubmit={handleCustomNext} className="onboarding-input-grid">
                      <WeeklyHoursEditor
                        value={formData.tutorWeeklyHours}
                        onChange={(hours) => setFormData((prev) => ({ ...prev, tutorWeeklyHours: hours }))}
                      />
                      <button type="submit" className="onboarding-continue-btn finalize" disabled={saving}>
                        {saving ? 'Saving...' : 'Submit Profile for Verification'}
                      </button>
                    </form>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="onboarding-nav-row">
            {step > firstStep ? (
              <button type="button" className="onboarding-back-btn" onClick={prevStep}>
                <FaArrowLeft size={13} />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}
            <div />
          </div>
        </div>
      </main>

      {/* Floating Bottom Help Button */}
      <div className="onboarding-bottom-widget">
        <button
          type="button"
          className="onboarding-help-pill"
          style={{ border: 'none', cursor: 'pointer' }}
          onClick={() => setSupportOpen(true)}
        >
          <span>Contact Support</span>
        </button>
      </div>

      {supportOpen && (
        <SupportContactModal
          onClose={() => setSupportOpen(false)}
          defaultName={formData.tutorName || user.displayName || ''}
          defaultEmail={formData.tutorEmail || user.email || ''}
        />
      )}
    </div>
  );
}
