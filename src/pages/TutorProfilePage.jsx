import { useEffect, useMemo, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  FaStar,
  FaCircleCheck,
  FaLocationDot,
  FaRegMessage,
  FaGraduationCap,
  FaAward,
  FaLanguage,
  FaArrowLeft,
  FaArrowRight,
  FaCalendarCheck,
  FaPlay,
  FaArrowUpRightFromSquare,
} from 'react-icons/fa6'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { useTutor, useSlotHolds } from '../lib/hooks'
import { openSlotsByDay, getWeeklyHours, summarizeHours, formatSlot, demoMinutes } from '../lib/schedule'
import { getYouTubeEmbedUrl, normalizeVideoUrl } from '../lib/video'
import {
  subscribeTutorReviews, getParentBookingsForTutor, submitReview, tutorRating, formatDate,
  REVIEWABLE_STATUSES, VERIFICATION,
} from '../lib/db'
import Avatar from '../components/Avatar'
import { LoadingState, MessageState } from '../components/PageState'
import { useSeo, breadcrumbJsonLd, absoluteUrl } from '../lib/seo'

// Public review name: first name + last initial, to keep reviewers' privacy.
function publicName(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Parent';
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1].charAt(0)}.` : parts[0];
}

// Slot tiles: 'Today' / 'Tomorrow' / 'Wed, 16 Dec' on top, '5:00 PM' below.
function slotDayLabel(date) {
  const today = new Date();
  const startOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((startOf(date) - startOf(today)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

function slotTimeLabel(date) {
  return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
}

const MODE_LABELS = { Online: 'Online', Offline: 'In person', Both: 'Online or in person' };

function demoFacts(tutor) {
  return [`${demoMinutes(tutor)} min`, MODE_LABELS[tutor.teachingMode], 'No payment'].filter(Boolean).join(' · ');
}

export default function TutorProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile, role } = useAuth();
  const { tutor, loading } = useTutor(id);

  const [reviews, setReviews] = useState([]);
  const [myBookings, setMyBookings] = useState([]);

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => subscribeTutorReviews(id, setReviews, (e) => console.warn('Reviews failed to load:', e)), [id]);

  // The signed-in parent's bookings with this tutor decide whether they may review.
  useEffect(() => {
    if (!user || user.uid === id) return undefined;
    let cancelled = false;
    getParentBookingsForTutor(user.uid, id)
      .then((list) => { if (!cancelled) setMyBookings(list); })
      .catch((e) => console.warn('Could not check bookings:', e));
    return () => { cancelled = true; };
  }, [user, id, reviews.length]);

  const reviewedIds = useMemo(() => new Set(reviews.map((r) => r.bookingId || r.id)), [reviews]);
  const reviewableBooking = user ? myBookings.find(
    (b) => b.tutorId === id && b.parentUid === user.uid && REVIEWABLE_STATUSES.includes(b.status) && !reviewedIds.has(b.id)
  ) : null;

  // Demo availability: the tutor's weekly hours and their next open demo times.
  const { holds } = useSlotHolds(id);
  const hoursSummary = useMemo(() => (tutor ? summarizeHours(getWeeklyHours(tutor)) : []), [tutor]);
  const nextSlots = useMemo(
    () => (tutor ? openSlotsByDay(tutor, holds).flatMap((d) => d.slots).slice(0, 4) : []),
    [tutor, holds]
  );

  const seoVerified = tutor?.verificationStatus === VERIFICATION.VERIFIED;
  const seoSubjects = (tutor?.subjects || []).slice(0, 4).join(', ');
  const seoTitle = tutor
    ? `${tutor.name}${seoSubjects ? ` – ${seoSubjects} Tutor` : ' – Tutor'}${tutor.location ? ` in ${tutor.location}` : ''}`
    : 'Tutor Profile';
  useSeo({
    title: seoTitle,
    description: tutor
      ? `${tutor.name}${tutor.title ? `, ${tutor.title}` : ''}${tutor.location ? ` (${tutor.location})` : ''}. ${tutor.bio || `Verified tutor for ${seoSubjects || 'school subjects'}.`} Book a free demo class on FindMyTutor.`
      : undefined,
    path: `/tutor/${id}`,
    image: tutor?.photo || undefined,
    // Unverified or missing profiles must not appear in search results.
    noindex: !loading && (!tutor || !seoVerified),
    jsonLd: tutor && seoVerified ? [
      {
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        url: absoluteUrl(`/tutor/${id}`),
        mainEntity: {
          '@type': 'Person',
          name: tutor.name,
          jobTitle: tutor.title || 'Tutor',
          description: tutor.bio || undefined,
          image: tutor.photo || undefined,
          knowsAbout: tutor.subjects || undefined,
          address: tutor.location ? { '@type': 'PostalAddress', addressLocality: tutor.location, addressRegion: 'Assam', addressCountry: 'IN' } : undefined,
          url: absoluteUrl(`/tutor/${id}`),
        },
      },
      breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Tutors', path: '/tutors' },
        { name: tutor.name, path: `/tutor/${id}` },
      ]),
    ] : undefined,
  });

  if (loading) return <LoadingState text="Loading tutor profile..." />;
  if (!tutor) {
    return <MessageState title="Tutor not found" text="This profile does not exist or was removed." actionTo="/tutors" actionLabel="Browse tutors" />;
  }

  const isOwner = user?.uid === tutor.id;
  const isAdmin = role === 'admin';
  const isVerified = tutor.verificationStatus === VERIFICATION.VERIFIED;
  if (!isVerified && !isOwner && !isAdmin) {
    return <MessageState title="Profile not available yet" text="This tutor's profile is still being verified by our team." actionTo="/tutors" actionLabel="Browse verified tutors" />;
  }

  const rating = tutorRating(tutor);
  const canBook = isVerified && !isOwner;

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!reviewableBooking || !newComment.trim()) return;
    setSubmitting(true);
    try {
      await submitReview({
        booking: reviewableBooking,
        authorName: publicName(profile?.name || user?.displayName),
        rating: newRating,
        comment: newComment,
      });
      toast.success('Thank you for your review!');
      setShowReviewModal(false);
      setNewComment('');
      setNewRating(5);
    } catch (err) {
      toast.error('Could not submit review', { description: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fmt-profile-page">
      <div className="fmt-container-inner">
        <Link to="/tutors" className="back-link">
          <FaArrowLeft style={{ marginRight: '6px' }} /> Back to Tutor Search
        </Link>

        {!isVerified && (
          <div style={{ background: '#FEF3C7', border: '1px solid #FCD34D', color: '#92400E', borderRadius: 12, padding: '0.9rem 1.1rem', margin: '1rem 0', fontWeight: 600 }}>
            Verification status: {tutor.verificationStatus}. This profile is hidden from parents until it is verified.
          </div>
        )}

        {/* HEADER PORTFOLIO CARD */}
        <div className="profile-header-card">
          <div className="profile-header-left">
            <div className="profile-photo-wrapper">
              <Avatar src={tutor.photo} name={tutor.name} className="profile-photo" />
              {isVerified && (
                <span className="profile-verified-badge">
                  <FaCircleCheck /> Verified Tutor
                </span>
              )}
            </div>
            <div className="profile-main-meta">
              <h1 className="profile-name">{tutor.name}</h1>
              <p className="profile-sub">{tutor.title}</p>

              <div className="profile-ratings-row">
                <span className="star-rating">
                  <FaStar style={{ color: '#F59E0B', marginRight: '4px' }} />
                  <strong>{rating.label}</strong> ({rating.count} reviews)
                </span>
                <span className="sep">•</span>
                <span className="exp-text">{tutor.experience || 0} Years Experience</span>
                <span className="sep">•</span>
                <span className="loc-text"><FaLocationDot /> {tutor.location}</span>
              </div>

              <div className="profile-badges-group">
                <span className="profile-badge mode-badge">{tutor.teachingMode} Mode</span>
                {tutor.languages?.length > 0 && (
                  <span className="profile-badge lang-badge"><FaLanguage /> {tutor.languages.join(', ')}</span>
                )}
                {tutor.freeDemo && <span className="profile-badge demo-badge">✓ Free Demo Available ({tutor.demoDuration})</span>}
              </div>
            </div>
          </div>

          <div className="profile-header-right">
            <div className="pricing-summary-card">
              <div className="price-title">Tuition Charges</div>
              <div className="price-large">₹{tutor.hourlyPrice} <span className="unit">/ hr</span></div>
              <div className="price-sub">Monthly Package: ₹{tutor.monthlyPrice} / month</div>

              {canBook && (
                <div className="action-buttons-stack">
                  <Link to={`/book-demo/${tutor.id}`} className="btn-primary btn-lg btn-full">
                    Book Free Demo Slot
                  </Link>
                  <Link to={`/chat?tutorId=${tutor.id}`} className="btn-secondary btn-lg btn-full">
                    <FaRegMessage /> Message Tutor
                  </Link>
                </div>
              )}
              {isOwner && (
                <div className="action-buttons-stack">
                  <Link to="/tutor/dashboard" className="btn-secondary btn-lg btn-full">Edit in Dashboard</Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* DETAILED PORTFOLIO SECTIONS */}
        <div className="profile-body-grid">
          <div className="profile-left-col">
            <div className="profile-section">
              <h2 className="section-heading">About & Teaching Philosophy</h2>
              <p className="bio-paragraph">{tutor.bio}</p>
            </div>

            {tutor.demoVideoUrl && (() => {
              const safeUrl = normalizeVideoUrl(tutor.demoVideoUrl);
              const embedUrl = getYouTubeEmbedUrl(safeUrl);
              return (
                <div className="profile-section">
                  <h2 className="section-heading"><FaPlay size={16} style={{ marginRight: '8px', color: '#044E3B' }} /> Demo / Intro Video</h2>
                  {embedUrl ? (
                    <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, overflow: 'hidden', borderRadius: 16, background: '#0F172A' }}>
                      <iframe
                        src={embedUrl}
                        title={`${tutor.name} demo video`}
                        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                    >
                      <FaPlay size={12} /> Watch demo video <FaArrowUpRightFromSquare size={11} />
                    </a>
                  )}
                </div>
              );
            })()}

            {tutor.qualifications?.length > 0 && (
              <div className="profile-section">
                <h2 className="section-heading"><FaGraduationCap style={{ marginRight: '8px', color: '#044E3B' }} /> Qualifications & Education</h2>
                <ul className="qualifications-list">
                  {tutor.qualifications.map((q, idx) => (
                    <li key={idx}><FaCircleCheck color="#10B981" /> {q}</li>
                  ))}
                </ul>
              </div>
            )}

            {tutor.achievements?.length > 0 && (
              <div className="profile-section">
                <h2 className="section-heading"><FaAward style={{ marginRight: '8px', color: '#F59E0B' }} /> Key Achievements & Results</h2>
                <ul className="achievements-list">
                  {tutor.achievements.map((ach, idx) => (
                    <li key={idx}>🏆 {ach}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="profile-section">
              <h2 className="section-heading">Classes & Subjects Handled</h2>
              <div className="subjects-matrix">
                <div className="matrix-block">
                  <h4>Subjects Taught</h4>
                  <div className="tags-flex">
                    {(tutor.subjects || []).map((sub, i) => (
                      <span key={i} className="matrix-tag subject">{sub}</span>
                    ))}
                  </div>
                </div>
                <div className="matrix-block">
                  <h4>Classes & Levels</h4>
                  <div className="tags-flex">
                    {(tutor.classes || []).map((cls, i) => (
                      <span key={i} className="matrix-tag class-level">{cls}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* REVIEWS: only parents who had a demo with this tutor can write one */}
            <div className="profile-section">
              <div className="section-header-flex">
                <h2 className="section-heading">Parent & Student Reviews</h2>
                {reviewableBooking && (
                  <button onClick={() => setShowReviewModal(true)} className="btn-secondary btn-sm">
                    + Write a Review
                  </button>
                )}
              </div>

              {reviews.length === 0 ? (
                <p className="text-muted">No reviews yet. Reviews come from parents and students after a demo class with this tutor.</p>
              ) : (
                <div className="reviews-list">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="review-card">
                      <div className="review-header">
                        <span className="reviewer-name">{rev.authorName}</span>
                        <span className="review-date">{formatDate(rev.createdAt)}</span>
                      </div>
                      <div className="review-stars">
                        {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}
                      </div>
                      <p className="review-comment">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SIDEBAR: AVAILABILITY & QUICK DEMO */}
          {canBook && (
            <aside className="profile-right-col">
              <div className="availability-card">
                <div className="avail-head">
                  <span className="avail-head-icon" aria-hidden="true"><FaCalendarCheck /></span>
                  <div>
                    <h3>Book a free demo</h3>
                    <p>{demoFacts(tutor)}</p>
                  </div>
                </div>

                {nextSlots.length > 0 && (
                  <section className="avail-block" aria-label="Next open demo times">
                    <h4 className="avail-label">Next open times</h4>
                    <div className="avail-slot-grid">
                      {nextSlots.map((slot) => (
                        <button
                          key={slot.key}
                          type="button"
                          className="avail-slot"
                          aria-label={`Book demo on ${formatSlot(slot.start)}`}
                          onClick={() => navigate(`/book-demo/${tutor.id}?slot=${slot.key}`)}
                        >
                          <span className="avail-slot-day">{slotDayLabel(slot.start)}</span>
                          <span className="avail-slot-time">{slotTimeLabel(slot.start)}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                <section className="avail-block" aria-label="Weekly hours">
                  <h4 className="avail-label">Weekly hours</h4>
                  {hoursSummary.length > 0 ? (
                    <ul className="avail-hours">
                      {hoursSummary.map((g) => (
                        <li key={g.days}>
                          <span className="avail-hours-days">{g.days}</span>
                          <span className="avail-hours-range">{g.range}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="avail-empty">No weekly hours set yet. You can suggest a time that suits you.</p>
                  )}
                </section>

                <ul className="avail-perks">
                  <li><FaCircleCheck aria-hidden="true" /> Free, with zero obligation to continue</li>
                  <li><FaCircleCheck aria-hidden="true" /> See their teaching style first-hand</li>
                  <li><FaCircleCheck aria-hidden="true" /> Ask how they handle doubts and exams</li>
                </ul>

                <Link to={`/book-demo/${tutor.id}`} className="btn-primary avail-cta">
                  Book a Free Demo <FaArrowRight aria-hidden="true" />
                </Link>
                {nextSlots.length > 0 && (
                  <p className="avail-foot">Or pick a time above to jump straight to it.</p>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>

      {showReviewModal && reviewableBooking && (
        <div className="modal-backdrop" onClick={() => setShowReviewModal(false)}>
          <div className="modal-content-box" onClick={(e) => e.stopPropagation()}>
            <h3>Leave a Review for {tutor.name}</h3>
            <p className="text-muted" style={{ marginTop: 0 }}>
              For your {reviewableBooking.subject} demo ({reviewableBooking.date}). Shown as “{publicName(profile?.name || user?.displayName)}”.
            </p>
            <form onSubmit={handleAddReview}>
              <div className="form-group">
                <label>Rating</label>
                <select value={newRating} onChange={(e) => setNewRating(Number(e.target.value))}>
                  <option value="5">5 Stars (Excellent)</option>
                  <option value="4">4 Stars (Very Good)</option>
                  <option value="3">3 Stars (Average)</option>
                  <option value="2">2 Stars (Below Average)</option>
                  <option value="1">1 Star (Poor)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Your Feedback</label>
                <textarea
                  rows="3"
                  required
                  maxLength={1000}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="How was the demo class or teaching quality?"
                />
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowReviewModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
