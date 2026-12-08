import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { FaArrowLeft, FaStar } from 'react-icons/fa6'
import { toast } from 'sonner'
import { useAuth, homeForRole } from '../context/AuthContext'
import { registerTutor, saveUserProfile, LEARNER_ROLES, ROLES } from '../lib/db'
import './GetStartedOnboarding.css'

const EXPERIENCE_YEARS = {
  '1 - 3 years experience': 2,
  '4 - 7 years experience': 5,
  '8+ years senior teacher': 8,
  'College Graduate / Fresher': 0,
};

export default function GetStartedOnboarding() {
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
// Steps 2-5: tutor registration, which builds the public tutor profile.
function OnboardingFlow({ user, next, startAsTutor }) {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  // "Create Tutor Profile" links arrive with ?as=tutor and skip the role question.
  const [step, setStep] = useState(startAsTutor ? 2 : 1);
  const [direction, setDirection] = useState(1); // 1 = forward, -1 = backward

  const [formData, setFormData] = useState({
    userType: startAsTutor ? ROLES.TUTOR : '',
    tutorName: user.displayName || '',
    tutorPhone: '',
    tutorEmail: user.email || '',
    tutorSubject: '',
    tutorClasses: 'Class 9 - 12 (Board Prep)',
    tutorQualification: '',
    tutorExperience: '',
    tutorMode: 'Both',
    tutorLocation: 'Guwahati, Assam',
    tutorHourlyPrice: '500',
    tutorBio: ''
  });

  const isTutor = formData.userType === ROLES.TUTOR;
  const totalSteps = 5;
  const firstStep = startAsTutor ? 2 : 1;

  // Parents, students and schools: save the role and carry on to where they were going.
  const saveLearner = async (role) => {
    if (saving) return;
    setSaving(true);
    try {
      await saveUserProfile(user, { role, name: user.displayName || '' });
      toast.success(`Welcome${user.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}!`, {
        description: 'Your account is ready.'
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
    setFormData(prev => ({ ...prev, [key]: value }));
    setDirection(1);

    if (step < totalSteps) {
      setStep(prev => prev + 1);
    } else {
      registerAsTutor({ ...formData, [key]: value });
    }
  };

  const handleCustomNext = (e) => {
    if (e) e.preventDefault();
    setDirection(1);
    if (step < totalSteps) {
      setStep(prev => prev + 1);
    } else {
      registerAsTutor(formData);
    }
  };

  const prevStep = () => {
    if (step > firstStep) {
      setDirection(-1);
      setStep(prev => prev - 1);
    }
  };

  const registerAsTutor = async (finalData) => {
    if (saving) return;
    setSaving(true);
    try {
      const name = (finalData.tutorName || user.displayName || '').trim();
      const subject = finalData.tutorSubject || 'Mathematics';
      const hourly = Number(finalData.tutorHourlyPrice) || 500;
      await registerTutor(user, {
        phone: finalData.tutorPhone,
        name,
        title: `${subject} Tutor`,
        photo: user.photoURL || '',
        location: finalData.tutorLocation || 'Guwahati, Assam',
        experience: EXPERIENCE_YEARS[finalData.tutorExperience] ?? 1,
        classes: [finalData.tutorClasses || 'Class 9 - 12 (Board Prep)'],
        subjects: [subject],
        qualifications: finalData.tutorQualification ? [finalData.tutorQualification] : [],
        achievements: [],
        bio: finalData.tutorBio || `Tutor based in ${finalData.tutorLocation || 'Assam'} teaching ${subject}.`,
        teachingMode: finalData.tutorMode || 'Both',
        hourlyPrice: hourly,
        monthlyPrice: hourly * 7,
        freeDemo: true,
        demoDuration: '45 mins',
        availableSlots: ['Mon 4:00 PM', 'Wed 5:00 PM', 'Sat 10:00 AM'],
        languages: ['English', 'Assamese', 'Hindi'],
      });
      toast.success('Tutor profile submitted', {
        description: 'Our team will verify your details. Your profile appears in search once verified.'
      });
      navigate('/tutor/dashboard', { replace: true });
    } catch (err) {
      console.error('Tutor registration failed:', err);
      toast.error('Could not save your details', { description: err.message });
      setSaving(false);
    }
  };

  // Animation variants for smooth swipe-left / swipe-right transitions
  const slideVariants = {
    enter: (dir) => ({
      x: dir > 0 ? 120 : -120,
      opacity: 0
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: {
        x: { type: 'spring', stiffness: 320, damping: 30 },
        opacity: { duration: 0.25 }
      }
    },
    exit: (dir) => ({
      x: dir > 0 ? -120 : 120,
      opacity: 0,
      transition: {
        x: { type: 'spring', stiffness: 320, damping: 30 },
        opacity: { duration: 0.2 }
      }
    })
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
          
          {/* Header Title Section */}
          <div className="onboarding-title-area">
            <h1 className="onboarding-main-title">
              {isTutor ? 'Register as a Verified Teacher' : 'Welcome to FindMyTutor'}
            </h1>
            <p className="onboarding-sub-title">
              {isTutor 
                ? 'Join Assam’s premier tutoring network. Your first 2 student connections are free.'
                : 'One quick question so we can set up the right account for you.'}
            </p>
          </div>

          {isTutor && (
            <div className="onboarding-step-indicator">
              Step {step - 1} of {totalSteps - 1}
            </div>
          )}

          {/* Animated Question Card Container */}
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

              {/* STEP 2: TUTOR CONTACT INFO */}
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
                  {/* TUTOR STEP 2: PERSONAL IDENTITY & CONTACT */}
                    <div className="tutor-custom-form-block">
                      <h2 className="onboarding-question">Tell us about yourself</h2>
                      <form onSubmit={handleCustomNext} className="onboarding-input-grid">
                        <div className="onboarding-input-group">
                          <label>Full Name *</label>
                          <input 
                            type="text" 
                            required 
                            placeholder="e.g. Rahul Sharma"
                            value={formData.tutorName}
                            onChange={(e) => setFormData(prev => ({ ...prev, tutorName: e.target.value }))}
                          />
                        </div>

                        <div className="onboarding-input-group">
                          <label>Phone / WhatsApp Number *</label>
                          <input 
                            type="tel" 
                            required 
                            placeholder="e.g. 9864012345"
                            value={formData.tutorPhone}
                            onChange={(e) => setFormData(prev => ({ ...prev, tutorPhone: e.target.value }))}
                          />
                        </div>

                        <div className="onboarding-input-group">
                          <label>Email Address *</label>
                          <input 
                            type="email" 
                            required 
                            placeholder="e.g. rahul@example.com"
                            value={formData.tutorEmail}
                            readOnly={!!user?.email}
                            onChange={(e) => setFormData(prev => ({ ...prev, tutorEmail: e.target.value }))}
                          />
                        </div>

                        <button type="submit" className="onboarding-continue-btn">
                          Continue to Teaching Details
                        </button>
                      </form>
                    </div>
                </motion.div>
              )}

              {/* STEP 3: TUTOR SUBJECTS */}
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
                  {/* TUTOR STEP 3: SUBJECTS & QUALIFICATIONS */}
                    <div className="tutor-custom-form-block">
                      <h2 className="onboarding-question">What subjects do you specialize in?</h2>
                      <div className="onboarding-options-list">
                        <button 
                          type="button" 
                          className={`onboarding-choice-btn ${formData.tutorSubject === 'Mathematics & Vedic Math' ? 'selected' : ''}`}
                          onClick={() => nextStep('tutorSubject', 'Mathematics & Vedic Math')}
                        >
                          <span>Mathematics & Vedic Math</span>
                        </button>

                        <button 
                          type="button" 
                          className={`onboarding-choice-btn ${formData.tutorSubject === 'Physics & Chemistry (NEET / JEE)' ? 'selected' : ''}`}
                          onClick={() => nextStep('tutorSubject', 'Physics & Chemistry (NEET / JEE)')}
                        >
                          <span>Physics & Chemistry (NEET / JEE)</span>
                        </button>

                        <button 
                          type="button" 
                          className={`onboarding-choice-btn ${formData.tutorSubject === 'Biology & Life Sciences' ? 'selected' : ''}`}
                          onClick={() => nextStep('tutorSubject', 'Biology & Life Sciences')}
                        >
                          <span>Biology & Life Sciences</span>
                        </button>

                        <button 
                          type="button" 
                          className={`onboarding-choice-btn ${formData.tutorSubject === 'English & Languages' ? 'selected' : ''}`}
                          onClick={() => nextStep('tutorSubject', 'English & Languages')}
                        >
                          <span>English & Languages</span>
                        </button>

                        <button 
                          type="button" 
                          className={`onboarding-choice-btn ${formData.tutorSubject === 'Computer Science & Coding' ? 'selected' : ''}`}
                          onClick={() => nextStep('tutorSubject', 'Computer Science & Coding')}
                        >
                          <span>Computer Science & Coding</span>
                        </button>
                      </div>
                    </div>
                </motion.div>
              )}

              {/* STEP 4: TUTOR EXPERIENCE */}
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
                  {/* TUTOR STEP 4: EXPERIENCE & DEGREE */}
                    <div className="tutor-custom-form-block">
                      <h2 className="onboarding-question">Teaching Experience & Background</h2>
                      <div className="onboarding-options-list">
                        <button 
                          type="button" 
                          className={`onboarding-choice-btn ${formData.tutorExperience === '1 - 3 years experience' ? 'selected' : ''}`}
                          onClick={() => nextStep('tutorExperience', '1 - 3 years experience')}
                        >
                          <span>1 - 3 Years of Private Tuition</span>
                        </button>

                        <button 
                          type="button" 
                          className={`onboarding-choice-btn ${formData.tutorExperience === '4 - 7 years experience' ? 'selected' : ''}`}
                          onClick={() => nextStep('tutorExperience', '4 - 7 years experience')}
                        >
                          <span>4 - 7 Years of Teaching Experience</span>
                        </button>

                        <button 
                          type="button" 
                          className={`onboarding-choice-btn ${formData.tutorExperience === '8+ years senior teacher' ? 'selected' : ''}`}
                          onClick={() => nextStep('tutorExperience', '8+ years senior teacher')}
                        >
                          <span>8+ Years (Senior Educator / Professor)</span>
                        </button>

                        <button 
                          type="button" 
                          className={`onboarding-choice-btn ${formData.tutorExperience === 'College Graduate / Fresher' ? 'selected' : ''}`}
                          onClick={() => nextStep('tutorExperience', 'College Graduate / Fresher')}
                        >
                          <span>College Graduate / Fresher Tutor</span>
                        </button>
                      </div>
                    </div>
                </motion.div>
              )}

              {/* TUTOR STEP 5: LOCATION, PRICING & BIO */}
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
                    <h2 className="onboarding-question">Location, Rates & Teaching Bio</h2>
                    <form onSubmit={handleCustomNext} className="onboarding-input-grid">
                      <div className="onboarding-input-group">
                        <label>Preferred City / Area</label>
                        <select 
                          value={formData.tutorLocation}
                          onChange={(e) => setFormData(prev => ({ ...prev, tutorLocation: e.target.value }))}
                        >
                          <option value="Guwahati, Assam">Guwahati, Assam</option>
                          <option value="Dibrugarh, Assam">Dibrugarh, Assam</option>
                          <option value="Jorhat, Assam">Jorhat, Assam</option>
                          <option value="Silchar, Assam">Silchar, Assam</option>
                          <option value="Tezpur, Assam">Tezpur, Assam</option>
                          <option value="Online Pan-India">Online Pan-India</option>
                        </select>
                      </div>

                      <div className="onboarding-input-group">
                        <label>Expected Hourly Rate (₹ / hr)</label>
                        <input 
                          type="number" 
                          required 
                          placeholder="e.g. 500"
                          value={formData.tutorHourlyPrice}
                          onChange={(e) => setFormData(prev => ({ ...prev, tutorHourlyPrice: e.target.value }))}
                        />
                      </div>

                      <div className="onboarding-input-group">
                        <label>Short Teaching Bio / Philosophy</label>
                        <textarea 
                          rows="3"
                          placeholder="e.g. Experienced educator dedicated to helping students build strong fundamentals and score top grades in board exams."
                          value={formData.tutorBio}
                          onChange={(e) => setFormData(prev => ({ ...prev, tutorBio: e.target.value }))}
                        />
                      </div>

                      <button type="submit" className="onboarding-continue-btn finalize">
                        {saving ? 'Saving...' : 'Submit Profile for Verification'}
                      </button>
                    </form>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Navigation Controls */}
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
        <a 
          href="https://wa.me/917002974378" 
          target="_blank" 
          rel="noopener noreferrer"
          className="onboarding-help-pill"
        >
          <span>Message Us</span>
        </a>
      </div>
    </div>
  );
}
