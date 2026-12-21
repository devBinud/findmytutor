import { useState, useMemo, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  FaMagnifyingGlass,
  FaStar,
  FaCircleCheck,
  FaLocationDot,
  FaFilter,
  FaArrowRotateLeft,
  FaCheck,
  FaSliders,
  FaXmark,
  FaArrowRight,
  FaAward,
  FaBookOpen,
  FaClock,
  FaGlobe,
  FaGraduationCap,
  FaLaptop,
  FaShareNodes,
  FaUserGroup,
} from 'react-icons/fa6'
import { toast } from 'sonner'
import { useVerifiedTutors } from '../lib/hooks'
import { tutorRating } from '../lib/db'
import Avatar from '../components/Avatar'
import { LoadingState } from '../components/PageState'
import { useSeo, breadcrumbJsonLd } from '../lib/seo'
import './TutorCard.css'

const MAX_VISIBLE_CHIPS = 4;

function formatINR(value) {
  const num = Number(value) || 0;
  return `₹${num.toLocaleString('en-IN')}`;
}

export default function TutorSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { tutors, loading } = useVerifiedTutors();

  // SEO follows the URL (?subject= / ?location=), so links like
  // /tutors?subject=Physics&location=Guwahati get their own title and canonical.
  const seoSubject = (searchParams.get('subject') || '').trim();
  const seoLocation = (searchParams.get('location') || '').trim();
  const seoPlace = seoLocation && seoLocation.toLowerCase() !== 'online' ? `in ${seoLocation}` : (seoLocation ? 'online' : 'in Assam');
  const seoTitle = `${seoSubject ? `${seoSubject} Tutors` : 'Home & Online Tutors'} ${seoPlace}`;
  const seoQuery = new URLSearchParams();
  if (seoSubject) seoQuery.set('subject', seoSubject);
  if (seoLocation) seoQuery.set('location', seoLocation);
  const seoPath = `/tutors${seoQuery.toString() ? `?${seoQuery}` : ''}`;
  useSeo({
    title: seoTitle,
    description: `Compare verified ${seoSubject ? `${seoSubject} ` : ''}tutors ${seoPlace}. See qualifications, teaching mode, fees and reviews, then book a free demo class on FindMyTutor.`,
    path: seoPath,
    jsonLd: [
      breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: seoTitle, path: seoPath }]),
      ...(tutors.length ? [{
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: seoTitle,
        itemListElement: tutors.slice(0, 30).map((t, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `https://findmytutor-sigma.vercel.app/tutor/${t.id}`,
          name: t.name,
        })),
      }] : []),
    ],
  });

  // Filter States
  const [subjectFilter, setSubjectFilter] = useState(searchParams.get('subject') || '');
  const [modeFilter, setModeFilter] = useState('');
  const [maxPrice, setMaxPrice] = useState(1000);
  const [freeDemoOnly, setFreeDemoOnly] = useState(false);
  const [locationQuery, setLocationQuery] = useState(searchParams.get('location') || '');
  // Phones: filters open in a bottom sheet instead of taking up the page.
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    if (!filtersOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') setFiltersOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); };
  }, [filtersOpen]);

  const activeFilterCount = [subjectFilter, modeFilter, maxPrice !== 1000, freeDemoOnly, locationQuery].filter(Boolean).length;

  const handleShare = async (tutor) => {
    const url = `${window.location.origin}/tutor/${tutor.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${tutor.name} – FindMyTutor`, url });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        toast.success('Profile link copied');
      }
    } catch {
      // User cancelled share sheet
    }
  };

  // Reset Filters
  const handleReset = () => {
    setSubjectFilter('');
    setModeFilter('');
    setMaxPrice(1000);
    setFreeDemoOnly(false);
    setLocationQuery('');
    setSearchParams({});
  };

  // Filter Logic
  const filteredTutors = useMemo(() => {
    return tutors.filter((tutor) => {
      // Subject match
      if (subjectFilter) {
        const matchesSubject = (tutor.subjects || []).some(sub =>
          sub.toLowerCase().includes(subjectFilter.toLowerCase())
        ) || (tutor.title || '').toLowerCase().includes(subjectFilter.toLowerCase());
        if (!matchesSubject) return false;
      }

      // Mode match
      if (modeFilter) {
        if (modeFilter !== 'All' && tutor.teachingMode !== 'Both' && tutor.teachingMode !== modeFilter) {
          return false;
        }
      }

      // Price match
      if (tutor.hourlyPrice > maxPrice) return false;

      // Free demo match
      if (freeDemoOnly && !tutor.freeDemo) return false;

      // Location match
      if (locationQuery) {
        if (!(tutor.location || '').toLowerCase().includes(locationQuery.toLowerCase())) return false;
      }

      return true;
    });
  }, [tutors, subjectFilter, modeFilter, maxPrice, freeDemoOnly, locationQuery]);

  return (
    <div className="fmt-search-page">
      <div className="search-header-bg">
        <div className="fmt-container-inner">
          <h1 className="page-title">Find & Compare Verified Tutors</h1>
          <p className="page-subtitle">
            Every tutor is verified. Try a free class before you decide.
          </p>
        </div>
      </div>

      <div className="fmt-container-inner search-layout-container">
        {/* FILTER SIDEBAR (desktop) / BOTTOM SHEET (phones) */}
        <div
          className={`filter-sheet-backdrop ${filtersOpen ? 'open' : ''}`}
          onClick={() => setFiltersOpen(false)}
          aria-hidden="true"
        />
        <aside className={`filter-sidebar ${filtersOpen ? 'open' : ''}`} aria-label="Filters">
          <div className="filter-header">
            <div className="filter-title-wrap">
              <span className="filter-icon-badge">
                <FaFilter size={12} />
              </span>
              <h3>Filters</h3>
            </div>
            {(subjectFilter || modeFilter || maxPrice !== 1000 || freeDemoOnly || locationQuery) ? (
              <button onClick={handleReset} className="reset-btn" title="Reset all filters">
                <FaArrowRotateLeft size={11} /> Reset
              </button>
            ) : null}
            <button type="button" className="filter-sheet-close" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
              <FaXmark size={18} />
            </button>
          </div>

          <div className="filter-group">
            <label className="filter-label">Subject / Skill</label>
            <div className="filter-input-wrapper">
              <FaMagnifyingGlass className="input-adornment-icon" />
              <input
                type="text"
                className="filter-input"
                placeholder="e.g. Math, Physics, Python"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
              />
            </div>
          </div>

          <div className="filter-group">
            <label className="filter-label">Teaching Mode</label>
            <div className="radio-pill-group">
              {[
                { val: '', label: 'Any Mode' },
                { val: 'Online', label: 'Online' },
                { val: 'Offline', label: 'Offline' },
                { val: 'Both', label: 'Both' }
              ].map((m) => (
                <button
                  key={m.val}
                  type="button"
                  className={`pill-btn ${modeFilter === m.val ? 'active' : ''}`}
                  onClick={() => setModeFilter(m.val)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <div className="label-flex">
              <label className="filter-label">Max Hourly Rate</label>
              <span className="price-val-label">₹{maxPrice} / hr</span>
            </div>
            <div className="range-slider-wrapper">
              <input
                type="range"
                min="300"
                max="1500"
                step="50"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="filter-range-slider"
                style={{
                  background: `linear-gradient(to right, #044E3B 0%, #044E3B ${((maxPrice - 300) / (1500 - 300)) * 100}%, #E2E8F0 ${((maxPrice - 300) / (1500 - 300)) * 100}%, #E2E8F0 100%)`
                }}
              />
              <div className="range-min-max">
                <span>₹300</span>
                <span>₹1,500</span>
              </div>
            </div>
          </div>

          <div className="filter-group">
            <label className="filter-label">City / Location</label>
            <div className="filter-input-wrapper">
              <FaLocationDot className="input-adornment-icon" />
              <input
                type="text"
                className="filter-input"
                placeholder="e.g. Guwahati, Dibrugarh"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="filter-group demo-toggle-group">
            <label className={`demo-toggle-card ${freeDemoOnly ? 'active' : ''}`} htmlFor="freeDemoCheckbox">
              <div className="demo-toggle-info">
                <span className="demo-toggle-title">Free Demo Only</span>
                <span className="demo-toggle-desc">Tutors offering free 45-min demo</span>
              </div>
              <div className="custom-toggle-switch">
                <input
                  id="freeDemoCheckbox"
                  type="checkbox"
                  checked={freeDemoOnly}
                  onChange={(e) => setFreeDemoOnly(e.target.checked)}
                />
                <span className="toggle-switch-slider"></span>
              </div>
            </label>
          </div>

          <div className="filter-sheet-footer">
            <button type="button" className="btn-primary btn-full" onClick={() => setFiltersOpen(false)}>
              Show {filteredTutors.length} {filteredTutors.length === 1 ? 'tutor' : 'tutors'}
            </button>
          </div>
        </aside>

        {/* RESULTS CONTENT */}
        <main className="results-content">
          {!loading && tutors.length > 0 && (
            <div className="results-toolbar">
              <p className="results-count">
                Showing <strong>{filteredTutors.length}</strong> verified {filteredTutors.length === 1 ? 'tutor' : 'tutors'}
              </p>
              <button type="button" className="mobile-filter-btn" onClick={() => setFiltersOpen(true)}>
                <FaSliders size={13} /> Filters
                {activeFilterCount > 0 && <span className="mobile-filter-count">{activeFilterCount}</span>}
              </button>
            </div>
          )}

          {loading ? (
            <LoadingState text="Loading tutors..." />
          ) : tutors.length === 0 ? (
            <div className="empty-results-box">
              <span className="empty-results-icon"><FaMagnifyingGlass size={26} /></span>
              <h3>Verified tutors are joining soon</h3>
              <p>We are verifying our first tutors in your area. Tell us what you need and our team will help you find the right one.</p>
              <div className="empty-results-actions">
                <Link to="/post-requirement" className="btn-primary">Post your requirement</Link>
                <Link to="/get-started?as=tutor" className="btn-secondary">I&apos;m a tutor, join free</Link>
              </div>
            </div>
          ) : filteredTutors.length === 0 ? (
            <div className="empty-results-box">
              <span className="empty-results-icon"><FaMagnifyingGlass size={26} /></span>
              <h3>No tutors match these filters</h3>
              <p>Try clearing filters or searching for another subject or city.</p>
              <div className="empty-results-actions">
                <button onClick={handleReset} className="btn-primary">Reset Filters</button>
                <Link to="/post-requirement" className="btn-secondary">Post your requirement</Link>
              </div>
            </div>
          ) : (
            <div className="tutor-results-list">
              {filteredTutors.map((tutor) => {
                const rating = tutorRating(tutor);
                const expYears = Number(tutor.experience) || 0;
                const mode = tutor.teachingMode || 'Both';
                const showsOnline = mode === 'Online' || mode === 'Both';
                const showsOffline = mode === 'Offline' || mode === 'Both';
                const subjects = (tutor.subjects || []).filter(Boolean);
                const classes = (tutor.classes || []).filter(Boolean);
                const quals = (tutor.qualifications || []).filter(Boolean);
                const languages = (tutor.languages || []).filter(Boolean);
                const hasMonthly = Number(tutor.monthlyPrice) > 0;
                const visibleSubjects = subjects.slice(0, MAX_VISIBLE_CHIPS);
                const extraSubjects = Math.max(0, subjects.length - visibleSubjects.length);
                const visibleClasses = classes.slice(0, MAX_VISIBLE_CHIPS);
                const extraClasses = Math.max(0, classes.length - visibleClasses.length);

                return (
                  <article key={tutor.id} className="ft-card">
                    {/* Photo */}
                    <div className="ft-card-media">
                      <Link to={`/tutor/${tutor.id}`} className="ft-card-photo-link" aria-label={`View ${tutor.name}'s profile`}>
                        <Avatar src={tutor.photo} name={tutor.name} className="ft-card-avatar" />
                      </Link>
                    </div>

                    {/* Details */}
                    <div className="ft-card-body">
                      <div className="ft-card-name-row">
                        <Link to={`/tutor/${tutor.id}`} className="ft-card-name">
                          {tutor.name}
                        </Link>
                        {tutor.verificationStatus === 'Verified' && (
                          <FaCircleCheck size={16} className="ft-verified-check" title="Verified Tutor" aria-label="Verified" />
                        )}
                      </div>

                      <div className="ft-badges-row">
                        {tutor.verificationStatus === 'Verified' && (
                          <span className="ft-pill ft-pill-verified">
                            <FaCheck size={10} /> Verified
                          </span>
                        )}
                        {showsOnline && (
                          <span className="ft-pill ft-pill-mode">
                            <FaLaptop size={10} /> Online
                          </span>
                        )}
                        {showsOffline && (
                          <span className="ft-pill ft-pill-mode">
                            <FaUserGroup size={10} /> In-person
                          </span>
                        )}
                        {expYears >= 3 && (
                          <span className="ft-pill ft-pill-exp">
                            <FaAward size={10} /> Experienced
                          </span>
                        )}
                        {tutor.freeDemo && (
                          <span className="ft-pill ft-pill-demo">
                            <FaStar size={10} /> Free demo
                          </span>
                        )}
                      </div>

                      <div className="ft-meta-row">
                        {tutor.title && (
                          <span className="ft-meta-item">
                            <FaBookOpen size={12} /> {tutor.title}
                          </span>
                        )}
                        <span className="ft-meta-item">
                          <FaClock size={12} /> {expYears > 0 ? `${expYears} ${expYears === 1 ? 'year' : 'years'} exp` : 'Fresher'}
                        </span>
                        {tutor.location && (
                          <span className="ft-meta-item">
                            <FaLocationDot size={12} /> {tutor.location}
                          </span>
                        )}
                        <span className="ft-meta-item ft-meta-rating">
                          <FaStar size={12} /> {rating.label} <span>({rating.count})</span>
                        </span>
                      </div>

                      {languages.length > 0 && (
                        <div className="ft-lang-row">
                          <FaGlobe size={12} />
                          <span>Speaks <strong>{languages.join(', ')}</strong></span>
                        </div>
                      )}

                      {tutor.bio && (
                        <p className="ft-card-bio">{tutor.bio}</p>
                      )}

                      {(subjects.length > 0 || classes.length > 0 || quals.length > 0) && (
                        <div className="ft-tags-wrapper">
                          {subjects.length > 0 && (
                            <div className="ft-tags-group">
                              <span className="ft-tags-label"><FaBookOpen size={11} /> Subjects:</span>
                              <div className="ft-tags-list">
                                {visibleSubjects.map((sub, i) => (
                                  <span key={sub} className={`ft-tag ${i === 0 ? 'ft-tag-primary' : ''}`}>{sub}</span>
                                ))}
                                {extraSubjects > 0 && <span className="ft-tag ft-tag-more">+{extraSubjects}</span>}
                              </div>
                            </div>
                          )}

                          {classes.length > 0 && (
                            <div className="ft-tags-group">
                              <span className="ft-tags-label"><FaGraduationCap size={12} /> Teaches:</span>
                              <div className="ft-tags-list">
                                {visibleClasses.map((cls) => (
                                  <span key={cls} className="ft-tag ft-tag-class">{cls}</span>
                                ))}
                                {extraClasses > 0 && <span className="ft-tag ft-tag-more">+{extraClasses}</span>}
                              </div>
                            </div>
                          )}

                          {quals.length > 0 && (
                            <div className="ft-tags-group">
                              <span className="ft-tags-label"><FaAward size={11} /> Degree:</span>
                              <div className="ft-tags-list">
                                {quals.map((q) => (
                                  <span key={q} className="ft-tag ft-tag-qual">{q}</span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Pricing & Actions */}
                    <div className="ft-card-aside">
                      <div className="ft-price-block">
                        <span className="ft-price-eyebrow">Starting from</span>
                        <span className="ft-price-main">
                          {formatINR(hasMonthly ? tutor.monthlyPrice : tutor.hourlyPrice)}
                        </span>
                        <span className="ft-price-unit">
                          {hasMonthly ? 'per month' : 'per hour'}
                        </span>
                        {hasMonthly && Number(tutor.hourlyPrice) > 0 && (
                          <span className="ft-price-sub">{formatINR(tutor.hourlyPrice)} / hr</span>
                        )}
                      </div>

                      <div className="ft-card-actions">
                        <div className="ft-primary-action-row">
                          <Link to={`/tutor/${tutor.id}`} className="ft-btn ft-btn-profile">
                            <span>See profile</span>
                            <FaArrowRight size={12} />
                          </Link>
                          <button
                            type="button"
                            className="ft-btn-share"
                            onClick={() => handleShare(tutor)}
                            aria-label={`Share ${tutor.name}'s profile`}
                            title="Share profile"
                          >
                            <FaShareNodes size={13} />
                          </button>
                        </div>
                        <Link to={`/book-demo/${tutor.id}`} className="ft-btn ft-btn-demo">
                          Book free demo
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}

              <div className="find-help-banner">
                <span>Can&apos;t find the right tutor? Tell us what you need and our team will help match one.</span>
                <Link to="/post-requirement" className="btn-secondary btn-sm">Post your requirement</Link>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
