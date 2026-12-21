import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FaArrowRight,
  FaBriefcase,
  FaBookOpen,
  FaCalendarCheck,
  FaChild,
  FaCircleCheck,
  FaClipboardCheck,
  FaComments,
  FaGlobe,
  FaLocationDot,
  FaMicrophoneLines,
  FaPenNib,
  FaStar,
} from 'react-icons/fa6'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { useVerifiedTutors } from '../lib/hooks'
import { createRequirement, tutorRating, LEARNER_ROLES } from '../lib/db'
import { useSeo } from '../lib/seo'
import Avatar from '../components/Avatar'
import { FadeUp, StaggerContainer, StaggerItem } from '../components/Animated'
import './LearnEnglishPage.css'

const AUDIENCE_FILTERS = [
  { id: 'all', label: 'All Programs' },
  { id: 'adults', label: 'Adults & Work' },
  { id: 'exams', label: 'Exams' },
  { id: 'school', label: 'School & Kids' },
]

const PROGRAMS = [
  {
    id: 'spoken',
    title: 'Spoken English',
    audience: 'adults',
    audienceLabel: 'Most Popular',
    featured: true,
    icon: FaMicrophoneLines,
    summary:
      'Build effortless everyday fluency through real conversations, pronunciation coaching, and confidence drills.',
    skills: ['Pronunciation', 'Live role-play', 'Fluency'],
  },
  {
    id: 'ielts',
    title: 'IELTS & TOEFL Prep',
    audience: 'exams',
    audienceLabel: 'Exam Track',
    featured: true,
    icon: FaClipboardCheck,
    summary:
      'Structured preparation across Listening, Reading, Writing, and Speaking with mock feedback to reach your target band.',
    skills: ['4 modules', 'Mock tests', 'Band strategy'],
  },
  {
    id: 'business',
    title: 'Business English',
    audience: 'adults',
    audienceLabel: 'Professionals',
    icon: FaBriefcase,
    summary:
      'Communicate sharply in interviews, client calls, presentations, emails, and modern workplace discussions.',
    skills: ['Interviews', 'Presentations', 'Email tone'],
  },
  {
    id: 'grammar',
    title: 'Grammar & Writing',
    audience: 'school',
    audienceLabel: 'All Ages',
    icon: FaPenNib,
    summary:
      'Strengthen sentence structure, punctuation, vocabulary, and structured writing for school, college, or work.',
    skills: ['Accuracy', 'Vocabulary', 'Essays'],
  },
  {
    id: 'kids',
    title: 'Kids English',
    audience: 'school',
    audienceLabel: 'Ages 5–14',
    icon: FaChild,
    summary:
      'Interactive sessions designed around phonics, guided reading, storytelling, and early speaking confidence.',
    skills: ['Phonics', 'Reading', 'Storytelling'],
  },
  {
    id: 'academic',
    title: 'Academic English',
    audience: 'exams',
    audienceLabel: 'Class 6–12',
    icon: FaBookOpen,
    summary:
      'Syllabus-aligned literature, comprehension, and answer-writing prep for SEBA, AHSEC, CBSE, and ICSE students.',
    skills: ['Literature', 'Comprehension', 'Board prep'],
  },
]

const FOCUS_PREVIEW = [
  {
    id: 'fluency',
    label: 'Fluency',
    title: 'Speak without translating in your head',
    detail: 'Guided 1-on-1 conversations, real-life scenarios, and gentle real-time corrections.',
  },
  {
    id: 'clarity',
    label: 'Pronunciation',
    title: 'Sound clear and natural in every room',
    detail: 'Targeted rhythm, stress, and sound practice tailored to learners from Assam and India.',
  },
  {
    id: 'writing',
    label: 'Writing',
    title: 'Write crisp essays, answers, and emails',
    detail: 'Clear grammar frameworks and feedback on real homework, mock papers, or work drafts.',
  },
]

const JOURNEY_STEPS = [
  {
    num: '01',
    title: 'Pick your goal',
    desc: 'Select Spoken English, IELTS, Business, Kids, or Academic prep — or browse tutors directly.',
  },
  {
    num: '02',
    title: 'Take a free 45-min demo',
    desc: 'Meet a verified tutor, check your comfort level, and get a quick personalized study plan.',
  },
  {
    num: '03',
    title: 'Build lasting confidence',
    desc: 'Continue flexible weekly 1-on-1 sessions online or at home with zero platform commission.',
  },
]

export default function LearnEnglishPage() {
  useSeo({
    title: 'Learn English – Spoken English, IELTS & Business Coaching',
    description:
      'Personalized 1-on-1 English coaching with verified home and online tutors in Assam. Spoken English, IELTS/TOEFL prep, Business English, Grammar, Kids & Academic English. Book a free demo.',
    path: '/learn-english',
  });

  const { user, profile, role } = useAuth();
  const { tutors, loading: tutorsLoading } = useVerifiedTutors();

  const [filter, setFilter] = useState('all');
  const [previewId, setPreviewId] = useState('fluency');

  // Quick match enquiry state
  const [selectedProgram, setSelectedProgram] = useState(PROGRAMS[0].title);
  const [learningMode, setLearningMode] = useState('Online 1-on-1');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const visiblePrograms = useMemo(() => {
    if (filter === 'all') return PROGRAMS;
    return PROGRAMS.filter((p) => p.audience === filter);
  }, [filter]);

  const englishTutors = useMemo(() => {
    return tutors.filter((t) => {
      const hay = [...(t.subjects || []), t.title || ''].join(' ').toLowerCase();
      return (
        hay.includes('english') ||
        hay.includes('ielts') ||
        hay.includes('toefl') ||
        hay.includes('spoken') ||
        hay.includes('communication')
      );
    }).slice(0, 6);
  }, [tutors]);

  const activePreview = FOCUS_PREVIEW.find((item) => item.id === previewId) || FOCUS_PREVIEW[0];

  const handleChooseProgram = (programTitle) => {
    setSelectedProgram(programTitle);
    setSubmitted(false);
    const target = document.getElementById('english-enquiry');
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const canPostRequirement = Boolean(user && profile && LEARNER_ROLES.includes(role));

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    if (!canPostRequirement) return;

    setSaving(true);
    try {
      await createRequirement({
        parentUid: user.uid,
        parentName: profile.name || user.displayName || '',
        parentEmail: user.email || '',
        parentPhone: profile.phone || '',
        role: profile.role,
        level: 'Language & Communication Skills',
        subject: `English – ${selectedProgram}`,
        learningMode,
        location: location.trim(),
        startDate: 'Immediately / This Week',
        budget: '',
        notes: notes.trim(),
      });
      setSubmitted(true);
      setNotes('');
      toast.success('English demo request sent', {
        description: 'Our team will match you with verified English tutors soon.',
      });
    } catch (err) {
      toast.error('Could not send request', { description: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="le-page">
      {/* EDITORIAL HERO */}
      <section className="le-hero">
        <div className="le-hero-inner">
          <div className="le-hero-copy">
            <span className="le-eyebrow">
              <FaGlobe size={12} />
              <span>1-on-1 English Coaching • Online & Home</span>
            </span>

            <h1 className="le-hero-title">
              Speak English with clarity, confidence, and ease.
            </h1>

            <p className="le-hero-subtitle">
              Personalized lessons with verified tutors across Assam and online — from everyday
              spoken fluency and IELTS prep to workplace communication and school writing.
            </p>

            <div className="le-hero-actions">
              <a href="#programs" className="le-btn le-btn-emerald">
                <span>Explore programs</span>
                <FaArrowRight size={13} />
              </a>
              <Link to="/tutors?subject=English" className="le-btn le-btn-outline-light">
                Browse English tutors
              </Link>
            </div>

            <div className="le-hero-trust">
              <span><FaCircleCheck size={13} /> Free 45-min demo class</span>
              <span><FaCircleCheck size={13} /> Verified local & online tutors</span>
              <span><FaCircleCheck size={13} /> Zero commission</span>
            </div>
          </div>

          {/* Original interactive focus preview card */}
          <div className="le-hero-panel" aria-label="Coaching focus areas">
            <div className="le-panel-top">
              <span className="le-panel-label">Tailored to your goal</span>
              <span className="le-panel-pill">1-on-1 Live</span>
            </div>

            <div className="le-panel-tabs" role="tablist" aria-label="Skill focus">
              {FOCUS_PREVIEW.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={previewId === item.id}
                  className={`le-panel-tab ${previewId === item.id ? 'active' : ''}`}
                  onClick={() => setPreviewId(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="le-panel-body">
              <h3>{activePreview.title}</h3>
              <p>{activePreview.detail}</p>
            </div>

            <div className="le-panel-footer">
              <div className="le-panel-stat">
                <strong>6</strong>
                <span>Specialized tracks</span>
              </div>
              <div className="le-panel-divider" />
              <div className="le-panel-stat">
                <strong>45 min</strong>
                <span>Free trial demo</span>
              </div>
              <div className="le-panel-divider" />
              <div className="le-panel-stat">
                <strong>Flexible</strong>
                <span>Online or home</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROGRAMS SHOWCASE */}
      <section id="programs" className="le-section le-programs-section">
        <div className="le-container">
          <FadeUp className="le-section-head">
            <div>
              <span className="le-kicker">Structured Tracks</span>
              <h2 className="le-section-title">Choose the English track that fits you</h2>
              <p className="le-section-desc">
                Every learner starts with a different goal. Pick a focus area below and match with a verified tutor.
              </p>
            </div>

            <div className="le-filter-bar" role="tablist" aria-label="Filter English programs">
              {AUDIENCE_FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === item.id}
                  className={`le-filter-pill ${filter === item.id ? 'active' : ''}`}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </FadeUp>

          <StaggerContainer className="le-program-grid">
            {visiblePrograms.map((program) => {
              const Icon = program.icon;
              return (
                <StaggerItem
                  key={program.id}
                  className="le-program-card"
                >
                  <div className="le-program-card-top">
                    <div className="le-program-icon" aria-hidden="true">
                      <Icon size={20} />
                    </div>
                    <span className="le-program-tag">
                      {program.audienceLabel}
                    </span>
                  </div>

                  <h3 className="le-program-title">{program.title}</h3>
                  <p className="le-program-summary">{program.summary}</p>

                  <div className="le-skill-row">
                    {program.skills.map((skill) => (
                      <span key={skill} className="le-skill-chip">{skill}</span>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="le-program-cta"
                    onClick={() => handleChooseProgram(program.title)}
                  >
                    <span>Book free demo</span>
                    <span className="le-program-cta-arrow" aria-hidden="true">
                      <FaArrowRight size={11} />
                    </span>
                  </button>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* HOW IT WORKS STRIP */}
      <section className="le-section le-journey-section">
        <div className="le-container">
          <FadeUp className="le-journey-head">
            <span className="le-kicker">How It Works</span>
            <h2 className="le-section-title">From hesitant to fluent in 3 simple steps</h2>
          </FadeUp>

          <div className="le-journey-grid">
            {JOURNEY_STEPS.map((step) => (
              <div key={step.num} className="le-journey-step">
                <span className="le-step-num">{step.num}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LIVE VERIFIED ENGLISH TUTORS */}
      <section className="le-section le-tutors-section">
        <div className="le-container">
          <FadeUp className="le-section-head">
            <div>
              <span className="le-kicker">Verified Mentors</span>
              <h2 className="le-section-title">English tutors ready for a free demo</h2>
            </div>
            <Link to="/tutors?subject=English" className="le-view-all-link">
              <span>View all English tutors</span>
              <FaArrowRight size={12} />
            </Link>
          </FadeUp>

          {!tutorsLoading && englishTutors.length > 0 ? (
            <div className="le-tutor-grid">
              {englishTutors.map((tutor) => {
                const rating = tutorRating(tutor);
                return (
                  <Link key={tutor.id} to={`/tutor/${tutor.id}`} className="le-tutor-card">
                    <div className="le-tutor-top">
                      <Avatar src={tutor.photo} name={tutor.name} size={52} className="le-tutor-avatar" />
                      <div className="le-tutor-identity">
                        <div className="le-tutor-name-row">
                          <strong>{tutor.name}</strong>
                          <FaCircleCheck size={13} className="le-verified-icon" aria-label="Verified" />
                        </div>
                        <span className="le-tutor-role">{tutor.title || 'English Tutor'}</span>
                      </div>
                    </div>

                    <div className="le-tutor-meta">
                      <span className="le-tutor-rating">
                        <FaStar size={11} /> {rating.label}
                      </span>
                      <span><FaLocationDot size={11} /> {tutor.location || 'Online'}</span>
                    </div>

                    <div className="le-tutor-foot">
                      <span className="le-tutor-price">
                        {tutor.hourlyPrice ? `₹${tutor.hourlyPrice}/hr` : tutor.teachingMode || 'Flexible'}
                      </span>
                      <span className="le-tutor-cta">
                        View profile <FaArrowRight size={11} />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="le-empty-tutors">
              <div className="le-empty-icon" aria-hidden="true">
                <FaComments size={20} />
              </div>
              <div>
                <h3>Tell us what you want to learn</h3>
                <p>
                  Share your preferred timing and English goal below, and we&apos;ll help match you
                  with verified tutors right away.
                </p>
              </div>
              <Link to="/tutors" className="le-btn le-btn-primary">
                Browse all tutors
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* QUICK MATCH / ENQUIRY BAND */}
      <section id="english-enquiry" className="le-section le-cta-section">
        <div className="le-container">
          <div className="le-cta-card">
            <div className="le-cta-copy">
              <span className="le-eyebrow">Free Demo Matching</span>
              <h2>Ready to start learning English?</h2>
              <p>
                Tell us which track you&apos;re aiming for. Our team helps connect you with
                verified tutors for a free 45-minute demo — no upfront payment.
              </p>

              <ul className="le-cta-list">
                <li><FaCalendarCheck size={14} /> Free 45-minute trial lesson before enrolling</li>
                <li><FaCircleCheck size={14} /> Choose online video sessions or home tuition</li>
                <li><FaComments size={14} /> Questions? Ask <Link to="/prero-ai" className="le-inline-link">Prero AI</Link> anytime</li>
              </ul>
            </div>

            <div className="le-cta-form-card">
              {submitted ? (
                <div className="le-submitted-box">
                  <div className="le-submitted-icon">
                    <FaCircleCheck size={28} />
                  </div>
                  <h3>Request received!</h3>
                  <p>
                    We&apos;ve saved your interest in <strong>{selectedProgram}</strong>. Our team will reach out
                    with matching verified English tutors.
                  </p>
                  <div className="le-submitted-actions">
                    <Link to="/my-bookings" className="le-btn le-btn-primary">
                      Track in My Bookings
                    </Link>
                    <button
                      type="button"
                      className="le-link-reset"
                      onClick={() => setSubmitted(false)}
                    >
                      Submit another request
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleEnquirySubmit} className="le-form">
                  <h3>Request a free English demo</h3>

                  <div className="le-field">
                    <label htmlFor="le-program">Program</label>
                    <select
                      id="le-program"
                      value={selectedProgram}
                      onChange={(e) => setSelectedProgram(e.target.value)}
                    >
                      {PROGRAMS.map((p) => (
                        <option key={p.id} value={p.title}>{p.title}</option>
                      ))}
                    </select>
                  </div>

                  <div className="le-field-row">
                    <div className="le-field">
                      <label htmlFor="le-mode">Mode</label>
                      <select
                        id="le-mode"
                        value={learningMode}
                        onChange={(e) => setLearningMode(e.target.value)}
                      >
                        <option value="Online 1-on-1">Online 1-on-1</option>
                        <option value="Offline / Home Tutor">Home Tutor</option>
                        <option value="Both / Flexible">Flexible</option>
                      </select>
                    </div>
                    <div className="le-field">
                      <label htmlFor="le-location">City / Area</label>
                      <input
                        id="le-location"
                        type="text"
                        placeholder="e.g. Guwahati"
                        value={location}
                        maxLength={80}
                        onChange={(e) => setLocation(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="le-field">
                    <label htmlFor="le-notes">Current level or goal (optional)</label>
                    <textarea
                      id="le-notes"
                      rows="2"
                      placeholder="e.g. Preparing for job interviews in 2 months…"
                      value={notes}
                      maxLength={300}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>

                  {canPostRequirement ? (
                    <button type="submit" className="le-btn le-btn-primary le-btn-block" disabled={saving}>
                      <span>{saving ? 'Sending request…' : 'Request free demo match'}</span>
                      <FaArrowRight size={13} />
                    </button>
                  ) : user && profile && !LEARNER_ROLES.includes(role) ? (
                    <Link to="/tutors?subject=English" className="le-btn le-btn-primary le-btn-block">
                      <span>Browse English tutors</span>
                      <FaArrowRight size={13} />
                    </Link>
                  ) : (
                    <Link
                      to={user ? '/get-started?next=%2Flearn-english' : '/login?next=%2Flearn-english'}
                      className="le-btn le-btn-primary le-btn-block"
                    >
                      <span>{user ? 'Finish setup to request demo' : 'Sign in to request free demo'}</span>
                      <FaArrowRight size={13} />
                    </Link>
                  )}

                  <p className="le-form-note">
                    100% free for students & parents. No spam or obligation.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
