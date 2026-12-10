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
  FaXmark
} from 'react-icons/fa6'
import { useVerifiedTutors } from '../lib/hooks'
import { tutorRating } from '../lib/db'
import Avatar from '../components/Avatar'
import { LoadingState } from '../components/PageState'
import { useSeo, breadcrumbJsonLd } from '../lib/seo'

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
              {filteredTutors.map((tutor) => (
                <div key={tutor.id} className="tutor-search-card horizontal">
                  <div className="card-left-col">
                    <Avatar src={tutor.photo} name={tutor.name} className="tutor-avatar-lg" />
                  </div>

                  <div className="card-middle-col">
                    <div className="tutor-header">
                      <div>
                        <div className="tutor-title-row">
                          <h2 className="tutor-name-lg">{tutor.name}</h2>
                          {tutor.verificationStatus === 'Verified' && (
                            <span className="verified-badge-inline" title="Verified Tutor">
                              <FaCircleCheck size={12} color="#10B981" /> Verified
                            </span>
                          )}
                        </div>
                        <p className="tutor-sub-title">{tutor.title}</p>
                      </div>
                      <div className="rating-pill">
                        <FaStar style={{ color: '#F59E0B', marginRight: '4px' }} />
                        <strong>{tutorRating(tutor).label}</strong> ({tutor.reviewCount || 0} reviews)
                      </div>
                    </div>

                    <div className="meta-info-row">
                      <span className="meta-item"><FaLocationDot /> {tutor.location}</span>
                      <span className="meta-sep">•</span>
                      <span className="meta-item">{tutor.experience} Yrs Experience</span>
                      <span className="meta-sep">•</span>
                      <span className="meta-item highlight-mode">{tutor.teachingMode}</span>
                    </div>

                    <p className="tutor-bio-snippet">{tutor.bio}</p>

                    <div className="qualifications-chips">
                      {(tutor.qualifications || []).map((q, i) => (
                        <span key={i} className="qual-chip"><FaCheck size={10} color="#10B981" /> {q}</span>
                      ))}
                    </div>
                  </div>

                  <div className="card-right-col">
                    <div className="price-display-box">
                      <div>
                        <span className="hourly-rate">₹{tutor.hourlyPrice}</span>
                        <span className="rate-unit">/ hr</span>
                      </div>
                      <span className="monthly-rate">₹{tutor.monthlyPrice} / mo</span>
                    </div>

                    {tutor.freeDemo && (
                      <span className="demo-available-badge">✓ Free Demo Class</span>
                    )}

                    <div className="card-action-btns">
                      <Link to={`/book-demo/${tutor.id}`} className="btn-primary btn-full">
                        Book Free Demo
                      </Link>
                      <Link to={`/tutor/${tutor.id}`} className="btn-secondary btn-full">
                        View Profile
                      </Link>
                    </div>
                  </div>
                </div>
              ))}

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
