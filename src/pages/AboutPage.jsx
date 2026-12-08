import { Link } from 'react-router-dom'
import { FaGraduationCap, FaCircleCheck, FaShieldHalved } from 'react-icons/fa6'

export default function AboutPage() {
  return (
    <div className="fmt-section">
      <div className="fmt-container-inner">
        <div className="section-header text-center">
          <span className="section-kicker">About Our Platform</span>
          <h2 className="section-title">Bridging Teachers, Parents & Students</h2>
          <p className="section-desc">
            FindMyTutor is a two-sided tutor discovery and booking marketplace designed to empower local educators and help students confidently find the right mentor.
          </p>
        </div>

        <div className="profile-section" style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h3 style={{ fontSize: '1.4rem', color: '#0F172A', marginBottom: '1rem' }}>
            <FaGraduationCap color="#044E3B" style={{ marginRight: '8px' }} /> Our Vision
          </h3>
          <p style={{ color: '#334155', lineHeight: '1.7', marginBottom: '1.25rem' }}>
            Finding a reliable tutor shouldn't be based on trial-and-error or opaque agency fees. 
            FindMyTutor delivers the full journey: <strong>Find → Compare → Talk → Try → Decide → Learn</strong>.
          </p>

          <h3 style={{ fontSize: '1.4rem', color: '#0F172A', marginBottom: '1rem', marginTop: '2rem' }}>
            <FaShieldHalved color="#10B981" style={{ marginRight: '8px' }} /> Why Tutors Love Us
          </h3>
          <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FaCircleCheck color="#10B981" /> <strong>2 Free Connections:</strong> Every tutor receives their first 2 student connections for FREE.
            </li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FaCircleCheck color="#10B981" /> <strong>Zero Monthly Commission:</strong> We never take a cut of your monthly tuition fees.
            </li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FaCircleCheck color="#10B981" /> <strong>Flat Connection Fee:</strong> Nominal ₹29 flat fee applies only for connections beyond the free allowance.
            </li>
          </ul>

          <div style={{ marginTop: '2.5rem', textAlign: 'center' }}>
            <Link to="/tutors" className="btn-primary btn-lg">
              Explore Tutors & Book a Free Demo
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
