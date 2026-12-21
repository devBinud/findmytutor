import { Link } from 'react-router-dom'
import {
  FaArrowRight,
  FaAward,
  FaBookOpen,
  FaCheck,
  FaCircleCheck,
  FaClock,
  FaGlobe,
  FaGraduationCap,
  FaLaptop,
  FaLocationDot,
  FaShareNodes,
  FaStar,
  FaUserGroup,
} from 'react-icons/fa6'
import { toast } from 'sonner'
import { tutorRating } from '../lib/db'
import Avatar from './Avatar'
import '../pages/TutorCard.css'

const MAX_VISIBLE_CHIPS = 4

function formatINR(value) {
  const num = Number(value) || 0
  return `₹${num.toLocaleString('en-IN')}`
}

// Shared rich tutor card used across both HomePage and TutorSearchPage so
// every tutor looks identical everywhere on FindMyTutor.
export default function TutorCard({ tutor, isPreview = false }) {
  const rating = tutorRating(tutor)
  const expYears = Number(tutor.experience) || 0
  const mode = tutor.teachingMode || 'Both'
  const showsOnline = mode === 'Online' || mode === 'Both'
  const showsOffline = mode === 'Offline' || mode === 'Both'
  const subjects = (tutor.subjects || []).filter(Boolean)
  const classes = (tutor.classes || []).filter(Boolean)
  const quals = (tutor.qualifications || []).filter(Boolean)
  const languages = (tutor.languages || []).filter(Boolean)
  const hasMonthly = Number(tutor.monthlyPrice) > 0
  const visibleSubjects = subjects.slice(0, MAX_VISIBLE_CHIPS)
  const extraSubjects = Math.max(0, subjects.length - visibleSubjects.length)
  const visibleClasses = classes.slice(0, MAX_VISIBLE_CHIPS)
  const extraClasses = Math.max(0, classes.length - visibleClasses.length)

  const handleShare = async () => {
    if (isPreview) return
    const url = `${window.location.origin}/tutor/${tutor.id}`
    try {
      if (navigator.share) {
        await navigator.share({ title: `${tutor.name} – FindMyTutor`, url })
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
        toast.success('Profile link copied')
      }
    } catch {
      // User cancelled share sheet
    }
  }

  const profileTo = isPreview ? '#' : `/tutor/${tutor.id}`
  const demoTo = isPreview ? '#' : `/book-demo/${tutor.id}`
  const blockPreview = isPreview ? (e) => e.preventDefault() : undefined

  return (
    <article className={`ft-card ${isPreview ? 'is-preview' : ''}`}>
      {/* Photo */}
      <div className="ft-card-media">
        <Link
          to={profileTo}
          onClick={blockPreview}
          className="ft-card-photo-link"
          aria-label={`View ${tutor.name || 'tutor'}'s profile`}
        >
          <Avatar src={tutor.photo} name={tutor.name || 'Tutor'} className="ft-card-avatar" />
        </Link>
      </div>

      {/* Details */}
      <div className="ft-card-body">
        <div className="ft-card-name-row">
          <Link to={profileTo} onClick={blockPreview} className="ft-card-name">
            {tutor.name || 'Your Name'}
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
            <Link to={profileTo} onClick={blockPreview} className="ft-btn ft-btn-profile">
              <span>See profile</span>
              <FaArrowRight size={12} />
            </Link>
            <button
              type="button"
              className="ft-btn-share"
              onClick={handleShare}
              aria-label={`Share ${tutor.name || 'tutor'}'s profile`}
              title="Share profile"
            >
              <FaShareNodes size={13} />
            </button>
          </div>
          <Link to={demoTo} onClick={blockPreview} className="ft-btn ft-btn-demo">
            Book free demo
          </Link>
        </div>
      </div>
    </article>
  )
}
