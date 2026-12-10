import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  FaMagnifyingGlass,
  FaStar,
  FaCircleCheck,
  FaLocationDot,
  FaChalkboardUser,
  FaCalendarCheck,
  FaCommentDots,
  FaShieldHalved,
  FaArrowRight,
  FaBookOpen,
  FaLaptopCode,
  FaAward,
  FaChartLine,
  FaPenToSquare,
  FaFaceSmile,
  FaCalendarDays,
  FaCalculator,
  FaAtom,
  FaFlask,
  FaDna,
  FaLanguage,
  FaShapes,
  FaClipboardCheck,
  FaMusic,
  FaComments
} from 'react-icons/fa6'
import { SUBJECT_CATEGORIES, tutorInCategory } from '../lib/subjects'
import { useVerifiedTutors } from '../lib/hooks'
import { tutorRating } from '../lib/db'
import Avatar from '../components/Avatar'
import { FadeUp, StaggerContainer, StaggerItem } from '../components/Animated'
import heroRightImg from '../assets/hero_rightside.jpg'
import { useSeo, DEFAULT_DESCRIPTION, SITE_URL } from '../lib/seo'

export default function HomePage() {
  const navigate = useNavigate();
  const { tutors } = useVerifiedTutors();
  useSeo({
    description: DEFAULT_DESCRIPTION,
    path: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'FindMyTutor – Verified Home & Online Tutors in Assam',
      url: `${SITE_URL}/`,
      about: 'Home tuition and online tutoring marketplace for students and parents in Assam, India',
      inLanguage: 'en-IN',
    },
  });

  // Search state
  const [searchSubject, setSearchSubject] = useState('');
  const [searchGrade, setSearchGrade] = useState('');
  const [searchLocation, setSearchLocation] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchSubject) params.set('subject', searchSubject);
    if (searchGrade) params.set('grade', searchGrade);
    if (searchLocation) params.set('location', searchLocation);
    navigate(`/tutors?${params.toString()}`);
  };

  const CATEGORY_ICONS = {
    calculator: FaCalculator, atom: FaAtom, flask: FaFlask, dna: FaDna, clipboard: FaClipboardCheck,
    shapes: FaShapes, comments: FaComments, language: FaLanguage, code: FaLaptopCode, chart: FaChartLine,
    award: FaAward, music: FaMusic,
  };
  // Real counts of verified tutors per category (no made-up numbers).
  const categories = SUBJECT_CATEGORIES.map((cat) => ({
    ...cat,
    Icon: CATEGORY_ICONS[cat.icon] || FaBookOpen,
    count: tutors.filter((t) => tutorInCategory(t, cat)).length,
  }));

  return (
    <div className="fmt-homepage">
      {/* HERO SECTION - TUTORFUL STYLE CLEAN UI */}
      <section className="tutorful-hero-section">
        {/* RIGHT VISUAL - FULL SCREEN EDGE TO EDGE IMAGE */}
        <div className="tutorful-hero-right">
          <img
            src={heroRightImg}
            alt="Student learning with a home tutor – find verified tutors in Assam on FindMyTutor"
            className="hero-right-img-full"
            fetchPriority="high"
            decoding="async"
            width={1920}
            height={1280}
          />
        </div>

        <div className="tutorful-hero-grid">
          {/* LEFT CONTENT */}
          <FadeUp className="tutorful-hero-left">
            {/* TRUSTPILOT / SOCIAL PROOF BADGE */}
            <div className="hero-trustpilot-badge">
              <div className="avatar-stack">
                <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80" alt="Student" />
                <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80" alt="Tutor" />
                <img src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80" alt="Parent" />
                <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80" alt="Student" />
              </div>
              <div className="trustpilot-meta">
                <div className="stars-row">★★★★★</div>
                <span className="trust-text">Trustpilot rating: <strong>Excellent</strong></span>
              </div>
            </div>

            <h1 className="tutorful-hero-title">
              Find a tutor who <br />
              <span className="green-emphasis">you really click with.</span>
            </h1>

            <p className="tutorful-hero-desc">
              A trusted marketplace connecting students and parents with expert local & online tutors. Try a free 45-minute demo class before committing!
            </p>

            <div className="hero-cta-group">
              <Link to="/tutors" className="btn-tutorful-primary">
                Find a tutor
              </Link>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* TUTORFUL STATEMENT SECTION (EXACT SCREENSHOT) */}
      <section className="tutorful-statement-section">
        <div className="tutorful-statement-container">
          <FadeUp>
            <h2 className="tutorful-statement-text">
              <span className="statement-highlight">
                Book one-to-one{' '}
                <span className="inline-icon-pill pill-blue">
                  <FaChalkboardUser />
                </span>{' '}
                tuition with our{' '}
                <span className="inline-icon-pill pill-purple">
                  <FaAward />
                </span>{' '}
                hand-picked and highly-qualified tutors.{' '}
                <span className="inline-avatar-stack">
                  <img src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80" alt="Tutor avatar" />
                  <img src="https://images.unsplash.com/photo-1560250097-0b93528c311a?w=100&auto=format&fit=crop&q=80" alt="Tutor avatar" />
                </span>
              </span>{' '}
              <span className="statement-muted">
                And help your child get the exam results they deserve.{' '}
                <span className="inline-icon-pill pill-yellow">
                  <FaChartLine />
                </span>
              </span>
            </h2>
          </FadeUp>
        </div>
      </section>

      {/* DEEP FOREST GREEN FOCUSED LEARNING SECTION (MATCHING TUTORFUL SCREENSHOT 2) */}
      <section className="tutorful-green-section">
        <div className="tutorful-green-container">
          <FadeUp>
            {/* TOP SPLIT HEADER */}
            <div className="tutorful-green-header-grid">
              <h2 className="tutorful-green-title">
                Focused learning that fits <br />
                around your life.
              </h2>
              <p className="tutorful-green-desc">
                With online tutoring, you can create a regular learning schedule with personalised lessons delivered by someone with specialist knowledge. Rather than putting pressure on students, tutoring can release stress for the whole family.
              </p>
            </div>

            {/* 3 SQUIRCLE FEATURE CARDS GRID */}
            <div className="tutorful-squircles-grid">
              {/* CARD 1: LAVENDER SQUIRCLE */}
              <div className="squircle-feature-item">
                <div className="squircle-icon-box lavender-box">
                  <FaPenToSquare size={44} />
                </div>
                <h3 className="squircle-feature-title">
                  <strong>Personalised</strong> learning that fits around your goals
                </h3>
              </div>

              {/* CARD 2: PISTACHIO SQUIRCLE */}
              <div className="squircle-feature-item">
                <div className="squircle-icon-box pistachio-box">
                  <FaFaceSmile size={44} />
                </div>
                <h3 className="squircle-feature-title">
                  <strong>One-to-one</strong> attention that makes progress simple
                </h3>
              </div>

              {/* CARD 3: YELLOW SQUIRCLE */}
              <div className="squircle-feature-item">
                <div className="squircle-icon-box yellow-box">
                  <FaCalendarDays size={44} />
                </div>
                <h3 className="squircle-feature-title">
                  <strong>Flexibility</strong> to fit around busy family schedules
                </h3>
              </div>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* POPULAR CATEGORIES */}
      <section className="fmt-section">
        <div className="fmt-container-inner">
          <div className="section-header-flex">
            <div>
              <h2 className="section-title">Browse by Specialization</h2>
            </div>
            <Link to="/tutors" className="btn-link-arrow">
              View All Categories <FaArrowRight />
            </Link>
          </div>

          <div className="categories-grid">
            {categories.map(({ id, title, desc, keyword, Icon, count }) => (
              <Link to={`/tutors?subject=${encodeURIComponent(keyword)}`} key={id} className="category-card">
                <div className="cat-icon-wrapper"><Icon size={22} color="#044E3B" /></div>
                <div className="cat-details">
                  <h3>{title}</h3>
                  <p>{desc}</p>
                  {count > 0 && (
                    <span className="cat-count">{count} verified {count === 1 ? 'tutor' : 'tutors'}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED TUTORS (TUTOR CARDS FROM PDF SPEC 6) */}
      {tutors.length > 0 && (
        <section className="fmt-section bg-slate">
          <div className="fmt-container-inner">
            <div className="section-header-flex">
              <div>
                <h2 className="section-title">Verified Tutors Ready for Demo</h2>
              </div>
              <Link to="/tutors" className="btn-secondary">
                Explore All Tutors
              </Link>
            </div>

            <StaggerContainer className="tutor-cards-grid">
              {tutors.slice(0, 3).map((tutor) => (
                <StaggerItem key={tutor.id} className="tutor-search-card">
                  <div className="card-top-header">
                    <div className="tutor-avatar-wrapper">
                      <Avatar src={tutor.photo} name={tutor.name} className="tutor-avatar" />
                    </div>
                    <div className="tutor-main-info">
                      <div className="tutor-title-row">
                        <h3 className="tutor-name">{tutor.name}</h3>
                        {tutor.verificationStatus === 'Verified' && (
                          <span className="verified-badge-inline" title="Verified Tutor">
                            <FaCircleCheck size={12} color="#10B981" /> Verified
                          </span>
                        )}
                      </div>
                      <p className="tutor-subject-title">{tutor.title}</p>
                      <div className="rating-location-row">
                        <span className="tutor-rating">
                          <FaStar style={{ color: '#F59E0B', marginRight: '4px' }} />
                          {tutorRating(tutor).label} <span className="review-count">({tutor.reviewCount || 0})</span>
                        </span>
                        <span className="bullet-dot">•</span>
                        <span className="tutor-experience">{tutor.experience} Yrs Exp</span>
                      </div>
                    </div>
                  </div>

                  <div className="card-body">
                    <div className="info-chip-group">
                      <span className="info-chip chip-location">
                        <FaLocationDot style={{ marginRight: '4px' }} /> {tutor.location}
                      </span>
                      <span className="info-chip chip-mode">
                        {tutor.teachingMode} Mode
                      </span>
                    </div>

                    <div className="subjects-tags-row">
                      {(tutor.subjects || []).map((sub, i) => (
                        <span key={i} className="subject-tag">{sub}</span>
                      ))}
                    </div>

                    <p className="tutor-bio-snippet">{tutor.bio}</p>
                  </div>

                  <div className="card-footer">
                    <div className="pricing-box">
                      <span className="price-val">₹{tutor.hourlyPrice}</span>
                      <span className="price-unit">/ hour</span>
                      {tutor.freeDemo && <span className="free-demo-pill">✓ Free Demo</span>}
                    </div>

                    <div className="card-actions">
                      <Link to={`/book-demo/${tutor.id}`} className="btn-primary btn-sm">
                        Book Demo
                      </Link>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>
      )}

      {/* TUTOR REGISTRATION & MONETIZATION BANNER (PDF SPEC 11 & 12) */}
      <section className="fmt-section bg-gradient-cta">
        <div className="fmt-container-inner">
          <div className="cta-banner-card">
            <div className="cta-left">
              <h2>Join FindMyTutor & Connect With Local Students</h2>
              <p>
                Register for free, showcase your qualifications, receive direct enquiries, and offer demo classes.
                <strong> Your first 2 successful student connections are completely FREE!</strong>
              </p>
              <ul className="cta-checklist">
                <li><FaCircleCheck color="#10B981" /> Free professional teaching profile</li>
                <li><FaCircleCheck color="#10B981" /> Zero commission on your monthly earnings</li>
                <li><FaCircleCheck color="#10B981" /> Nominal ₹29 flat fee only after your 2 free connections</li>
              </ul>
              <div className="cta-btn-group">
                <Link to="/get-started?as=tutor" className="btn-primary btn-lg">
                  Create Tutor Profile <FaArrowRight />
                </Link>
              </div>
            </div>

            <div className="cta-right-box">
              <div className="monetization-preview-card">
                <div className="pricing-card-head">
                  <span className="pricing-card-kicker">For tutors</span>
                  <h3>Flat connection pricing</h3>
                </div>

                <ol className="fee-steps">
                  <li className="fee-step free">
                    <span className="fee-step-num">1</span>
                    <span className="fee-step-label">
                      1st connection
                      <small>Successful student connection</small>
                    </span>
                    <span className="fee-step-price">Free</span>
                  </li>
                  <li className="fee-step free">
                    <span className="fee-step-num">2</span>
                    <span className="fee-step-label">
                      2nd connection
                      <small>Successful student connection</small>
                    </span>
                    <span className="fee-step-price">Free</span>
                  </li>
                  <li className="fee-step paid">
                    <span className="fee-step-num">3+</span>
                    <span className="fee-step-label">
                      3rd onwards
                      <small>Flat fee per connection</small>
                    </span>
                    <span className="fee-step-price">
                      ₹29
                      <small>per connection</small>
                    </span>
                  </li>
                </ol>

                <p className="fee-footnote">
                  <FaCircleCheck color="#10B981" /> Zero commission on your monthly earnings
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
